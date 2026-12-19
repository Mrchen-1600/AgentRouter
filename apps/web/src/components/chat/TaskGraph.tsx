import { useId, useRef, useState, type ReactNode } from "react";
import { useAtomValue } from "@effect/atom-react";
import {
  graphDependencies,
  graphFinalResults,
  graphLaunchIssue,
  graphNodeActions,
  graphPromptReview,
  graphRolePreview,
  graphRoleOptions,
  graphAttemptLabel,
  newGraphNode,
  roleTemplateUpdate,
  roleTemplateConfigChanged,
} from "@agentrouter/client-runtime/state/task-graphs";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import {
  CommandId,
  graphReportInstructions,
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
  type GraphPlan,
  type GraphRecord,
  type ProjectAgentRole,
  type ServerProvider,
} from "@agentrouter/contracts";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  GitForkIcon,
  PlusIcon,
  Settings2Icon,
  WorkflowIcon,
} from "lucide-react";
import { graphs } from "../../state/taskGraph";
import { serverEnvironment } from "../../state/server";
import { PublishedGraphResult } from "../knowledge/PublishedGraphResult";
import { useAtomCommand } from "../../state/use-atom-command";
import { useEnvironmentQuery } from "../../state/query";
import { cn, randomUUID } from "../../lib/utils";
import { Button } from "../ui/button";
import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { RoleTemplateFields } from "../settings/RoleTemplateFields";
import { Checkbox } from "../ui/checkbox";
import { TaskGraphCanvas, graphStateTone } from "./TaskGraphCanvas";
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

const WORKSPACES = {
  shared: "共享父工作区",
  worktree: "独立 Git 工作区",
  integrated: "集成前置代码",
} satisfies Record<GraphNode["workspace"], string>;
const PHASES = { draft: "草稿", active: "运行中", blocked: "待处理", completed: "已完成" } as const;

