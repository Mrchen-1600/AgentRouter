import * as Schema from "effect/Schema";
import {
  IsoDateTime,
  NonNegativeInt,
  ProjectId,
  ThreadId,
  TrimmedNonEmptyString,
  TrimmedString,
} from "./baseSchemas.ts";

export const KnowledgeEntryId = TrimmedNonEmptyString.pipe(Schema.brand("KnowledgeEntryId"));
export type KnowledgeEntryId = typeof KnowledgeEntryId.Type;

export const KnowledgeProposalId = TrimmedNonEmptyString.pipe(Schema.brand("KnowledgeProposalId"));
export type KnowledgeProposalId = typeof KnowledgeProposalId.Type;

export const KnowledgeHistoryId = TrimmedNonEmptyString.pipe(Schema.brand("KnowledgeHistoryId"));
export type KnowledgeHistoryId = typeof KnowledgeHistoryId.Type;

export const KnowledgeScope = Schema.Literals(["global", "project", "thread"]);
export type KnowledgeScope = typeof KnowledgeScope.Type;

export const KnowledgePromoteTargetScope = Schema.Literals(["global", "project"]);
export type KnowledgePromoteTargetScope = typeof KnowledgePromoteTargetScope.Type;

export const KnowledgeEntryKind = Schema.Literals(["markdown", "mounted-file", "attachment-note"]);
export type KnowledgeEntryKind = typeof KnowledgeEntryKind.Type;

export const KnowledgeAuthorKind = Schema.Literals(["user", "agent"]);
export type KnowledgeAuthorKind = typeof KnowledgeAuthorKind.Type;

export const KnowledgeProposalMode = Schema.Literals(["create", "update"]);
export type KnowledgeProposalMode = typeof KnowledgeProposalMode.Type;

export const KnowledgeProposalStatus = Schema.Literals([
  "pending",
  "approved",
  "rejected",
  "auto-approved",
]);
export type KnowledgeProposalStatus = typeof KnowledgeProposalStatus.Type;

export const KnowledgeEntrySummary = Schema.Struct({
  id: KnowledgeEntryId,
  scope: KnowledgeScope,
  projectId: Schema.NullOr(ProjectId),
  threadId: Schema.NullOr(ThreadId),
  title: TrimmedNonEmptyString,
  summary: TrimmedString,
  kind: KnowledgeEntryKind,
  mountedRelativePath: Schema.NullOr(TrimmedString),
  attachmentName: Schema.NullOr(TrimmedString),
  attachmentMimeType: Schema.NullOr(TrimmedString),
  attachmentSizeBytes: Schema.NullOr(NonNegativeInt),
  tags: Schema.Array(TrimmedNonEmptyString),
  pinned: Schema.Boolean,
  authorKind: KnowledgeAuthorKind,
  authorLabel: TrimmedString,
  sourceThreadId: Schema.NullOr(ThreadId),
  sourceFiles: Schema.Array(TrimmedString),
  staleSourceFiles: Schema.optionalKey(Schema.Array(TrimmedString)),
  matchSnippet: Schema.optionalKey(TrimmedString),
  relevanceScore: Schema.optionalKey(Schema.Number),
  filePath: TrimmedNonEmptyString,
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
});
export type KnowledgeEntrySummary = typeof KnowledgeEntrySummary.Type;

export const KnowledgeHistoryEntry = Schema.Struct({
  id: KnowledgeHistoryId,
  entryId: KnowledgeEntryId,
  scope: KnowledgeScope,
  projectId: Schema.NullOr(ProjectId),
  threadId: Schema.NullOr(ThreadId),
  action: Schema.Literals(["create", "update", "auto-promote", "approve-promote", "revert"]),
  previousTitle: Schema.NullOr(Schema.String),
  previousSummary: Schema.NullOr(Schema.String),
  previousContent: Schema.NullOr(Schema.String),
  nextTitle: Schema.String,
  nextSummary: Schema.String,
  nextContent: Schema.String,
  actorKind: KnowledgeAuthorKind,
  actorLabel: TrimmedString,
  sourceThreadId: Schema.NullOr(ThreadId),
  createdAt: IsoDateTime,
});
export type KnowledgeHistoryEntry = typeof KnowledgeHistoryEntry.Type;

export const KnowledgeEntryDetail = Schema.Struct({
  ...KnowledgeEntrySummary.fields,
  content: Schema.String,
  history: Schema.Array(KnowledgeHistoryEntry),
});
export type KnowledgeEntryDetail = typeof KnowledgeEntryDetail.Type;

