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
});
export type GraphNode = typeof GraphNode.Type;
export const GraphPlan = Schema.Struct({
  goal: Text,
  projectContext: Schema.optionalKey(Text),
  nodes: Schema.Array(GraphNode).check(Schema.isMaxLength(32)),
  model: ModelSelection,
  mode: RuntimeMode,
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
  submission: Schema.optionalKey(Schema.Struct({ key: Line, summary: Text, runId: RunId })),
  handoff: Schema.optionalKey(
    Schema.Struct({ entryId: KnowledgeEntryId, historyId: KnowledgeHistoryId }),
  ),
  result: Schema.optionalKey(Text),
  sha: Schema.optionalKey(Schema.String),
  inputSha: Schema.optionalKey(Schema.String),
  files: Schema.optionalKey(Schema.Array(Schema.String).check(Schema.isMaxLength(200))),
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
export class GraphError extends Schema.TaggedError<GraphError>()("GraphError", {
  message: Schema.String,
  reason: Schema.optionalKey(Schema.Literals(["storage", "conflict"])),
}) {}

export function graphPlanIssue(plan: GraphPlan): string | undefined {
  if (!plan.goal.trim() || !plan.nodes.length) return "请填写任务目标并添加节点。";
  const byId = new Map(plan.nodes.map((n) => [n.id, n]));
  if (byId.size !== plan.nodes.length) return "节点标识重复。";
  const labelOf = (node: GraphNode) => node.title.trim() || `Agent ${plan.nodes.indexOf(node) + 1}`;
  const visited = new Set<string>(),
    visiting = new Set<string>();
  function visit(node: GraphNode): string | undefined {
    const label = labelOf(node);
    if (visiting.has(node.id)) return `${label}：前置关系成环。`;
    if (visited.has(node.id)) return;
    if (!node.task.trim() || !node.title.trim()) return `${label}：请填写节点名称和任务。`;
    if (new Set(node.after).size !== node.after.length) return `${label}：前置节点重复。`;
    if (
      node.workspace === "integrated" &&
      !node.after.some((id) => {
        const parent = byId.get(id);
        return parent && parent.workspace !== "shared";
      })
    )
      return `${label}：集成节点需要有代码成果的前置节点。`;
    visiting.add(node.id);
    for (const id of node.after) {
      const parent = byId.get(id);
      if (!parent) return `${label}：找不到前置节点 ${id}。`;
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
