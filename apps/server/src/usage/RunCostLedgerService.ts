import {
  DEFAULT_SERVER_SETTINGS,
  CostLedgerReadError,
  GraphRecord,
  OrchestrationV2ProviderTurnJson,
  OrchestrationV2RunJson,
  ProjectId,
  ProviderInstanceId,
  RunId,
  ThreadId,
  evaluateBudgetStatus,
  inferModelFamily,
  type CostLedgerCoverage,
  type CostLedgerSummary,
  type GraphCostSummary,
  type GraphCostSummaryInput,
  type GraphNodeCostSummary,
  type OrchestrationV2ProviderTurn,
  type OrchestrationV2Run,
  type OrchestrationV2ThreadShell,
  type RunCostLedgerEntry,
  type ThreadCostSummary,
  type ThreadCostSummaryInput,
  type UsageCostSource,
  type UsageTokenTotals,
} from "@agentrouter/contracts";
import * as NodeSqliteClient from "@agentrouter/shared/nodeSqliteClient";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as SqlClient from "effect/sql/SqlClient";

import * as OutboundNotificationService from "../notifications/OutboundNotificationService.ts";
import * as EventSink from "../orchestration-v2/EventSink.ts";
import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import { forkParked } from "../serverActivation.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as ModelPricingService from "./ModelPricingService.ts";

const TERMINAL_RUN_STATUSES = new Set([
  "completed",
  "failed",
  "interrupted",
  "cancelled",
  "rolled_back",
]);

const decodeRunPayload = Schema.decodeUnknownEffect(Schema.fromJsonString(OrchestrationV2RunJson));
const decodeProviderTurnPayload = Schema.decodeUnknownEffect(
  Schema.fromJsonString(OrchestrationV2ProviderTurnJson),
);
const decodeGraphRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphRecord));

interface LedgerRow {
  readonly run_id: string;
  readonly thread_id: string;
  readonly root_thread_id: string;
  readonly project_id: string;
  readonly graph_thread_id: string | null;
  readonly graph_node_id: string | null;
  readonly graph_attempt: number | null;
  readonly provider_instance_id: string;
  readonly model: string;
  readonly model_family: string;
  readonly uncached_input_tokens: number;
  readonly cached_input_tokens: number;
  readonly cache_creation_tokens: number;
  readonly output_tokens: number;
  readonly reasoning_tokens: number;
  readonly total_tokens: number;
  readonly estimated_cost_usd: number;
  readonly cost_source: string;
  readonly coverage: string;
  readonly duration_ms: number;
  readonly recorded_at: string;
}

const EMPTY_TOTALS: UsageTokenTotals = {
  uncachedInputTokens: 0,
  cachedInputTokens: 0,
  cacheCreationTokens: 0,
  outputTokens: 0,
  reasoningTokens: 0,
};

function sumTokenTotals(totals: UsageTokenTotals): number {
  return (
    totals.uncachedInputTokens +
    totals.cachedInputTokens +
    totals.cacheCreationTokens +
    totals.outputTokens
  );
}

function addTotals(left: UsageTokenTotals, right: UsageTokenTotals): UsageTokenTotals {
  return {
    uncachedInputTokens: left.uncachedInputTokens + right.uncachedInputTokens,
    cachedInputTokens: left.cachedInputTokens + right.cachedInputTokens,
    cacheCreationTokens: left.cacheCreationTokens + right.cacheCreationTokens,
    outputTokens: left.outputTokens + right.outputTokens,
    reasoningTokens: left.reasoningTokens + right.reasoningTokens,
  };
}

function normalizeCostSource(value: string): UsageCostSource {
  if (value === "providerReported" || value === "modelPriced") return value;
  return "unpriced";
}

function normalizeCoverage(value: string): CostLedgerCoverage {
  if (value === "complete" || value === "partial") return value;
  return "unavailable";
}

