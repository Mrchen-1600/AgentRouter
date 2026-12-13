import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import {
  AgentRouterProjectFile,
  AGENTROUTER_PROJECT_FILE_SCHEMA_URL,
} from "@agentrouter/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const AgentRouterProjectFileFromJson = fromLenientJson(AgentRouterProjectFile);

const decodeAgentRouterProjectFile = Schema.decodeExit(AgentRouterProjectFileFromJson);

export function parseAgentRouterProjectFile(contents: string): AgentRouterProjectFile | null {
  const decoded = decodeAgentRouterProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildAgentRouterProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(AgentRouterProjectFile, {
    onExcessProperty: "error",
  });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: AGENTROUTER_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
