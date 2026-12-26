import * as Schema from "effect/Schema";
import { AgentRoleId, AgentRoleValues } from "./agentRoles.ts";
import {
  IsoDateTime,
  PositiveInt,
  ProjectId,
  ThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";
import { ModelSelection } from "./modelSelection.ts";
import { OrchestrationV2ThreadLaunchWorkspaceStrategy } from "./orchestrationV2.ts";
import { RuntimeMode } from "./providerPolicy.ts";
import {
  GraphNodeKind,
  GraphNodePolicy,
  GraphNodeRevisionPolicy,
  graphNodeKind,
  type GraphNode,
  type GraphPlan,
} from "./taskGraph.ts";
import { VerifierSpec } from "./verifier.ts";

const NodeId = Schema.String.check(Schema.isPattern(/^[a-zA-Z0-9_-]{1,64}$/));
const Line = Schema.String.check(Schema.isMaxLength(160));
const Text = Schema.String.check(Schema.isMaxLength(8000));
const VARIABLE_NAME_PATTERN = /^[a-z][a-z0-9_]{0,47}$/;
const VariableName = Schema.String.check(Schema.isPattern(VARIABLE_NAME_PATTERN));
const VariableValue = Schema.String.check(Schema.isMaxLength(8000));
const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export const PlaybookId = TrimmedNonEmptyString.check(
  Schema.isPattern(/^[a-zA-Z0-9_:-]{1,100}$/),
).pipe(Schema.brand("PlaybookId"));
export type PlaybookId = typeof PlaybookId.Type;

export const PlaybookSlug = TrimmedNonEmptyString.check(Schema.isPattern(SLUG_PATTERN));
export type PlaybookSlug = typeof PlaybookSlug.Type;

export const PlaybookScope = Schema.Literals(["project", "global"]);
export type PlaybookScope = typeof PlaybookScope.Type;

export const PlaybookSource = Schema.Literals(["db", "repo"]);
export type PlaybookSource = typeof PlaybookSource.Type;

export const PlaybookInputType = Schema.Literals([
  "string",
  "enum",
  "boolean",
  "number",
  "repo_path",
  "url",
]);
export type PlaybookInputType = typeof PlaybookInputType.Type;

export const PlaybookInputField = Schema.Struct({
  name: VariableName,
  label: TrimmedNonEmptyString.check(Schema.isMaxLength(80)),
  description: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(400))),
  type: PlaybookInputType,
  required: Schema.Boolean,
  defaultValue: Schema.optionalKey(VariableValue),
  options: Schema.optionalKey(
    Schema.Array(TrimmedNonEmptyString.check(Schema.isMaxLength(200))).check(
      Schema.isMaxLength(32),
    ),
  ),
  pattern: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(200))),
});
export type PlaybookInputField = typeof PlaybookInputField.Type;

export const PlaybookModelPreference = Schema.Union([
  Schema.Struct({ kind: Schema.Literal("inherit") }),
  Schema.Struct({ kind: Schema.Literal("role_default") }),
  Schema.Struct({ kind: Schema.Literal("exact"), selection: ModelSelection }),
]);
export type PlaybookModelPreference = typeof PlaybookModelPreference.Type;

export const PlaybookNodeTemplate = Schema.Struct({
  id: NodeId,
  kind: Schema.optionalKey(GraphNodeKind),
  title: Line,
  task: Text,
  role: AgentRoleId,
  roleValues: Schema.optionalKey(AgentRoleValues),
  after: Schema.Array(NodeId).check(Schema.isMaxLength(32)),
  modelPreference: Schema.optionalKey(PlaybookModelPreference),
  mode: Schema.optionalKey(RuntimeMode),
  workspace: Schema.Literals(["shared", "worktree", "integrated"]),
  autoCapture: Schema.optionalKey(Schema.Boolean),
  policy: Schema.optionalKey(GraphNodePolicy),
  verifier: Schema.optionalKey(VerifierSpec),
  verifyMaxRounds: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(5))),
  approvalPrompt: Schema.optionalKey(Text),
  approvalChecklist: Schema.optionalKey(Schema.Array(Line).check(Schema.isMaxLength(20))),
  revision: Schema.optionalKey(GraphNodeRevisionPolicy),
});
export type PlaybookNodeTemplate = typeof PlaybookNodeTemplate.Type;