const modeLabel = (mode: RuntimeMode) => getRuntimeModeConfig(mode, "zh-CN").label;
const modelKey = (model: GraphPlan["model"]) => JSON.stringify([model.instanceId, model.model]);
const providerUnavailable = (provider: ServerProvider) =>
  !provider.enabled ||
  !provider.installed ||
  !isProviderAvailable(provider) ||
  provider.status === "error" ||
  provider.status === "disabled" ||
  provider.auth.status === "unauthenticated";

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
}
type TemplateProps = {
  templatesEnabled: boolean;
  projectSettings?: ProjectSettingsOverrides | undefined;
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
      className="space-y-2"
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
      <Textarea
        aria-label="回复此节点"
        placeholder="补充给这个节点…"
        value={text}
        maxLength={8000}
        onChange={(e) => setText(e.target.value)}
      />
      <Button type="submit" size="sm" disabled={!text.trim() || busy || !can}>
        回复此节点
      </Button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function TaskGraphProgress({
  record: g,
  environmentId,
  renderChild,
  defaultExpanded = true,
}: {
  record: GraphRecord;
  environmentId: EnvironmentId;
  renderChild: (id: ThreadId) => ReactNode;
  defaultExpanded?: boolean;
}) {
  const [selected, setSelected] = useState("");
  const [expandedOverride, setExpandedOverride] = useState<boolean | null>(null);
  const bodyId = useId();
  const attempts = g.viewedAttempt ? [g.viewedAttempt] : g.attempts;
  const results = graphFinalResults(g);
  const hasResults = results.length > 0;
  const expanded = !hasResults || (expandedOverride ?? defaultExpanded);
  return (
    <section
      aria-label="任务图进度"
      data-task-graph-results={hasResults && expanded ? "" : undefined}
      className={cn(
        "mx-auto flex min-h-0 max-h-[48vh] w-full max-w-4xl shrink-0 flex-col gap-2 px-4 py-3 text-sm",
        "data-task-graph-results:has-[~[data-timeline-empty]]:max-h-none data-task-graph-results:has-[~[data-timeline-empty]]:flex-1",
      )}
    >
      {hasResults && (
        <div className="shrink-0 rounded-md border border-border bg-background">
          <CollapsibleSectionHeader
            expanded={expanded}
            aria-controls={bodyId}
            aria-label={expanded ? "收起任务图成果" : "展开任务图成果"}
            tone="emphasized"
            accessory={<span className="shrink-0">{expanded ? "收起" : "展开"}</span>}
            onClick={() => setExpandedOverride(!expanded)}
          >
            任务图成果 · 已完成
          </CollapsibleSectionHeader>
        </div>
      )}
      <div id={bodyId} hidden={!expanded} className="min-h-0 space-y-2 overflow-y-auto">
        {expanded && (
          <>
            <p role="status" className="font-medium">
              {g.plan.goal} · {PHASES[g.phase]}
            </p>
            {!g.completionRule && <p>历史运行，未记录显式成果。需要重新执行时请复制为新草稿。</p>}
            {results.length > 0 && (
              <section
                aria-label="任务图成果"
                className="space-y-3 rounded-lg border border-border p-3"
              >
                <h2 className="font-semibold">任务图成果</h2>
                {results.map(({ node, attempt }) => (
                  <div key={node.id} className="space-y-1">
                    <h3 className="text-muted-foreground">{node.title}</h3>
                    <PublishedGraphResult address={g} n={attempt} environmentId={environmentId} />
                  </div>
                ))}
              </section>
            )}
            {attempts.map((n) => {
              const open = selected === n.id;
              const node = g.plan.nodes.find((v) => v.id === n.id)!;
              return (
                <div key={n.id} className="rounded-lg border border-border p-2">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setSelected(open ? "" : n.id)}
                    className="flex w-full items-center justify-between gap-2 text-start"
                  >
                    <strong>{node.title}</strong>
                    <span>{graphAttemptLabel(n)}</span>
                  </button>
                  <p className="text-xs text-muted-foreground">
                    {n.state === "pending"
                      ? `等待 ${graphDependencies(g, node).join("、")}`
                      : n.stage}
                  </p>
                  {(n.question?.text ||
                    (["needs_report", "handoff_failed", "failed", "interrupted"].includes(
                      n.state,
                    ) &&
                      n.result) ||
                    n.submission?.summary) && (
                    <p className="whitespace-pre-wrap">
                      {n.question?.text ?? n.result ?? n.submission?.summary}
                    </p>
                  )}
                  {!g.viewedAttempt && (
                    <GraphAnswer
                      key={`${n.attempt}:${n.runId}`}
                      g={g}
                      n={n}
                      environmentId={environmentId}
                    />
                  )}
                  {open && (
                    <>
                      {!results.some(({ attempt }) => attempt === n) && (
                        <PublishedGraphResult address={g} n={n} environmentId={environmentId} />
                      )}
                      {!g.viewedAttempt && n.child && renderChild(n.child)}
                    </>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </section>
  );
}

export function TaskGraphButton(p: Props) {
  const [open, setOpen] = useState(false);
  const config = useAtomValue(serverEnvironment.configValueAtom(p.environmentId));
  if (!config?.environment.capabilities.taskGraphs) return null;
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
    return (
      <DialogPanel>
        <p role={watch.error ? "alert" : "status"} className="text-sm text-muted-foreground">
          {watch.error ?? "正在读取任务图…"}
        </p>
      </DialogPanel>
    );
  }
  return <GraphForm {...p} threadId={watch.data?.threadId ?? p.threadId} record={watch.data} />;
}

function GraphForm(p: Props & TemplateProps & { record: GraphRecord | null }) {
  const { record } = p;
  const [plan, setPlan] = useState<GraphPlan>(
    () =>
      record?.plan ?? {
        goal: "",
        model: p.model,
        mode: p.mode,
        nodes: [newGraphNode(randomUUID())],
      },
  );
  const [selected, setSelected] = useState(record?.viewedAttempt?.id ?? "");
  const canvasSection = useRef<HTMLElement>(null);
  const inspector = useRef<HTMLDivElement>(null);
  const [editRevision, setEditRevision] = useState(record?.revision ?? 0);
  const [action, setAction] = useState<GraphChange["action"]["type"] | "copy" | "apply" | null>(
    null,
  );
  const [error, setError] = useState("");
  const [templates, setTemplates] = useState({
    entry: p.projectSettings,
    baseline: p.projectSettings,
  });
  const templateEntry = templates.entry;
  const [editing, setEditing] = useState(false);
  const change = useAtomCommand(graphs.change, { reportFailure: false });
  const apply = useAtomCommand(graphs.apply, { reportFailure: false });
  const operate = useAtomValue(graphs.change.permissionAtom(p.environmentId));
  const write = useAtomValue(graphs.apply.permissionAtom(p.environmentId));
  const roles = graphRoleOptions(p.templatesEnabled ? (templateEntry?.agentRoles ?? []) : p.roles);
  const address = { threadId: p.threadId, projectId: p.projectId };
  const draft = !record || record.phase === "draft";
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
    ? plan.nodes.flatMap((node) => {
        const target = executionConfig(node, plan, roleById.get(node.role), p.providers);
        if (
          (target.provider && providerUnavailable(target.provider)) ||
          (node.model &&
            p.providers.length &&
            !target.provider?.models.some((model) => model.slug === node.model?.model))
        )
          return [`${node.title}：所选模型在当前项目中不可用。`];
        return node.mode && !target.allowsMode(node.mode)
          ? [`${node.title}：所选模型的 Provider 不支持该运行模式。`]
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
  const completed = !draft
    ? record.attempts.filter((node) => node.state === "completed").length
    : 0;
  const ready = shown.nodes.filter((node) => node.after.length === 0).length;
  const links = shown.nodes.reduce((sum, node) => sum + node.after.length, 0);
  const title = (node: GraphNode) => node.title.trim() || `Agent ${shown.nodes.indexOf(node) + 1}`;
  const replace = (node: GraphNode) =>
    setPlan((old) => ({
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
        revision: copy ? 0 : "plan" in operation ? editRevision : (record?.revision ?? 0),
      },
    });
    setAction(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    setEditRevision(res.value.revision);
    if ("plan" in operation) p.onOpenThread(threadId);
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
        {draft ? (
          <div
            className={cn(
              "grid shrink-0 gap-3 border-b border-border/70 px-4 py-3 sm:px-6",
              p.templatesEnabled && "sm:grid-cols-2 sm:gap-4",
            )}
          >
            <Field label="任务目标">
              <Textarea
                value={plan.goal}
                maxLength={8000}
                rows={2}
                placeholder="例如：上线登录功能，并审查前后端改动"
                disabled={!operate || busy}
                onChange={(event) => setPlan({ ...plan, goal: event.target.value })}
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
                  onChange={(event) => setPlan({ ...plan, projectContext: event.target.value })}
                />
              </Field>
            )}
          </div>
        ) : (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <span className="text-xs text-muted-foreground">任务目标</span>
              <p className="max-h-24 overflow-y-auto text-sm font-medium whitespace-pre-wrap wrap-anywhere">
                {shown.goal}
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
              {PHASES[record.phase]}
            </span>
          </div>
        )}
        <div className="grid min-w-0 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(23rem,38%)]">
          <section
            ref={canvasSection}
            tabIndex={-1}
            aria-label="执行关系"
            className="flex min-h-0 min-w-0 flex-col border-b border-border/70 lg:border-e lg:border-b-0"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">执行关系</h3>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {shown.nodes.length} 个 Agent ·{" "}
                  {draft ? `${ready} 个可先启动` : `${completed} 个已完成`} · {links} 条依赖
                </p>
              </div>
              {draft && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!operate || busy || editing || plan.nodes.length >= 32}
                  onClick={() => {
                    const node = newGraphNode(randomUUID());
                    setPlan((old) => ({ ...old, nodes: [...old.nodes, node] }));
                    selectNode(node.id);
                  }}
                >
                  <PlusIcon />
                  添加 Agent
                </Button>
              )}
            </div>
            <TaskGraphCanvas
              nodes={shown.nodes}
              attempts={record?.attempts ?? []}
              selected={current?.id}
              title={title}
              caption={(node, run) => {
                const role = roleById.get(node.role);
                const target = run ?? executionConfig(node, shown, role, p.providers);
                const model = "selection" in target ? target.selection : target.model;
                return {
                  role: run?.roleLabel ?? role?.label ?? "角色已移除",
                  execution: `${modelName(model, p.providers)} · ${modeLabel(target.mode)}`,
                };
              }}
              onSelect={selectNode}
              disabled={editing}
              onDelete={
                draft && operate && !busy
                  ? (id) => {
                      const index = shown.nodes.findIndex((node) => node.id === id);
                      setPlan((old) => ({
                        ...old,
                        nodes: old.nodes.filter((item) => item.id !== id),
                      }));
                      if (current?.id === id)
                        setSelected(shown.nodes[index + 1]?.id ?? shown.nodes[index - 1]?.id ?? "");
                    }
                  : undefined
              }
            />
            <p className="flex shrink-0 items-center gap-2 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
              <GitForkIcon className="size-3.5 shrink-0" aria-hidden="true" />
              有箭头连接时，下游等待前置完成。
            </p>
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
      <DialogFooter className="shrink-0">
        <div
          aria-live="polite"
          className="min-w-0 self-center text-xs text-muted-foreground sm:me-auto"
        >
          {draft
            ? (issue ?? "保存草稿不会启动 Agent。")
            : `${completed} / ${shown.nodes.length} 个节点已完成`}
        </div>
        {draft ? (
          <div className="flex flex-wrap justify-end gap-2 max-sm:[&>button]:flex-1">
            <Button
              variant="outline"
              disabled={!operate || busy || editing}
              onClick={() => void send({ type: "save", plan })}
            >
              {action === "save" ? "保存中…" : "保存草稿"}
            </Button>
            <Button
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
          <Button
            variant="outline"
            disabled={!operate || busy}
            onClick={() => void send({ type: "save", plan: shown }, true)}
          >
            复制为新草稿
          </Button>
        )}
      </DialogFooter>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function SelectField(props: React.ComponentProps<"select">) {
  return (
    <span className="relative min-w-0">
      <select
        {...props}
        className="h-9 w-full min-w-0 appearance-none truncate rounded-lg border border-input bg-background ps-2.5 pe-8 text-base font-normal outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60 sm:text-sm"
      />
      <ChevronDownIcon
        className="pointer-events-none absolute inset-e-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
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

function NodeEditor({
  node,
  title,
  nodes,
  nameOf,
  roles,
  providers,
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
  plan: GraphPlan;
  templatesEnabled: boolean;
  project: AgentRoleProjectInputs | undefined;
  editTemplate: () => void;
  disabled: boolean;
  replace: (node: GraphNode) => void;
}) {
  const role = roles.find((value) => value.id === node.role);
  const fields = role && templatesEnabled ? roleVariableFields(role, project) : undefined;
  const preview =
    role && templatesEnabled ? graphRolePreview(plan, node, role, project) : undefined;
  const candidates = nodes.filter((value) => value.id !== node.id);
  const dependents = candidates.filter((value) => value.after.includes(node.id));
  const cycleCandidates = graphDependents(nodes, node.id);
  const execution = executionConfig(node, plan, role, providers);
  const roleAllowsModel = (model: GraphPlan["model"]) =>
    !role?.allowedModels || role.allowedModels.some((item) => modelKey(item) === modelKey(model));
  const models = providers.flatMap((provider) =>
    provider.models.map((model) => ({
      selection: { instanceId: provider.instanceId, model: model.slug },
      provider: provider.displayName ?? provider.instanceId,
      unavailable: providerUnavailable(provider),
      label: model.name,
    })),
  );
  const explicitModel = node.model ? modelKey(node.model) : "";
  const missingModel =
    explicitModel && !models.some((item) => modelKey(item.selection) === explicitModel);
  const promptHeader = roleTemplateText(role?.prompt ?? "")
    .split("\n")
    .find((line) => line.trim() && !line.includes("{{"));
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-4">
      <legend className="sr-only">{title}的配置</legend>
      <div>
        <p className="text-xs font-medium text-muted-foreground">
          节点配置{role ? ` / ${role.label}` : ""}
        </p>
        <h3 className="mt-0.5 min-w-0 text-lg font-semibold wrap-anywhere">{title}</h3>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <Field label="节点名称">
          <Input
            value={node.title}
            maxLength={160}
            placeholder="例如：实现登录表单"
            onChange={(event) => replace({ ...node, title: event.target.value })}
          />
        </Field>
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
      </div>
      <Field label="具体任务">
        <Textarea
          value={node.task}
          rows={2}
          maxLength={8000}
          placeholder="这个 Agent 负责什么？"
          onChange={(event) => replace({ ...node, task: event.target.value })}
        />
      </Field>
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
                        replace({
                          ...node,
                          after: value
                            ? [...node.after, candidate.id]
                            : node.after.filter((id) => id !== candidate.id),
                        })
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
                const next = models.find((item) => modelKey(item.selection) === event.target.value);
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
          {node.mode && !execution.allowsMode(node.mode) && (
            <span className="text-destructive"> · 请重选运行模式</span>
          )}
        </p>
        <div className="min-w-0">
          <Field label="工作区">
            <SelectField
              value={node.workspace}
              onChange={(event) =>
                replace({ ...node, workspace: event.target.value as GraphNode["workspace"] })
              }
            >
              {Object.entries(WORKSPACES).map(([id, text]) => (
                <option value={id} key={id}>
                  {text}
                </option>
              ))}
            </SelectField>
          </Field>
        </div>
      </section>
      {role && (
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
          <details className="group min-w-0 rounded-lg border border-border/70 bg-muted/25">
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

function RunNode(
  p: Props & {
    record: GraphRecord;
    node: GraphNode;
    attempt: GraphRecord["attempts"][number];
    busy: boolean;
    operate: boolean;
    write: boolean;
    send: (operation: GraphChange["action"]) => Promise<void>;
    applyResult: (node: string, sha: string) => Promise<void>;
  },
) {
  const { record, node, attempt } = p;
  const [included, setIncluded] = useState<readonly string[]>([]);
  const [showDiff, setShowDiff] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const diff = useEnvironmentQuery(
    showDiff
      ? graphs.diff({
          environmentId: p.environmentId,
          input: { threadId: p.threadId, projectId: p.projectId, node: node.id },
        })
      : null,
  );
  const actions = graphNodeActions(attempt);
  const waits = graphDependencies(record, node);
  const files = attempt.files ?? [];
  const child = attempt.dispatched && attempt.child;
  const sha = attempt.state === "completed" && node.workspace === "integrated" && attempt.sha;
  const tone = graphStateTone(attempt.state);
  const StatusIcon = tone.icon;
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-1 text-xs font-medium text-muted-foreground">
          运行详情 / 第 {attempt.attempt} 次
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="min-w-0 text-lg font-semibold wrap-anywhere">{node.title}</h3>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
              tone.surface,
              tone.color,
            )}
          >
            <StatusIcon className="size-3" aria-hidden="true" />
            {graphAttemptLabel(attempt)}
          </span>
        </div>
        <dl className="mt-4 grid gap-x-4 gap-y-3 rounded-lg border border-border/75 bg-muted/25 p-3 text-xs sm:grid-cols-2">
          {[
            ["角色", attempt.roleLabel],
            ["实际模型", modelName(attempt.model, p.providers)],
            ["运行模式", modeLabel(attempt.mode)],
            ["工作区", WORKSPACES[node.workspace]],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-0.5 font-medium wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {attempt.state === "pending" && waits.length > 0 && (
        <p className="rounded-lg border border-border/75 px-3 py-2 text-sm wrap-anywhere">
          等待 {waits.join("、")} 完成
        </p>
      )}
      {attempt.state === "waiting" && child && (
        <p className={cn("rounded-lg px-3 py-2 text-xs", tone.surface, tone.color)}>
          {attempt.question?.text ?? "打开节点线程，查看需要回答或批准的请求。"}
        </p>
      )}
      {attempt.stage && <p role="status">{attempt.stage}</p>}
      {actions.capture && !files.length && (
        <p role="status">
          尚未取得文件清单。请先恢复或检查原节点工作区，再重新检查；本次报告已收件，下游尚未放行。
        </p>
      )}
      {record.viewedAttempt?.child !== attempt.child ||
      record.attempts.some((v) => v.child === attempt.child) ? (
        <GraphAnswer g={record} n={attempt} environmentId={p.environmentId} />
      ) : null}
      {attempt.handoff && (
        <PublishedGraphResult address={record} n={attempt} environmentId={p.environmentId} />
      )}
      {p.renderChild && child && (
        <>
          <Button size="sm" variant="outline" onClick={() => setShowActivity(!showActivity)}>
            {showActivity ? "收起执行详情" : "展开执行详情"}
          </Button>
          {showActivity && p.renderChild(child)}
        </>
      )}
      {attempt.result && (
        <details className="rounded-lg bg-muted/50 p-3 text-sm">
          <summary className="cursor-pointer font-medium">结果与说明</summary>
          <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap wrap-anywhere">
            {attempt.result}
          </p>
        </details>
      )}
      {attempt.state === "awaiting_artifact" && files.length > 0 && (
        <fieldset className="min-w-0">
          <legend className="text-sm font-medium">纳入成果的文件</legend>
          <div className="mt-2 grid max-h-40 gap-1.5 overflow-y-auto">
            {files.map((file) => (
              <label
                key={file}
                className="flex min-w-0 items-center gap-2 rounded-md bg-muted/40 px-2.5 py-1.5 text-xs"
              >
                <Checkbox
                  checked={included.includes(file)}
                  onCheckedChange={(checked) =>
                    setIncluded((old) =>
                      checked ? [...old, file] : old.filter((value) => value !== file),
                    )
                  }
                />
                <span className="wrap-anywhere">{file}</span>
              </label>
            ))}
          </div>
        </fieldset>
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
        {(attempt.sha || (node.workspace === "integrated" && attempt.inputSha)) && (
          <Button
            size="sm"
            variant="outline"
            aria-expanded={showDiff}
            onClick={() => setShowDiff(!showDiff)}
          >
            {showDiff ? "收起版本差异" : "查看版本差异"}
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
        {actions.retry && (
          <Button
            variant="outline"
            size="sm"
            disabled={!p.operate || p.busy}
            onClick={() => void p.send({ type: "retry", node: node.id })}
          >
            继续或重试
          </Button>
        )}
        {actions.capture && (
          <Button
            size="sm"
            disabled={!p.operate || p.busy}
            onClick={() =>
              void p.send({
                type: "capture",
                node: node.id,
                ...(files.length
                  ? { include: included.filter((file) => files.includes(file)) }
                  : {}),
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
      {showDiff && (
        <div className="min-w-0 rounded-lg bg-muted/60 p-3 text-xs">
          {diff.error ||
            (diff.data ? (
              <>
                <span className="text-muted-foreground">
                  {diff.data.base.slice(0, 9)} → {diff.data.sha.slice(0, 9)}
                  {diff.data.truncated ? " · 预览已截断" : ""}
                </span>
                <pre className="mt-2 max-h-72 overflow-auto">{diff.data.text || "无文件差异"}</pre>
              </>
            ) : (
              "正在读取差异…"
            ))}
        </div>
      )}
    </div>
  );
}