function aggregateLedgerRows(rows: readonly LedgerRow[]): CostLedgerSummary {
  if (rows.length === 0) {
    return {
      totals: EMPTY_TOTALS,
      totalTokens: 0,
      estimatedCostUsd: 0,
      costSource: "unpriced",
      coverage: "complete",
      durationMs: 0,
      runCount: 0,
      unpricedRunCount: 0,
      unavailableRunCount: 0,
    };
  }

  let totals = EMPTY_TOTALS;
  let estimatedCostUsd = 0;
  let durationMs = 0;
  let providerReportedCount = 0;
  let modelPricedCount = 0;
  let unpricedRunCount = 0;
  let completeCount = 0;
  let unavailableRunCount = 0;

  for (const row of rows) {
    totals = addTotals(totals, {
      uncachedInputTokens: Math.max(0, Math.trunc(row.uncached_input_tokens)),
      cachedInputTokens: Math.max(0, Math.trunc(row.cached_input_tokens)),
      cacheCreationTokens: Math.max(0, Math.trunc(row.cache_creation_tokens)),
      outputTokens: Math.max(0, Math.trunc(row.output_tokens)),
      reasoningTokens: Math.max(0, Math.trunc(row.reasoning_tokens)),
    });
    estimatedCostUsd += Number.isFinite(row.estimated_cost_usd) ? row.estimated_cost_usd : 0;
    durationMs += Math.max(0, Math.trunc(row.duration_ms));

    const source = normalizeCostSource(row.cost_source);
    if (source === "providerReported") providerReportedCount += 1;
    else if (source === "modelPriced") modelPricedCount += 1;
    else unpricedRunCount += 1;

    const coverage = normalizeCoverage(row.coverage);
    if (coverage === "complete") completeCount += 1;
    else if (coverage === "unavailable") unavailableRunCount += 1;
  }

  const costSource: UsageCostSource =
    providerReportedCount === rows.length
      ? "providerReported"
      : providerReportedCount + modelPricedCount > 0
        ? "modelPriced"
        : "unpriced";

  const coverage: CostLedgerCoverage =
    completeCount === rows.length
      ? "complete"
      : unavailableRunCount === rows.length
        ? "unavailable"
        : "partial";

  return {
    totals,
    totalTokens: sumTokenTotals(totals),
    estimatedCostUsd: Math.round(estimatedCostUsd * 1_000_000) / 1_000_000,
    costSource,
    coverage,
    durationMs,
    runCount: rows.length,
    unpricedRunCount,
    unavailableRunCount,
  };
}

