import {
  GraphError,
  GraphReportInput,
  NonNegativeInt,
  OrchestratorMcpFailure,
  TrimmedNonEmptyString,
} from "@agentrouter/contracts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { McpSchema, Tool, Toolkit } from "effect/ai";
import { TaskGraphService } from "../../orchestration-v2/TaskGraphService.ts";
import { ThreadManagementService } from "../../orchestration-v2/ThreadManagementService.ts";
import {
  graphNodeOnly,
  McpInvocationContext,
  requireThreadScope,
} from "../McpInvocationContext.ts";
import * as Access from "../McpToolAccess.ts";

export const TaskGraphToolkit = Toolkit.make(
  Tool.make("task_graph_report", {
    description:
      "Report from your own active task-graph node only. Use ask for an operator question; use submit for a finished handoff (summary, full markdown body and evidence). Supply a stable key. A receipt means recorded; end this turn. Ordinary conversation must not call this tool.",
    parameters: GraphReportInput,
    success: Schema.Struct({ key: Schema.String, status: Schema.Literal("received") }),
    failure: Schema.Union([GraphError, OrchestratorMcpFailure]),
    failureMode: "return",
    dependencies: [McpInvocationContext, ThreadManagementService, TaskGraphService],
  })
    .annotate(Tool.Idempotent, true)
    .annotate(McpSchema.EnabledWhen, graphNodeOnly),
  Tool.make("task_graph", {
    description:
      "Read the configured task graph in this parent thread. Cancel, retry, or resume one node using its id and the observed revision. Completion wakes the parent; do not poll.",
    parameters: Schema.Struct({
      action: Schema.Literals(["read", "cancel", "retry", "resume"]),
      node: Schema.optional(TrimmedNonEmptyString),
      revision: Schema.optional(NonNegativeInt),
    }),
    success: Schema.Struct({
      phase: Schema.String,
      revision: NonNegativeInt,
      nodes: Schema.Array(
        Schema.Struct({
          id: Schema.String,
          title: Schema.String,
          role: Schema.String,
          state: Schema.String,
          after: Schema.Array(Schema.String),
        }),
      ),
    }),
    failure: OrchestratorMcpFailure,
    failureMode: "return",
    dependencies: [McpInvocationContext, ThreadManagementService, TaskGraphService],
  }).annotate(Tool.Destructive, true),
);
export const layer = Access.toLayer(TaskGraphToolkit, {
  task_graph_report: Access.actsAsCaller((input) =>
    Effect.gen(function* () {
      const scope = yield* requireThreadScope(yield* McpInvocationContext, "task_graph_report");
      if (!scope.capabilities.has("orchestration"))
        return yield* new OrchestratorMcpFailure({
          code: "capability_denied",
          message: "Node reporting is unavailable.",
        });
      return yield* (yield* TaskGraphService).reportAsAgent(scope.thread, input);
    }),
  ),
  task_graph: Access.actsAsCaller(({ action, node, revision }) =>
    Effect.gen(function* () {
      const scope = yield* requireThreadScope(yield* McpInvocationContext, "task_graph");
      const invalid = (message: string) =>
        new OrchestratorMcpFailure({ code: "invalid_request", message });
      if (!scope.capabilities.has("orchestration"))
        return yield* new OrchestratorMcpFailure({
          code: "capability_denied",
          message: "This credential does not allow orchestration.",
        });
      const threads = yield* ThreadManagementService,
        graphs = yield* TaskGraphService;
      const shell = yield* threads
        .getThreadShell(scope.thread.threadId)
        .pipe(Effect.mapError((e) => invalid(e.message)));
      if (!shell || shell.deletedAt || shell.providerInstanceId !== scope.thread.providerInstanceId)
        return yield* invalid("The parent thread is unavailable.");
      const address = { projectId: shell.projectId, threadId: shell.id };
      if (action !== "read" && (revision === undefined || node === undefined))
        return yield* invalid("Supply a node id and the graph revision.");
      const g =
        action === "read"
          ? yield* graphs.load(address).pipe(Effect.mapError((e) => invalid(e.message)))
          : yield* graphs
              .change({ ...address, revision: revision!, action: { type: action, node: node! } })
              .pipe(Effect.mapError((e) => invalid(e.message)));
      if (!g) return yield* invalid("This thread has no configured task graph.");
      return {
        phase: g.phase,
        revision: g.revision,
        nodes: g.plan.nodes.map((n) => ({
          id: n.id,
          title: n.title,
          role: n.role,
          after: n.after,
          state: g.attempts.find((a) => a.id === n.id)?.state ?? "draft",
        })),
      };
    }),
  ),
});
