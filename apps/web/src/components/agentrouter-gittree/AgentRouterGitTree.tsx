import type { CostLedgerSummary, ScopedThreadRef, ServerProvider } from "@agentrouter/contracts";
import { fileBasename } from "@agentrouter/shared/path";
import { formatTokens, formatUsd } from "@agentrouter/shared/usageFormat";
import {
  ArrowRightIcon,
  BotIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Clock3Icon,
  CoinsIcon,
  CpuIcon,
  FileCode2Icon,
  LayersIcon,
  SparklesIcon,
} from "lucide-react";
import { useState } from "react";
import { useDomainI18n } from "~/i18n";
import { workspaceMessages } from "~/i18n/domains/workspace";
import { cn } from "~/lib/utils";
import {
  useQuietThreadProjection,
  useThreadShell,
  useThreadStatus,
  useThreadVisibleTurnItems,
} from "../../state/entities";
import { useEnvironmentProviders } from "../../state/environments";
import {
  formatDurationCompact,
  projectGitTree,
  projectSubagentTraceEvents,
  resolveModelDisplay,
} from "./projection";
import type { GitTreeSource, ProcessEvent, ProcessLane } from "./process-types";
import { useTaskGraphRecord, graphs } from "../../state/taskGraph";
import {
  graphAttemptDurationMs,
  graphFailureKindLabel,
  graphStateLabel,
  routingStrategyLabel,
} from "@agentrouter/client-runtime/state/task-graphs";
import { useAtomValue } from "@effect/atom-react";
import { useEnvironmentQuery } from "../../state/query";
import { orchestrationEnvironment } from "../../state/orchestration";
import { serverEnvironment } from "../../state/server";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { TraceDetailDrawer } from "./TraceDetailDrawer";
import {
  resolveStatusDotClass,
  resolveStatusPillClass,
  resolveTraceNodeStyle,
} from "./TraceNodeVisuals";

const EMPTY_PROVIDERS: readonly ServerProvider[] = [];

const EVENT_KIND_KEYS: Readonly<Record<ProcessEvent["kind"], keyof typeof workspaceMessages>> = {
  activity: "gittree.event.activity",
  start: "gittree.event.start",
  commit: "gittree.event.commit",
  handoff: "gittree.event.handoff",
  checkpoint: "gittree.event.checkpoint",
  test: "gittree.event.test",
  review: "gittree.event.review",
  fork: "gittree.event.fork",
  merge: "gittree.event.merge",
  artifact: "gittree.event.artifact",
  tool: "gittree.event.tool",
  switch: "gittree.event.switch",
  compact: "gittree.event.compact",
  wait: "gittree.event.wait",
  xref: "gittree.event.xref",
  error: "gittree.event.error",
  retry: "gittree.event.retry",
};

function mapGraphStateToStatusCode(state: string): string {
  switch (state) {
    case "completed":
      return "completed";
    case "running":
    case "starting":
      return "running";
    case "waiting":
    case "needs_report":
    case "awaiting_artifact":
    case "pending":
      return "waiting";
    case "failed":
    case "conflict":
    case "handoff_failed":
      return "failed";
    case "cancelling":
    case "cancelled":
    case "interrupted":
      return "interrupted";
    default:
      return "idle";
  }
}

