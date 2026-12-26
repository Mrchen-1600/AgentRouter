import { useId, useRef, useState, type ReactNode } from "react";
import { useAtomValue } from "@effect/atom-react";
import * as Schema from "effect/Schema";
import {
  graphAttentionSummary,
  graphAttemptDurationMs,
  graphAttemptLabel,
  graphDependencies,
  graphFailureKindLabel,
  graphFinalResults,
  graphLaunchIssue,
  graphNodeActions,
  graphNodeSummaryText,
  graphPromptReview,
  graphRoleOptions,
  graphRolePreview,
  newGraphNode,
  roleTemplateConfigChanged,
  roleTemplateUpdate,
  routingStrategyLabel,
} from "@agentrouter/client-runtime/state/task-graphs";
import { formatTokens, formatUsd } from "@agentrouter/shared/usageFormat";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import {
  CommandId,
  graphNodeAncestors,
  graphNodeKind,
  graphReportInstructions,
  nodeSupportsRevision,
  RuntimeMode,
  ThreadId,
  isProviderAvailable,
  isRuntimeModeAbove,
  projectAgentRole,
  restoreRoleTemplate,
  roleTemplateIssue,
  projectRoleTemplatesIssue,
  roleTemplateText,
  roleVariableFields,
  resolveProjectProviderInstanceEnabled,
  type AgentRoleProjectInputs,
  type ProjectSettingsOverrides,
  type EnvironmentId,
  type GraphAddress,
  type GraphChange,
  type GraphNode,
  type GraphNodeCostSummary,
  type GraphNodeKind,
  type GraphNodeOnExhausted,
  type GraphNodePolicy,
  type GraphPlan,
  type GraphRecord,
  type ProjectAgentRole,
  type ServerProvider,
  type VerificationReport,
  type VerifierSpec,
} from "@agentrouter/contracts";
import { exhaustedUsageWindow } from "@agentrouter/shared/usageLimits";
import {
  ArrowRightIcon,
  BookmarkPlusIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FolderOpenIcon,
  Settings2Icon,
  SparklesIcon,
  Trash2Icon,
  WorkflowIcon,
} from "lucide-react";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useNowMinute } from "../../hooks/useNowMinute";
import { graphs } from "../../state/taskGraph";
import { serverEnvironment } from "../../state/server";
import { PublishedGraphResult } from "../knowledge/PublishedGraphResult";
import { useAtomCommand } from "../../state/use-atom-command";
import { useEnvironmentQuery } from "../../state/query";
import { cn, randomUUID } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { RoleTemplateFields } from "../settings/RoleTemplateFields";
import { Checkbox } from "../ui/checkbox";
import { TaskGraphCanvas, graphStateTone } from "./TaskGraphCanvas";
import { TaskGraphDiffView } from "./TaskGraphDiffView";
import { LoadPlaybookDialog, SavePlaybookDialog } from "./TaskGraphPlaybookDialogs";
import { formatDurationCompact } from "../agentrouter-gittree/projection";
import { graphDependents } from "./taskGraphLayout";
import { getRuntimeModeConfig } from "./runtimeModeConfig";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogPopup,
  DialogPanel,
  DialogTrigger,
} from "../ui/dialog";

