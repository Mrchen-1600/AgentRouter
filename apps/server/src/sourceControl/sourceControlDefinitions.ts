import * as AzureDevOpsDriver from "@agentrouter/source-control-azure-devops/server/driver";
import * as BitbucketDriver from "@agentrouter/source-control-bitbucket/server/driver";
import { builtInSourceControlDefinitions } from "@agentrouter/source-control-definitions/registry";
import * as ForgejoDriver from "@agentrouter/source-control-forgejo/server/driver";
import * as GitCafeDriver from "@agentrouter/source-control-gitcafe/server/driver";
import * as GitHubDriver from "@agentrouter/source-control-github/server/driver";
import * as GitLabDriver from "@agentrouter/source-control-gitlab/server/driver";

/** In the shared registry's order, which is the order hosts are listed and probed in. */
export const BUILT_IN_SOURCE_CONTROL_DRIVER_LIST = [
  GitHubDriver.driver,
  GitLabDriver.driver,
  GitCafeDriver.driver,
  ForgejoDriver.driver,
  BitbucketDriver.driver,
  AzureDevOpsDriver.driver,
] as const;

export const sourceControlDefinitions = builtInSourceControlDefinitions;
