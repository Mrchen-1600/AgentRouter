import { createTaskDeliveryAtoms } from "@agentrouter/client-runtime/state/task-delivery";
import { connectionAtomRuntime } from "../connection/runtime";

export const taskDelivery = createTaskDeliveryAtoms(connectionAtomRuntime);