function OptionalNumberInput({
  value,
  min,
  max,
  step,
  allowDecimal,
  placeholder,
  disabled,
  ariaLabel,
  onCommit,
}: {
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
  allowDecimal?: boolean;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  onCommit: (next: number | undefined) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = draft ?? (value === undefined ? "" : String(value));

  const parseValue = (rawValue: string): number | undefined => {
    const trimmed = rawValue.trim();
    if (trimmed === "") return undefined;
    const parsed = allowDecimal ? Number.parseFloat(trimmed) : Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed < min) return undefined;
    return Math.min(max, allowDecimal ? Math.round(parsed * 100) / 100 : parsed);
  };

  return (
    <Input
      size="sm"
      type="number"
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      value={display}
      onChange={(event) => {
        const raw = event.target.value;
        setDraft(raw);
        if (raw.trim() === "") {
          if (value !== undefined) onCommit(undefined);
          return;
        }
        const parsed = parseValue(raw);
        if (parsed !== undefined && parsed !== value) {
          onCommit(parsed);
        }
      }}
      onBlur={(event) => {
        const raw = event.target.value;
        const trimmed = raw.trim();
        if (trimmed === "") {
          if (value !== undefined) onCommit(undefined);
        } else {
          const parsed = parseValue(trimmed);
          if (parsed !== undefined && parsed !== value) {
            onCommit(parsed);
          }
        }
        setDraft(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
    />
  );
}

const WORKSPACES = {
  shared: "共享父工作区",
  worktree: "独立 Git 工作区",
  integrated: "集成前置代码",
} satisfies Record<GraphNode["workspace"], string>;

function reconcileGateWorkspace(node: GraphNode, nodes: readonly GraphNode[]): GraphNode {
  if (graphNodeKind(node) === "agent") return node;
  const hasCodeParent = node.after.some((id) => {
    const parent = nodes.find((candidate) => candidate.id === id);
    return parent !== undefined && parent.workspace !== "shared";
  });
  if (hasCodeParent && node.workspace === "shared") {
    return { ...node, workspace: "integrated" };
  }
  if (!hasCodeParent && node.workspace === "integrated") {
    return { ...node, workspace: "shared" };
  }
  return node;
}

const modeLabel = (mode: RuntimeMode) => getRuntimeModeConfig(mode, "zh-CN").label;
const modelKey = (model: GraphPlan["model"]) => JSON.stringify([model.instanceId, model.model]);
const providerUnavailable = (provider: ServerProvider) =>
  !provider.enabled ||
  !provider.installed ||
  !isProviderAvailable(provider) ||
  provider.status === "error" ||
  provider.status === "disabled" ||
  provider.auth.status === "unauthenticated";

const ATTENTION_DOT_CLASS = {
  idle: "bg-muted-foreground/60",
  running: "bg-primary",
  waiting: "bg-warning",
  issue: "bg-destructive",
  done: "bg-success",
} as const;

const ATTENTION_TEXT_CLASS = {
  idle: "text-muted-foreground",
  running: "text-primary",
  waiting: "text-warning-foreground",
  issue: "text-destructive",
  done: "text-success-foreground",
} as const;

function executionConfig(
  node: GraphNode,
  plan: GraphPlan,
  role: ProjectAgentRole | undefined,
  providers: readonly ServerProvider[],
) {
  const inheritedModel = role?.defaultModel ?? plan.model;
  const selection = node.model ?? inheritedModel;
  const provider = providers.find((item) => item.instanceId === selection.instanceId);
  const ceiling = isRuntimeModeAbove(plan.mode, role?.maxRuntimeMode)
    ? (role?.maxRuntimeMode ?? plan.mode)
    : plan.mode;
  const supported = provider?.supportedRuntimeModes;
  const allowsMode = (mode: RuntimeMode) =>
    !isRuntimeModeAbove(mode, ceiling) && (!supported?.length || supported.includes(mode));
  const inheritedMode = RuntimeMode.literals.findLast(allowsMode) ?? "approval-required";
  return {
    inheritedModel,
    selection,
    provider,
    allowsMode,
    inheritedMode,
    mode: node.mode ?? inheritedMode,
  };
}

function modelName(model: GraphPlan["model"], providers: readonly ServerProvider[]) {
  return (
    providers
      .find((item) => item.instanceId === model.instanceId)
      ?.models.find((item) => item.slug === model.model)?.name ?? model.model
  );
}

interface Props extends GraphAddress {
  renderChild?: ((threadId: ThreadId) => ReactNode) | undefined;
  environmentId: EnvironmentId;
  model: GraphPlan["model"];
  mode: RuntimeMode;
  roles: readonly ProjectAgentRole[];
  providers: readonly ServerProvider[];
  onOpenThread: (id: GraphAddress["threadId"]) => void;
  onOpenWorkbench?: ((nodeId?: string) => void) | undefined;
}
type TemplateProps = {
  templatesEnabled: boolean;
  projectSettings?: ProjectSettingsOverrides | undefined;
  presentation: "dialog" | "workbench";
  initialNodeId?: string | undefined;
  onBackToChat?: (() => void) | undefined;
};

function GraphAnswer({
  g,
  n,
  environmentId,
}: {
  g: GraphRecord;
  n: GraphRecord["attempts"][number];
  environmentId: EnvironmentId;
}) {
  const [text, setText] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const send = useAtomCommand(graphs.change, { reportFailure: false }),
    can = useAtomValue(graphs.change.permissionAtom(environmentId));
  if (!n.runId || (n.state !== "needs_report" && !(n.state === "waiting" && n.question)))
    return null;
  const runId = n.runId;
  return (
    <form
      className="space-y-2.5 rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface p-3.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || busy || !can) return;
        setBusy(true);
        const res = await send({
          environmentId,
          input: {
            projectId: g.projectId,
            threadId: g.threadId,
            revision: g.revision,
            action: {
              type: "answer",
              attempt: n.attempt,
              node: n.id,
              runId,
              text: text.trim(),
              commandId: CommandId.make(randomUUID()),
            },
          },
        }).finally(() => setBusy(false));
        if (res._tag === "Failure") setError(String(squashAtomCommandFailure(res)));
        else setText("");
      }}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-warning-foreground">
        <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
        <span>需要人工回复以续跑下游</span>
      </div>
      {n.question?.text ? (
        <p className="text-xs leading-relaxed text-foreground/90">{n.question.text}</p>
      ) : null}
      <Textarea
        aria-label="回复此节点"
        placeholder="补充说明或确认结论给这个节点…"
        value={text}
        maxLength={8000}
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit" size="sm" className="w-full" disabled={!text.trim() || busy || !can}>
        回复此节点
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function GraphApprovalPanel({
  g,
  node,
  n,
  operate,
  busy,
  send,
  hasDiffTarget,
  onOpenDiff,
}: {
  g: GraphRecord;
  node: GraphNode;
  n: GraphRecord["attempts"][number];
  operate: boolean;
  busy: boolean;
  send: (operation: GraphChange["action"]) => Promise<void>;
  hasDiffTarget: boolean;
  onOpenDiff: () => void;
}) {
  const checklist = node.approvalChecklist ?? [];
  const [checkedItems, setCheckedItems] = useState<readonly string[]>([]);
  const [note, setNote] = useState("");
  if (n.state !== "waiting_approval") return null;
  const allChecked = checklist.every((item) => checkedItems.includes(item));
  return (
    <div className="space-y-3 rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-warning-foreground">
          <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
          <span>等待人工审批拍板</span>
        </div>
        {hasDiffTarget && (
          <Button type="button" size="xs" variant="outline" onClick={onOpenDiff}>
            审阅合并差异
          </Button>
        )}
      </div>
      {node.approvalPrompt?.trim() ? (
        <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground/90">
          {node.approvalPrompt.trim()}
        </p>
      ) : null}
      {checklist.length > 0 && (
        <fieldset className="space-y-1.5">
          <legend className="text-2xs font-medium text-muted-foreground">
            请逐项核对确认（{checkedItems.length}/{checklist.length}）
          </legend>
          {checklist.map((item) => {
            const checked = checkedItems.includes(item);
            return (
              <label
                key={item}
                className="flex items-start gap-2 rounded-md bg-background/85 px-2.5 py-1.5 text-xs"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(next) =>
                    setCheckedItems((old) =>
                      next
                        ? old.includes(item)
                          ? old
                          : [...old, item]
                        : old.filter((entry) => entry !== item),
                    )
                  }
                />
                <span className="wrap-anywhere text-foreground">{item}</span>
              </label>
            );
          })}
        </fieldset>
      )}
      <Textarea
        aria-label="审批意见或驳回原因"
        placeholder={
          node.revision
            ? "可选填通过备注；若驳回请填写具体问题（将自动打回上游修复）…"
            : "可选填通过备注；若驳回请填写驳回原因…"
        }
        rows={2}
        maxLength={8000}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!operate || busy || !allChecked}
          onClick={() => {
            void send({
              type: "approve",
              node: node.id,
              ...(note.trim() ? { note: note.trim() } : {}),
              ...(checkedItems.length ? { checkedItems: [...checkedItems] } : {}),
            }).then(() => setNote(""));
          }}
        >
          通过审批
        </Button>
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={!operate || busy || !note.trim()}
          onClick={() => {
            void send({
              type: "reject",
              node: node.id,
              reason: note.trim(),
            }).then(() => setNote(""));
          }}
        >
          {node.revision ? "驳回并打回修复" : "驳回审批"}
        </Button>
      </div>
      {g.revisionCount ? (
        <p className="text-2xs text-muted-foreground">当前整图已自动返工 {g.revisionCount} 轮。</p>
      ) : null}
    </div>
  );
}

function VerificationReportCard({ report }: { report: VerificationReport }) {
  const variant =
    report.status === "passed" ? "success" : report.status === "failed" ? "error" : "warning";
  const label =
    report.status === "passed"
      ? "检查通过"
      : report.status === "failed"
        ? "检查未通过"
        : "运行异常";
  return (
    <div className="space-y-2.5 rounded-lg border border-border/75 bg-muted/35 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge size="sm" variant={variant}>
            {label}
          </Badge>
          <span className="font-medium text-foreground">{report.summary}</span>
        </div>
        <span className="font-mono text-2xs tabular-nums text-muted-foreground">
          {report.exitCode !== undefined && report.exitCode !== null
            ? `exit ${report.exitCode}`
            : ""}
          {report.durationMs !== undefined ? ` · ${report.durationMs}ms` : ""}
        </span>
      </div>
      {report.issues.length > 0 && (
        <ul className="space-y-1.5 border-t border-border/60 pt-2">
          {report.issues.map((issue) => (
            <li
              key={`${issue.code ?? ""}:${issue.location ?? ""}:${issue.message}`}
              className="space-y-0.5 text-foreground/90"
            >
              <p className="wrap-anywhere">
                {issue.location ? (
                  <span className="me-1.5 font-mono text-2xs text-muted-foreground">
                    [{issue.location}]
                  </span>
                ) : null}
                {issue.message}
              </p>
              {issue.hint ? (
                <p className="text-2xs text-muted-foreground">建议：{issue.hint}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {(report.stderrExcerpt || report.stdoutExcerpt) && (
        <details className="rounded-md bg-background/80 p-2">
          <summary className="cursor-pointer text-2xs font-medium text-muted-foreground">
            查看命令输出日志
          </summary>
          <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap wrap-anywhere font-mono text-2xs leading-relaxed text-foreground/85">
            {report.stderrExcerpt || report.stdoutExcerpt}
          </pre>
        </details>
      )}
    </div>
  );
}

const TASK_GRAPH_STATUS_BAR_COLLAPSED_KEY = "agentrouter:task-graph-status-bar-collapsed";

export function TaskGraphStatusBar({
  record: g,
  onOpenGraph,
}: {
  record: GraphRecord;
  onOpenGraph: (nodeId?: string) => void;
}) {
  const [collapsed, setCollapsed] = useLocalStorage(
    TASK_GRAPH_STATUS_BAR_COLLAPSED_KEY,
    false,
    Schema.Boolean,
  );
  const attention = graphAttentionSummary(g);
  const nextFocusId = attention.attentionNodes[0]?.id ?? attention.pendingApplyNode?.id;
  const progressPct =
    attention.totalCount > 0
      ? Math.min(100, Math.round((attention.doneCount / attention.totalCount) * 100))
      : 0;
  if (collapsed) {
    return (
      <div role="region" aria-label="任务图状态栏" className="relative z-10 h-0 shrink-0">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label="展开任务图状态栏"
                aria-expanded={false}
                onClick={() => setCollapsed(false)}
                className="absolute top-0 left-1/2 inline-flex h-5 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-b-md border border-t-0 border-border/75 bg-background/95 px-2 text-2xs text-muted-foreground shadow-2xs backdrop-blur-xs transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              />
            }
          >
            <span
              className={cn("size-1.5 shrink-0 rounded-full", ATTENTION_DOT_CLASS[attention.tone])}
              aria-hidden="true"
            />
            <span className="tabular-nums">
              {attention.needsHumanCount > 0
                ? `${attention.needsHumanCount} 待裁决`
                : g.phase === "draft"
                  ? `${attention.totalCount} 节点`
                  : `${attention.doneCount}/${attention.totalCount}`}
            </span>
            <ChevronDownIcon className="size-3 shrink-0" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipPopup side="bottom">展开任务图状态栏</TooltipPopup>
        </Tooltip>
      </div>
    );
  }
  return (
    <div
      role="region"
      aria-label="任务图状态栏"
      className="flex h-9 shrink-0 flex-nowrap items-center justify-between gap-2 border-b border-border/75 bg-background pl-(--workspace-gutter-start) pr-(--workspace-gutter-end) text-xs"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold",
            ATTENTION_TEXT_CLASS[attention.tone],
          )}
        >
          <span
            className={cn("size-2 shrink-0 rounded-full", ATTENTION_DOT_CLASS[attention.tone])}
            aria-hidden="true"
          />
          {attention.label}
        </span>
        {g.phase !== "draft" && attention.totalCount > 0 ? (
          <span
            aria-hidden="true"
            className="hidden h-1 w-16 shrink-0 overflow-hidden rounded-full bg-secondary sm:inline-block"
          >
            <span
              className={cn(
                "block h-full rounded-full transition-[width] duration-300",
                ATTENTION_DOT_CLASS[attention.tone],
              )}
              style={{ width: `${progressPct}%` }}
            />
          </span>
        ) : null}
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {g.plan.goal.trim() || "任务图"}
        </span>
        <span className="hidden shrink-0 whitespace-nowrap font-mono text-2xs tabular-nums text-muted-foreground sm:inline">
          {g.phase === "draft"
            ? `${attention.totalCount} 个节点`
            : `已完成 ${attention.doneCount}/${attention.totalCount}`}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {nextFocusId && (
          <Button size="xs" variant="secondary" onClick={() => onOpenGraph(nextFocusId)}>
            {attention.pendingApplyNode
              ? "审查并应用"
              : attention.needsHumanCount > 0
                ? `去处理 (${attention.needsHumanCount})`
                : "去处理"}
          </Button>
        )}
        <Button size="xs" variant="ghost-muted" onClick={() => onOpenGraph()}>
          任务图 →
        </Button>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-xs"
                variant="ghost-muted"
                aria-label="收起任务图状态栏"
                aria-expanded={true}
                onClick={() => setCollapsed(true)}
              />
            }
          >
            <ChevronUpIcon />
          </TooltipTrigger>
          <TooltipPopup side="bottom">收起任务图状态栏</TooltipPopup>
        </Tooltip>
      </div>
    </div>
  );
}

export function TaskGraphConversationResults({
  record: g,
  environmentId,
  onOpenGraph,
}: {
  record: GraphRecord;
  environmentId: EnvironmentId;
  onOpenGraph?: ((nodeId?: string) => void) | undefined;
}) {
  const results = graphFinalResults(g);
  if (results.length === 0) return null;
  return (
    <div className="messages-timeline-row-frame">
      <section aria-label="任务图成果" className="chat-content-lane space-y-6 pt-3 pb-4">
        {results.map(({ node, attempt }) => (
          <article key={node.id} aria-label={node.title} className="space-y-2.5">
            {results.length > 1 || onOpenGraph ? (
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate font-medium">{node.title}</span>
                {onOpenGraph ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost-muted"
                    onClick={() => onOpenGraph(node.id)}
                  >
                    在任务图中查看
                  </Button>
                ) : null}
              </div>
            ) : null}
            <PublishedGraphResult address={g} n={attempt} environmentId={environmentId} />
          </article>
        ))}
      </section>
    </div>
  );
}

export function TaskGraphWorkbench(
  p: Omit<Props, "onOpenWorkbench"> & {
    initialNodeId?: string | undefined;
    onBackToChat?: (() => void) | undefined;
  },
) {
  const config = useAtomValue(serverEnvironment.configValueAtom(p.environmentId));
  if (!config?.environment.capabilities.taskGraphs) return null;
  const resolvedProviders = p.providers.map((provider) => {
    const settings = config.settings;
    return settings?.providerInstances
      ? {
          ...provider,
          enabled: resolveProjectProviderInstanceEnabled(
            settings,
            p.projectId,
            provider.instanceId,
          ),
        }
      : provider;
  });
  return (
    <section
      aria-label="任务图工作台"
      data-task-graph-workbench=""
      className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"
    >
      <GraphBody
        {...p}
        providers={resolvedProviders}
        templatesEnabled={config.environment.capabilities.agentRoleTemplates === true}
        projectSettings={config.settings?.projectSettingsOverrides[p.projectId]}
        presentation="workbench"
        initialNodeId={p.initialNodeId}
        onBackToChat={p.onBackToChat}
      />
    </section>
  );
}

export function TaskGraphButton(p: Props) {
  const [open, setOpen] = useState(false);
  const config = useAtomValue(serverEnvironment.configValueAtom(p.environmentId));
  if (!config?.environment.capabilities.taskGraphs) return null;
  if (p.onOpenWorkbench) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              aria-label="任务图"
              data-task-graph-trigger=""
              size="icon-sm"
              variant="ghost-muted"
              onClick={() => p.onOpenWorkbench?.()}
            />
          }
        >
          <WorkflowIcon aria-hidden="true" />
        </TooltipTrigger>
        <TooltipPopup>任务图</TooltipPopup>
      </Tooltip>
    );
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <DialogTrigger
          render={
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  aria-label="任务图"
                  data-task-graph-trigger=""
                  size="icon-sm"
                  variant="ghost-muted"
                />
              }
            />
          }
        >
          <WorkflowIcon aria-hidden="true" />
        </DialogTrigger>
        <TooltipPopup>任务图</TooltipPopup>
      </Tooltip>
      <DialogPopup
        className="overflow-hidden sm:max-w-6xl lg:h-[min(52rem,calc(100dvh-2rem))]"
        data-task-graph-dialog=""
      >
        <div className="shrink-0 border-b border-border/70">
          <DialogHeader>
            <div className="flex items-center gap-3 pe-9">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <WorkflowIcon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogTitle>任务图</DialogTitle>
                <DialogDescription>
                  分配任务、安排执行顺序，检查每个 Agent 的运行设置。
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>
        {open && (
          <GraphBody
            {...p}
            providers={p.providers.map((provider) => {
              const settings = config.settings;
              return settings?.providerInstances
                ? {
                    ...provider,
                    enabled: resolveProjectProviderInstanceEnabled(
                      settings,
                      p.projectId,
                      provider.instanceId,
                    ),
                  }
                : provider;
            })}
            templatesEnabled={config.environment.capabilities.agentRoleTemplates === true}
            projectSettings={config.settings?.projectSettingsOverrides[p.projectId]}
            presentation="dialog"
            onOpenThread={(id) => {
              setOpen(false);
              p.onOpenThread(id);
            }}
          />
        )}
      </DialogPopup>
    </Dialog>
  );
}

function GraphBody(p: Props & TemplateProps) {
  const watch = useEnvironmentQuery(
    graphs.watch({
      environmentId: p.environmentId,
      input: { threadId: p.threadId, projectId: p.projectId },
    }),
  );
  if (!watch.isSuccess) {
    return p.presentation === "dialog" ? (
      <DialogPanel>
        <p role={watch.error ? "alert" : "status"} className="text-sm text-muted-foreground">
          {watch.error ?? "正在读取任务图…"}
        </p>
      </DialogPanel>
    ) : (
      <div className="p-6">
        <p role={watch.error ? "alert" : "status"} className="text-sm text-muted-foreground">
          {watch.error ?? "正在读取任务图…"}
        </p>
      </div>
    );
  }
  return <GraphForm {...p} threadId={watch.data?.threadId ?? p.threadId} record={watch.data} />;
}

