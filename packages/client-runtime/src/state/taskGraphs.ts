import {
  WS_METHODS,
  agentRoleTemplates,
  graphNodeKind,
  type EnvironmentId,
  type GraphNode,
  type GraphNodeKind,
  type GraphRecord,
  type GraphAttempt,
  type GraphPlan,
  type ProjectId,
  type ThreadId,
  graphPlanIssue,
  renderAgentRole,
  roleTemplateText,
  isRuntimeModeAbove,
  type AgentRoleProjectInputs,
  type ProjectAgentRole,
  type ProjectSettingsOverrides,
  type RoutingStrategy,
} from "@agentrouter/contracts";
import { rolePromptDigest } from "@agentrouter/shared/rolePromptDigest";
import { Atom } from "effect/reactivity";
import type { EnvironmentRegistry } from "../connection/registry.ts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcSubscriptionAtomFamily,
  createEnvironmentRpcQueryAtomFamily,
} from "./runtime.ts";

export function createTaskGraphAtoms<R, E>(runtime: Atom.AtomRuntime<R | EnvironmentRegistry, E>) {
  const watch = createEnvironmentRpcSubscriptionAtomFamily(runtime, {
    label: "task-graph:watch",
    tag: WS_METHODS.taskGraphWatch,
  });
  const costRefreshTrigger = Atom.family((key: string) => {
    const [environmentId, projectId, threadId] = JSON.parse(key) as readonly [
      EnvironmentId,
      ProjectId,
      ThreadId,
    ];
    return Atom.make((get) => {
      const result = get(watch({ environmentId, input: { projectId, threadId } }));
      if (result._tag !== "Success" || result.value === null) return "";
      const record = result.value;
      const attemptSignature = record.attempts
        .map(
          (attempt) => `${attempt.id}:${attempt.attempt}:${attempt.state}:${attempt.runId ?? ""}`,
        )
        .join(",");
      return `${record.phase}|${record.plan.maxCostUsd ?? ""}|${record.plan.maxTotalTokens ?? ""}|${record.plan.budgetSoftAlertPercent ?? ""}|${attemptSignature}`;
    }).pipe(Atom.withLabel(`task-graph:cost-refresh-trigger:${key}`));
  });
  return {
    watch,
    diff: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "task-graph:diff",
      tag: WS_METHODS.taskGraphDiff,
      staleTimeMs: 0,
      idleTtlMs: 1000,
    }),
    readResultFile: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "task-graph:read-result-file",
      tag: WS_METHODS.taskGraphReadResultFile,
      staleTimeMs: 30_000,
      idleTtlMs: 30_000,
    }),
    change: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:change",
      tag: WS_METHODS.taskGraphChange,
    }),
    apply: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:apply",
      tag: WS_METHODS.taskGraphApply,
    }),
    generateDraft: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:generate-draft",
      tag: WS_METHODS.taskGraphGenerateDraft,
    }),
    clearDraft: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:clear-draft",
      tag: WS_METHODS.taskGraphClearDraft,
    }),
    costSummary: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "task-graph:cost-summary",
      tag: WS_METHODS.costLedgerGetGraphSummary,
      staleTimeMs: 0,
      idleTtlMs: 30_000,
      refreshTrigger: ({ environmentId, input }) =>
        costRefreshTrigger(JSON.stringify([environmentId, input.projectId, input.threadId])),
    }),
    playbooksList: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "task-graph:playbooks:list",
      tag: WS_METHODS.playbooksList,
      staleTimeMs: 10_000,
      idleTtlMs: 30_000,
    }),
    playbooksUpsert: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:playbooks:upsert",
      tag: WS_METHODS.playbooksUpsert,
    }),
    playbooksDelete: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:playbooks:delete",
      tag: WS_METHODS.playbooksDelete,
    }),
    playbooksExportRepo: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:playbooks:export-repo",
      tag: WS_METHODS.playbooksExportRepo,
    }),
    playbooksLaunch: createEnvironmentRpcCommand(runtime, {
      label: "task-graph:playbooks:launch",
      tag: WS_METHODS.playbooksLaunch,
    }),
  };
}

