import {
  CommandId,
  GraphAttempt,
  GraphRecord,
  GraphReportInput,
  TaskDeliveryError,
  type RunId,
  type ProviderInstanceId,
  type TaskDeliveryDecideInput,
  type TaskDeliveryDetail,
  type TaskDeliveryEvidenceInput,
  type TaskDeliveryListInput,
  type TaskDeliveryReadInput,
  type TaskDeliveryScheduledRunsInput,
  type TaskDeliverySource,
  type TaskDeliverySubmitInput,
  type TaskDeliveryVersion,
  type ThreadId,
} from "@agentrouter/contracts";
import * as Schema from "effect/Schema";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Stream from "effect/Stream";
import * as SqlClient from "effect/sql/SqlClient";

import * as ServerConfig from "../config.ts";
import { threadWorkspaceRoot } from "../project/threadWorkspaceRoot.ts";
import type { ProjectService } from "../project/ProjectService.ts";
import { WorkspaceFileSystem } from "../workspace/WorkspaceFileSystem.ts";
import { EventSinkV2 } from "./EventSink.ts";
import { OrchestratorV2, type OrchestratorV2Error } from "./Orchestrator.ts";
import { ProjectionStoreV2 } from "./ProjectionStore.ts";
import { ProviderSessionManagerV2 } from "./ProviderSessionManager.ts";
import type { ThreadManagementService } from "./ThreadManagementService.ts";
import { checkProductClaimsDelivery } from "./productClaimsDelivery.ts";
import {
  deliverySummary,
  listDeliveryHeads,
  listDeliveryVersions,
  listScheduledDeliveryRuns,
} from "./taskDeliveryProjection.ts";
import { taskDeliveryDigest as digest, taskDeliveryStorage } from "./taskDeliveryStorage.ts";

const fail = (message: string) => new TaskDeliveryError({ message });
const decodeGraphRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphRecord));
const decodeGraphAttempt = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphAttempt));
const decodeGraphReport = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphReportInput));
const agentSubmissionKey = (runId: RunId, input: unknown) => digest(JSON.stringify([runId, input]));
const sourceKey = (source: TaskDeliverySource) =>
  source.kind === "file"
    ? `file:${source.path}`
    : source.kind === "reply"
      ? `reply:${source.messageId}`
      : `task_graph:${source.nodeId}:${source.attempt}`;
const errorMessage = (cause: OrchestratorV2Error) =>
  cause._tag === "OrchestratorCommandRejectedError" && typeof cause.cause === "string"
    ? cause.cause
    : cause.message;
