import { WS_METHODS } from "@agentrouter/contracts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcQueryAtomFamily,
} from "@agentrouter/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../connection/runtime";

export const fileMetadataListQuery = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "environment-data:file-metadata:list",
  tag: WS_METHODS.fileMetadataList,
  staleTimeMs: 0,
  idleTtlMs: 30_000,
});

export const fileMetadataGenerateCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:file-metadata:generate",
  tag: WS_METHODS.fileMetadataGenerate,
});

export const fileMetadataUpdateSummaryCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:file-metadata:update-summary",
  tag: WS_METHODS.fileMetadataUpdateSummary,
});
