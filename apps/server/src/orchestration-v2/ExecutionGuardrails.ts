import {
  CommandId,
  DEFAULT_SERVER_SETTINGS,
  type ExecutionGuardrailsSettings,
  type OrchestrationV2ThreadShell,
  ProjectId,
  RunId,
  ThreadId,
} from "@agentrouter/contracts";
import * as NodeSqliteClient from "@agentrouter/shared/nodeSqliteClient";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";

import * as Scheduler from "../scheduling/Scheduler.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

export const GUARDRAIL_TIMEOUT_REASON = "Execution guardrail: run wall-clock timeout exceeded.";

export const ExecutionGuardrailKind = Schema.Literals([
  "max_turns",
  "max_wall_clock",
  "max_subagent_depth",
  "max_active_subagents",
]);
export type ExecutionGuardrailKind = typeof ExecutionGuardrailKind.Type;

export class ExecutionGuardrailExceededError extends Schema.TaggedError<ExecutionGuardrailExceededError>()(
  "ExecutionGuardrailExceededError",
  {
    kind: ExecutionGuardrailKind,
    limit: Schema.Number,
    current: Schema.Number,
    threadId: Schema.optionalKey(ThreadId),
  },
) {
  override get message(): string {
    switch (this.kind) {
      case "max_turns":
        return `Execution guardrail reached: thread run limit (${this.current}/${this.limit}) exceeded.`;
      case "max_wall_clock":
        return `Execution guardrail reached: wall-clock limit (${this.limit}m) exceeded.`;
      case "max_subagent_depth":
        return `Execution guardrail reached: subagent nesting depth (${this.current}/${this.limit}) exceeded.`;
      case "max_active_subagents":
        return `Execution guardrail reached: active subagents (${this.current}/${this.limit}) exceeded.`;
    }
  }
}

const ACTIVE_RUN_STATUSES = new Set([
  "queued",
  "preparing",
  "starting",
  "running",
  "waiting",
  "interrupting",
]);

const MAX_ANCESTOR_HOPS = 32;

export class ExecutionGuardrails extends Context.Service<
  ExecutionGuardrails,
  {
    readonly resolveForProject: (
      projectId: ProjectId,
    ) => Effect.Effect<ExecutionGuardrailsSettings>;
    readonly assertCanDelegateSubagent: (input: {
      readonly parentThreadId: ThreadId;
      readonly projectId: ProjectId;
    }) => Effect.Effect<void, ExecutionGuardrailExceededError>;
    readonly assertCanStartThreadRun: (input: {
      readonly threadId: ThreadId;
      readonly projectId: ProjectId;
      readonly overrideMaxTurns?: number | null;
    }) => Effect.Effect<void, ExecutionGuardrailExceededError>;
    readonly sweepWallClockTimeouts: Effect.Effect<number>;
  }