const textOf = (bytes: Uint8Array) => {
  if (bytes.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
};

function locateDeliveryQuote(text: string, reference: TaskDeliveryEvidenceInput) {
  let offset = 0;
  let target = text;
  if (reference.heading !== undefined) {
    const headings = [...text.matchAll(/^#{1,6}[ \t]+(.+)$/gm)];
    const matches = headings.filter((match) => {
      const label = match[1]?.trim();
      return label?.split(/\s+·\s+/, 1)[0] === reference.heading || label === reference.heading;
    });
    const [heading] = matches;
    if (matches.length !== 1 || heading === undefined) return null;
    offset = heading.index + heading[0].length;
    const next = headings[headings.indexOf(heading) + 1]?.index;
    target = text.slice(offset, next);
  }
  const start = target.indexOf(reference.quote);
  if (start < 0 || target.indexOf(reference.quote, start + 1) >= 0) return null;
  return { offset: offset + start, line: text.slice(0, offset + start).split("\n").length };
}

type Actor = { kind: "user" } | { kind: "agent"; runId: RunId };
type Capture = { bytes: Uint8Array; fingerprint: string; text: string | null; runId: RunId | null };

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const { secretsDir } = yield* ServerConfig.ServerConfig;
  const projection = yield* ProjectionStoreV2;
  const providerSessions = yield* ProviderSessionManagerV2;
  const orchestrator = yield* OrchestratorV2;
  const events = yield* EventSinkV2;
  const workspace = yield* WorkspaceFileSystem;
  const rootContext = yield* Effect.context<ThreadManagementService | ProjectService>();
  const resolveRoot = (threadId: ThreadId) =>
    threadWorkspaceRoot(threadId).pipe(Effect.provideContext(rootContext));
  const snapshotPath = (version: TaskDeliveryVersion) =>
    path.join(
      taskDeliveryStorage(path, secretsDir, version.threadId),
      `${version.id}-${version.fingerprint}`,
    );

  const requireThread = Effect.fn("TaskDeliveryService.requireThread")(function* (
    threadId: ThreadId,
  ) {
    const thread = yield* projection
      .getThreadShell(threadId)
      .pipe(Effect.mapError(() => fail("The delivery thread could not be loaded.")));
    if (thread === null || thread.deletedAt !== null)
      return yield* fail("The delivery thread is unavailable.");
    return thread;
  });

  const readSource = Effect.fn("TaskDeliveryService.readSource")(function* (
    threadId: ThreadId,
    source: TaskDeliverySource,
  ) {
    let runId: RunId | null = null;
    let bytes: Uint8Array;
    if (source.kind === "reply") {
      const messages = yield* projection
        .getMessagesById(threadId, [source.messageId])
        .pipe(Effect.mapError(() => fail("The assistant reply could not be loaded.")));
      const message = messages.get(source.messageId);
      if (
        !message ||
        message.role !== "assistant" ||
        message.streaming ||
        message.text.trim() === ""
      ) {
        return yield* fail("Select a saved assistant reply that has finished streaming.");
      }
      bytes = new TextEncoder().encode(message.text);
      runId = message.runId;
      if (bytes.length > 1024 * 1024)
        return yield* fail("The reply exceeds the 1 MiB delivery limit.");
    } else if (source.kind === "task_graph") {
      const [graphRow] = yield* sql<{ readonly body: string }>`
        SELECT body FROM task_graphs WHERE thread_id = ${threadId}
      `.pipe(Effect.mapError(() => fail("The task graph could not be loaded.")));
      if (!graphRow) return yield* fail("This thread has no task graph.");
      const graph = yield* decodeGraphRecord(graphRow.body).pipe(
        Effect.mapError(() => fail("The task graph record could not be decoded.")),
      );
      const planNode = graph.plan.nodes.find((candidate) => candidate.id === source.nodeId);
      if (!planNode) return yield* fail(`Task graph node "${source.nodeId}" was not found.`);
      let attempt = graph.attempts.find(
        (candidate) => candidate.id === source.nodeId && candidate.attempt === source.attempt,
      );
      if (!attempt) {
        const [priorRow] = yield* sql<{ readonly prior_json: string | null }>`
          SELECT prior_json FROM task_graph_children
          WHERE thread_id = ${threadId} AND node_id = ${source.nodeId} AND attempt = ${source.attempt}
        `.pipe(Effect.mapError(() => fail("The task graph attempt could not be loaded.")));
        if (priorRow?.prior_json) {
          attempt = yield* decodeGraphAttempt(priorRow.prior_json).pipe(
            Effect.mapError(() => fail("The task graph attempt record could not be decoded.")),
          );
        }
      }
      if (!attempt || attempt.state !== "completed") {
        return yield* fail("Only a completed task graph node attempt can be submitted.");
      }
      let reportText = attempt.result ?? attempt.submission?.summary ?? "";
      if (attempt.child && attempt.submission) {
        const [reportRow] = yield* sql<{ readonly body: string }>`
          SELECT body FROM task_graph_reports
          WHERE child_id = ${attempt.child} AND report_key = ${attempt.submission.key}
        `.pipe(Effect.orElseSucceed(() => []));
        if (reportRow?.body) {
          const parsedOption = yield* decodeGraphReport(reportRow.body).pipe(Effect.option);
          if (Option.isSome(parsedOption)) {
            const parsed = parsedOption.value;
            const sections: string[] = [
              `# ${planNode.title}`,
              `- Goal: ${graph.plan.goal}`,
              `- Node: ${planNode.id} (attempt #${attempt.attempt}, role: ${attempt.roleLabel})`,
              ...(attempt.sha ? [`- Revision: ${attempt.sha}`] : []),
              ...(parsed.summary ? ["", "## Summary", parsed.summary] : []),
              ...(parsed.body ? ["", "## Deliverable", parsed.body] : []),
              ...(parsed.evidence?.length
                ? ["", "## Evidence", ...parsed.evidence.map((entry) => `- ${entry}`)]
                : []),
            ];
            reportText = sections.join("\n");
          }
        }
      }
      if (reportText.trim() === "") {
        return yield* fail("The completed task graph node has no recorded deliverable content.");
      }
      bytes = new TextEncoder().encode(reportText);
      runId = attempt.runId ?? null;
      if (bytes.length > 1024 * 1024)
        return yield* fail("The task graph deliverable exceeds the 1 MiB delivery limit.");
    } else {
      const cwd = yield* resolveRoot(threadId);
      if (cwd === undefined) return yield* fail("This thread has no workspace for file delivery.");
      bytes = yield* workspace
        .readSnapshot({ cwd, relativePath: source.path })
        .pipe(Effect.mapError(fail));
    }
    return {
      bytes,
      fingerprint: digest(bytes),
      text: source.kind === "file" ? textOf(bytes) : new TextDecoder().decode(bytes),
      runId,
    } satisfies Capture;
  });

  const readVersions = (input: TaskDeliveryReadInput) =>
    listDeliveryVersions(sql, input.threadId, input.versionId).pipe(
      Effect.mapError(() => fail("The delivery versions could not be loaded.")),
    );

  const commit = (
    command: Extract<Parameters<typeof orchestrator.dispatch>[0], { type: "task-delivery.commit" }>,
  ) => orchestrator.dispatch(command).pipe(Effect.mapError((error) => fail(errorMessage(error))));

  const submit = Effect.fn("TaskDeliveryService.submit")(function* (
    input: TaskDeliverySubmitInput,
    actor: Actor,
  ) {
    yield* requireThread(input.threadId);
    const id = digest(`${input.threadId}\0${input.commandId}`);
    const prior = (yield* readVersions({ threadId: input.threadId, versionId: id })).find(
      (v) => v.id === id,
    );
    if (prior) return prior;
    const current =
      input.replacementFor === undefined
        ? null
        : yield* projection
            .getTaskDeliveryHead(input.threadId, input.replacementFor)
            .pipe(Effect.mapError(() => fail("The delivery to revise could not be loaded.")));
    if (input.replacementFor !== undefined && current === null) {
      return yield* fail("The delivery to revise is not in this thread.");
    }
    const source =
      input.source.kind === "file"
        ? { ...input.source, path: input.source.path.trim().replace(/^\.[/\\]/, "") }
        : input.source;
    const captured = yield* readSource(input.threadId, source);
    if (actor.kind === "agent" && source.kind === "reply" && captured.runId !== actor.runId) {
      return yield* fail("An agent can submit only a saved reply from its own run.");
    }
    const template = current?.template ?? input.template;
    if (template !== undefined && source.kind !== "file") {
      return yield* fail("The product claims template requires a workspace file.");
    }
    const references = new Map<string, Capture | null>([[sourceKey(source), captured]]);
    const captureReference = Effect.fn("TaskDeliveryService.captureReference")(function* (
      source: TaskDeliverySource,
    ) {
      const key = sourceKey(source);
      const cached = references.get(key);
      if (cached !== undefined) return cached;
      const value = yield* readSource(input.threadId, source).pipe(
        Effect.orElseSucceed(() => null),
      );
      references.set(key, value === null ? null : { ...value, bytes: new Uint8Array(0) });
      return value;
    });
    const validation =
      template === "product_claims_review"
        ? checkProductClaimsDelivery(
            source.kind === "file" && source.path === "review.json" ? (captured.text ?? "") : "",
            (yield* captureReference({ kind: "file", path: "BRIEF.md" }))?.text ?? "",
            (yield* captureReference({ kind: "file", path: "SOURCES.md" }))?.text ?? "",
          )
        : null;
    const evidence = yield* Effect.forEach(
      validation?.evidence ?? input.evidence ?? [],
      (reference, ordinal) =>
        captureReference(reference.source).pipe(
          Effect.map((evidenceSource) => {
            const location =
              evidenceSource?.text == null
                ? null
                : locateDeliveryQuote(evidenceSource.text, reference);
            return {
              ...reference,
              id: `evidence-${ordinal + 1}`,
              fingerprint: location === null ? null : (evidenceSource?.fingerprint ?? null),
              line: location?.line ?? null,
              offset: location?.offset ?? null,
            };
          }),
        ),
    );
    const issues =
      validation === null
        ? []
        : [
            ...validation.issues,
            ...evidence
              .filter((entry) => entry.line === null)
              .map(
                (entry) =>
                  `${entry.item ?? "Evidence"}: cannot uniquely verify the quote in ${entry.heading ?? "the source"}.`,
              ),
          ];
    const validationSources =
      validation === null
        ? undefined
        : ["BRIEF.md", "SOURCES.md"].flatMap((path) => {
            const entry = references.get(sourceKey({ kind: "file", path }));
            return entry == null ? [] : [{ path, fingerprint: entry.fingerprint }];
          });
    const version: TaskDeliveryVersion = {
      id,
      threadId: input.threadId,
      deliveryId: current?.deliveryId ?? id,
      revision: (current?.revision ?? 0) + 1,
      runId: current?.runId ?? (actor.kind === "agent" ? actor.runId : captured.runId),
      title: input.title,
      source,
      fingerprint: captured.fingerprint,
      bytes: captured.bytes.length,
      contentType: captured.text === null ? "binary" : "text",
      ...(template === undefined ? {} : { template }),
      ...(validationSources === undefined ? {} : { validationSources }),
      evidence,
      issues,
      check: validation === null ? "not_configured" : issues.length === 0 ? "passed" : "failed",
      reviewItemIds: validation?.itemIds ?? [
        ...new Set(evidence.flatMap((entry) => (entry.item ? [entry.item] : []))),
      ],
      questions: validation?.questions ?? [],
      submittedBy: actor.kind,
      submittedAt: DateTime.formatIso(yield* DateTime.now),
      stale: false,
      decision: null,
    };
    const snapshot = snapshotPath(version);
    const storage = path.dirname(snapshot);
    yield* Effect.gen(function* () {
      yield* fs.makeDirectory(storage, { recursive: true, mode: 0o700 });
      const temp = yield* fs.makeTempFileScoped({ directory: storage, prefix: "capture-" });
      yield* fs.writeFile(temp, captured.bytes, { mode: 0o600 });
      yield* fs.rename(temp, snapshot);
    }).pipe(
      Effect.scoped,
      Effect.mapError(() => fail("The delivery snapshot could not be saved.")),
    );
    yield* commit({
      type: "task-delivery.commit",
      threadId: input.threadId,
      commandId: input.commandId,
      version,
      expectedVersionId: current?.id ?? null,
      operation: "submit",
      ...(actor.kind === "agent" ? { actorRunId: actor.runId } : {}),
    }).pipe(
      Effect.onError(() =>
        Effect.gen(function* () {
          const versions = yield* readVersions({ threadId: input.threadId, versionId: id });
          if (
            !versions.some((item) => item.id === id && item.fingerprint === version.fingerprint)
          ) {
            yield* fs.remove(snapshot, { force: true });
          }
        }).pipe(Effect.ignore),
      ),
    );
    const stored = (yield* readVersions({ threadId: input.threadId, versionId: id })).find(
      (v) => v.id === id,
    );
    if (!stored) return yield* fail("The delivery was not recorded.");
    return stored;
  });

  const inspect = Effect.fn("TaskDeliveryService.inspect")(function* (
    version: TaskDeliveryVersion,
  ) {
    const captures = new Map<string, string | null>();
    const currentFingerprint = Effect.fn("TaskDeliveryService.currentFingerprint")(function* (
      source: TaskDeliverySource,
    ) {
      const key = sourceKey(source);
      const known = captures.get(key);
      if (known !== undefined) return known;
      const fingerprint = yield* readSource(version.threadId, source).pipe(
        Effect.map((value) => value.fingerprint),
        Effect.orElseSucceed(() => null),
      );
      captures.set(key, fingerprint);
      return fingerprint;
    });
    const sourceChanged = (yield* currentFingerprint(version.source)) !== version.fingerprint;
    const validationSourcesChanged = (yield* Effect.forEach(
      version.validationSources ?? [],
      (entry) =>
        currentFingerprint({ kind: "file", path: entry.path }).pipe(
          Effect.map((current) => current !== entry.fingerprint),
        ),
    )).some(Boolean);
    const evidenceState = yield* Effect.forEach(version.evidence, (entry) =>
      currentFingerprint(entry.source).pipe(
        Effect.map((current) =>
          current === null
            ? ("unavailable" as const)
            : entry.fingerprint === null
              ? ("unverified" as const)
              : current === entry.fingerprint
                ? ("located" as const)
                : ("changed" as const),
        ),
      ),
    );
    const stale =
      sourceChanged ||
      validationSourcesChanged ||
      evidenceState.some(
        (state, index) =>
          state === "changed" ||
          (state === "unavailable" && version.evidence[index]?.fingerprint !== null),
      );
    return { stale: version.stale || stale, evidenceState };
  });

  const invalidateCurrent = (version: TaskDeliveryVersion) =>
    commit({
      type: "task-delivery.commit",
      threadId: version.threadId,
      commandId: CommandId.make(`task-delivery:stale:${version.id}`),
      expectedVersionId: version.id,
      operation: "invalidate",
      version,
    });

  const read = Effect.fn("TaskDeliveryService.read")(function* (input: TaskDeliveryReadInput) {
    yield* requireThread(input.threadId);
    const versions = yield* readVersions(input);
    const current = versions[0];
    const version = versions.find((item) => item.id === input.versionId);
    if (!current || !version) return yield* fail("The delivery version is not in this thread.");
    const inspection = yield* inspect(version);
    if (current.id === version.id && inspection.stale && !version.stale) {
      yield* invalidateCurrent(version).pipe(Effect.ignore);
    }
    const bytes = yield* fs
      .readFile(snapshotPath(version))
      .pipe(Effect.mapError(() => fail("The saved delivery snapshot is unavailable.")));
    if (digest(bytes) !== version.fingerprint)
      return yield* fail("The saved delivery snapshot no longer matches its fingerprint.");
    return {
      version: { ...version, stale: inspection.stale },
      currentVersionId: current.id,
      history: versions.map(({ id, revision, submittedAt }) => ({ id, revision, submittedAt })),
      content:
        version.contentType === "text"
          ? new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes)
          : Buffer.from(bytes).toString("base64"),
      evidenceState: inspection.evidenceState,
    } satisfies TaskDeliveryDetail;
  });

  const decide = Effect.fn("TaskDeliveryService.decide")(function* (
    input: TaskDeliveryDecideInput,
    actor: string,
  ) {
    yield* requireThread(input.threadId);
    const versions = yield* readVersions(input);
    const [current] = versions;
    const retry = versions.find(
      (item) => item.id === input.versionId && item.decision?.commandId === input.commandId,
    );
    if (retry) return retry;
    if (!current || current.id !== input.versionId)
      return yield* fail("This delivery is no longer current.");
    if (current.decision !== null) return yield* fail("This version already has a decision.");
    if (input.decision.kind === "accept") {
      if (current.check === "failed")
        return yield* fail("Fix the validation issues and submit a new version.");
      const confirmed = new Set(input.decision.confirmedItemIds);
      if (
        confirmed.size !== current.questions.length ||
        current.questions.some((item) => !confirmed.has(item.id))
      ) {
        return yield* fail("Confirm every required item before accepting.");
      }
      if ((yield* inspect(current)).stale) {
        if (!current.stale) yield* invalidateCurrent(current).pipe(Effect.ignore);
        return yield* fail("The source changed. Submit a new version.");
      }
    } else if (input.decision.itemIds.some((id) => !current.reviewItemIds.includes(id))) {
      return yield* fail("The return refers to an item outside this delivery version.");
    }
    yield* commit({
      type: "task-delivery.commit",
      threadId: input.threadId,
      commandId: input.commandId,
      expectedVersionId: current.id,
      operation: "decide",
      version: {
        ...current,
        decision: {
          result: input.decision,
          actor,
          commandId: input.commandId,
          at: DateTime.formatIso(yield* DateTime.now),
        },
      },
    });
    const decided = (yield* readVersions(input)).find((item) => item.id === input.versionId);
    if (!decided) return yield* fail("The delivery decision was not recorded.");
    return decided;
  });

  const list = Effect.fn("TaskDeliveryService.list")(function* (input: TaskDeliveryListInput) {
    const records = yield* listDeliveryHeads(sql, input).pipe(
      Effect.mapError(() => fail("Deliveries could not be loaded.")),
    );
    return records.map(deliverySummary);
  });

  const scheduledRuns = Effect.fn("TaskDeliveryService.scheduledRuns")(
    (input: TaskDeliveryScheduledRunsInput) =>
      listScheduledDeliveryRuns(sql, input).pipe(
        Effect.mapError(() => fail("Scheduled task runs could not be loaded.")),
      ),
  );

  const subscribe = (input: TaskDeliveryListInput) =>
    Stream.unwrap(
      Effect.gen(function* () {
        const options = input.threadId === undefined ? {} : { threadId: input.threadId };
        const afterSequence = yield* events.latestSequence(options);
        const stream = (eventType: "task-delivery.updated" | "thread.deleted") =>
          events.stream({ ...options, afterSequence, eventType, bounded: true });
        return Stream.concat(
          Stream.fromEffect(list(input)),
          Stream.merge(stream("task-delivery.updated"), stream("thread.deleted")).pipe(
            Stream.mapEffect(() => list(input)),
          ),
        );
      }),
    ).pipe(
      Stream.mapError((cause) =>
        cause._tag === "TaskDeliveryError" ? cause : fail("Delivery updates disconnected."),
      ),
    );

  const submitAsAgent = Effect.fn("TaskDeliveryService.submitAsAgent")(function* (
    caller: {
      threadId: ThreadId;
      providerSessionId: string;
      providerInstanceId: ProviderInstanceId;
    },
    input: Omit<TaskDeliverySubmitInput, "threadId" | "commandId">,
    submissionKey?: string,
  ) {
    const thread = yield* requireThread(caller.threadId);
    const runId = thread.activeRunId;
    if (runId === null || thread.providerInstanceId !== caller.providerInstanceId) {
      return yield* fail("Deliveries must be submitted from an active agent run.");
    }
    const records = yield* projection
      .getThreadRecords(caller.threadId, ["runs"], { runIds: [runId] })
      .pipe(Effect.mapError(() => fail("The calling run could not be loaded.")));
    const run = records.runs[0];
    if (run?.providerThreadId == null || run.providerInstanceId !== caller.providerInstanceId) {
      return yield* fail("The calling run has no active provider session.");
    }
    const { providerThreads } = yield* projection
      .getThreadRecords(caller.threadId, ["providerThreads"], {
        providerThreadIds: [run.providerThreadId],
      })
      .pipe(Effect.mapError(() => fail("The calling provider session could not be loaded.")));
    const providerSessionId = providerThreads[0]?.providerSessionId;
    if (
      providerSessionId == null ||
      !(yield* providerSessions.ownsMcpCredential({
        providerSessionId,
        threadId: caller.threadId,
        credentialId: caller.providerSessionId,
      }))
    ) {
      return yield* fail("The calling provider session does not own this run.");
    }
    const key = agentSubmissionKey(run.id, submissionKey ?? input);
    return yield* submit(
      {
        ...input,
        threadId: caller.threadId,
        commandId: CommandId.make(`task-delivery:agent:${key}`),
      },
      { kind: "agent", runId },
    );
  });

  return { submit, submitAsAgent, read, decide, list, subscribe, scheduledRuns };
});

export class TaskDeliveryService extends Context.Service<
  TaskDeliveryService,
  Effect.Success<typeof make>
>()("agentrouter/orchestration-v2/TaskDeliveryService") {}

export const layer = Layer.effect(TaskDeliveryService, make);