function GraphForm(p: Props & TemplateProps & { record: GraphRecord | null }) {
  const { record } = p;
  const nowMinute = useNowMinute();
  const now = Date.parse(`${nowMinute}:00Z`);
  const isModelExhausted = (provider: ServerProvider | undefined, modelSlug: string) =>
    exhaustedUsageWindow(provider, now, modelSlug) !== undefined;
  const plannerModels = p.providers.flatMap((provider) =>
    providerUnavailable(provider)
      ? []
      : provider.models.map((model) => ({
          selection: { instanceId: provider.instanceId, model: model.slug },
          provider: provider.displayName ?? provider.instanceId,
          label: model.name,
          exhausted: isModelExhausted(provider, model.slug),
        })),
  );
  const availableModels = plannerModels.filter((item) => !item.exhausted);
  const resolveDefaultPlannerModel = (): GraphPlan["model"] => {
    const currentProvider = p.providers.find((item) => item.instanceId === p.model.instanceId);
    if (
      currentProvider &&
      !providerUnavailable(currentProvider) &&
      !isModelExhausted(currentProvider, p.model.model) &&
      currentProvider.models.some((model) => model.slug === p.model.model)
    ) {
      return p.model;
    }
    return availableModels[0]?.selection ?? p.model;
  };
  const [draftState, setDraftState] = useState<{
    baseRevision: number;
    dirty: boolean;
    plan: GraphPlan;
  }>(() => {
    const currentProvider = p.providers.find((item) => item.instanceId === p.model.instanceId);
    const initialModel =
      currentProvider &&
      (providerUnavailable(currentProvider) || isModelExhausted(currentProvider, p.model.model))
        ? (availableModels[0]?.selection ?? p.model)
        : p.model;
    return {
      baseRevision: record?.revision ?? 0,
      dirty: false,
      plan: record?.plan ?? {
        goal: "",
        model: initialModel,
        mode: p.mode,
        nodes: [newGraphNode(randomUUID())],
      },
    };
  });
  const [quickPrompt, setQuickPrompt] = useState("");
  const [plannerModelKey, setPlannerModelKey] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [adjustBudgetOpen, setAdjustBudgetOpen] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState<{
    maxCostUsd: number | undefined;
    maxTotalTokens: number | undefined;
  }>({ maxCostUsd: undefined, maxTotalTokens: undefined });
  const [budgetDialogError, setBudgetDialogError] = useState("");
  const [savePlaybookOpen, setSavePlaybookOpen] = useState(false);
  const [loadPlaybookOpen, setLoadPlaybookOpen] = useState(false);
  const [savedHint, setSavedHint] = useState("");
  const [selected, setSelected] = useState(p.initialNodeId ?? record?.viewedAttempt?.id ?? "");
  const canvasSection = useRef<HTMLElement>(null);
  const inspector = useRef<HTMLDivElement>(null);
  const [action, setAction] = useState<
    GraphChange["action"]["type"] | "copy" | "apply" | "generate" | "clear" | null
  >(null);
  const [error, setError] = useState("");
  const [templates, setTemplates] = useState({
    entry: p.projectSettings,
    baseline: p.projectSettings,
  });
  const templateEntry = templates.entry;
  const [editing, setEditing] = useState(false);
  const change = useAtomCommand(graphs.change, { reportFailure: false });
  const apply = useAtomCommand(graphs.apply, { reportFailure: false });
  const generateDraft = useAtomCommand(graphs.generateDraft, { reportFailure: false });
  const clearDraft = useAtomCommand(graphs.clearDraft, { reportFailure: false });
  const operate = useAtomValue(graphs.change.permissionAtom(p.environmentId));
  const write = useAtomValue(graphs.apply.permissionAtom(p.environmentId));
  const canGenerate = useAtomValue(graphs.generateDraft.permissionAtom(p.environmentId));
  const canClear = useAtomValue(graphs.clearDraft.permissionAtom(p.environmentId));
  const roles = graphRoleOptions(p.templatesEnabled ? (templateEntry?.agentRoles ?? []) : p.roles);
  const address = { threadId: p.threadId, projectId: p.projectId };
  const draft = !record || record.phase === "draft";
  const serverDraftRevision = record?.revision ?? 0;
  const plan =
    draft && !draftState.dirty && record && record.revision !== draftState.baseRevision
      ? record.plan
      : draftState.plan;
  const editRevision =
    draft && !draftState.dirty && record ? record.revision : draftState.baseRevision;
  const draftOutdated =
    draft && draftState.dirty && record !== null && record.revision !== draftState.baseRevision;
  const updatePlan = (updater: GraphPlan | ((old: GraphPlan) => GraphPlan)) => {
    setSavedHint("");
    setDraftState((prev) => {
      const currentPlan =
        !prev.dirty && record && record.revision !== prev.baseRevision ? record.plan : prev.plan;
      const baseRevision = !prev.dirty && record ? record.revision : prev.baseRevision;
      return {
        baseRevision,
        dirty: true,
        plan: typeof updater === "function" ? updater(currentPlan) : updater,
      };
    });
  };
  const syncDraftFromServer = () => {
    if (!record) return;
    setDraftState({ baseRevision: record.revision, dirty: false, plan: record.plan });
    setError("");
    setSavedHint("");
  };

  const shown = draft ? plan : record.plan;
  const current = shown.nodes.find((node) => node.id === selected) ?? shown.nodes[0];
  const attempt =
    !draft &&
    (record.viewedAttempt?.id === current?.id && record.viewedAttempt
      ? record.viewedAttempt
      : record.attempts.find((node) => node.id === current?.id));
  const busy = action !== null;
  const review =
    draft && p.templatesEnabled
      ? graphPromptReview(plan, roles, templateEntry?.agentRoleInputs)
      : undefined;
  const roleById = new Map(roles.map((role) => [role.id, role]));
  const configurationIssue = draft
    ? plan.nodes.flatMap((node, index) => {
        if (graphNodeKind(node) !== "agent") return [];
        const target = executionConfig(node, plan, roleById.get(node.role), p.providers);
        const label = node.title.trim() || `Agent ${index + 1}`;
        if (
          (target.provider && providerUnavailable(target.provider)) ||
          (node.model &&
            p.providers.length > 0 &&
            !target.provider?.models.some((model) => model.slug === node.model?.model))
        )
          return [`${label}：所选模型在当前项目中不可用。`];
        return node.mode && !target.allowsMode(node.mode)
          ? [`${label}：所选模型的 Provider 不支持该运行模式。`]
          : [];
      })[0]
    : undefined;
  const issue = draft
    ? (graphLaunchIssue(plan, roles) ?? configurationIssue ?? review?.issue)
    : undefined;
  const stale =
    draft &&
    p.templatesEnabled &&
    roleTemplateConfigChanged(templates.baseline, p.projectSettings) &&
    roleTemplateConfigChanged(templateEntry, p.projectSettings);
  const restartReview = () => {
    setTemplates({ entry: p.projectSettings, baseline: p.projectSettings });
    setError("");
  };
  const attention = !draft ? graphAttentionSummary(record) : null;
  const graphCostQuery = useEnvironmentQuery(
    !draft && record
      ? graphs.costSummary({
          environmentId: p.environmentId,
          input: { projectId: p.projectId, threadId: p.threadId },
        })
      : null,
  );
  const graphCost = graphCostQuery.data ?? null;
  const completed = !draft
    ? record.attempts.filter((node) => node.state === "completed").length
    : 0;
  const ready = shown.nodes.filter((node) => node.after.length === 0).length;
  const links = shown.nodes.reduce((sum, node) => sum + node.after.length, 0);
  const title = (node: GraphNode) => node.title.trim() || `Agent ${shown.nodes.indexOf(node) + 1}`;
  const replace = (node: GraphNode) =>
    updatePlan((old) => ({
      ...old,
      nodes: old.nodes.map((v) => (v.id === node.id ? node : v)),
    }));
  const selectNode = (id: string) => {
    setSelected(id);
    const panel = inspector.current;
    if (!panel) return;
    if (getComputedStyle(panel).overflowY === "auto") {
      panel.scrollTop = 0;
    } else {
      panel.focus({ preventScroll: true });
      panel.scrollIntoView({ block: "start" });
    }
  };
  const defaultPlannerModel = resolveDefaultPlannerModel();
  const plannerUsesCurrentModel =
    defaultPlannerModel.instanceId === p.model.instanceId &&
    defaultPlannerModel.model === p.model.model;
  const selectedPlannerModel =
    availableModels.find((item) => modelKey(item.selection) === plannerModelKey)?.selection ??
    defaultPlannerModel;
  const hasClearableContent =
    record?.phase === "draft" ||
    Boolean(plan.goal.trim()) ||
    Boolean(plan.projectContext?.trim()) ||
    Boolean(quickPrompt.trim()) ||
    plan.nodes.length > 1 ||
    plan.nodes.some((node) => Boolean(node.title.trim() || node.task.trim()));

  const handleGenerateDraft = async () => {
    const prompt = quickPrompt.trim();
    if (!prompt || !canGenerate || busy) return;
    setAction("generate");
    setError("");
    setSavedHint("");
    const res = await generateDraft({
      environmentId: p.environmentId,
      input: {
        ...address,
        prompt,
        model: selectedPlannerModel,
        mode: plan.mode,
      },
    });
    setAction(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    updatePlan(res.value);
    setSelected(res.value.nodes[0]?.id ?? "");
    setSavedHint("已由模型生成草稿，可自由微调");
  };

  const handleConfirmClear = async () => {
    if (busy) return;
    setAction("clear");
    setError("");
    if (record?.phase === "draft") {
      const res = await clearDraft({
        environmentId: p.environmentId,
        input: address,
      });
      if (res._tag === "Failure") {
        setAction(null);
        setConfirmClearOpen(false);
        setError(String(squashAtomCommandFailure(res)));
        return;
      }
    }
    const freshNode = newGraphNode(randomUUID());
    setDraftState({
      baseRevision: 0,
      dirty: false,
      plan: {
        goal: "",
        model: resolveDefaultPlannerModel(),
        mode: p.mode,
        nodes: [freshNode],
      },
    });
    setSelected(freshNode.id);
    setQuickPrompt("");
    setSavedHint("");
    setAction(null);
    setConfirmClearOpen(false);
  };
  const send = async (operation: GraphChange["action"], copy = false) => {
    setAction(copy ? "copy" : operation.type);
    setError("");
    const threadId = copy ? ThreadId.make(randomUUID()) : p.threadId;
    const res = await change({
      environmentId: p.environmentId,
      input: {
        ...address,
        threadId,
        action: operation,
        revision: copy ? 0 : "plan" in operation ? editRevision : serverDraftRevision,
      },
    });
    setAction(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    if (operation.type === "save" && !copy) {
      setDraftState({
        baseRevision: res.value.revision,
        dirty: false,
        plan: operation.plan,
      });
      setSavedHint("草稿已保存");
      return;
    }
    if (copy) {
      p.onOpenThread(threadId);
      return;
    }
    if (operation.type === "start") {
      setDraftState({
        baseRevision: res.value.revision,
        dirty: false,
        plan: operation.plan,
      });
      if (p.presentation === "dialog") p.onOpenThread(threadId);
    }
  };
  const applyResult = async (node: string, sha: string) => {
    if (!record) return;
    setAction("apply");
    setError("");
    const res = await apply({
      environmentId: p.environmentId,
      input: { ...address, revision: record.revision, node, sha },
    });
    setAction(null);
    if (res._tag === "Failure") setError(String(squashAtomCommandFailure(res)));
  };

  const footerContent = (
    <>
      <div
        aria-live="polite"
        className="min-w-0 self-center text-xs text-muted-foreground sm:me-auto"
      >
        {draft
          ? (issue ??
            (savedHint ? `${savedHint} · 不会自动启动 Agent` : "保存草稿不会启动 Agent。"))
          : `${completed} / ${shown.nodes.length} 个节点已完成${
              attention && attention.needsHumanCount > 0
                ? ` · ${attention.needsHumanCount} 项待你处理`
                : ""
            }`}
      </div>
      {draft ? (
        <div className="flex flex-wrap items-center justify-end gap-2 max-sm:[&>button]:flex-1">
          {savedHint && (
            <span role="status" className="text-xs font-medium text-success-foreground">
              {savedHint}
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={!operate || busy || editing}
            onClick={() => setSavePlaybookOpen(true)}
          >
            <BookmarkPlusIcon aria-hidden="true" />
            保存为模板
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!operate || busy || editing}
            onClick={() => void send({ type: "save", plan })}
          >
            {action === "save" ? "保存中…" : "保存草稿"}
          </Button>
          <Button
            size="sm"
            disabled={!operate || busy || editing || stale || !!issue}
            onClick={() =>
              void send({
                type: "start",
                plan,
                ...(review?.digest ? { promptDigest: review.digest } : {}),
              })
            }
          >
            {action === "start" ? "启动中…" : "启动任务图"}
            <ArrowRightIcon />
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          {p.onBackToChat && (
            <Button variant="outline" onClick={p.onBackToChat}>
              返回对话
            </Button>
          )}
          <Button
            variant="outline"
            disabled={!operate || busy}
            onClick={() => setSavePlaybookOpen(true)}
          >
            <BookmarkPlusIcon aria-hidden="true" />
            保存为模板
          </Button>
          <Button
            variant="outline"
            disabled={!operate || busy}
            onClick={() => void send({ type: "save", plan: shown }, true)}
          >
            复制为新草稿
          </Button>
        </div>
      )}
    </>
  );

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
        {stale && !editing && (
          <div
            role="status"
            className="mx-4 mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/35 px-3 py-2 text-sm sm:mx-6"
          >
            当前项目的角色模板或变量已更新。草稿内容不会丢失。
            <Button size="xs" variant="outline" onClick={restartReview}>
              刷新模板与预览
            </Button>
          </div>
        )}
        {draftOutdated && (
          <div
            role="status"
            className="mx-4 mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-warning-foreground sm:mx-6"
          >
            <span>其他窗口已更新了此任务图草稿。你可以载入最新版本，或同步版本后继续保存。</span>
            <div className="flex items-center gap-2">
              <Button size="xs" variant="outline" onClick={syncDraftFromServer}>
                载入最新草稿
              </Button>
              <Button
                size="xs"
                variant="outline"
                onClick={() =>
                  setDraftState((prev) => ({ ...prev, baseRevision: serverDraftRevision }))
                }
              >
                保留当前编辑
              </Button>
            </div>
          </div>
        )}
        {draft ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/75 bg-background px-4 py-2.5 sm:px-5">
            <div className="min-w-56 flex-1">
              <Input
                size="sm"
                aria-label="一句话生成任务图草稿"
                value={quickPrompt}
                maxLength={4000}
                placeholder="用一句话描述你想实现的功能，AI 将结合当前项目生成任务图草稿…"
                disabled={!canGenerate || busy || editing}
                onChange={(event) => setQuickPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void handleGenerateDraft();
                  }
                }}
              />
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <div className="w-56 max-w-full">
                <SelectField
                  aria-label="生成草稿所用模型"
                  value={plannerModelKey}
                  disabled={!canGenerate || busy || editing}
                  onChange={(event) => setPlannerModelKey(event.target.value)}
                >
                  <option value="">
                    {plannerUsesCurrentModel ? "当前对话模型" : "自动选用可用模型"} ·{" "}
                    {modelName(defaultPlannerModel, p.providers)}
                  </option>
                  {plannerModels.map((item) => (
                    <option
                      key={modelKey(item.selection)}
                      value={modelKey(item.selection)}
                      disabled={item.exhausted}
                    >
                      {item.provider} · {item.label}
                      {item.exhausted ? "（额度已用尽）" : ""}
                    </option>
                  ))}
                </SelectField>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!operate || busy || editing}
                onClick={() => setLoadPlaybookOpen(true)}
              >
                <FolderOpenIcon aria-hidden="true" />
                从模板载入
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!canGenerate || busy || editing || !quickPrompt.trim()}
                onClick={() => void handleGenerateDraft()}
              >
                <SparklesIcon aria-hidden="true" />
                {action === "generate" ? "AI 生成中…" : "生成草稿"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost-muted"
                disabled={!canClear || busy || editing || !hasClearableContent}
                onClick={() => setConfirmClearOpen(true)}
              >
                <Trash2Icon aria-hidden="true" />
                清空草稿
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/75 bg-background px-4 py-2.5 sm:px-5">
            <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
              <p className="min-w-0 truncate text-sm font-semibold text-foreground">
                目标：{shown.goal}
              </p>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {completed}/{shown.nodes.length} 已完成
                {record.revisionCount ? ` · 已返工 ${record.revisionCount} 轮` : ""}
                {attention && attention.needsHumanCount > 0
                  ? ` · ${attention.needsHumanCount} 待裁决`
                  : ""}
                {graphCost && graphCost.summary.runCount > 0
                  ? ` · ${formatDurationCompact(graphCost.summary.durationMs) ?? "0s"}${
                      graphCost.summary.totalTokens > 0
                        ? ` · ${formatTokens(graphCost.summary.totalTokens)} tok`
                        : ""
                    }${
                      graphCost.summary.costSource !== "unpriced"
                        ? ` · ${graphCost.summary.costSource === "modelPriced" ? "估算 " : ""}${formatUsd(graphCost.summary.estimatedCostUsd)}`
                        : ""
                    }${graphCost.summary.coverage === "partial" ? "（部分统计）" : ""}`
                  : ""}
              </span>
              {graphCost?.budget && graphCost.budget.state !== "ok" && (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-3xs font-medium",
                    graphCost.budget.state === "exceeded"
                      ? "bg-error-surface text-error-foreground"
                      : "bg-warning-surface text-warning-foreground",
                  )}
                >
                  {graphCost.budget.state === "exceeded" ? "超出预算" : "预算预警"}
                </span>
              )}
              {record.phase !== "completed" &&
                operate &&
                (graphCost?.budget !== null ||
                  record.attempts.some((item) => item.failureKind === "budget_exceeded")) && (
                  <Button
                    type="button"
                    size="xs"
                    variant={
                      graphCost?.budget?.state === "exceeded" ||
                      record.attempts.some((item) => item.failureKind === "budget_exceeded")
                        ? "secondary"
                        : "ghost-muted"
                    }
                    disabled={busy}
                    onClick={() => {
                      const spentUsd = graphCost?.summary.estimatedCostUsd ?? 0;
                      const currentUsd =
                        record.plan.maxCostUsd ?? graphCost?.budget?.maxCostUsd ?? undefined;
                      const suggestedUsd =
                        graphCost?.budget?.state === "exceeded" && currentUsd !== undefined
                          ? Math.min(
                              10_000,
                              Math.ceil(Math.max(spentUsd, currentUsd) * 1.5 * 100) / 100,
                            )
                          : record.plan.maxCostUsd;
                      const spentTokens = graphCost?.summary.totalTokens ?? 0;
                      const currentTokens =
                        record.plan.maxTotalTokens ??
                        graphCost?.budget?.maxTotalTokens ??
                        undefined;
                      const suggestedTokens =
                        graphCost?.budget?.state === "exceeded" && currentTokens !== undefined
                          ? Math.min(
                              1_000_000_000,
                              Math.ceil((Math.max(spentTokens, currentTokens) * 1.5) / 10_000) *
                                10_000,
                            )
                          : record.plan.maxTotalTokens;
                      setBudgetDraft({
                        maxCostUsd: suggestedUsd,
                        maxTotalTokens: suggestedTokens,
                      });
                      setBudgetDialogError("");
                      setAdjustBudgetOpen(true);
                    }}
                  >
                    调整预算
                  </Button>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {attention && attention.attentionNodes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-warning-surface px-2.5 py-1 text-xs text-warning-foreground">
                  <span className="font-medium">待裁决：</span>
                  {attention.attentionNodes.map((item) => {
                    const node = shown.nodes.find((candidate) => candidate.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectNode(item.id)}
                        className="cursor-pointer font-semibold underline underline-offset-2"
                      >
                        {node ? title(node) : item.id}
                      </button>
                    );
                  })}
                </div>
              )}
              {attention?.pendingApplyNode && (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => selectNode(attention.pendingApplyNode!.id)}
                >
                  前往审查并应用
                </Button>
              )}
              {p.onBackToChat && (
                <Button size="sm" onClick={p.onBackToChat}>
                  返回对话
                </Button>
              )}
            </div>
          </div>
        )}
        <div className="grid min-w-0 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(21rem,34%)]">
          <section
            ref={canvasSection}
            tabIndex={-1}
            aria-label="执行关系"
            className="flex min-h-0 min-w-0 flex-col border-b border-border/70 lg:border-e lg:border-b-0"
          >
            <TaskGraphCanvas
              nodes={shown.nodes}
              attempts={record?.attempts ?? []}
              selected={current?.id}
              title={title}
              headerSummary={`${shown.nodes.length} 个节点 · ${draft ? `${ready} 个可先启动` : `${completed} 个已完成`} · ${links} 条依赖`}
              revisionCountsByEdge={record?.revisionCountsByEdge}
              onAddNode={
                draft && operate && !busy
                  ? (kind = "agent") => {
                      const node = newGraphNode(randomUUID(), kind);
                      updatePlan((old) => ({ ...old, nodes: [...old.nodes, node] }));
                      selectNode(node.id);
                    }
                  : undefined
              }
              caption={(node, run) => {
                const kind = graphNodeKind(node);
                const role = roleById.get(node.role);
                const detail = run
                  ? run.state === "pending"
                    ? `等待 ${graphDependencies(record!, node).join("、")}`
                    : run.stage || graphNodeSummaryText(run)
                  : kind === "command_gate"
                    ? node.verifier?.kind === "command"
                      ? node.verifier.command
                      : (node.verifier?.filePath ?? "")
                    : kind === "approval_gate"
                      ? (node.approvalPrompt?.trim() ?? "")
                      : node.task.trim();
                const durationMs = run ? graphAttemptDurationMs(run) : null;
                if (kind !== "agent") {
                  return {
                    role: kind === "command_gate" ? "命令检查" : "人工审批",
                    execution: "零 Token 门禁",
                    detail,
                    duration:
                      durationMs !== null
                        ? (formatDurationCompact(durationMs) ?? undefined)
                        : undefined,
                  };
                }
                const target = run ?? executionConfig(node, shown, role, p.providers);
                const model = "selection" in target ? target.selection : target.model;
                return {
                  role: run?.roleLabel ?? role?.label ?? "角色已移除",
                  execution: modelName(model, p.providers),
                  detail,
                  duration:
                    durationMs !== null
                      ? (formatDurationCompact(durationMs) ?? undefined)
                      : undefined,
                };
              }}
              onSelect={selectNode}
              disabled={editing}
              onDelete={
                draft && operate && !busy
                  ? (id) => {
                      const index = shown.nodes.findIndex((node) => node.id === id);
                      updatePlan((old) => ({
                        ...old,
                        nodes: old.nodes.filter((item) => item.id !== id),
                      }));
                      if (current?.id === id)
                        setSelected(shown.nodes[index + 1]?.id ?? shown.nodes[index - 1]?.id ?? "");
                    }
                  : undefined
              }
              onAddDownstream={
                draft && operate && !busy
                  ? (afterId) => {
                      const node: GraphNode = { ...newGraphNode(randomUUID()), after: [afterId] };
                      updatePlan((old) => ({ ...old, nodes: [...old.nodes, node] }));
                      selectNode(node.id);
                    }
                  : undefined
              }
              onConnect={
                draft && operate && !busy
                  ? (fromId, toId) => {
                      updatePlan((old) => ({
                        ...old,
                        nodes: old.nodes.map((node) =>
                          node.id === toId && !node.after.includes(fromId)
                            ? reconcileGateWorkspace(
                                { ...node, after: [...node.after, fromId] },
                                old.nodes,
                              )
                            : node,
                        ),
                      }));
                    }
                  : undefined
              }
              onDisconnect={
                draft && operate && !busy
                  ? (fromId, toId) => {
                      updatePlan((old) => ({
                        ...old,
                        nodes: old.nodes.map((node) =>
                          node.id === toId
                            ? reconcileGateWorkspace(
                                { ...node, after: node.after.filter((id) => id !== fromId) },
                                old.nodes,
                              )
                            : node,
                        ),
                      }));
                    }
                  : undefined
              }
            />
          </section>
          <div
            ref={inspector}
            tabIndex={-1}
            role="region"
            aria-label="节点详情"
            className="min-w-0 px-4 py-4 outline-none sm:px-5 lg:overflow-y-auto"
          >
            <div className="mb-3 lg:hidden">
              <Button
                variant="ghost-muted"
                size="sm"
                onClick={() => {
                  canvasSection.current?.focus({ preventScroll: true });
                  canvasSection.current?.scrollIntoView({ block: "start" });
                }}
              >
                返回执行关系
              </Button>
            </div>
            {draft && !editing && (
              <section className="mb-5 space-y-3 border-b border-border/75 pb-4">
                <p className="text-xs font-medium text-muted-foreground">整图信息</p>
                <Field label="任务目标">
                  <Textarea
                    value={plan.goal}
                    maxLength={8000}
                    rows={2}
                    placeholder="例如：上线登录功能，并审查前后端改动"
                    disabled={!operate || busy}
                    onChange={(event) => updatePlan({ ...plan, goal: event.target.value })}
                  />
                </Field>
                {p.templatesEnabled && (
                  <Field label="项目背景">
                    <Textarea
                      aria-label="项目背景"
                      value={plan.projectContext ?? templateEntry?.agentRoleInputs?.context ?? ""}
                      maxLength={8000}
                      rows={2}
                      placeholder="可选，默认沿用项目设置，修改仅用于本图"
                      disabled={!operate || busy}
                      onChange={(event) =>
                        updatePlan({ ...plan, projectContext: event.target.value })
                      }
                    />
                  </Field>
                )}
                <details className="group rounded-lg bg-muted/55 px-3 py-2">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                    <span>运行限额与返工上限</span>
                    <ChevronDownIcon
                      className="size-3.5 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="mt-3 space-y-3">
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <Field label="单节点回合上限">
                        <Input
                          size="sm"
                          type="number"
                          min={1}
                          max={100}
                          placeholder="沿用默认"
                          disabled={!operate || busy}
                          value={plan.maxTurnsPerNode ?? ""}
                          onChange={(event) => {
                            const raw = event.target.value.trim();
                            const parsed = raw === "" ? undefined : Number.parseInt(raw, 10);
                            const { maxTurnsPerNode: _prev, ...rest } = plan;
                            updatePlan(
                              parsed !== undefined && Number.isFinite(parsed) && parsed >= 1
                                ? { ...rest, maxTurnsPerNode: Math.min(100, parsed) }
                                : rest,
                            );
                          }}
                        />
                      </Field>
                      <Field label="单节点超时（分钟）">
                        <Input
                          size="sm"
                          type="number"
                          min={1}
                          max={720}
                          placeholder="沿用默认"
                          disabled={!operate || busy}
                          value={plan.maxWallClockMinutes ?? ""}
                          onChange={(event) => {
                            const raw = event.target.value.trim();
                            const parsed = raw === "" ? undefined : Number.parseInt(raw, 10);
                            const { maxWallClockMinutes: _prev, ...rest } = plan;
                            updatePlan(
                              parsed !== undefined && Number.isFinite(parsed) && parsed >= 1
                                ? { ...rest, maxWallClockMinutes: Math.min(720, parsed) }
                                : rest,
                            );
                          }}
                        />
                      </Field>
                      <Field label="整图最大返工轮次">
                        <Input
                          size="sm"
                          type="number"
                          min={1}
                          max={20}
                          placeholder="默认 5"
                          disabled={!operate || busy}
                          value={plan.maxTotalRevisionRounds ?? ""}
                          onChange={(event) => {
                            const raw = event.target.value.trim();
                            const parsed = raw === "" ? undefined : Number.parseInt(raw, 10);
                            const { maxTotalRevisionRounds: _prev, ...rest } = plan;
                            updatePlan(
                              parsed !== undefined && Number.isFinite(parsed) && parsed >= 1
                                ? { ...rest, maxTotalRevisionRounds: Math.min(20, parsed) }
                                : rest,
                            );
                          }}
                        />
                      </Field>
                      <Field label="整图估算费用上限（USD）">
                        <OptionalNumberInput
                          min={0.01}
                          max={10000}
                          step={0.5}
                          allowDecimal
                          placeholder="沿用项目默认"
                          disabled={!operate || busy}
                          value={plan.maxCostUsd}
                          onCommit={(next) => {
                            const { maxCostUsd: _prev, ...rest } = plan;
                            updatePlan(next !== undefined ? { ...rest, maxCostUsd: next } : rest);
                          }}
                        />
                      </Field>
                      <Field label="整图总 Token 上限">
                        <OptionalNumberInput
                          min={1000}
                          max={1000000000}
                          step={10000}
                          placeholder="沿用项目默认"
                          disabled={!operate || busy}
                          value={plan.maxTotalTokens}
                          onCommit={(next) => {
                            const { maxTotalTokens: _prev, ...rest } = plan;
                            updatePlan(
                              next !== undefined ? { ...rest, maxTotalTokens: next } : rest,
                            );
                          }}
                        />
                      </Field>
                    </div>
                    <p className="text-2xs leading-relaxed text-muted-foreground">
                      「整图最大返工轮次」兜底限制打回死循环；「费用/Token 上限」包含全部重试与子
                      Agent 消耗，超限后自动拦截后续调度。
                    </p>
                  </div>
                </details>
              </section>
            )}
            {draft && current ? (
              editing && roles.some((role) => role.id === current.role) ? (
                <GraphTemplateEditor
                  key={current.role}
                  role={
                    projectAgentRole(current.role, p.projectSettings?.agentRoles) ??
                    roles.find((role) => role.id === current.role)!
                  }
                  entry={p.projectSettings}
                  environmentId={p.environmentId}
                  projectId={p.projectId}
                  onClose={() => setEditing(false)}
                  onSaved={(entry) => {
                    setTemplates({ entry, baseline: p.projectSettings });
                    setEditing(false);
                    setError("");
                  }}
                />
              ) : (
                <NodeEditor
                  key={current.id}
                  node={current}
                  title={title(current)}
                  nodes={plan.nodes}
                  nameOf={title}
                  roles={roles}
                  providers={p.providers}
                  now={now}
                  plan={plan}
                  templatesEnabled={p.templatesEnabled}
                  project={templateEntry?.agentRoleInputs}
                  editTemplate={() => setEditing(true)}
                  disabled={!operate || busy}
                  replace={replace}
                />
              )
            ) : !draft && current && attempt ? (
              <RunNode
                key={`${attempt.id}:${attempt.attempt}`}
                {...p}
                record={record}
                node={current}
                attempt={attempt}
                nodeCost={graphCost?.byNode.find((entry) => entry.nodeId === current.id)}
                busy={busy}
                operate={
                  operate &&
                  record.attempts.some((v) => v.id === attempt.id && v.attempt === attempt.attempt)
                }
                write={
                  write &&
                  record.attempts.some((v) => v.id === attempt.id && v.attempt === attempt.attempt)
                }
                send={send}
                applyResult={applyResult}
              />
            ) : (
              <p className="py-6 text-sm text-muted-foreground">
                {draft ? "添加一个 Agent 开始分工。" : "暂无节点详情。"}
              </p>
            )}
          </div>
        </div>
        {error && (
          <p
            role="alert"
            className="mx-4 my-2 shrink-0 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive sm:mx-6"
          >
            {error}
            {p.templatesEnabled && draft && !stale && (
              <span className="ms-2">
                <Button size="xs" variant="outline" onClick={restartReview}>
                  刷新模板与预览
                </Button>
              </span>
            )}
          </p>
        )}
      </div>
      {p.presentation === "dialog" ? (
        <DialogFooter className="shrink-0">{footerContent}</DialogFooter>
      ) : (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-background px-4 py-2.5 sm:px-6">
          {footerContent}
        </div>
      )}
      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogPopup className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>清空任务图草稿</DialogTitle>
            <DialogDescription>
              确定要清空当前任务图草稿吗？这会重置任务目标、项目背景以及所有节点配置
              {record?.phase === "draft" ? "，并删除已保存的草稿记录" : ""}。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setConfirmClearOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void handleConfirmClear()}
            >
              {action === "clear" ? "清空中…" : "确认清空"}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
      <Dialog open={adjustBudgetOpen} onOpenChange={setAdjustBudgetOpen}>
        <DialogPopup className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>调整任务图预算上限</DialogTitle>
            <DialogDescription>
              当前累计消耗：
              {graphCost
                ? `${formatTokens(graphCost.summary.totalTokens)} tok${
                    graphCost.summary.costSource !== "unpriced"
                      ? ` · ${formatUsd(graphCost.summary.estimatedCostUsd)}`
                      : ""
                  }`
                : "暂无统计"}
              。提高上限后将自动恢复因超预算暂停的节点。
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div className="space-y-3">
              <Field label="估算费用上限（USD，留空沿用项目默认）">
                <OptionalNumberInput
                  min={0.01}
                  max={10000}
                  step={0.5}
                  allowDecimal
                  placeholder="沿用项目默认"
                  disabled={busy}
                  value={budgetDraft.maxCostUsd}
                  onCommit={(maxCostUsd) => setBudgetDraft((prev) => ({ ...prev, maxCostUsd }))}
                />
              </Field>
              <Field label="总 Token 上限（留空沿用项目默认）">
                <OptionalNumberInput
                  min={1000}
                  max={1000000000}
                  step={10000}
                  placeholder="沿用项目默认"
                  disabled={busy}
                  value={budgetDraft.maxTotalTokens}
                  onCommit={(maxTotalTokens) =>
                    setBudgetDraft((prev) => ({ ...prev, maxTotalTokens }))
                  }
                />
              </Field>
              {budgetDialogError ? (
                <p role="alert" className="text-xs text-destructive">
                  {budgetDialogError}
                </p>
              ) : null}
            </div>
          </DialogPanel>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setAdjustBudgetOpen(false)}
            >
              取消
            </Button>
            <Button
              type="button"
              disabled={busy || !operate || !record}
              onClick={async () => {
                if (!record) return;
                setAction("update_budget");
                setBudgetDialogError("");
                const res = await change({
                  environmentId: p.environmentId,
                  input: {
                    ...address,
                    revision: record.revision,
                    action: {
                      type: "update_budget",
                      maxCostUsd: budgetDraft.maxCostUsd ?? null,
                      maxTotalTokens: budgetDraft.maxTotalTokens ?? null,
                      resumeBlockedNodes: true,
                    },
                  },
                });
                setAction(null);
                if (res._tag === "Failure") {
                  setBudgetDialogError(String(squashAtomCommandFailure(res)));
                  return;
                }
                setAdjustBudgetOpen(false);
              }}
            >
              {action === "update_budget" ? "保存中…" : "保存并继续执行"}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
      {savePlaybookOpen ? (
        <SavePlaybookDialog
          environmentId={p.environmentId}
          projectId={p.projectId}
          plan={shown}
          onClose={() => setSavePlaybookOpen(false)}
          onSaved={(message) => setSavedHint(message)}
        />
      ) : null}
      {loadPlaybookOpen ? (
        <LoadPlaybookDialog
          environmentId={p.environmentId}
          projectId={p.projectId}
          threadId={p.threadId}
          model={resolveDefaultPlannerModel()}
          mode={plan.mode}
          onClose={() => setLoadPlaybookOpen(false)}
          onLoaded={(loaded) => {
            setDraftState({
              baseRevision: loaded.revision,
              dirty: false,
              plan: loaded.plan,
            });
            setSelected(loaded.plan.nodes[0]?.id ?? "");
            setSavedHint(loaded.phase === "draft" ? "已从模板载入草稿" : "已从模板启动任务图");
            if (loaded.phase !== "draft" && p.presentation === "dialog") {
              p.onOpenThread(loaded.threadId);
            }
          }}
        />
      ) : null}
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-xs font-medium text-muted-foreground">
      <span>{label}</span>
      {children}
    </label>
  );
}