function formatActivityTime(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  const s = String(date.getSeconds()).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function computeTotalDurationLabel(events: readonly ProcessEvent[]): string | null {
  let firstMs = Number.POSITIVE_INFINITY;
  let lastMs = Number.NEGATIVE_INFINITY;
  for (const event of events) {
    const startIso = event.detail?.startedAtIso;
    const endIso = event.detail?.completedAtIso ?? startIso;
    if (startIso) {
      const t = Date.parse(startIso);
      if (Number.isFinite(t) && t < firstMs) firstMs = t;
    }
    if (endIso) {
      const t = Date.parse(endIso);
      if (Number.isFinite(t) && t > lastMs) lastMs = t;
    }
  }
  if (!Number.isFinite(firstMs) || !Number.isFinite(lastMs) || lastMs < firstMs) return null;
  return formatDurationCompact(lastMs - firstMs);
}

export default function AgentRouterGitTree({
  threadRef,
  workspaceRoot,
  repositoryRoot,
  onOpenFile,
  onShowSource,
}: {
  readonly threadRef: ScopedThreadRef;
  readonly workspaceRoot: string | undefined;
  readonly repositoryRoot?: string | undefined;
  readonly onOpenFile: (relativePath: string) => void;
  readonly onShowSource: (source: GitTreeSource) => boolean;
}) {
  const { t } = useDomainI18n(workspaceMessages);
  const rows = useThreadVisibleTurnItems(threadRef);
  const shell = useThreadShell(threadRef);
  const config = useAtomValue(serverEnvironment.configValueAtom(threadRef.environmentId));
  const graph = useTaskGraphRecord(
    shell && config?.environment.capabilities.taskGraphs
      ? { ...threadRef, projectId: shell.projectId }
      : null,
  );
  const threadCostQuery = useEnvironmentQuery(
    orchestrationEnvironment.threadCostSummary({
      environmentId: threadRef.environmentId,
      input: { threadId: threadRef.threadId, includeSubagents: true },
    }),
  );
  const graphCostQuery = useEnvironmentQuery(
    graph
      ? graphs.costSummary({
          environmentId: threadRef.environmentId,
          input: { projectId: graph.projectId, threadId: graph.threadId },
        })
      : null,
  );
  const activeCostSummary: CostLedgerSummary | null =
    graphCostQuery.data && graphCostQuery.data.summary.runCount > 0
      ? graphCostQuery.data.summary
      : threadCostQuery.data && threadCostQuery.data.summary.runCount > 0
        ? threadCostQuery.data.summary
        : null;
  const activeBudget = graphCostQuery.data?.budget ?? threadCostQuery.data?.budget ?? null;
  const connection = useThreadStatus(threadRef);
  const detail = useQuietThreadProjection(threadRef);
  const providersByEnvironment = useEnvironmentProviders();
  const providers = providersByEnvironment.get(threadRef.environmentId) ?? EMPTY_PROVIDERS;
  const workspace = { workspaceRoot, repositoryRoot };

  const mainStatus =
    shell?.runtime?.status === "idle" ? shell?.latestRun?.status : shell?.runtime?.status;
  const data = projectGitTree(
    rows,
    shell?.title ?? t("gittree.currentThread"),
    detail?.projection.nodes,
    mainStatus,
    workspace,
    {
      subagents: detail?.projection.subagents,
      providers,
      mainModelSelection: shell?.modelSelection ?? detail?.projection.thread.modelSelection ?? null,
    },
  );

  const [selectedLaneId, setSelectedLaneId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [unavailableEventId, setUnavailableEventId] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const [graphActivityExpanded, setGraphActivityExpanded] = useState(true);

  const mainLane = data.lanes.find((lane) => !lane.isSubagent) ?? data.lanes[0] ?? null;
  const activeLane: ProcessLane | null =
    (selectedLaneId ? data.lanes.find((lane) => lane.id === selectedLaneId) : null) ?? mainLane;
  const isSubagentView = Boolean(activeLane?.isSubagent);

  const activeChildRef: ScopedThreadRef | null =
    activeLane?.isSubagent && activeLane.childThreadId
      ? { environmentId: threadRef.environmentId, threadId: activeLane.childThreadId }
      : null;
  const childRows = useThreadVisibleTurnItems(activeChildRef);
  const childShell = useThreadShell(activeChildRef);
  const childConnection = useThreadStatus(activeChildRef);

  const resolvedChildModel = activeLane?.isSubagent
    ? resolveModelDisplay({
        providers,
        modelSelection: childShell?.modelSelection ?? null,
        model: activeLane.modelName ?? null,
      })
    : { modelName: null, providerName: null };

  const activeSubagentEvents =
    activeLane?.isSubagent && activeChildRef !== null && childRows.length > 0
      ? projectSubagentTraceEvents({
          rows: childRows,
          laneId: activeLane.id,
          modelName: resolvedChildModel.modelName ?? activeLane.modelName ?? null,
          providerName: resolvedChildModel.providerName ?? activeLane.providerName ?? null,
          workspace,
        })
      : activeLane?.isSubagent
        ? data.events.filter((event) => event.lane === activeLane.id)
        : [];

  const visibleEvents: readonly ProcessEvent[] = isSubagentView
    ? activeSubagentEvents
    : mainLane
      ? data.events.filter(
          (event) => event.lane === mainLane.id || event.detail?.itemType === "subagent",
        )
      : data.events;

  const selectedEvent = visibleEvents.find((entry) => entry.id === selectedEventId) ?? null;
  const totalDuration =
    (isSubagentView ? activeLane?.durationLabel : null) ?? computeTotalDurationLabel(visibleEvents);
  const hasMultipleLanes = data.lanes.length > 1;
  const isChildLoading =
    isSubagentView &&
    activeChildRef !== null &&
    childRows.length === 0 &&
    childConnection !== "live" &&
    childConnection !== "cached";

  const handleSelectLane = (laneId: string) => {
    setSelectedLaneId(laneId);
    setSelectedEventId(null);
    setUnavailableEventId(null);
  };

  const handleSelectEvent = (event: ProcessEvent) => {
    setSelectedEventId(event.id);
    setUnavailableEventId(null);
  };

  const activeLaneIds = new Set(data.lanes.map((lane) => lane.id));
  const graphActivityItems = (() => {
    const raw = graph?.activity;
    if (!raw || raw.length === 0) return [];
    const deduped: Array<(typeof raw)[number]> = [];
    for (const item of [...raw].reverse()) {
      const prev = deduped[deduped.length - 1];
      if (
        prev &&
        prev.node === item.node &&
        prev.state === item.state &&
        prev.detail === item.detail
      ) {
        continue;
      }
      deduped.push(item);
      if (deduped.length >= 16) break;
    }
    return deduped;
  })();
  const completedGraphNodes =
    graph?.attempts.filter((attempt) => attempt.state === "completed").length ?? 0;
  const totalGraphNodes = graph?.plan.nodes.length ?? 0;

  return (
    <section
      className="flex h-full min-h-0 flex-col overflow-hidden bg-transparent text-foreground"
      aria-label={t("gittree.ariaLabel")}
    >
      {graph && graphActivityItems.length > 0 && !graph.viewedAttempt && (
        <div className="shrink-0 border-b border-border/80 bg-muted/20">
          <button
            type="button"
            aria-expanded={graphActivityExpanded}
            onClick={() => setGraphActivityExpanded((prev) => !prev)}
            className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {graphActivityExpanded ? (
                <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span className="text-xs font-semibold tracking-tight text-foreground">
                {t("gittree.taskGraphActivity")}
              </span>
              <span className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-3xs tabular-nums text-muted-foreground">
                {graph.activity?.length ?? 0}
              </span>
            </div>
            {totalGraphNodes > 0 ? (
              <span className="shrink-0 font-mono text-3xs tabular-nums text-muted-foreground">
                {t("gittree.taskGraphCompleted", {
                  completed: completedGraphNodes,
                  total: totalGraphNodes,
                })}
              </span>
            ) : null}
          </button>
          {graphActivityExpanded ? (
            <ol className="max-h-60 space-y-1.5 overflow-y-auto px-3 pb-3">
              {graphActivityItems.map((a) => {
                const nodeTitle = graph.plan.nodes.find((n) => n.id === a.node)?.title ?? a.node;
                const attemptRecord = graph.attempts.find(
                  (candidate) => candidate.id === a.node && candidate.attempt === a.attempt,
                );
                const durationMs = attemptRecord ? graphAttemptDurationMs(attemptRecord) : null;
                const durationLabel =
                  durationMs !== null ? formatDurationCompact(durationMs) : null;
                const statusCode = mapGraphStateToStatusCode(a.state);
                const stateLabel = graphStateLabel[a.state];
                const timeLabel = formatActivityTime(a.at);
                const detailText = a.detail && a.detail !== stateLabel ? a.detail : null;
                const failureLabel =
                  attemptRecord?.failureKind !== undefined
                    ? graphFailureKindLabel[attemptRecord.failureKind]
                    : null;
                return (
                  <li key={a.revision} className="rounded-lg bg-card/85 px-2.5 py-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "mt-0.5 size-1.5 shrink-0 rounded-full",
                            resolveStatusDotClass(statusCode),
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-medium text-foreground">
                          {nodeTitle}
                        </span>
                        {a.attempt > 1 ? (
                          <span className="rounded bg-muted px-1 py-0.25 font-mono text-3xs text-muted-foreground">
                            {t("gittree.taskGraphAttempt", { attempt: a.attempt })}
                          </span>
                        ) : null}
                        {attemptRecord?.fallbackUsed ? (
                          <span className="rounded bg-warning/15 px-1 py-0.25 text-3xs font-medium text-warning-foreground">
                            {t("gittree.taskGraphFallbackUsed")}
                          </span>
                        ) : null}
                        {attemptRecord?.routingDecision &&
                        attemptRecord.routingDecision.strategy !== "explicit" &&
                        attemptRecord.routingDecision.strategy !== "fallback" ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <span className="rounded bg-primary/10 px-1 py-0.25 text-3xs font-medium text-primary">
                                  {routingStrategyLabel[attemptRecord.routingDecision.strategy]}
                                </span>
                              }
                            />
                            <TooltipPopup>{attemptRecord.routingDecision.reason}</TooltipPopup>
                          </Tooltip>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {durationLabel ? (
                          <span className="font-mono text-3xs tabular-nums text-muted-foreground">
                            {durationLabel}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-3xs font-medium",
                            resolveStatusPillClass(statusCode),
                          )}
                        >
                          {stateLabel}
                        </span>
                      </div>
                    </div>
                    {failureLabel ? (
                      <p className="mt-1 pl-3 text-3xs font-medium text-destructive">
                        {failureLabel}
                      </p>
                    ) : null}
                    {detailText || timeLabel ? (
                      <div className="mt-1 flex items-baseline justify-between gap-2 pl-3">
                        <span className="min-w-0 text-2xs leading-relaxed text-muted-foreground">
                          {detailText ?? ""}
                        </span>
                        {timeLabel ? (
                          <span className="shrink-0 font-mono text-3xs tabular-nums text-muted-foreground/75">
                            {timeLabel}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      )}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/80 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {!hasMultipleLanes && mainLane ? mainLane.name : t("gittree.taskHistory")}
            </h2>
            {activeLane?.statusLabel ? (
              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-3xs font-medium",
                  resolveStatusPillClass(activeLane.statusCode),
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    resolveStatusDotClass(activeLane.statusCode),
                  )}
                  aria-hidden="true"
                />
                {activeLane.statusLabel}
              </span>
            ) : null}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {t(
                visibleEvents.length === 1
                  ? "gittree.eventCountSingular"
                  : "gittree.eventCountPlural",
                { count: visibleEvents.length },
              )}
            </span>
            {totalDuration ? (
              <span className="inline-flex items-center gap-1 font-mono text-2xs tabular-nums">
                <Clock3Icon className="size-3 opacity-70" aria-hidden="true" />
                {totalDuration}
              </span>
            ) : null}
            {activeCostSummary ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="inline-flex items-center gap-1 font-mono text-2xs tabular-nums">
                      <CoinsIcon className="size-3 opacity-70" aria-hidden="true" />
                      {activeCostSummary.totalTokens > 0
                        ? `${formatTokens(activeCostSummary.totalTokens)} tok`
                        : null}
                      {activeCostSummary.costSource !== "unpriced"
                        ? `${activeCostSummary.totalTokens > 0 ? " · " : ""}${
                            activeCostSummary.costSource === "modelPriced"
                              ? `${t("gittree.costEstimatedPrefix")} `
                              : ""
                          }${formatUsd(activeCostSummary.estimatedCostUsd)}`
                        : null}
                      {activeCostSummary.coverage === "partial"
                        ? ` (${t("gittree.costPartialSuffix")})`
                        : null}
                    </span>
                  }
                />
                <TooltipPopup>
                  {activeCostSummary.coverage === "partial"
                    ? t("gittree.costPartialSuffix")
                    : `${formatTokens(activeCostSummary.totalTokens)} tokens`}
                </TooltipPopup>
              </Tooltip>
            ) : null}
            {activeBudget && activeBudget.state !== "ok" ? (
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-1.5 py-0.5 text-3xs font-medium",
                  activeBudget.state === "exceeded"
                    ? "bg-error-surface text-error-foreground"
                    : "bg-warning-surface text-warning-foreground",
                )}
              >
                {activeBudget.state === "exceeded"
                  ? t("gittree.costBudgetExceeded")
                  : t("gittree.costBudgetWarning")}
              </span>
            ) : null}
            {!hasMultipleLanes && (mainLane?.providerName || mainLane?.modelName) ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-3xs font-medium text-foreground/80">
                <CpuIcon className="size-2.5 opacity-75" aria-hidden="true" />
                {mainLane.providerName &&
                mainLane.modelName &&
                mainLane.providerName !== mainLane.modelName
                  ? `${mainLane.providerName} · ${mainLane.modelName}`
                  : (mainLane.modelName ?? mainLane.providerName)}
              </span>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          aria-pressed={compact}
          onClick={() => setCompact(!compact)}
          className={cn(
            "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
            compact
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <LayersIcon className="size-3.5" aria-hidden="true" />
          {t("gittree.overview")}
        </button>
      </header>

      {hasMultipleLanes ? (
        <div
          className="shrink-0 border-b border-border/80 bg-muted/25 px-3 py-2.5"
          role="tablist"
          aria-label={t("gittree.taskHistory")}
        >
          <div className="flex flex-wrap gap-2">
            {data.lanes.map((lane) => {
              const isSelected = activeLane?.id === lane.id;
              const laneModel =
                lane.id === activeLane?.id && resolvedChildModel.modelName
                  ? resolvedChildModel.modelName
                  : lane.modelName;
              const laneProvider =
                (lane.id === activeLane?.id && resolvedChildModel.providerName
                  ? resolvedChildModel.providerName
                  : lane.providerName) ?? null;
              const showSeparateModel = Boolean(laneModel && laneModel !== laneProvider);
              return (
                <button
                  key={lane.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  data-trace-lane={lane.id}
                  onClick={() => handleSelectLane(lane.id)}
                  className={cn(
                    "group relative flex min-w-36 flex-1 cursor-pointer flex-col gap-1.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                    isSelected
                      ? "bg-card text-foreground shadow-2xs"
                      : "bg-transparent hover:bg-accent/60",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        resolveStatusDotClass(lane.statusCode),
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                      {lane.isSubagent ? lane.name : t("gittree.mainAgent")}
                    </span>
                    {lane.durationLabel ? (
                      <span className="shrink-0 font-mono text-3xs tabular-nums text-muted-foreground">
                        {lane.durationLabel}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {laneProvider ? (
                      <span
                        className={cn(
                          "inline-flex max-w-full items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-3xs font-medium",
                          lane.isSubagent
                            ? "bg-guest-surface text-guest-foreground"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {lane.isSubagent ? (
                          <BotIcon className="size-2.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <SparklesIcon className="size-2.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">{laneProvider}</span>
                      </span>
                    ) : null}
                    {showSeparateModel ? (
                      <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-secondary px-1.5 py-0.5 text-3xs font-medium text-foreground/85">
                        {!laneProvider ? (
                          lane.isSubagent ? (
                            <BotIcon
                              className="size-2.5 shrink-0 text-guest-foreground"
                              aria-hidden="true"
                            />
                          ) : (
                            <SparklesIcon
                              className="size-2.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                          )
                        ) : null}
                        <span className="truncate">{laneModel}</span>
                      </span>
                    ) : !laneProvider ? (
                      <span className="truncate text-3xs text-muted-foreground">
                        {lane.statusLabel}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {connection !== "live" ? (
        <div className="shrink-0 border-b border-border/60 bg-muted/30 px-4 py-1.5 text-xs text-muted-foreground">
          {connection === "cached" ? t("gittree.offlineCache") : t("gittree.syncingTaskHistory")}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" data-testid="process-tree">
        {isChildLoading ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-muted-foreground">
            <BotIcon className="size-5 opacity-60" aria-hidden="true" />
            <p>{t("gittree.loadingSubagent")}</p>
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center text-xs leading-relaxed text-muted-foreground">
            <p>
              {isSubagentView
                ? t("gittree.emptySubagentEvents")
                : graphActivityItems.length > 0
                  ? t("gittree.noMainEventsWithGraph")
                  : t("gittree.noEvents")}
            </p>
          </div>
        ) : (
          <div className="relative space-y-1">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 bottom-4 left-4.5 w-px bg-border/85"
            />
            {visibleEvents.map((event) => {
              const style = resolveTraceNodeStyle(event);
              const Icon = style.icon;
              const isSelected = selectedEvent?.id === event.id;
              const files = event.filePaths ?? [];
              const fileLabel =
                files.length === 1
                  ? fileBasename(files[0]!)
                  : files.length > 1
                    ? t("gittree.filesCount", { count: files.length })
                    : null;
              const isSubagentNode = event.detail?.itemType === "subagent";
              const subagentLaneId = event.detail?.subagentLaneId ?? null;
              const isSlow = (event.durationMs ?? 0) >= 5_000;

              return (
                <div key={event.id} className="relative">
                  <button
                    type="button"
                    data-tree-anchor={event.id}
                    data-event-id={event.id}
                    data-event-lane={event.lane}
                    data-event-type={event.kind}
                    data-testid={event.kind === "tool" ? "process-tool-node" : "process-event-node"}
                    aria-label={`${t(EVENT_KIND_KEYS[event.kind])} · ${event.label}${fileLabel ? ` · ${fileLabel}` : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectEvent(event)}
                    className={cn(
                      "group relative flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors",
                      compact && "items-center py-1.5",
                      isSelected ? "bg-card shadow-2xs" : "hover:bg-accent/55",
                    )}
                  >
                    <span
                      className={cn(
                        "relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full",
                        !compact && "mt-0.5",
                        style.badgeClass,
                      )}
                    >
                      <Icon className="size-3" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
                          {event.label}
                        </span>
                        {event.fail ? (
                          <span className="shrink-0 rounded-full bg-error-surface px-1.5 py-0.5 text-3xs font-medium text-error-foreground">
                            {t("gittree.status.failed")}
                          </span>
                        ) : null}
                        {event.running ? (
                          <span className="shrink-0 rounded-full bg-info/12 px-1.5 py-0.5 text-3xs font-medium text-info-foreground">
                            {t("gittree.status.running")}
                          </span>
                        ) : null}
                        {event.durationLabel ? (
                          <span
                            className={cn(
                              "shrink-0 rounded-md px-1.5 py-0.5 font-mono text-3xs tabular-nums",
                              isSlow
                                ? "bg-warning-surface font-medium text-warning-foreground"
                                : "bg-muted/75 text-muted-foreground",
                            )}
                          >
                            {event.durationLabel}
                          </span>
                        ) : null}
                      </div>

                      {!compact ? (
                        <>
                          {event.oneLineSummary && event.oneLineSummary !== event.label ? (
                            <p className="mt-0.5 line-clamp-1 text-2xs text-muted-foreground">
                              {event.oneLineSummary}
                            </p>
                          ) : null}
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {isSubagentNode &&
                            (event.detail?.providerName || event.evidenceModel) ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-guest-surface px-1.5 py-0.5 text-3xs font-medium text-guest-foreground">
                                <CpuIcon className="size-2.5" aria-hidden="true" />
                                {event.detail?.providerName &&
                                event.evidenceModel &&
                                event.detail.providerName !== event.evidenceModel
                                  ? `${event.detail.providerName} · ${event.evidenceModel}`
                                  : (event.evidenceModel ?? event.detail?.providerName)}
                              </span>
                            ) : null}
                            {isSubagentNode &&
                            subagentLaneId &&
                            activeLaneIds.has(subagentLaneId) ? (
                              <span className="inline-flex items-center gap-0.5 text-3xs font-medium text-muted-foreground group-hover:text-foreground">
                                {t("gittree.viewSubagentTrace")}
                                <ArrowRightIcon className="size-2.5" aria-hidden="true" />
                              </span>
                            ) : null}
                            {fileLabel ? (
                              <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-secondary px-1.5 py-0.5 font-mono text-3xs text-muted-foreground">
                                <FileCode2Icon className="size-2.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">
                                  {files.length === 1 ? files[0] : fileLabel}
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </>
                      ) : null}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedEvent ? (
        <TraceDetailDrawer
          event={selectedEvent}
          canShowInTimeline={!isSubagentView && Boolean(selectedEvent.source)}
          sourceUnavailable={unavailableEventId === selectedEvent.id}
          hasSubagentLane={Boolean(
            selectedEvent.detail?.subagentLaneId &&
            activeLaneIds.has(selectedEvent.detail.subagentLaneId),
          )}
          onClose={() => {
            setSelectedEventId(null);
            setUnavailableEventId(null);
          }}
          onOpenFile={onOpenFile}
          onShowSource={(source) =>
            setUnavailableEventId(onShowSource(source) ? null : selectedEvent.id)
          }
          onInspectSubagent={(laneId) => handleSelectLane(laneId)}
        />
      ) : null}
    </section>
  );
}
