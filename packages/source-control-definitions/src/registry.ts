import { makeSourceControlDefinitionRegistry } from "@agentrouter/source-control-core/shared/definition";
import * as GitHub from "@agentrouter/source-control-github/shared/definition";
import * as GitLab from "@agentrouter/source-control-gitlab/shared/definition";

/**
 * GitHub comes first to preserve the client default for repositories with an unknown host.
 */
export const builtInSourceControlDefinitions = makeSourceControlDefinitionRegistry(
  [GitHub.definition, GitLab.definition],
  {
    recognizeRemotesIn: [GitHub.definition.kind, GitLab.definition.kind],
  },
);