export const KnowledgeProposal = Schema.Struct({
  id: KnowledgeProposalId,
  targetScope: KnowledgePromoteTargetScope,
  targetProjectId: Schema.NullOr(ProjectId),
  mode: KnowledgeProposalMode,
  targetEntryId: Schema.NullOr(KnowledgeEntryId),
  targetEntryTitle: Schema.NullOr(Schema.String),
  targetEntryCurrentContent: Schema.NullOr(Schema.String),
  sourceThreadId: Schema.NullOr(ThreadId),
  sourceEntryId: Schema.NullOr(KnowledgeEntryId),
  title: TrimmedNonEmptyString,
  summary: TrimmedString,
  content: Schema.String,
  tags: Schema.Array(TrimmedNonEmptyString),
  sourceFiles: Schema.Array(TrimmedString),
  rationale: TrimmedString,
  authorKind: KnowledgeAuthorKind,
  authorLabel: TrimmedString,
  status: KnowledgeProposalStatus,
  appliedEntryId: Schema.NullOr(KnowledgeEntryId),
  appliedHistoryId: Schema.NullOr(KnowledgeHistoryId),
  createdAt: IsoDateTime,
  reviewedAt: Schema.NullOr(IsoDateTime),
});
export type KnowledgeProposal = typeof KnowledgeProposal.Type;

export const KnowledgeListInput = Schema.Struct({
  scope: Schema.optionalKey(Schema.Literals(["all", "global", "project", "thread"])),
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  threadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  query: Schema.optionalKey(TrimmedString),
  paths: Schema.optionalKey(Schema.Array(TrimmedString)),
  limit: Schema.optionalKey(NonNegativeInt),
});
export type KnowledgeListInput = typeof KnowledgeListInput.Type;

export const KnowledgeListResult = Schema.Struct({
  entries: Schema.Array(KnowledgeEntrySummary),
  pendingProposalCount: NonNegativeInt,
  resolvedRootThreadId: Schema.NullOr(ThreadId),
});
export type KnowledgeListResult = typeof KnowledgeListResult.Type;

export const KnowledgeReadInput = Schema.Struct({
  entryId: KnowledgeEntryId,
  historyId: Schema.optionalKey(KnowledgeHistoryId),
  maxChars: Schema.optionalKey(NonNegativeInt),
});
export type KnowledgeReadInput = typeof KnowledgeReadInput.Type;

export const KnowledgeUpsertInput = Schema.Struct({
  entryId: Schema.optionalKey(KnowledgeEntryId),
  scope: KnowledgeScope,
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  threadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  title: TrimmedNonEmptyString,
  summary: Schema.optionalKey(TrimmedString),
  content: Schema.String,
  tags: Schema.optionalKey(Schema.Array(TrimmedNonEmptyString)),
  pinned: Schema.optionalKey(Schema.Boolean),
  sourceThreadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  sourceFiles: Schema.optionalKey(Schema.Array(TrimmedString)),
});
export type KnowledgeUpsertInput = typeof KnowledgeUpsertInput.Type;

export const KnowledgeMountProjectFileInput = Schema.Struct({
  projectId: ProjectId,
  relativePath: TrimmedNonEmptyString,
  title: Schema.optionalKey(TrimmedNonEmptyString),
  summary: Schema.optionalKey(TrimmedString),
  tags: Schema.optionalKey(Schema.Array(TrimmedNonEmptyString)),
});
export type KnowledgeMountProjectFileInput = typeof KnowledgeMountProjectFileInput.Type;

export const KnowledgeUploadFileInput = Schema.Struct({
  scope: KnowledgeScope,
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  threadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  fileName: TrimmedNonEmptyString,
  mimeType: Schema.optionalKey(TrimmedString),
  contentBase64: Schema.String,
  title: Schema.optionalKey(TrimmedNonEmptyString),
  summary: Schema.optionalKey(TrimmedString),
  tags: Schema.optionalKey(Schema.Array(TrimmedNonEmptyString)),
});
export type KnowledgeUploadFileInput = typeof KnowledgeUploadFileInput.Type;

export const KnowledgeReadAttachmentInput = Schema.Struct({
  entryId: KnowledgeEntryId,
});
export type KnowledgeReadAttachmentInput = typeof KnowledgeReadAttachmentInput.Type;

export const KnowledgeReadAttachmentResult = Schema.Struct({
  entryId: KnowledgeEntryId,
  fileName: TrimmedNonEmptyString,
  mimeType: TrimmedNonEmptyString,
  sizeBytes: NonNegativeInt,
  contentBase64: Schema.String,
});
export type KnowledgeReadAttachmentResult = typeof KnowledgeReadAttachmentResult.Type;

export const KnowledgeDeleteInput = Schema.Struct({
  entryId: KnowledgeEntryId,
});
export type KnowledgeDeleteInput = typeof KnowledgeDeleteInput.Type;

export const KnowledgeDeleteResult = Schema.Struct({
  deleted: Schema.Boolean,
  entryId: KnowledgeEntryId,
});
export type KnowledgeDeleteResult = typeof KnowledgeDeleteResult.Type;

