import { makeSecretProviderDefinitionRegistry } from "@agentrouter/secret-provider-core/shared/definition";
import * as OnePassword from "@agentrouter/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
