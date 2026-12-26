import { WS_METHODS } from "@agentrouter/contracts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcQueryAtomFamily,
} from "@agentrouter/client-runtime/state/runtime";

import { connectionAtomRuntime } from "../connection/runtime";

export const knowledgeListQuery = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "environment-data:knowledge:list",
  tag: WS_METHODS.knowledgeList,
  staleTimeMs: 5_000,
  idleTtlMs: 2 * 60_000,
});

export const threadKnowledgeListQuery = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "environment-data:knowledge:thread-list",
  tag: WS_METHODS.knowledgeList,
  staleTimeMs: 0,
  idleTtlMs: 2 * 60_000,
  refreshIntervalMs: 5_000,
});

export const knowledgeReadQuery = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  label: "environment-data:knowledge:read",
  tag: WS_METHODS.knowledgeRead,
  staleTimeMs: 5_000,
  idleTtlMs: 2 * 60_000,
});

export const knowledgeListProposalsQuery = createEnvironmentRpcQueryAtomFamily(
  connectionAtomRuntime,
  {
    label: "environment-data:knowledge:list-proposals",
    tag: WS_METHODS.knowledgeListProposals,
    staleTimeMs: 5_000,
    idleTtlMs: 2 * 60_000,
  },
);

export const threadKnowledgeProposalsQuery = createEnvironmentRpcQueryAtomFamily(
  connectionAtomRuntime,
  {
    label: "environment-data:knowledge:thread-proposals",
    tag: WS_METHODS.knowledgeListProposals,
    staleTimeMs: 3_000,
    idleTtlMs: 2 * 60_000,
    refreshIntervalMs: 6_000,
  },
);

export const knowledgeUpsertCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:upsert",
  tag: WS_METHODS.knowledgeUpsert,
});

export const knowledgeUploadFileCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:upload-file",
  tag: WS_METHODS.knowledgeUploadFile,
});

export const knowledgeReadAttachmentCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:read-attachment",
  tag: WS_METHODS.knowledgeReadAttachment,
});

export const knowledgeMountProjectFileCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:mount-project-file",
  tag: WS_METHODS.knowledgeMountProjectFile,
});

export const knowledgeDeleteCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:delete",
  tag: WS_METHODS.knowledgeDelete,
});

export const knowledgeProposePromoteCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:propose-promote",
  tag: WS_METHODS.knowledgeProposePromote,
});

export const knowledgeDistillThreadCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:distill-thread",
  tag: WS_METHODS.knowledgeDistillThread,
});

export const knowledgeReviewProposalCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:review-proposal",
  tag: WS_METHODS.knowledgeReviewProposal,
});

export const knowledgeRevertHistoryCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:revert-history",
  tag: WS_METHODS.knowledgeRevertHistory,
});

export const knowledgeSetPinnedCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:set-pinned",
  tag: WS_METHODS.knowledgeSetPinned,
});

export const knowledgeAcknowledgeFreshCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:acknowledge-fresh",
  tag: WS_METHODS.knowledgeAcknowledgeFresh,
});

export const knowledgeInspectStaleCommand = createEnvironmentRpcCommand(connectionAtomRuntime, {
  label: "environment-data:knowledge:inspect-stale",
  tag: WS_METHODS.knowledgeInspectStale,
});

export function readBrowserFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === "string" ? reader.result : "";
      const comma = value.indexOf(",");
      resolve(comma >= 0 ? value.slice(comma + 1) : value);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export function triggerBase64Download(input: {
  readonly fileName: string;
  readonly mimeType: string;
  readonly contentBase64: string;
}): void {
  const binary = atob(input.contentBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: input.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = input.fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