export const PlaybookPlanTemplate = Schema.Struct({
  goal: Text,
  projectContext: Schema.optionalKey(Text),
  mode: RuntimeMode,
  nodes: Schema.Array(PlaybookNodeTemplate).check(Schema.isMaxLength(32)),
  maxTurnsPerNode: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(100))),
  maxWallClockMinutes: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(720))),
  maxTotalAttempts: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(128))),
  maxTotalRevisionRounds: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(20))),
});
export type PlaybookPlanTemplate = typeof PlaybookPlanTemplate.Type;

export const PlaybookRef = Schema.Union([
  Schema.Struct({ source: Schema.Literal("db"), id: PlaybookId }),
  Schema.Struct({ source: Schema.Literal("repo"), slug: PlaybookSlug }),
]);
export type PlaybookRef = typeof PlaybookRef.Type;

export const Playbook = Schema.Struct({
  id: PlaybookId,
  source: PlaybookSource,
  scope: PlaybookScope,
  projectId: Schema.NullOr(ProjectId),
  slug: PlaybookSlug,
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(120)),
  description: Schema.String.check(Schema.isMaxLength(1000)),
  inputs: Schema.Array(PlaybookInputField).check(Schema.isMaxLength(24)),
  plan: PlaybookPlanTemplate,
  repoPath: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(500))),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
});
export type Playbook = typeof Playbook.Type;

/** Checked-in repository JSON format under `.agentrouter/playbooks/<slug>.json`. */
export const PlaybookRepoFile = Schema.Struct({
  $schema: Schema.optionalKey(Schema.String),
  version: Schema.optionalKey(Schema.Literal(1)),
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(120)),
  description: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(1000))),
  inputs: Schema.optionalKey(Schema.Array(PlaybookInputField).check(Schema.isMaxLength(24))),
  plan: PlaybookPlanTemplate,
});
export type PlaybookRepoFile = typeof PlaybookRepoFile.Type;

export const PlaybookListInput = Schema.Struct({
  projectId: Schema.optionalKey(ProjectId),
});
export type PlaybookListInput = typeof PlaybookListInput.Type;

export const PlaybookListResult = Schema.Struct({
  playbooks: Schema.Array(Playbook),
});
export type PlaybookListResult = typeof PlaybookListResult.Type;

export const PlaybookUpsertInput = Schema.Struct({
  id: Schema.optionalKey(PlaybookId),
  scope: PlaybookScope,
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  slug: Schema.optionalKey(PlaybookSlug),
  name: TrimmedNonEmptyString.check(Schema.isMaxLength(120)),
  description: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(1000))),
  inputs: Schema.Array(PlaybookInputField).check(Schema.isMaxLength(24)),
  plan: PlaybookPlanTemplate,
  exportToRepo: Schema.optionalKey(Schema.Boolean),
});
export type PlaybookUpsertInput = typeof PlaybookUpsertInput.Type;

export const PlaybookDeleteInput = Schema.Struct({
  id: PlaybookId,
});
export type PlaybookDeleteInput = typeof PlaybookDeleteInput.Type;

export const PlaybookDeleteResult = Schema.Struct({
  id: PlaybookId,
});
export type PlaybookDeleteResult = typeof PlaybookDeleteResult.Type;

export const PlaybookExportRepoInput = Schema.Struct({
  id: PlaybookId,
  projectId: ProjectId,
});
export type PlaybookExportRepoInput = typeof PlaybookExportRepoInput.Type;

export const PlaybookExportRepoResult = Schema.Struct({
  path: Schema.String,
  playbook: Playbook,
});
export type PlaybookExportRepoResult = typeof PlaybookExportRepoResult.Type;

export const PlaybookCommandDigest = Schema.String.check(Schema.isPattern(/^[a-f0-9]{64}$/));
export type PlaybookCommandDigest = typeof PlaybookCommandDigest.Type;

export const PlaybookLaunchInput = Schema.Struct({
  projectId: ProjectId,
  threadId: Schema.optionalKey(ThreadId),
  title: Schema.optionalKey(TrimmedNonEmptyString.check(Schema.isMaxLength(160))),
  workspaceStrategy: Schema.optionalKey(OrchestrationV2ThreadLaunchWorkspaceStrategy),
  playbookRef: PlaybookRef,
  inputValues: Schema.optionalKey(Schema.Record(Schema.String, VariableValue)),
  model: Schema.optionalKey(ModelSelection),
  mode: Schema.optionalKey(RuntimeMode),
  autoStart: Schema.optionalKey(Schema.Boolean),
  approvedRepoCommandsHash: Schema.optionalKey(PlaybookCommandDigest),
});
export type PlaybookLaunchInput = typeof PlaybookLaunchInput.Type;

