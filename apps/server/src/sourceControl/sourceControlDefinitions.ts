import { builtInSourceControlDefinitions } from "@agentrouter/source-control-definitions/registry";
import * as GitHubDriver from "@agentrouter/source-control-github/server/driver";
import * as GitLabDriver from "@agentrouter/source-control-gitlab/server/driver";

/** In the shared registry's order, which is the order hosts are listed and probed in. */
export const BUILT_IN_SOURCE_CONTROL_DRIVER_LIST = [
  GitHubDriver.driver,
  GitLabDriver.driver,
] as const;

export const sourceControlDefinitions = builtInSourceControlDefinitions;