export function graphRoleOptions(roles: readonly ProjectAgentRole[]) {
  const merged = new Map<string, ProjectAgentRole>();
  for (const id of Object.keys(agentRoleTemplates) as (keyof typeof agentRoleTemplates)[])
    merged.set(id, { id, ...agentRoleTemplates[id] });
  for (const role of roles) merged.set(role.id, role);
  return [...merged.values()];
}
export const newGraphNode = (id: string, kind: GraphNodeKind = "agent"): GraphNode => {
  if (kind === "command_gate") {
    return {
      id,
      kind: "command_gate",
      title: "命令检查",
      task: "",
      role: "test",
      after: [],
      workspace: "shared",
      verifier: { kind: "command", command: "vp test", timeoutSeconds: 120 },
    };
  }
  if (kind === "approval_gate") {
    return {
      id,
      kind: "approval_gate",
      title: "人工审批",
      task: "",
      role: "review",
      after: [],
      workspace: "shared",
      approvalPrompt: "请确认前置成果与代码改动无误后放行。",
    };
  }
  return {
    id,
    kind: "agent",
    title: "",
    task: "",
    role: "implementation",
    after: [],
    workspace: "worktree",
    autoCapture: true,
  };
};
export function graphLaunchIssue(plan: GraphPlan, roles: readonly ProjectAgentRole[]) {
  const topology = graphPlanIssue(plan);
  if (topology) return topology;
  for (const node of plan.nodes) {
    if (graphNodeKind(node) !== "agent") continue;
    const role = roles.find((r) => r.id === node.role);
    if (!role) return `${node.title}：项目角色已被移除，请重新选择。`;
    if (role.readOnly) return `${node.title}：当前环境无法保证角色所需的强制只读。`;
    const model = node.model ?? role.defaultModel ?? plan.model;
    if (
      role.allowedModels &&
      !role.allowedModels.some((m) => m.instanceId === model.instanceId && m.model === model.model)
    )
      return `${node.title}：角色不允许使用 ${model.model}。`;
    if (
      node.mode &&
      (isRuntimeModeAbove(node.mode, plan.mode) ||
        isRuntimeModeAbove(node.mode, role.maxRuntimeMode))
    )
      return `${node.title}：运行模式超出授权范围。`;
  }
}
function renderGraphRole(
  plan: GraphPlan,
  node: GraphNode,
  role: ProjectAgentRole,
  project?: AgentRoleProjectInputs,
  preview = false,
) {
  return renderAgentRole(role, {
    project,
    projectContext: plan.projectContext,
    graphGoal: plan.goal,
    task: node.task,
    values: node.roleValues,
    preview,
  });
}

export function graphRolePreview(
  plan: GraphPlan,
  node: GraphNode,
  role: ProjectAgentRole,
  project?: AgentRoleProjectInputs,
) {
  const rendered = renderGraphRole(plan, node, role, project);
  if (rendered.issue === undefined) return rendered;
  return {
    issue: rendered.issue,
    text: renderGraphRole(plan, node, role, project, true).text ?? roleTemplateText(role.prompt),
  };
}

export function graphPromptReview(
  plan: GraphPlan,
  roles: readonly ProjectAgentRole[],
  project?: AgentRoleProjectInputs,
): { issue?: never; digest: string } | { issue: string; digest?: never } {
  const prompts: [string, string][] = [];
  for (const [index, node] of plan.nodes.entries()) {
    if (graphNodeKind(node) !== "agent") continue;
    const label = node.title.trim() || `Agent ${index + 1}`;
    const role = roles.find((item) => item.id === node.role);
    if (!role) return { issue: `${label}：项目角色已被移除。` };
    const rendered = renderGraphRole(plan, node, role, project);
    if (rendered.issue !== undefined) return { issue: `${label}：${rendered.issue}` };
    prompts.push([node.id, rendered.text]);
  }
  return { digest: rolePromptDigest(prompts) };
}

