import * as Schema from "effect/Schema";
import { AgentRoleId, AgentRoleValues, ROLE_PROMPT_GRAPH_MAX } from "./agentRoles.ts";
import {
  CommandId,
  NonNegativeInt,
  PositiveInt,
  ProjectId,
  RunId,
  ThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";
import { KnowledgeEntryId, KnowledgeHistoryId } from "./knowledge.ts";
import { ModelSelection } from "./modelSelection.ts";
import { RuntimeMode } from "./providerPolicy.ts";

const Id = Schema.String.check(Schema.isPattern(/^[a-zA-Z0-9_-]{1,64}$/));
const Line = Schema.String.check(Schema.isMaxLength(160));
const Text = Schema.String.check(Schema.isMaxLength(8000));

export const GraphNodeFailureKind = Schema.Literals([
  "provider_error",
  "usage_limit",
  "timeout",
  "needs_report",
  "workspace_conflict",
  "handoff_failed",
  "guardrail",
  "agent_failed",
]);
export type GraphNodeFailureKind = typeof GraphNodeFailureKind.Type;

export const GraphNodeOnExhausted = Schema.Literals(["fail_graph", "skip_dependents", "continue"]);
export type GraphNodeOnExhausted = typeof GraphNodeOnExhausted.Type;

export const GraphReviewVerdict = Schema.Literals(["approved", "changes_requested", "blocked"]);
export type GraphReviewVerdict = typeof GraphReviewVerdict.Type;

function hasVerdictDeclaration(text: string, token: "NO_ISSUES" | "REVIEW_BLOCKED"): boolean {
  const pattern = new RegExp(
    `^(?:(?:结论|审查结论|结果|状态|verdict|status|result)\\s*[:：]\\s*)?${token}(?:\\s*(?:$|[:：，,。.!！\\u2014\\-(（].*))`,
    "i",
  );
  for (const rawLine of text.split(/\r?\n/)) {
    const cleaned = rawLine
      .replace(/^[\s>#*\-•]+/, "")
      .replace(/[*`]/g, "")
      .replace(/(?<!\w)_+|_+(?!\w)/g, "")
      .trim();
    if (!cleaned) continue;
    if (pattern.test(cleaned)) return true;
  }
  return false;
}

export function deriveReviewVerdict(input: {
  readonly summary?: string | undefined;
  readonly body: string;
}): GraphReviewVerdict {
  const combined = `${input.summary ?? ""}\n${input.body}`;
  if (hasVerdictDeclaration(combined, "REVIEW_BLOCKED")) return "blocked";
  if (hasVerdictDeclaration(combined, "NO_ISSUES")) return "approved";
  return "changes_requested";
}

export const DEFAULT_GRAPH_RETRY_ON: ReadonlyArray<GraphNodeFailureKind> = [
  "provider_error",
  "usage_limit",
  "timeout",
];

export const GraphNodePolicy = Schema.Struct({
  maxAttempts: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(5))),
  backoffSeconds: Schema.optionalKey(
    PositiveInt.check(Schema.isBetween({ minimum: 5, maximum: 600 })),
  ),
  retryOn: Schema.optionalKey(Schema.Array(GraphNodeFailureKind).check(Schema.isMaxLength(8))),
  timeoutMinutes: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(720))),
  maxTurns: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(100))),
  onExhausted: Schema.optionalKey(GraphNodeOnExhausted),
  fallbackModel: Schema.optionalKey(ModelSelection),
});
export type GraphNodePolicy = typeof GraphNodePolicy.Type;

export const GraphNode = Schema.Struct({
  id: Id,
  title: Line,
  task: Text,
  role: AgentRoleId,
  roleValues: Schema.optionalKey(AgentRoleValues),
  after: Schema.Array(Id).check(Schema.isMaxLength(32)),
  model: Schema.optionalKey(ModelSelection),
  mode: Schema.optionalKey(RuntimeMode),
  workspace: Schema.Literals(["shared", "worktree", "integrated"]),
  autoCapture: Schema.optionalKey(Schema.Boolean),
  policy: Schema.optionalKey(GraphNodePolicy),
});
export type GraphNode = typeof GraphNode.Type;
export const GraphPlan = Schema.Struct({
  goal: Text,
  projectContext: Schema.optionalKey(Text),
  nodes: Schema.Array(GraphNode).check(Schema.isMaxLength(32)),
  model: ModelSelection,
  mode: RuntimeMode,
  autoSubmitDelivery: Schema.optionalKey(Schema.Boolean),
  maxTurnsPerNode: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(100))),
  maxWallClockMinutes: Schema.optionalKey(PositiveInt.check(Schema.isLessThanOrEqualTo(720))),
});
export type GraphPlan = typeof GraphPlan.Type;
export const GraphAddress = Schema.Struct({ projectId: ProjectId, threadId: ThreadId });
export type GraphAddress = typeof GraphAddress.Type;
export const graphReportInstructions =
  "这是任务图节点。需要操作人补充信息时调用 task_graph_report（action=ask，body=问题）；任务确实完成后调用 task_graph_report（action=submit，summary=结论，body=完整成果，evidence=所用依据）。每次报告提供本次稳定的 key。工具收件后结束本轮。普通文字回复不会完成节点。用 knowledge_read 按前置成果给出的 entryId、historyId 读取提交版本。";
export const GraphReportInput = Schema.Struct({
  action: Schema.Literals(["ask", "submit"]),
  key: TrimmedNonEmptyString.check(Schema.isMaxLength(160)),
  body: TrimmedNonEmptyString.check(Schema.isMaxLength(32000)),
  summary: Schema.optionalKey(TrimmedNonEmptyString.check(Schema.isMaxLength(1200))),
  evidence: Schema.optionalKey(
    Schema.Array(TrimmedNonEmptyString.check(Schema.isMaxLength(1024))).check(
      Schema.isMaxLength(32),
    ),
  ),
});
export type GraphReportInput = typeof GraphReportInput.Type;
export const GraphAttempt = Schema.Struct({
  id: Id,
  attempt: NonNegativeInt,
  state: Schema.Literals([
    "pending",
    "starting",
    "running",
    "waiting",
    "needs_report",
    "handoff_failed",
    "cancelling",
    "cancelled",
    "completed",
    "failed",
    "interrupted",
    "awaiting_artifact",
    "conflict",
    "skipped",
  ]),
  rolePrompt: Schema.String.check(Schema.isMaxLength(ROLE_PROMPT_GRAPH_MAX)),
  renderedRolePrompt: Schema.optionalKey(Schema.Boolean),
  roleLabel: Line,
  model: ModelSelection,
  mode: RuntimeMode,
  child: Schema.optionalKey(ThreadId),
  dispatched: Schema.optionalKey(Schema.Boolean),
  runId: Schema.optionalKey(RunId),
  stage: Schema.optionalKey(Line),
  stopRequest: Schema.optionalKey(NonNegativeInt),
  question: Schema.optionalKey(Schema.Struct({ key: Line, text: Text, runId: RunId })),
  submission: Schema.optionalKey(
    Schema.Struct({
      key: Line,
      summary: Text,
      runId: RunId,
      verdict: Schema.optionalKey(GraphReviewVerdict),
    }),
  ),
  handoff: Schema.optionalKey(
    Schema.Struct({ entryId: KnowledgeEntryId, historyId: KnowledgeHistoryId }),
  ),
  result: Schema.optionalKey(Text),
  sha: Schema.optionalKey(Schema.String),
  inputSha: Schema.optionalKey(Schema.String),
  files: Schema.optionalKey(Schema.Array(Schema.String).check(Schema.isMaxLength(200))),
  startedAt: Schema.optionalKey(Schema.String),
  completedAt: Schema.optionalKey(Schema.String),
  failureKind: Schema.optionalKey(GraphNodeFailureKind),
  nextRetryAt: Schema.optionalKey(Schema.String),
  fallbackUsed: Schema.optionalKey(Schema.Boolean),
  nudgeCount: Schema.optionalKey(NonNegativeInt),
  deliveryId: Schema.optionalKey(Schema.String),
});
export type GraphAttempt = typeof GraphAttempt.Type;
export const GraphRecord = Schema.Struct({
  ...GraphAddress.fields,
  revision: NonNegativeInt,
  phase: Schema.Literals(["draft", "active", "blocked", "completed"]),
  plan: GraphPlan,
  attempts: Schema.Array(GraphAttempt),
  base: Schema.optionalKey(Schema.String),
  generation: NonNegativeInt,
  completionRule: Schema.optionalKey(Schema.Literal("explicit")),
  activity: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        revision: NonNegativeInt,
        node: Id,
        attempt: NonNegativeInt,
        state: GraphAttempt.fields.state,
        detail: Line,
        at: Schema.optionalKey(Schema.String),
      }),
    ).check(Schema.isMaxLength(96)),
  ),
  viewedAttempt: Schema.optionalKey(GraphAttempt),
  applied: Schema.optionalKey(Schema.String),
  notified: Schema.optionalKey(Schema.String),
  lastChange: Schema.optionalKey(Schema.String),
  parentCheckout: Schema.optionalKey(Schema.String),
  parentBranch: Schema.optionalKey(Schema.String),
});
export type GraphRecord = typeof GraphRecord.Type;
export const GraphChange = Schema.Struct({
  ...GraphAddress.fields,
  revision: NonNegativeInt,
  action: Schema.Union([
    Schema.Struct({ type: Schema.Literal("save"), plan: GraphPlan }),
    Schema.Struct({
      type: Schema.Literal("start"),
      plan: GraphPlan,
      promptDigest: Schema.optionalKey(Schema.String.check(Schema.isPattern(/^[a-f0-9]{64}$/))),
    }),
    Schema.Struct({ type: Schema.Literals(["cancel", "retry", "resume"]), node: Id }),
    Schema.Struct({
      type: Schema.Literal("answer"),
      node: Id,
      attempt: NonNegativeInt,
      runId: RunId,
      commandId: CommandId,
      text: TrimmedNonEmptyString.check(Schema.isMaxLength(8000)),
    }),
    Schema.Struct({
      type: Schema.Literal("capture"),
      node: Id,
      include: Schema.optionalKey(
        Schema.Array(Schema.String.check(Schema.isMaxLength(4096))).check(Schema.isMaxLength(200)),
      ),
    }),
  ]),
});
export type GraphChange = typeof GraphChange.Type;
export const GraphApply = Schema.Struct({
  ...GraphAddress.fields,
  revision: NonNegativeInt,
  node: Id,
  sha: Schema.String.check(Schema.isPattern(/^[a-f0-9]{40,64}$/)),
});
export type GraphApply = typeof GraphApply.Type;
export const GraphDiffInput = Schema.Struct({ ...GraphAddress.fields, node: Id });
export type GraphDiffInput = typeof GraphDiffInput.Type;
export const GraphDiff = Schema.Struct({
  base: Schema.String,
  sha: Schema.String,
  text: Schema.String,
  truncated: Schema.Boolean,
});
export const GraphResultFileInput = Schema.Struct({
  ...GraphAddress.fields,
  node: Id,
  attempt: PositiveInt,
  historyId: KnowledgeHistoryId,
  path: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(4096)),
});
export type GraphResultFileInput = typeof GraphResultFileInput.Type;
export const GraphResultFile = Schema.Struct({
  path: Schema.String,
  sha: Schema.String,
  text: Schema.String,
});
export const GraphGenerateDraftInput = Schema.Struct({
  ...GraphAddress.fields,
  prompt: TrimmedNonEmptyString.check(Schema.isMaxLength(4000)),
  model: ModelSelection,
  mode: RuntimeMode,
});
export type GraphGenerateDraftInput = typeof GraphGenerateDraftInput.Type;
export const GraphErrorCode = Schema.Literals([
  "GRAPH_PLAN_INVALID",
  "GRAPH_CYCLE",
  "GRAPH_DUPLICATE_NODE",
  "GRAPH_CONFLICT",
  "GRAPH_STORAGE",
  "GRAPH_NODE_STATE_INVALID",
  "GRAPH_GUARDRAIL_EXCEEDED",
]);
export type GraphErrorCode = typeof GraphErrorCode.Type;

export class GraphError extends Schema.TaggedError<GraphError>()("GraphError", {
  message: Schema.String,
  reason: Schema.optionalKey(Schema.Literals(["storage", "conflict"])),
  code: Schema.optionalKey(GraphErrorCode),
}) {}

export type GraphPlanIssueCode =
  | "missing_goal_or_nodes"
  | "duplicate_node_id"
  | "cycle"
  | "missing_node_fields"
  | "duplicate_parent"
  | "integrated_requires_code_parent"
  | "missing_parent";

export interface GraphPlanIssueDetail {
  readonly code: GraphPlanIssueCode;
  readonly nodeId?: string;
  readonly label?: string;
  readonly missingParentId?: string;
}

export function graphPlanIssueDetail(plan: GraphPlan): GraphPlanIssueDetail | undefined {
  if (!plan.goal.trim() || !plan.nodes.length) return { code: "missing_goal_or_nodes" };
  const byId = new Map(plan.nodes.map((n) => [n.id, n]));
  if (byId.size !== plan.nodes.length) return { code: "duplicate_node_id" };
  const labelOf = (node: GraphNode) => node.title.trim() || `Agent ${plan.nodes.indexOf(node) + 1}`;
  const visited = new Set<string>(),
    visiting = new Set<string>();
  function visit(node: GraphNode): GraphPlanIssueDetail | undefined {
    const label = labelOf(node);
    if (visiting.has(node.id)) return { code: "cycle", nodeId: node.id, label };
    if (visited.has(node.id)) return;
    if (!node.task.trim() || !node.title.trim())
      return { code: "missing_node_fields", nodeId: node.id, label };
    if (new Set(node.after).size !== node.after.length)
      return { code: "duplicate_parent", nodeId: node.id, label };
    if (
      node.workspace === "integrated" &&
      !node.after.some((id) => {
        const parent = byId.get(id);
        return parent && parent.workspace !== "shared";
      })
    )
      return { code: "integrated_requires_code_parent", nodeId: node.id, label };
    visiting.add(node.id);
    for (const id of node.after) {
      const parent = byId.get(id);
      if (!parent) return { code: "missing_parent", nodeId: node.id, label, missingParentId: id };
      const error = visit(parent);
      if (error) return error;
    }
    visiting.delete(node.id);
    visited.add(node.id);
  }
  for (const node of plan.nodes) {
    const issue = visit(node);
    if (issue) return issue;
  }
}

export function graphPlanIssue(plan: GraphPlan): string | undefined {
  const issue = graphPlanIssueDetail(plan);
  if (!issue) return undefined;
  switch (issue.code) {
    case "missing_goal_or_nodes":
      return "请填写任务目标并添加节点。";
    case "duplicate_node_id":
      return "节点标识重复。";
    case "cycle":
      return `${issue.label}：前置关系成环。`;
    case "missing_node_fields":
      return `${issue.label}：请填写节点名称和任务。`;
    case "duplicate_parent":
      return `${issue.label}：前置节点重复。`;
    case "integrated_requires_code_parent":
      return `${issue.label}：集成节点需要有代码成果的前置节点。`;
    case "missing_parent":
      return `${issue.label}：找不到前置节点 ${issue.missingParentId}。`;
  }
}
