import {
  OrchestratorMcpFailure,
  TaskDeliveryError,
  TaskDeliverySubmitFields,
  TaskDeliverySummary,
  TrimmedNonEmptyString,
} from "@agentrouter/contracts";
import { Tool, Toolkit } from "effect/ai";
import * as Schema from "effect/Schema";
import { TaskDeliveryService } from "../../../orchestration-v2/TaskDeliveryService.ts";
import { ThreadManagementService } from "../../../orchestration-v2/ThreadManagementService.ts";
import { McpInvocationContext } from "../../McpInvocationContext.ts";

export const TaskDeliveryToolkit = Toolkit.make(
  Tool.make("task_delivery_submit", {
    description:
      "Submit a finished deliverable for operator review only when explicitly requested. Not for ordinary answers or file writes. Source is a workspace-relative file, a saved reply, or a task-graph node. Pass deliveryId as replacementFor on revisions; use product_claims_review only for claims reviews.",
    parameters: Schema.Struct({
      ...TaskDeliverySubmitFields.fields,
      submissionKey: Schema.optionalKey(TrimmedNonEmptyString.check(Schema.isMaxLength(100))),
    }),
    success: TaskDeliverySummary,
    failure: Schema.Union([OrchestratorMcpFailure, TaskDeliveryError]),
    failureMode: "return",
    dependencies: [McpInvocationContext, ThreadManagementService, TaskDeliveryService],
  })
    .annotate(Tool.Title, "Submit a deliverable for review")
    .annotate(Tool.Readonly, false)
    .annotate(Tool.Destructive, false)
    .annotate(Tool.Idempotent, true)
    .annotate(Tool.OpenWorld, false),
);