>()("agentrouter/orchestration-v2/ExecutionGuardrails") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const threads = yield* ThreadManagement.ThreadManagementService;
  const settings = yield* ServerSettings.ServerSettingsService;

  const readSettings = settings.getSettings.pipe(
    Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
  );

  const resolveForProject = Effect.fn("ExecutionGuardrails.resolveForProject")(function* (
    projectId: ProjectId,
  ) {
    const current = yield* readSettings;
    return (
      current.projectSettingsOverrides[projectId]?.executionGuardrails ??
      current.executionGuardrails
    );
  });

  const assertCanDelegateSubagent = Effect.fn("ExecutionGuardrails.assertCanDelegateSubagent")(
    function* (input: { readonly parentThreadId: ThreadId; readonly projectId: ProjectId }) {
      const limits = yield* resolveForProject(input.projectId);
      if (limits.maxSubagentDepth === null && limits.maxActiveSubagentsPerRoot === null) return;

      let depth = 0;
      let cursor: ThreadId | null = input.parentThreadId;
      let rootThreadId: ThreadId = input.parentThreadId;
      const visited = new Set<string>();
      while (cursor !== null && depth < MAX_ANCESTOR_HOPS && !visited.has(cursor)) {
        visited.add(cursor);
        const shell: OrchestrationV2ThreadShell | null = yield* projections
          .getThreadShell(cursor)
          .pipe(Effect.orElseSucceed(() => null));
        if (!shell) break;
        rootThreadId = shell.lineage?.rootThreadId ?? shell.id;
        const parentId: ThreadId | null = shell.lineage?.parentThreadId ?? null;
        if (parentId === null) break;
        depth += 1;
        cursor = parentId;
      }

      if (limits.maxSubagentDepth !== null && depth + 1 > limits.maxSubagentDepth) {
        return yield* new ExecutionGuardrailExceededError({
          kind: "max_subagent_depth",
          limit: limits.maxSubagentDepth,
          current: depth + 1,
          threadId: input.parentThreadId,
        });
      }

      if (limits.maxActiveSubagentsPerRoot !== null) {
        const rows = yield* sql<{ readonly count: number }>`
          SELECT COUNT(DISTINCT r.thread_id) AS count
          FROM orchestration_v2_projection_runs r
          JOIN orchestration_v2_projection_threads t ON t.thread_id = r.thread_id
          WHERE t.deleted_at IS NULL
            AND r.thread_id != ${rootThreadId}
            AND json_extract(t.payload_json, '$.lineage.rootThreadId') = ${rootThreadId}
            AND r.status IN ('queued', 'preparing', 'starting', 'running', 'waiting', 'interrupting')
        `.pipe(
          NodeSqliteClient.readOnly,
          Effect.orElseSucceed(() => [{ count: 0 }]),
        );
        const activeCount = Number(rows[0]?.count ?? 0);
        if (activeCount >= limits.maxActiveSubagentsPerRoot) {
          return yield* new ExecutionGuardrailExceededError({
            kind: "max_active_subagents",
            limit: limits.maxActiveSubagentsPerRoot,
            current: activeCount + 1,
            threadId: input.parentThreadId,
          });
        }
      }
    },
  );

  const assertCanStartThreadRun = Effect.fn("ExecutionGuardrails.assertCanStartThreadRun")(
    function* (input: {
      readonly threadId: ThreadId;
      readonly projectId: ProjectId;
      readonly overrideMaxTurns?: number | null;
    }) {
      const limits = yield* resolveForProject(input.projectId);
      const effectiveLimit =
        input.overrideMaxTurns !== undefined ? input.overrideMaxTurns : limits.maxTurnsPerThread;
      if (effectiveLimit === null) return;
      const rows = yield* sql<{ readonly count: number }>`
        SELECT COUNT(*) AS count
        FROM orchestration_v2_projection_runs
        WHERE thread_id = ${input.threadId}
          AND status NOT IN ('cancelled', 'rolled_back')
      `.pipe(
        NodeSqliteClient.readOnly,
        Effect.orElseSucceed(() => [{ count: 0 }]),
      );
      const runCount = Number(rows[0]?.count ?? 0);
      if (runCount >= effectiveLimit) {
        return yield* new ExecutionGuardrailExceededError({
          kind: "max_turns",
          limit: effectiveLimit,
          current: runCount,
          threadId: input.threadId,
        });
      }
    },
  );

  const sweepWallClockTimeouts = Effect.gen(function* () {
    const currentSettings = yield* readSettings;
    const hasAnyLimit =
      currentSettings.executionGuardrails.maxRunWallClockMinutes !== null ||
      Object.values(currentSettings.projectSettingsOverrides).some(
        (override) => (override?.executionGuardrails?.maxRunWallClockMinutes ?? null) !== null,
      );
    if (!hasAnyLimit) return 0;

    const nowMs = DateTime.toEpochMillis(yield* DateTime.now);
    const rows = yield* sql<{
      readonly run_id: string;
      readonly thread_id: string;
      readonly project_id: string;
      readonly status: string;
      readonly requested_at: string;
      readonly started_at: string | null;
    }>`
        SELECT
          r.run_id,
          r.thread_id,
          t.project_id,
          r.status,
          r.requested_at,
          json_extract(r.payload_json, '$.startedAt') AS started_at
        FROM orchestration_v2_projection_runs r
        JOIN orchestration_v2_projection_threads t ON t.thread_id = r.thread_id
        WHERE t.deleted_at IS NULL
          AND r.status IN ('starting', 'running', 'waiting')
          AND NOT EXISTS (
            SELECT 1 FROM task_graph_children c
            WHERE c.child_id = r.thread_id AND c.prior_json IS NULL
          )
      `.pipe(
      NodeSqliteClient.readOnly,
      Effect.orElseSucceed(() => []),
    );

    let interrupted = 0;
    for (const row of rows) {
      if (!ACTIVE_RUN_STATUSES.has(row.status)) continue;
      const projectId = ProjectId.make(row.project_id);
      const limitMinutes =
        currentSettings.projectSettingsOverrides[projectId]?.executionGuardrails
          ?.maxRunWallClockMinutes ?? currentSettings.executionGuardrails.maxRunWallClockMinutes;
      if (limitMinutes === null) continue;
      const startedMs = Date.parse(row.started_at ?? row.requested_at);
      if (!Number.isFinite(startedMs) || nowMs - startedMs < limitMinutes * 60_000) continue;

      const runId = RunId.make(row.run_id);
      const threadId = ThreadId.make(row.thread_id);
      const result = yield* threads
        .interruptThread({
          projectId,
          threadId,
          commandId: CommandId.make(`guardrail:timeout:${runId}`),
          runId,
          reason: GUARDRAIL_TIMEOUT_REASON,
        })
        .pipe(
          Effect.as(true),
          Effect.orElseSucceed(() => false),
        );
      if (result) {
        interrupted += 1;
        yield* Effect.logWarning("Execution guardrail interrupted timed-out run", {
          projectId,
          threadId,
          runId,
          limitMinutes,
        });
      }
    }
    return interrupted;
  }).pipe(Effect.withSpan("ExecutionGuardrails.sweepWallClockTimeouts"));

  return ExecutionGuardrails.of({
    resolveForProject,
    assertCanDelegateSubagent,
    assertCanStartThreadRun,
    sweepWallClockTimeouts,
  });
});

export const layer = Layer.effect(ExecutionGuardrails, make);

export const layerWatchdog = Layer.effectDiscard(
  Effect.gen(function* () {
    const guardrails = yield* ExecutionGuardrails;
    const scheduler = yield* Scheduler.Scheduler;
    yield* scheduler.register(
      "execution-guardrails-watchdog",
      guardrails.sweepWallClockTimeouts.pipe(Effect.asVoid),
    );
  }),
);
