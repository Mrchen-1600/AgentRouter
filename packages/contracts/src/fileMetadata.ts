import * as Schema from "effect/Schema";
import {
  IsoDateTime,
  NonNegativeInt,
  ProjectId,
  ThreadId,
  TrimmedNonEmptyString,
  TrimmedString,
} from "./baseSchemas.ts";

export const FileSummarySource = Schema.Literals([
  "manual",
  "knowledge",
  "agent-activity",
  "heuristic",
  "llm",
]);
export type FileSummarySource = typeof FileSummarySource.Type;

export const FileAttributionRole = Schema.Literals(["main", "subagent"]);
export type FileAttributionRole = typeof FileAttributionRole.Type;

export const FileAttributionAction = Schema.Literals(["created", "modified"]);
export type FileAttributionAction = typeof FileAttributionAction.Type;

export const FileAttribution = Schema.Struct({
  threadId: ThreadId,
  agentRole: FileAttributionRole,
  agentLabel: TrimmedString,
  providerName: Schema.NullOr(TrimmedString),
  modelName: Schema.NullOr(TrimmedString),
  action: FileAttributionAction,
  updatedAt: IsoDateTime,
});
export type FileAttribution = typeof FileAttribution.Type;

export const FileSemanticMeta = Schema.Struct({
  relativePath: TrimmedNonEmptyString,
  summary: Schema.NullOr(Schema.String),
  summarySource: Schema.NullOr(FileSummarySource),
  attribution: Schema.NullOr(FileAttribution),
  updatedAt: Schema.NullOr(IsoDateTime),
});
export type FileSemanticMeta = typeof FileSemanticMeta.Type;

export const FileMetadataListInput = Schema.Struct({
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  cwd: TrimmedNonEmptyString,
  relativePaths: Schema.Array(TrimmedNonEmptyString),
});
export type FileMetadataListInput = typeof FileMetadataListInput.Type;

export const FileMetadataListResult = Schema.Struct({
  items: Schema.Array(FileSemanticMeta),
});
export type FileMetadataListResult = typeof FileMetadataListResult.Type;

export const FileMetadataGenerateInput = Schema.Struct({
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  cwd: TrimmedNonEmptyString,
  relativePaths: Schema.Array(TrimmedNonEmptyString),
  force: Schema.optionalKey(Schema.Boolean),
  maxFiles: Schema.optionalKey(NonNegativeInt),
});
export type FileMetadataGenerateInput = typeof FileMetadataGenerateInput.Type;

export const FileMetadataGenerateResult = Schema.Struct({
  items: Schema.Array(FileSemanticMeta),
  generatedCount: NonNegativeInt,
  skippedCount: NonNegativeInt,
});
export type FileMetadataGenerateResult = typeof FileMetadataGenerateResult.Type;

export const FileMetadataUpdateSummaryInput = Schema.Struct({
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  cwd: TrimmedNonEmptyString,
  relativePath: TrimmedNonEmptyString,
  summary: Schema.NullOr(TrimmedString),
});
export type FileMetadataUpdateSummaryInput = typeof FileMetadataUpdateSummaryInput.Type;

export class FileMetadataError extends Schema.TaggedError<FileMetadataError>()(
  "FileMetadataError",
  {
    operation: TrimmedNonEmptyString,
    reason: Schema.Literals(["invalid_path", "io_error", "generation_failed"]),
    detail: Schema.optional(Schema.String),
    cause: Schema.optional(Schema.Defect()),
  },
) {
  override get message(): string {
    return this.detail
      ? `File metadata ${this.operation} failed (${this.reason}): ${this.detail}`
      : `File metadata ${this.operation} failed (${this.reason}).`;
  }
}