export const KnowledgeListProposalsInput = Schema.Struct({
  targetScope: Schema.optionalKey(Schema.Literals(["all", "global", "project"])),
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  sourceThreadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  status: Schema.optionalKey(
    Schema.Literals(["all", "pending", "approved", "rejected", "auto-approved"]),
  ),
});
export type KnowledgeListProposalsInput = typeof KnowledgeListProposalsInput.Type;

export const KnowledgeListProposalsResult = Schema.Struct({
  proposals: Schema.Array(KnowledgeProposal),
});
export type KnowledgeListProposalsResult = typeof KnowledgeListProposalsResult.Type;

export const KnowledgeProposePromoteInput = Schema.Struct({
  targetScope: KnowledgePromoteTargetScope,
  targetProjectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  mode: KnowledgeProposalMode,
  targetEntryId: Schema.optionalKey(Schema.NullOr(KnowledgeEntryId)),
  sourceThreadId: Schema.optionalKey(Schema.NullOr(ThreadId)),
  sourceEntryId: Schema.optionalKey(Schema.NullOr(KnowledgeEntryId)),
  title: TrimmedNonEmptyString,
  summary: Schema.optionalKey(TrimmedString),
  content: Schema.String,
  tags: Schema.optionalKey(Schema.Array(TrimmedNonEmptyString)),
  sourceFiles: Schema.optionalKey(Schema.Array(TrimmedString)),
  rationale: Schema.optionalKey(TrimmedString),
});
export type KnowledgeProposePromoteInput = typeof KnowledgeProposePromoteInput.Type;

export const KnowledgeDistillThreadInput = Schema.Struct({
  threadId: ThreadId,
  projectId: ProjectId,
  targetScope: Schema.optionalKey(KnowledgePromoteTargetScope),
});
export type KnowledgeDistillThreadInput = typeof KnowledgeDistillThreadInput.Type;

export const KnowledgeReviewProposalInput = Schema.Struct({
  proposalId: KnowledgeProposalId,
  decision: Schema.Literals(["approve", "reject"]),
  editedTitle: Schema.optionalKey(TrimmedNonEmptyString),
  editedSummary: Schema.optionalKey(TrimmedString),
  editedContent: Schema.optionalKey(Schema.String),
});
export type KnowledgeReviewProposalInput = typeof KnowledgeReviewProposalInput.Type;

export const KnowledgeRevertHistoryInput = Schema.Struct({
  historyId: KnowledgeHistoryId,
});
export type KnowledgeRevertHistoryInput = typeof KnowledgeRevertHistoryInput.Type;

export const KnowledgeRevertHistoryResult = Schema.Struct({
  reverted: Schema.Boolean,
  deletedEntryId: Schema.NullOr(KnowledgeEntryId),
  entry: Schema.NullOr(KnowledgeEntryDetail),
});
export type KnowledgeRevertHistoryResult = typeof KnowledgeRevertHistoryResult.Type;

export const KnowledgeSetPinnedInput = Schema.Struct({
  entryId: KnowledgeEntryId,
  pinned: Schema.Boolean,
});
export type KnowledgeSetPinnedInput = typeof KnowledgeSetPinnedInput.Type;

export const KnowledgeAcknowledgeFreshInput = Schema.Struct({
  entryId: KnowledgeEntryId,
});
export type KnowledgeAcknowledgeFreshInput = typeof KnowledgeAcknowledgeFreshInput.Type;

export const KnowledgeInspectStaleInput = Schema.Struct({
  entryId: KnowledgeEntryId,
});
export type KnowledgeInspectStaleInput = typeof KnowledgeInspectStaleInput.Type;

export const KnowledgeInspectStaleOutcome = Schema.Literals([
  "proposal_created",
  "still_fresh",
  "no_stale_files",
]);
export type KnowledgeInspectStaleOutcome = typeof KnowledgeInspectStaleOutcome.Type;

export const KnowledgeInspectStaleResult = Schema.Struct({
  entryId: KnowledgeEntryId,
  outcome: KnowledgeInspectStaleOutcome,
  reason: TrimmedString,
  proposal: Schema.NullOr(KnowledgeProposal),
});
export type KnowledgeInspectStaleResult = typeof KnowledgeInspectStaleResult.Type;

export const KnowledgeErrorReason = Schema.Literals([
  "not_found",
  "invalid_scope",
  "forbidden",
  "io_error",
  "invalid_input",
  "generation_failed",
]);
export type KnowledgeErrorReason = typeof KnowledgeErrorReason.Type;

export class KnowledgeOperationError extends Schema.TaggedError<KnowledgeOperationError>()(
  "KnowledgeOperationError",
  {
    operation: TrimmedNonEmptyString,
    reason: KnowledgeErrorReason,
    detail: Schema.optional(Schema.String),
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message(): string {
    return this.detail
      ? `Knowledge ${this.operation} failed (${this.reason}): ${this.detail}`
      : `Knowledge ${this.operation} failed (${this.reason}).`;
  }
}
