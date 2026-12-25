import * as Schema from "effect/Schema";
import { TrimmedNonEmptyString } from "./baseSchemas.ts";
import { ModelSelection } from "./modelSelection.ts";
import { RuntimeMode } from "./providerPolicy.ts";

const sections =
  "项目背景：\n{{project_context}}\n\n整图目标：\n{{graph_goal}}\n\n本次任务：\n{{task}}";
const template = (identity: string, guidance: string) =>
  `${identity}\n\n${sections}\n\n${guidance}`;
const codeRefRule = "引用代码位置时优先使用仓库相对路径加行号（如 path/to/file.ts:42）。";
const developer = `实现节点指定的行为。先检查相关调用方和现有测试，只修改分配的范围。${codeRefRule}交付改动位置、实际验证结果和未解决的问题。`;
export const agentRoleTemplates = {
  implementation: { label: "开发", prompt: template("你是一名资深软件开发工程师。", developer) },
  frontend: {
    label: "前端开发",
    prompt: template(
      "你是一名资深前端开发工程师。",
      `${developer}\n依据约定的接口实现页面与交互，检查加载、成功、失败状态和键盘操作。交付可复测的操作路径，有接口缺口时给出具体字段和场景。`,
    ),
  },
  backend: {
    label: "后端开发",
    prompt: template(
      "你是一名资深后端开发工程师。",
      `${developer}\n依据约定的接口实现服务端行为，检查输入校验、授权和数据读写。验证正常请求与关键失败路径，交付联调所需的请求、响应和错误示例。`,
    ),
  },
  debugger: {
    label: "问题排查与修复",
    prompt: template(
      "你是一名资深问题排查与修复工程师。",
      `先复现现象并追踪根因，区分根因与表象。优先补充能复现问题的失败测试，再做最小必要修复并运行相关回归验证。${codeRefRule}交付根因、修复位置、验证结果与残留风险。`,
    ),
  },
  review: {
    label: "代码审查",
    prompt: template(
      "你是一名独立代码审查工程师。",
      `独立检查指定版本及其调用方，不代为修复。只报告有证据且必须修复的问题，给出位置、触发条件、影响和证据。${codeRefRule}没有阻塞问题返回 NO_ISSUES；读不到指定版本返回 REVIEW_BLOCKED 并说明原因。`,
    ),
  },
  test: {
    label: "测试验证",
    prompt: template(
      "你是一名测试验证工程师。",
      `从验收条件推导主要路径和可能失败的边界。运行相关检查，只在任务要求时补测试。${codeRefRule}交付实际结果、失败复现条件和未验证项。`,
    ),
  },
  design: {
    label: "方案设计",
    prompt: template(
      "你是一名软件方案设计工程师。",
      "阅读约束与调用方，给出推荐方案、取舍和可验证的验收条件。涉及多端或并行开发时，明确接口路径、请求与响应字段及类型、错误码和各模块改动边界，确保下游可直接落地。除非明确要求，不实施；单列需要操作人决策的问题。",
    ),
  },
  research: {
    label: "代码调研",
    prompt: template(
      "你负责代码调研和证据核实。",
      `沿问题追到源码、测试或文档。区分事实、推断和未知项，${codeRefRule}只调查，不修改被调查项目。`,
    ),
  },
  general: {
    label: "通用",
    prompt: template(
      "你是负责本次任务的通用 Agent。",
      "按节点目标和验收条件完成任务，使用提供的上游结果。区分已做、未做与阻塞项，交付可供后继使用的结论或成果位置。",
    ),
  },
} as const;

