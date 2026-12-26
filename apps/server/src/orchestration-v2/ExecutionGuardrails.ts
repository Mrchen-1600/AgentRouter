import {
  CommandId,
  DEFAULT_SERVER_SETTINGS,
  evaluateBudgetStatus,
  type BudgetStatus,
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
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";

import * as OutboundNotificationService from "../notifications/OutboundNotificationService.ts";
import * as Scheduler from "../scheduling/Scheduler.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as RunCostLedgerService from "../usage/RunCostLedgerService.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

export const GUARDRAIL_TIMEOUT_REASON = "Execution guardrail: run wall-clock timeout exceeded.";

export const ExecutionGuardrailKind = Schema.Literals([
  "max_turns",
  "max_wall_clock",
  "max_subagent_depth",
  "max_active_subagents",
  "max_cost_usd",
  "max_total_tokens",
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
      case "max_cost_usd":
        return `Execution guardrail reached: estimated cost budget ($${this.current.toFixed(2)}/$${this.limit.toFixed(2)}) exceeded.`;
      case "max_total_tokens":
        return `Execution guardrail reached: total token budget (${Math.round(this.current).toLocaleString("en-US")}/${Math.round(this.limit).toLocaleString("en-US")}) exceeded.`;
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

export interface BudgetCheckResult {
  readonly state: "ok" | "warning";
  readonly budget: BudgetStatus | null;
}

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
      readonly overrideMaxCostUsd?: number | null;
      readonly overrideMaxTotalTokens?: number | null;
    }) => Effect.Effect<void, ExecutionGuardrailExceededError>;
    readonly assertCanAdvanceGraph: (input: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId;
      readonly maxCostUsd?: number | null;
      readonly maxTotalTokens?: number | null;
      readonly softAlertPercent?: number | null;
    }) => Effect.Effect<BudgetCheckResult, ExecutionGuardrailExceededError>;
    readonly sweepWallClockTimeouts: Effect.Effect<number>;
  }
