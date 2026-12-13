import {
  type FileAttributionAction,
  type FileAttributionRole,
  FileMetadataError,
  type FileMetadataGenerateInput,
  type FileMetadataGenerateResult,
  type FileMetadataListInput,
  type FileMetadataListResult,
  type FileMetadataUpdateSummaryInput,
  type FileSemanticMeta,
  type FileSummarySource,
  type ProjectId,
  type RunId,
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

import * as ProjectionStoreV2 from "../orchestration-v2/ProjectionStore.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import { extractHeuristicFileSummary, shouldSkipLlmForPath } from "./FileSummaryHeuristics.ts";

const MAX_GENERATE_BATCH = 20;
const MAX_SNIPPET_BYTES = 4_096;
const MAX_LLM_FILE_BYTES = 64 * 1024;
const GENERATE_CONCURRENCY = 2;

interface FileMetadataRow {
  readonly workspace_root: string;
  readonly relative_path: string;
  readonly project_id: string | null;
  readonly summary: string | null;
  readonly summary_source: FileSummarySource | null;
  readonly content_fingerprint: string | null;
  readonly last_thread_id: string | null;
  readonly last_agent_role: FileAttributionRole | null;
  readonly last_agent_label: string | null;
  readonly last_provider_name: string | null;
  readonly last_model_name: string | null;
  readonly last_action: FileAttributionAction | null;
  readonly attribution_updated_at: string | null;
  readonly updated_at: string;
}

interface MountedKnowledgeRow {
  readonly mounted_relative_path: string | null;
  readonly summary: string;
  readonly updated_at: string;
}

function normalizeRelativePath(raw: string): string | null {
  const cleaned = raw.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.split("/").includes("..")) return null;
  return cleaned;
}

function rowToMeta(row: FileMetadataRow): FileSemanticMeta {
  const attribution =
    row.last_thread_id && row.last_agent_role && row.last_action && row.attribution_updated_at
      ? {
          threadId: ThreadId.make(row.last_thread_id),
          agentRole: row.last_agent_role,
          agentLabel:
            row.last_agent_label ?? (row.last_agent_role === "subagent" ? "子代理" : "主控"),
          providerName: row.last_provider_name,
          modelName: row.last_model_name,
          action: row.last_action,
          updatedAt: row.attribution_updated_at,
        }
      : null;

  return {
    relativePath: row.relative_path,
    summary: row.summary,
    summarySource: row.summary_source,
    attribution,
    updatedAt: row.updated_at,
  };
}

function mapSqlError(operation: string) {
  return (cause: unknown) =>
    new FileMetadataError({
      operation,
      reason: "io_error",
      detail: "Workspace file metadata storage failed.",
      cause,
    });
}

