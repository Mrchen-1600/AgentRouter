import {
  CheckpointScopeId,
  DEFAULT_SERVER_SETTINGS,
  ProjectId,
  RunId,
  ThreadId,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FiberMap from "effect/FiberMap";
import * as FiberSet from "effect/FiberSet";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

import * as CustomAutomationService from "../automation/CustomAutomationService.ts";
import * as PullRequestService from "../pullRequest/PullRequestService.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as VcsStatusBroadcaster from "../vcs/VcsStatusBroadcaster.ts";
import * as WorkspaceEntries from "../workspace/WorkspaceEntries.ts";
import * as CheckpointCapture from "./CheckpointCaptureService.ts";
import * as Option from "effect/Option";
import * as FileMetadataService from "../files/FileMetadataService.ts";
import * as KnowledgeService from "../knowledge/KnowledgeService.ts";
import * as RunCostLedgerService from "../usage/RunCostLedgerService.ts";
import * as ProjectionStore from "./ProjectionStore.ts";

export class RunFinalizationError extends Schema.TaggedError<RunFinalizationError>()(
  "RunFinalizationError",
  {
    threadId: ThreadId,
    runId: RunId,
    scopeId: CheckpointScopeId,
    operation: Schema.Literals(["capture-checkpoint", "refresh-workspace"]),
    cause: Schema.Defect(),
  },
) {}

export class RunFinalizationRefreshError extends Schema.TaggedError<RunFinalizationRefreshError>()(
  "RunFinalizationRefreshError",
  { cwd: Schema.String, cause: Schema.Defect() },
) {}

export class RunFinalizationObserver extends Context.Reference<{
  readonly refreshAfterTurn: (projectId: ProjectId) => Effect.Effect<void>;
  readonly refresh: (input: {
    readonly cwd: string;
    readonly threadId: ThreadId;
    readonly runId: RunId;
  }) => Effect.Effect<void, RunFinalizationRefreshError>;
}>("agentrouter/orchestration-v2/RunFinalizationObserver", {
  defaultValue: () => ({ refresh: () => Effect.void, refreshAfterTurn: () => Effect.void }),
}) {}

export class RunFinalizationService extends Context.Service<
  RunFinalizationService,
  {
    readonly finalize: (input: {
      readonly threadId: ThreadId;
      readonly runId: RunId;
      readonly scopeId: CheckpointScopeId;
    }) => Effect.Effect<void, RunFinalizationError>;
  }
>()("agentrouter/orchestration-v2/RunFinalizationService") {}

const make = Effect.gen(function* () {
  const checkpointCapture = yield* CheckpointCapture.CheckpointCaptureServiceV2;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const observer = yield* RunFinalizationObserver;

  const finalize: RunFinalizationService["Service"]["finalize"] = Effect.fn(
    "RunFinalizationService.finalize",
  )(function* (input) {
    yield* checkpointCapture
      .execute(input)
      .pipe(
        Effect.mapError(
          (cause) => new RunFinalizationError({ ...input, operation: "capture-checkpoint", cause }),
        ),
      );
    const projection = yield* projections
      .getCheckpointContext(input.threadId)
      .pipe(
        Effect.mapError(
          (cause) => new RunFinalizationError({ ...input, operation: "refresh-workspace", cause }),
        ),
      );
    const cwd = projection.checkpointScopes.find((scope) => scope.id === input.scopeId)?.cwd;
    if (cwd !== undefined) {
      // Retrying a display refresh after the checkpoint is durable blocks the next turn.
      yield* observer.refresh({ cwd, threadId: input.threadId, runId: input.runId }).pipe(
        Effect.catchTags({
          RunFinalizationRefreshError: (cause) =>
            Effect.logWarning("Failed to refresh workspace after checkpoint capture", {
              ...input,
              cause,
            }),
        }),
      );
    }
  });
  return RunFinalizationService.of({ finalize });
});

export const layer = Layer.effect(RunFinalizationService, make);

const DEFAULT_KNOWLEDGE_AUTO_EVAL_DEBOUNCE_SECONDS =
  DEFAULT_SERVER_SETTINGS.automationHooks.knowledgeAutoDistillDebounceSeconds;

export const layerObserver = Layer.effect(
  RunFinalizationObserver,
  Effect.gen(function* () {
    const workspaceEntries = yield* WorkspaceEntries.WorkspaceEntries;
    const vcsStatus = yield* VcsStatusBroadcaster.VcsStatusBroadcaster;
    const projections = yield* ProjectionStore.ProjectionStoreV2;
    const pullRequests = yield* PullRequestService.PullRequestService;
    const fileMetadata = yield* Effect.serviceOption(FileMetadataService.FileMetadataService);
    const knowledge = yield* Effect.serviceOption(KnowledgeService.KnowledgeService);
    const costLedger = yield* Effect.serviceOption(RunCostLedgerService.RunCostLedgerService);
    const customAutomations = yield* Effect.serviceOption(
      CustomAutomationService.CustomAutomationService,
    );
    const serverSettings = yield* Effect.serviceOption(ServerSettings.ServerSettingsService);
    const pullRequestLookups = yield* FiberMap.make<string>();
    const knowledgeEvaluations = yield* FiberMap.make<ThreadId>();
    const pendingKnowledgeRuns = new Map<ThreadId, Set<RunId>>();
    const customActionRuns = yield* FiberSet.make();
    const resolveDebounceSeconds = (projectId: ProjectId | null) =>
      Option.isNone(serverSettings)
        ? Effect.succeed(DEFAULT_KNOWLEDGE_AUTO_EVAL_DEBOUNCE_SECONDS)
        : serverSettings.value.getSettings.pipe(
            Effect.map((current) => {
              const override = projectId
                ? current.projectSettingsOverrides?.[projectId]
                : undefined;
              return (
                override?.automationHooks?.knowledgeAutoDistillDebounceSeconds ??
                current.automationHooks?.knowledgeAutoDistillDebounceSeconds ??
                DEFAULT_KNOWLEDGE_AUTO_EVAL_DEBOUNCE_SECONDS
              );
            }),
            Effect.orElseSucceed(() => DEFAULT_KNOWLEDGE_AUTO_EVAL_DEBOUNCE_SECONDS),
          );
    return {
      refreshAfterTurn: pullRequests.refreshAfterTurn,
      refresh: Effect.fn("RunFinalizationService.refresh")(
        function* ({ cwd, threadId, runId }) {
          const [, local] = yield* Effect.all(
            [
              workspaceEntries.refresh(cwd),
              vcsStatus.refreshLocalStatus(cwd),
              ...(Option.isSome(fileMetadata)
                ? [fileMetadata.value.recordRunAttributions({ cwd, threadId, runId })]
                : []),
              ...(Option.isSome(costLedger)
                ? [
                    costLedger.value.recordRun({ threadId, runId }).pipe(
                      Effect.asVoid,
                      Effect.catchCause((cause) =>
                        Effect.logWarning("Failed to record run cost ledger during finalization", {
                          threadId,
                          runId,
                          cause,
                        }),
                      ),
                    ),
                  ]
                : []),
              ...(Option.isSome(knowledge)
                ? [
                    knowledge.value.recordSubagentRunToBlackboard({ cwd, threadId, runId }).pipe(
                      Effect.catchCause((cause) =>
                        Effect.logWarning("Failed to mirror subagent output to task blackboard", {
                          threadId,
                          runId,
                          cause,
                        }),
                      ),
                    ),
                  ]
                : []),
            ],
            { concurrency: "unbounded" },
          );
          if (Option.isSome(knowledge)) {
            let pendingBatch = pendingKnowledgeRuns.get(threadId);
            if (!pendingBatch) {
              pendingBatch = new Set<RunId>();
              pendingKnowledgeRuns.set(threadId, pendingBatch);
            }
            pendingBatch.add(runId);

            const initialShell = yield* projections
              .getThreadShell(threadId)
              .pipe(Effect.orElseSucceed(() => null));
            const debounceSeconds = yield* resolveDebounceSeconds(initialShell?.projectId ?? null);
            // Debounce per thread while accumulating runIds so quick follow-ups never drop earlier edits.
            yield* Effect.sleep(`${debounceSeconds} seconds`).pipe(
              Effect.andThen(
                projections.getThreadShell(threadId).pipe(Effect.orElseSucceed(() => null)),
              ),
              Effect.flatMap((shell) => {
                if (!shell) {
                  pendingKnowledgeRuns.delete(threadId);
                  return Effect.void;
                }
                if (shell.activeRunId !== null && shell.activeRunId !== runId) {
                  return Effect.void;
                }
                const batch = [...(pendingKnowledgeRuns.get(threadId) ?? [runId])];
                return knowledge.value
                  .evaluateRunForKnowledge({ cwd, threadId, runId, runIds: batch })
                  .pipe(
                    Effect.tap(() =>
                      Effect.sync(() => {
                        const current = pendingKnowledgeRuns.get(threadId);
                        if (!current) return;
                        for (const doneId of batch) current.delete(doneId);
                        if (current.size === 0) pendingKnowledgeRuns.delete(threadId);
                      }),
                    ),
                    Effect.asVoid,
                  );
              }),
              Effect.catchCause((cause) =>
                Effect.logWarning("Failed to evaluate run for project knowledge", {
                  threadId,
                  runId,
                  cause,
                }),
              ),
              FiberMap.run(knowledgeEvaluations, threadId),
            );
          }
          if (Option.isSome(customAutomations)) {
            yield* FiberSet.run(
              customActionRuns,
              customAutomations.value.runForTurnCompleted({ cwd, threadId, runId }).pipe(
                Effect.asVoid,
                Effect.catchCause((cause) =>
                  Effect.logWarning("Failed to execute custom post-run automations", {
                    threadId,
                    runId,
                    cause,
                  }),
                ),
              ),
            );
          }
          if (local.refName === null || local.isDefaultRef) return;
          const thread = yield* projections.getThreadShell(threadId);
          if (!thread || thread.branch !== local.refName) return;
          if (thread.activeRunId !== null && thread.activeRunId !== runId) return;
          // The forge CLI can take minutes, so the next turn must not wait for it. A newer
          // turn's lookup replaces a running one instead of queueing behind the cwd's lock.
          yield* vcsStatus.refreshPullRequestStatus(cwd).pipe(
            Effect.catch((error) =>
              Effect.logWarning("failed to refresh pull request status after run completion", {
                threadId,
                cwd,
                detail: error.message,
              }),
            ),
            FiberMap.run(pullRequestLookups, cwd),
          );
        },
        (effect, { cwd }) =>
          effect.pipe(Effect.mapError((cause) => new RunFinalizationRefreshError({ cwd, cause }))),
      ),
    };
  }),
);
