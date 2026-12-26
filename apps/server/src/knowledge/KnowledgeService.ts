import {
  DEFAULT_SERVER_SETTINGS,
  type KnowledgeAcknowledgeFreshInput,
  type KnowledgeAuthorKind,
  type KnowledgeDeleteInput,
  type KnowledgeDeleteResult,
  type KnowledgeDistillThreadInput,
  type KnowledgeEntryDetail,
  KnowledgeEntryId,
  type KnowledgeEntryKind,
  type KnowledgeEntrySummary,
  type KnowledgeHistoryEntry,
  KnowledgeHistoryId,
  type KnowledgeInspectStaleInput,
  type KnowledgeInspectStaleResult,
  type KnowledgeListInput,
  type KnowledgeListProposalsInput,
  type KnowledgeListProposalsResult,
  type KnowledgeListResult,
  type KnowledgeMountProjectFileInput,
  KnowledgeOperationError,
  type KnowledgeProposal,
  KnowledgeProposalId,
  type KnowledgeProposalMode,
  type KnowledgeProposalStatus,
  type KnowledgeProposePromoteInput,
  type KnowledgePromoteTargetScope,
  type KnowledgeReadAttachmentInput,
  type KnowledgeReadAttachmentResult,
  type KnowledgeReadInput,
  type KnowledgeReviewProposalInput,
  type KnowledgeRevertHistoryInput,
  type KnowledgeRevertHistoryResult,
  type KnowledgeScope,
  type KnowledgeSetPinnedInput,
  type KnowledgeUploadFileInput,
  type KnowledgeUpsertInput,
  ProjectId,
  type RunId,
  ThreadId,
} from "@agentrouter/contracts";
import { extractJsonObject } from "@agentrouter/shared/schemaJson";
// @effect-diagnostics-next-line nodeBuiltinImport:off -- File content fingerprints hash workspace files synchronously with SHA-256.
import * as NodeCrypto from "node:crypto";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as SecureRandom from "effect/crypto/SecureRandom";

import * as ServerConfig from "../config.ts";
import * as ProjectionStoreV2 from "../orchestration-v2/ProjectionStore.ts";
import { extractCompletedTurnItemFilePaths } from "../orchestration-v2/turnItemFiles.ts";
import * as ProjectService from "../project/ProjectService.ts";
import * as ModelRoutingService from "../routing/ModelRoutingService.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import { extractQuickSummary, extractUploadedKnowledge } from "./KnowledgeAttachmentExtractor.ts";
import {
  assemblePromptIndex,
  normalizeSourceFilePaths,
  normalizeWorkspaceRelPath,
  type PromptIndexAssemblyResult,
  rankKnowledgeDocuments,
  type SearchableKnowledgeDocument,
} from "./KnowledgeRetrieval.ts";
import {
  encodeStringArrayJson,
  renderKnowledgeMarkdownFile,
  renderScopeIndexMarkdown,
  resolveAttachmentFilePath,
  resolveEntryFilePath,
  resolveMountedWorkspaceFile,
  resolveScopeDirectory,
  resolveWorkspaceFileWithinRoot,
  sanitizeAttachmentFileName,
  stripFrontmatter,
  writeAttachmentBytes,
  writeKnowledgeFile,
} from "./KnowledgeStore.ts";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_INDEXED_CONTENT_CHARS = 128_000;
const MAX_FINGERPRINT_FILE_BYTES = 2 * 1024 * 1024;
const MAX_INSPECT_STALE_FILES = 6;
const MAX_INSPECT_FILE_CHARS = 3_500;
const MAX_INSPECT_TOTAL_CHARS = 16_000;
const DEFAULT_PROMPT_INDEX_MAX_BYTES = 3_600;
const DEFAULT_LIST_LIMIT = 200;
const MAX_SCOPED_RETRIEVAL_ROWS = 500;
const AUTO_MOUNT_PROJECT_DOC_CANDIDATES = ["AGENTS.md", "CLAUDE.md"] as const;
const STALE_MTIME_GRACE_MS = 2_000;
const MAX_SUBAGENT_BLACKBOARD_CHARS = 16_000;
const MAX_DISTILL_TRANSCRIPT_CHARS = 10_000;
const MAX_AUTO_STALE_REFRESH_PER_RUN = 2;
const AUTO_DISTILL_MIN_REPLY_CHARS = 600;
const AUTO_DISTILL_SINGLE_TURN_REPLY_CHARS = 1_200;

const SYSTEM_AUTO_MOUNT_ACTOR: KnowledgeActor = { kind: "agent", label: "系统自动挂载" };

const DistillLlmOutputSchema = Schema.Struct({
  mode: Schema.optionalKey(Schema.Literals(["create", "update"])),
  targetEntryId: Schema.optionalKey(Schema.NullOr(Schema.String)),
  title: Schema.String,
  summary: Schema.optionalKey(Schema.String),
  content: Schema.String,
  tags: Schema.optionalKey(Schema.Array(Schema.String)),
  sourceFiles: Schema.optionalKey(Schema.Array(Schema.String)),
  rationale: Schema.optionalKey(Schema.String),
});
const decodeDistillLlmOutput = Schema.decodeEffect(Schema.fromJsonString(DistillLlmOutputSchema));

const AutoDistillLlmOutputSchema = Schema.Struct({
  shouldExtract: Schema.Boolean,
  skipReason: Schema.optionalKey(Schema.String),
  mode: Schema.optionalKey(Schema.Literals(["create", "update"])),
  targetEntryId: Schema.optionalKey(Schema.NullOr(Schema.String)),
  title: Schema.optionalKey(Schema.String),
  summary: Schema.optionalKey(Schema.String),
  content: Schema.optionalKey(Schema.String),
  tags: Schema.optionalKey(Schema.Array(Schema.String)),
  sourceFiles: Schema.optionalKey(Schema.Array(Schema.String)),
  rationale: Schema.optionalKey(Schema.String),
});
const decodeAutoDistillLlmOutput = Schema.decodeEffect(
  Schema.fromJsonString(AutoDistillLlmOutputSchema),
);

export interface KnowledgeAutoEvaluationResult {
  readonly evaluated: boolean;
  readonly createdOrUpdatedProposals: number;
  readonly skippedReason?: string;
}

interface SourceFileFingerprint {
  readonly sha256: string;
  readonly mtimeMs: number;
  readonly sizeBytes: number;
}

type SourceFileFingerprintMap = Record<string, SourceFileFingerprint>;

const SourceFileFingerprintSchema = Schema.Struct({
  sha256: Schema.String,
  mtimeMs: Schema.Number,
  sizeBytes: Schema.Number,
});
const SourceFileFingerprintMapJsonSchema = Schema.fromJsonString(
  Schema.Record(Schema.String, SourceFileFingerprintSchema),
);
const encodeFingerprintsJson = Schema.encodeSync(SourceFileFingerprintMapJsonSchema);

function parseFingerprintsJson(raw: string | undefined): SourceFileFingerprintMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const next: SourceFileFingerprintMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const candidate = value as Record<string, unknown>;
      if (
        typeof candidate.sha256 === "string" &&
        typeof candidate.mtimeMs === "number" &&
        typeof candidate.sizeBytes === "number"
      ) {
        next[key] = {
          sha256: candidate.sha256,
          mtimeMs: candidate.mtimeMs,
          sizeBytes: candidate.sizeBytes,
        };
      }
    }
    return next;
  } catch {
    return {};
  }
}

function toIndexedContentText(raw: string): string {
  return stripFrontmatter(raw).slice(0, MAX_INDEXED_CONTENT_CHARS);
}

export interface KnowledgeActor {
  readonly kind: KnowledgeAuthorKind;
  readonly label: string;
}

export interface KnowledgeCallerContext {
  readonly projectId: ProjectId | null;
  readonly modelName: string | null;
}

const USER_ACTOR: KnowledgeActor = { kind: "user", label: "用户" };

interface KnowledgeEntryRow {
  readonly id: string;
  readonly scope: KnowledgeScope;
  readonly project_id: string | null;
  readonly thread_id: string | null;
  readonly title: string;
  readonly summary: string;
  readonly kind: KnowledgeEntryKind;
  readonly mounted_relative_path: string | null;
  readonly attachment_name: string | null;
  readonly attachment_mime_type: string | null;
  readonly attachment_size_bytes: number | null;
  readonly tags_json: string;
  readonly pinned: number;
  readonly author_kind: KnowledgeAuthorKind;
  readonly author_label: string;
  readonly source_thread_id: string | null;
  readonly source_files_json: string;
  readonly content_text: string;
  readonly source_file_fingerprints_json: string;
  readonly file_path: string;
  readonly created_at: string;
  readonly updated_at: string;
}

interface KnowledgeHistoryRow {
  readonly id: string;
  readonly entry_id: string;
  readonly scope: KnowledgeScope;
  readonly project_id: string | null;
  readonly thread_id: string | null;
  readonly action: KnowledgeHistoryEntry["action"];
  readonly previous_title: string | null;
  readonly previous_summary: string | null;
  readonly previous_content: string | null;
  readonly next_title: string;
  readonly next_summary: string;
  readonly next_content: string;
  readonly actor_kind: KnowledgeAuthorKind;
  readonly actor_label: string;
  readonly source_thread_id: string | null;
  readonly created_at: string;
}

interface KnowledgeProposalRow {
  readonly id: string;
  readonly target_scope: KnowledgePromoteTargetScope;
  readonly target_project_id: string | null;
  readonly mode: KnowledgeProposalMode;
  readonly target_entry_id: string | null;
  readonly source_thread_id: string | null;
  readonly source_entry_id: string | null;
  readonly title: string;
  readonly summary: string;
  readonly content: string;
  readonly tags_json: string;
  readonly source_files_json: string;
  readonly rationale: string;
  readonly author_kind: KnowledgeAuthorKind;
  readonly author_label: string;
  readonly status: KnowledgeProposalStatus;
  readonly applied_entry_id: string | null;
  readonly applied_history_id: string | null;
  readonly created_at: string;
  readonly reviewed_at: string | null;
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  } catch {
    return [];
  }
}

function normalizeTags(tags: readonly string[] | undefined): string[] {
  if (!tags) return [];
  const seen = new Set<string>();
  const next: string[] = [];
  for (const tag of tags) {
    const trimmed = tag.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    next.push(trimmed);
  }
  return next;
}

