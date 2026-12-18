import { graphStateLabel } from "@agentrouter/client-runtime/state/task-graphs";
import type { GraphAttempt, GraphNode } from "@agentrouter/contracts";
import { useId } from "react";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  CircleDotIcon,
  Clock3Icon,
  GitBranchIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { taskGraphLayout } from "./taskGraphLayout";

const tones = {
  idle: { icon: Clock3Icon, color: "text-muted-foreground", surface: "bg-muted" },
  running: { icon: CircleDotIcon, color: "text-primary", surface: "bg-primary/10" },
  waiting: {
    icon: Clock3Icon,
    color: "text-amber-800 dark:text-amber-300",
    surface: "bg-amber-500/12",
  },
  issue: { icon: AlertCircleIcon, color: "text-destructive", surface: "bg-destructive/10" },
  done: {
    icon: CheckIcon,
    color: "text-emerald-800 dark:text-emerald-300",
    surface: "bg-emerald-500/12",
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
  onSelect,
  onDelete,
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
  };
  onSelect: (id: string) => void;
  onDelete: ((id: string) => void) | undefined;
  disabled: boolean;
}) {
  const gridId = useId();
  const layout = taskGraphLayout(nodes);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const byAttempt = new Map(attempts.map((attempt) => [attempt.id, attempt]));
  const isRelated = (edge: { from: string; to: string }) =>
    edge.from === selected || edge.to === selected;
  return (
    <div className="flex min-h-0 min-w-0 grow flex-col border-y border-border/75 bg-muted/28">
      {layout.hasCycle && (
        <p role="status" className="px-4 pt-3 text-xs text-destructive">
          存在循环依赖。选择节点，在配置中移除对应前置。
        </p>
      )}
      <div className="relative flex min-h-0 min-w-0 grow flex-col">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full text-muted-foreground/23"
        >
          <defs>
            <pattern id={gridId} width={16} height={16} patternUnits="userSpaceOnUse">
              <circle cx={8} cy={8} r={0.75} fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${gridId})`} />
        </svg>
        <div
          role="region"
          aria-label="执行关系图画布"
          tabIndex={0}
          className="relative min-h-48 min-w-0 grow overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-lg:max-h-[min(40dvh,24rem)]"
        >
          {!nodes.length ? (
            <div className="grid min-h-48 place-content-center justify-items-center px-5 text-center">
              <WorkflowIcon className="mb-3 size-6 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-medium">添加 Agent 开始分工</p>
              <p className="mt-1 text-xs text-muted-foreground">设好前置节点后，连线会自动出现。</p>
            </div>
          ) : (
            <div className="grid min-h-full w-max min-w-full place-items-center">
              <div className="relative" style={{ width: layout.width, height: layout.height }}>
                <svg
                  width={layout.width}
                  height={layout.height}
                  aria-hidden="true"
                  className="absolute pointer-events-none inset-0"
                >
                  {layout.edges
                    .toSorted((a, b) => Number(isRelated(a)) - Number(isRelated(b)))
                    .map((edge) => (
                      <g
                        className={isRelated(edge) ? "text-primary" : "text-muted-foreground/55"}
                        key={`${edge.from}:${edge.to}`}
                      >
                        <path
                          d={edge.d}
                          stroke="currentColor"
                          strokeWidth={isRelated(edge) ? 2 : 1.5}
                          fill="none"
                          strokeLinejoin="round"
                        />
                        <path d={edge.arrow} fill="currentColor" />
                      </g>
                    ))}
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
                    const Icon = attempt
                      ? tone.icon
                      : dependencies.length
                        ? ArrowRightIcon
                        : GitBranchIcon;
                    const secondary = caption(node, attempt);
                    const summary = attempt
                      ? graphStateLabel[attempt.state]
                      : dependencies.length
                        ? `等 ${dependencies.map(title).join("、")}`
                        : "可直接开始";
                    return (
                      <li
                        className="absolute"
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
                          onClick={() => onSelect(node.id)}
                          disabled={disabled}
                          className={cn(
                            "grid size-full min-w-0 content-start gap-1.5 rounded-xl border bg-popover p-3 text-start shadow-xs outline-none hover:border-muted-foreground/55 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default",
                            current
                              ? "border-primary/75 ring-2 ring-inset ring-primary/15"
                              : "border-border",
                          )}
                        >
                          <span
                            className={cn(
                              "flex items-center gap-1.5 text-2xs font-medium",
                              onDelete && "pe-6",
                              attempt ? tone.color : "text-muted-foreground",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-5 shrink-0 place-items-center rounded-md",
                                attempt ? tone.surface : "bg-muted",
                              )}
                            >
                              <Icon className="size-3" aria-hidden="true" />
                            </span>
                            <span className="truncate">{summary}</span>
                          </span>
                          <span className="min-w-0 truncate text-sm font-semibold leading-tight">
                            {title(node)}
                          </span>
                          <span className="grid min-w-0 gap-0.5 text-2xs leading-tight text-muted-foreground">
                            <span className="truncate">{secondary.role}</span>
                            <span className="truncate">{secondary.execution}</span>
                          </span>
                        </button>
                        {onDelete && (
                          <Tooltip>
                            <TooltipTrigger render={<span className="absolute end-2 top-2" />}>
                              <Button
                                type="button"
                                size="icon-sm"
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
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
