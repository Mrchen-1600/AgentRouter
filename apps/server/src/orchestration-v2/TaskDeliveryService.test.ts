import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import {
  CommandId,
  EventId,
  MessageId,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  ScheduledTaskId,
  ThreadId,
  type TaskDeliverySubmitInput,
} from "@agentrouter/contracts";
import type * as ProviderAdapter from "@agentrouter/provider-core/server/ProviderAdapter";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";

const encodeJson = Schema.encodeSync(Schema.fromJsonString(Schema.Unknown));

import { ServerConfig } from "../config.ts";
import * as Sqlite from "../persistence/Sqlite.ts";
import { ProjectService } from "../project/ProjectService.ts";
import { KnownWorkspaces } from "../workspace/KnownWorkspaces.ts";
import * as Entries from "../workspace/WorkspaceEntries.ts";
import * as Workspace from "../workspace/WorkspaceFileSystem.ts";
import * as WorkspacePaths from "../workspace/WorkspacePaths.ts";
import { CodexProviderCapabilitiesV2 } from "./Adapters/CodexAdapterV2.ts";
import { EventSinkV2 } from "./EventSink.ts";
import { OrchestratorV2 } from "./Orchestrator.ts";
import * as Projections from "./ProjectionStore.ts";
import { layerFromAdapters } from "./ProviderAdapterRegistry.ts";
import { ProviderSessionManagerV2 } from "./ProviderSessionManager.ts";
import { TaskDeliveryService, layer } from "./TaskDeliveryService.ts";
import { ThreadManagementService } from "./ThreadManagementService.ts";
import * as Harness from "./testkit/ProviderReplayHarness.ts";

const threadId = ThreadId.make("delivery-thread");
const otherThreadId = ThreadId.make("otherwise-independent");
const instanceId = ProviderInstanceId.make("codex");
const adapter = {
  instanceId,
  driver: ProviderDriverKind.make("codex"),
  getCapabilities: () => Effect.succeed(CodexProviderCapabilitiesV2),
  planSelectionTransition: () => Effect.succeed({ type: "apply_on_next_turn" as const }),
  openSession: () => Effect.die("No provider process is needed for this scenario"),
} as ProviderAdapter.ProviderAdapterV2["Service"];
const database = Sqlite.layerMemory;
const harness = Harness.layerWithRegistry({ name: "task-delivery" }, layerFromAdapters([adapter]), {
  databaseLayer: database,
  runEffectWorker: false,
});
const dependencies = Layer.mergeAll(
  database,
  harness,
  Projections.layer.pipe(Layer.provide(database)),
  Layer.unwrap(
    Effect.map(OrchestratorV2, (orchestrator) =>
      Layer.mock(ThreadManagementService)({
        getThreadShell: orchestrator.getThreadShell,
      }),
    ),
  ).pipe(Layer.provide(harness)),
  Layer.mock(ProjectService)({ getById: () => Effect.succeedNone }),
);
const workspace = Workspace.layer.pipe(
  Layer.provide(Layer.mock(KnownWorkspaces)({})),
  Layer.provide(Entries.layer.pipe(Layer.provide(WorkspacePaths.layer))),
  Layer.provide(WorkspacePaths.layer),
);
const testLayer = layer.pipe(
  Layer.provide(
    Layer.mock(ProviderSessionManagerV2)({
      ownsMcpCredential: (input) =>
        Effect.succeed(
          input.threadId === threadId &&
            input.providerSessionId.startsWith("provider-session:") &&
            input.credentialId === "mcp-credential-for-run",
        ),
    }),
  ),
  Layer.provideMerge(Layer.mergeAll(dependencies, workspace)),
  Layer.provideMerge(
    ServerConfig.layerTest(process.cwd(), { prefix: "agentrouter-task-delivery-" }),
  ),
  Layer.provideMerge(NodeServices.layer),
);