export function roleTemplateUpdate(
  entry: ProjectSettingsOverrides | undefined,
  role: ProjectAgentRole,
  project: AgentRoleProjectInputs,
): ProjectSettingsOverrides {
  return {
    ...entry,
    agentRoleInputs: project,
    agentRoles: [...(entry?.agentRoles ?? []).filter((item) => item.id !== role.id), role],
  };
}

export function roleTemplateConfigChanged(
  reviewed: ProjectSettingsOverrides | undefined,
  latest: ProjectSettingsOverrides | undefined,
) {
  if (reviewed === latest) return false;
  return (
    JSON.stringify([reviewed?.agentRoles, reviewed?.agentRoleInputs]) !==
    JSON.stringify([latest?.agentRoles, latest?.agentRoleInputs])
  );
}
export const graphStateLabel = {
  pending: "等待前置",
  starting: "启动中",
  running: "执行中",
  waiting: "等待输入或审批",
  waiting_approval: "等待人工审批",
  needs_report: "待处理：未提交成果",
  handoff_failed: "成果未交接",
  cancelling: "取消中",
  cancelled: "已取消",
  completed: "已完成",
  failed: "失败",
  interrupted: "已中断",
  awaiting_artifact: "待核对工作区",
  conflict: "待解决冲突",
  skipped: "已跳过",
} as const;
export const graphFailureKindLabel = {
  provider_error: "Provider 异常",
  usage_limit: "触发配额/限流",
  timeout: "运行超时",
  needs_report: "未调用收件工具",
  workspace_conflict: "工作区冲突",
  handoff_failed: "知识库交接失败",
  guardrail: "触发运行上限",
  budget_exceeded: "超出预算上限",
  agent_failed: "Agent 执行失败",
  verification_failed: "验收检查未通过",
  approval_rejected: "人工审批已驳回",
} as const;

export const routingStrategyLabel: Readonly<Record<RoutingStrategy, string>> = {
  explicit: "手动指定",
  role_default: "角色默认",
  tier_policy: "档位策略",
  cross_family_review: "跨家族审查",
  healthy_pool: "健康池择优",
  fallback: "回退路由",
};
export function graphAttemptDurationMs(
  attempt: Pick<GraphAttempt, "startedAt" | "completedAt">,
  nowMs?: number,
): number | null {
  if (!attempt.startedAt) return null;
  const start = Date.parse(attempt.startedAt);
  if (!Number.isFinite(start)) return null;
  const end = attempt.completedAt ? Date.parse(attempt.completedAt) : nowMs;
  if (end === undefined || !Number.isFinite(end) || end < start) return null;
  return end - start;
}
export const graphAttemptLabel = (n: GraphAttempt) =>
  n.state === "awaiting_artifact" && n.files?.length ? "待选择文件" : graphStateLabel[n.state];
export const graphNodeActions = (node: GraphAttempt) => ({
  cancel: [
    "pending",
    "starting",
    "running",
    "waiting",
    "waiting_approval",
    "needs_report",
    "handoff_failed",
    "cancelling",
    "conflict",
    "awaiting_artifact",
  ].includes(node.state),
  resume: Boolean(node.child) && ["failed", "interrupted", "cancelled"].includes(node.state),
  retry: ["failed", "interrupted", "cancelled", "conflict", "handoff_failed"].includes(node.state),
  capture: node.state === "awaiting_artifact",
  approve: node.state === "waiting_approval",
  reject: node.state === "waiting_approval",
});
export function graphDependencies(graph: GraphRecord, node: GraphNode) {
  return node.after
    .filter((id) => graph.attempts.find((a) => a.id === id)?.state !== "completed")
    .map((id) => graph.plan.nodes.find((n) => n.id === id)?.title ?? id);
}

export function graphFinalResults(graph: GraphRecord) {
  if (graph.phase !== "completed" || graph.viewedAttempt) return [];
  const prerequisites = new Set(graph.plan.nodes.flatMap((node) => node.after));
  return graph.plan.nodes.flatMap((node) => {
    if (prerequisites.has(node.id)) return [];
    const attempt = graph.attempts.find((a) => a.id === node.id && a.handoff);
    return attempt ? [{ node, attempt }] : [];
  });
}