function SelectField(props: React.ComponentProps<"select">) {
  return (
    <span className="relative block w-full min-w-0">
      <select
        {...props}
        className="task-graph-select h-8 w-full min-w-0 cursor-pointer appearance-none truncate rounded-lg border border-border/80 bg-card ps-2.5 pe-7 text-sm font-normal text-foreground shadow-2xs outline-none transition-colors hover:bg-secondary/50 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-55 sm:h-7.5 sm:text-xs"
      />
      <ChevronDownIcon
        className="pointer-events-none absolute inset-e-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </span>
  );
}

function GraphTemplateEditor({
  role,
  entry,
  environmentId,
  projectId,
  onSaved,
  onClose,
}: {
  role: ProjectAgentRole;
  entry: ProjectSettingsOverrides | undefined;
  environmentId: EnvironmentId;
  projectId: GraphAddress["projectId"];
  onSaved: (entry: ProjectSettingsOverrides | undefined) => void;
  onClose: () => void;
}) {
  const update = useAtomCommand(serverEnvironment.updateSettings, { reportFailure: false });
  const writable = useAtomValue(serverEnvironment.updateSettings.permissionAtom(environmentId));
  const [draft, setDraft] = useState({ ...role, prompt: roleTemplateText(role.prompt) });
  const [project, setProject] = useState(entry?.agentRoleInputs ?? {});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (next: ProjectAgentRole, inputs: AgentRoleProjectInputs) => {
    const merged = roleTemplateUpdate(entry, next, inputs);
    const issue =
      roleTemplateIssue(next, inputs, true) ??
      projectRoleTemplatesIssue(merged.agentRoles ?? [], inputs);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    const result = await update({
      environmentId,
      input: { patch: { projectSettingsOverrides: { [projectId]: merged } } },
    });
    setBusy(false);
    if (result._tag === "Failure") setError(String(squashAtomCommandFailure(result)));
    else onSaved(result.value.projectSettingsOverrides[projectId]);
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">编辑项目模板 · {role.label}</h3>
        <Button size="sm" variant="ghost-muted" onClick={onClose}>
          返回节点
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">只影响当前项目后续启动的任务。</p>
      <fieldset disabled={!writable || busy} className="space-y-3">
        <RoleTemplateFields
          role={draft}
          project={project}
          onRole={setDraft}
          onProject={setProject}
        />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void save(draft, project)}>
            保存项目模板
          </Button>
          {projectAgentRole(role.id) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void save(restoreRoleTemplate(role), entry?.agentRoleInputs ?? {})}
            >
              恢复内置模板
            </Button>
          )}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function VerifierEditorFields({
  verifier,
  onChange,
  allowClear = false,
}: {
  verifier: VerifierSpec | undefined;
  onChange: (next: VerifierSpec | undefined) => void;
  allowClear?: boolean;
}) {
  const kind = verifier?.kind ?? "";
  return (
    <div className="space-y-2.5">
      <Field label="检查方式">
        <SelectField
          value={kind}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "") {
              onChange(undefined);
            } else if (value === "command") {
              onChange({ kind: "command", command: "vp test", timeoutSeconds: 120 });
            } else if (value === "json_schema") {
              onChange({
                kind: "json_schema",
                filePath: "output.json",
                requiredFields: [],
              });
            }
          }}
        >
          {allowClear && <option value="">不开启节点内自动检查</option>}
          <option value="command">本地命令检查（测试 / 脚本）</option>
          <option value="json_schema">JSON 文件规则校验（零进程）</option>
        </SelectField>
      </Field>
      {verifier?.kind === "command" && (
        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <Field label="执行命令">
            <Input
              value={verifier.command}
              maxLength={2000}
              placeholder="例如：vp test 或 python3 verify.py review.json"
              onChange={(event) => onChange({ ...verifier, command: event.target.value })}
            />
          </Field>
          <Field label="超时（秒）">
            <Input
              type="number"
              min={5}
              max={600}
              value={verifier.timeoutSeconds ?? 120}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                onChange({
                  ...verifier,
                  timeoutSeconds:
                    Number.isFinite(parsed) && parsed >= 5 ? Math.min(600, parsed) : 120,
                });
              }}
            />
          </Field>
        </div>
      )}
      {verifier?.kind === "json_schema" && (
        <div className="space-y-2.5">
          <Field label="目标 JSON 文件路径（相对工作区）">
            <Input
              value={verifier.filePath}
              maxLength={500}
              placeholder="例如：review.json"
              onChange={(event) => onChange({ ...verifier, filePath: event.target.value })}
            />
          </Field>
          <Field label="必填字段（逗号分隔，支持点路径如 meta.sku）">
            <Input
              value={(verifier.requiredFields ?? []).join(", ")}
              placeholder="例如：sku, revision, claims"
              onChange={(event) => {
                const requiredFields = event.target.value
                  .split(/[,，\n]+/)
                  .map((item) => item.trim())
                  .filter(Boolean);
                onChange({ ...verifier, requiredFields });
              }}
            />
          </Field>
          <label className="flex items-center gap-2 text-xs text-foreground">
            <Checkbox
              checked={verifier.disallowUnknownFields === true}
              onCheckedChange={(checked) =>
                onChange({ ...verifier, disallowUnknownFields: checked === true })
              }
            />
            <span>禁止出现未声明的多余顶层字段</span>
          </label>
        </div>
      )}
    </div>
  );
}