const create = (thread: ThreadId, cwd: string) =>
  OrchestratorV2.use((orchestrator) =>
    orchestrator.dispatch({
      type: "thread.create",
      commandId: CommandId.make(`create:${thread}`),
      threadId: thread,
      projectId: ProjectId.make("synthetic-project"),
      title: "Synthetic delivery",
      modelSelection: { instanceId, model: "gpt-5.1-codex" },
      runtimeMode: "full-access",
      interactionMode: "default",
      branch: null,
      worktreePath: cwd,
      createdBy: "user",
      creationSource: "web",
    }),
  );

it.effect("accepts the authenticated MCP credential for the active runtime session", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const orchestrator = yield* OrchestratorV2;
    const service = yield* TaskDeliveryService;
    const root = yield* fs.makeTempDirectoryScoped({ prefix: "synthetic-agent-delivery-" });
    yield* fs.writeFileString(path.join(root, "report.md"), "Synthetic report.");
    yield* create(threadId, root);
    yield* orchestrator.dispatch({
      type: "message.dispatch",
      commandId: CommandId.make("request-agent-delivery"),
      threadId,
      messageId: MessageId.make("request-agent-delivery"),
      text: "Submit the report for review.",
      attachments: [],
      dispatchMode: { type: "queue_after_active" },
      createdBy: "user",
      creationSource: "web",
    });
    const shell = yield* orchestrator.getThreadShell(threadId);
    const input = {
      title: "Synthetic report",
      source: { kind: "file", path: "report.md" },
    } as const;
    const caller = {
      threadId,
      providerInstanceId: instanceId,
      providerSessionId: "mcp-credential-for-run",
    };
    assert.isNotNull(shell?.activeRunId);
    assert.isTrue(
      yield* Effect.isFailure(
        service.submitAsAgent({ ...caller, providerSessionId: "different-credential" }, input),
      ),
    );
    const submitted = yield* service.submitAsAgent(caller, input);
    assert.equal(submitted.runId, shell?.activeRunId);
    assert.equal((yield* service.list({ threadId, pendingOnly: true }))[0]?.id, submitted.id);
  }).pipe(Effect.provide(testLayer)),
);