function cleanLlmPhrase(raw: string): string | null {
  const singleLine = raw
    .replace(/^["'「『]+|["'」』]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!singleLine) return null;
  return singleLine.length <= 72 ? singleLine : `${singleLine.slice(0, 71).trimEnd()}…`;
}

function isCreationOperation(operation: string): boolean {
  const normalized = operation.trim().toLowerCase();
  return (
    normalized === "create" ||
    normalized === "created" ||
    normalized === "add" ||
    normalized === "added" ||
    normalized === "a"
  );
}

function isDeletionOperation(operation: string): boolean {
  const normalized = operation.trim().toLowerCase();
  return normalized === "delete" || normalized === "deleted" || normalized === "d";
}

function isNewFileUnifiedDiff(diffStr: string | undefined): boolean {
  if (!diffStr) return false;
  return /^---\s+\/dev\/null(?:\r?\n|$)/m.test(diffStr) || /^new file mode /m.test(diffStr);
}

export class FileMetadataService extends Context.Service<
  FileMetadataService,
  {
    readonly list: (
      input: FileMetadataListInput,
    ) => Effect.Effect<FileMetadataListResult, FileMetadataError>;
    readonly generate: (
      input: FileMetadataGenerateInput,
    ) => Effect.Effect<FileMetadataGenerateResult, FileMetadataError>;
    readonly updateSummary: (
      input: FileMetadataUpdateSummaryInput,
    ) => Effect.Effect<FileSemanticMeta, FileMetadataError>;
    readonly recordRunAttributions: (input: {
      readonly cwd: string;
      readonly threadId: ThreadId;
      readonly runId: RunId;
    }) => Effect.Effect<void>;
  }
>()("agentrouter/files/FileMetadataService") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const serverSettings = yield* ServerSettings.ServerSettingsService;
  const projectionStore = yield* ProjectionStoreV2.ProjectionStoreV2;
  const textGeneration = yield* Effect.serviceOption(TextGeneration.TextGeneration);

  const nowIso = Effect.map(DateTime.now, DateTime.formatIso);

  const resolveSafeFile = Effect.fn("FileMetadataService.resolveSafeFile")(function* (
    cwd: string,
    relativePath: string,
  ) {
    const normalized = normalizeRelativePath(relativePath);
    if (!normalized) return null;
    const realRoot = yield* fs.realPath(cwd).pipe(Effect.orElseSucceed(() => path.resolve(cwd)));
    const candidate = path.resolve(realRoot, normalized);
    const relCheck = path.relative(realRoot, candidate);
    if (relCheck.startsWith("..") || path.isAbsolute(relCheck)) return null;
    const stat = yield* fs.stat(candidate).pipe(Effect.orElseSucceed(() => null));
    if (!stat || stat.type !== "File") return null;
    const sizeBytes = Number(stat.size);
    const mtimeMs = Option.isSome(stat.mtime) ? stat.mtime.value.getTime() : 0;
    return {
      normalizedPath: normalized,
      absolutePath: candidate,
      sizeBytes,
      fingerprint: `${mtimeMs}:${sizeBytes}`,
    };
  });

  const readFileHeadSnippet = Effect.fn("FileMetadataService.readFileHeadSnippet")(function* (
    absolutePath: string,
    sizeBytes: number,
  ) {
    if (sizeBytes === 0) return "";
    const bytes = yield* fs.readFile(absolutePath).pipe(Effect.orElseSucceed(() => null));
    if (!bytes) return null;
    const head = bytes.subarray(0, Math.min(bytes.byteLength, MAX_SNIPPET_BYTES));
    // Reject files containing NUL bytes in the leading window as binary.
    if (head.includes(0)) return null;
    return Buffer.from(head).toString("utf8");
  });

  const loadExistingRow = Effect.fn("FileMetadataService.loadExistingRow")(function* (
    workspaceRoot: string,
    relativePath: string,
    operation: string,
  ) {
    const rows = yield* sql<FileMetadataRow>`
      SELECT * FROM workspace_file_metadata
      WHERE workspace_root = ${workspaceRoot} AND relative_path = ${relativePath}
      LIMIT 1
    `.pipe(Effect.mapError(mapSqlError(operation)));
    return rows[0] ?? null;
  });

  const upsertSummaryCache = Effect.fn("FileMetadataService.upsertSummaryCache")(function* (input: {
    readonly workspaceRoot: string;
    readonly relativePath: string;
    readonly projectId: ProjectId | null;
    readonly summary: string | null;
    readonly summarySource: FileSummarySource | null;
    readonly fingerprint: string | null;
  }) {
    const timestamp = yield* nowIso;
    yield* sql`
      INSERT INTO workspace_file_metadata (
        workspace_root, relative_path, project_id, summary, summary_source,
        content_fingerprint, updated_at
      )
      VALUES (
        ${input.workspaceRoot}, ${input.relativePath}, ${input.projectId},
        ${input.summary}, ${input.summarySource}, ${input.fingerprint}, ${timestamp}
      )
      ON CONFLICT (workspace_root, relative_path) DO UPDATE SET
        project_id = COALESCE(excluded.project_id, workspace_file_metadata.project_id),
        summary = excluded.summary,
        summary_source = excluded.summary_source,
        content_fingerprint = COALESCE(excluded.content_fingerprint, workspace_file_metadata.content_fingerprint),
        updated_at = excluded.updated_at
    `.pipe(Effect.mapError(mapSqlError("upsertSummaryCache")));
  });

  const list: FileMetadataService["Service"]["list"] = Effect.fn("FileMetadataService.list")(
    function* (input) {
      const workspaceRoot = path.resolve(input.cwd);
      const uniquePaths = [
        ...new Set(
          input.relativePaths
            .map(normalizeRelativePath)
            .filter((value): value is string => value !== null),
        ),
      ].slice(0, 400);

      const mountedMap = new Map<
        string,
        { readonly summary: string; readonly updatedAt: string }
      >();
      if (input.projectId) {
        const mountedRows = yield* sql<MountedKnowledgeRow>`
          SELECT mounted_relative_path, summary, updated_at
          FROM knowledge_entries
          WHERE scope = 'project'
            AND project_id = ${input.projectId}
            AND mounted_relative_path IS NOT NULL
        `.pipe(Effect.mapError(mapSqlError("list")));
        for (const row of mountedRows) {
          if (row.mounted_relative_path && row.summary.trim()) {
            mountedMap.set(row.mounted_relative_path, {
              summary: row.summary,
              updatedAt: row.updated_at,
            });
          }
        }
      }

      const items = yield* Effect.forEach(
        uniquePaths,
        Effect.fnUntraced(function* (relativePath) {
          const existing = yield* loadExistingRow(workspaceRoot, relativePath, "list");
          if (existing?.summary_source === "manual" && existing.summary) {
            return rowToMeta(existing);
          }

          const mounted = mountedMap.get(relativePath);
          if (mounted) {
            const base = existing
              ? rowToMeta(existing)
              : {
                  relativePath,
                  summary: null,
                  summarySource: null,
                  attribution: null,
                  updatedAt: mounted.updatedAt,
                };
            return {
              ...base,
              summary: mounted.summary,
              summarySource: "knowledge" as const,
            };
          }

          const fileInfo = yield* resolveSafeFile(workspaceRoot, relativePath);
          if (!fileInfo) {
            return existing
              ? rowToMeta(existing)
              : {
                  relativePath,
                  summary: null,
                  summarySource: null,
                  attribution: null,
                  updatedAt: null,
                };
          }

          if (existing?.summary && existing.content_fingerprint === fileInfo.fingerprint) {
            return rowToMeta(existing);
          }

          const snippet = yield* readFileHeadSnippet(fileInfo.absolutePath, fileInfo.sizeBytes);
          const heuristic = extractHeuristicFileSummary({
            relativePath,
            contentSnippet: snippet,
            sizeBytes: fileInfo.sizeBytes,
          });
          if (heuristic.summary) {
            yield* upsertSummaryCache({
              workspaceRoot,
              relativePath,
              projectId: input.projectId ?? null,
              summary: heuristic.summary,
              summarySource: "heuristic",
              fingerprint: fileInfo.fingerprint,
            });
          }
          const refreshed = yield* loadExistingRow(workspaceRoot, relativePath, "list");
          return refreshed
            ? rowToMeta(refreshed)
            : {
                relativePath,
                summary: heuristic.summary,
                summarySource: heuristic.summary ? ("heuristic" as const) : null,
                attribution: null,
                updatedAt: null,
              };
        }),
        { concurrency: 6 },
      );

      return { items };
    },
  );

  const generate: FileMetadataService["Service"]["generate"] = Effect.fn(
    "FileMetadataService.generate",
  )(function* (input) {
    const workspaceRoot = path.resolve(input.cwd);
    const settings = yield* serverSettings.getSettings.pipe(
      Effect.orElseSucceed(() => ({
        fileAutoGenerateSummaries: true,
        textGenerationModelSelection: null,
      })),
    );
    const force = input.force === true;
    const cap = Math.min(Math.max(1, input.maxFiles ?? MAX_GENERATE_BATCH), MAX_GENERATE_BATCH);
    const candidates = [
      ...new Set(
        input.relativePaths
          .map(normalizeRelativePath)
          .filter((value): value is string => value !== null),
      ),
    ].slice(0, cap);

    if (!force && settings.fileAutoGenerateSummaries === false) {
      const listed = yield* list({
        ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
        cwd: workspaceRoot,
        relativePaths: candidates,
      });
      return {
        items: listed.items,
        generatedCount: 0,
        skippedCount: candidates.length,
      };
    }

    let generatedCount = 0;
    let skippedCount = 0;

    const items = yield* Effect.forEach(
      candidates,
      Effect.fnUntraced(function* (relativePath) {
        const existing = yield* loadExistingRow(workspaceRoot, relativePath, "generate");
        if (existing?.summary_source === "manual" && existing.summary) {
          skippedCount++;
          return rowToMeta(existing);
        }

        const fileInfo = yield* resolveSafeFile(workspaceRoot, relativePath);
        if (!fileInfo) {
          skippedCount++;
          return existing
            ? rowToMeta(existing)
            : {
                relativePath,
                summary: null,
                summarySource: null,
                attribution: null,
                updatedAt: null,
              };
        }

        if (
          !force &&
          existing?.summary &&
          existing.content_fingerprint === fileInfo.fingerprint &&
          (existing.summary_source === "llm" || existing.summary_source === "knowledge")
        ) {
          skippedCount++;
          return rowToMeta(existing);
        }

        const snippet = yield* readFileHeadSnippet(fileInfo.absolutePath, fileInfo.sizeBytes);
        const heuristic = extractHeuristicFileSummary({
          relativePath,
          contentSnippet: snippet,
          sizeBytes: fileInfo.sizeBytes,
        });

        let finalSummary = heuristic.summary;
        let finalSource: FileSummarySource = "heuristic";

        const eligibleForLlm =
          snippet !== null &&
          snippet.trim().length > 0 &&
          fileInfo.sizeBytes <= MAX_LLM_FILE_BYTES &&
          !shouldSkipLlmForPath(relativePath) &&
          (force || !heuristic.confident);

        if (
          eligibleForLlm &&
          Option.isSome(textGeneration) &&
          settings.textGenerationModelSelection !== null
        ) {
          const llmResult = yield* textGeneration.value
            .generateThreadTitle({
              cwd: workspaceRoot,
              message: `File path: ${relativePath}\n\nFile excerpt:\n${snippet.slice(0, 2_400)}`,
              instructions:
                "Summarize what this single file does in one concise Chinese phrase (at most 24 Chinese characters, no quotes, no trailing period, no em dashes).",
              modelSelection: settings.textGenerationModelSelection,
            })
            .pipe(Effect.orElseSucceed(() => null));
          const phrase = llmResult ? cleanLlmPhrase(llmResult.title) : null;
          if (phrase) {
            finalSummary = phrase;
            finalSource = "llm";
          }
        }

        if (finalSummary) {
          yield* upsertSummaryCache({
            workspaceRoot,
            relativePath,
            projectId: input.projectId ?? null,
            summary: finalSummary,
            summarySource: finalSource,
            fingerprint: fileInfo.fingerprint,
          });
          generatedCount++;
        } else {
          skippedCount++;
        }

        const refreshed = yield* loadExistingRow(workspaceRoot, relativePath, "generate");
        return refreshed
          ? rowToMeta(refreshed)
          : {
              relativePath,
              summary: finalSummary,
              summarySource: finalSummary ? finalSource : null,
              attribution: null,
              updatedAt: null,
            };
      }),
      { concurrency: GENERATE_CONCURRENCY },
    );

    return { items, generatedCount, skippedCount };
  });

  const updateSummary: FileMetadataService["Service"]["updateSummary"] = Effect.fn(
    "FileMetadataService.updateSummary",
  )(function* (input) {
    const workspaceRoot = path.resolve(input.cwd);
    const normalized = normalizeRelativePath(input.relativePath);
    if (!normalized) {
      return yield* new FileMetadataError({
        operation: "updateSummary",
        reason: "invalid_path",
        detail: "Relative path must remain within the workspace.",
      });
    }
    const cleaned = input.summary?.trim() || null;
    const fileInfo = yield* resolveSafeFile(workspaceRoot, normalized);
    yield* upsertSummaryCache({
      workspaceRoot,
      relativePath: normalized,
      projectId: input.projectId ?? null,
      summary: cleaned,
      summarySource: cleaned ? "manual" : null,
      fingerprint: fileInfo?.fingerprint ?? null,
    });
    const refreshed = yield* loadExistingRow(workspaceRoot, normalized, "updateSummary");
    return refreshed
      ? rowToMeta(refreshed)
      : {
          relativePath: normalized,
          summary: cleaned,
          summarySource: cleaned ? "manual" : null,
          attribution: null,
          updatedAt: null,
        };
  });

  const recordRunAttributions: FileMetadataService["Service"]["recordRunAttributions"] = Effect.fn(
    "FileMetadataService.recordRunAttributions",
  )(function* (input) {
    const workspaceRoot = path.resolve(input.cwd);
    const projection = yield* projectionStore
      .getThreadProjection(input.threadId)
      .pipe(Effect.orElseSucceed(() => null));
    if (!projection) return;

    const isSubagent = projection.thread.lineage.relationshipToParent === "subagent";
    const role: FileAttributionRole = isSubagent ? "subagent" : "main";
    const agentLabel = projection.thread.title.trim() || (isSubagent ? "子代理" : "主控 Agent");
    const runRecord = projection.runs.find((candidate) => candidate.id === input.runId);
    const modelSelection = runRecord?.modelSelection ?? projection.thread.modelSelection;
    const providerName = modelSelection.instanceId;
    const modelName = modelSelection.model;
    const timestamp = yield* nowIso;

    const realWorkspaceRoot = yield* fs
      .realPath(workspaceRoot)
      .pipe(Effect.orElseSucceed(() => workspaceRoot));
    const toWorkspaceRelative = (rawPath: string): string | null => {
      if (!path.isAbsolute(rawPath)) return normalizeRelativePath(rawPath);
      const fromLogical = normalizeRelativePath(path.relative(workspaceRoot, rawPath));
      if (fromLogical) return fromLogical;
      return normalizeRelativePath(path.relative(realWorkspaceRoot, rawPath));
    };

    const touched = new Map<string, FileAttributionAction>();
    // Checkpoint Git diffs (`added` vs `modified`) are authoritative over provider tool heuristics.
    for (const item of projection.turnItems) {
      if (item.runId !== input.runId || item.type !== "checkpoint") continue;
      for (const file of item.files) {
        if (isDeletionOperation(file.kind)) continue;
        const rel = toWorkspaceRelative(file.path);
        if (!rel) continue;
        const action: FileAttributionAction = isCreationOperation(file.kind)
          ? "created"
          : "modified";
        if (action === "created" || !touched.has(rel)) {
          touched.set(rel, action);
        }
      }
    }

    for (const item of projection.turnItems) {
      if (item.runId !== input.runId || item.type !== "file_change") continue;
      const rel = toWorkspaceRelative(item.fileName);
      if (!rel) continue;
      const created =
        item.oldStr === "" ||
        isNewFileUnifiedDiff(item.diffStr) ||
        (item.changes?.some((change) => isCreationOperation(change.operation)) ?? false);
      const existing = touched.get(rel);
      if (!existing || (created && existing !== "created")) {
        touched.set(rel, created ? "created" : "modified");
      }
    }

    if (touched.size === 0) return;

    yield* Effect.forEach(
      [...touched.entries()],
      Effect.fnUntraced(function* ([relativePath, action]) {
        yield* sql`
          INSERT INTO workspace_file_metadata (
            workspace_root, relative_path, project_id,
            last_thread_id, last_agent_role, last_agent_label,
            last_provider_name, last_model_name, last_action,
            attribution_updated_at, updated_at
          )
          VALUES (
            ${workspaceRoot}, ${relativePath}, ${projection.thread.projectId},
            ${input.threadId}, ${role}, ${agentLabel},
            ${providerName}, ${modelName}, ${action},
            ${timestamp}, ${timestamp}
          )
          ON CONFLICT (workspace_root, relative_path) DO UPDATE SET
            project_id = COALESCE(excluded.project_id, workspace_file_metadata.project_id),
            last_thread_id = excluded.last_thread_id,
            last_agent_role = excluded.last_agent_role,
            last_agent_label = excluded.last_agent_label,
            last_provider_name = excluded.last_provider_name,
            last_model_name = excluded.last_model_name,
            last_action = excluded.last_action,
            attribution_updated_at = excluded.attribution_updated_at,
            updated_at = excluded.updated_at
        `.pipe(Effect.ignore);
      }),
      { discard: true },
    );
  });

  return FileMetadataService.of({
    list,
    generate,
    updateSummary,
    recordRunAttributions,
  });
});

export const layer = Layer.effect(FileMetadataService, make);
