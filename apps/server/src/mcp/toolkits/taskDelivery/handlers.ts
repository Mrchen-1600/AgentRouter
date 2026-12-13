import * as Effect from "effect/Effect";
import { TaskDeliveryService } from "../../../orchestration-v2/TaskDeliveryService.ts";
import { deliverySummary } from "../../../orchestration-v2/taskDeliveryProjection.ts";
import { McpInvocationContext, requireThreadScope } from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { TaskDeliveryToolkit } from "./tools.ts";

export const layer = McpToolAccess.toLayer(TaskDeliveryToolkit, {
  task_delivery_submit: McpToolAccess.actsAsCaller(({ submissionKey, ...input }) =>
    Effect.gen(function* () {
      const scope = yield* McpInvocationContext;
      const caller = yield* requireThreadScope(scope, "task_delivery_submit");
      const service = yield* TaskDeliveryService;
      return deliverySummary(yield* service.submitAsAgent(caller.thread, input, submissionKey));
    }),
  ),
});