>()("agentrouter/orchestration-v2/ExecutionGuardrails") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const threads = yield* ThreadManagement.ThreadManagementService;
  const settings = yield* ServerSettings.ServerSettingsService;
  const costLedger = yield* Effect.serviceOption(RunCostLedgerService.RunCostLedgerService);
  const notifications = yield* Effect.serviceOption(
    OutboundNotificationService.OutboundNotificationService,
  );
  const notifiedBudgetAlerts = new Set<string>();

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

  const maybeNotifyBudget = Effect.fnUntraced(function* (input: {
    readonly scopeKey: string;
    readonly projectId: ProjectId;
    readonly threadId: ThreadId;
    readonly state: "warning" | "exceeded";
    readonly estimatedCostUsd: number;
    readonly totalTokens: number;
  }) {
    if (Option.isNone(notifications)) return;
    const key = `${input.scopeKey}:${input.state}`;
    if (notifiedBudgetAlerts.has(key)) return;
    notifiedBudgetAlerts.add(key);
    if (notifiedBudgetAlerts.size > 1024) notifiedBudgetAlerts.clear();
    yield* notifications.value
      .notify({
        event: input.state === "exceeded" ? "budget.exceeded" : "budget.warning",
        threadId: input.threadId,
        projectId: input.projectId,
        title:
          input.state === "exceeded"
            ? "Execution budget limit reached"
            : "Execution budget warning",
        summary: `Estimated cost $${input.estimatedCostUsd.toFixed(2)} · ${input.totalTokens.toLocaleString("en-US")} tokens.`,
      })
      .pipe(Effect.ignore);
  });

  const enforceBudget = Effect.fnUntraced(function* (input: {
    readonly scopeKey: string;
    readonly projectId: ProjectId;
    readonly threadId: ThreadId;
    readonly estimatedCostUsd: number;
    readonly totalTokens: number;
    readonly maxCostUsd: number | null;
    readonly maxTotalTokens: number | null;
    readonly softAlertPercent: number;
  }): Effect.fn.Return<BudgetCheckResult, ExecutionGuardrailExceededError> {
    const budget = evaluateBudgetStatus({
      estimatedCostUsd: input.estimatedCostUsd,
      totalTokens: input.totalTokens,
      maxCostUsd: input.maxCostUsd,
      maxTotalTokens: input.maxTotalTokens,
      softAlertPercent: input.softAlertPercent,
    });
    if (budget === null) return { state: "ok", budget: null };

    if (budget.maxCostUsd !== null && input.estimatedCostUsd >= budget.maxCostUsd) {
      yield* maybeNotifyBudget({
        scopeKey: input.scopeKey,
        projectId: input.projectId,
        threadId: input.threadId,
        state: "exceeded",
        estimatedCostUsd: input.estimatedCostUsd,
        totalTokens: input.totalTokens,
      });
      return yield* new ExecutionGuardrailExceededError({
        kind: "max_cost_usd",
        limit: budget.maxCostUsd,
        current: input.estimatedCostUsd,
        threadId: input.threadId,
      });
    }

    if (budget.maxTotalTokens !== null && input.totalTokens >= budget.maxTotalTokens) {
      yield* maybeNotifyBudget({
        scopeKey: input.scopeKey,
        projectId: input.projectId,
        threadId: input.threadId,
        state: "exceeded",
        estimatedCostUsd: input.estimatedCostUsd,
        totalTokens: input.totalTokens,
      });
      return yield* new ExecutionGuardrailExceededError({
        kind: "max_total_tokens",
        limit: budget.maxTotalTokens,
        current: input.totalTokens,
        threadId: input.threadId,
      });
    }

    if (budget.state === "warning") {
      yield* maybeNotifyBudget({
        scopeKey: input.scopeKey,
        projectId: input.projectId,
        threadId: input.threadId,
        state: "warning",
        estimatedCostUsd: input.estimatedCostUsd,
        totalTokens: input.totalTokens,
      });
      return { state: "warning", budget };
    }

    return { state: "ok", budget };
  });

  const assertCanDelegateSubagent = Effect.fn("ExecutionGuardrails.assertCanDelegateSubagent")(
    function* (input: { readonly parentThreadId: ThreadId; readonly projectId: ProjectId }) {
      const limits = yield* resolveForProject(input.projectId);
      const hasBudgetLimit =
        limits.maxCostUsdPerThread !== null || limits.maxTotalTokensPerThread !== null;
      if (
        limits.maxSubagentDepth === null &&
        limits.maxActiveSubagentsPerRoot === null &&
        !hasBudgetLimit
      ) {
        return;
      }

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

      if (hasBudgetLimit && Option.isSome(costLedger)) {
        const threadSummary = yield* costLedger.value
          .getThreadSummary({ threadId: rootThreadId, includeSubagents: true })
          .pipe(Effect.orElseSucceed(() => null));
        if (threadSummary !== null) {
          yield* enforceBudget({
            scopeKey: `thread:${rootThreadId}`,
            projectId: input.projectId,
            threadId: input.parentThreadId,
            estimatedCostUsd: threadSummary.summary.estimatedCostUsd,
            totalTokens: threadSummary.summary.totalTokens,
            maxCostUsd: limits.maxCostUsdPerThread,
            maxTotalTokens: limits.maxTotalTokensPerThread,
            softAlertPercent: limits.budgetSoftAlertPercent,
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
      readonly overrideMaxCostUsd?: number | null;
      readonly overrideMaxTotalTokens?: number | null;
    }) {
      const limits = yield* resolveForProject(input.projectId);
      const effectiveTurnsLimit =
        input.overrideMaxTurns !== undefined ? input.overrideMaxTurns : limits.maxTurnsPerThread;
      if (effectiveTurnsLimit !== null) {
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
        if (runCount >= effectiveTurnsLimit) {
          return yield* new ExecutionGuardrailExceededError({
            kind: "max_turns",
            limit: effectiveTurnsLimit,
            current: runCount,
            threadId: input.threadId,
          });
        }
      }

      const effectiveMaxCostUsd =
        input.overrideMaxCostUsd !== undefined
          ? input.overrideMaxCostUsd
          : limits.maxCostUsdPerThread;
      const effectiveMaxTotalTokens =
        input.overrideMaxTotalTokens !== undefined
          ? input.overrideMaxTotalTokens
          : limits.maxTotalTokensPerThread;

      if (
        (effectiveMaxCostUsd !== null || effectiveMaxTotalTokens !== null) &&
        Option.isSome(costLedger)
      ) {
        const threadSummary = yield* costLedger.value
          .getThreadSummary({ threadId: input.threadId, includeSubagents: true })
          .pipe(Effect.orElseSucceed(() => null));
        if (threadSummary !== null) {
          yield* enforceBudget({
            scopeKey: `thread:${threadSummary.rootThreadId}`,
            projectId: input.projectId,
            threadId: input.threadId,
            estimatedCostUsd: threadSummary.summary.estimatedCostUsd,
            totalTokens: threadSummary.summary.totalTokens,
            maxCostUsd: effectiveMaxCostUsd,
            maxTotalTokens: effectiveMaxTotalTokens,
            softAlertPercent: limits.budgetSoftAlertPercent,
          });
        }
      }
    },
  );

  const assertCanAdvanceGraph = Effect.fn("ExecutionGuardrails.assertCanAdvanceGraph")(
    function* (input: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId;
      readonly maxCostUsd?: number | null;
      readonly maxTotalTokens?: number | null;
      readonly softAlertPercent?: number | null;
    }): Effect.fn.Return<BudgetCheckResult, ExecutionGuardrailExceededError> {
      const limits = yield* resolveForProject(input.projectId);
      const effectiveMaxCostUsd =
        input.maxCostUsd !== undefined && input.maxCostUsd !== null
          ? input.maxCostUsd
          : limits.maxCostUsdPerThread;
      const effectiveMaxTotalTokens =
        input.maxTotalTokens !== undefined && input.maxTotalTokens !== null
          ? input.maxTotalTokens
          : limits.maxTotalTokensPerThread;
      const effectiveSoftAlertPercent =
        input.softAlertPercent !== undefined && input.softAlertPercent !== null
          ? input.softAlertPercent
          : limits.budgetSoftAlertPercent;

      if (
        (effectiveMaxCostUsd === null && effectiveMaxTotalTokens === null) ||
        Option.isNone(costLedger)
      ) {
        return { state: "ok", budget: null };
      }

      const graphSummary = yield* costLedger.value
        .getGraphSummary({ projectId: input.projectId, threadId: input.threadId })
        .pipe(Effect.orElseSucceed(() => null));
      if (graphSummary === null) return { state: "ok", budget: null };

      return yield* enforceBudget({
        scopeKey: `graph:${input.threadId}`,
        projectId: input.projectId,
        threadId: input.threadId,
        estimatedCostUsd: graphSummary.summary.estimatedCostUsd,
        totalTokens: graphSummary.summary.totalTokens,
        maxCostUsd: effectiveMaxCostUsd,
        maxTotalTokens: effectiveMaxTotalTokens,
        softAlertPercent: effectiveSoftAlertPercent,
      });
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
    assertCanAdvanceGraph,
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