const Builtin = Schema.Literals([
  "implementation",
  "frontend",
  "backend",
  "debugger",
  "review",
  "test",
  "design",
  "research",
  "general",
]);
export const AgentRoleId = Schema.Union([
  Builtin,
  Schema.TemplateLiteral(["project:", Schema.String]).check(
    Schema.isPattern(/^project:[a-z][a-z0-9_-]{0,47}$/),
  ),
]);
export type AgentRoleId = typeof AgentRoleId.Type;
const isBuiltIn = Schema.is(Builtin);
export const ROLE_PROMPT_GRAPH_MAX = 32_000;
const roleVariableName = /^[a-z][a-z0-9_]{0,47}$/;
const VariableName = Schema.String.check(Schema.isPattern(roleVariableName));
const VariableValue = Schema.String.check(Schema.isMaxLength(8000));
export const AgentRoleVariable = Schema.Struct({
  name: VariableName,
  label: TrimmedNonEmptyString.check(Schema.isMaxLength(80)),
  required: Schema.Boolean,
});
export type AgentRoleVariable = typeof AgentRoleVariable.Type;
const ProjectVariable = Schema.Struct({ ...AgentRoleVariable.fields, value: VariableValue });
export const AgentRoleProjectInputs = Schema.Struct({
  context: Schema.optionalKey(VariableValue),
  variables: Schema.optionalKey(Schema.Array(ProjectVariable).check(Schema.isMaxLength(32))),
});
export type AgentRoleProjectInputs = typeof AgentRoleProjectInputs.Type;
export const AgentRoleValues = Schema.Record(VariableName, VariableValue).check(
  Schema.makeFilter((values) => Object.keys(values).length <= 16 || "Too many role inputs"),
);
export const rolePresetVariables = {
  project_context: "项目背景",
  graph_goal: "任务目标",
  task: "具体任务",
} as const;

export const ProjectAgentRole = Schema.Struct({
  id: AgentRoleId,
  label: TrimmedNonEmptyString.check(Schema.isMaxLength(80)),
  prompt: TrimmedNonEmptyString.check(Schema.isMaxLength(8000)),
  nodeVariables: Schema.optionalKey(Schema.Array(AgentRoleVariable).check(Schema.isMaxLength(16))),
  defaultModel: Schema.optionalKey(ModelSelection),
  allowedModels: Schema.optionalKey(Schema.Array(ModelSelection).check(Schema.isMaxLength(64))),
  maxRuntimeMode: Schema.optionalKey(RuntimeMode),
  readOnly: Schema.optionalKey(Schema.Boolean),
});
export type ProjectAgentRole = typeof ProjectAgentRole.Type;

export function projectAgentRole(
  id: AgentRoleId,
  roles: readonly ProjectAgentRole[] = [],
): ProjectAgentRole | undefined {
  const configured = roles.find((role) => role.id === id);
  if (configured) return configured;
  if (!isBuiltIn(id)) return undefined;
  return { id, ...agentRoleTemplates[id] };
}

export function roleTemplateText(prompt: string): string {
  return prompt.includes("{{") || prompt.includes("}}")
    ? prompt
    : `${prompt}\n\n本次任务：\n{{task}}`;
}

export function roleTemplateIssue(
  role: ProjectAgentRole,
  project?: AgentRoleProjectInputs,
  requireTaskToken = false,
) {
  if (!role.prompt.trim() || role.prompt.length > 8000)
    return "角色模板不能为空，且不得超过 8000 字符。";
  const definitions = [...(project?.variables ?? []), ...(role.nodeVariables ?? [])];
  const names = new Set<string>(Object.keys(rolePresetVariables));
  for (const { name, label } of definitions) {
    if (!roleVariableName.test(name) || !label.trim()) return `变量名或标签无效：${name}。`;
    if (names.has(name)) return `变量名重复或与预置变量冲突：${name}。`;
    names.add(name);
  }
  const source = requireTaskToken ? role.prompt : roleTemplateText(role.prompt);
  const tokens = [...source.matchAll(/\{\{\s*([a-z][a-z0-9_]{0,47})\s*\}\}/g)];
  if (/\{\{|\}\}/.test(source.replaceAll(/\{\{\s*[a-z][a-z0-9_]{0,47}\s*\}\}/g, ""))) {
    return "占位符格式无效，请使用 {{variable_name}}。";
  }
  if (tokens.filter((match) => match[1] === "task").length !== 1) {
    return "模板需要且只能包含一个 {{task}}。";
  }
  for (const match of tokens) if (!names.has(match[1]!)) return `未定义变量 {{${match[1]}}}。`;
}

