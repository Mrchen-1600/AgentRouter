import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { AgentRouterProjectFile } from "@agentrouter/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const AgentRouterProjectFileFromJson = fromLenientJson(AgentRouterProjectFile);

const decodeAgentRouterProjectFile = Schema.decodeExit(AgentRouterProjectFileFromJson);

export function parseAgentRouterProjectFile(contents: string): AgentRouterProjectFile | null {
  const decoded = decodeAgentRouterProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}
