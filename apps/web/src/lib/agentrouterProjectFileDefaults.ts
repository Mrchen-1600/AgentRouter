import {
  AGENTROUTER_PROJECT_FILE_NAME,
  type EnvironmentId,
  type AgentRouterProjectFile,
} from "@agentrouter/contracts";
import { parseAgentRouterProjectFile } from "@agentrouter/shared/agentrouterProjectFile";
import { executeAtomQuery } from "@agentrouter/client-runtime/state/runtime";

import {
  getProjectFileQueryAtom,
  resolveProjectFileQueryData,
} from "~/components/files/projectFilesQueryState";
import { appAtomRegistry } from "~/rpc/atomRegistry";

export async function readAgentRouterProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): Promise<AgentRouterProjectFile | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    getProjectFileQueryAtom(environmentId, workspaceRoot, AGENTROUTER_PROJECT_FILE_NAME, true),
    { reportDefect: false, reportFailure: false },
  );
  const data = resolveProjectFileQueryData(
    environmentId,
    workspaceRoot,
    AGENTROUTER_PROJECT_FILE_NAME,
    result._tag === "Success" ? result.value : null,
  );
  if (data === null || data.exists === false || data.truncated) return null;
  return parseAgentRouterProjectFile(data.contents);
}
