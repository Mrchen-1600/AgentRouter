import * as Schema from "effect/Schema";
import {
  IsoDateTime,
  NonNegativeInt,
  PositiveInt,
  ProjectId,
  RunId,
  ThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";
import { ProviderInstanceId } from "./providerInstance.ts";
import { ModelFamily } from "./routing.ts";
import { UsageCostSource, UsageTokenTotals } from "./usage.ts";

export const CostLedgerCoverage = Schema.Literals(["complete", "partial", "unavailable"]);
export type CostLedgerCoverage = typeof CostLedgerCoverage.Type;

export const BudgetStatusState = Schema.Literals(["ok", "warning", "exceeded"]);
export type BudgetStatusState = typeof BudgetStatusState.Type;

export const BudgetStatus = Schema.Struct({
  maxCostUsd: Schema.NullOr(Schema.Number.check(Schema.isFinite())),
  maxTotalTokens: Schema.NullOr(NonNegativeInt),
  softAlertPercent: PositiveInt.check(Schema.isBetween({ minimum: 50, maximum: 99 })),
  costUtilizationPercent: Schema.NullOr(Schema.Number.check(Schema.isFinite())),
  tokenUtilizationPercent: Schema.NullOr(Schema.Number.check(Schema.isFinite())),
  state: BudgetStatusState,
});
export type BudgetStatus = typeof BudgetStatus.Type;

export const RunCostLedgerEntry = Schema.Struct({
  runId: RunId,
  threadId: ThreadId,
  rootThreadId: ThreadId,
  projectId: ProjectId,
  graphThreadId: Schema.NullOr(ThreadId),
  graphNodeId: Schema.NullOr(TrimmedNonEmptyString),
  graphAttempt: Schema.NullOr(NonNegativeInt),
  providerInstanceId: ProviderInstanceId,
  model: TrimmedNonEmptyString,
  modelFamily: ModelFamily,
  totals: UsageTokenTotals,
  totalTokens: NonNegativeInt,
  estimatedCostUsd: Schema.Number.check(Schema.isFinite()),
  costSource: UsageCostSource,
  coverage: CostLedgerCoverage,
  durationMs: NonNegativeInt,
  recordedAt: IsoDateTime,
});
export type RunCostLedgerEntry = typeof RunCostLedgerEntry.Type;

export const CostLedgerSummary = Schema.Struct({
  totals: UsageTokenTotals,
  totalTokens: NonNegativeInt,
  estimatedCostUsd: Schema.Number.check(Schema.isFinite()),
  costSource: UsageCostSource,
  coverage: CostLedgerCoverage,
  durationMs: NonNegativeInt,
  runCount: NonNegativeInt,
  unpricedRunCount: NonNegativeInt,
  unavailableRunCount: NonNegativeInt,
});
export type CostLedgerSummary = typeof CostLedgerSummary.Type;

export const ThreadCostSummaryInput = Schema.Struct({
  threadId: ThreadId,
  includeSubagents: Schema.optionalKey(Schema.Boolean),
});
export type ThreadCostSummaryInput = typeof ThreadCostSummaryInput.Type;

export const ThreadCostBreakdown = Schema.Struct({
  threadId: ThreadId,
  summary: CostLedgerSummary,
});
export type ThreadCostBreakdown = typeof ThreadCostBreakdown.Type;

export const ThreadCostSummary = Schema.Struct({
  threadId: ThreadId,
  rootThreadId: ThreadId,
  summary: CostLedgerSummary,
  byThread: Schema.Array(ThreadCostBreakdown),
  budget: Schema.NullOr(BudgetStatus),
});
export type ThreadCostSummary = typeof ThreadCostSummary.Type;

export const GraphCostSummaryInput = Schema.Struct({
  projectId: ProjectId,
  threadId: ThreadId,
});
export type GraphCostSummaryInput = typeof GraphCostSummaryInput.Type;

export const GraphNodeCostSummary = Schema.Struct({
  nodeId: TrimmedNonEmptyString,
  attempts: NonNegativeInt,
  summary: CostLedgerSummary,
});
export type GraphNodeCostSummary = typeof GraphNodeCostSummary.Type;

export const GraphCostSummary = Schema.Struct({
  projectId: ProjectId,
  threadId: ThreadId,
  summary: CostLedgerSummary,
  byNode: Schema.Array(GraphNodeCostSummary),
  budget: Schema.NullOr(BudgetStatus),
});
export type GraphCostSummary = typeof GraphCostSummary.Type;

export class CostLedgerReadError extends Schema.TaggedError<CostLedgerReadError>()(
  "CostLedgerReadError",
  {
    reason: Schema.Literals(["storage", "not_found"]),
    detail: TrimmedNonEmptyString,
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message(): string {
    return this.detail;
  }
}

export function evaluateBudgetStatus(input: {
  readonly estimatedCostUsd: number;
  readonly totalTokens: number;
  readonly maxCostUsd: number | null;
  readonly maxTotalTokens: number | null;
  readonly softAlertPercent?: number | null | undefined;
}): BudgetStatus | null {
  const maxCostUsd =
    input.maxCostUsd !== null && Number.isFinite(input.maxCostUsd) && input.maxCostUsd > 0
      ? input.maxCostUsd
      : null;
  const maxTotalTokens =
    input.maxTotalTokens !== null &&
    Number.isFinite(input.maxTotalTokens) &&
    input.maxTotalTokens > 0
      ? Math.trunc(input.maxTotalTokens)
      : null;
  if (maxCostUsd === null && maxTotalTokens === null) return null;

  const softAlertPercent = Math.min(99, Math.max(50, Math.round(input.softAlertPercent ?? 80)));
  const costUtilizationPercent =
    maxCostUsd === null ? null : Math.round((input.estimatedCostUsd / maxCostUsd) * 1000) / 10;
  const tokenUtilizationPercent =
    maxTotalTokens === null ? null : Math.round((input.totalTokens / maxTotalTokens) * 1000) / 10;

  const costExceeded = maxCostUsd !== null && input.estimatedCostUsd >= maxCostUsd;
  const tokenExceeded = maxTotalTokens !== null && input.totalTokens >= maxTotalTokens;
  const costWarning = costUtilizationPercent !== null && costUtilizationPercent >= softAlertPercent;
  const tokenWarning =
    tokenUtilizationPercent !== null && tokenUtilizationPercent >= softAlertPercent;

  return {
    maxCostUsd,
    maxTotalTokens,
    softAlertPercent,
    costUtilizationPercent,
    tokenUtilizationPercent,
    state:
      costExceeded || tokenExceeded ? "exceeded" : costWarning || tokenWarning ? "warning" : "ok",
  };
}
