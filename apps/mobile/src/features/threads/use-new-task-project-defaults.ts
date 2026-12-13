import { resolveFilesystemReadAccess } from "@agentrouter/client-runtime/state/filesystem";
import { isScratchProject } from "@agentrouter/client-runtime/state/projects";
import type { EnvironmentProject } from "@agentrouter/client-runtime/state/shell";
import type { ProjectReadFileResult } from "@agentrouter/contracts";
import { DEFAULT_SERVER_SETTINGS, AGENTROUTER_PROJECT_FILE_NAME } from "@agentrouter/contracts";
import {
  resolveNewThreadEnvMode,
  resolveProjectSettings,
} from "@agentrouter/shared/projectSettings";
import { parseAgentRouterProjectFile } from "@agentrouter/shared/agentrouterProjectFile";

import { useEnvironmentServerConfig } from "../../state/entities";
import { useEnvironmentPresentation } from "../../state/presentation";
import { useProjectHasThreads } from "../../state/project-has-threads";
import { projectEnvironment } from "../../state/projects";
import { useEnvironmentQuery } from "../../state/query";
import { environmentSession } from "../../state/session";

/**
 * A project's new-task defaults: server settings merged with its agentrouter.json. The
 * new-task flow and the home pending-drafts list both read the default
 * workspace mode here, so a draft that never picked one shows what it sends.
 * Every read is a shared per-environment or per-project atom.
 */
export function useNewTaskProjectDefaults(project: EnvironmentProject | null) {
  const serverConfig = useEnvironmentServerConfig(project?.environmentId ?? null);
  const isScratch =
    project !== null && isScratchProject(project, serverConfig?.scratchWorkspaceRoot);
  const hasWorkspace = project !== null && project.workspaceRoot !== "";
  const fileAccessSession = useEnvironmentQuery(
    hasWorkspace ? environmentSession.sessionStateAtom(project.environmentId) : null,
  );
  const fileEnvironment = useEnvironmentPresentation(project?.environmentId ?? null);
  const fileAccess = resolveFilesystemReadAccess({
    isCatalogReady: fileEnvironment.isReady,
    connection: fileEnvironment.presentation?.connection ?? null,
    session: fileAccessSession.data,
    sessionError: fileAccessSession.error,
  });
  const fileAccessPending = hasWorkspace && fileAccess.isPending;
  const agentrouterProjectFileQuery = useEnvironmentQuery(
    fileAccess.canReadFiles && hasWorkspace
      ? projectEnvironment.readFile({
          environmentId: project.environmentId,
          input: {
            cwd: project.workspaceRoot,
            relativePath: AGENTROUTER_PROJECT_FILE_NAME,
            allowMissing: true,
            useLegacyProjectConfig: true,
          },
        })
      : null,
  );
  const agentrouterProjectFileData =
    agentrouterProjectFileQuery.data as ProjectReadFileResult | null;
  const agentrouterProjectFile =
    agentrouterProjectFileData === null ||
    agentrouterProjectFileData.exists === false ||
    agentrouterProjectFileData.truncated
      ? null
      : parseAgentRouterProjectFile(agentrouterProjectFileData.contents);
  const projectSettings = resolveProjectSettings(
    serverConfig?.settings ?? DEFAULT_SERVER_SETTINGS,
    project?.id ?? null,
    project,
    agentrouterProjectFile,
  );
  const projectHasThreads = useProjectHasThreads(project);
  const defaultWorkspaceMode = isScratch
    ? "local"
    : resolveNewThreadEnvMode({
        projectSettings,
        workspaceRoot: project?.workspaceRoot ?? null,
        newProjectsRoot: serverConfig?.newProjectsRoot,
        projectHasThreads,
      });
  // While agentrouter.json loads, the environment default is provisional; agentrouter.json may replace it.
  const defaultWorkspaceModeSettled =
    projectSettings.sources.defaultThreadEnvMode !== "environment" ||
    (!agentrouterProjectFileQuery.isPending && !fileAccessPending);
  return {
    serverConfig,
    isScratch,
    projectSettings,
    defaultWorkspaceMode,
    defaultWorkspaceModeSettled,
  };
}