function RevisionPolicyEditor({
  node,
  nodes,
  nameOf,
  replace,
}: {
  node: GraphNode;
  nodes: GraphPlan["nodes"];
  nameOf: (node: GraphNode) => string;
  replace: (node: GraphNode) => void;
}) {
  if (!nodeSupportsRevision(node)) return null;
  const ancestors = graphNodeAncestors(nodes, node.id);
  const ancestorAgents = nodes.filter(
    (candidate) => ancestors.has(candidate.id) && graphNodeKind(candidate) === "agent",
  );
  const currentTarget = node.revision?.targetNodeId ?? "";
  return (
    <section className="space-y-2.5 border-t border-border/75 pt-4">
      <div>
        <h4 className="text-sm font-semibold">不通过时自动打回返工</h4>
        <p className="mt-0.5 text-xs text-muted-foreground">
          当本节点不通过或被驳回时，自动将原因发回上游 Agent 增量修复并重跑链路。
        </p>
      </div>
      {ancestorAgents.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          请先为本节点设置前置 Agent 节点后再配置打回。
        </p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          <Field label="打回目标节点">
            <SelectField
              value={currentTarget}
              onChange={(event) => {
                const targetNodeId = event.target.value;
                if (!targetNodeId) {
                  const { revision: _, ...rest } = node;
                  replace(rest);
                } else {
                  replace({
                    ...node,
                    revision: {
                      targetNodeId,
                      maxRounds: node.revision?.maxRounds ?? 2,
                      workspaceBase: node.revision?.workspaceBase ?? "previous_attempt",
                    },
                  });
                }
              }}
            >
              <option value="">不自动打回</option>
              {ancestorAgents.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {nameOf(candidate)}
                </option>
              ))}
            </SelectField>
          </Field>
          {node.revision && (
            <>
              <Field label="最多打回轮次（1–5）">
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={node.revision.maxRounds}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    replace({
                      ...node,
                      revision: {
                        ...node.revision!,
                        maxRounds: Number.isFinite(parsed) && parsed >= 1 ? Math.min(5, parsed) : 2,
                      },
                    });
                  }}
                />
              </Field>
              <Field label="返工代码起点">
                <SelectField
                  value={node.revision.workspaceBase ?? "previous_attempt"}
                  onChange={(event) =>
                    replace({
                      ...node,
                      revision: {
                        ...node.revision!,
                        workspaceBase:
                          event.target.value === "graph_base" ? "graph_base" : "previous_attempt",
                      },
                    })
                  }
                >
                  <option value="previous_attempt">保留上次代码，增量修复（推荐）</option>
                  <option value="graph_base">从初始基线重新实现</option>
                </SelectField>
              </Field>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function NodeEditor({
  node,
  title,
  nodes,
  nameOf,
  roles,
  providers,
  now,
  plan,
  templatesEnabled,
  project,
  editTemplate,
  disabled,
  replace,
}: {
  node: GraphNode;
  title: string;
  nodes: GraphPlan["nodes"];
  nameOf: (node: GraphNode) => string;
  roles: readonly ProjectAgentRole[];
  providers: readonly ServerProvider[];
  now: number;
  plan: GraphPlan;
  templatesEnabled: boolean;
  project: AgentRoleProjectInputs | undefined;
  editTemplate: () => void;
  disabled: boolean;
  replace: (node: GraphNode) => void;
}) {
  const kind = graphNodeKind(node);
  const role = roles.find((value) => value.id === node.role);
  const fields =
    kind === "agent" && role && templatesEnabled ? roleVariableFields(role, project) : undefined;
  const preview =
    kind === "agent" && role && templatesEnabled
      ? graphRolePreview(plan, node, role, project)
      : undefined;
  const candidates = nodes.filter((value) => value.id !== node.id);
  const dependents = candidates.filter((value) => value.after.includes(node.id));
  const cycleCandidates = graphDependents(nodes, node.id);
  const execution = executionConfig(node, plan, role, providers);
  const executionModelExhausted =
    exhaustedUsageWindow(execution.provider, now, execution.selection.model) !== undefined;
  const roleAllowsModel = (model: GraphPlan["model"]) =>
    !role?.allowedModels || role.allowedModels.some((item) => modelKey(item) === modelKey(model));
  const models = providers.flatMap((provider) =>
    provider.models.map((model) => ({
      selection: { instanceId: provider.instanceId, model: model.slug },
      provider: provider.displayName ?? provider.instanceId,
      unavailable: providerUnavailable(provider),
      exhausted: exhaustedUsageWindow(provider, now, model.slug) !== undefined,
      label: model.name,
    })),
  );
  const explicitModel = node.model ? modelKey(node.model) : "";
  const missingModel =
    explicitModel && !models.some((item) => modelKey(item.selection) === explicitModel);
  const promptHeader = roleTemplateText(role?.prompt ?? "")
    .split("\n")
    .find((line) => line.trim() && !line.includes("{{"));
  const switchNodeKind = (nextKind: GraphNodeKind) => {
    if (nextKind === kind) return;
    if (nextKind === "command_gate") {
      const { approvalPrompt: _ap, approvalChecklist: _ac, autoCapture: _auto, ...rest } = node;
      replace({
        ...rest,
        kind: "command_gate",
        title: node.title.trim() || "命令检查",
        workspace: node.workspace === "integrated" ? "integrated" : "shared",
        verifier: node.verifier ?? { kind: "command", command: "vp test", timeoutSeconds: 120 },
      });
    } else if (nextKind === "approval_gate") {
      const { verifier: _v, verifyMaxRounds: _vm, autoCapture: _auto, ...rest } = node;
      replace({
        ...rest,
        kind: "approval_gate",
        title: node.title.trim() || "人工审批",
        workspace: node.workspace === "integrated" ? "integrated" : "shared",
        approvalPrompt: node.approvalPrompt ?? "请确认前置成果无误后放行。",
      });
    } else {
      const { approvalPrompt: _ap, approvalChecklist: _ac, ...rest } = node;
      replace({ ...rest, kind: "agent" });
    }
  };
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4">
      <legend className="sr-only">{title}的配置</legend>
      <div>
        <p className="text-xs font-medium text-muted-foreground">
          节点配置 /{" "}
          {kind === "command_gate"
            ? "命令检查（零 Token）"
            : kind === "approval_gate"
              ? "人工审批（零 Token）"
              : (role?.label ?? "Agent")}
        </p>
        <h3 className="mt-0.5 min-w-0 text-lg font-semibold wrap-anywhere">{title}</h3>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Field label="节点类型">
          <SelectField
            value={kind}
            onChange={(event) => switchNodeKind(event.target.value as GraphNodeKind)}
          >
            <option value="agent">Agent 节点（调用模型）</option>
            <option value="command_gate">命令检查（零 Token）</option>
            <option value="approval_gate">人工审批（零 Token）</option>
          </SelectField>
        </Field>
        <Field label="节点名称">
          <Input
            value={node.title}
            maxLength={160}
            placeholder={
              kind === "command_gate"
                ? "例如：运行单元测试"
                : kind === "approval_gate"
                  ? "例如：上线前人工拍板"
                  : "例如：实现登录表单"
            }
            onChange={(event) => replace({ ...node, title: event.target.value })}
          />
        </Field>
      </div>
      {kind === "agent" && (
        <>
          <Field label="角色">
            <SelectField
              value={node.role}
              onChange={(event) => {
                const next = roles.find((item) => item.id === event.target.value);
                if (next) replace({ ...node, role: next.id });
              }}
            >
              {!role && <option value={node.role}>角色已移除</option>}
              {roles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </SelectField>
          </Field>
          <Field label="具体任务">
            <Textarea
              value={node.task}
              rows={3}
              maxLength={8000}
              placeholder="这个 Agent 负责什么？"
              onChange={(event) => replace({ ...node, task: event.target.value })}
            />
          </Field>
        </>
      )}
      {kind === "command_gate" && (
        <section className="space-y-3 rounded-lg bg-muted/45 p-3">
          <VerifierEditorFields
            verifier={node.verifier}
            onChange={(verifier) => {
              const { verifier: _prev, ...rest } = node;
              replace(verifier ? { ...rest, verifier } : rest);
            }}
          />
          <Field label="检查工作区">
            <SelectField
              value={node.workspace === "integrated" ? "integrated" : "shared"}
              onChange={(event) =>
                replace({
                  ...node,
                  workspace: event.target.value === "integrated" ? "integrated" : "shared",
                })
              }
            >
              <option value="shared">共享父工作区</option>
              <option value="integrated">集成前置代码（合并上游 Worktree 后检查）</option>
            </SelectField>
          </Field>
          {node.workspace === "shared" &&
            node.after.some((id) => {
              const parent = nodes.find((candidate) => candidate.id === id);
              return parent !== undefined && parent.workspace !== "shared";
            }) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning/35 bg-warning/10 px-2.5 py-2 text-2xs text-warning-foreground">
                <span>
                  上游节点在独立 Worktree 改代码，选「共享父工作区」会检查未修改的旧代码。
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => replace({ ...node, workspace: "integrated" })}
                >
                  改为集成前置代码
                </Button>
              </div>
            )}
        </section>
      )}
      {kind === "approval_gate" && (
        <section className="space-y-3 rounded-lg bg-muted/45 p-3">
          <Field label="审批说明">
            <Textarea
              value={node.approvalPrompt ?? ""}
              rows={2}
              maxLength={8000}
              placeholder="告诉审批人需要核对哪些结论、风险或变更…"
              onChange={(event) => replace({ ...node, approvalPrompt: event.target.value })}
            />
          </Field>
          <Field label="必填确认清单（每行一项，可选）">
            <Textarea
              value={(node.approvalChecklist ?? []).join("\n")}
              rows={2}
              maxLength={2000}
              placeholder={"例如：\n已核对接口兼容性\n已确认测试报告通过"}
              onChange={(event) => {
                const items = event.target.value
                  .split(/\r?\n/)
                  .map((line) => line.trim())
                  .filter(Boolean)
                  .slice(0, 20);
                const { approvalChecklist: _prev, ...rest } = node;
                replace(items.length > 0 ? { ...rest, approvalChecklist: items } : rest);
              }}
            />
          </Field>
          <Field label="审阅工作区">
            <SelectField
              value={node.workspace === "integrated" ? "integrated" : "shared"}
              onChange={(event) =>
                replace({
                  ...node,
                  workspace: event.target.value === "integrated" ? "integrated" : "shared",
                })
              }
            >
              <option value="shared">共享父工作区</option>
              <option value="integrated">集成前置代码（审批前可直接看合并 Diff）</option>
            </SelectField>
          </Field>
          {node.workspace === "shared" &&
            node.after.some((id) => {
              const parent = nodes.find((candidate) => candidate.id === id);
              return parent !== undefined && parent.workspace !== "shared";
            }) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-warning/35 bg-warning/10 px-2.5 py-2 text-2xs text-warning-foreground">
                <span>
                  上游节点在独立 Worktree 改代码，建议切换为「集成前置代码」以便审批时查看完整
                  Diff。
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => replace({ ...node, workspace: "integrated" })}
                >
                  改为集成前置代码
                </Button>
              </div>
            )}
        </section>
      )}
      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-semibold">等待前置节点</legend>
        {candidates.length ? (
          <>
            <p className="text-xs text-muted-foreground">
              {node.after.length
                ? `等选中的 ${node.after.length} 个节点全部完成。`
                : "未设置前置，可以独立开始。"}
            </p>
            <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto p-0.5">
              {candidates.map((candidate) => {
                const checked = node.after.includes(candidate.id);
                const wouldCycle = !checked && cycleCandidates.has(candidate.id);
                return (
                  <label
                    key={candidate.id}
                    className={cn(
                      "inline-flex min-w-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
                      checked ? "border-primary/25 bg-primary/8" : "border-border/70",
                      wouldCycle && "text-muted-foreground",
                    )}
                  >
                    <Checkbox
                      checked={checked}
                      disabled={wouldCycle}
                      onCheckedChange={(value) =>
                        replace(
                          reconcileGateWorkspace(
                            {
                              ...node,
                              after: value
                                ? [...node.after, candidate.id]
                                : node.after.filter((id) => id !== candidate.id),
                            },
                            nodes,
                          ),
                        )
                      }
                    />
                    <span className="truncate">
                      {nameOf(candidate)}
                      {wouldCycle && "（会成环）"}
                    </span>
                  </label>
                );
              })}
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">目前只有这一个节点，可以直接开始。</p>
        )}
      </fieldset>
      {kind === "agent" && (
        <section className="grid min-w-0 gap-3 border-t border-border/75 pt-4">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <Settings2Icon className="size-4 text-muted-foreground" aria-hidden="true" />
            执行设置
          </h4>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Field label="模型">
              <SelectField
                value={explicitModel}
                onChange={(event) => {
                  const next = models.find(
                    (item) => modelKey(item.selection) === event.target.value,
                  );
                  const { model: _, ...rest } = node;
                  replace(next ? { ...rest, model: next.selection } : rest);
                }}
              >
                <option value="">
                  {role?.defaultModel ? "角色默认" : "任务图默认"} ·{" "}
                  {modelName(execution.inheritedModel, providers)}
                </option>
                {missingModel && (
                  <option value={explicitModel} disabled>
                    不可用 · {node.model?.model}
                  </option>
                )}
                {models.map((item) => (
                  <option
                    value={modelKey(item.selection)}
                    key={modelKey(item.selection)}
                    disabled={item.unavailable || !roleAllowsModel(item.selection)}
                  >
                    {item.provider} · {item.label}
                    {item.unavailable
                      ? "（当前项目不可用）"
                      : !roleAllowsModel(item.selection)
                        ? "（角色不允许）"
                        : item.exhausted
                          ? "（额度已用尽）"
                          : ""}
                  </option>
                ))}
              </SelectField>
            </Field>
            <Field label="运行模式">
              <SelectField
                value={node.mode ?? ""}
                onChange={(event) => {
                  const mode = RuntimeMode.literals.find((item) => item === event.target.value);
                  const { mode: _, ...rest } = node;
                  replace(mode ? { ...rest, mode } : rest);
                }}
              >
                <option value="">继承 · {modeLabel(execution.inheritedMode)}</option>
                {RuntimeMode.literals.map((mode) => (
                  <option value={mode} key={mode} disabled={!execution.allowsMode(mode)}>
                    {modeLabel(mode)}
                    {!execution.allowsMode(mode) ? "（不可用）" : ""}
                  </option>
                ))}
              </SelectField>
            </Field>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            预计使用{" "}
            <span className="font-medium text-foreground">
              {modelName(execution.selection, providers)} · {modeLabel(execution.mode)}
            </span>
            {executionModelExhausted && (
              <span className="text-warning-foreground"> · 当前额度已用尽</span>
            )}
            {node.mode && !execution.allowsMode(node.mode) && (
              <span className="text-destructive"> · 请重选运行模式</span>
            )}
          </p>
          <div className="min-w-0 space-y-2.5">
            <Field label="工作区">
              <SelectField
                value={node.workspace}
                onChange={(event) => {
                  const workspace = event.target.value as GraphNode["workspace"];
                  if (workspace === "worktree") {
                    replace({ ...node, workspace, autoCapture: node.autoCapture ?? true });
                  } else {
                    const { autoCapture: _, ...rest } = node;
                    replace({ ...rest, workspace });
                  }
                }}
              >
                {Object.entries(WORKSPACES).map(([id, text]) => (
                  <option value={id} key={id}>
                    {text}
                  </option>
                ))}
              </SelectField>
            </Field>
            {node.workspace === "worktree" && (
              <label className="flex items-start gap-2.5 rounded-lg bg-muted/55 p-2.5 text-xs">
                <Checkbox
                  checked={node.autoCapture === true}
                  onCheckedChange={(checked) => replace({ ...node, autoCapture: checked === true })}
                />
                <span className="grid gap-0.5">
                  <span className="font-medium text-foreground">提交报告后自动固定未提交改动</span>
                  <span className="text-muted-foreground">
                    开启后自动固定工作区文件并放行下游；关闭则交接前暂停让你逐个挑选文件。
                  </span>
                </span>
              </label>
            )}
          </div>
          <details className="group rounded-lg bg-muted/55 p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
              <span>异常重试、超时与备用模型</span>
              <ChevronDownIcon
                className="size-3.5 shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
              <Field label="失败后最多尝试次数（1–5）">
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={node.policy?.maxAttempts ?? 1}
                  onChange={(event) => {
                    const parsed = Number.parseInt(event.target.value, 10);
                    const nextPolicy: GraphNodePolicy = {
                      ...node.policy,
                      maxAttempts: Number.isFinite(parsed) && parsed >= 1 ? Math.min(5, parsed) : 1,
                    };
                    replace({ ...node, policy: nextPolicy });
                  }}
                />
              </Field>
              <Field label="单次运行超时（分钟）">
                <Input
                  type="number"
                  min={1}
                  max={720}
                  placeholder="沿用整图/全局"
                  value={node.policy?.timeoutMinutes ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value.trim();
                    const parsed = raw === "" ? undefined : Number.parseInt(raw, 10);
                    const { timeoutMinutes: _prev, ...restPolicy } = node.policy ?? {};
                    const nextPolicy: GraphNodePolicy =
                      parsed !== undefined && Number.isFinite(parsed) && parsed >= 1
                        ? { ...restPolicy, timeoutMinutes: Math.min(720, parsed) }
                        : restPolicy;
                    replace({ ...node, policy: nextPolicy });
                  }}
                />
              </Field>
              <Field label="全部失败后的处理">
                <SelectField
                  value={node.policy?.onExhausted ?? "fail_graph"}
                  onChange={(event) => {
                    const onExhausted = event.target.value as GraphNodeOnExhausted;
                    replace({ ...node, policy: { ...node.policy, onExhausted } });
                  }}
                >
                  <option value="fail_graph">暂停整图，等待处理</option>
                  <option value="skip_dependents">跳过下游，继续其他分支</option>
                  <option value="continue">继续下游（仅共享工作区）</option>
                </SelectField>
              </Field>
              <Field label="限流/异常时切换模型">
                <SelectField
                  value={node.policy?.fallbackModel ? modelKey(node.policy.fallbackModel) : ""}
                  onChange={(event) => {
                    const next = models.find(
                      (item) => modelKey(item.selection) === event.target.value,
                    );
                    const { fallbackModel: _prev, ...restPolicy } = node.policy ?? {};
                    replace({
                      ...node,
                      policy: next ? { ...restPolicy, fallbackModel: next.selection } : restPolicy,
                    });
                  }}
                >
                  <option value="">不切换模型</option>
                  {models.map((item) => (
                    <option
                      value={modelKey(item.selection)}
                      key={modelKey(item.selection)}
                      disabled={item.unavailable || !roleAllowsModel(item.selection)}
                    >
                      {item.provider} · {item.label}
                      {item.exhausted ? "（额度已用尽）" : ""}
                    </option>
                  ))}
                </SelectField>
              </Field>
            </div>
          </details>
          <details className="group rounded-lg bg-muted/55 p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
              <span>节点内自动验收与回炉（提交前自检）</span>
              <ChevronDownIcon
                className="size-3.5 shrink-0 transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="mt-3 space-y-2.5">
              <VerifierEditorFields
                allowClear
                verifier={node.verifier}
                onChange={(verifier) => {
                  const { verifier: _v, verifyMaxRounds: _m, ...rest } = node;
                  replace(
                    verifier
                      ? { ...rest, verifier, verifyMaxRounds: node.verifyMaxRounds ?? 2 }
                      : rest,
                  );
                }}
              />
              {node.verifier && (
                <Field label="未通过时最多自动修复轮次（1–5）">
                  <Input
                    type="number"
                    min={1}
                    max={5}
                    value={node.verifyMaxRounds ?? 2}
                    onChange={(event) => {
                      const parsed = Number.parseInt(event.target.value, 10);
                      replace({
                        ...node,
                        verifyMaxRounds:
                          Number.isFinite(parsed) && parsed >= 1 ? Math.min(5, parsed) : 2,
                      });
                    }}
                  />
                </Field>
              )}
            </div>
          </details>
        </section>
      )}
      <RevisionPolicyEditor node={node} nodes={nodes} nameOf={nameOf} replace={replace} />
      {kind === "agent" && role && (
        <section className="grid gap-3 border-t border-border/75 pt-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">角色提示词</h4>
            {fields && (
              <Button size="xs" variant="ghost-muted" onClick={editTemplate}>
                编辑项目模板
              </Button>
            )}
          </div>
          {fields?.project.map((variable) => (
            <p key={variable.name} className="text-xs text-muted-foreground">
              项目变量「{variable.label}」
              {variable.value.trim()
                ? "已填写"
                : variable.required
                  ? "待填写，请在项目模板中补充"
                  : "未填写"}
            </p>
          ))}
          {fields?.node.map((variable) => (
            <Field
              key={variable.name}
              label={`${variable.label}${variable.required ? "（必填）" : ""}`}
            >
              <Textarea
                rows={2}
                maxLength={8000}
                value={node.roleValues?.[variable.name] ?? ""}
                onChange={(event) =>
                  replace({
                    ...node,
                    roleValues: { ...node.roleValues, [variable.name]: event.target.value },
                  })
                }
              />
            </Field>
          ))}
          {preview?.issue && <p className="text-xs text-muted-foreground">{preview.issue}</p>}
          <details className="group min-w-0 rounded-lg bg-muted/55">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="text-sm font-medium">
                  {preview ? "预览发送内容" : "查看角色指令"}
                </span>
                {promptHeader && (
                  <span className="truncate text-xs text-muted-foreground">{promptHeader}</span>
                )}
              </span>
              <ChevronDownIcon
                className="size-4 shrink-0 text-muted-foreground group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <pre
              role="region"
              aria-label="发送正文"
              tabIndex={0}
              className="mx-3 mb-3 max-h-56 overflow-auto whitespace-pre-wrap wrap-anywhere rounded-md bg-background p-3 font-sans text-xs leading-relaxed"
            >
              {preview?.text ?? role.prompt}
            </pre>
            <p className="px-3 pb-3 text-xs text-muted-foreground">{graphReportInstructions}</p>
            {node.after.length > 0 && (
              <p className="px-3 pb-3 text-xs text-muted-foreground">
                前置节点完成后会追加结果及来源。
              </p>
            )}
          </details>
        </section>
      )}
      {dependents.length > 0 && (
        <p className="text-xs text-muted-foreground">
          解除 {dependents.map(nameOf).join("、")} 对此节点的依赖后可删除。
        </p>
      )}
    </fieldset>
  );
}

