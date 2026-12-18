import type { EnvironmentId, GraphAddress } from "@agentrouter/contracts";
import { createTaskGraphAtoms } from "@agentrouter/client-runtime/state/task-graphs";
import { connectionAtomRuntime } from "../connection/runtime";
import { useEnvironmentQuery } from "./query";

export const graphs = createTaskGraphAtoms(connectionAtomRuntime);
export function useTaskGraphRecord(
  address: (GraphAddress & { environmentId: EnvironmentId }) | null,
) {
  return useEnvironmentQuery(
    address
      ? graphs.watch({
          environmentId: address.environmentId,
          input: { threadId: address.threadId, projectId: address.projectId },
        })
      : null,
  ).data;
}
