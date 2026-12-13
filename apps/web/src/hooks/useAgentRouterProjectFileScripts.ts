import {
  AGENTROUTER_PROJECT_FILE_NAME,
  type EnvironmentId,
  type AgentRouterProjectFile,
  type AgentRouterProjectFileScript,
} from "@agentrouter/contracts";
import { parseAgentRouterProjectFile } from "@agentrouter/shared/agentrouterProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<AgentRouterProjectFileScript> = [];

export interface AgentRouterProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: AgentRouterProjectFile | null;
  scripts: ReadonlyArray<AgentRouterProjectFileScript>;
}

export function useAgentRouterProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): AgentRouterProjectFileState {
  const query = useProjectFileQuery(
    environmentId,
    cwd ?? "",
    AGENTROUTER_PROJECT_FILE_NAME,
    cwd !== null,
    true,
  );
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
    } as const;
  }
  const file = parseAgentRouterProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS } as const;
}

export function useAgentRouterProjectFileScripts(
  environmentId: EnvironmentId,
  cwd: string | null,
): ReadonlyArray<AgentRouterProjectFileScript> {
  return useAgentRouterProjectFileState(environmentId, cwd).scripts;
}