function rowToEntrySummary(row: KnowledgeEntryRow): KnowledgeEntrySummary {
  return {
    id: KnowledgeEntryId.make(row.id),
    scope: row.scope,
    projectId: row.project_id ? ProjectId.make(row.project_id) : null,
    threadId: row.thread_id ? ThreadId.make(row.thread_id) : null,
    title: row.title,
    summary: row.summary,
    kind: row.kind,
    mountedRelativePath: row.mounted_relative_path,
    attachmentName: row.attachment_name,
    attachmentMimeType: row.attachment_mime_type,
    attachmentSizeBytes: row.attachment_size_bytes,
    tags: parseJsonStringArray(row.tags_json),
    pinned: row.pinned !== 0,
    authorKind: row.author_kind,
    authorLabel: row.author_label,
    sourceThreadId: row.source_thread_id ? ThreadId.make(row.source_thread_id) : null,
    sourceFiles: parseJsonStringArray(row.source_files_json),
    filePath: row.file_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToHistoryEntry(row: KnowledgeHistoryRow): KnowledgeHistoryEntry {
  return {
    id: KnowledgeHistoryId.make(row.id),
    entryId: KnowledgeEntryId.make(row.entry_id),
    scope: row.scope,
    projectId: row.project_id ? ProjectId.make(row.project_id) : null,
    threadId: row.thread_id ? ThreadId.make(row.thread_id) : null,
    action: row.action,
    previousTitle: row.previous_title,
    previousSummary: row.previous_summary,
    previousContent: row.previous_content,
    nextTitle: row.next_title,
    nextSummary: row.next_summary,
    nextContent: row.next_content,
    actorKind: row.actor_kind,
    actorLabel: row.actor_label,
    sourceThreadId: row.source_thread_id ? ThreadId.make(row.source_thread_id) : null,
    createdAt: row.created_at,
  };
}

function mapSqlError(operation: string) {
  return (cause: unknown) =>
    new KnowledgeOperationError({
      operation,
      reason: "io_error",
      detail: "Knowledge database operation failed.",
      cause,
    });
}

export class KnowledgeService extends Context.Service<
  KnowledgeService,
  {
    readonly resolveTaskRootThreadId: (threadId: ThreadId) => Effect.Effect<ThreadId>;
    readonly resolveCallerContext: (threadId: ThreadId) => Effect.Effect<KnowledgeCallerContext>;
    readonly list: (
      input: KnowledgeListInput,
    ) => Effect.Effect<KnowledgeListResult, KnowledgeOperationError>;
    readonly read: (
      input: KnowledgeReadInput,
      callerThreadId?: ThreadId,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly upsert: (
      input: KnowledgeUpsertInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly uploadFile: (
      input: KnowledgeUploadFileInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly readAttachment: (
      input: KnowledgeReadAttachmentInput,
    ) => Effect.Effect<KnowledgeReadAttachmentResult, KnowledgeOperationError>;
    readonly mountProjectFile: (
      input: KnowledgeMountProjectFileInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly delete: (
      input: KnowledgeDeleteInput,
      options?: { readonly restrictToThreadId?: ThreadId | undefined },
    ) => Effect.Effect<KnowledgeDeleteResult, KnowledgeOperationError>;
    readonly listProposals: (
      input: KnowledgeListProposalsInput,
    ) => Effect.Effect<KnowledgeListProposalsResult, KnowledgeOperationError>;
    readonly proposePromote: (
      input: KnowledgeProposePromoteInput,
      actor?: KnowledgeActor,
      options?: { readonly deduplicatePending?: boolean; readonly forcePending?: boolean },
    ) => Effect.Effect<KnowledgeProposal, KnowledgeOperationError>;
    readonly distillThread: (
      input: KnowledgeDistillThreadInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeProposal, KnowledgeOperationError>;
    readonly reviewProposal: (
      input: KnowledgeReviewProposalInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeProposal, KnowledgeOperationError>;
    readonly revertHistory: (
      input: KnowledgeRevertHistoryInput,
      actor?: KnowledgeActor,
    ) => Effect.Effect<KnowledgeRevertHistoryResult, KnowledgeOperationError>;
    readonly setPinned: (
      input: KnowledgeSetPinnedInput,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly acknowledgeFresh: (
      input: KnowledgeAcknowledgeFreshInput,
    ) => Effect.Effect<KnowledgeEntryDetail, KnowledgeOperationError>;
    readonly inspectStale: (
      input: KnowledgeInspectStaleInput,
    ) => Effect.Effect<KnowledgeInspectStaleResult, KnowledgeOperationError>;
    readonly recordSubagentRunToBlackboard: (input: {
      readonly cwd: string;
      readonly threadId: ThreadId;
      readonly runId: RunId;
    }) => Effect.Effect<void>;
    readonly evaluateRunForKnowledge: (input: {
      readonly cwd: string;
      readonly threadId: ThreadId;
      readonly runId: RunId;
      readonly runIds?: ReadonlyArray<RunId>;
    }) => Effect.Effect<KnowledgeAutoEvaluationResult>;
    readonly evaluateTaskGraphForKnowledge: (input: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId;
      readonly goal: string;
    }) => Effect.Effect<KnowledgeAutoEvaluationResult>;
    readonly buildTurnPromptContext: (input: {
      readonly projectId: ProjectId | null;
      readonly threadId: ThreadId | null;
      readonly promptText?: string;
      readonly mentionedPaths?: ReadonlyArray<string>;
      readonly touchedPaths?: ReadonlyArray<string>;
      readonly alreadyDeliveredVersions?: ReadonlyMap<string, string>;
      readonly maxBytes?: number;
    }) => Effect.Effect<PromptIndexAssemblyResult>;
    readonly buildPromptIndex: (input: {
      readonly projectId: ProjectId | null;
      readonly threadId: ThreadId | null;
      readonly promptText?: string;
      readonly mentionedPaths?: ReadonlyArray<string>;
      readonly touchedPaths?: ReadonlyArray<string>;
      readonly maxBytes?: number;
    }) => Effect.Effect<string>;
  }
>()("agentrouter/knowledge/KnowledgeService") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const serverSettings = yield* ServerSettings.ServerSettingsService;
  const projectService = yield* ProjectService.ProjectService;
  const projectionStore = yield* ProjectionStoreV2.ProjectionStoreV2;
  const textGeneration = yield* Effect.serviceOption(TextGeneration.TextGeneration);
  const modelRouting = yield* Effect.serviceOption(ModelRoutingService.ModelRoutingService);
  const random = yield* SecureRandom.SecureRandom;
  const dismissedAutoMountKeys = new Set<string>();
  const mountedContentSyncCache = new Map<
    string,
    { readonly mtimeMs: number; readonly sizeBytes: number }
  >();

  const nowIso = Effect.map(DateTime.now, DateTime.formatIso);
  const nextToken = (prefix: string) =>
    Effect.map(random.uuidV4(), (uuid) => `${prefix}_${uuid.replace(/-/g, "").slice(0, 16)}`);

  const getThreadShellOrNull = (threadId: ThreadId) =>
    projectionStore.getThreadShell(threadId).pipe(Effect.orElseSucceed(() => null));

  // Walk subagent lineage to the owning task thread so isolated worktree subagents share one blackboard.
  const resolveTaskRootThreadId = Effect.fn("KnowledgeService.resolveTaskRootThreadId")(function* (
    threadId: ThreadId,
  ) {
    let current = threadId;
    const visited = new Set<string>([current]);
    for (let depth = 0; depth < 12; depth++) {
      const shell = yield* getThreadShellOrNull(current);
      if (!shell) break;
      const lineage = shell.lineage;
      if (lineage.relationshipToParent !== "subagent" || lineage.parentThreadId === null) {
        break;
      }
      if (visited.has(lineage.parentThreadId)) break;
      visited.add(lineage.parentThreadId);
      current = lineage.parentThreadId;
    }
    return current;
  });

  const resolveCallerContext: KnowledgeService["Service"]["resolveCallerContext"] = Effect.fn(
    "KnowledgeService.resolveCallerContext",
  )(function* (threadId) {
    const shell = yield* getThreadShellOrNull(threadId);
    return {
      projectId: shell?.projectId ?? null,
      modelName: shell?.modelSelection.model ?? null,
    };
  });

  const refreshScopeIndexFile = Effect.fn("KnowledgeService.refreshScopeIndexFile")(
    function* (input: {
      readonly scope: KnowledgeScope;
      readonly projectId: ProjectId | null;
      readonly threadId: ThreadId | null;
    }) {
      const rows = yield* (
        input.scope === "global"
          ? sql<KnowledgeEntryRow>`
            SELECT * FROM knowledge_entries
            WHERE scope = 'global'
            ORDER BY pinned DESC, updated_at DESC
          `
          : input.scope === "project"
            ? sql<KnowledgeEntryRow>`
              SELECT * FROM knowledge_entries
              WHERE scope = 'project' AND project_id = ${input.projectId}
              ORDER BY pinned DESC, updated_at DESC
            `
            : sql<KnowledgeEntryRow>`
              SELECT * FROM knowledge_entries
              WHERE scope = 'thread' AND thread_id = ${input.threadId}
              ORDER BY pinned DESC, updated_at DESC
            `
      ).pipe(Effect.mapError(mapSqlError("refreshScopeIndexFile")));

      const scopeDir = yield* resolveScopeDirectory(path, {
        knowledgeDir: config.knowledgeDir,
        scope: input.scope,
        projectId: input.projectId,
        threadId: input.threadId,
      });
      const scopeLabel =
        input.scope === "global"
          ? "global"
          : input.scope === "project"
            ? `project:${input.projectId ?? ""}`
            : `thread:${input.threadId ?? ""}`;
      const indexContent = renderScopeIndexMarkdown(scopeLabel, rows.map(rowToEntrySummary));
      yield* writeKnowledgeFile(fs, path, path.join(scopeDir, "INDEX.md"), indexContent);
    },
  );

  const loadEntryRow = Effect.fn("KnowledgeService.loadEntryRow")(function* (
    entryId: KnowledgeEntryId,
    operation: string,
  ) {
    const rows = yield* sql<KnowledgeEntryRow>`
      SELECT * FROM knowledge_entries WHERE id = ${entryId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError(operation)));
    const row = rows[0];
    if (!row) {
      return yield* new KnowledgeOperationError({
        operation,
        reason: "not_found",
        detail: `Knowledge entry '${entryId}' was not found.`,
      });
    }
    return row;
  });

  const readEntryContent = Effect.fn("KnowledgeService.readEntryContent")(function* (
    summary: KnowledgeEntrySummary,
  ) {
    if (summary.kind === "mounted-file" && summary.projectId && summary.mountedRelativePath) {
      const projectOpt = yield* projectService
        .getById(summary.projectId)
        .pipe(Effect.orElseSucceed(() => Option.none()));
      if (Option.isSome(projectOpt)) {
        const resolved = yield* resolveMountedWorkspaceFile(
          fs,
          path,
          projectOpt.value.workspaceRoot,
          summary.mountedRelativePath,
        ).pipe(Effect.option);
        if (Option.isSome(resolved)) {
          const liveContent = yield* fs
            .readFileString(resolved.value.absolutePath)
            .pipe(Effect.orElseSucceed(() => null as string | null));
          if (liveContent !== null) {
            return liveContent;
          }
        }
      }
    }
    const raw = yield* fs.readFileString(summary.filePath).pipe(Effect.orElseSucceed(() => ""));
    return stripFrontmatter(raw);
  });

  const loadEntryHistory = Effect.fn("KnowledgeService.loadEntryHistory")(function* (
    entryId: KnowledgeEntryId,
  ) {
    const rows = yield* sql<KnowledgeHistoryRow>`
      SELECT * FROM knowledge_history
      WHERE entry_id = ${entryId}
      ORDER BY created_at DESC
      LIMIT 30
    `.pipe(Effect.mapError(mapSqlError("loadEntryHistory")));
    return rows.map(rowToHistoryEntry);
  });

  const recordHistory = Effect.fn("KnowledgeService.recordHistory")(function* (input: {
    readonly entryId: KnowledgeEntryId;
    readonly scope: KnowledgeScope;
    readonly projectId: ProjectId | null;
    readonly threadId: ThreadId | null;
    readonly action: KnowledgeHistoryEntry["action"];
    readonly previousTitle: string | null;
    readonly previousSummary: string | null;
    readonly previousContent: string | null;
    readonly nextTitle: string;
    readonly nextSummary: string;
    readonly nextContent: string;
    readonly actor: KnowledgeActor;
    readonly sourceThreadId: ThreadId | null;
    readonly createdAt: string;
  }) {
    const historyId = KnowledgeHistoryId.make(yield* nextToken("kh"));
    yield* sql`
      INSERT INTO knowledge_history (
        id, entry_id, scope, project_id, thread_id, action,
        previous_title, previous_summary, previous_content,
        next_title, next_summary, next_content,
        actor_kind, actor_label, source_thread_id, created_at
      )
      VALUES (
        ${historyId}, ${input.entryId}, ${input.scope}, ${input.projectId}, ${input.threadId}, ${input.action},
        ${input.previousTitle}, ${input.previousSummary}, ${input.previousContent},
        ${input.nextTitle}, ${input.nextSummary}, ${input.nextContent},
        ${input.actor.kind}, ${input.actor.label}, ${input.sourceThreadId}, ${input.createdAt}
      )
    `.pipe(Effect.mapError(mapSqlError("recordHistory")));
    return historyId;
  });

  interface ResolvedWorkspace {
    readonly workspaceRoot: string;
    readonly realRoot: string;
  }

  const resolveWorkspaceContext = Effect.fn("KnowledgeService.resolveWorkspaceContext")(function* (
    projectId: ProjectId,
    workspaceByProject: Map<ProjectId, ResolvedWorkspace | null>,
  ): Effect.fn.Return<ResolvedWorkspace | null> {
    let resolved = workspaceByProject.get(projectId);
    if (resolved === undefined) {
      const projectOpt = yield* projectService
        .getById(projectId)
        .pipe(Effect.orElseSucceed(() => Option.none()));
      if (Option.isNone(projectOpt)) {
        resolved = null;
      } else {
        const workspaceRoot = projectOpt.value.workspaceRoot;
        const realRoot = yield* fs
          .realPath(workspaceRoot)
          .pipe(Effect.orElseSucceed(() => path.resolve(workspaceRoot)));
        resolved = { workspaceRoot, realRoot };
      }
      workspaceByProject.set(projectId, resolved);
    }
    return resolved;
  });

  const computeFileFingerprint = Effect.fn("KnowledgeService.computeFileFingerprint")(function* (
    absolutePath: string,
  ): Effect.fn.Return<SourceFileFingerprint | null> {
    const stat = yield* fs.stat(absolutePath).pipe(Effect.orElseSucceed(() => null));
    if (!stat || stat.type !== "File") return null;
    const sizeBytes = Number(stat.size);
    const mtimeMs = Option.isSome(stat.mtime) ? stat.mtime.value.getTime() : 0;
    if (sizeBytes > MAX_FINGERPRINT_FILE_BYTES) {
      const sha256 = NodeCrypto.createHash("sha256")
        .update(`oversized:${sizeBytes}:${mtimeMs}`)
        .digest("hex");
      return { sha256, mtimeMs, sizeBytes };
    }
    const bytes = yield* fs.readFile(absolutePath).pipe(Effect.orElseSucceed(() => null));
    if (!bytes) return null;
    const sha256 = NodeCrypto.createHash("sha256").update(bytes).digest("hex");
    return { sha256, mtimeMs, sizeBytes };
  });

  const captureSourceFileFingerprints = Effect.fn("KnowledgeService.captureSourceFileFingerprints")(
    function* (
      projectId: ProjectId | null,
      sourceFiles: readonly string[],
      workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>(),
    ): Effect.fn.Return<SourceFileFingerprintMap> {
      if (!projectId || sourceFiles.length === 0) return {};
      const workspace = yield* resolveWorkspaceContext(projectId, workspaceByProject);
      if (!workspace) return {};
      const fingerprints: SourceFileFingerprintMap = {};
      for (const rawFile of sourceFiles.slice(0, 20)) {
        const rel = normalizeWorkspaceRelPath(rawFile);
        if (!rel) continue;
        const resolved = yield* resolveWorkspaceFileWithinRoot(
          fs,
          path,
          workspace.workspaceRoot,
          rel,
          { operation: "fingerprintSourceFile", preResolvedRealRoot: workspace.realRoot },
        ).pipe(Effect.option);
        if (Option.isNone(resolved)) continue;
        const fp = yield* computeFileFingerprint(resolved.value.absolutePath);
        if (fp) {
          fingerprints[rel] = fp;
        }
      }
      return fingerprints;
    },
  );

  const computeStaleSourceFiles = Effect.fn("KnowledgeService.computeStaleSourceFiles")(function* (
    entry: KnowledgeEntrySummary,
    recordedFingerprintsRaw: string | undefined,
    workspaceByProject: Map<ProjectId, ResolvedWorkspace | null>,
  ) {
    if (
      entry.scope !== "project" ||
      entry.kind === "mounted-file" ||
      entry.projectId === null ||
      entry.sourceFiles.length === 0
    ) {
      return [] as string[];
    }
    const workspace = yield* resolveWorkspaceContext(entry.projectId, workspaceByProject);
    if (!workspace) return [] as string[];
    const updatedMs = Date.parse(entry.updatedAt);
    const recorded = parseFingerprintsJson(recordedFingerprintsRaw);
    const nextFingerprints: SourceFileFingerprintMap = { ...recorded };
    let fingerprintsDirty = false;

    const stale: string[] = [];
    for (const rawFile of entry.sourceFiles.slice(0, 20)) {
      const rel = normalizeWorkspaceRelPath(rawFile);
      if (!rel) continue;
      const resolved = yield* resolveWorkspaceFileWithinRoot(
        fs,
        path,
        workspace.workspaceRoot,
        rel,
        { operation: "checkStaleSourceFile", preResolvedRealRoot: workspace.realRoot },
      ).pipe(Effect.option);
      if (Option.isNone(resolved)) {
        stale.push(rel);
        continue;
      }
      const safePath = resolved.value.absolutePath;
      const stat = yield* fs.stat(safePath).pipe(Effect.orElseSucceed(() => null));
      if (!stat || stat.type !== "File") {
        stale.push(rel);
        continue;
      }
      const statSize = Number(stat.size);
      const statMtimeMs = Option.isSome(stat.mtime) ? stat.mtime.value.getTime() : 0;
      const previous = recorded[rel];

      if (previous) {
        if (Math.abs(statMtimeMs - previous.mtimeMs) <= 1 && statSize === previous.sizeBytes) {
          continue;
        }
        const current = yield* computeFileFingerprint(safePath);
        if (!current) {
          stale.push(rel);
          continue;
        }
        if (current.sha256 === previous.sha256) {
          // Content is unchanged (e.g. branch checkout touched mtime); refresh cached stat.
          nextFingerprints[rel] = current;
          fingerprintsDirty = true;
          continue;
        }
        stale.push(rel);
        continue;
      }

      if (Number.isFinite(updatedMs) && statMtimeMs > updatedMs + STALE_MTIME_GRACE_MS) {
        stale.push(rel);
        continue;
      }

      // Lazily record baseline fingerprint for pre-087 entries that are still fresh.
      const baseline = yield* computeFileFingerprint(safePath);
      if (baseline) {
        nextFingerprints[rel] = baseline;
        fingerprintsDirty = true;
      }
    }

    if (fingerprintsDirty) {
      yield* sql`
        UPDATE knowledge_entries
        SET source_file_fingerprints_json = ${encodeFingerprintsJson(nextFingerprints)}
        WHERE id = ${entry.id}
      `.pipe(Effect.ignore);
    }

    return stale;
  });

  const attachStaleSourceFiles = Effect.fn("KnowledgeService.attachStaleSourceFiles")(function* (
    items: readonly { readonly row: KnowledgeEntryRow; readonly entry: KnowledgeEntrySummary }[],
    workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>(),
  ) {
    return yield* Effect.forEach(
      items,
      Effect.fnUntraced(function* ({ row, entry }) {
        const stale = yield* computeStaleSourceFiles(
          entry,
          row.source_file_fingerprints_json,
          workspaceByProject,
        );
        return stale.length > 0 ? { ...entry, staleSourceFiles: stale } : entry;
      }),
    );
  });

  const resolveSearchableContent = Effect.fn("KnowledgeService.resolveSearchableContent")(
    function* (
      row: KnowledgeEntryRow,
      summary: KnowledgeEntrySummary,
      workspaceByProject: Map<ProjectId, ResolvedWorkspace | null>,
    ) {
      if (summary.kind === "mounted-file" && summary.projectId && summary.mountedRelativePath) {
        const workspace = yield* resolveWorkspaceContext(summary.projectId, workspaceByProject);
        if (workspace) {
          const resolved = yield* resolveWorkspaceFileWithinRoot(
            fs,
            path,
            workspace.workspaceRoot,
            summary.mountedRelativePath,
            { operation: "syncMountedKnowledge", preResolvedRealRoot: workspace.realRoot },
          ).pipe(Effect.option);
          if (Option.isSome(resolved)) {
            const stat = yield* fs
              .stat(resolved.value.absolutePath)
              .pipe(Effect.orElseSucceed(() => null));
            if (stat && stat.type === "File") {
              const sizeBytes = Number(stat.size);
              const mtimeMs = Option.isSome(stat.mtime) ? stat.mtime.value.getTime() : 0;
              const cached = mountedContentSyncCache.get(summary.id);
              if (
                cached &&
                row.content_text.length > 0 &&
                Math.abs(cached.mtimeMs - mtimeMs) <= 1 &&
                cached.sizeBytes === sizeBytes
              ) {
                return row.content_text;
              }
              const liveContent = yield* fs
                .readFileString(resolved.value.absolutePath)
                .pipe(Effect.orElseSucceed(() => null as string | null));
              if (liveContent !== null) {
                const indexed = toIndexedContentText(liveContent);
                mountedContentSyncCache.set(summary.id, { mtimeMs, sizeBytes });
                if (indexed !== row.content_text) {
                  yield* sql`
                    UPDATE knowledge_entries SET content_text = ${indexed} WHERE id = ${summary.id}
                  `.pipe(Effect.ignore);
                }
                return indexed;
              }
            }
          }
        }
      }

      if (row.content_text.length > 0) {
        return row.content_text;
      }

      const raw = yield* fs.readFileString(summary.filePath).pipe(Effect.orElseSucceed(() => ""));
      const indexed = toIndexedContentText(raw);
      if (indexed.length > 0) {
        yield* sql`
          UPDATE knowledge_entries SET content_text = ${indexed} WHERE id = ${summary.id}
        `.pipe(Effect.ignore);
      }
      return indexed;
    },
  );

  const loadScopedRows = Effect.fn("KnowledgeService.loadScopedRows")(function* (input: {
    readonly scopeFilter: "all" | KnowledgeScope;
    readonly projectId: ProjectId | null;
    readonly resolvedRootThreadId: ThreadId | null;
    readonly operation: string;
    readonly rowCap?: number;
  }) {
    const cap = input.rowCap ?? MAX_SCOPED_RETRIEVAL_ROWS;
    if (input.scopeFilter === "global") {
      return yield* sql<KnowledgeEntryRow>`
        SELECT * FROM knowledge_entries
        WHERE scope = 'global'
        ORDER BY pinned DESC, updated_at DESC
        LIMIT ${cap}
      `.pipe(Effect.mapError(mapSqlError(input.operation)));
    }
    if (input.scopeFilter === "project") {
      return yield* (
        input.projectId === null
          ? sql<KnowledgeEntryRow>`
              SELECT * FROM knowledge_entries
              WHERE scope = 'project'
              ORDER BY pinned DESC, updated_at DESC
              LIMIT ${cap}
            `
          : sql<KnowledgeEntryRow>`
              SELECT * FROM knowledge_entries
              WHERE scope = 'project' AND project_id = ${input.projectId}
              ORDER BY pinned DESC, updated_at DESC
              LIMIT ${cap}
            `
      ).pipe(Effect.mapError(mapSqlError(input.operation)));
    }
    if (input.scopeFilter === "thread") {
      if (input.resolvedRootThreadId === null) return [] as KnowledgeEntryRow[];
      return yield* sql<KnowledgeEntryRow>`
        SELECT * FROM knowledge_entries
        WHERE scope = 'thread' AND thread_id = ${input.resolvedRootThreadId}
        ORDER BY pinned DESC, updated_at DESC
        LIMIT ${cap}
      `.pipe(Effect.mapError(mapSqlError(input.operation)));
    }
    return yield* sql<KnowledgeEntryRow>`
      SELECT * FROM knowledge_entries
      WHERE scope = 'global'
         OR (scope = 'project' AND (${input.projectId} IS NULL OR project_id = ${input.projectId}))
         OR (scope = 'thread' AND ${input.resolvedRootThreadId} IS NOT NULL AND thread_id = ${input.resolvedRootThreadId})
      ORDER BY pinned DESC, updated_at DESC
      LIMIT ${cap}
    `.pipe(Effect.mapError(mapSqlError(input.operation)));
  });

  const read: KnowledgeService["Service"]["read"] = Effect.fn("KnowledgeService.read")(
    function* (input, callerThreadId) {
      const row = yield* loadEntryRow(input.entryId, "read");
      const [summary] = yield* attachStaleSourceFiles([{ row, entry: rowToEntrySummary(row) }]);
      const resolvedSummary = summary!;
      if (
        callerThreadId &&
        ((resolvedSummary.scope === "thread" &&
          resolvedSummary.threadId !== (yield* resolveTaskRootThreadId(callerThreadId))) ||
          (resolvedSummary.scope === "project" &&
            resolvedSummary.projectId !== (yield* resolveCallerContext(callerThreadId)).projectId))
      )
        return yield* new KnowledgeOperationError({ operation: "read", reason: "forbidden" });
      const revision = input.historyId
        ? (yield* sql<KnowledgeHistoryRow>`SELECT * FROM knowledge_history WHERE entry_id=${input.entryId} AND id=${input.historyId}`.pipe(
            Effect.mapError(mapSqlError("read")),
          ))[0]
        : undefined;
      if (input.historyId && !revision)
        return yield* new KnowledgeOperationError({
          operation: "read",
          reason: "not_found",
          detail: "提交时的黑板版本不可用。",
        });
      const fullContent = revision?.next_content ?? (yield* readEntryContent(resolvedSummary));
      const content =
        input.maxChars !== undefined && input.maxChars > 0 && fullContent.length > input.maxChars
          ? `${fullContent.slice(0, input.maxChars)}\n\n...(truncated, total ${fullContent.length} chars)`
          : fullContent;
      const history = revision
        ? [rowToHistoryEntry(revision)]
        : yield* loadEntryHistory(resolvedSummary.id);
      return {
        ...resolvedSummary,
        ...(revision ? { title: revision.next_title, summary: revision.next_summary } : {}),
        content,
        history,
      };
    },
  );

  const normalizeScopeTarget = Effect.fn("KnowledgeService.normalizeScopeTarget")(
    function* (input: {
      readonly scope: KnowledgeScope;
      readonly projectId?: ProjectId | null | undefined;
      readonly threadId?: ThreadId | null | undefined;
      readonly operation: string;
    }) {
      if (input.scope === "global") {
        return { projectId: null as ProjectId | null, threadId: null as ThreadId | null };
      }
      if (input.scope === "project") {
        if (!input.projectId) {
          return yield* new KnowledgeOperationError({
            operation: input.operation,
            reason: "invalid_scope",
            detail: "projectId is required for project knowledge.",
          });
        }
        return { projectId: input.projectId, threadId: null as ThreadId | null };
      }
      if (!input.threadId) {
        return yield* new KnowledgeOperationError({
          operation: input.operation,
          reason: "invalid_scope",
          detail: "threadId is required for thread knowledge.",
        });
      }
      const rootThreadId = yield* resolveTaskRootThreadId(input.threadId);
      let projectId: ProjectId | null = input.projectId ?? null;
      if (!projectId) {
        const shell = yield* getThreadShellOrNull(rootThreadId);
        if (shell) {
          projectId = shell.projectId;
        }
      }
      return { projectId, threadId: rootThreadId };
    },
  );

  const writeEntryInternal = Effect.fn("KnowledgeService.writeEntryInternal")(function* (input: {
    readonly entryId?: KnowledgeEntryId | undefined;
    readonly scope: KnowledgeScope;
    readonly projectId: ProjectId | null;
    readonly threadId: ThreadId | null;
    readonly title: string;
    readonly summary: string;
    readonly content: string;
    readonly kind: KnowledgeEntryKind;
    readonly mountedRelativePath: string | null;
    readonly attachmentName: string | null;
    readonly attachmentMimeType: string | null;
    readonly attachmentSizeBytes: number | null;
    readonly tags: readonly string[];
    readonly pinned: boolean;
    readonly actor: KnowledgeActor;
    readonly sourceThreadId: ThreadId | null;
    readonly sourceFiles: readonly string[];
    readonly historyAction: KnowledgeHistoryEntry["action"];
    readonly indexedContent?: string;
  }) {
    const timestamp = yield* nowIso;
    const existingRow =
      input.entryId !== undefined
        ? (yield* sql<KnowledgeEntryRow>`
            SELECT * FROM knowledge_entries WHERE id = ${input.entryId} LIMIT 1
          `.pipe(Effect.mapError(mapSqlError("upsert"))))[0]
        : undefined;

    const existingSummary = existingRow ? rowToEntrySummary(existingRow) : null;
    const previousContent = existingSummary ? yield* readEntryContent(existingSummary) : null;
    const entryId = existingSummary
      ? existingSummary.id
      : (input.entryId ?? KnowledgeEntryId.make(yield* nextToken("kn")));
    const scope = existingSummary ? existingSummary.scope : input.scope;
    const projectId = existingSummary ? existingSummary.projectId : input.projectId;
    const threadId = existingSummary ? existingSummary.threadId : input.threadId;
    const createdAt = existingSummary ? existingSummary.createdAt : timestamp;
    const normalizedTags = normalizeTags(input.tags);
    const normalizedSourceFiles = normalizeSourceFilePaths(input.sourceFiles);
    const computedSummary = input.summary.trim() || extractQuickSummary(input.title, input.content);

    const filePath = existingSummary
      ? existingSummary.filePath
      : yield* resolveEntryFilePath(path, {
          knowledgeDir: config.knowledgeDir,
          scope,
          projectId,
          threadId,
          entryId,
        });

    const resolvedSourceFiles =
      normalizedSourceFiles.length > 0
        ? normalizedSourceFiles
        : normalizeSourceFilePaths(existingSummary?.sourceFiles);

    const summaryRecord: Omit<KnowledgeEntrySummary, "filePath"> = {
      id: entryId,
      scope,
      projectId,
      threadId,
      title: input.title.trim(),
      summary: computedSummary,
      kind: input.kind,
      mountedRelativePath: input.mountedRelativePath,
      attachmentName: input.attachmentName,
      attachmentMimeType: input.attachmentMimeType,
      attachmentSizeBytes: input.attachmentSizeBytes,
      tags: normalizedTags,
      pinned: input.pinned,
      authorKind: input.actor.kind,
      authorLabel: input.actor.label,
      sourceThreadId: input.sourceThreadId ?? existingSummary?.sourceThreadId ?? null,
      sourceFiles: resolvedSourceFiles,
      createdAt,
      updatedAt: timestamp,
    };

    const markdown = renderKnowledgeMarkdownFile(summaryRecord, input.content);
    yield* writeKnowledgeFile(fs, path, filePath, markdown);

    const tagsJson = encodeStringArrayJson(summaryRecord.tags);
    const sourceFilesJson = encodeStringArrayJson(summaryRecord.sourceFiles);
    const indexedContentText = toIndexedContentText(input.indexedContent ?? input.content);
    const fingerprints =
      scope === "project" && input.kind !== "mounted-file" && resolvedSourceFiles.length > 0
        ? yield* captureSourceFileFingerprints(projectId, resolvedSourceFiles)
        : {};
    const fingerprintsJson = encodeFingerprintsJson(fingerprints);

    if (existingSummary) {
      yield* sql`
        UPDATE knowledge_entries
        SET title = ${summaryRecord.title},
            summary = ${summaryRecord.summary},
            kind = ${summaryRecord.kind},
            mounted_relative_path = ${summaryRecord.mountedRelativePath},
            attachment_name = ${summaryRecord.attachmentName},
            attachment_mime_type = ${summaryRecord.attachmentMimeType},
            attachment_size_bytes = ${summaryRecord.attachmentSizeBytes},
            tags_json = ${tagsJson},
            pinned = ${summaryRecord.pinned ? 1 : 0},
            author_kind = ${summaryRecord.authorKind},
            author_label = ${summaryRecord.authorLabel},
            source_thread_id = ${summaryRecord.sourceThreadId},
            source_files_json = ${sourceFilesJson},
            content_text = ${indexedContentText},
            source_file_fingerprints_json = ${fingerprintsJson},
            updated_at = ${timestamp}
        WHERE id = ${entryId}
      `.pipe(Effect.mapError(mapSqlError("upsert")));
    } else {
      yield* sql`
        INSERT INTO knowledge_entries (
          id, scope, project_id, thread_id, title, summary, kind,
          mounted_relative_path, attachment_name, attachment_mime_type, attachment_size_bytes,
          tags_json, pinned, author_kind, author_label, source_thread_id, source_files_json,
          content_text, source_file_fingerprints_json,
          file_path, created_at, updated_at
        )
        VALUES (
          ${entryId}, ${scope}, ${projectId}, ${threadId}, ${summaryRecord.title}, ${summaryRecord.summary}, ${summaryRecord.kind},
          ${summaryRecord.mountedRelativePath}, ${summaryRecord.attachmentName}, ${summaryRecord.attachmentMimeType}, ${summaryRecord.attachmentSizeBytes},
          ${tagsJson}, ${summaryRecord.pinned ? 1 : 0}, ${summaryRecord.authorKind}, ${summaryRecord.authorLabel}, ${summaryRecord.sourceThreadId}, ${sourceFilesJson},
          ${indexedContentText}, ${fingerprintsJson},
          ${filePath}, ${createdAt}, ${timestamp}
        )
      `.pipe(Effect.mapError(mapSqlError("upsert")));
    }

    const historyId = yield* recordHistory({
      entryId,
      scope,
      projectId,
      threadId,
      action: input.historyAction,
      previousTitle: existingSummary?.title ?? null,
      previousSummary: existingSummary?.summary ?? null,
      previousContent,
      nextTitle: summaryRecord.title,
      nextSummary: summaryRecord.summary,
      nextContent: input.content,
      actor: input.actor,
      sourceThreadId: summaryRecord.sourceThreadId,
      createdAt: timestamp,
    });

    yield* refreshScopeIndexFile({ scope, projectId, threadId });
    const detail = yield* read({ entryId });
    return { detail, historyId };
  });

  const ensureAutoMountedProjectDocs = Effect.fn("KnowledgeService.ensureAutoMountedProjectDocs")(
    function* (projectId: ProjectId) {
      const projectOpt = yield* projectService
        .getById(projectId)
        .pipe(Effect.orElseSucceed(() => Option.none()));
      if (Option.isNone(projectOpt)) return;
      const workspaceRoot = projectOpt.value.workspaceRoot;

      for (const candidate of AUTO_MOUNT_PROJECT_DOC_CANDIDATES) {
        const dismissKey = `${projectId}:${candidate}`;
        if (dismissedAutoMountKeys.has(dismissKey)) continue;

        const existingRows = yield* sql<{ readonly id: string }>`
          SELECT id FROM knowledge_entries
          WHERE scope = 'project'
            AND project_id = ${projectId}
            AND mounted_relative_path = ${candidate}
          LIMIT 1
        `.pipe(Effect.orElseSucceed(() => []));
        if (existingRows.length > 0) continue;

        const priorHistory = yield* sql<{ readonly id: string }>`
          SELECT id FROM knowledge_history
          WHERE scope = 'project'
            AND project_id = ${projectId}
            AND next_title = ${candidate}
          LIMIT 1
        `.pipe(Effect.orElseSucceed(() => []));
        if (priorHistory.length > 0) {
          dismissedAutoMountKeys.add(dismissKey);
          continue;
        }

        const candidatePath = path.join(workspaceRoot, candidate);
        const stat = yield* fs.stat(candidatePath).pipe(Effect.orElseSucceed(() => null));
        if (!stat || stat.type !== "File") continue;

        const liveContent = yield* fs
          .readFileString(candidatePath)
          .pipe(Effect.orElseSucceed(() => null as string | null));
        if (liveContent === null || liveContent.trim().length === 0) continue;

        yield* writeEntryInternal({
          scope: "project",
          projectId,
          threadId: null,
          title: candidate,
          summary: extractQuickSummary(candidate, liveContent),
          content: `> 系统自动挂载项目规范文档：\`${candidate}\`（读取时自动同步工作区最新版本）\n`,
          kind: "mounted-file",
          mountedRelativePath: candidate,
          attachmentName: null,
          attachmentMimeType: null,
          attachmentSizeBytes: null,
          tags: ["mounted", "project-rules"],
          pinned: true,
          actor: SYSTEM_AUTO_MOUNT_ACTOR,
          sourceThreadId: null,
          sourceFiles: [candidate],
          historyAction: "create",
          indexedContent: liveContent,
        }).pipe(Effect.ignore);
      }
    },
  );

  const list: KnowledgeService["Service"]["list"] = Effect.fn("KnowledgeService.list")(
    function* (input) {
      const scopeFilter = input.scope ?? "all";
      const resolvedRootThreadId = input.threadId
        ? yield* resolveTaskRootThreadId(input.threadId)
        : null;

      let projectId: ProjectId | null = input.projectId ?? null;
      if (!projectId && resolvedRootThreadId) {
        const shell = yield* getThreadShellOrNull(resolvedRootThreadId);
        if (shell) {
          projectId = shell.projectId;
        }
      }

      if (projectId && (scopeFilter === "all" || scopeFilter === "project")) {
        yield* ensureAutoMountedProjectDocs(projectId);
      }

      const limit = input.limit && input.limit > 0 ? input.limit : DEFAULT_LIST_LIMIT;
      const query = input.query?.trim() ?? "";
      const paths = normalizeSourceFilePaths(input.paths);
      const useRetrieval = query.length > 0 || paths.length > 0;
      const workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>();

      const rows = yield* loadScopedRows({
        scopeFilter,
        projectId,
        resolvedRootThreadId,
        operation: "list",
        rowCap: useRetrieval
          ? MAX_SCOPED_RETRIEVAL_ROWS
          : Math.min(limit, MAX_SCOPED_RETRIEVAL_ROWS),
      });

      let entries: KnowledgeEntrySummary[];
      if (!useRetrieval) {
        const mapped = rows.slice(0, limit).map((row) => ({
          row,
          entry: rowToEntrySummary(row),
        }));
        entries = yield* attachStaleSourceFiles(mapped, workspaceByProject);
      } else {
        const rowById = new Map<string, KnowledgeEntryRow>();
        const searchableDocs: SearchableKnowledgeDocument[] = yield* Effect.forEach(
          rows,
          Effect.fnUntraced(function* (row) {
            const entry = rowToEntrySummary(row);
            rowById.set(entry.id, row);
            const contentText = yield* resolveSearchableContent(row, entry, workspaceByProject);
            return { entry, contentText };
          }),
        );

        const ranked = rankKnowledgeDocuments(searchableDocs, {
          query,
          paths,
          requireMatch: true,
        }).slice(0, limit);

        const withStale = yield* attachStaleSourceFiles(
          ranked.map((item) => ({
            row: rowById.get(item.entry.id)!,
            entry: item.entry,
          })),
          workspaceByProject,
        );

        entries = withStale.map((entry, idx) => {
          const hit = ranked[idx]!;
          return {
            ...entry,
            ...(hit.matchSnippet ? { matchSnippet: hit.matchSnippet } : {}),
            ...(hit.score > 0 ? { relevanceScore: hit.score } : {}),
          };
        });
      }

      const pendingRows = yield* sql<{ readonly count: number }>`
      SELECT COUNT(*) as count FROM knowledge_proposals
      WHERE status = 'pending'
        AND (
          target_scope = 'global'
          OR (${projectId} IS NULL)
          OR (target_scope = 'project' AND target_project_id = ${projectId})
        )
    `.pipe(Effect.mapError(mapSqlError("list")));

      return {
        entries,
        pendingProposalCount: Number(pendingRows[0]?.count ?? 0),
        resolvedRootThreadId,
      };
    },
  );

  const upsert: KnowledgeService["Service"]["upsert"] = Effect.fn("KnowledgeService.upsert")(
    function* (input, actor = USER_ACTOR) {
      const target = yield* normalizeScopeTarget({
        scope: input.scope,
        projectId: input.projectId,
        threadId: input.threadId,
        operation: "upsert",
      });
      const existing =
        input.entryId !== undefined
          ? (yield* sql<KnowledgeEntryRow>`
              SELECT * FROM knowledge_entries WHERE id = ${input.entryId} LIMIT 1
            `.pipe(Effect.mapError(mapSqlError("upsert"))))[0]
          : undefined;
      if (
        existing &&
        (existing.scope !== input.scope ||
          existing.thread_id !== target.threadId ||
          existing.project_id !== target.projectId)
      )
        return yield* new KnowledgeOperationError({
          operation: "upsert",
          reason: "forbidden",
          detail: "知识条目不属于本次写入范围。",
        });
      const result = yield* writeEntryInternal({
        entryId: input.entryId,
        scope: input.scope,
        projectId: target.projectId,
        threadId: target.threadId,
        title: input.title,
        summary: input.summary ?? "",
        content: input.content,
        kind: existing?.kind ?? "markdown",
        mountedRelativePath: existing?.mounted_relative_path ?? null,
        attachmentName: existing?.attachment_name ?? null,
        attachmentMimeType: existing?.attachment_mime_type ?? null,
        attachmentSizeBytes: existing?.attachment_size_bytes ?? null,
        tags: input.tags ?? (existing ? parseJsonStringArray(existing.tags_json) : []),
        pinned: input.pinned ?? (existing ? existing.pinned !== 0 : false),
        actor,
        sourceThreadId:
          input.sourceThreadId ??
          (existing?.source_thread_id ? ThreadId.make(existing.source_thread_id) : null) ??
          (input.scope === "thread" ? target.threadId : null),
        sourceFiles:
          input.sourceFiles ?? (existing ? parseJsonStringArray(existing.source_files_json) : []),
        historyAction: existing ? "update" : "create",
      });
      return result.detail;
    },
  );

  const uploadFile: KnowledgeService["Service"]["uploadFile"] = Effect.fn(
    "KnowledgeService.uploadFile",
  )(function* (input, actor = USER_ACTOR) {
    const target = yield* normalizeScopeTarget({
      scope: input.scope,
      projectId: input.projectId,
      threadId: input.threadId,
      operation: "uploadFile",
    });

    const trimmedBase64 = input.contentBase64.replace(/^data:[^;]+;base64,/, "").trim();
    const bytes = Buffer.from(trimmedBase64, "base64");
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_UPLOAD_BYTES) {
      return yield* new KnowledgeOperationError({
        operation: "uploadFile",
        reason: "invalid_input",
        detail: `Uploaded file size must be between 1 byte and ${MAX_UPLOAD_BYTES} bytes.`,
      });
    }

    const safeFileName = sanitizeAttachmentFileName(input.fileName);
    const extracted = extractUploadedKnowledge({
      fileName: safeFileName,
      mimeType: input.mimeType,
      bytes,
      providedTitle: input.title,
      providedSummary: input.summary,
    });

    const entryId = KnowledgeEntryId.make(yield* nextToken("kn"));
    if (extracted.keepAttachment) {
      const attachmentPath = yield* resolveAttachmentFilePath(path, {
        knowledgeDir: config.knowledgeDir,
        scope: input.scope,
        projectId: target.projectId,
        threadId: target.threadId,
        entryId,
        fileName: safeFileName,
      });
      yield* writeAttachmentBytes(fs, path, attachmentPath, bytes);
    }

    const result = yield* writeEntryInternal({
      entryId,
      scope: input.scope,
      projectId: target.projectId,
      threadId: target.threadId,
      title: extracted.title,
      summary: extracted.summary,
      content: extracted.content,
      kind: extracted.kind,
      mountedRelativePath: null,
      attachmentName: extracted.keepAttachment ? safeFileName : null,
      attachmentMimeType: extracted.keepAttachment ? extracted.mimeType : null,
      attachmentSizeBytes: extracted.keepAttachment ? bytes.byteLength : null,
      tags: input.tags ?? [],
      pinned: false,
      actor,
      sourceThreadId: input.scope === "thread" ? target.threadId : null,
      sourceFiles: [],
      historyAction: "create",
    });
    return result.detail;
  });

  const readAttachment: KnowledgeService["Service"]["readAttachment"] = Effect.fn(
    "KnowledgeService.readAttachment",
  )(function* (input) {
    const row = yield* loadEntryRow(input.entryId, "readAttachment");
    const summary = rowToEntrySummary(row);
    if (!summary.attachmentName) {
      return yield* new KnowledgeOperationError({
        operation: "readAttachment",
        reason: "not_found",
        detail: "This knowledge entry has no binary attachment.",
      });
    }
    const attachmentPath = yield* resolveAttachmentFilePath(path, {
      knowledgeDir: config.knowledgeDir,
      scope: summary.scope,
      projectId: summary.projectId,
      threadId: summary.threadId,
      entryId: summary.id,
      fileName: summary.attachmentName,
    });
    const bytes = yield* fs.readFile(attachmentPath).pipe(
      Effect.mapError(
        (cause) =>
          new KnowledgeOperationError({
            operation: "readAttachment",
            reason: "not_found",
            detail: "Attachment file could not be read.",
            cause,
          }),
      ),
    );
    return {
      entryId: summary.id,
      fileName: summary.attachmentName,
      mimeType: summary.attachmentMimeType ?? "application/octet-stream",
      sizeBytes: bytes.byteLength,
      contentBase64: Buffer.from(bytes).toString("base64"),
    };
  });

  const mountProjectFile: KnowledgeService["Service"]["mountProjectFile"] = Effect.fn(
    "KnowledgeService.mountProjectFile",
  )(function* (input, actor = USER_ACTOR) {
    const projectOpt = yield* projectService
      .getById(input.projectId)
      .pipe(Effect.mapError(mapSqlError("mountProjectFile")));
    if (Option.isNone(projectOpt)) {
      return yield* new KnowledgeOperationError({
        operation: "mountProjectFile",
        reason: "not_found",
        detail: `Project '${input.projectId}' was not found.`,
      });
    }
    const resolved = yield* resolveMountedWorkspaceFile(
      fs,
      path,
      projectOpt.value.workspaceRoot,
      input.relativePath,
    );
    const liveContent = yield* fs.readFileString(resolved.absolutePath).pipe(
      Effect.mapError(
        (cause) =>
          new KnowledgeOperationError({
            operation: "mountProjectFile",
            reason: "io_error",
            detail: "Could not read mounted workspace file.",
            cause,
          }),
      ),
    );
    const fileName = path.basename(resolved.normalizedRelativePath);
    const title = input.title?.trim() || fileName;
    const summary = input.summary?.trim() || extractQuickSummary(title, liveContent);
    const existingRows = yield* sql<KnowledgeEntryRow>`
      SELECT * FROM knowledge_entries
      WHERE scope = 'project'
        AND project_id = ${input.projectId}
        AND mounted_relative_path = ${resolved.normalizedRelativePath}
      LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("mountProjectFile")));

    const existing = existingRows[0];
    const result = yield* writeEntryInternal({
      entryId: existing ? KnowledgeEntryId.make(existing.id) : undefined,
      scope: "project",
      projectId: input.projectId,
      threadId: null,
      title,
      summary,
      content: `> 已挂载项目文件：\`${resolved.normalizedRelativePath}\`（读取时自动同步工作区最新版本）\n`,
      kind: "mounted-file",
      mountedRelativePath: resolved.normalizedRelativePath,
      attachmentName: null,
      attachmentMimeType: null,
      attachmentSizeBytes: null,
      tags: input.tags ?? ["mounted"],
      pinned: existing ? existing.pinned !== 0 : false,
      actor,
      sourceThreadId: null,
      sourceFiles: [resolved.normalizedRelativePath],
      historyAction: existing ? "update" : "create",
      indexedContent: liveContent,
    });
    return result.detail;
  });

  const remove: KnowledgeService["Service"]["delete"] = Effect.fn("KnowledgeService.delete")(
    function* (input, options) {
      const row = yield* loadEntryRow(input.entryId, "delete");
      const summary = rowToEntrySummary(row);
      if (options?.restrictToThreadId) {
        const callerRoot = yield* resolveTaskRootThreadId(options.restrictToThreadId);
        if (summary.scope !== "thread" || summary.threadId !== callerRoot) {
          return yield* new KnowledgeOperationError({
            operation: "delete",
            reason: "forbidden",
            detail: "Agents can only delete entries in their current thread blackboard.",
          });
        }
      }
      if (summary.scope === "project" && summary.projectId && summary.mountedRelativePath) {
        dismissedAutoMountKeys.add(`${summary.projectId}:${summary.mountedRelativePath}`);
      }
      yield* sql`DELETE FROM knowledge_entries WHERE id = ${summary.id}`.pipe(
        Effect.mapError(mapSqlError("delete")),
      );
      yield* fs.remove(summary.filePath, { force: true }).pipe(Effect.ignore);
      if (summary.attachmentName) {
        const attachmentPath = yield* resolveAttachmentFilePath(path, {
          knowledgeDir: config.knowledgeDir,
          scope: summary.scope,
          projectId: summary.projectId,
          threadId: summary.threadId,
          entryId: summary.id,
          fileName: summary.attachmentName,
        });
        yield* fs
          .remove(path.dirname(attachmentPath), { recursive: true, force: true })
          .pipe(Effect.ignore);
      }
      yield* refreshScopeIndexFile({
        scope: summary.scope,
        projectId: summary.projectId,
        threadId: summary.threadId,
      });
      return { deleted: true, entryId: summary.id };
    },
  );

  const hydrateProposal = Effect.fn("KnowledgeService.hydrateProposal")(function* (
    row: KnowledgeProposalRow,
  ): Effect.fn.Return<KnowledgeProposal, KnowledgeOperationError> {
    let targetEntryTitle: string | null = null;
    let targetEntryCurrentContent: string | null = null;
    if (row.target_entry_id) {
      const targetRows = yield* sql<KnowledgeEntryRow>`
        SELECT * FROM knowledge_entries WHERE id = ${row.target_entry_id} LIMIT 1
      `.pipe(Effect.mapError(mapSqlError("hydrateProposal")));
      if (targetRows[0]) {
        const targetSummary = rowToEntrySummary(targetRows[0]);
        targetEntryTitle = targetSummary.title;
        targetEntryCurrentContent = yield* readEntryContent(targetSummary);
      }
    }
    return {
      id: KnowledgeProposalId.make(row.id),
      targetScope: row.target_scope,
      targetProjectId: row.target_project_id ? ProjectId.make(row.target_project_id) : null,
      mode: row.mode,
      targetEntryId: row.target_entry_id ? KnowledgeEntryId.make(row.target_entry_id) : null,
      targetEntryTitle,
      targetEntryCurrentContent,
      sourceThreadId: row.source_thread_id ? ThreadId.make(row.source_thread_id) : null,
      sourceEntryId: row.source_entry_id ? KnowledgeEntryId.make(row.source_entry_id) : null,
      title: row.title,
      summary: row.summary,
      content: row.content,
      tags: parseJsonStringArray(row.tags_json),
      sourceFiles: parseJsonStringArray(row.source_files_json),
      rationale: row.rationale,
      authorKind: row.author_kind,
      authorLabel: row.author_label,
      status: row.status,
      appliedEntryId: row.applied_entry_id ? KnowledgeEntryId.make(row.applied_entry_id) : null,
      appliedHistoryId: row.applied_history_id
        ? KnowledgeHistoryId.make(row.applied_history_id)
        : null,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
    };
  });

  const listProposals: KnowledgeService["Service"]["listProposals"] = Effect.fn(
    "KnowledgeService.listProposals",
  )(function* (input) {
    const scopeFilter = input.targetScope ?? "all";
    const statusFilter = input.status ?? "all";
    const rows = yield* sql<KnowledgeProposalRow>`
      SELECT * FROM knowledge_proposals
      ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 100
    `.pipe(Effect.mapError(mapSqlError("listProposals")));

    const filtered = rows.filter((row) => {
      if (scopeFilter !== "all" && row.target_scope !== scopeFilter) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (
        input.projectId &&
        row.target_scope === "project" &&
        row.target_project_id !== input.projectId
      ) {
        return false;
      }
      if (input.sourceThreadId && row.source_thread_id !== input.sourceThreadId) return false;
      return true;
    });

    const proposals = yield* Effect.forEach(filtered, hydrateProposal);
    return { proposals };
  });

  const assertTargetEntryMatchesScope = Effect.fn("KnowledgeService.assertTargetEntryMatchesScope")(
    function* (
      targetRow: KnowledgeEntryRow,
      expectedScope: KnowledgePromoteTargetScope,
      expectedProjectId: ProjectId | null,
      operation: string,
    ) {
      if (
        targetRow.scope !== expectedScope ||
        (expectedScope === "project" && targetRow.project_id !== expectedProjectId) ||
        (expectedScope === "global" && targetRow.project_id !== null)
      ) {
        return yield* new KnowledgeOperationError({
          operation,
          reason: "forbidden",
          detail: "Target knowledge entry does not belong to the requested scope or project.",
        });
      }
      if (targetRow.kind === "mounted-file") {
        return yield* new KnowledgeOperationError({
          operation,
          reason: "forbidden",
          detail:
            "Mounted workspace files are live-synced and cannot be overwritten via promotion.",
        });
      }
      return targetRow;
    },
  );

  const proposePromote: KnowledgeService["Service"]["proposePromote"] = Effect.fn(
    "KnowledgeService.proposePromote",
  )(function* (input, actor = USER_ACTOR, options) {
    const sourceRootThreadId = input.sourceThreadId
      ? yield* resolveTaskRootThreadId(input.sourceThreadId)
      : null;

    let targetProjectId: ProjectId | null =
      input.targetScope === "global" ? null : (input.targetProjectId ?? null);

    if (sourceRootThreadId && input.targetScope === "project") {
      const shell = yield* getThreadShellOrNull(sourceRootThreadId);
      if (shell) {
        if (actor.kind === "agent" && targetProjectId && targetProjectId !== shell.projectId) {
          return yield* new KnowledgeOperationError({
            operation: "proposePromote",
            reason: "forbidden",
            detail: "Agents can only promote project knowledge into their own project.",
          });
        }
        if (!targetProjectId) {
          targetProjectId = shell.projectId;
        }
      }
    }

    if (input.targetScope === "project" && !targetProjectId) {
      return yield* new KnowledgeOperationError({
        operation: "proposePromote",
        reason: "invalid_scope",
        detail: "targetProjectId is required when promoting to project scope.",
      });
    }

    let resolvedTargetEntryId: KnowledgeEntryId | null = input.targetEntryId ?? null;
    let targetEntryRow: KnowledgeEntryRow | null = null;
    if (input.mode === "update") {
      if (!resolvedTargetEntryId) {
        return yield* new KnowledgeOperationError({
          operation: "proposePromote",
          reason: "invalid_input",
          detail: "targetEntryId is required when mode is 'update'.",
        });
      }
      const loadedTarget = yield* loadEntryRow(resolvedTargetEntryId, "proposePromote");
      targetEntryRow = yield* assertTargetEntryMatchesScope(
        loadedTarget,
        input.targetScope,
        targetProjectId,
        "proposePromote",
      );
    } else {
      resolvedTargetEntryId = null;
    }

    const timestamp = yield* nowIso;
    const proposalId = KnowledgeProposalId.make(yield* nextToken("kp"));
    const summaryText = input.summary?.trim() || extractQuickSummary(input.title, input.content);
    const tags = normalizeTags(input.tags);
    const sourceFiles = normalizeTags(input.sourceFiles);
    const rationale = input.rationale?.trim() ?? "";

    const settings = yield* serverSettings.getSettings.pipe(
      Effect.orElseSucceed(() => ({ knowledgeAutoApprovePromote: false })),
    );
    const shouldAutoApprove =
      options?.forcePending !== true && settings.knowledgeAutoApprovePromote === true;

    let status: KnowledgeProposalStatus = "pending";
    let appliedEntryId: KnowledgeEntryId | null = null;
    let appliedHistoryId: KnowledgeHistoryId | null = null;
    let reviewedAt: string | null = null;

    if (shouldAutoApprove) {
      const applied = yield* writeEntryInternal({
        entryId: resolvedTargetEntryId ?? undefined,
        scope: input.targetScope,
        projectId: targetProjectId,
        threadId: null,
        title: input.title,
        summary: summaryText,
        content: input.content,
        kind: targetEntryRow?.kind ?? "markdown",
        mountedRelativePath: targetEntryRow?.mounted_relative_path ?? null,
        attachmentName: targetEntryRow?.attachment_name ?? null,
        attachmentMimeType: targetEntryRow?.attachment_mime_type ?? null,
        attachmentSizeBytes: targetEntryRow?.attachment_size_bytes ?? null,
        tags:
          tags.length > 0
            ? tags
            : targetEntryRow
              ? parseJsonStringArray(targetEntryRow.tags_json)
              : [],
        pinned: targetEntryRow ? targetEntryRow.pinned !== 0 : false,
        actor,
        sourceThreadId: sourceRootThreadId,
        sourceFiles,
        historyAction: "auto-promote",
      });
      status = "auto-approved";
      appliedEntryId = applied.detail.id;
      appliedHistoryId = applied.historyId;
      reviewedAt = timestamp;
    }

    const tagsJson = encodeStringArrayJson(tags);
    const sourceFilesJson = encodeStringArrayJson(sourceFiles);
    const trimmedTitle = input.title.trim();

    if (options?.deduplicatePending === true && status === "pending") {
      // Deduplicate update proposals by target entry regardless of origin (thread run or stale inspection).
      const existingPending = yield* (
        resolvedTargetEntryId !== null
          ? sql<KnowledgeProposalRow>`
              SELECT * FROM knowledge_proposals
              WHERE status = 'pending'
                AND target_scope = ${input.targetScope}
                AND target_entry_id = ${resolvedTargetEntryId}
              ORDER BY created_at DESC
            `
          : sourceRootThreadId !== null
            ? sql<KnowledgeProposalRow>`
                SELECT * FROM knowledge_proposals
                WHERE status = 'pending'
                  AND target_scope = ${input.targetScope}
                  AND source_thread_id = ${sourceRootThreadId}
                ORDER BY created_at DESC
              `
            : sql<KnowledgeProposalRow>`
                SELECT * FROM knowledge_proposals
                WHERE status = 'pending'
                  AND target_scope = ${input.targetScope}
                  AND source_thread_id IS NULL
                ORDER BY created_at DESC
              `
      ).pipe(Effect.mapError(mapSqlError("proposePromote")));
      const matchedPending = existingPending.find((candidate) => {
        if (candidate.target_project_id !== targetProjectId) return false;
        if (resolvedTargetEntryId !== null) {
          return candidate.target_entry_id === resolvedTargetEntryId;
        }
        return (
          candidate.target_entry_id === null &&
          candidate.title.trim().toLowerCase() === trimmedTitle.toLowerCase()
        );
      });
      if (matchedPending) {
        const mergedTagsJson = encodeStringArrayJson(
          normalizeTags([...parseJsonStringArray(matchedPending.tags_json), ...tags]),
        );
        const mergedSourceFilesJson = encodeStringArrayJson(
          normalizeTags([
            ...parseJsonStringArray(matchedPending.source_files_json),
            ...sourceFiles,
          ]),
        );
        yield* sql`
          UPDATE knowledge_proposals
          SET mode = ${input.mode},
              target_entry_id = ${resolvedTargetEntryId},
              title = ${trimmedTitle},
              summary = ${summaryText},
              content = ${input.content},
              tags_json = ${mergedTagsJson},
              source_files_json = ${mergedSourceFilesJson},
              rationale = ${rationale},
              author_kind = ${actor.kind},
              author_label = ${actor.label},
              created_at = ${timestamp}
          WHERE id = ${matchedPending.id}
        `.pipe(Effect.mapError(mapSqlError("proposePromote")));
        const updatedRows = yield* sql<KnowledgeProposalRow>`
          SELECT * FROM knowledge_proposals WHERE id = ${matchedPending.id} LIMIT 1
        `.pipe(Effect.mapError(mapSqlError("proposePromote")));
        return yield* hydrateProposal(updatedRows[0]!);
      }
    }

    yield* sql`
      INSERT INTO knowledge_proposals (
        id, target_scope, target_project_id, mode, target_entry_id,
        source_thread_id, source_entry_id, title, summary, content,
        tags_json, source_files_json, rationale, author_kind, author_label,
        status, applied_entry_id, applied_history_id, created_at, reviewed_at
      )
      VALUES (
        ${proposalId}, ${input.targetScope}, ${targetProjectId}, ${input.mode}, ${resolvedTargetEntryId},
        ${sourceRootThreadId}, ${input.sourceEntryId ?? null}, ${trimmedTitle}, ${summaryText}, ${input.content},
        ${tagsJson}, ${sourceFilesJson}, ${rationale}, ${actor.kind}, ${actor.label},
        ${status}, ${appliedEntryId}, ${appliedHistoryId}, ${timestamp}, ${reviewedAt}
      )
    `.pipe(Effect.mapError(mapSqlError("proposePromote")));

    const rows = yield* sql<KnowledgeProposalRow>`
      SELECT * FROM knowledge_proposals WHERE id = ${proposalId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("proposePromote")));
    return yield* hydrateProposal(rows[0]!);
  });

  const collectThreadDistillContext = Effect.fn("KnowledgeService.collectThreadDistillContext")(
    function* (rootThreadId: ThreadId, cwd: string | null) {
      const projection = yield* projectionStore
        .getThreadProjection(rootThreadId)
        .pipe(Effect.orElseSucceed(() => null));
      if (!projection) {
        return { transcript: "", touchedFiles: [] as string[], fallbackModel: null };
      }
      const messageTextById = new Map(
        projection.messages.map((message) => [message.id, message.text] as const),
      );
      const turns: string[] = [];
      const touchedFilesSet = new Set<string>();
      const workspaceRoot = cwd ? path.resolve(cwd) : null;
      const toRel = (raw: string): string | null => {
        if (!path.isAbsolute(raw)) return normalizeWorkspaceRelPath(raw);
        if (!workspaceRoot) return null;
        return normalizeWorkspaceRelPath(path.relative(workspaceRoot, raw));
      };

      for (const item of projection.turnItems) {
        if (item.type === "user_message" || item.type === "assistant_message") {
          const text = (
            item.text.trim() ||
            messageTextById.get(item.messageId)?.trim() ||
            ""
          ).slice(0, 2_000);
          if (!text) continue;
          turns.push(`${item.type === "user_message" ? "[用户]" : "[Agent]"}\n${text}`);
        } else if (item.type === "checkpoint") {
          for (const file of item.files) {
            const rel = toRel(file.path);
            if (rel) touchedFilesSet.add(rel);
          }
        } else if (item.type === "file_change") {
          const rel = toRel(item.fileName);
          if (rel) touchedFilesSet.add(rel);
        }
      }

      let transcript = "";
      for (const block of turns.slice(-24)) {
        if (transcript.length + block.length + 2 > MAX_DISTILL_TRANSCRIPT_CHARS) break;
        transcript += (transcript ? "\n\n" : "") + block;
      }

      return {
        transcript,
        touchedFiles: [...touchedFilesSet].slice(0, 30),
        fallbackModel: projection.thread.modelSelection,
      };
    },
  );

  const listRelevantCatalog = Effect.fn("KnowledgeService.listRelevantCatalog")(function* (input: {
    readonly scope: KnowledgePromoteTargetScope;
    readonly projectId: ProjectId | null;
    readonly query?: string;
    readonly paths?: readonly string[];
    readonly limit: number;
  }) {
    const workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>();
    const rows = yield* loadScopedRows({
      scopeFilter: input.scope,
      projectId: input.scope === "project" ? input.projectId : null,
      resolvedRootThreadId: null,
      operation: "listRelevantCatalog",
      rowCap: MAX_SCOPED_RETRIEVAL_ROWS,
    });
    if (rows.length === 0) return [] as KnowledgeEntrySummary[];

    const rowById = new Map<string, KnowledgeEntryRow>();
    const docs: SearchableKnowledgeDocument[] = yield* Effect.forEach(
      rows,
      Effect.fnUntraced(function* (row) {
        const entry = rowToEntrySummary(row);
        rowById.set(entry.id, row);
        const contentText = yield* resolveSearchableContent(row, entry, workspaceByProject);
        return { entry, contentText };
      }),
    );
    const ranked = rankKnowledgeDocuments(docs, {
      query: input.query,
      paths: input.paths,
      requireMatch: false,
    }).slice(0, input.limit);

    return yield* attachStaleSourceFiles(
      ranked.map((item) => ({
        row: rowById.get(item.entry.id)!,
        entry: item.entry,
      })),
      workspaceByProject,
    );
  });

  const distillThread: KnowledgeService["Service"]["distillThread"] = Effect.fn(
    "KnowledgeService.distillThread",
  )(function* (input, actor = USER_ACTOR) {
    const rootThreadId = yield* resolveTaskRootThreadId(input.threadId);
    const shell = yield* getThreadShellOrNull(rootThreadId);
    const threadTitle = shell && shell.title.trim() ? shell.title.trim() : `任务 ${rootThreadId}`;
    const targetScope = input.targetScope ?? "project";

    const projectOpt = yield* projectService
      .getById(input.projectId)
      .pipe(Effect.orElseSucceed(() => Option.none()));
    const workspaceRoot = Option.isSome(projectOpt) ? projectOpt.value.workspaceRoot : null;

    const threadEntriesResult = yield* list({
      scope: "thread",
      projectId: input.projectId,
      threadId: rootThreadId,
      limit: 30,
    });
    const distillCtx = yield* collectThreadDistillContext(rootThreadId, workspaceRoot);

    const blackboardBlocks: string[] = [];
    for (const entry of threadEntriesResult.entries) {
      const detail = yield* read({ entryId: entry.id, maxChars: 2_500 });
      blackboardBlocks.push(
        `### ${entry.title}\n${entry.summary ? `摘要：${entry.summary}\n` : ""}${detail.content.trim()}`,
      );
    }

    const combinedSourceFiles = normalizeSourceFilePaths([
      ...threadEntriesResult.entries.flatMap((entry) => entry.sourceFiles),
      ...distillCtx.touchedFiles,
    ]);
    const catalogQuery = [
      threadTitle,
      ...threadEntriesResult.entries.map((entry) => entry.title),
      distillCtx.transcript.slice(0, 600),
    ]
      .filter(Boolean)
      .join("\n");
    const existingTargetEntries = {
      entries: yield* listRelevantCatalog({
        scope: targetScope,
        projectId: targetScope === "project" ? input.projectId : null,
        query: catalogQuery,
        paths: combinedSourceFiles,
        limit: 25,
      }),
    };

    const settings = yield* serverSettings.getSettings.pipe(
      Effect.orElseSucceed(() => ({ textGenerationModelSelection: null })),
    );
    const modelSelection =
      settings.textGenerationModelSelection ??
      distillCtx.fallbackModel ??
      shell?.modelSelection ??
      null;

    if (
      Option.isSome(textGeneration) &&
      modelSelection !== null &&
      (blackboardBlocks.length > 0 || distillCtx.transcript.length > 0)
    ) {
      const existingCatalog = existingTargetEntries.entries
        .filter((entry) => entry.kind !== "mounted-file")
        .map(
          (entry) =>
            `- id=${entry.id} | title=${entry.title} | summary=${entry.summary}${entry.staleSourceFiles?.length ? ` | stale=${entry.staleSourceFiles.join(",")}` : ""}`,
        )
        .join("\n");

      const prompt = [
        `你是一名知识库整理专家，请从本次会话与任务共享黑板中提炼可长期复用的${targetScope === "global" ? "全局通用规范" : "项目公共知识"}。`,
        "要求：",
        "1. 只提炼对后续任务真正有价值的架构说明、模块边界、业务规则、接口约定或关键决策，过滤寒暄和临时过程日志。",
        '2. 如果「已有知识条目」中已有同主题文档（尤其是标记 stale 的条目），请优先选择 mode="update" 并填写对应的 targetEntryId 来演进更新原文档，避免重复堆积。',
        "3. 只输出一个合法 JSON 对象（不要额外解释），放在 transcription 字段中，JSON 结构如下：",
        '{"mode":"create"|"update","targetEntryId":string|null,"title":string,"summary":string,"content":string,"tags":string[],"sourceFiles":string[],"rationale":string}',
        "",
        `任务标题：${threadTitle}`,
        existingCatalog
          ? `\n已有${targetScope === "global" ? "全局" : "项目"}知识条目：\n${existingCatalog}`
          : "",
        combinedSourceFiles.length > 0 ? `\n本次涉及文件：${combinedSourceFiles.join(", ")}` : "",
        blackboardBlocks.length > 0 ? `\n任务共享黑板：\n${blackboardBlocks.join("\n\n")}` : "",
        distillCtx.transcript ? `\n对话记录摘录：\n${distillCtx.transcript}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const llmResponse = yield* textGeneration.value
        .generateTranscriptionPostProcessing({
          cwd: workspaceRoot ?? config.cwd,
          prompt,
          modelSelection,
        })
        .pipe(Effect.orElseSucceed(() => null));

      if (llmResponse?.transcription.trim()) {
        const parsed = yield* decodeDistillLlmOutput(
          extractJsonObject(llmResponse.transcription),
        ).pipe(Effect.orElseSucceed(() => null));

        if (parsed && parsed.title.trim() && parsed.content.trim()) {
          const validTargetId =
            parsed.mode === "update" &&
            parsed.targetEntryId &&
            existingTargetEntries.entries.some(
              (entry) => entry.id === parsed.targetEntryId && entry.kind !== "mounted-file",
            )
              ? KnowledgeEntryId.make(parsed.targetEntryId)
              : undefined;

          return yield* proposePromote(
            {
              targetScope,
              targetProjectId: targetScope === "project" ? input.projectId : null,
              mode: validTargetId ? "update" : "create",
              ...(validTargetId ? { targetEntryId: validTargetId } : {}),
              sourceThreadId: rootThreadId,
              title: parsed.title.trim(),
              ...(parsed.summary?.trim() ? { summary: parsed.summary.trim() } : {}),
              content: parsed.content.trim(),
              tags: normalizeTags([...(parsed.tags ?? []), "distilled"]),
              sourceFiles: normalizeTags([...(parsed.sourceFiles ?? []), ...combinedSourceFiles]),
              rationale:
                parsed.rationale?.trim() || `由 AI 从任务「${threadTitle}」自动提炼，待确认合入。`,
            },
            { kind: "agent", label: `AI 提炼 · ${modelSelection.model}` },
          );
        }
      }
    }

    const sections: string[] = [
      `# ${threadTitle}: 知识沉淀`,
      "",
      `> 来源任务：\`${rootThreadId}\``,
      "",
    ];

    if (blackboardBlocks.length > 0) {
      sections.push("## 任务共享黑板要点", "", ...blackboardBlocks, "");
    }
    if (distillCtx.transcript) {
      sections.push("## 对话关键结论摘录", "", distillCtx.transcript.slice(0, 4_000), "");
    }
    if (blackboardBlocks.length === 0 && !distillCtx.transcript) {
      sections.push(
        "## 关键变更与结论",
        "",
        `- 本提案由任务「${threadTitle}」生成，请补充架构约定、业务规则或后续任务需知结论。`,
        "",
      );
    }

    const summary =
      blackboardBlocks.length > 0
        ? `汇总「${threadTitle}」的 ${blackboardBlocks.length} 条任务共享黑板结论。`
        : distillCtx.transcript
          ? `从任务「${threadTitle}」的对话记录中整理的阶段性结论。`
          : `沉淀任务「${threadTitle}」的关键结论与可复用经验。`;

    return yield* proposePromote(
      {
        targetScope,
        targetProjectId: targetScope === "project" ? input.projectId : null,
        mode: "create",
        sourceThreadId: rootThreadId,
        title: `${threadTitle}: 任务沉淀`,
        summary,
        content: sections.join("\n"),
        tags: ["distilled", "task-summary"],
        sourceFiles: combinedSourceFiles,
        rationale: `从任务「${threadTitle}」提炼，供后续任务按需查阅并可回溯原任务。`,
      },
      actor,
    );
  });

  const recordSubagentRunToBlackboard: KnowledgeService["Service"]["recordSubagentRunToBlackboard"] =
    Effect.fn("KnowledgeService.recordSubagentRunToBlackboard")(function* (input) {
      const projection = yield* projectionStore
        .getThreadProjection(input.threadId)
        .pipe(Effect.orElseSucceed(() => null));
      if (!projection) return;

      const lineage = projection.thread.lineage;
      if (
        lineage.relationshipToParent !== "subagent" ||
        lineage.parentThreadId === null ||
        lineage.graphNode === true ||
        input.threadId.startsWith("graph-")
      ) {
        return;
      }

      const run = projection.runs.find((candidate) => candidate.id === input.runId);
      if (!run || run.status !== "completed") return;

      const messageTextById = new Map(
        projection.messages.map((message) => [message.id, message.text] as const),
      );
      const assistantParts: string[] = [];
      const workspaceRoot = path.resolve(input.cwd);
      const touchedFilesSet = new Set<string>();
      const toRel = (raw: string): string | null => {
        if (!path.isAbsolute(raw)) return normalizeWorkspaceRelPath(raw);
        return normalizeWorkspaceRelPath(path.relative(workspaceRoot, raw));
      };

      for (const item of projection.turnItems) {
        if (item.runId !== input.runId) continue;
        if (item.type === "assistant_message") {
          const text = item.text.trim() || messageTextById.get(item.messageId)?.trim() || "";
          if (text) assistantParts.push(text);
        } else if (item.type === "checkpoint") {
          for (const file of item.files) {
            const rel = toRel(file.path);
            if (rel) touchedFilesSet.add(rel);
          }
        } else if (item.type === "file_change") {
          const rel = toRel(item.fileName);
          if (rel) touchedFilesSet.add(rel);
        }
      }

      const combinedReply = assistantParts.join("\n\n").trim();
      if (!combinedReply) return;

      const subagentTitle = projection.thread.title.trim() || "子代理任务";
      const modelName = run.modelSelection?.model ?? projection.thread.modelSelection.model;
      const touchedFiles = [...touchedFilesSet].slice(0, 30);
      const bodyParts = [
        `> 自动同步自子代理「${subagentTitle}」（模型：\`${modelName}\`${projection.thread.branch ? `，分支：\`${projection.thread.branch}\`` : ""}）`,
        ...(touchedFiles.length > 0
          ? ["", `**涉及文件**：${touchedFiles.map((file) => `\`${file}\``).join("、")}`]
          : []),
        "",
        combinedReply.slice(0, MAX_SUBAGENT_BLACKBOARD_CHARS),
      ];

      const safeId = `subagent_${input.threadId.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      yield* upsert(
        {
          entryId: KnowledgeEntryId.make(safeId),
          scope: "thread",
          projectId: projection.thread.projectId,
          threadId: input.threadId,
          sourceThreadId: input.threadId,
          title: `${subagentTitle} · 执行结论`,
          summary: extractQuickSummary(subagentTitle, combinedReply),
          content: bodyParts.join("\n"),
          tags: ["subagent-handoff"],
          sourceFiles: touchedFiles,
        },
        { kind: "agent", label: `子代理 · ${modelName}` },
      ).pipe(Effect.ignore);
    });

  const resolveAutomationHooksAndModel = Effect.fn(
    "KnowledgeService.resolveAutomationHooksAndModel",
  )(function* (projectId: ProjectId) {
    const settings = yield* serverSettings.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const projectOverride = settings.projectSettingsOverrides?.[projectId];
    const hooks = {
      ...DEFAULT_SERVER_SETTINGS.automationHooks,
      ...settings.automationHooks,
      ...projectOverride?.automationHooks,
    };
    const fallbackModel =
      projectOverride?.textGenerationModelSelection ??
      settings.textGenerationModelSelection ??
      null;
    const modelSelection = Option.isSome(modelRouting)
      ? yield* modelRouting.value
          .resolve({
            projectId,
            taskKind: "knowledge_distill",
            fallbackSelection: fallbackModel,
            requireTextGeneration: true,
          })
          .pipe(
            Effect.map((decision) => decision.selection),
            Effect.orElseSucceed(() => fallbackModel),
          )
      : fallbackModel;
    return { hooks, modelSelection };
  });

  const evaluateRunForKnowledge: KnowledgeService["Service"]["evaluateRunForKnowledge"] = Effect.fn(
    "KnowledgeService.evaluateRunForKnowledge",
  )(function* (input) {
    const projection = yield* projectionStore
      .getThreadProjection(input.threadId)
      .pipe(Effect.orElseSucceed(() => null));
    if (!projection) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "thread_not_found" };
    }

    const lineage = projection.thread.lineage;
    if (
      lineage.relationshipToParent === "subagent" ||
      lineage.graphNode === true ||
      input.threadId.startsWith("graph-")
    ) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "subagent_thread" };
    }

    const requestedIds = new Set<RunId>(
      input.runIds && input.runIds.length > 0 ? input.runIds : [input.runId],
    );
    const completedBatchRuns = projection.runs.filter(
      (candidate) => requestedIds.has(candidate.id) && candidate.status === "completed",
    );
    if (completedBatchRuns.length === 0) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "run_not_completed" };
    }
    const batchRunIdSet = new Set<RunId>(completedBatchRuns.map((candidate) => candidate.id));

    const projectId = projection.thread.projectId;
    const { hooks, modelSelection } = yield* resolveAutomationHooksAndModel(projectId);
    if (!hooks.knowledgeAutoDistill && !hooks.knowledgeAutoRefreshStale) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "disabled" };
    }
    if (Option.isNone(textGeneration)) {
      return {
        evaluated: false,
        createdOrUpdatedProposals: 0,
        skippedReason: "no_text_generation",
      };
    }
    if (modelSelection === null) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "no_model" };
    }

    const messageTextById = new Map(
      projection.messages.map((message) => [message.id, message.text] as const),
    );
    const workspaceRoot = path.resolve(input.cwd);
    const toRel = (raw: string): string | null => {
      if (!path.isAbsolute(raw)) return normalizeWorkspaceRelPath(raw);
      return normalizeWorkspaceRelPath(path.relative(workspaceRoot, raw));
    };

    const userParts: string[] = [];
    const assistantParts: string[] = [];
    const runTouchedFilesSet = new Set<string>();
    for (const item of projection.turnItems) {
      if (!item.runId || !batchRunIdSet.has(item.runId)) continue;
      if (item.type === "user_message") {
        const text = item.text.trim() || messageTextById.get(item.messageId)?.trim() || "";
        if (text) userParts.push(text);
      } else if (item.type === "assistant_message") {
        const text = item.text.trim() || messageTextById.get(item.messageId)?.trim() || "";
        if (text) assistantParts.push(text);
      } else if (item.type === "checkpoint" || item.type === "file_change") {
        for (const filePath of extractCompletedTurnItemFilePaths(item)) {
          const rel = toRel(filePath);
          if (rel) runTouchedFilesSet.add(rel);
        }
      }
    }

    const runTouchedFiles = [...runTouchedFilesSet].slice(0, 30);
    const userPrompt = userParts.join("\n\n").trim();
    const assistantReply = assistantParts.join("\n\n").trim();
    if (!assistantReply && runTouchedFiles.length === 0) {
      return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "empty_run" };
    }

    const threadEntriesResult = yield* list({
      scope: "thread",
      projectId,
      threadId: input.threadId,
      limit: 20,
    }).pipe(
      Effect.orElseSucceed((): KnowledgeListResult => ({
        entries: [],
        pendingProposalCount: 0,
        resolvedRootThreadId: null,
      })),
    );

    const customInstructions = hooks.knowledgeAutoDistillInstructions.trim();
    const threadTitle = projection.thread.title.trim() || `任务 ${input.threadId}`;
    let createdOrUpdatedProposals = 0;
    let evaluated = false;

    if (hooks.knowledgeAutoRefreshStale && runTouchedFiles.length > 0) {
      const allProjectRows = yield* loadScopedRows({
        scopeFilter: "project",
        projectId,
        resolvedRootThreadId: null,
        operation: "evaluateRunForKnowledge",
        rowCap: MAX_SCOPED_RETRIEVAL_ROWS,
      }).pipe(Effect.orElseSucceed(() => [] as KnowledgeEntryRow[]));
      const touchedSet = new Set(runTouchedFiles);
      const affectedEntries = allProjectRows
        .map(rowToEntrySummary)
        .filter(
          (entry) =>
            entry.kind !== "mounted-file" &&
            entry.sourceFiles.some((file) => {
              const rel = normalizeWorkspaceRelPath(file);
              return rel !== null && touchedSet.has(rel);
            }),
        )
        .slice(0, MAX_AUTO_STALE_REFRESH_PER_RUN);

      for (const entry of affectedEntries) {
        const currentDetail = yield* read({ entryId: entry.id, maxChars: 4_000 }).pipe(
          Effect.orElseSucceed(() => null),
        );
        if (!currentDetail) continue;
        evaluated = true;
        const stalePrompt = [
          "你是项目知识库维护专家。本轮代码改动涉及了某条已有项目知识的关联源文件，请判断该文档是否已过时需要同步更新。",
          '判定原则：只有当本次代码改动改变了该文档记录的架构、接口契约、配置项、业务规则或关键行为时，才输出 shouldExtract=true 并给出更新后的完整正文；若改动仅是局部实现调整、重构或未影响文档结论，必须输出 {"shouldExtract":false,"skipReason":"..."}。',
          customInstructions ? `操作员指定的沉淀偏好：${customInstructions}` : "",
          "只输出一个合法 JSON 对象放在 transcription 字段中，结构：",
          '{"shouldExtract":boolean,"skipReason"?:string,"title"?:string,"summary"?:string,"content"?:string,"tags"?:string[],"sourceFiles"?:string[],"rationale"?:string}',
          "",
          `待核查项目知识：id=${entry.id} | title=${entry.title}`,
          `关联源文件：${entry.sourceFiles.join(", ")}`,
          `现有正文：\n${currentDetail.content.trim()}`,
          "",
          `本轮改动文件：${runTouchedFiles.join(", ")}`,
          userPrompt ? `本轮用户需求：\n${userPrompt.slice(0, 1_500)}` : "",
          assistantReply ? `本轮 Agent 总结：\n${assistantReply.slice(0, 3_500)}` : "",
        ]
          .filter(Boolean)
          .join("\n");

        const llmResponse = yield* textGeneration.value
          .generateTranscriptionPostProcessing({
            cwd: workspaceRoot,
            prompt: stalePrompt,
            modelSelection,
          })
          .pipe(Effect.orElseSucceed(() => null));
        if (!llmResponse?.transcription.trim()) continue;
        const parsed = yield* decodeAutoDistillLlmOutput(
          extractJsonObject(llmResponse.transcription),
        ).pipe(Effect.orElseSucceed(() => null));
        if (!parsed || !parsed.shouldExtract || !parsed.content?.trim()) continue;

        const saved = yield* proposePromote(
          {
            targetScope: "project",
            targetProjectId: projectId,
            mode: "update",
            targetEntryId: entry.id,
            sourceThreadId: input.threadId,
            title: parsed.title?.trim() || entry.title,
            ...(parsed.summary?.trim() ? { summary: parsed.summary.trim() } : {}),
            content: parsed.content.trim(),
            tags: normalizeTags([...entry.tags, ...(parsed.tags ?? []), "stale-refresh"]),
            sourceFiles: normalizeTags([...entry.sourceFiles, ...(parsed.sourceFiles ?? [])]),
            rationale:
              parsed.rationale?.trim() ||
              `本轮修改了关联源文件（${runTouchedFiles.slice(0, 4).join(", ")}），自动同步更新该项目知识。`,
          },
          { kind: "agent", label: `自动刷新 · ${modelSelection.model}` },
          { deduplicatePending: true },
        ).pipe(Effect.orElseSucceed(() => null));
        if (saved) createdOrUpdatedProposals += 1;
      }
    }

    if (!hooks.knowledgeAutoDistill) {
      return {
        evaluated,
        createdOrUpdatedProposals,
        ...(evaluated ? {} : { skippedReason: "no_stale_match" }),
      };
    }

    if (createdOrUpdatedProposals > 0) {
      return { evaluated: true, createdOrUpdatedProposals };
    }

    let earliestWindowStart: DateTime.Utc | null = null;
    for (const batchRun of completedBatchRuns) {
      const candidateStart = batchRun.startedAt ?? batchRun.requestedAt;
      if (!candidateStart) continue;
      if (
        earliestWindowStart === null ||
        DateTime.toEpochMillis(candidateStart) < DateTime.toEpochMillis(earliestWindowStart)
      ) {
        earliestWindowStart = candidateStart;
      }
    }
    if (earliestWindowStart) {
      const existingInRun = yield* sql<{ readonly count: number }>`
        SELECT COUNT(*) as count FROM knowledge_proposals
        WHERE source_thread_id = ${input.threadId}
          AND created_at >= ${DateTime.formatIso(earliestWindowStart)}
      `.pipe(Effect.orElseSucceed(() => [{ count: 0 }]));
      if (Number(existingInRun[0]?.count ?? 0) > 0) {
        return {
          evaluated,
          createdOrUpdatedProposals,
          skippedReason: "already_proposed_in_run",
        };
      }
    }

    const completedRunCount = projection.runs.filter(
      (candidate) => candidate.status === "completed",
    ).length;
    const hasSubstantiveSignal =
      runTouchedFiles.length > 0 ||
      threadEntriesResult.entries.length > 0 ||
      (assistantReply.length >= AUTO_DISTILL_MIN_REPLY_CHARS &&
        (completedRunCount >= 2 || assistantReply.length >= AUTO_DISTILL_SINGLE_TURN_REPLY_CHARS));
    if (!hasSubstantiveSignal) {
      return {
        evaluated,
        createdOrUpdatedProposals,
        skippedReason: "below_substantive_threshold",
      };
    }

    const distillCtx = yield* collectThreadDistillContext(input.threadId, workspaceRoot);
    const blackboardBlocks: string[] = [];
    for (const entry of threadEntriesResult.entries.slice(0, 8)) {
      const detail = yield* read({ entryId: entry.id, maxChars: 1_500 }).pipe(
        Effect.orElseSucceed(() => null),
      );
      if (!detail) continue;
      blackboardBlocks.push(
        `### ${entry.title}\n${entry.summary ? `摘要：${entry.summary}\n` : ""}${detail.content.trim()}`,
      );
    }

    const combinedSourceFiles = normalizeSourceFilePaths([
      ...runTouchedFiles,
      ...threadEntriesResult.entries.flatMap((entry) => entry.sourceFiles),
      ...distillCtx.touchedFiles,
    ]);
    const relevantProjectEntries = yield* listRelevantCatalog({
      scope: "project",
      projectId,
      query: [threadTitle, userPrompt.slice(0, 600), assistantReply.slice(0, 600)]
        .filter(Boolean)
        .join("\n"),
      paths: combinedSourceFiles,
      limit: 25,
    }).pipe(Effect.orElseSucceed(() => [] as KnowledgeEntrySummary[]));

    const existingCatalog = relevantProjectEntries
      .filter((entry) => entry.kind !== "mounted-file")
      .map(
        (entry) =>
          `- id=${entry.id} | title=${entry.title} | summary=${entry.summary}${entry.staleSourceFiles?.length ? ` | stale=${entry.staleSourceFiles.join(",")}` : ""}`,
      )
      .join("\n");

    const autoPrompt = [
      "你是项目知识库守门员。请严格评估本轮对话是否产生了值得沉淀到【项目级长期知识库】的结论。",
      "严格筛选标准（宁漏勿滥）：",
      "1. 只有当本轮确立或发现了跨后续任务长期复用的架构边界、核心业务规则、接口/数据契约、复杂排障根因/避坑约束，且与已有项目知识不重复时，才输出 shouldExtract=true。",
      '2. 常规代码小改、简单问答、寒暄、临时调试过程、未定稿方案或单一需求的一次性描述，一律输出 {"shouldExtract":false,"skipReason":"..."}。',
      '3. 若已有同主题项目知识条目，优先输出 mode="update" 并填写 targetEntryId 演进更新，避免重复建条。',
      "4. 只输出一个合法 JSON 对象放在 transcription 字段中，结构：",
      '{"shouldExtract":boolean,"skipReason"?:string,"mode"?:"create"|"update","targetEntryId"?:string|null,"title"?:string,"summary"?:string,"content"?:string,"tags"?:string[],"sourceFiles"?:string[],"rationale"?:string}',
      customInstructions ? `\n操作员指定的重点沉淀方向：\n${customInstructions}` : "",
      "",
      `任务标题：${threadTitle}`,
      existingCatalog ? `\n已有项目知识条目：\n${existingCatalog}` : "",
      combinedSourceFiles.length > 0 ? `\n涉及文件：${combinedSourceFiles.join(", ")}` : "",
      blackboardBlocks.length > 0 ? `\n任务共享黑板：\n${blackboardBlocks.join("\n\n")}` : "",
      userPrompt ? `\n本轮用户消息：\n${userPrompt.slice(0, 1_500)}` : "",
      assistantReply ? `\n本轮 Agent 回复：\n${assistantReply.slice(0, 3_500)}` : "",
      distillCtx.transcript ? `\n近期上下文摘录：\n${distillCtx.transcript.slice(-3_500)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    evaluated = true;
    const llmResponse = yield* textGeneration.value
      .generateTranscriptionPostProcessing({
        cwd: workspaceRoot,
        prompt: autoPrompt,
        modelSelection,
      })
      .pipe(Effect.orElseSucceed(() => null));
    if (!llmResponse?.transcription.trim()) {
      return { evaluated, createdOrUpdatedProposals, skippedReason: "llm_empty" };
    }

    const parsed = yield* decodeAutoDistillLlmOutput(
      extractJsonObject(llmResponse.transcription),
    ).pipe(Effect.orElseSucceed(() => null));
    if (!parsed || !parsed.shouldExtract || !parsed.title?.trim() || !parsed.content?.trim()) {
      return {
        evaluated,
        createdOrUpdatedProposals,
        skippedReason: parsed?.skipReason?.trim() || "not_worth_extracting",
      };
    }

    const validTargetId =
      parsed.mode === "update" &&
      parsed.targetEntryId &&
      relevantProjectEntries.some(
        (entry) => entry.id === parsed.targetEntryId && entry.kind !== "mounted-file",
      )
        ? KnowledgeEntryId.make(parsed.targetEntryId)
        : undefined;

    const saved = yield* proposePromote(
      {
        targetScope: "project",
        targetProjectId: projectId,
        mode: validTargetId ? "update" : "create",
        ...(validTargetId ? { targetEntryId: validTargetId } : {}),
        sourceThreadId: input.threadId,
        title: parsed.title.trim(),
        ...(parsed.summary?.trim() ? { summary: parsed.summary.trim() } : {}),
        content: parsed.content.trim(),
        tags: normalizeTags([...(parsed.tags ?? []), "auto-distilled"]),
        sourceFiles: normalizeTags([...(parsed.sourceFiles ?? []), ...combinedSourceFiles]),
        rationale:
          parsed.rationale?.trim() || `由后台自动评估从任务「${threadTitle}」提炼，待确认合入。`,
      },
      { kind: "agent", label: `自动评估 · ${modelSelection.model}` },
      { deduplicatePending: true },
    ).pipe(Effect.orElseSucceed(() => null));
    if (saved) createdOrUpdatedProposals += 1;

    return { evaluated, createdOrUpdatedProposals };
  });

  const evaluateTaskGraphForKnowledge: KnowledgeService["Service"]["evaluateTaskGraphForKnowledge"] =
    Effect.fn("KnowledgeService.evaluateTaskGraphForKnowledge")(function* (input) {
      const { hooks, modelSelection } = yield* resolveAutomationHooksAndModel(input.projectId);
      if (!hooks.knowledgeAutoDistill) {
        return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "disabled" };
      }
      if (Option.isNone(textGeneration)) {
        return {
          evaluated: false,
          createdOrUpdatedProposals: 0,
          skippedReason: "no_text_generation",
        };
      }
      if (modelSelection === null) {
        return { evaluated: false, createdOrUpdatedProposals: 0, skippedReason: "no_model" };
      }

      const projectOpt = yield* projectService
        .getById(input.projectId)
        .pipe(Effect.orElseSucceed(() => Option.none()));
      const workspaceRoot = Option.isSome(projectOpt) ? projectOpt.value.workspaceRoot : config.cwd;

      const threadEntriesResult = yield* list({
        scope: "thread",
        projectId: input.projectId,
        threadId: input.threadId,
        limit: 20,
      }).pipe(
        Effect.orElseSucceed((): KnowledgeListResult => ({
          entries: [],
          pendingProposalCount: 0,
          resolvedRootThreadId: null,
        })),
      );
      if (threadEntriesResult.entries.length === 0) {
        return {
          evaluated: false,
          createdOrUpdatedProposals: 0,
          skippedReason: "empty_graph_blackboard",
        };
      }

      const combinedSourceFiles = normalizeSourceFilePaths(
        threadEntriesResult.entries.flatMap((entry) => entry.sourceFiles),
      );
      const relevantProjectEntries = yield* listRelevantCatalog({
        scope: "project",
        projectId: input.projectId,
        query: [input.goal, ...threadEntriesResult.entries.map((entry) => entry.title)]
          .filter(Boolean)
          .join("\n"),
        paths: combinedSourceFiles,
        limit: 25,
      }).pipe(Effect.orElseSucceed(() => [] as KnowledgeEntrySummary[]));
      const blackboardBlocks: string[] = [];
      for (const entry of threadEntriesResult.entries.slice(0, 12)) {
        const detail = yield* read({ entryId: entry.id, maxChars: 2_000 }).pipe(
          Effect.orElseSucceed(() => null),
        );
        if (!detail) continue;
        blackboardBlocks.push(
          `### ${entry.title}\n${entry.summary ? `摘要：${entry.summary}\n` : ""}${detail.content.trim()}`,
        );
      }

      const existingCatalog = relevantProjectEntries
        .filter((entry) => entry.kind !== "mounted-file")
        .map((entry) => `- id=${entry.id} | title=${entry.title} | summary=${entry.summary}`)
        .join("\n");

      const customInstructions = hooks.knowledgeAutoDistillInstructions.trim();
      const prompt = [
        "你是项目知识库守门员。一个多 Agent 任务图已全部执行完成，请从各节点沉淀到任务共享黑板的成果中判断是否有可长期复用的项目级知识。",
        '只有确立了跨任务长期复用的架构边界、接口契约、业务规则或排障结论，且与已有项目知识不重复时，才输出 shouldExtract=true；否则输出 {"shouldExtract":false,"skipReason":"..."}。',
        customInstructions ? `操作员指定的重点沉淀方向：${customInstructions}` : "",
        '若已有同主题条目，优先使用 mode="update" + targetEntryId。只输出合法 JSON 到 transcription 字段：',
        '{"shouldExtract":boolean,"skipReason"?:string,"mode"?:"create"|"update","targetEntryId"?:string|null,"title"?:string,"summary"?:string,"content"?:string,"tags"?:string[],"sourceFiles"?:string[],"rationale"?:string}',
        "",
        `任务图目标：${input.goal}`,
        existingCatalog ? `\n已有项目知识条目：\n${existingCatalog}` : "",
        combinedSourceFiles.length > 0 ? `\n涉及文件：${combinedSourceFiles.join(", ")}` : "",
        `\n任务图黑板成果：\n${blackboardBlocks.join("\n\n")}`,
      ]
        .filter(Boolean)
        .join("\n");

      const llmResponse = yield* textGeneration.value
        .generateTranscriptionPostProcessing({
          cwd: workspaceRoot,
          prompt,
          modelSelection,
        })
        .pipe(Effect.orElseSucceed(() => null));
      if (!llmResponse?.transcription.trim()) {
        return { evaluated: true, createdOrUpdatedProposals: 0, skippedReason: "llm_empty" };
      }

      const parsed = yield* decodeAutoDistillLlmOutput(
        extractJsonObject(llmResponse.transcription),
      ).pipe(Effect.orElseSucceed(() => null));
      if (!parsed || !parsed.shouldExtract || !parsed.title?.trim() || !parsed.content?.trim()) {
        return {
          evaluated: true,
          createdOrUpdatedProposals: 0,
          skippedReason: parsed?.skipReason?.trim() || "not_worth_extracting",
        };
      }

      const validTargetId =
        parsed.mode === "update" &&
        parsed.targetEntryId &&
        relevantProjectEntries.some(
          (entry) => entry.id === parsed.targetEntryId && entry.kind !== "mounted-file",
        )
          ? KnowledgeEntryId.make(parsed.targetEntryId)
          : undefined;

      const saved = yield* proposePromote(
        {
          targetScope: "project",
          targetProjectId: input.projectId,
          mode: validTargetId ? "update" : "create",
          ...(validTargetId ? { targetEntryId: validTargetId } : {}),
          sourceThreadId: input.threadId,
          title: parsed.title.trim(),
          ...(parsed.summary?.trim() ? { summary: parsed.summary.trim() } : {}),
          content: parsed.content.trim(),
          tags: normalizeTags([...(parsed.tags ?? []), "auto-distilled", "task-graph"]),
          sourceFiles: normalizeTags([...(parsed.sourceFiles ?? []), ...combinedSourceFiles]),
          rationale:
            parsed.rationale?.trim() ||
            `由任务图「${input.goal.slice(0, 60)}」完成后自动评估提炼，待确认合入。`,
        },
        { kind: "agent", label: `任务图自动沉淀 · ${modelSelection.model}` },
        { deduplicatePending: true },
      ).pipe(Effect.orElseSucceed(() => null));

      return { evaluated: true, createdOrUpdatedProposals: saved ? 1 : 0 };
    });

  const reviewProposal: KnowledgeService["Service"]["reviewProposal"] = Effect.fn(
    "KnowledgeService.reviewProposal",
  )(function* (input, actor = USER_ACTOR) {
    const rows = yield* sql<KnowledgeProposalRow>`
      SELECT * FROM knowledge_proposals WHERE id = ${input.proposalId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("reviewProposal")));
    const row = rows[0];
    if (!row) {
      return yield* new KnowledgeOperationError({
        operation: "reviewProposal",
        reason: "not_found",
        detail: `Knowledge proposal '${input.proposalId}' was not found.`,
      });
    }
    if (row.status !== "pending") {
      return yield* hydrateProposal(row);
    }

    const timestamp = yield* nowIso;
    if (input.decision === "reject") {
      yield* sql`
        UPDATE knowledge_proposals
        SET status = 'rejected', reviewed_at = ${timestamp}
        WHERE id = ${input.proposalId}
      `.pipe(Effect.mapError(mapSqlError("reviewProposal")));
    } else {
      const nextTitle = input.editedTitle?.trim() || row.title;
      const nextContent = input.editedContent ?? row.content;
      const nextSummary =
        input.editedSummary?.trim() || row.summary || extractQuickSummary(nextTitle, nextContent);
      const targetProjectId = row.target_project_id ? ProjectId.make(row.target_project_id) : null;
      const targetEntryRow = row.target_entry_id
        ? yield* assertTargetEntryMatchesScope(
            yield* loadEntryRow(KnowledgeEntryId.make(row.target_entry_id), "reviewProposal"),
            row.target_scope,
            targetProjectId,
            "reviewProposal",
          )
        : null;
      const proposalTags = parseJsonStringArray(row.tags_json);
      const applied = yield* writeEntryInternal({
        entryId: row.target_entry_id ? KnowledgeEntryId.make(row.target_entry_id) : undefined,
        scope: row.target_scope,
        projectId: targetProjectId,
        threadId: null,
        title: nextTitle,
        summary: nextSummary,
        content: nextContent,
        kind: targetEntryRow?.kind ?? "markdown",
        mountedRelativePath: targetEntryRow?.mounted_relative_path ?? null,
        attachmentName: targetEntryRow?.attachment_name ?? null,
        attachmentMimeType: targetEntryRow?.attachment_mime_type ?? null,
        attachmentSizeBytes: targetEntryRow?.attachment_size_bytes ?? null,
        tags:
          proposalTags.length > 0
            ? proposalTags
            : targetEntryRow
              ? parseJsonStringArray(targetEntryRow.tags_json)
              : [],
        pinned: targetEntryRow ? targetEntryRow.pinned !== 0 : false,
        actor,
        sourceThreadId: row.source_thread_id ? ThreadId.make(row.source_thread_id) : null,
        sourceFiles: parseJsonStringArray(row.source_files_json),
        historyAction: "approve-promote",
      });
      yield* sql`
        UPDATE knowledge_proposals
        SET status = 'approved',
            title = ${nextTitle},
            summary = ${nextSummary},
            content = ${nextContent},
            applied_entry_id = ${applied.detail.id},
            applied_history_id = ${applied.historyId},
            reviewed_at = ${timestamp}
        WHERE id = ${input.proposalId}
      `.pipe(Effect.mapError(mapSqlError("reviewProposal")));
    }

    const updated = yield* sql<KnowledgeProposalRow>`
      SELECT * FROM knowledge_proposals WHERE id = ${input.proposalId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("reviewProposal")));
    return yield* hydrateProposal(updated[0]!);
  });

  const revertHistory: KnowledgeService["Service"]["revertHistory"] = Effect.fn(
    "KnowledgeService.revertHistory",
  )(function* (input, actor = USER_ACTOR) {
    const rows = yield* sql<KnowledgeHistoryRow>`
      SELECT * FROM knowledge_history WHERE id = ${input.historyId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("revertHistory")));
    const historyRow = rows[0];
    if (!historyRow) {
      return yield* new KnowledgeOperationError({
        operation: "revertHistory",
        reason: "not_found",
        detail: `Knowledge history '${input.historyId}' was not found.`,
      });
    }

    const entryId = KnowledgeEntryId.make(historyRow.entry_id);
    if (historyRow.previous_title === null || historyRow.previous_content === null) {
      const existing = yield* sql<KnowledgeEntryRow>`
        SELECT * FROM knowledge_entries WHERE id = ${entryId} LIMIT 1
      `.pipe(Effect.mapError(mapSqlError("revertHistory")));
      if (existing[0]) {
        yield* remove({ entryId });
      }
      return { reverted: true, deletedEntryId: entryId, entry: null };
    }

    const currentRow = (yield* sql<KnowledgeEntryRow>`
      SELECT * FROM knowledge_entries WHERE id = ${entryId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("revertHistory"))))[0];

    const applied = yield* writeEntryInternal({
      entryId,
      scope: historyRow.scope,
      projectId: historyRow.project_id ? ProjectId.make(historyRow.project_id) : null,
      threadId: historyRow.thread_id ? ThreadId.make(historyRow.thread_id) : null,
      title: historyRow.previous_title,
      summary: historyRow.previous_summary ?? "",
      content: historyRow.previous_content,
      kind: currentRow?.kind ?? "markdown",
      mountedRelativePath: currentRow?.mounted_relative_path ?? null,
      attachmentName: currentRow?.attachment_name ?? null,
      attachmentMimeType: currentRow?.attachment_mime_type ?? null,
      attachmentSizeBytes: currentRow?.attachment_size_bytes ?? null,
      tags: currentRow ? parseJsonStringArray(currentRow.tags_json) : [],
      pinned: currentRow ? currentRow.pinned !== 0 : false,
      actor,
      sourceThreadId: historyRow.source_thread_id
        ? ThreadId.make(historyRow.source_thread_id)
        : null,
      sourceFiles: currentRow ? parseJsonStringArray(currentRow.source_files_json) : [],
      historyAction: "revert",
    });

    return { reverted: true, deletedEntryId: null, entry: applied.detail };
  });

  const setPinned: KnowledgeService["Service"]["setPinned"] = Effect.fn(
    "KnowledgeService.setPinned",
  )(function* (input) {
    const row = yield* loadEntryRow(input.entryId, "setPinned");
    const summary = rowToEntrySummary(row);
    if (summary.pinned !== input.pinned) {
      yield* sql`
        UPDATE knowledge_entries
        SET pinned = ${input.pinned ? 1 : 0}
        WHERE id = ${summary.id}
      `.pipe(Effect.mapError(mapSqlError("setPinned")));

      const rawDisk = yield* fs
        .readFileString(summary.filePath)
        .pipe(Effect.orElseSucceed(() => null));
      if (rawDisk !== null) {
        const { filePath: _filePath, ...metaWithoutPath } = summary;
        const rewritten = renderKnowledgeMarkdownFile(
          { ...metaWithoutPath, pinned: input.pinned },
          stripFrontmatter(rawDisk),
        );
        yield* writeKnowledgeFile(fs, path, summary.filePath, rewritten).pipe(Effect.ignore);
      }
      yield* refreshScopeIndexFile({
        scope: summary.scope,
        projectId: summary.projectId,
        threadId: summary.threadId,
      });
    }
    return yield* read({ entryId: summary.id });
  });

  const acknowledgeFresh: KnowledgeService["Service"]["acknowledgeFresh"] = Effect.fn(
    "KnowledgeService.acknowledgeFresh",
  )(function* (input) {
    const row = yield* loadEntryRow(input.entryId, "acknowledgeFresh");
    const summary = rowToEntrySummary(row);
    if (
      summary.scope === "project" &&
      summary.projectId !== null &&
      summary.kind !== "mounted-file" &&
      summary.sourceFiles.length > 0
    ) {
      const fingerprints = yield* captureSourceFileFingerprints(
        summary.projectId,
        summary.sourceFiles,
      );
      // Reconcile anchor paths with reality: prune deleted or out-of-workspace files so stale clears cleanly.
      const keptSourceFiles = summary.sourceFiles.filter((file) => {
        const rel = normalizeWorkspaceRelPath(file);
        return rel !== null && Object.hasOwn(fingerprints, rel);
      });
      const sourceFilesChanged =
        keptSourceFiles.length !== summary.sourceFiles.length ||
        keptSourceFiles.some((file, index) => file !== summary.sourceFiles[index]);
      const sourceFilesJson = encodeStringArrayJson(keptSourceFiles);

      yield* sql`
        UPDATE knowledge_entries
        SET source_files_json = ${sourceFilesJson},
            source_file_fingerprints_json = ${encodeFingerprintsJson(fingerprints)}
        WHERE id = ${summary.id}
      `.pipe(Effect.mapError(mapSqlError("acknowledgeFresh")));

      if (sourceFilesChanged) {
        const rawDisk = yield* fs
          .readFileString(summary.filePath)
          .pipe(Effect.orElseSucceed(() => null));
        if (rawDisk !== null) {
          const { filePath: _filePath, ...metaWithoutPath } = summary;
          const rewritten = renderKnowledgeMarkdownFile(
            { ...metaWithoutPath, sourceFiles: keptSourceFiles },
            stripFrontmatter(rawDisk),
          );
          yield* writeKnowledgeFile(fs, path, summary.filePath, rewritten).pipe(Effect.ignore);
        }
      }
    }
    return yield* read({ entryId: summary.id });
  });

  const inspectStale: KnowledgeService["Service"]["inspectStale"] = Effect.fn(
    "KnowledgeService.inspectStale",
  )(function* (input) {
    const row = yield* loadEntryRow(input.entryId, "inspectStale");
    const summary = rowToEntrySummary(row);
    if (
      summary.scope !== "project" ||
      summary.projectId === null ||
      summary.kind === "mounted-file" ||
      summary.sourceFiles.length === 0
    ) {
      return {
        entryId: summary.id,
        outcome: "no_stale_files",
        reason: "当前知识条目未绑定可巡检的工作区源文件。",
        proposal: null,
      };
    }

    const workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>();
    const staleFiles = yield* computeStaleSourceFiles(
      summary,
      row.source_file_fingerprints_json,
      workspaceByProject,
    );
    if (staleFiles.length === 0) {
      return {
        entryId: summary.id,
        outcome: "no_stale_files",
        reason: "所有关联源文件内容与记录指纹一致，无需更新。",
        proposal: null,
      };
    }

    const { hooks, modelSelection } = yield* resolveAutomationHooksAndModel(summary.projectId);
    if (Option.isNone(textGeneration) || modelSelection === null) {
      return yield* new KnowledgeOperationError({
        operation: "inspectStale",
        reason: "generation_failed",
        detail: "未配置可用的文本生成模型，请在设置中配置后再发起巡检。",
      });
    }

    const workspace = yield* resolveWorkspaceContext(summary.projectId, workspaceByProject);
    if (!workspace) {
      return yield* new KnowledgeOperationError({
        operation: "inspectStale",
        reason: "not_found",
        detail: "未找到关联项目的工作区目录。",
      });
    }

    const fileSections: string[] = [];
    let totalChars = 0;
    for (const rel of staleFiles.slice(0, MAX_INSPECT_STALE_FILES)) {
      if (totalChars >= MAX_INSPECT_TOTAL_CHARS) break;
      const resolvedFile = yield* resolveWorkspaceFileWithinRoot(
        fs,
        path,
        workspace.workspaceRoot,
        rel,
        { operation: "inspectStale", preResolvedRealRoot: workspace.realRoot },
      ).pipe(Effect.result);
      if (resolvedFile._tag === "Failure") {
        fileSections.push(
          resolvedFile.failure.reason === "forbidden"
            ? `### ${rel}\n[文件解析后位于工作区外部，已安全跳过]`
            : `### ${rel}\n[文件已在工作区中删除或移动]`,
        );
        continue;
      }
      const fileText = yield* fs
        .readFileString(resolvedFile.success.absolutePath)
        .pipe(Effect.orElseSucceed(() => null as string | null));
      if (fileText === null) {
        fileSections.push(`### ${rel}\n[文件已在工作区中删除或移动]`);
        continue;
      }
      const remaining = Math.min(MAX_INSPECT_FILE_CHARS, MAX_INSPECT_TOTAL_CHARS - totalChars);
      const snippet =
        fileText.length > remaining
          ? `${fileText.slice(0, remaining)}\n...(已截断，共 ${fileText.length} 字符)`
          : fileText;
      totalChars += snippet.length;
      fileSections.push(`### ${rel}\n\`\`\`\n${snippet}\n\`\`\``);
    }

    const currentContent = yield* readEntryContent(summary);
    const customInstructions = hooks.knowledgeAutoDistillInstructions.trim();
    const inspectPrompt = [
      "你是项目知识库巡检专家。请严格对照【变更后的工作区源文件内容】，核查这条已有项目知识是否真的过时并需要更新。",
      "硬性原则：",
      "1. 只能基于下面提供的真实源文件内容做判断，严禁编造未在文件中出现的代码或行为。",
      '2. 如果源文件的变化只是注释、格式、日志或局部实现细节，未改变文档中记录的架构边界、接口契约、配置或业务规则，必须输出 {"shouldExtract":false,"skipReason":"说明为何仍有效"}。',
      "3. 如果源文件确实改变了文档记录的规则、接口、结构或关联文件已删除/迁移，请输出 shouldExtract=true，并给出更新后的完整正文与简要说明。",
      customInstructions ? `操作员指定的沉淀偏好：${customInstructions}` : "",
      "只输出一个合法 JSON 对象放在 transcription 字段中，结构：",
      '{"shouldExtract":boolean,"skipReason"?:string,"title"?:string,"summary"?:string,"content"?:string,"tags"?:string[],"sourceFiles"?:string[],"rationale"?:string}',
      "",
      `待巡检知识条目：id=${summary.id} | title=${summary.title}`,
      `摘要：${summary.summary}`,
      `关联源文件：${summary.sourceFiles.join(", ")}`,
      `当前知识正文：\n${currentContent.slice(0, 5_000)}`,
      "",
      `变更后的源文件内容：\n${fileSections.join("\n\n")}`,
    ]
      .filter(Boolean)
      .join("\n");

    const llmResponse = yield* textGeneration.value
      .generateTranscriptionPostProcessing({
        cwd: workspace.workspaceRoot,
        prompt: inspectPrompt,
        modelSelection,
      })
      .pipe(
        Effect.mapError(
          (cause) =>
            new KnowledgeOperationError({
              operation: "inspectStale",
              reason: "generation_failed",
              detail: "巡检模型调用失败，请稍后重试。",
              cause,
            }),
        ),
      );

    const parsed = llmResponse.transcription.trim()
      ? yield* decodeAutoDistillLlmOutput(extractJsonObject(llmResponse.transcription)).pipe(
          Effect.orElseSucceed(() => null),
        )
      : null;

    if (!parsed || !parsed.shouldExtract || !parsed.content?.trim()) {
      return {
        entryId: summary.id,
        outcome: "still_fresh",
        reason:
          parsed?.skipReason?.trim() ||
          "经对照最新源文件核查，该知识条目的核心规则与结论仍然有效。",
        proposal: null,
      };
    }

    const proposal = yield* proposePromote(
      {
        targetScope: "project",
        targetProjectId: summary.projectId,
        mode: "update",
        targetEntryId: summary.id,
        title: parsed.title?.trim() || summary.title,
        ...(parsed.summary?.trim() ? { summary: parsed.summary.trim() } : {}),
        content: parsed.content.trim(),
        tags: normalizeTags([...summary.tags, ...(parsed.tags ?? []), "stale-refresh"]),
        sourceFiles: normalizeSourceFilePaths(
          parsed.sourceFiles && parsed.sourceFiles.length > 0
            ? parsed.sourceFiles
            : summary.sourceFiles,
        ),
        rationale:
          parsed.rationale?.trim() ||
          `巡检变更源文件（${staleFiles.slice(0, 4).join(", ")}）后生成更新提案，请审阅合入。`,
      },
      { kind: "agent", label: `巡检更新 · ${modelSelection.model}` },
      { deduplicatePending: true, forcePending: true },
    );

    return {
      entryId: summary.id,
      outcome: "proposal_created",
      reason: proposal.rationale || "已根据变更后的源文件生成更新提案，请审阅并确认合入。",
      proposal,
    };
  });

  const buildTurnPromptContext: KnowledgeService["Service"]["buildTurnPromptContext"] = Effect.fn(
    "KnowledgeService.buildTurnPromptContext",
  )(function* (input) {
    const maxBytes = Math.max(400, input.maxBytes ?? DEFAULT_PROMPT_INDEX_MAX_BYTES);
    const resolvedRootThreadId = input.threadId
      ? yield* resolveTaskRootThreadId(input.threadId)
      : null;

    let projectId: ProjectId | null = input.projectId ?? null;
    if (!projectId && resolvedRootThreadId) {
      const shell = yield* getThreadShellOrNull(resolvedRootThreadId);
      if (shell) projectId = shell.projectId;
    }

    if (projectId) {
      yield* ensureAutoMountedProjectDocs(projectId);
    }

    const rows = yield* loadScopedRows({
      scopeFilter: "all",
      projectId,
      resolvedRootThreadId,
      operation: "buildTurnPromptContext",
      rowCap: MAX_SCOPED_RETRIEVAL_ROWS,
    }).pipe(Effect.orElseSucceed(() => [] as KnowledgeEntryRow[]));

    if (rows.length === 0) {
      return {
        text: "",
        isDelta: Boolean(input.alreadyDeliveredVersions && input.alreadyDeliveredVersions.size > 0),
        deliveredVersions: input.alreadyDeliveredVersions ?? new Map(),
        includedEntryIds: [],
      };
    }

    const workspaceByProject = new Map<ProjectId, ResolvedWorkspace | null>();
    const documents: SearchableKnowledgeDocument[] = yield* Effect.forEach(
      rows,
      Effect.fnUntraced(function* (row) {
        const baseEntry = rowToEntrySummary(row);
        const stale = yield* computeStaleSourceFiles(
          baseEntry,
          row.source_file_fingerprints_json,
          workspaceByProject,
        );
        const entry = stale.length > 0 ? { ...baseEntry, staleSourceFiles: stale } : baseEntry;
        const contentText = yield* resolveSearchableContent(row, entry, workspaceByProject);
        return { entry, contentText };
      }),
    );

    return assemblePromptIndex({
      documents,
      promptText: input.promptText,
      mentionedPaths: input.mentionedPaths,
      touchedPaths: input.touchedPaths,
      alreadyDeliveredVersions: input.alreadyDeliveredVersions,
      maxBytes,
    });
  });

  const buildPromptIndex: KnowledgeService["Service"]["buildPromptIndex"] = Effect.fn(
    "KnowledgeService.buildPromptIndex",
  )(function* (input) {
    const assembled = yield* buildTurnPromptContext(input);
    return assembled.text;
  });

  return KnowledgeService.of({
    resolveTaskRootThreadId,
    resolveCallerContext,
    list,
    read,
    upsert,
    uploadFile,
    readAttachment,
    mountProjectFile,
    delete: remove,
    listProposals,
    proposePromote,
    distillThread,
    reviewProposal,
    revertHistory,
    setPinned,
    acknowledgeFresh,
    inspectStale,
    recordSubagentRunToBlackboard,
    evaluateRunForKnowledge,
    evaluateTaskGraphForKnowledge,
    buildTurnPromptContext,
    buildPromptIndex,
  });
});

export const layer = Layer.effect(KnowledgeService, make);