const HUMAN_ATTENTION_STATES: ReadonlySet<GraphAttempt["state"]> = new Set([
  "waiting",
  "waiting_approval",
  "needs_report",
  "awaiting_artifact",
  "conflict",
  "failed",
  "handoff_failed",
  "interrupted",
]);

export function graphAttemptNeedsHuman(attempt: Pick<GraphAttempt, "state">): boolean {
  return HUMAN_ATTENTION_STATES.has(attempt.state);
}

export function graphNodeSummaryText(attempt: GraphAttempt): string {
  if (attempt.question?.text.trim()) return attempt.question.text;
  if (
    ["needs_report", "handoff_failed", "failed", "interrupted", "conflict"].includes(
      attempt.state,
    ) &&
    attempt.result?.trim()
  )
    return attempt.result;
  return (
    attempt.submission?.summary?.trim() ||
    attempt.verification?.summary?.trim() ||
    attempt.approval?.note?.trim() ||
    attempt.result?.trim() ||
    ""
  );
}

interface GraphAttentionSummary {
  readonly tone: "idle" | "running" | "waiting" | "issue" | "done";
  readonly label: string;
  readonly doneCount: number;
  readonly runningCount: number;
  readonly needsHumanCount: number;
  readonly totalCount: number;
  readonly attentionNodes: readonly GraphAttempt[];
  readonly pendingApplyNode: { readonly id: string; readonly sha: string } | null;
}

export function graphAttentionSummary(graph: GraphRecord): GraphAttentionSummary {
  const totalCount = graph.plan.nodes.length;
  if (graph.phase === "draft") {
    return {
      tone: "idle",
      label: "草稿 · 未启动",
      doneCount: 0,
      runningCount: 0,
      needsHumanCount: 0,
      totalCount,
      attentionNodes: [],
      pendingApplyNode: null,
    };
  }
  const doneCount = graph.attempts.filter((a) => a.state === "completed").length;
  const runningCount = graph.attempts.filter((a) =>
    ["starting", "running", "cancelling"].includes(a.state),
  ).length;
  const attentionNodes = graph.attempts.filter(graphAttemptNeedsHuman);
  const issueCount = attentionNodes.filter((a) =>
    ["failed", "interrupted", "conflict"].includes(a.state),
  ).length;
  const pendingApply =
    graph.phase === "completed"
      ? (graph.plan.nodes
          .map((node) => {
            if (node.workspace !== "integrated") return null;
            const attempt = graph.attempts.find((a) => a.id === node.id);
            if (attempt?.state !== "completed" || !attempt.sha || graph.applied === attempt.sha)
              return null;
            return { id: node.id, sha: attempt.sha };
          })
          .find((entry) => entry !== null) ?? null)
      : null;

  if (graph.phase === "completed") {
    return {
      tone: "done",
      label: pendingApply ? "已完成 · 待批准应用" : graph.applied ? "已完成 · 已应用" : "已完成",
      doneCount,
      runningCount: 0,
      needsHumanCount: pendingApply ? 1 : 0,
      totalCount,
      attentionNodes: [],
      pendingApplyNode: pendingApply,
    };
  }
  if (attentionNodes.length > 0 && runningCount === 0) {
    return {
      tone: issueCount > 0 ? "issue" : "waiting",
      label: `需你处理 (${attentionNodes.length})`,
      doneCount,
      runningCount: 0,
      needsHumanCount: attentionNodes.length,
      totalCount,
      attentionNodes,
      pendingApplyNode: null,
    };
  }
  if (attentionNodes.length > 0) {
    return {
      tone: "waiting",
      label: `运行中 · ${attentionNodes.length} 项待处理`,
      doneCount,
      runningCount,
      needsHumanCount: attentionNodes.length,
      totalCount,
      attentionNodes,
      pendingApplyNode: null,
    };
  }
  return {
    tone: runningCount > 0 ? "running" : "idle",
    label: runningCount > 0 ? `运行中 (${doneCount}/${totalCount})` : "待处理",
    doneCount,
    runningCount,
    needsHumanCount: 0,
    totalCount,
    attentionNodes: [],
    pendingApplyNode: null,
  };
}