it.effect(
  "holds a snapshot through edits, queues one return, and starts the revision with no decision",
  () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const service = yield* TaskDeliveryService;
      const projections = yield* Projections.ProjectionStoreV2;
      const root = yield* fs.makeTempDirectoryScoped({ prefix: "synthetic-workspace-" });
      yield* create(threadId, root);
      yield* create(otherThreadId, root);
      const file = path.join(root, "report.md");
      yield* fs.writeFileString(file, "Summary\nA specific record.\n");
      for (const path of ["../outside.md", file]) {
        assert.isTrue(
          yield* Effect.isFailure(
            service.submit(
              {
                threadId,
                title: "Outside",
                source: { kind: "file", path },
                commandId: CommandId.make(`outside:${path}`),
              },
              { kind: "user" },
            ),
          ),
        );
      }
      const tooLarge = new Uint8Array(1024 * 1024 + 1);
      yield* fs.writeFile(path.join(root, "oversized.bin"), tooLarge);
      assert.isTrue(
        yield* Effect.isFailure(
          service.submit(
            {
              threadId,
              title: "Oversized",
              source: { kind: "file", path: "oversized.bin" },
              commandId: CommandId.make("oversized"),
            },
            { kind: "user" },
          ),
        ),
      );
      const source = { kind: "file", path: "report.md" } as const;
      const input = {
        threadId,
        source,
        title: "Report",
        commandId: CommandId.make("submit"),
        evidence: [{ item: "record", source, quote: "A specific record." }],
      } satisfies TaskDeliverySubmitInput;
      const actor = { kind: "user" } as const;
      assert.deepEqual(yield* service.list({ threadId }), []);
      const version = yield* service.submit(input, actor);
      const read = { threadId, versionId: version.id };
      const initial = yield* service.read(read);
      assert.deepEqual(initial.evidenceState, ["located"]);
      assert.equal(initial.version.evidence[0]?.line, 2);
      assert.equal(initial.content, "Summary\nA specific record.\n");
      assert.isTrue(yield* Effect.isFailure(service.read({ ...read, threadId: otherThreadId })));

      yield* fs.writeFileString(file, "Different evidence.\n");
      const stale = yield* service.read(read);
      assert.isTrue(stale.version.stale);
      assert.deepEqual(stale.evidenceState, ["changed"]);
      assert.equal(stale.content, initial.content);
      assert.isTrue(
        yield* Effect.isFailure(
          service.decide(
            {
              ...read,
              commandId: CommandId.make("accept-stale"),
              decision: { kind: "accept", confirmedItemIds: [] },
            },
            "operator",
          ),
        ),
      );
      const retry = yield* service.submit(input, actor);
      assert.equal(retry.fingerprint, version.fingerprint);

      const sendBack = (commandId: string) =>
        service.decide(
          {
            ...read,
            commandId: CommandId.make(commandId),
            decision: { kind: "return", reason: "Restore the evidence.", itemIds: ["record"] },
          },
          "operator",
        );
      const outcomes = yield* Effect.forEach(
        ["return-1", "return-2"],
        (id) => Effect.result(sendBack(id)),
        { concurrency: "unbounded" },
      );
      const winner = outcomes.findIndex((outcome) => outcome._tag === "Success");
      assert.isAtLeast(winner, 0);
      assert.equal(outcomes.filter((outcome) => outcome._tag === "Success").length, 1);
      yield* sendBack(winner === 0 ? "return-1" : "return-2");
      const records = yield* projections.getThreadRecords(threadId, ["messages"]);
      assert.equal(
        records.messages.filter((message) => message.id === `task-delivery-return:${version.id}`)
          .length,
        1,
      );
      assert.deepEqual(yield* service.list({ threadId, pendingOnly: true }), []);

      const revision = yield* service.submit(
        {
          ...input,
          evidence: [],
          commandId: CommandId.make("revision"),
          replacementFor: version.deliveryId,
        },
        actor,
      );
      assert.equal(revision.revision, 2);
      assert.isNull(revision.decision);
      assert.equal((yield* service.read(read)).version.decision?.result.kind, "return");
      const accepted = yield* service.decide(
        {
          threadId,
          versionId: revision.id,
          commandId: CommandId.make("accept"),
          decision: { kind: "accept", confirmedItemIds: [] },
        },
        "operator",
      );
      assert.equal(accepted.decision?.result.kind, "accept");
      assert.deepEqual(yield* service.list({ pendingOnly: true }), []);
    }).pipe(Effect.provide(testLayer)),
);

it.effect("validates the supplied product records and requires confirmation of the fallback", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const service = yield* TaskDeliveryService;
    const root = yield* fs.makeTempDirectoryScoped({ prefix: "synthetic-product-review-" });
    const fixtures = path.resolve(
      import.meta.dirname,
      "../../../../examples/product-claims-review",
    );
    yield* create(threadId, root);
    const brief = yield* fs.readFileString(path.join(fixtures, "workspace", "BRIEF.md"));
    const sources = yield* fs.readFileString(path.join(fixtures, "workspace", "SOURCES.md"));
    const report = yield* fs.readFileString(path.join(fixtures, "sample-review.json"));
    yield* fs.writeFileString(path.join(root, "BRIEF.md"), brief);
    yield* fs.writeFileString(path.join(root, "SOURCES.md"), sources);
    yield* fs.writeFileString(
      path.join(root, "review.json"),
      report.replace("approved fill capacity is 600", "approved fill capacity is 650"),
    );
    const input = {
      threadId,
      title: "Product claims review",
      source: { kind: "file", path: "review.json" },
      template: "product_claims_review",
      commandId: CommandId.make("product-failed"),
    } satisfies TaskDeliverySubmitInput;
    const actor = { kind: "user" } as const;
    const invalid = yield* service.submit(input, actor);
    assert.equal(invalid.check, "failed");
    assert.equal(invalid.evidence[0]?.line, null);
    yield* fs.writeFileString(path.join(root, "review.json"), report);
    const valid = yield* service.submit(
      {
        ...input,
        commandId: CommandId.make("product-corrected"),
        replacementFor: invalid.deliveryId,
      },
      actor,
    );
    assert.equal(valid.check, "passed");
    assert.deepEqual(
      valid.questions.map(({ id, fallback }) => [id, fallback]),
      [["C3", "Ridge 600 commuter bottle."]],
    );
    const accept = (id: string, confirmedItemIds: readonly string[]) =>
      service.decide(
        {
          threadId,
          versionId: valid.id,
          commandId: CommandId.make(id),
          decision: { kind: "accept", confirmedItemIds },
        },
        "operator",
      );
    assert.isTrue(yield* Effect.isFailure(accept("forgot-conflict", [])));
    assert.equal((yield* accept("confirmed-fallback", ["C3"])).decision?.result.kind, "accept");
    yield* fs.writeFileString(path.join(root, "BRIEF.md"), `${brief}\nA changed instruction.`);
    assert.isTrue((yield* service.read({ threadId, versionId: valid.id })).version.stale);
  }).pipe(Effect.provide(testLayer)),
);