type RunInspectorTab = "overview" | "activity" | "diff" | "report";

function RunNode(
  p: Props & {
    record: GraphRecord;
    node: GraphNode;
    attempt: GraphRecord["attempts"][number];
    nodeCost?: GraphNodeCostSummary | undefined;
    busy: boolean;
    operate: boolean;
    write: boolean;
    send: (operation: GraphChange["action"]) => Promise<void>;
    applyResult: (node: string, sha: string) => Promise<void>;
  },
) {
  const { record, node, attempt } = p;
  // Store excluded paths so all pending files start checked by default, avoiding accidental empty captures.
  const [excluded, setExcluded] = useState<readonly string[]>([]);
  const [confirmDropAll, setConfirmDropAll] = useState(false);
  const [tab, setTab] = useState<RunInspectorTab>("overview");
  const taskText = node.task.trim();
  const isLongTask = taskText.length > 160 || taskText.includes("\n");
  const [taskExpanded, setTaskExpanded] = useState(!isLongTask);
  const [handoffExpanded, setHandoffExpanded] = useState(false);
  const [resultExpanded, setResultExpanded] = useState(false);
  const taskBodyId = useId();
  const handoffBodyId = useId();
  const resultBodyId = useId();
  const hasDiffTarget = Boolean(
    attempt.sha || (node.workspace === "integrated" && attempt.inputSha),
  );
  const diff = useEnvironmentQuery(
    tab === "diff" && hasDiffTarget
      ? graphs.diff({
          environmentId: p.environmentId,
          input: { threadId: p.threadId, projectId: p.projectId, node: node.id },
        })
      : null,
  );
  const actions = graphNodeActions(attempt);
  const waits = graphDependencies(record, node);
  const files = attempt.files ?? [];
  const included = files.filter((file) => !excluded.includes(file));
  const allSelected = files.length > 0 && included.length === files.length;
  const child = attempt.dispatched && attempt.child;
  const sha = attempt.state === "completed" && node.workspace === "integrated" && attempt.sha;
  const tone = graphStateTone(attempt.state);
  const StatusIcon = tone.icon;

  const durationMs = graphAttemptDurationMs(attempt);
  const kind = graphNodeKind(node);

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold",
              tone.surface,
              tone.color,
            )}
          >
            <StatusIcon className="size-3" aria-hidden="true" />
            {graphAttemptLabel(attempt)}
          </span>
          <span className="font-mono text-2xs tabular-nums text-muted-foreground">
            #{attempt.attempt}
            {durationMs !== null ? ` · ${formatDurationCompact(durationMs)}` : ""}
          </span>
        </div>
        <h3 className="min-w-0 text-base font-semibold tracking-tight wrap-anywhere text-foreground">
          {node.title}
        </h3>
        <p className="text-xs text-muted-foreground">角色：{attempt.roleLabel}</p>
        <div className="mt-3 flex items-center gap-0.5 rounded-lg bg-secondary p-0.5 text-xs">
          {(
            [
              ["overview", "概览与操作", true],
              ["activity", "执行详情", Boolean(p.renderChild && child)],
              ["diff", "版本差异", hasDiffTarget],
              ["report", "交接成果", Boolean(attempt.handoff)],
            ] as const
          )
            .filter(([, , visible]) => visible)
            .map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "flex-1 cursor-pointer rounded-md px-2 py-1 transition-colors",
                  tab === id
                    ? "bg-card font-semibold text-foreground shadow-2xs"
                    : "font-medium text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
        </div>
      </div>

      {tab === "activity" && p.renderChild && child ? (
        <div className="space-y-2">{p.renderChild(child)}</div>
      ) : tab === "diff" && hasDiffTarget ? (
        <div className="space-y-3">
          {sha && (
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={!p.write || p.busy || record.applied === sha}
                onClick={() => void p.applyResult(node.id, sha)}
              >
                {record.applied === sha ? "已应用" : "批准并应用"} · {sha.slice(0, 9)}
              </Button>
            </div>
          )}
          {diff.error ? (
            <p role="alert" className="text-xs text-destructive">
              {diff.error}
            </p>
          ) : diff.data ? (
            <TaskGraphDiffView {...diff.data} />
          ) : (
            <p role="status" className="text-xs text-muted-foreground">
              正在读取差异…
            </p>
          )}
        </div>
      ) : tab === "report" && attempt.handoff ? (
        <PublishedGraphResult address={record} n={attempt} environmentId={p.environmentId} />
      ) : (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-2 text-xs">
            {(kind === "agent"
              ? [
                  [
                    "模型",
                    `${modelName(attempt.model, p.providers)}${attempt.fallbackUsed ? "（备用）" : ""}`,
                  ],
                  ...(attempt.routingDecision
                    ? [
                        [
                          "路由策略",
                          `${routingStrategyLabel[attempt.routingDecision.strategy]} · ${attempt.routingDecision.reason}`,
                        ],
                      ]
                    : []),
                  ...(p.nodeCost && p.nodeCost.summary.runCount > 0
                    ? [
                        [
                          "累计消耗",
                          `${formatTokens(p.nodeCost.summary.totalTokens)} tok${
                            p.nodeCost.summary.costSource !== "unpriced"
                              ? ` · ${p.nodeCost.summary.costSource === "modelPriced" ? "估算 " : ""}${formatUsd(p.nodeCost.summary.estimatedCostUsd)}`
                              : ""
                          }${p.nodeCost.summary.coverage === "partial" ? "（部分统计）" : ""}`,
                        ],
                      ]
                    : []),
                  ["工作区", WORKSPACES[node.workspace]],
                  ["运行模式", modeLabel(attempt.mode)],
                  ...(attempt.verifyRound ? [["节点内返工", `第 ${attempt.verifyRound} 轮`]] : []),
                  ...(attempt.failureKind
                    ? [["失败分类", graphFailureKindLabel[attempt.failureKind]]]
                    : []),
                  ...(attempt.nextRetryAt
                    ? [["下次重试", new Date(attempt.nextRetryAt).toLocaleTimeString()]]
                    : []),
                ]
              : [
                  [
                    "门禁类型",
                    kind === "command_gate" ? "命令检查（零 Token）" : "人工审批（零 Token）",
                  ],
                  ["工作区", WORKSPACES[node.workspace]],
                  ...(attempt.failureKind
                    ? [["状态说明", graphFailureKindLabel[attempt.failureKind]]]
                    : []),
                ]
            ).map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg bg-muted/65 px-3 py-2.5">
                <dt className="text-2xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 font-semibold wrap-anywhere text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          {attempt.revisionFeedback && (
            <div className="space-y-1 rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface p-3 text-xs">
              <p className="font-semibold text-warning-foreground">
                返工轮次 #{attempt.revisionFeedback.round} · 来自「
                {attempt.revisionFeedback.fromNodeTitle}」
              </p>
              <p className="whitespace-pre-wrap wrap-anywhere leading-relaxed text-foreground/85">
                {attempt.revisionFeedback.reason}
              </p>
            </div>
          )}
          <GraphApprovalPanel
            g={record}
            node={node}
            n={attempt}
            operate={p.operate}
            busy={p.busy}
            send={p.send}
            hasDiffTarget={hasDiffTarget}
            onOpenDiff={() => setTab("diff")}
          />
          {attempt.verification && <VerificationReportCard report={attempt.verification} />}
          {taskText ? (
            <div className="rounded-lg bg-muted/65 p-1">
              <CollapsibleSectionHeader
                expanded={taskExpanded}
                aria-controls={taskBodyId}
                aria-label={taskExpanded ? "收起任务指令" : "展开任务指令"}
                accessory={
                  <span className="shrink-0 text-2xs">{taskExpanded ? "收起" : "展开"}</span>
                }
                onClick={() => setTaskExpanded((open) => !open)}
              >
                任务指令
              </CollapsibleSectionHeader>
              <div id={taskBodyId} className="px-2 pb-2">
                {taskExpanded ? (
                  <>
                    <div className="text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere text-foreground/85">
                      {taskText}
                    </div>
                    {isLongTask ? (
                      <div className="mt-2 flex justify-end">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost-muted"
                          onClick={() => setTaskExpanded(false)}
                        >
                          收起
                        </Button>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {taskText}
                  </p>
                )}
              </div>
            </div>
          ) : null}
          {attempt.state === "pending" && waits.length > 0 && (
            <div className="rounded-lg bg-muted/65 px-3 py-2.5 text-xs text-muted-foreground wrap-anywhere">
              等待 {waits.join("、")} 完成
            </div>
          )}
          {attempt.state === "waiting" && child && !attempt.question && (
            <div className="rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface p-3.5 text-xs text-warning-foreground">
              打开节点线程，查看需要回答或批准的请求。
            </div>
          )}
          {attempt.stage && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">当前产出</p>
              <p
                role="status"
                className="rounded-lg bg-muted/65 p-3 text-xs leading-relaxed text-foreground/85"
              >
                {attempt.stage}
              </p>
            </div>
          )}
          {actions.capture && !files.length && (
            <p role="status" className="text-xs">
              尚未取得文件清单。请先恢复或检查原节点工作区，再重新检查；本次报告已收件，下游尚未放行。
            </p>
          )}
          {record.viewedAttempt?.child !== attempt.child ||
          record.attempts.some((v) => v.child === attempt.child) ? (
            <GraphAnswer g={record} n={attempt} environmentId={p.environmentId} />
          ) : null}
          {attempt.state === "awaiting_artifact" && files.length > 0 && (
            <fieldset className="min-w-0 space-y-2 rounded-lg border-0 border-l-2 border-l-warning bg-warning-surface p-3.5">
              <div className="flex items-center justify-between gap-2">
                <legend className="text-sm font-medium">
                  纳入成果的文件（已选 {included.length}/{files.length}）
                </legend>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost-muted"
                  onClick={() => {
                    setConfirmDropAll(false);
                    setExcluded(allSelected ? [...files] : []);
                  }}
                >
                  {allSelected ? "取消全选" : "全选"}
                </Button>
              </div>
              <div className="grid max-h-44 gap-1.5 overflow-y-auto">
                {files.map((file) => {
                  const checked = !excluded.includes(file);
                  return (
                    <label
                      key={file}
                      className="flex min-w-0 items-center gap-2 rounded-md bg-background/85 px-2.5 py-1.5 text-xs"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(next) => {
                          setConfirmDropAll(false);
                          setExcluded((old) =>
                            next
                              ? old.filter((value) => value !== file)
                              : old.includes(file)
                                ? old
                                : [...old, file],
                          );
                        }}
                      />
                      <span className="font-mono wrap-anywhere">{file}</span>
                    </label>
                  );
                })}
              </div>
              {included.length === 0 && (
                <label className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/8 px-2.5 py-2 text-xs text-destructive">
                  <Checkbox
                    checked={confirmDropAll}
                    onCheckedChange={(next) => setConfirmDropAll(next === true)}
                  />
                  <span>确认不纳入任何未提交文件（固定原始 HEAD，未提交改动将不会传给下游）</span>
                </label>
              )}
            </fieldset>
          )}
          {attempt.handoff && (
            <div className="rounded-lg border border-border/75 bg-muted/20 p-1 text-sm">
              <CollapsibleSectionHeader
                expanded={handoffExpanded}
                aria-controls={handoffBodyId}
                aria-label={handoffExpanded ? "收起交接成果摘要" : "展开交接成果摘要"}
                tone="emphasized"
                accessory={
                  <span className="inline-flex shrink-0 items-center gap-1.5">
                    {attempt.submission?.verdict === "approved" && (
                      <Badge size="sm" variant="success">
                        审查通过
                      </Badge>
                    )}
                    {attempt.submission?.verdict === "changes_requested" && (
                      <Badge size="sm" variant="warning">
                        需修改
                      </Badge>
                    )}
                    {attempt.submission?.verdict === "blocked" && (
                      <Badge size="sm" variant="error">
                        审查受阻
                      </Badge>
                    )}
                    <span className="text-2xs text-muted-foreground">
                      {handoffExpanded ? "收起" : "展开"}
                    </span>
                  </span>
                }
                onClick={() => setHandoffExpanded((open) => !open)}
              >
                交接成果摘要
              </CollapsibleSectionHeader>
              <div id={handoffBodyId} className="px-2 pb-2">
                {handoffExpanded ? (
                  <>
                    <div className="mt-1">
                      <PublishedGraphResult
                        address={record}
                        n={attempt}
                        environmentId={p.environmentId}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-end gap-1.5 border-t border-border/50 pt-2">
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost-muted"
                        onClick={() => setTab("report")}
                      >
                        在「交接成果」页签查看
                      </Button>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost-muted"
                        onClick={() => setHandoffExpanded(false)}
                      >
                        收起
                      </Button>
                    </div>
                  </>
                ) : attempt.submission?.summary ? (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {attempt.submission.summary}
                  </p>
                ) : null}
              </div>
            </div>
          )}
          {attempt.result && !attempt.handoff && (
            <div className="rounded-lg bg-muted/50 p-1 text-sm">
              <CollapsibleSectionHeader
                expanded={resultExpanded}
                aria-controls={resultBodyId}
                aria-label={resultExpanded ? "收起结果与说明" : "展开结果与说明"}
                tone="emphasized"
                accessory={
                  <span className="shrink-0 text-2xs">{resultExpanded ? "收起" : "展开"}</span>
                }
                onClick={() => setResultExpanded((open) => !open)}
              >
                结果与说明
              </CollapsibleSectionHeader>
              <div id={resultBodyId} className="px-2 pb-2">
                {resultExpanded ? (
                  <>
                    <p className="max-h-48 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere">
                      {attempt.result}
                    </p>
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost-muted"
                        onClick={() => setResultExpanded(false)}
                      >
                        收起
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {attempt.result}
                  </p>
                )}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {child && (
              <Button
                size="sm"
                variant={attempt.state === "waiting" ? "default" : "outline"}
                onClick={() => p.onOpenThread(child)}
              >
                打开节点线程
              </Button>
            )}
            {hasDiffTarget && (
              <Button size="sm" variant="outline" onClick={() => setTab("diff")}>
                查看版本差异
              </Button>
            )}
            {actions.cancel && (
              <Button
                variant="outline"
                size="sm"
                disabled={!p.operate || p.busy}
                onClick={() => void p.send({ type: "cancel", node: node.id })}
              >
                {attempt.state === "cancelling" ? "再次请求停止" : "取消节点"}
              </Button>
            )}
            {actions.resume && (
              <Button
                size="sm"
                disabled={!p.operate || p.busy}
                onClick={() => void p.send({ type: "resume", node: node.id })}
              >
                从断点继续
              </Button>
            )}
            {actions.retry && (
              <Button
                variant="outline"
                size="sm"
                disabled={!p.operate || p.busy}
                onClick={() => void p.send({ type: "retry", node: node.id })}
              >
                {actions.resume ? "重新开始" : "重试"}
              </Button>
            )}
            {actions.capture && (
              <Button
                size="sm"
                disabled={
                  !p.operate ||
                  p.busy ||
                  (files.length > 0 && included.length === 0 && !confirmDropAll)
                }
                onClick={() =>
                  void p.send({
                    type: "capture",
                    node: node.id,
                    ...(files.length ? { include: included } : {}),
                  })
                }
              >
                {files.length ? "确认取舍并固定版本" : "重新检查工作区"}
              </Button>
            )}
            {sha && (
              <Button
                size="sm"
                disabled={!p.write || p.busy || record.applied === sha}
                onClick={() => void p.applyResult(node.id, sha)}
              >
                {record.applied === sha ? "已应用" : "批准并应用"} · {sha.slice(0, 9)}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
