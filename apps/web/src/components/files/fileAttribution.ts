import type {
  FileAttribution,
  FileSemanticMeta,
  OrchestrationV2TurnItem,
  ProjectEntry,
  ThreadId,
} from "@agentrouter/contracts";

import type { ProcessEvent, ProcessLane } from "../agentrouter-gittree/process-types";

export interface FileAttributionTreeData {
  readonly lanes: readonly ProcessLane[];
  readonly events: readonly ProcessEvent[];
}

export interface LiveFileAttribution extends FileAttribution {
  readonly laneId: string;
  readonly currentThread: boolean;
}

export interface MergedFileSemanticView {
  readonly entry: ProjectEntry;
  readonly relativePath: string;
  readonly summary: string | null;
  readonly summarySource: FileSemanticMeta["summarySource"];
  readonly attribution: LiveFileAttribution | null;
  readonly isTaskInput: boolean;
  readonly isCurrentTaskOutput: boolean;
}

export interface SemanticFileGroup {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly kind: "main" | "subagent" | "input" | "workspace";
  readonly items: readonly MergedFileSemanticView[];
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

function stripMacPrivatePrefix(value: string): string {
  return value.startsWith("/private/tmp/") || value === "/private/tmp"
    ? value.slice("/private".length)
    : value.startsWith("/private/var/") || value === "/private/var"
      ? value.slice("/private".length)
      : value;
}

export function normalizeWorkspacePath(raw: string, workspaceRoot?: string): string | null {
  const trimmed = raw.trim().replace(/\\/g, "/");
  if (!trimmed) return null;
  if (workspaceRoot) {
    const normalizedRoot = workspaceRoot.replace(/\\/g, "/").replace(/\/+$/, "");
    const canonicalTrimmed = stripMacPrivatePrefix(trimmed);
    const canonicalRoot = stripMacPrivatePrefix(normalizedRoot);
    if (trimmed === normalizedRoot || canonicalTrimmed === canonicalRoot) return null;
    if (trimmed.startsWith(`${normalizedRoot}/`)) {
      return trimmed.slice(normalizedRoot.length + 1);
    }
    if (canonicalTrimmed.startsWith(`${canonicalRoot}/`)) {
      return canonicalTrimmed.slice(canonicalRoot.length + 1);
    }
  }
  const stripped = trimmed.replace(/^\.\//, "").replace(/^\/+/, "");
  if (!stripped || stripped.split("/").includes("..")) return null;
  return stripped;
}

export function extractThreadFileAttributions(input: {
  readonly threadId: ThreadId;
  readonly workspaceRoot: string;
  readonly rows: readonly { readonly item: OrchestrationV2TurnItem }[];
  readonly gitTreeData: FileAttributionTreeData;
  readonly workspaceFilePaths: ReadonlySet<string>;
}): {
  readonly attributions: ReadonlyMap<string, LiveFileAttribution>;
  readonly inputFiles: ReadonlySet<string>;
} {
  const attributions = new Map<string, LiveFileAttribution>();
  const inputFiles = new Set<string>();
  const laneById = new Map(input.gitTreeData.lanes.map((lane) => [lane.id, lane] as const));

  for (const event of input.gitTreeData.events) {
    const lane = laneById.get(event.lane);
    if (!lane) continue;
    const timestamp =
      event.detail?.completedAtIso ?? event.detail?.startedAtIso ?? event.evidenceTimestamp ?? "";
    const changedFiles = event.detail?.changedFiles;
    if (changedFiles && changedFiles.length > 0) {
      for (const change of changedFiles) {
        if (isDeletionOperation(change.operation)) continue;
        const rel = normalizeWorkspacePath(change.path, input.workspaceRoot);
        if (!rel) continue;
        const created = isCreationOperation(change.operation);
        const existing = attributions.get(rel);
        const action = created || existing?.action === "created" ? "created" : "modified";
        attributions.set(rel, {
          laneId: lane.id,
          threadId: lane.childThreadId ?? input.threadId,
          agentRole: lane.isSubagent ? "subagent" : "main",
          agentLabel: lane.isSubagent ? lane.name : "主控",
          providerName: lane.providerName ?? null,
          modelName: lane.modelName ?? null,
          action,
          updatedAt: timestamp,
          currentThread: true,
        });
      }
      continue;
    }

    const isFileMutationEvent =
      event.kind === "commit" || event.kind === "artifact" || event.kind === "checkpoint";
    if (!isFileMutationEvent || !event.filePaths || event.filePaths.length === 0) continue;
    for (const fileRef of event.filePaths) {
      const rel = normalizeWorkspacePath(fileRef, input.workspaceRoot);
      if (!rel) continue;
      attributions.set(rel, {
        laneId: lane.id,
        threadId: lane.childThreadId ?? input.threadId,
        agentRole: lane.isSubagent ? "subagent" : "main",
        agentLabel: lane.isSubagent ? lane.name : "主控",
        providerName: lane.providerName ?? null,
        modelName: lane.modelName ?? null,
        action: /create|new|新建|写入/i.test(event.label) ? "created" : "modified",
        updatedAt: timestamp,
        currentThread: true,
      });
    }
  }

  for (const row of input.rows) {
    const item = row.item;
    if (item.type === "file_change") {
      const rel = normalizeWorkspacePath(item.fileName, input.workspaceRoot);
      if (!rel) continue;
      const existing = attributions.get(rel);
      const mainLane = input.gitTreeData.lanes.find((lane) => !lane.isSubagent);
      const created =
        item.oldStr === "" ||
        isNewFileUnifiedDiff(item.diffStr) ||
        (item.changes?.some((c) => isCreationOperation(c.operation)) ?? false);
      if (!existing) {
        attributions.set(rel, {
          laneId: mainLane?.id ?? "main",
          threadId: input.threadId,
          agentRole: "main",
          agentLabel: "主控",
          providerName: mainLane?.providerName ?? null,
          modelName: mainLane?.modelName ?? null,
          action: created ? "created" : "modified",
          updatedAt: String(item.completedAt ?? item.startedAt ?? ""),
          currentThread: true,
        });
      } else if (created && existing.action !== "created") {
        attributions.set(rel, {
          ...existing,
          action: "created",
        });
      }
    } else if (item.type === "checkpoint") {
      const mainLane = input.gitTreeData.lanes.find((lane) => !lane.isSubagent);
      for (const file of item.files) {
        if (isDeletionOperation(file.kind)) continue;
        const rel = normalizeWorkspacePath(file.path, input.workspaceRoot);
        if (!rel) continue;
        const created = isCreationOperation(file.kind);
        const existing = attributions.get(rel);
        if (!existing) {
          attributions.set(rel, {
            laneId: mainLane?.id ?? "main",
            threadId: input.threadId,
            agentRole: "main",
            agentLabel: "主控",
            providerName: mainLane?.providerName ?? null,
            modelName: mainLane?.modelName ?? null,
            action: created ? "created" : "modified",
            updatedAt: String(item.completedAt ?? item.startedAt ?? ""),
            currentThread: true,
          });
        } else if (created && existing.action !== "created") {
          attributions.set(rel, {
            ...existing,
            action: "created",
          });
        }
      }
    } else if (item.type === "user_message") {
      for (const candidate of input.workspaceFilePaths) {
        const base = candidate.slice(candidate.lastIndexOf("/") + 1);
        if (item.text.includes(candidate) || (base.length >= 5 && item.text.includes(base))) {
          inputFiles.add(candidate);
        }
      }
      for (const record of item.context?.records ?? []) {
        if ("path" in record && typeof record.path === "string") {
          const rel = normalizeWorkspacePath(record.path, input.workspaceRoot);
          if (rel) inputFiles.add(rel);
        }
      }
    }
  }

  return { attributions, inputFiles };
}

export function mergeFileSemanticView(input: {
  readonly entries: readonly ProjectEntry[];
  readonly serverMetaByPath: ReadonlyMap<string, FileSemanticMeta>;
  readonly liveAttributions: ReadonlyMap<string, LiveFileAttribution>;
  readonly inputFiles: ReadonlySet<string>;
}): readonly MergedFileSemanticView[] {
  return input.entries.map((entry) => {
    const serverMeta = input.serverMetaByPath.get(entry.path);
    const liveAttr = input.liveAttributions.get(entry.path);
    const persistedAttr: LiveFileAttribution | null = serverMeta?.attribution
      ? {
          ...serverMeta.attribution,
          laneId:
            serverMeta.attribution.agentRole === "subagent"
              ? `persisted:${serverMeta.attribution.threadId}`
              : "main",
          currentThread: false,
        }
      : null;
    const attribution = liveAttr ?? persistedAttr;
    return {
      entry,
      relativePath: entry.path,
      summary: serverMeta?.summary ?? null,
      summarySource: serverMeta?.summarySource ?? null,
      attribution,
      isTaskInput: input.inputFiles.has(entry.path) && !liveAttr,
      isCurrentTaskOutput: Boolean(liveAttr),
    };
  });
}

export function formatAttributionBadge(attribution: FileAttribution): string {
  const rolePrefix = attribution.agentRole === "subagent" ? attribution.agentLabel : "主控";
  const modelPart = attribution.modelName ?? attribution.providerName;
  const actionLabel = attribution.action === "created" ? "生成" : "修改";
  return modelPart
    ? `${rolePrefix} · ${modelPart} (${actionLabel})`
    : `${rolePrefix} (${actionLabel})`;
}

export function buildSemanticFileGroups(
  items: readonly MergedFileSemanticView[],
): readonly SemanticFileGroup[] {
  const fileItems = items.filter((item) => item.entry.kind === "file");
  const mainOutputs: MergedFileSemanticView[] = [];
  const subagentBuckets = new Map<
    string,
    { title: string; subtitle: string | null; items: MergedFileSemanticView[] }
  >();
  const inputs: MergedFileSemanticView[] = [];
  const others: MergedFileSemanticView[] = [];

  for (const item of fileItems) {
    if (item.attribution) {
      if (item.attribution.agentRole === "main") {
        mainOutputs.push(item);
      } else {
        const key = item.attribution.laneId;
        const existing = subagentBuckets.get(key);
        const modelInfo = [item.attribution.providerName, item.attribution.modelName]
          .filter(Boolean)
          .join(" · ");
        if (existing) {
          existing.items.push(item);
        } else {
          subagentBuckets.set(key, {
            title: `子代理: ${item.attribution.agentLabel}`,
            subtitle: modelInfo || null,
            items: [item],
          });
        }
      }
    } else if (item.isTaskInput) {
      inputs.push(item);
    } else {
      others.push(item);
    }
  }

  const groups: SemanticFileGroup[] = [];
  if (mainOutputs.length > 0) {
    const sample = mainOutputs[0]?.attribution;
    const subtitle = [sample?.providerName, sample?.modelName].filter(Boolean).join(" · ") || null;
    groups.push({
      id: "group:main",
      title: "主控 Agent 产出",
      subtitle,
      kind: "main",
      items: mainOutputs,
    });
  }
  for (const [key, bucket] of subagentBuckets.entries()) {
    groups.push({
      id: `group:${key}`,
      title: bucket.title,
      subtitle: bucket.subtitle,
      kind: "subagent",
      items: bucket.items,
    });
  }
  if (inputs.length > 0) {
    groups.push({
      id: "group:inputs",
      title: "任务输入与参考资料",
      subtitle: "对话中引用的源材料",
      kind: "input",
      items: inputs,
    });
  }
  if (others.length > 0) {
    groups.push({
      id: "group:workspace",
      title: "工作区其他文件",
      subtitle: null,
      kind: "workspace",
      items: others,
    });
  }
  return groups;
}