it.effect("attributes saved replies only to the runs actually dispatched to a reused thread", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const sql = yield* SqlClient.SqlClient;
    const service = yield* TaskDeliveryService;
    const sink = yield* EventSinkV2;
    const root = yield* fs.makeTempDirectoryScoped({ prefix: "synthetic-schedule-" });
    yield* create(threadId, root);
    const now = yield* DateTime.now;
    const taskId = "sample-schedule";
    yield* sql`INSERT INTO scheduled_tasks (
      task_id, title, prompt, enabled, project_id, thread_id, schedule_json, workspace_strategy_json,
      model_selection_json, runtime_mode, interaction_mode, created_by, creation_source, created_at, updated_at,
      last_run_status, run_count
    ) VALUES (
      ${taskId}, 'Synthetic', 'Review', 1, 'synthetic-project', ${threadId}, '{}', '{}',
      '{}', 'full-access', 'default', 'user', 'web', '2026-12-13T00:00:00Z', '2026-12-13T00:00:00Z',
      'succeeded', 2
    )`;
    for (const [index, trigger] of ["scheduled", "webhook", "unrelated"].entries()) {
      const messageId = MessageId.make(`user-${index}`);
      const replyId = MessageId.make(`response-${index}`);
      const runId = RunId.make(`run-${index}`);
      yield* sink.write({
        events: [
          {
            id: EventId.make(`run-event-${index}`),
            threadId,
            occurredAt: now,
            type: "run.created",
            payload: {
              id: runId,
              threadId,
              ordinal: index + 1,
              providerInstanceId: instanceId,
              modelSelection: { instanceId, model: "gpt-5.1-codex" },
              userMessageId: messageId,
              status: "completed",
              providerThreadId: null,
              rootNodeId: null,
              activeAttemptId: null,
              requestedAt: now,
              startedAt: now,
              completedAt: now,
              checkpointId: null,
              contextHandoffId: null,
            },
          },
          {
            id: EventId.make(`reply-event-${index}`),
            threadId,
            occurredAt: now,
            runId,
            type: "message.updated",
            payload: {
              id: replyId,
              threadId,
              runId,
              nodeId: null,
              role: "assistant",
              createdBy: "agent",
              creationSource: "provider",
              text: `Result of ${trigger}`,
              streaming: trigger === "unrelated",
              attachments: [],
              createdAt: now,
              updatedAt: now,
            },
          },
        ],
      });
      if (trigger === "unrelated") {
        assert.isTrue(
          yield* Effect.isFailure(
            service.submit(
              {
                threadId,
                source: { kind: "reply", messageId: replyId },
                title: trigger,
                commandId: CommandId.make(`submit-${index}`),
              },
              { kind: "user" },
            ),
          ),
        );
        continue;
      }
      yield* sql`INSERT INTO scheduled_task_dispatches
        (message_id, task_id, thread_id, dispatched_at, trigger, webhook_delivery_id)
        VALUES (${messageId}, ${taskId}, ${threadId}, ${`2026-12-13T00:0${index}:00Z`},
          ${trigger}, ${trigger === "webhook" ? "webhook-request" : null})`;
      const version = yield* service.submit(
        {
          threadId,
          source: { kind: "reply", messageId: replyId },
          title: trigger,
          commandId: CommandId.make(`submit-${index}`),
        },
        { kind: "user" },
      );
      assert.equal(version.runId, runId);
      if (trigger === "scheduled") {
        yield* service.decide(
          {
            threadId,
            versionId: version.id,
            commandId: CommandId.make("accept-scheduled"),
            decision: { kind: "accept", confirmedItemIds: [] },
          },
          "operator",
        );
      }
    }
    const runs = yield* service.scheduledRuns({ taskId: ScheduledTaskId.make(taskId) });
    assert.deepEqual(
      runs.map((run) => [run.trigger, run.deliveries[0]?.title, run.reviewed]),
      [
        ["webhook", "webhook", false],
        ["scheduled", "scheduled", true],
      ],
    );
    const webhook = yield* service.scheduledRuns({
      taskId: ScheduledTaskId.make(taskId),
      webhookDeliveryId: "webhook-request",
    });
    assert.deepEqual(
      webhook.map((run) => run.runId),
      [RunId.make("run-1")],
    );
  }).pipe(Effect.provide(testLayer)),
);

