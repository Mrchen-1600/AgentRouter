import {
  graphAttemptLabel,
  graphAttemptNeedsHuman,
} from "@agentrouter/client-runtime/state/task-graphs";
import {
  graphNodeKind,
  type GraphAttempt,
  type GraphNode,
  type GraphNodeKind,
} from "@agentrouter/contracts";
import { useId, useRef, useState } from "react";
import {
  AlertCircleIcon,
  CheckIcon,
  CircleDotIcon,
  Clock3Icon,
  Link2Icon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  TerminalIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { taskGraphLayout, wouldCreateGraphCycle } from "./taskGraphLayout";

const WORKSPACE_SHORT = {
  shared: "共享",
  worktree: "Worktree",
  integrated: "集成审查",
} satisfies Record<GraphNode["workspace"], string>;

const tones = {
  idle: {
    icon: Clock3Icon,
    color: "text-muted-foreground",
    surface: "bg-secondary",
    stripe: "border-l-border",
  },
  running: {
    icon: CircleDotIcon,
    color: "text-info-foreground",
    surface: "bg-info/12",
    stripe: "border-l-info",
  },
  waiting: {
    icon: Clock3Icon,
    color: "text-warning-foreground",
    surface: "bg-warning/14",
    stripe: "border-l-warning",
  },
  issue: {
    icon: AlertCircleIcon,
    color: "text-destructive-foreground",
    surface: "bg-error-surface",
    stripe: "border-l-destructive",
  },
  done: {
    icon: CheckIcon,
    color: "text-success-foreground",
    surface: "bg-success/12",
    stripe: "border-l-success",
  },
};

export function graphStateTone(state: GraphAttempt["state"] | undefined) {
  switch (state) {
    case "completed":
      return tones.done;
    case "starting":
    case "running":
      return tones.running;
    case "waiting":
    case "waiting_approval":
    case "needs_report":
    case "handoff_failed":
    case "awaiting_artifact":
      return tones.waiting;
    case "failed":
    case "interrupted":
    case "conflict":
      return tones.issue;
    default:
      return tones.idle;
  }
}

export function TaskGraphCanvas({
  nodes,
  attempts,
  selected,
  title,
  caption,
  headerSummary,
  revisionCountsByEdge,
  onAddNode,
  onSelect,
  onDelete,
  onAddDownstream,
  onConnect,
  onDisconnect,
  disabled,
}: {
  nodes: readonly GraphNode[];
  attempts: readonly GraphAttempt[];
  selected: string | undefined;
  title: (node: GraphNode) => string;
  caption: (
    node: GraphNode,
    attempt: GraphAttempt | undefined,
  ) => {
    role: string;
    execution: string;
    detail?: string | undefined;
    duration?: string | undefined;
  };
  headerSummary: string;
  revisionCountsByEdge?: Readonly<Record<string, number>> | undefined;
  onAddNode?: ((kind?: GraphNodeKind) => void) | undefined;
  onSelect: (id: string) => void;
  onDelete: ((id: string) => void) | undefined;
  onAddDownstream?: ((afterId: string) => void) | undefined;
  onConnect?: ((fromId: string, toId: string) => void) | undefined;
  onDisconnect?: ((fromId: string, toId: string) => void) | undefined;
  disabled: boolean;
}) {
  const gridId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);

  const layout = taskGraphLayout(nodes);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const byAttempt = new Map(attempts.map((attempt) => [attempt.id, attempt]));
  const isRelated = (edge: { from: string; to: string }) =>
    edge.from === selected || edge.to === selected;
  const activeConnectFrom = connectFrom && byId.has(connectFrom) ? connectFrom : null;

  const adjustZoom = (delta: number) =>
    setZoom((current) => Math.min(1.4, Math.max(0.65, Math.round((current + delta) * 10) / 10)));
  const resetView = () => {
    setZoom(1);
    const viewport = viewportRef.current;
    if (viewport) {
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
    }
  };

  const handleCardSelect = (id: string) => {
    if (activeConnectFrom && onConnect) {
      const fromId = activeConnectFrom;
      setConnectFrom(null);
      if (fromId !== id && !wouldCreateGraphCycle(nodes, fromId, id)) {
        onConnect(fromId, id);
      }
      onSelect(id);
      return;
    }
    onSelect(id);
  };

  const scaledWidth = Math.ceil(layout.width * zoom);
  const scaledHeight = Math.ceil(layout.height * zoom);

  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col bg-muted/65"
      onKeyDown={(event) => {
        if (event.key === "Escape" && activeConnectFrom) setConnectFrom(null);
      }}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/75 bg-background px-4 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <h3 className="shrink-0 text-sm font-semibold">执行关系</h3>
          <span className="truncate text-xs tabular-nums text-muted-foreground">
            {headerSummary}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg bg-secondary p-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost-muted"
              aria-label="缩小画布"
              onClick={() => adjustZoom(-0.1)}
            >
              <MinusIcon aria-hidden="true" />
            </Button>
            <span className="min-w-9 text-center font-mono text-2xs tabular-nums text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost-muted"
              aria-label="放大画布"
              onClick={() => adjustZoom(0.1)}
            >
              <PlusIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost-muted"
              aria-label="重置画布视角"
              onClick={resetView}
            >
              <RotateCcwIcon aria-hidden="true" />
            </Button>
          </div>
          {onAddNode && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || nodes.length >= 32}
                onClick={() => onAddNode("agent")}
              >
                <PlusIcon />
                添加 Agent
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || nodes.length >= 32}
                onClick={() => onAddNode("command_gate")}
              >
                <TerminalIcon aria-hidden="true" />
                命令检查
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled || nodes.length >= 32}
                onClick={() => onAddNode("approval_gate")}
              >
                <ShieldCheckIcon aria-hidden="true" />
                人工审批
              </Button>
            </>
          )}
        </div>
      </div>

      {(layout.hasCycle || activeConnectFrom) && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-background/90 px-4 py-1.5 text-xs">
          {layout.hasCycle ? (
            <span role="status" className="text-destructive">
              存在循环依赖。选择节点，在配置中移除对应前置。
            </span>
          ) : (
            <span role="status" className="flex items-center gap-2 font-medium text-primary">
              连线模式：点击目标节点连接「{title(byId.get(activeConnectFrom!)!)}」（Esc 取消）
              <button type="button" className="underline" onClick={() => setConnectFrom(null)}>
                取消
              </button>
            </span>
          )}
        </div>
      )}

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-foreground/10"
        >
          <defs>
            <pattern id={gridId} width={22} height={22} patternUnits="userSpaceOnUse">
              <circle cx={11} cy={11} r={0.95} fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${gridId})`} />
        </svg>
        <div
          ref={viewportRef}
          role="region"
          aria-label="执行关系图画布"
          tabIndex={0}
          onPointerDown={(event) => {
            if (
              event.button !== 0 ||
              (event.target as HTMLElement).closest("button, [data-graph-edge]")
            ) {
              return;
            }
            const viewport = viewportRef.current;
            if (!viewport) return;
            dragRef.current = {
              startX: event.clientX,
              startY: event.clientY,
              scrollLeft: viewport.scrollLeft,
              scrollTop: viewport.scrollTop,
            };
          }}
          onPointerMove={(event) => {
            if (!dragRef.current || !viewportRef.current) return;
            viewportRef.current.scrollLeft =
              dragRef.current.scrollLeft - (event.clientX - dragRef.current.startX);
            viewportRef.current.scrollTop =
              dragRef.current.scrollTop - (event.clientY - dragRef.current.startY);
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onWheel={(event) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            adjustZoom(event.deltaY < 0 ? 0.1 : -0.1);
          }}
          className="relative min-h-0 min-w-0 flex-1 cursor-grab overflow-auto active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-lg:min-h-64 max-lg:max-h-[46dvh]"
        >
          {!nodes.length ? (
            <div className="grid min-h-full place-content-center justify-items-center px-5 py-10 text-center">
              <WorkflowIcon className="mb-3 size-6 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-medium">添加 Agent 或用上方一句话生成草稿</p>
              <p className="mt-1 text-xs text-muted-foreground">设好前置节点后，连线会自动出现。</p>
            </div>
          ) : (
            <div className="grid min-h-full w-max min-w-full place-items-center p-6">
              <div className="relative" style={{ width: scaledWidth, height: scaledHeight }}>
                <div
                  className="relative origin-top-left"
                  style={{
                    width: layout.width,
                    height: layout.height,
                    transform: zoom === 1 ? undefined : `scale(${zoom})`,
                  }}
                >
                  {layout.stages.map((stage) => (
                    <span
                      key={stage.level}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-4 text-2xs font-medium text-muted-foreground/85"
                      style={{ left: stage.x }}
                    >
                      阶段 {stage.level + 1}
                    </span>
                  ))}
                  <svg
                    width={layout.width}
                    height={layout.height}
                    aria-hidden="true"
                    className="absolute inset-0 overflow-visible"
                  >
                    {layout.edges
                      .toSorted((a, b) => Number(isRelated(a)) - Number(isRelated(b)))
                      .map((edge) => {
                        const sourceAttempt = byAttempt.get(edge.from);
                        const targetAttempt = byAttempt.get(edge.to);
                        const completedEdge = sourceAttempt?.state === "completed";
                        const warnEdge =
                          (targetAttempt ? graphAttemptNeedsHuman(targetAttempt) : false) ||
                          (sourceAttempt ? graphAttemptNeedsHuman(sourceAttempt) : false);
                        const pendingEdge = attempts.length > 0 && !completedEdge;
                        const interactive = Boolean(onDisconnect && !disabled);
                        const related = isRelated(edge);
                        return (
                          <g
                            key={`${edge.from}:${edge.to}`}
                            data-graph-edge=""
                            className={cn(
                              warnEdge
                                ? "text-warning"
                                : completedEdge
                                  ? "text-success"
                                  : related
                                    ? "text-info"
                                    : "text-muted-foreground/50",
                              selected && !related && "opacity-20",
                              !selected && completedEdge && "opacity-65",
                              !selected && warnEdge && "opacity-85",
                              interactive &&
                                "cursor-pointer hover:text-destructive hover:opacity-100",
                            )}
                            onClick={
                              interactive ? () => onDisconnect?.(edge.from, edge.to) : undefined
                            }
                          >
                            {interactive && (
                              <path d={edge.d} stroke="transparent" strokeWidth={12} fill="none" />
                            )}
                            <path
                              d={edge.d}
                              stroke="currentColor"
                              strokeWidth={related ? 2.2 : 1.5}
                              strokeDasharray={warnEdge || pendingEdge ? "4 4" : undefined}
                              fill="none"
                              strokeLinejoin="round"
                            />
                            <path d={edge.arrow} fill="currentColor" />
                          </g>
                        );
                      })}
                    {layout.revisionEdges.map((edge) => {
                      const used = revisionCountsByEdge?.[`${edge.from}->${edge.to}`] ?? 0;
                      const related = isRelated(edge);
                      return (
                        <g
                          key={`rev:${edge.from}->${edge.to}`}
                          className={cn("text-warning", selected && !related && "opacity-30")}
                        >
                          <path
                            d={edge.d}
                            stroke="currentColor"
                            strokeWidth={related ? 2 : 1.5}
                            strokeDasharray="5 4"
                            fill="none"
                            strokeLinejoin="round"
                          />
                          <path d={edge.arrow} fill="currentColor" />
                          <text
                            x={edge.labelX}
                            y={edge.labelY}
                            textAnchor="middle"
                            className="fill-warning-foreground font-mono text-3xs"
                          >
                            {used > 0
                              ? `返工 ${used}/${edge.maxRounds}`
                              : `打回 ≤${edge.maxRounds} 轮`}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                  <ol aria-label="节点与依赖">
                    {layout.cards.map(({ node, x, y }) => {
                      const attempt = byAttempt.get(node.id);
                      const current = node.id === selected;
                      const dependencies = node.after
                        .map((id) => byId.get(id))
                        .filter((item) => item !== undefined);
                      const dependents = onDelete
                        ? nodes.filter((item) => item.after.includes(node.id))
                        : [];
                      const tone = graphStateTone(attempt?.state);
                      const secondary = caption(node, attempt);
                      const summary = attempt
                        ? graphAttemptLabel(attempt)
                        : dependencies.length
                          ? `等 ${dependencies.map(title).join("、")}`
                          : "可直接开始";
                      const badgeLabel = attempt
                        ? graphAttemptLabel(attempt)
                        : dependencies.length
                          ? `等 ${dependencies.length} 项前置`
                          : "可直接开始";
                      const needsHuman = attempt ? graphAttemptNeedsHuman(attempt) : false;
                      const isConnectSource = activeConnectFrom === node.id;
                      const canConnectTarget =
                        activeConnectFrom !== null &&
                        activeConnectFrom !== node.id &&
                        !wouldCreateGraphCycle(nodes, activeConnectFrom, node.id);

                      return (
                        <li
                          className="group absolute"
                          style={{
                            left: x,
                            top: y,
                            width: layout.cardWidth,
                            height: layout.cardHeight,
                          }}
                          key={node.id}
                        >
                          <button
                            type="button"
                            aria-label={`${title(node)}，${summary}`}
                            aria-description={`${secondary.role} · ${secondary.execution}`}
                            aria-current={current ? "true" : undefined}
                            onClick={() => handleCardSelect(node.id)}
                            disabled={disabled}
                            className={cn(
                              "flex size-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border/75 border-l-4 p-3.5 text-start shadow-composer outline-none transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default dark:shadow-composer-dark",
                              needsHuman ? "bg-warning-surface" : "bg-card",
                              current
                                ? "task-graph-node-selected border-t-ring/65 border-r-ring/65 border-b-ring/65"
                                : isConnectSource
                                  ? "border-t-info/70 border-r-info/70 border-b-info/70"
                                  : canConnectTarget
                                    ? "border-t-info/50 border-r-info/50 border-b-info/50"
                                    : "",
                              attempt
                                ? tone.stripe
                                : dependencies.length
                                  ? "border-l-info/70"
                                  : "border-l-success",
                            )}
                          >
                            <span
                              className={cn(
                                "flex w-full min-w-0 items-start justify-between gap-2",
                                onDelete && "pe-6",
                              )}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold leading-snug text-foreground">
                                  {title(node)}
                                </span>
                                <span className="mt-0.5 block truncate text-2xs leading-tight text-muted-foreground">
                                  {secondary.role}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  "max-w-24 min-w-0 shrink-0 truncate rounded-md px-1.5 py-0.5 text-3xs font-semibold",
                                  attempt
                                    ? cn(tone.surface, tone.color)
                                    : dependencies.length
                                      ? "bg-info/10 text-info-foreground"
                                      : "bg-success/12 text-success-foreground",
                                )}
                              >
                                {badgeLabel}
                              </span>
                            </span>
                            <span
                              className={cn(
                                "line-clamp-2 w-full min-w-0 wrap-anywhere text-xs leading-relaxed",
                                needsHuman
                                  ? "font-medium text-warning-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {secondary.detail ||
                                (graphNodeKind(node) === "command_gate"
                                  ? node.verifier?.kind === "command"
                                    ? node.verifier.command
                                    : node.verifier?.filePath || "点击配置检查规则"
                                  : graphNodeKind(node) === "approval_gate"
                                    ? node.approvalPrompt?.trim() || "等待人工审批确认"
                                    : node.task.trim() || "点击配置任务内容")}
                            </span>
                            <span className="flex w-full min-w-0 items-center justify-between gap-2 border-t border-border/60 pt-2 font-mono text-3xs text-muted-foreground">
                              <span className="min-w-0 flex-1 truncate">
                                {secondary.execution} · {WORKSPACE_SHORT[node.workspace]}
                              </span>
                              {secondary.duration ? (
                                <span className="shrink-0 tabular-nums">{secondary.duration}</span>
                              ) : attempt?.sha ? (
                                <span className="shrink-0 tabular-nums">
                                  {attempt.sha.slice(0, 6)}
                                </span>
                              ) : null}
                            </span>
                          </button>
                          {onDelete && (
                            <Tooltip>
                              <TooltipTrigger
                                render={<span className="absolute end-1.5 top-1.5" />}
                              >
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost-destructive"
                                  aria-label={`删除节点：${title(node)}`}
                                  disabled={disabled || dependents.length > 0}
                                  onClick={() => onDelete(node.id)}
                                >
                                  <Trash2Icon aria-hidden="true" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipPopup>
                                {dependents.length
                                  ? `先解除 ${dependents.map(title).join("、")} 的依赖`
                                  : `删除 ${title(node)}`}
                              </TooltipPopup>
                            </Tooltip>
                          )}
                          {(onAddDownstream || onConnect) && !disabled && (
                            <div className="pointer-events-none absolute -end-3 top-1/2 flex -translate-y-1/2 flex-col gap-1 opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
                              {onAddDownstream && nodes.length < 32 && (
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <button
                                        type="button"
                                        aria-label={`在 ${title(node)} 后追加下游节点`}
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          onAddDownstream(node.id);
                                        }}
                                        className="grid size-6 place-items-center rounded-full border border-border bg-popover text-muted-foreground shadow-xs hover:border-primary hover:text-primary"
                                      />
                                    }
                                  >
                                    <PlusIcon className="size-3.5" aria-hidden="true" />
                                  </TooltipTrigger>
                                  <TooltipPopup>追加下游 Agent</TooltipPopup>
                                </Tooltip>
                              )}
                              {onConnect && (
                                <Tooltip>
                                  <TooltipTrigger
                                    render={
                                      <button
                                        type="button"
                                        aria-label={`从 ${title(node)} 建立依赖连线`}
                                        aria-pressed={isConnectSource}
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          setConnectFrom(isConnectSource ? null : node.id);
                                        }}
                                        className={cn(
                                          "grid size-6 place-items-center rounded-full border shadow-xs",
                                          isConnectSource
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-border bg-popover text-muted-foreground hover:border-primary hover:text-primary",
                                        )}
                                      />
                                    }
                                  >
                                    <Link2Icon className="size-3.5" aria-hidden="true" />
                                  </TooltipTrigger>
                                  <TooltipPopup>拉线连接到已有节点</TooltipPopup>
                                </Tooltip>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
