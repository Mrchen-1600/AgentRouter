import {
  WS_METHODS,
  agentRoleTemplates,
  type GraphNode,
  type GraphRecord,
  type GraphAttempt,
  type GraphPlan,
  graphPlanIssue,
  renderAgentRole,
  roleTemplateText,
  isRuntimeModeAbove,
  type AgentRoleProjectInputs,
  type ProjectAgentRole,
  type ProjectSettingsOverrides,
} from "@agentrouter/contracts";
import { rolePromptDigest } from "@agentrouter/shared/rolePromptDigest";
import type { Atom } from "effect/reactivity";
import type { EnvironmentRegistry } from "../connection/registry.ts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcSubscriptionAtomFamily,
  createEnvironmentRpcQueryAtomFamily,
} from "./runtime.ts";

export function createTaskGraphAtoms<R, E>(runtime: Atom.AtomRuntime<R | EnvironmentRegistry, E>) {
  return {
    watch: createEnvironmentRpcSubscriptionAtomFamily(runtime, {
      label: "task-graph:watch",
      tag: WS_METHODS.taskGraphWatch,
    }),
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
  };
}

export function graphRoleOptions(roles: readonly ProjectAgentRole[]) {
  const merged = new Map<string, ProjectAgentRole>();
  for (const id of Object.keys(agentRoleTemplates) as (keyof typeof agentRoleTemplates)[])
    merged.set(id, { id, ...agentRoleTemplates[id] });
  for (const role of roles) merged.set(role.id, role);
  return [...merged.values()];
}
export const newGraphNode = (id: string): GraphNode => ({
  id,
  title: "",
  task: "",
  role: "implementation",
  after: [],
  workspace: "worktree",
});
export function graphLaunchIssue(plan: GraphPlan, roles: readonly ProjectAgentRole[]) {
  const topology = graphPlanIssue(plan);
  if (topology) return topology;
  for (const node of plan.nodes) {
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
  for (const node of plan.nodes) {
    const role = roles.find((item) => item.id === node.role);
    if (!role) return { issue: `${node.title || node.id}：项目角色已被移除。` };
    const rendered = renderGraphRole(plan, node, role, project);
    if (rendered.issue !== undefined)
      return { issue: `${node.title || node.id}：${rendered.issue}` };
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
  needs_report: "待处理：未提交成果",
  handoff_failed: "成果未交接",
  cancelling: "取消中",
  cancelled: "已取消",
  completed: "已完成",
  failed: "失败",
  interrupted: "已中断",
  awaiting_artifact: "待核对工作区",
  conflict: "待解决冲突",
} as const;
export const graphAttemptLabel = (n: GraphAttempt) =>
  n.state === "awaiting_artifact" && n.files?.length ? "待选择文件" : graphStateLabel[n.state];
export const graphNodeActions = (node: GraphAttempt) => ({
  cancel: [
    "pending",
    "starting",
    "running",
    "waiting",
    "needs_report",
    "handoff_failed",
    "cancelling",
    "conflict",
    "awaiting_artifact",
  ].includes(node.state),
  retry: ["failed", "interrupted", "cancelled", "conflict", "handoff_failed"].includes(node.state),
  capture: node.state === "awaiting_artifact",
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