function extractTurnUsage(turns: readonly OrchestrationV2ProviderTurn[]): {
  readonly totals: UsageTokenTotals;
  readonly coverage: CostLedgerCoverage;
  readonly observedModel: string | null;
} {
  if (turns.length === 0) {
    return { totals: EMPTY_TOTALS, coverage: "unavailable", observedModel: null };
  }

  let totals = EMPTY_TOTALS;
  let observedModel: string | null = null;
  let completeCount = 0;
  let partialCount = 0;
  let unavailableCount = 0;

  for (const turn of turns) {
    const settled = turn.turnTokenUsage;
    if (settled !== undefined) {
      if (observedModel === null && settled.models && settled.models.length > 0) {
        observedModel = settled.models[0] ?? null;
      }
      if (settled.usageStatus === "unavailable") {
        unavailableCount += 1;
        continue;
      }
      const cachedInputTokens = settled.cachedInputTokens ?? 0;
      const cacheCreationTokens = settled.cacheCreationTokens ?? 0;
      const totalInput = settled.inputTokens ?? cachedInputTokens + cacheCreationTokens;
      const uncachedMain = Math.max(0, totalInput - cachedInputTokens - cacheCreationTokens);
      const otherInput = settled.otherUsage?.inputTokens ?? 0;
      const otherOutput = settled.otherUsage?.outputTokens ?? 0;
      const outputTokens = (settled.outputTokens ?? 0) + otherOutput;
      const reasoningTokens = Math.min(outputTokens, settled.reasoningTokens ?? 0);

      totals = addTotals(totals, {
        uncachedInputTokens: uncachedMain + otherInput,
        cachedInputTokens,
        cacheCreationTokens,
        outputTokens,
        reasoningTokens,
      });
      if (settled.usageStatus === "complete") completeCount += 1;
      else partialCount += 1;
      continue;
    }

    const live = turn.tokenUsage;
    if (
      live !== undefined &&
      (live.inputTokens !== undefined || live.outputTokens !== undefined || live.usedTokens > 0)
    ) {
      const cachedInputTokens = live.cachedInputTokens ?? 0;
      const rawInput = live.inputTokens ?? Math.max(0, live.usedTokens - (live.outputTokens ?? 0));
      const uncachedInputTokens = Math.max(0, rawInput - cachedInputTokens);
      const outputTokens = live.outputTokens ?? 0;
      const reasoningTokens = Math.min(outputTokens, live.reasoningOutputTokens ?? 0);
      totals = addTotals(totals, {
        uncachedInputTokens,
        cachedInputTokens,
        cacheCreationTokens: 0,
        outputTokens,
        reasoningTokens,
      });
      partialCount += 1;
      continue;
    }

    unavailableCount += 1;
  }

  const coverage: CostLedgerCoverage =
    completeCount === turns.length
      ? "complete"
      : completeCount + partialCount > 0
        ? "partial"
        : unavailableCount > 0
          ? "unavailable"
          : "unavailable";

  return { totals, coverage, observedModel };
}

function runDurationMs(run: OrchestrationV2Run): number {
  const start = run.startedAt ?? run.requestedAt;
  const end = run.completedAt;
  if (end === null) return 0;
  return Math.max(0, DateTime.toEpochMillis(end) - DateTime.toEpochMillis(start));
}

export interface BudgetNotificationInput {
  readonly scopeKey: string;
  readonly projectId: ProjectId;
  readonly threadId: ThreadId;
  readonly state: "warning" | "exceeded";
  readonly estimatedCostUsd: number;
  readonly totalTokens: number;
  readonly maxCostUsd: number | null;
  readonly maxTotalTokens: number | null;
  readonly title?: string | undefined;
}

export class RunCostLedgerService extends Context.Service<
  RunCostLedgerService,
  {
    readonly recordRun: (input: {
      readonly threadId: ThreadId;
      readonly runId: RunId;
    }) => Effect.Effect<RunCostLedgerEntry | null, CostLedgerReadError>;
    readonly getThreadSummary: (
      input: ThreadCostSummaryInput,
    ) => Effect.Effect<ThreadCostSummary, CostLedgerReadError>;
    readonly getGraphSummary: (
      input: GraphCostSummaryInput,
    ) => Effect.Effect<GraphCostSummary, CostLedgerReadError>;
    readonly notifyBudgetThreshold: (input: BudgetNotificationInput) => Effect.Effect<void>;
    readonly start: Effect.Effect<void, never, Scope.Scope>;
  }