export interface PlaybookCommandVerifierSummary {
  readonly nodeId: string;
  readonly nodeTitle: string;
  readonly nodeKind: GraphNodeKind;
  readonly command: string;
  readonly args?: readonly string[];
}

export function playbookCommandVerifiers(
  plan: Pick<PlaybookPlanTemplate, "nodes">,
): ReadonlyArray<PlaybookCommandVerifierSummary> {
  const commands: PlaybookCommandVerifierSummary[] = [];
  for (const node of plan.nodes) {
    if (node.verifier?.kind !== "command") continue;
    commands.push({
      nodeId: node.id,
      nodeTitle: node.title.trim() || node.id,
      nodeKind: graphNodeKind(node),
      command: node.verifier.command,
      ...(node.verifier.args ? { args: node.verifier.args } : {}),
    });
  }
  return commands;
}

export class PlaybookError extends Schema.TaggedError<PlaybookError>()("PlaybookError", {
  message: Schema.String,
}) {}

const INPUT_PLACEHOLDER_PATTERN = /\{\{\s*input\.([a-z][a-z0-9_]{0,47})\s*\}\}/g;

export function slugifyPlaybookName(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9_-]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned && SLUG_PATTERN.test(cleaned) ? cleaned : "playbook";
}

export function extractPlaybookPlaceholders(plan: PlaybookPlanTemplate): ReadonlyArray<string> {
  const found = new Set<string>();
  const scan = (text: string | undefined) => {
    if (!text) return;
    for (const match of text.matchAll(INPUT_PLACEHOLDER_PATTERN)) {
      if (match[1]) found.add(match[1]);
    }
  };
  scan(plan.goal);
  scan(plan.projectContext);
  for (const node of plan.nodes) {
    scan(node.title);
    scan(node.task);
    scan(node.approvalPrompt);
    for (const item of node.approvalChecklist ?? []) scan(item);
    for (const val of Object.values(node.roleValues ?? {})) scan(val);
  }
  return [...found];
}

export function validatePlaybookInputValues(
  fields: readonly PlaybookInputField[],
  rawValues: Readonly<Record<string, string>> = {},
):
  | { readonly ok: true; readonly values: Record<string, string> }
  | { readonly ok: false; readonly issues: readonly string[] } {
  const issues: string[] = [];
  const normalized: Record<string, string> = {};
  for (const field of fields) {
    const raw = Object.hasOwn(rawValues, field.name)
      ? (rawValues[field.name] ?? "")
      : (field.defaultValue ?? "");
    const value = raw.trim();
    if (!value) {
      if (field.required) {
        issues.push(`缺少必填参数「${field.label}」（${field.name}）。`);
      } else {
        normalized[field.name] = "";
      }
      continue;
    }
    switch (field.type) {
      case "boolean":
        if (value !== "true" && value !== "false") {
          issues.push(`参数「${field.label}」必须为 true 或 false。`);
        }
        break;
      case "number":
        if (!Number.isFinite(Number(value))) {
          issues.push(`参数「${field.label}」必须为有效数字。`);
        }
        break;
      case "enum":
        if (field.options?.length && !field.options.includes(value)) {
          issues.push(`参数「${field.label}」必须是可选项之一：${field.options.join(" / ")}。`);
        }
        break;
      case "url":
        try {
          const parsed = new URL(value);
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            issues.push(`参数「${field.label}」必须是 http:// 或 https:// 地址。`);
          }
        } catch {
          issues.push(`参数「${field.label}」不是有效的 URL。`);
        }
        break;
      case "repo_path":
        if (
          value.startsWith("/") ||
          value.startsWith("\\") ||
          /^[a-zA-Z]:/.test(value) ||
          value.split(/[/\\]/).includes("..")
        ) {
          issues.push(`参数「${field.label}」必须是安全的仓库相对路径。`);
        }
        break;
      case "string":
        break;
    }
    if (field.pattern) {
      try {
        if (!new RegExp(field.pattern).test(value)) {
          issues.push(`参数「${field.label}」不符合格式要求（${field.pattern}）。`);
        }
      } catch {
        issues.push(`参数「${field.label}」的正则校验规则无效。`);
      }
    }
    normalized[field.name] = value;
  }
  return issues.length > 0 ? { ok: false, issues } : { ok: true, values: normalized };
}