it.effect("submits completed task_graph node reports as versioned deliverables", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const sql = yield* SqlClient.SqlClient;
    const service = yield* TaskDeliveryService;
    const root = yield* fs.makeTempDirectoryScoped({ prefix: "task-graph-delivery-" });
    yield* create(threadId, root);

    const childId = ThreadId.make("graph-child-1");
    const runId = RunId.make("graph-run-1");
    const graphProjectId = ProjectId.make("project-graph");
    const graphBody = encodeJson({
      projectId: graphProjectId,
      threadId,
      revision: 1,
      phase: "completed",
      completionRule: "explicit",
      generation: 1,
      plan: {
        goal: "Ship checkout feature",
        model: { instanceId: "codex", model: "gpt-5.4" },
        mode: "full-access",
        nodes: [
          {
            id: "review",
            title: "Code review",
            task: "Review checkout diff",
            role: "general",
            after: [],
            workspace: "shared",
          },
        ],
      },
      attempts: [
        {
          id: "review",
          attempt: 1,
          state: "completed",
          rolePrompt: "Review carefully",
          roleLabel: "Reviewer",
          model: { instanceId: "codex", model: "gpt-5.4" },
          mode: "full-access",
          child: childId,
          dispatched: true,
          runId,
          sha: "a".repeat(40),
          submission: { key: "k1", summary: "All checks passed", runId },
          result: "All checks passed",
        },
      ],
    });
    const reportBody = encodeJson({
      action: "submit",
      key: "k1",
      summary: "All checks passed",
      body: "Verified checkout flow end to end.",
      evidence: ["src/checkout.ts:42"],
    });
    yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${threadId}, ${graphProjectId}, 1, 'completed', ${graphBody})`;
    yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt) VALUES(${childId}, ${threadId}, 'review', 1)`;
    yield* sql`INSERT INTO task_graph_reports(child_id, report_key, run_id, body) VALUES(${childId}, 'k1', ${runId}, ${reportBody})`;

    const submitted = yield* service.submit(
      {
        threadId,
        title: "Code review",
        source: { kind: "task_graph", nodeId: "review", attempt: 1 },
        commandId: CommandId.make("submit-graph-delivery"),
      },
      { kind: "user" },
    );
    assert.equal(submitted.source.kind, "task_graph");
    assert.equal(submitted.revision, 1);

    const detail = yield* service.read({ threadId, versionId: submitted.id });
    assert.include(detail.content, "# Code review");
    assert.include(detail.content, "Ship checkout feature");
    assert.include(detail.content, "Verified checkout flow end to end.");
    assert.include(detail.content, "src/checkout.ts:42");
    assert.isFalse(detail.version.stale);
  }).pipe(Effect.provide(testLayer)),
);