>()("agentrouter/usage/RunCostLedgerService") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const pricing = yield* ModelPricingService.ModelPricingService;
  const settingsService = yield* ServerSettings.ServerSettingsService;
  const events = yield* Effect.serviceOption(EventSink.EventSinkV2);
  const notifications = yield* Effect.serviceOption(
    OutboundNotificationService.OutboundNotificationService,
  );
  const notifiedThresholds = new Set<string>();

  const storageError = (detail: string) => (cause: unknown) =>
    new CostLedgerReadError({ reason: "storage", detail, cause });

  const resolveGraphAttribution = Effect.fnUntraced(function* (threadId: ThreadId) {
    // Walk parent lineage so subagents spawned inside a TaskGraph node attribute to that node.
    let cursor: ThreadId | null = threadId;
    const visited = new Set<string>();
    while (cursor !== null && !visited.has(cursor) && visited.size < 16) {
      visited.add(cursor);
      const [row] = yield* sql<{
        readonly thread_id: string;
        readonly node_id: string;
        readonly attempt: number;
      }>`
        SELECT thread_id, node_id, attempt
        FROM task_graph_children
        WHERE child_id = ${cursor}
        LIMIT 1
      `.pipe(
        NodeSqliteClient.readOnly,
        Effect.orElseSucceed(() => []),
      );
      if (row) {
        return {
          graphThreadId: ThreadId.make(row.thread_id),
          graphNodeId: row.node_id,
          graphAttempt: Math.max(0, Math.trunc(row.attempt)),
        };
      }
      const shell: OrchestrationV2ThreadShell | null = yield* projections
        .getThreadShell(cursor)
        .pipe(Effect.orElseSucceed(() => null));
      cursor = shell?.lineage?.parentThreadId ?? null;
    }
    return { graphThreadId: null, graphNodeId: null, graphAttempt: null };
  });

  const recordRun: RunCostLedgerService["Service"]["recordRun"] = Effect.fn(
    "RunCostLedgerService.recordRun",
  )(function* (input) {
    const [runRow] = yield* sql<{ readonly payload_json: string; readonly provider: string }>`
      SELECT payload_json, provider
      FROM orchestration_v2_projection_runs
      WHERE run_id = ${input.runId} AND thread_id = ${input.threadId}
      LIMIT 1
    `.pipe(NodeSqliteClient.readOnly, Effect.mapError(storageError("Failed to read run record.")));
    if (!runRow) return null;

    const run = yield* decodeRunPayload(runRow.payload_json).pipe(
      Effect.mapError(storageError("Failed to decode run record.")),
    );
    const shell = yield* projections
      .getThreadShell(input.threadId)
      .pipe(Effect.mapError(storageError("Failed to load thread shell.")));
    if (!shell) return null;

    const turnRows = yield* sql<{ readonly payload_json: string }>`
      SELECT pt.payload_json
      FROM orchestration_v2_projection_provider_turns pt
      WHERE pt.thread_id = ${input.threadId}
        AND (
          pt.run_attempt_id IN (
            SELECT attempt_id
            FROM orchestration_v2_projection_run_attempts
            WHERE run_id = ${input.runId}
          )
          OR pt.provider_turn_id IN (
            SELECT provider_turn_id
            FROM orchestration_v2_projection_run_attempts
            WHERE run_id = ${input.runId} AND provider_turn_id IS NOT NULL
          )
        )
      ORDER BY pt.ordinal ASC
    `.pipe(
      NodeSqliteClient.readOnly,
      Effect.mapError(storageError("Failed to read provider turns for run.")),
    );

    const providerTurns: OrchestrationV2ProviderTurn[] = [];
    for (const row of turnRows) {
      const decoded = yield* decodeProviderTurnPayload(row.payload_json).pipe(
        Effect.orElseSucceed(() => null),
      );
      if (decoded !== null) providerTurns.push(decoded);
    }

    const extracted = extractTurnUsage(providerTurns);
    const model = extracted.observedModel ?? run.modelSelection.model;
    const settings = yield* settingsService.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const driver =
      settings.providerInstances[run.modelSelection.instanceId]?.driver ?? runRow.provider;
    const modelFamily = inferModelFamily({ model, driver });

    const priced =
      extracted.coverage === "unavailable"
        ? { costUsd: 0, costSource: "unpriced" as const }
        : yield* pricing.priceRecord({
            model,
            totals: extracted.totals,
          });

    const graphAttr = yield* resolveGraphAttribution(input.threadId);
    const totalTokens = sumTokenTotals(extracted.totals);
    const durationMs = runDurationMs(run);
    const recordedAt = DateTime.formatIso(yield* DateTime.now);
    const rootThreadId = shell.lineage?.rootThreadId ?? shell.id;
    const estimatedCostUsd = Math.max(0, Math.round(priced.costUsd * 1_000_000) / 1_000_000);

    yield* sql`
      INSERT INTO run_cost_ledger (
        run_id,
        thread_id,
        root_thread_id,
        project_id,
        graph_thread_id,
        graph_node_id,
        graph_attempt,
        provider_instance_id,
        model,
        model_family,
        uncached_input_tokens,
        cached_input_tokens,
        cache_creation_tokens,
        output_tokens,
        reasoning_tokens,
        total_tokens,
        estimated_cost_usd,
        cost_source,
        coverage,
        duration_ms,
        recorded_at
      )
      VALUES (
        ${run.id},
        ${run.threadId},
        ${rootThreadId},
        ${shell.projectId},
        ${graphAttr.graphThreadId},
        ${graphAttr.graphNodeId},
        ${graphAttr.graphAttempt},
        ${run.modelSelection.instanceId},
        ${model},
        ${modelFamily},
        ${extracted.totals.uncachedInputTokens},
        ${extracted.totals.cachedInputTokens},
        ${extracted.totals.cacheCreationTokens},
        ${extracted.totals.outputTokens},
        ${extracted.totals.reasoningTokens},
        ${totalTokens},
        ${estimatedCostUsd},
        ${priced.costSource},
        ${extracted.coverage},
        ${durationMs},
        ${recordedAt}
      )
      ON CONFLICT(run_id) DO UPDATE SET
        root_thread_id = excluded.root_thread_id,
        graph_thread_id = excluded.graph_thread_id,
        graph_node_id = excluded.graph_node_id,
        graph_attempt = excluded.graph_attempt,
        model = excluded.model,
        model_family = excluded.model_family,
        uncached_input_tokens = excluded.uncached_input_tokens,
        cached_input_tokens = excluded.cached_input_tokens,
        cache_creation_tokens = excluded.cache_creation_tokens,
        output_tokens = excluded.output_tokens,
        reasoning_tokens = excluded.reasoning_tokens,
        total_tokens = excluded.total_tokens,
        estimated_cost_usd = excluded.estimated_cost_usd,
        cost_source = excluded.cost_source,
        coverage = excluded.coverage,
        duration_ms = excluded.duration_ms,
        recorded_at = excluded.recorded_at
    `.pipe(Effect.mapError(storageError("Failed to persist run cost ledger entry.")));

    return {
      runId: run.id,
      threadId: run.threadId,
      rootThreadId,
      projectId: shell.projectId,
      graphThreadId: graphAttr.graphThreadId,
      graphNodeId: graphAttr.graphNodeId,
      graphAttempt: graphAttr.graphAttempt,
      providerInstanceId: ProviderInstanceId.make(run.modelSelection.instanceId),
      model,
      modelFamily,
      totals: extracted.totals,
      totalTokens,
      estimatedCostUsd,
      costSource: priced.costSource,
      coverage: extracted.coverage,
      durationMs,
      recordedAt,
    } satisfies RunCostLedgerEntry;
  });

  const backfillMissingRuns = Effect.fnUntraced(function* (threadIds: readonly ThreadId[]) {
    for (const threadId of threadIds) {
      const missing = yield* sql<{ readonly run_id: string }>`
        SELECT r.run_id
        FROM orchestration_v2_projection_runs r
        LEFT JOIN run_cost_ledger l ON l.run_id = r.run_id
        WHERE r.thread_id = ${threadId}
          AND r.status IN ('completed', 'failed', 'interrupted', 'cancelled')
          AND l.run_id IS NULL
      `.pipe(
        NodeSqliteClient.readOnly,
        Effect.orElseSucceed(() => []),
      );
      for (const row of missing) {
        yield* recordRun({ threadId, runId: RunId.make(row.run_id) }).pipe(Effect.ignore);
      }
    }
  });

  const getThreadSummary: RunCostLedgerService["Service"]["getThreadSummary"] = Effect.fn(
    "RunCostLedgerService.getThreadSummary",
  )(function* (input) {
    const includeSubagents = input.includeSubagents !== false;
    const shell = yield* projections
      .getThreadShell(input.threadId)
      .pipe(Effect.mapError(storageError("Failed to load thread shell.")));
    const rootThreadId = shell?.lineage?.rootThreadId ?? input.threadId;

    const scopedThreadRows = includeSubagents
      ? yield* sql<{ readonly thread_id: string }>`
          SELECT thread_id
          FROM orchestration_v2_projection_threads
          WHERE thread_id = ${rootThreadId}
            OR json_extract(payload_json, '$.lineage.rootThreadId') = ${rootThreadId}
        `.pipe(
          NodeSqliteClient.readOnly,
          Effect.orElseSucceed(() => [{ thread_id: input.threadId }]),
        )
      : [{ thread_id: input.threadId }];

    const threadIds = [...new Set(scopedThreadRows.map((row) => ThreadId.make(row.thread_id)))];
    yield* backfillMissingRuns(threadIds);

    const rows = includeSubagents
      ? yield* sql<LedgerRow>`
          SELECT * FROM run_cost_ledger
          WHERE root_thread_id = ${rootThreadId} OR thread_id = ${rootThreadId}
          ORDER BY recorded_at ASC
        `.pipe(
          NodeSqliteClient.readOnly,
          Effect.mapError(storageError("Failed to query thread cost ledger.")),
        )
      : yield* sql<LedgerRow>`
          SELECT * FROM run_cost_ledger
          WHERE thread_id = ${input.threadId}
          ORDER BY recorded_at ASC
        `.pipe(
          NodeSqliteClient.readOnly,
          Effect.mapError(storageError("Failed to query thread cost ledger.")),
        );

    const summary = aggregateLedgerRows(rows);
    const grouped = new Map<string, LedgerRow[]>();
    for (const row of rows) {
      const list = grouped.get(row.thread_id);
      if (list) list.push(row);
      else grouped.set(row.thread_id, [row]);
    }
    const byThread = [...grouped.entries()].map(([tid, groupRows]) => ({
      threadId: ThreadId.make(tid),
      summary: aggregateLedgerRows(groupRows),
    }));

    const settings = yield* settingsService.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const projectId = shell?.projectId ?? (rows[0] ? ProjectId.make(rows[0].project_id) : null);
    const guardrails =
      (projectId !== null
        ? settings.projectSettingsOverrides[projectId]?.executionGuardrails
        : undefined) ?? settings.executionGuardrails;
    const budget = evaluateBudgetStatus({
      estimatedCostUsd: summary.estimatedCostUsd,
      totalTokens: summary.totalTokens,
      maxCostUsd: guardrails.maxCostUsdPerThread,
      maxTotalTokens: guardrails.maxTotalTokensPerThread,
      softAlertPercent: guardrails.budgetSoftAlertPercent,
    });

    return {
      threadId: input.threadId,
      rootThreadId,
      summary,
      byThread,
      budget,
    } satisfies ThreadCostSummary;
  });

  const getGraphSummary: RunCostLedgerService["Service"]["getGraphSummary"] = Effect.fn(
    "RunCostLedgerService.getGraphSummary",
  )(function* (input) {
    // Include subagents spawned inside graph nodes so on-demand budget checks cannot miss them before the event worker catches up.
    const childRows = yield* sql<{ readonly thread_id: string }>`
      WITH RECURSIVE graph_threads(thread_id, depth) AS (
        SELECT child_id, 0
        FROM task_graph_children
        WHERE thread_id = ${input.threadId}
        UNION
        SELECT t.thread_id, gt.depth + 1
        FROM orchestration_v2_projection_threads t
        JOIN graph_threads gt
          ON json_extract(t.payload_json, '$.lineage.parentThreadId') = gt.thread_id
        WHERE gt.depth < 16
      )
      SELECT thread_id FROM graph_threads
    `.pipe(
      NodeSqliteClient.readOnly,
      Effect.orElseSucceed(() => []),
    );
    const childThreadIds = [...new Set(childRows.map((row) => ThreadId.make(row.thread_id)))];
    if (childThreadIds.length > 0) {
      yield* backfillMissingRuns(childThreadIds);
    }

    const rows = yield* sql<LedgerRow>`
      SELECT * FROM run_cost_ledger
      WHERE graph_thread_id = ${input.threadId}
        OR thread_id IN (
          SELECT child_id FROM task_graph_children WHERE thread_id = ${input.threadId}
        )
      ORDER BY recorded_at ASC
    `.pipe(
      NodeSqliteClient.readOnly,
      Effect.mapError(storageError("Failed to query task graph cost ledger.")),
    );

    const summary = aggregateLedgerRows(rows);
    const byNodeMap = new Map<string, { rows: LedgerRow[]; attempts: Set<number> }>();
    for (const row of rows) {
      const nodeId = row.graph_node_id;
      if (!nodeId) continue;
      let bucket = byNodeMap.get(nodeId);
      if (!bucket) {
        bucket = { rows: [], attempts: new Set() };
        byNodeMap.set(nodeId, bucket);
      }
      bucket.rows.push(row);
      if (row.graph_attempt !== null) bucket.attempts.add(row.graph_attempt);
    }

    const byNode: GraphNodeCostSummary[] = [...byNodeMap.entries()].map(([nodeId, bucket]) => ({
      nodeId,
      attempts: Math.max(bucket.attempts.size, bucket.rows.length > 0 ? 1 : 0),
      summary: aggregateLedgerRows(bucket.rows),
    }));

    const [graphRow] = yield* sql<{ readonly body: string }>`
      SELECT body FROM task_graphs
      WHERE thread_id = ${input.threadId} AND project_id = ${input.projectId}
      LIMIT 1
    `.pipe(
      NodeSqliteClient.readOnly,
      Effect.orElseSucceed(() => []),
    );
    const graphRecord = graphRow
      ? yield* decodeGraphRecord(graphRow.body).pipe(Effect.orElseSucceed(() => null))
      : null;

    const settings = yield* settingsService.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const guardrails =
      settings.projectSettingsOverrides[input.projectId]?.executionGuardrails ??
      settings.executionGuardrails;

    const maxCostUsd = graphRecord?.plan.maxCostUsd ?? guardrails.maxCostUsdPerThread;
    const maxTotalTokens = graphRecord?.plan.maxTotalTokens ?? guardrails.maxTotalTokensPerThread;
    const softAlertPercent =
      graphRecord?.plan.budgetSoftAlertPercent ?? guardrails.budgetSoftAlertPercent;

    const budget = evaluateBudgetStatus({
      estimatedCostUsd: summary.estimatedCostUsd,
      totalTokens: summary.totalTokens,
      maxCostUsd,
      maxTotalTokens,
      softAlertPercent,
    });

    return {
      projectId: input.projectId,
      threadId: input.threadId,
      summary,
      byNode,
      budget,
    } satisfies GraphCostSummary;
  });

  const notifyBudgetThreshold: RunCostLedgerService["Service"]["notifyBudgetThreshold"] =
    Effect.fnUntraced(function* (input) {
      if (Option.isNone(notifications)) return;
      // Key dedupe by active cap tuple so raising a budget automatically re-arms alerts for the new threshold.
      const dedupeKey = `${input.scopeKey}:${input.state}:${input.maxCostUsd ?? "none"}:${input.maxTotalTokens ?? "none"}`;
      if (notifiedThresholds.has(dedupeKey)) return;
      notifiedThresholds.add(dedupeKey);
      if (notifiedThresholds.size > 1024) notifiedThresholds.clear();
      yield* notifications.value
        .notify({
          event: input.state === "exceeded" ? "budget.exceeded" : "budget.warning",
          threadId: input.threadId,
          projectId: input.projectId,
          title:
            input.title ??
            (input.state === "exceeded"
              ? "Execution budget limit reached"
              : "Execution budget warning"),
          summary: `Estimated cost $${input.estimatedCostUsd.toFixed(2)} · ${input.totalTokens.toLocaleString("en-US")} tokens.`,
        })
        .pipe(Effect.ignore);
    });

  const maybeNotifyBudgetThreshold = Effect.fnUntraced(function* (entry: RunCostLedgerEntry) {
    if (Option.isNone(notifications)) return;
    if (entry.graphThreadId !== null) {
      const graphSummary = yield* getGraphSummary({
        projectId: entry.projectId,
        threadId: entry.graphThreadId,
      }).pipe(Effect.orElseSucceed(() => null));
      const budget = graphSummary?.budget;
      if (budget && (budget.state === "warning" || budget.state === "exceeded")) {
        yield* notifyBudgetThreshold({
          scopeKey: `graph:${entry.graphThreadId}`,
          projectId: entry.projectId,
          threadId: entry.graphThreadId,
          state: budget.state,
          estimatedCostUsd: graphSummary.summary.estimatedCostUsd,
          totalTokens: graphSummary.summary.totalTokens,
          maxCostUsd: budget.maxCostUsd,
          maxTotalTokens: budget.maxTotalTokens,
          title:
            budget.state === "exceeded"
              ? "Task graph budget limit reached"
              : "Task graph budget warning",
        });
      }
      return;
    }

    const threadSummary = yield* getThreadSummary({
      threadId: entry.rootThreadId,
      includeSubagents: true,
    }).pipe(Effect.orElseSucceed(() => null));
    const budget = threadSummary?.budget;
    if (!budget || (budget.state !== "warning" && budget.state !== "exceeded")) return;
    yield* notifyBudgetThreshold({
      scopeKey: `thread:${entry.rootThreadId}`,
      projectId: entry.projectId,
      threadId: entry.rootThreadId,
      state: budget.state,
      estimatedCostUsd: threadSummary.summary.estimatedCostUsd,
      totalTokens: threadSummary.summary.totalTokens,
      maxCostUsd: budget.maxCostUsd,
      maxTotalTokens: budget.maxTotalTokens,
      title: budget.state === "exceeded" ? "Thread budget limit reached" : "Thread budget warning",
    });
  });

  const start: RunCostLedgerService["Service"]["start"] = Option.isNone(events)
    ? Effect.void
    : forkParked(
        Effect.gen(function* () {
          const afterSequence = yield* events.value.latestSequence();
          yield* events.value.stream({ afterSequence, eventType: "run.updated" }).pipe(
            Stream.runForEach(({ event }) => {
              if (
                event.type !== "run.updated" ||
                !TERMINAL_RUN_STATUSES.has(event.payload.status)
              ) {
                return Effect.void;
              }
              return recordRun({
                threadId: event.threadId,
                runId: event.payload.id,
              }).pipe(
                Effect.flatMap((entry) =>
                  entry === null ? Effect.void : maybeNotifyBudgetThreshold(entry),
                ),
                Effect.catchCause((cause) =>
                  Effect.logWarning("Failed to record run cost ledger entry", {
                    threadId: event.threadId,
                    runId: event.payload.id,
                    cause,
                  }),
                ),
              );
            }),
          );
        }).pipe(
          Effect.retry(Schedule.spaced("2 seconds")),
          Effect.catchCause((cause) => Effect.logError("RunCostLedger worker stopped", cause)),
        ),
      );

  return RunCostLedgerService.of({
    recordRun,
    getThreadSummary,
    getGraphSummary,
    notifyBudgetThreshold,
    start,
  });
});

export const layer = Layer.effect(RunCostLedgerService, make);