export function graphPlanToPlaybookTemplate(plan: GraphPlan): PlaybookPlanTemplate {
  return {
    goal: plan.goal,
    ...(plan.projectContext !== undefined ? { projectContext: plan.projectContext } : {}),
    mode: plan.mode,
    ...(plan.maxTurnsPerNode !== undefined ? { maxTurnsPerNode: plan.maxTurnsPerNode } : {}),
    ...(plan.maxWallClockMinutes !== undefined
      ? { maxWallClockMinutes: plan.maxWallClockMinutes }
      : {}),
    ...(plan.maxTotalAttempts !== undefined ? { maxTotalAttempts: plan.maxTotalAttempts } : {}),
    ...(plan.maxTotalRevisionRounds !== undefined
      ? { maxTotalRevisionRounds: plan.maxTotalRevisionRounds }
      : {}),
    nodes: plan.nodes.map((node) => {
      const { model, ...rest } = node;
      const kind = graphNodeKind(node);
      return {
        ...rest,
        ...(kind === "agent" && model
          ? { modelPreference: { kind: "exact" as const, selection: model } }
          : kind === "agent"
            ? { modelPreference: { kind: "inherit" as const } }
            : {}),
      } satisfies PlaybookNodeTemplate;
    }),
  };
}

export function renderPlaybookPlanTemplate(
  plan: PlaybookPlanTemplate,
  inputValues: Readonly<Record<string, string>>,
  options: {
    readonly defaultModel: ModelSelection;
    readonly mode?: RuntimeMode | undefined;
    readonly resolveNodeModel?:
      | ((node: PlaybookNodeTemplate) => ModelSelection | undefined)
      | undefined;
    readonly frameValue?: ((value: string) => string) | undefined;
    readonly untrustedFooter?: string | undefined;
  },
): GraphPlan {
  let usedFramedValue = false;
  const interpolate = (text: string, maxLength: number): string => {
    const replaced = text.replaceAll(INPUT_PLACEHOLDER_PATTERN, (_match, name: string) => {
      const raw = Object.hasOwn(inputValues, name) ? (inputValues[name] ?? "") : "";
      if (!raw) return "";
      if (options.frameValue) {
        usedFramedValue = true;
        return options.frameValue(raw);
      }
      return raw;
    });
    return replaced.slice(0, maxLength);
  };

  const rawGoal = interpolate(plan.goal, 8000);
  const rawContext =
    plan.projectContext !== undefined ? interpolate(plan.projectContext, 8000) : undefined;

  const nodes: GraphNode[] = plan.nodes.map((node) => {
    const { modelPreference: _pref, ...rest } = node;
    const resolvedModel = options.resolveNodeModel?.(node);
    const roleValues = node.roleValues
      ? Object.fromEntries(
          Object.entries(node.roleValues).map(([k, v]) => [k, interpolate(v, 8000)]),
        )
      : undefined;
    // Never interpolate external input variables into verifier commands or args.
    return {
      ...rest,
      title: interpolate(node.title, 160),
      task: interpolate(node.task, 8000),
      ...(node.approvalPrompt !== undefined
        ? { approvalPrompt: interpolate(node.approvalPrompt, 8000) }
        : {}),
      ...(node.approvalChecklist !== undefined
        ? { approvalChecklist: node.approvalChecklist.map((item) => interpolate(item, 160)) }
        : {}),
      ...(roleValues !== undefined ? { roleValues } : {}),
      ...(resolvedModel !== undefined ? { model: resolvedModel } : {}),
    };
  });

  const projectContext =
    usedFramedValue && options.untrustedFooter
      ? [rawContext, options.untrustedFooter].filter(Boolean).join("\n\n").slice(0, 8000)
      : rawContext;

  return {
    goal: rawGoal,
    ...(projectContext !== undefined ? { projectContext } : {}),
    model: options.defaultModel,
    mode: options.mode ?? plan.mode,
    nodes,
    ...(plan.maxTurnsPerNode !== undefined ? { maxTurnsPerNode: plan.maxTurnsPerNode } : {}),
    ...(plan.maxWallClockMinutes !== undefined
      ? { maxWallClockMinutes: plan.maxWallClockMinutes }
      : {}),
    ...(plan.maxTotalAttempts !== undefined ? { maxTotalAttempts: plan.maxTotalAttempts } : {}),
    ...(plan.maxTotalRevisionRounds !== undefined
      ? { maxTotalRevisionRounds: plan.maxTotalRevisionRounds }
      : {}),
  };
}
