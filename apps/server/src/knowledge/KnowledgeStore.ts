import {
  type KnowledgeEntrySummary,
  KnowledgeOperationError,
  type KnowledgeScope,
  type ProjectId,
  type ThreadId,
} from "@agentrouter/contracts";
import * as Effect from "effect/Effect";
import type * as FileSystem from "effect/FileSystem";
import type * as Path from "effect/Path";

function sanitizePathSegment(
  value: string,
  field: string,
): Effect.Effect<string, KnowledgeOperationError> {
  const cleaned = value.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!cleaned || cleaned === "." || cleaned === ".." || cleaned.includes("..")) {
    return Effect.fail(
      new KnowledgeOperationError({
        operation: "validatePath",
        reason: "invalid_input",
        detail: `Invalid ${field} segment.`,
      }),
    );
  }
  return Effect.succeed(cleaned);
}

export function sanitizeAttachmentFileName(fileName: string): string {
  const base = fileName.replace(/^.*[/\\]/, "").trim();
  const safe = base.replace(/[\x00-\x1f<>:"|?*]/g, "_").replace(/\.\.+/g, ".");
  return safe && safe !== "." && safe !== ".." ? safe : "attachment.bin";
}

function escapeYamlString(value: string): string {
  return JSON.stringify(value);
}

export function encodeStringArrayJson(values: readonly string[]): string {
  return JSON.stringify(values);
}

export function renderKnowledgeMarkdownFile(
  meta: Omit<KnowledgeEntrySummary, "filePath">,
  body: string,
): string {
  const frontmatterLines = [
    "---",
    `id: ${escapeYamlString(meta.id)}`,
    `scope: ${escapeYamlString(meta.scope)}`,
    ...(meta.projectId ? [`projectId: ${escapeYamlString(meta.projectId)}`] : []),
    ...(meta.threadId ? [`threadId: ${escapeYamlString(meta.threadId)}`] : []),
    `title: ${escapeYamlString(meta.title)}`,
    `summary: ${escapeYamlString(meta.summary)}`,
    `kind: ${escapeYamlString(meta.kind)}`,
    ...(meta.mountedRelativePath
      ? [`mountedRelativePath: ${escapeYamlString(meta.mountedRelativePath)}`]
      : []),
    ...(meta.attachmentName ? [`attachmentName: ${escapeYamlString(meta.attachmentName)}`] : []),
    `tags: ${JSON.stringify(meta.tags)}`,
    `pinned: ${meta.pinned ? "true" : "false"}`,
    `authorKind: ${escapeYamlString(meta.authorKind)}`,
    `authorLabel: ${escapeYamlString(meta.authorLabel)}`,
    ...(meta.sourceThreadId ? [`sourceThreadId: ${escapeYamlString(meta.sourceThreadId)}`] : []),
    ...(meta.sourceFiles.length > 0 ? [`sourceFiles: ${JSON.stringify(meta.sourceFiles)}`] : []),
    `createdAt: ${escapeYamlString(meta.createdAt)}`,
    `updatedAt: ${escapeYamlString(meta.updatedAt)}`,
    "---",
    "",
  ];
  const normalizedBody = body.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  return `${frontmatterLines.join("\n")}${normalizedBody}`;
}

export function stripFrontmatter(raw: string): string {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

export function renderScopeIndexMarkdown(
  scopeLabel: string,
  entries: ReadonlyArray<KnowledgeEntrySummary>,
): string {
  const header = [
    `# Knowledge Index (${scopeLabel})`,
    "",
    "| ID | Title | Summary | Source Thread | Updated |",
    "| :--- | :--- | :--- | :--- | :--- |",
  ];
  const rows = entries.map((entry) => {
    const safeTitle = entry.title.replace(/\|/g, "\\|");
    const safeSummary = entry.summary.replace(/\|/g, "\\|");
    const source = entry.sourceThreadId ?? "-";
    return `| \`${entry.id}\` | ${safeTitle} | ${safeSummary} | ${source} | ${entry.updatedAt} |`;
  });
  return `${[...header, ...rows].join("\n")}\n`;
}

export const resolveScopeDirectory = Effect.fn("KnowledgeStore.resolveScopeDirectory")(function* (
  path: Path.Path,
  input: {
    readonly knowledgeDir: string;
    readonly scope: KnowledgeScope;
    readonly projectId: ProjectId | null;
    readonly threadId: ThreadId | null;
  },
) {
  if (input.scope === "global") {
    return path.join(input.knowledgeDir, "global");
  }
  if (input.scope === "project") {
    if (!input.projectId) {
      return yield* new KnowledgeOperationError({
        operation: "resolveScopeDirectory",
        reason: "invalid_scope",
        detail: "projectId is required for project scope.",
      });
    }
    const safeProject = yield* sanitizePathSegment(input.projectId, "projectId");
    return path.join(input.knowledgeDir, "projects", safeProject);
  }
  if (!input.threadId) {
    return yield* new KnowledgeOperationError({
      operation: "resolveScopeDirectory",
      reason: "invalid_scope",
      detail: "threadId is required for thread scope.",
    });
  }
  const safeThread = yield* sanitizePathSegment(input.threadId, "threadId");
  return path.join(input.knowledgeDir, "threads", safeThread);
});

export const resolveEntryFilePath = Effect.fn("KnowledgeStore.resolveEntryFilePath")(function* (
  path: Path.Path,
  input: {
    readonly knowledgeDir: string;
    readonly scope: KnowledgeScope;
    readonly projectId: ProjectId | null;
    readonly threadId: ThreadId | null;
    readonly entryId: string;
  },
) {
  const scopeDir = yield* resolveScopeDirectory(path, input);
  const safeId = yield* sanitizePathSegment(input.entryId, "entryId");
  return path.join(scopeDir, `${safeId}.md`);
});

export const resolveAttachmentFilePath = Effect.fn("KnowledgeStore.resolveAttachmentFilePath")(
  function* (
    path: Path.Path,
    input: {
      readonly knowledgeDir: string;
      readonly scope: KnowledgeScope;
      readonly projectId: ProjectId | null;
      readonly threadId: ThreadId | null;
      readonly entryId: string;
      readonly fileName: string;
    },
  ) {
    const scopeDir = yield* resolveScopeDirectory(path, input);
    const safeId = yield* sanitizePathSegment(input.entryId, "entryId");
    const safeFileName = sanitizeAttachmentFileName(input.fileName);
    return path.join(scopeDir, "attachments", safeId, safeFileName);
  },
);

export const resolveWorkspaceFileWithinRoot = Effect.fn(
  "KnowledgeStore.resolveWorkspaceFileWithinRoot",
)(function* (
  fs: FileSystem.FileSystem,
  path: Path.Path,
  workspaceRoot: string,
  relativePath: string,
  options?: { readonly operation?: string; readonly preResolvedRealRoot?: string },
) {
  const operation = options?.operation ?? "resolveWorkspaceFile";
  const normalizedRel = relativePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalizedRel || normalizedRel.split("/").includes("..")) {
    return yield* new KnowledgeOperationError({
      operation,
      reason: "invalid_input",
      detail: "Workspace file path must stay within the project workspace.",
    });
  }
  const realRoot =
    options?.preResolvedRealRoot ??
    (yield* fs.realPath(workspaceRoot).pipe(
      Effect.mapError(
        (cause) =>
          new KnowledgeOperationError({
            operation,
            reason: "io_error",
            detail: "Could not resolve workspace root.",
            cause,
          }),
      ),
    ));
  const candidate = path.resolve(realRoot, normalizedRel);
  const lexicalRel = path.relative(realRoot, candidate);
  if (!lexicalRel || lexicalRel.startsWith("..") || path.isAbsolute(lexicalRel)) {
    return yield* new KnowledgeOperationError({
      operation,
      reason: "forbidden",
      detail: "File path resolves outside the project workspace.",
    });
  }
  const realFile = yield* fs.realPath(candidate).pipe(
    Effect.mapError(
      (cause) =>
        new KnowledgeOperationError({
          operation,
          reason: "not_found",
          detail: "File does not exist in workspace.",
          cause,
        }),
    ),
  );
  const relFromRoot = path.relative(realRoot, realFile);
  if (!relFromRoot || relFromRoot.startsWith("..") || path.isAbsolute(relFromRoot)) {
    return yield* new KnowledgeOperationError({
      operation,
      reason: "forbidden",
      detail: "File resolves outside the project workspace.",
    });
  }
  return { normalizedRelativePath: normalizedRel, absolutePath: realFile };
});

export const resolveMountedWorkspaceFile = Effect.fn("KnowledgeStore.resolveMountedWorkspaceFile")(
  function* (
    fs: FileSystem.FileSystem,
    path: Path.Path,
    workspaceRoot: string,
    relativePath: string,
  ) {
    return yield* resolveWorkspaceFileWithinRoot(fs, path, workspaceRoot, relativePath, {
      operation: "mountProjectFile",
    });
  },
);

export const writeKnowledgeFile = Effect.fn("KnowledgeStore.writeKnowledgeFile")(function* (
  fs: FileSystem.FileSystem,
  path: Path.Path,
  filePath: string,
  content: string,
) {
  yield* fs.makeDirectory(path.dirname(filePath), { recursive: true }).pipe(
    Effect.mapError(
      (cause) =>
        new KnowledgeOperationError({
          operation: "writeFile",
          reason: "io_error",
          detail: "Could not create knowledge directory.",
          cause,
        }),
    ),
  );
  yield* fs.writeFileString(filePath, content).pipe(
    Effect.mapError(
      (cause) =>
        new KnowledgeOperationError({
          operation: "writeFile",
          reason: "io_error",
          detail: "Could not write knowledge file.",
          cause,
        }),
    ),
  );
});

export const writeAttachmentBytes = Effect.fn("KnowledgeStore.writeAttachmentBytes")(function* (
  fs: FileSystem.FileSystem,
  path: Path.Path,
  filePath: string,
  bytes: Uint8Array,
) {
  yield* fs.makeDirectory(path.dirname(filePath), { recursive: true }).pipe(
    Effect.mapError(
      (cause) =>
        new KnowledgeOperationError({
          operation: "writeAttachment",
          reason: "io_error",
          detail: "Could not create attachment directory.",
          cause,
        }),
    ),
  );
  yield* fs.writeFile(filePath, bytes).pipe(
    Effect.mapError(
      (cause) =>
        new KnowledgeOperationError({
          operation: "writeAttachment",
          reason: "io_error",
          detail: "Could not save attachment.",
          cause,
        }),
    ),
  );
});
