import {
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
  type KnowledgeUploadFileInput,
  type KnowledgeUpsertInput,
  ProjectId,
  ThreadId,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as SqlClient from "effect/sql/SqlClient";
import * as SecureRandom from "effect/crypto/SecureRandom";

import * as ServerConfig from "../config.ts";
import * as ProjectionStoreV2 from "../orchestration-v2/ProjectionStore.ts";
import * as ProjectService from "../project/ProjectService.ts";
import * as ServerSettings from "../serverSettings.ts";
import { extractQuickSummary, extractUploadedKnowledge } from "./KnowledgeAttachmentExtractor.ts";
import {
  encodeStringArrayJson,
  renderKnowledgeMarkdownFile,
  renderScopeIndexMarkdown,
  resolveAttachmentFilePath,
  resolveEntryFilePath,
  resolveMountedWorkspaceFile,
  resolveScopeDirectory,
  sanitizeAttachmentFileName,
  stripFrontmatter,
  writeAttachmentBytes,
  writeKnowledgeFile,
} from "./KnowledgeStore.ts";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const DEFAULT_PROMPT_INDEX_MAX_BYTES = 2_800;
const DEFAULT_LIST_LIMIT = 200;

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

function matchesQuery(entry: KnowledgeEntrySummary, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  if (entry.title.toLowerCase().includes(needle)) return true;
  if (entry.summary.toLowerCase().includes(needle)) return true;
  if (entry.tags.some((tag) => tag.toLowerCase().includes(needle))) return true;
  if (entry.mountedRelativePath?.toLowerCase().includes(needle)) return true;
  if (entry.attachmentName?.toLowerCase().includes(needle)) return true;
  return false;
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
    readonly buildPromptIndex: (input: {
      readonly projectId: ProjectId | null;
      readonly threadId: ThreadId | null;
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
  const random = yield* SecureRandom.SecureRandom;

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

  const read: KnowledgeService["Service"]["read"] = Effect.fn("KnowledgeService.read")(
    function* (input, callerThreadId) {
      const row = yield* loadEntryRow(input.entryId, "read");
      const summary = rowToEntrySummary(row);
      if (
        callerThreadId &&
        ((summary.scope === "thread" &&
          summary.threadId !== (yield* resolveTaskRootThreadId(callerThreadId))) ||
          (summary.scope === "project" &&
            summary.projectId !== (yield* resolveCallerContext(callerThreadId)).projectId))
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
      const fullContent = revision?.next_content ?? (yield* readEntryContent(summary));
      const content =
        input.maxChars !== undefined && input.maxChars > 0 && fullContent.length > input.maxChars
          ? `${fullContent.slice(0, input.maxChars)}\n\n...(truncated, total ${fullContent.length} chars)`
          : fullContent;
      const history = revision
        ? [rowToHistoryEntry(revision)]
        : yield* loadEntryHistory(summary.id);
      return {
        ...summary,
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
    const normalizedSourceFiles = normalizeTags(input.sourceFiles);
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
      sourceFiles:
        normalizedSourceFiles.length > 0
          ? normalizedSourceFiles
          : (existingSummary?.sourceFiles ?? []),
      createdAt,
      updatedAt: timestamp,
    };

    const markdown = renderKnowledgeMarkdownFile(summaryRecord, input.content);
    yield* writeKnowledgeFile(fs, path, filePath, markdown);

    const tagsJson = encodeStringArrayJson(summaryRecord.tags);
    const sourceFilesJson = encodeStringArrayJson(summaryRecord.sourceFiles);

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
            updated_at = ${timestamp}
        WHERE id = ${entryId}
      `.pipe(Effect.mapError(mapSqlError("upsert")));
    } else {
      yield* sql`
        INSERT INTO knowledge_entries (
          id, scope, project_id, thread_id, title, summary, kind,
          mounted_relative_path, attachment_name, attachment_mime_type, attachment_size_bytes,
          tags_json, pinned, author_kind, author_label, source_thread_id, source_files_json,
          file_path, created_at, updated_at
        )
        VALUES (
          ${entryId}, ${scope}, ${projectId}, ${threadId}, ${summaryRecord.title}, ${summaryRecord.summary}, ${summaryRecord.kind},
          ${summaryRecord.mountedRelativePath}, ${summaryRecord.attachmentName}, ${summaryRecord.attachmentMimeType}, ${summaryRecord.attachmentSizeBytes},
          ${tagsJson}, ${summaryRecord.pinned ? 1 : 0}, ${summaryRecord.authorKind}, ${summaryRecord.authorLabel}, ${summaryRecord.sourceThreadId}, ${sourceFilesJson},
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

      const rows = yield* sql<KnowledgeEntryRow>`
      SELECT * FROM knowledge_entries
      ORDER BY pinned DESC, updated_at DESC
    `.pipe(Effect.mapError(mapSqlError("list")));

      const filtered = rows
        .map(rowToEntrySummary)
        .filter((entry) => {
          if (scopeFilter === "global") return entry.scope === "global";
          if (scopeFilter === "project") {
            return (
              entry.scope === "project" && (projectId === null || entry.projectId === projectId)
            );
          }
          if (scopeFilter === "thread") {
            return (
              entry.scope === "thread" &&
              resolvedRootThreadId !== null &&
              entry.threadId === resolvedRootThreadId
            );
          }
          if (entry.scope === "global") return true;
          if (entry.scope === "project") return projectId === null || entry.projectId === projectId;
          return resolvedRootThreadId !== null && entry.threadId === resolvedRootThreadId;
        })
        .filter((entry) => matchesQuery(entry, input.query ?? ""));

      const limit = input.limit && input.limit > 0 ? input.limit : DEFAULT_LIST_LIMIT;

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
        entries: filtered.slice(0, limit),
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
        sourceThreadId: input.sourceThreadId ?? (input.scope === "thread" ? target.threadId : null),
        sourceFiles: input.sourceFiles ?? [],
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

  const proposePromote: KnowledgeService["Service"]["proposePromote"] = Effect.fn(
    "KnowledgeService.proposePromote",
  )(function* (input, actor = USER_ACTOR) {
    const sourceRootThreadId = input.sourceThreadId
      ? yield* resolveTaskRootThreadId(input.sourceThreadId)
      : null;

    let targetProjectId: ProjectId | null =
      input.targetScope === "global" ? null : (input.targetProjectId ?? null);

    if (input.targetScope === "project" && !targetProjectId && sourceRootThreadId) {
      const shell = yield* getThreadShellOrNull(sourceRootThreadId);
      if (shell) {
        targetProjectId = shell.projectId;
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
    if (input.mode === "update") {
      if (!resolvedTargetEntryId) {
        return yield* new KnowledgeOperationError({
          operation: "proposePromote",
          reason: "invalid_input",
          detail: "targetEntryId is required when mode is 'update'.",
        });
      }
      yield* loadEntryRow(resolvedTargetEntryId, "proposePromote");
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
    const shouldAutoApprove = settings.knowledgeAutoApprovePromote === true;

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
        kind: "markdown",
        mountedRelativePath: null,
        attachmentName: null,
        attachmentMimeType: null,
        attachmentSizeBytes: null,
        tags,
        pinned: false,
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

    yield* sql`
      INSERT INTO knowledge_proposals (
        id, target_scope, target_project_id, mode, target_entry_id,
        source_thread_id, source_entry_id, title, summary, content,
        tags_json, source_files_json, rationale, author_kind, author_label,
        status, applied_entry_id, applied_history_id, created_at, reviewed_at
      )
      VALUES (
        ${proposalId}, ${input.targetScope}, ${targetProjectId}, ${input.mode}, ${resolvedTargetEntryId},
        ${sourceRootThreadId}, ${input.sourceEntryId ?? null}, ${input.title.trim()}, ${summaryText}, ${input.content},
        ${tagsJson}, ${sourceFilesJson}, ${rationale}, ${actor.kind}, ${actor.label},
        ${status}, ${appliedEntryId}, ${appliedHistoryId}, ${timestamp}, ${reviewedAt}
      )
    `.pipe(Effect.mapError(mapSqlError("proposePromote")));

    const rows = yield* sql<KnowledgeProposalRow>`
      SELECT * FROM knowledge_proposals WHERE id = ${proposalId} LIMIT 1
    `.pipe(Effect.mapError(mapSqlError("proposePromote")));
    return yield* hydrateProposal(rows[0]!);
  });

  const distillThread: KnowledgeService["Service"]["distillThread"] = Effect.fn(
    "KnowledgeService.distillThread",
  )(function* (input, actor = USER_ACTOR) {
    const rootThreadId = yield* resolveTaskRootThreadId(input.threadId);
    const shell = yield* getThreadShellOrNull(rootThreadId);
    const threadTitle = shell && shell.title.trim() ? shell.title.trim() : `任务 ${rootThreadId}`;

    const threadEntriesResult = yield* list({
      scope: "thread",
      projectId: input.projectId,
      threadId: rootThreadId,
      limit: 30,
    });

    const sections: string[] = [
      `# ${threadTitle}: 知识沉淀`,
      "",
      `> 来源任务：\`${rootThreadId}\``,
      "",
    ];

    if (threadEntriesResult.entries.length > 0) {
      sections.push("## 任务共享黑板要点", "");
      for (const entry of threadEntriesResult.entries) {
        const detail = yield* read({ entryId: entry.id, maxChars: 2_500 });
        sections.push(
          `### ${entry.title}`,
          "",
          entry.summary ? `**摘要**：${entry.summary}\n` : "",
          detail.content.trim(),
          "",
        );
      }
    } else {
      sections.push(
        "## 关键变更与结论",
        "",
        `- 本提案由任务「${threadTitle}」一键提炼生成，请结合交付物补充架构约定、业务规则或后续任务需知结论。`,
        "",
      );
    }

    const sourceFiles = normalizeTags(
      threadEntriesResult.entries.flatMap((entry) => entry.sourceFiles),
    );
    const summary =
      threadEntriesResult.entries.length > 0
        ? `汇总「${threadTitle}」的 ${threadEntriesResult.entries.length} 条任务共享黑板结论。`
        : `沉淀任务「${threadTitle}」的关键结论与可复用经验。`;

    return yield* proposePromote(
      {
        targetScope: input.targetScope ?? "project",
        targetProjectId: (input.targetScope ?? "project") === "project" ? input.projectId : null,
        mode: "create",
        sourceThreadId: rootThreadId,
        title: `${threadTitle}: 任务沉淀`,
        summary,
        content: sections.join("\n"),
        tags: ["distilled", "task-summary"],
        sourceFiles,
        rationale: `从任务「${threadTitle}」提炼，供后续任务按需查阅并可回溯原任务。`,
      },
      actor,
    );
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
      const applied = yield* writeEntryInternal({
        entryId: row.target_entry_id ? KnowledgeEntryId.make(row.target_entry_id) : undefined,
        scope: row.target_scope,
        projectId: row.target_project_id ? ProjectId.make(row.target_project_id) : null,
        threadId: null,
        title: nextTitle,
        summary: nextSummary,
        content: nextContent,
        kind: "markdown",
        mountedRelativePath: null,
        attachmentName: null,
        attachmentMimeType: null,
        attachmentSizeBytes: null,
        tags: parseJsonStringArray(row.tags_json),
        pinned: false,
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

    const applied = yield* writeEntryInternal({
      entryId,
      scope: historyRow.scope,
      projectId: historyRow.project_id ? ProjectId.make(historyRow.project_id) : null,
      threadId: historyRow.thread_id ? ThreadId.make(historyRow.thread_id) : null,
      title: historyRow.previous_title,
      summary: historyRow.previous_summary ?? "",
      content: historyRow.previous_content,
      kind: "markdown",
      mountedRelativePath: null,
      attachmentName: null,
      attachmentMimeType: null,
      attachmentSizeBytes: null,
      tags: [],
      pinned: false,
      actor,
      sourceThreadId: historyRow.source_thread_id
        ? ThreadId.make(historyRow.source_thread_id)
        : null,
      sourceFiles: [],
      historyAction: "revert",
    });

    return { reverted: true, deletedEntryId: null, entry: applied.detail };
  });

  const buildPromptIndex: KnowledgeService["Service"]["buildPromptIndex"] = Effect.fn(
    "KnowledgeService.buildPromptIndex",
  )(function* (input) {
    const maxBytes = Math.max(400, input.maxBytes ?? DEFAULT_PROMPT_INDEX_MAX_BYTES);
    const listed = yield* list({
      scope: "all",
      projectId: input.projectId,
      threadId: input.threadId,
      limit: 80,
    }).pipe(
      Effect.orElseSucceed((): KnowledgeListResult => ({
        entries: [],
        pendingProposalCount: 0,
        resolvedRootThreadId: null,
      })),
    );
    if (listed.entries.length === 0) return "";

    const scopeWeight: Record<KnowledgeScope, number> = {
      thread: 0,
      project: 1,
      global: 2,
    };
    const ordered = [...listed.entries].sort((a, b) => {
      const scopeDiff = scopeWeight[a.scope] - scopeWeight[b.scope];
      if (scopeDiff !== 0) return scopeDiff;
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

    const header =
      "## Shared Knowledge Index (call `knowledge_read` on demand; use `knowledge_write` to share context with subagents)\n";
    let result = header;
    let included = 0;

    for (const entry of ordered) {
      const compactSummary = entry.summary.replace(/\s+/g, " ").trim().slice(0, 88);
      const sourceNote =
        entry.sourceThreadId && entry.scope !== "thread" ? ` [src:${entry.sourceThreadId}]` : "";
      const line = `- [${entry.id}] (${entry.scope}) ${entry.title}${compactSummary ? `: ${compactSummary}` : ""}${sourceNote}\n`;
      const reserveFooter =
        included + 1 < ordered.length
          ? `...and ${ordered.length - included - 1} more entries; call \`knowledge_index\` to search.\n`
          : "";
      if (Buffer.byteLength(result + line + reserveFooter, "utf8") > maxBytes) {
        break;
      }
      result += line;
      included++;
    }

    if (included < ordered.length) {
      result += `...and ${ordered.length - included} more entries; call \`knowledge_index\` to search.\n`;
    }
    return result.trimEnd();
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
    buildPromptIndex,
  });
});

export const layer = Layer.effect(KnowledgeService, make);