export function projectRoleTemplatesIssue(
  roles: readonly ProjectAgentRole[],
  project?: AgentRoleProjectInputs,
) {
  const registered = new Set<string>(Object.keys(rolePresetVariables));
  for (const { name, label } of project?.variables ?? []) {
    if (!roleVariableName.test(name) || !label.trim()) return `变量名或标签无效：${name}。`;
    if (registered.has(name)) return `项目变量名重复或与预置变量冲突：${name}。`;
    registered.add(name);
  }
  for (const role of roles) {
    const issue = roleTemplateIssue(role, project);
    if (issue) return `${role.label}：${issue}`;
  }
}

export function restoreRoleTemplate(role: ProjectAgentRole): ProjectAgentRole {
  const builtin = projectAgentRole(role.id);
  if (!builtin) return role;
  const { nodeVariables: _, ...rest } = role;
  return { ...rest, prompt: builtin.prompt };
}

export function roleVariableFields(role: ProjectAgentRole, project?: AgentRoleProjectInputs) {
  const names = new Set(
    [...role.prompt.matchAll(/\{\{\s*([a-z][a-z0-9_]{0,47})\s*\}\}/g)].map((match) => match[1]),
  );
  return {
    context: names.has("project_context"),
    project: (project?.variables ?? []).filter((variable) => names.has(variable.name)),
    node: (role.nodeVariables ?? []).filter((variable) => names.has(variable.name)),
  };
}

export function renderAgentRole(
  role: ProjectAgentRole,
  input: {
    project?: AgentRoleProjectInputs | undefined;
    projectContext?: string | undefined;
    graphGoal?: string;
    task: string;
    values?: Readonly<Record<string, string>> | undefined;
    maxLength?: number;
    preview?: boolean;
  },
): { text: string; issue?: never } | { issue: string; text?: never } {
  const issue = roleTemplateIssue(role, input.project);
  if (issue) return { issue };
  const fields = roleVariableFields(role, input.project);
  const previewValue = (value: string, label: string, required = false) =>
    input.preview && !value.trim() ? (required ? `［待填写：${label}］` : "［未填写］") : value;
  const values = new Map<string, string>([
    [
      "project_context",
      previewValue(
        input.projectContext ?? input.project?.context ?? "",
        rolePresetVariables.project_context,
      ),
    ],
    ["graph_goal", previewValue(input.graphGoal ?? "", rolePresetVariables.graph_goal, true)],
    ["task", previewValue(input.task, rolePresetVariables.task, true)],
  ]);
  if (!input.preview && !input.task.trim()) return { issue: "请填写具体任务（{{task}}）。" };
  for (const variable of fields.project) {
    if (!input.preview && variable.required && !variable.value.trim())
      return { issue: `请填写项目变量「${variable.label}」（{{${variable.name}}}）。` };
    values.set(variable.name, previewValue(variable.value, variable.label, variable.required));
  }
  for (const variable of fields.node) {
    const value =
      input.values && Object.hasOwn(input.values, variable.name)
        ? (input.values[variable.name] ?? "")
        : "";
    if (!input.preview && variable.required && !value.trim())
      return { issue: `请填写节点变量「${variable.label}」（{{${variable.name}}}）。` };
    values.set(variable.name, previewValue(value, variable.label, variable.required));
  }
  const source = roleTemplateText(role.prompt);
  const text = (
    source !== role.prompt && input.graphGoal
      ? `${role.prompt}\n\n整图目标：\n{{graph_goal}}\n\n本次任务：\n{{task}}`
      : source
  ).replaceAll(
    /\{\{\s*([a-z][a-z0-9_]{0,47})\s*\}\}/g,
    (_, name: string) => values.get(name) ?? "",
  );
  if (text.length > (input.maxLength ?? ROLE_PROMPT_GRAPH_MAX))
    return { issue: "填入变量后的提示词超出长度限制。" };
  return { text };
}
