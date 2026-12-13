import type {
  ModelSelection,
  OrchestrationV2ExecutionNode,
  OrchestrationV2ProjectedTurnItem,
  OrchestrationV2Subagent,
  OrchestrationV2TurnItem,
  ServerProvider,
} from "@agentrouter/contracts";
import { formatModelSlugName, resolveSelectableModel } from "@agentrouter/shared/model";
import { fileBasename } from "@agentrouter/shared/path";
import * as DateTime from "effect/DateTime";
import { translateMessage } from "~/i18n";
import { workspaceMessages } from "~/i18n/domains/workspace";
import { getDisplayModelName, type ModelEsque } from "../chat/providerIconUtils";
import { workspaceFilesForItem, type GitTreeWorkspace } from "./workspaceFiles";
import type {
  ProcessEvent,
  ProcessEventKind,
  ProcessFixture,
  ProcessLane,
  ProcessTraceChangedFile,
  ProcessTraceDetail,
} from "./process-types";

const colors = ["#8b5cf6", "#10b981", "#ec4899", "#3b82f6", "#f59e0b"];
const statusLabelKeys = {
  idle: "gittree.status.idle",
  queued: "gittree.status.queued",
  preparing: "gittree.status.preparing",
  starting: "gittree.status.starting",
  pending: "gittree.status.pending",
  running: "gittree.status.running",
  waiting: "gittree.status.waiting",
  completed: "gittree.status.completed",
  failed: "gittree.status.failed",
  cancelled: "gittree.status.cancelled",
  interrupted: "gittree.status.interrupted",
} as const;
type StatusLabelCode = keyof typeof statusLabelKeys;

function translateStatusLabel(status: string): string | undefined {
  if (!(status in statusLabelKeys)) return undefined;
  return translateMessage(workspaceMessages, statusLabelKeys[status as StatusLabelCode]);
}

const kinds: Readonly<Record<string, ProcessEventKind>> = {
  user_message: "start",
  assistant_message: "artifact",
  reasoning: "activity",
  proposed_plan: "artifact",
  file_change: "artifact",
  command_execution: "tool",
  dynamic_tool: "tool",
  file_search: "tool",
  web_search: "tool",
  checkpoint: "checkpoint",
  error: "error",
  compaction: "compact",
  handoff: "handoff",
  fork: "fork",
  thread_created: "fork",
  subagent: "fork",
  approval_request: "wait",
  user_input_request: "wait",
  secret_request: "wait",
  notification: "activity",
};

function laneColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return colors[hash % colors.length]!;
}

const itemKey = (threadId: string, itemId: string) => `${threadId}:${itemId}`;

export function formatDurationCompact(durationMs: number | null | undefined): string | null {
  if (durationMs === null || durationMs === undefined || !Number.isFinite(durationMs)) return null;
  if (durationMs < 0) return null;
  if (durationMs < 1) return translateMessage(workspaceMessages, "gittree.durationInstant");
  if (durationMs < 1000) return `${Math.round(durationMs)}ms`;
  if (durationMs < 60_000) {
    const seconds = durationMs / 1000;
    return `${seconds.toFixed(seconds < 10 ? 2 : 1)}s`;
  }
  const minutes = Math.floor(durationMs / 60_000);
  const seconds = Math.round((durationMs % 60_000) / 1000);
  return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

function truncateInline(value: string, maxLength = 78): string {
  const collapsed = value.replace(/\s+/g, " ").trim();
  if (collapsed.length <= maxLength) return collapsed;
  return `${collapsed.slice(0, maxLength - 1).trimEnd()}…`;
}

function stripMarkdownLine(value: string): string {
  for (const rawLine of value.split(/\r?\n/)) {
    const cleaned = rawLine
      .replace(/^\s*#{1,6}\s+/, "")
      .replace(/^\s*[-*+]\s+/, "")
      .replace(/^\s*\d+\.\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\*\*|__|~~|[`*]/g, "")
      .trim();
    if (cleaned.length > 0) return cleaned;
  }
  return "";
}

function formatPreviewPayload(value: unknown, maxLength = 3500): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    return trimmed.length <= maxLength ? trimmed : `${trimmed.slice(0, maxLength)}…`;
  }
  try {
    const serialized = JSON.stringify(value, null, 2);
    if (!serialized || serialized === "{}" || serialized === "[]") return null;
    return serialized.length <= maxLength ? serialized : `${serialized.slice(0, maxLength)}…`;
  } catch {
    return String(value);
  }
}

export function formatCompactProviderName(providerName: string | null | undefined): string | null {
  const trimmed = providerName?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/\s+CLI$/i, "").trim() || trimmed;
}

function humanizeProviderInstanceId(instanceId: string | null | undefined): string | null {
  if (!instanceId) return null;
  const cleaned = instanceId
    .replace(/^acpRegistry_/i, "")
    .replace(/^provider[_:-]/i, "")
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .trim();
  if (!cleaned) return null;
  return cleaned
    .split(/\s+/)
    .map((word) =>
      word.toLowerCase() === "cli"
        ? "CLI"
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}

export interface TraceProviderCatalogEntry {
  readonly instanceId: ServerProvider["instanceId"];
  readonly driver: ServerProvider["driver"];
  readonly displayName?: ServerProvider["displayName"];
  readonly models: readonly ModelEsque[];
}

export function resolveModelDisplay(input: {
  readonly providers?: readonly TraceProviderCatalogEntry[] | undefined;
  readonly providerInstanceId?: string | null | undefined;
  readonly model?: string | null | undefined;
  readonly modelSelection?: ModelSelection | null | undefined;
}): { readonly modelName: string | null; readonly providerName: string | null } {
  const providers = input.providers ?? [];
  const instanceId = input.modelSelection?.instanceId ?? input.providerInstanceId ?? null;
  const rawModel = (input.modelSelection?.model ?? input.model ?? "").trim();
  const provider = instanceId
    ? providers.find((candidate) => candidate.instanceId === instanceId)
    : undefined;
  const providerName = formatCompactProviderName(
    provider?.displayName ?? humanizeProviderInstanceId(instanceId),
  );

  if (provider && rawModel) {
    const resolvedSlug = resolveSelectableModel(provider.driver, rawModel, provider.models);
    const matched = provider.models.find(
      (candidate) => candidate.slug === resolvedSlug || candidate.slug === rawModel,
    );
    if (matched) {
      return {
        modelName: getDisplayModelName(matched),
        providerName,
      };
    }
  }

  if (rawModel) {
    for (const candidateProvider of providers) {
      const matched = candidateProvider.models.find((candidate) => candidate.slug === rawModel);
      if (matched) {
        return {
          modelName: getDisplayModelName(matched),
          providerName: providerName ?? formatCompactProviderName(candidateProvider.displayName),
        };
      }
    }
    if (!/^\d+$/.test(rawModel)) {
      return {
        modelName: formatModelSlugName(rawModel),
        providerName,
      };
    }
  }

  return {
    modelName: providerName ?? (rawModel || null),
    providerName,
  };
}

function cleanSubagentFallbackName(rawId: string): string {
  let decoded = rawId;
  try {
    decoded = decodeURIComponent(rawId);
  } catch {
    decoded = rawId;
  }
  const segments = decoded.split(":").filter(Boolean);
  const tail = segments.at(-1) ?? decoded;
  return tail.length > 36 ? `${tail.slice(0, 35)}…` : tail;
}

function readStringField(record: unknown, keys: readonly string[]): string | null {
  if (!record || typeof record !== "object") return null;
  const obj = record as Record<string, unknown>;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) return val.trim();
  }
  return null;
}

function buildOneLineSummary(
  item: OrchestrationV2TurnItem,
  subagentById: ReadonlyMap<string, OrchestrationV2Subagent>,
): string {
  switch (item.type) {
    case "user_message": {
      const preview = truncateInline(stripMarkdownLine(item.text) || item.text, 64);
      return preview
        ? translateMessage(workspaceMessages, "gittree.summaryUserPrompt", { preview })
        : translateMessage(workspaceMessages, "gittree.summaryUserPromptEmpty");
    }
    case "dynamic_tool": {
      const toolName = item.toolName ?? "";
      const lower = toolName.toLowerCase();
      if (lower === "read" || lower === "read_file" || lower.endsWith(".read_file")) {
        const path =
          readStringField(item.input, ["path", "file_path", "filePath"]) ??
          item.title?.replace(/^Read\s+/i, "").trim() ??
          "";
        if (path) {
          return translateMessage(workspaceMessages, "gittree.summaryReadFile", {
            file: fileBasename(path),
          });
        }
      }
      if (lower.includes("delegate_task")) {
        const target =
          readStringField(item.input, ["title", "clientRequestId", "role"]) ??
          translateMessage(workspaceMessages, "gittree.subagentLabel");
        return translateMessage(workspaceMessages, "gittree.summaryDelegateTask", {
          target: truncateInline(target, 48),
        });
      }
      if (lower.includes("orchestrator_capabilities")) {
        return translateMessage(workspaceMessages, "gittree.summaryOrchestratorCaps");
      }
      if (lower.includes("task_status")) {
        return translateMessage(workspaceMessages, "gittree.summaryTaskStatus");
      }
      const cleanTool = toolName.replace(/^t3-code\./, "").replaceAll("_", " ") || "tool";
      const hint = readStringField(item.input, ["path", "file_path", "query", "url", "command"]);
      const base = translateMessage(workspaceMessages, "gittree.summaryToolCall", {
        tool: cleanTool,
      });
      return hint ? `${base} · ${truncateInline(hint, 40)}` : base;
    }
    case "command_execution": {
      if (item.title === "Workspace ready" && !item.input.trim()) {
        return translateMessage(workspaceMessages, "gittree.summaryWorkspaceReady");
      }
      const cmdLine = truncateInline(item.input.split(/\r?\n/)[0] ?? item.input, 60);
      return cmdLine
        ? translateMessage(workspaceMessages, "gittree.summaryCommand", { command: cmdLine })
        : translateMessage(workspaceMessages, "gittree.summaryWorkspaceReady");
    }
    case "file_change": {
      const files =
        item.changes && item.changes.length > 0
          ? item.changes.map((c) => fileBasename(c.path))
          : [fileBasename(item.fileName)];
      const first = files[0] ?? item.fileName;
      const stats =
        item.additions !== undefined || item.deletions !== undefined
          ? ` (+${item.additions ?? 0} -${item.deletions ?? 0})`
          : "";
      if (files.length > 1) {
        return `${translateMessage(workspaceMessages, "gittree.summaryFileChangeMulti", {
          count: files.length,
          file: first,
        })}${stats}`;
      }
      return `${translateMessage(workspaceMessages, "gittree.summaryFileChangeSingle", {
        file: first,
      })}${stats}`;
    }
    case "subagent": {
      const subagent = subagentById.get(item.subagentId);
      const name =
        subagent?.title?.trim() || item.title?.trim() || cleanSubagentFallbackName(item.subagentId);
      return translateMessage(workspaceMessages, "gittree.summarySubagent", {
        name: truncateInline(name, 52),
      });
    }
    case "approval_request": {
      const reason = truncateInline(item.prompt ?? item.reason ?? "", 56);
      return reason
        ? translateMessage(workspaceMessages, "gittree.summaryApproval", { reason })
        : translateMessage(workspaceMessages, "gittree.summaryApprovalDefault");
    }
    case "user_input_request":
      return translateMessage(workspaceMessages, "gittree.summaryUserInput");
    case "reasoning": {
      const preview = truncateInline(stripMarkdownLine(item.text) || item.text, 64);
      return preview
        ? translateMessage(workspaceMessages, "gittree.summaryReasoning", { preview })
        : translateMessage(workspaceMessages, "gittree.summaryReasoningDefault");
    }
    case "assistant_message": {
      const preview = truncateInline(stripMarkdownLine(item.text), 64);
      return preview
        ? translateMessage(workspaceMessages, "gittree.summaryAssistant", { preview })
        : translateMessage(workspaceMessages, "gittree.summaryAssistantDefault");
    }
    case "checkpoint": {
      const count = item.filesTotal?.count ?? item.files.length;
      return count > 0
        ? translateMessage(workspaceMessages, "gittree.summaryCheckpointFiles", { count })
        : translateMessage(workspaceMessages, "gittree.summaryCheckpointEmpty");
    }
    case "notification": {
      const preview = truncateInline(item.title ?? item.summary ?? "", 64);
      return translateMessage(workspaceMessages, "gittree.summaryNotification", {
        preview: preview || item.source.kind,
      });
    }
    case "file_search":
      return translateMessage(workspaceMessages, "gittree.summaryFileSearch", {
        pattern: truncateInline(item.pattern ?? "*", 52),
      });
    case "web_search":
      return translateMessage(workspaceMessages, "gittree.summaryWebSearch", {
        pattern: truncateInline(item.patterns?.join(", ") ?? "", 52),
      });
    case "error":
      return translateMessage(workspaceMessages, "gittree.summaryError", {
        message: truncateInline(item.failure.message, 60),
      });
    case "compaction":
      return translateMessage(workspaceMessages, "gittree.summaryCompaction");
    case "handoff":
      return translateMessage(workspaceMessages, "gittree.summaryHandoff");
    case "proposed_plan":
    case "todo_list":
      return translateMessage(workspaceMessages, "gittree.summaryPlan");
    default:
      return item.title?.trim() || item.type.replaceAll("_", " ");
  }
}

function buildEventLabel(
  item: OrchestrationV2TurnItem,
  subagentById: ReadonlyMap<string, OrchestrationV2Subagent>,
): string {
  const rawTitle = item.title?.trim() ?? "";
  if (rawTitle && rawTitle !== "Ran command" && rawTitle !== "Changed files") {
    return rawTitle;
  }
  switch (item.type) {
    case "user_message":
      return translateMessage(workspaceMessages, "gittree.summaryUserPromptEmpty");
    case "assistant_message":
      return translateMessage(workspaceMessages, "gittree.summaryAssistantDefault");
    case "reasoning":
      return translateMessage(workspaceMessages, "gittree.summaryReasoningDefault");
    case "checkpoint":
      return translateMessage(workspaceMessages, "gittree.event.checkpoint");
    case "approval_request":
      return translateMessage(workspaceMessages, "gittree.summaryApprovalDefault");
    case "user_input_request":
      return translateMessage(workspaceMessages, "gittree.summaryUserInput");
    case "command_execution":
      return rawTitle || translateMessage(workspaceMessages, "gittree.sectionCommand");
    case "file_change":
      return translateMessage(workspaceMessages, "gittree.summaryFileChangeSingle", {
        file: fileBasename(item.fileName),
      });
    case "subagent": {
      const subagent = subagentById.get(item.subagentId);
      return subagent?.title?.trim() || cleanSubagentFallbackName(item.subagentId);
    }
    case "dynamic_tool": {
      const toolName = item.toolName ?? "";
      const lower = toolName.toLowerCase();
      if (lower.includes("delegate_task")) {
        const target = readStringField(item.input, ["title", "clientRequestId"]);
        return target
          ? translateMessage(workspaceMessages, "gittree.summaryDelegateTask", {
              target: truncateInline(target, 40),
            })
          : translateMessage(workspaceMessages, "gittree.subagentLabel");
      }
      if (lower.includes("orchestrator_capabilities")) {
        return translateMessage(workspaceMessages, "gittree.summaryOrchestratorCaps");
      }
      if (lower.includes("task_status")) {
        return translateMessage(workspaceMessages, "gittree.summaryTaskStatus");
      }
      const clean = toolName.replace(/^t3-code\./, "").replaceAll("_", " ");
      return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Tool call";
    }
    case "notification":
      return item.summary ? truncateInline(item.summary, 48) : item.source.kind;
    default: {
      const fallback = item.type.replaceAll("_", " ");
      return fallback.charAt(0).toUpperCase() + fallback.slice(1);
    }
  }
}

function buildTraceDetail(input: {
  readonly item: OrchestrationV2TurnItem;
  readonly durationMs: number | null;
  readonly modelName: string | null;
  readonly providerName: string | null;
  readonly subagentById: ReadonlyMap<string, OrchestrationV2Subagent>;
  readonly threadId: string;
}): ProcessTraceDetail {
  const { item, durationMs, modelName, providerName, subagentById, threadId } = input;
  const base: ProcessTraceDetail = {
    itemType: item.type,
    statusCode: item.status,
    modelName,
    providerName,
    startedAtIso: item.startedAt ? DateTime.formatIso(item.startedAt) : null,
    completedAtIso: item.completedAt ? DateTime.formatIso(item.completedAt) : null,
    durationMs,
  };

  switch (item.type) {
    case "command_execution":
      return {
        ...base,
        command: item.input.trim() || null,
        outputPreview: formatPreviewPayload(item.output),
        exitCode: item.exitCode ?? null,
      };
    case "dynamic_tool":
      return {
        ...base,
        toolName: item.toolName,
        inputPreview: formatPreviewPayload(item.input),
        outputPreview: formatPreviewPayload(item.output),
      };
    case "file_change": {
      const changedFiles: ProcessTraceChangedFile[] =
        item.changes && item.changes.length > 0
          ? item.changes.map((c) => ({
              operation: c.operation,
              path: c.path,
            }))
          : [
              {
                operation: "update",
                path: item.fileName,
                ...(item.additions !== undefined ? { additions: item.additions } : {}),
                ...(item.deletions !== undefined ? { deletions: item.deletions } : {}),
              },
            ];
      return {
        ...base,
        changedFiles,
        outputPreview: formatPreviewPayload(item.diffStr),
      };
    }
    case "checkpoint":
      return {
        ...base,
        changedFiles: item.files.map((file) => ({
          operation: file.kind,
          path: file.path,
          additions: file.additions,
          deletions: file.deletions,
        })),
      };
    case "subagent": {
      const subagent = subagentById.get(item.subagentId);
      return {
        ...base,
        subagentId: item.subagentId,
        subagentChildThreadId: item.childThreadId ?? subagent?.childThreadId ?? null,
        subagentLaneId: `${threadId}:${item.subagentId}`,
        subagentPrompt: formatPreviewPayload(item.prompt || subagent?.prompt),
        subagentResult: formatPreviewPayload(item.result ?? subagent?.result),
      };
    }
    case "assistant_message":
    case "user_message":
    case "reasoning":
      return {
        ...base,
        textPreview: formatPreviewPayload(item.text),
      };
    case "proposed_plan":
      return {
        ...base,
        textPreview: formatPreviewPayload(item.markdown),
      };
    case "approval_request":
      return {
        ...base,
        textPreview: formatPreviewPayload(
          [item.prompt, item.reason].filter(Boolean).join("\n\n") || item.requestKind,
        ),
      };
    case "user_input_request":
      return {
        ...base,
        inputPreview: formatPreviewPayload(item.questions),
      };
    case "file_search":
      return {
        ...base,
        inputPreview: item.pattern ?? null,
        outputPreview: formatPreviewPayload(item.results?.slice(0, 20)),
      };
    case "web_search":
      return {
        ...base,
        inputPreview: item.patterns?.join("\n") ?? null,
        outputPreview: formatPreviewPayload(item.results?.slice(0, 10)),
      };
    case "error":
      return {
        ...base,
        errorMessage: item.failure.message,
        errorCode: item.failure.code ?? item.failure.class,
      };
    case "notification":
      return {
        ...base,
        textPreview: formatPreviewPayload(item.detail ?? item.summary),
      };
    case "compaction":
    case "handoff":
      return {
        ...base,
        textPreview: formatPreviewPayload(item.summary),
      };
    default:
      return base;
  }
}

export interface ProjectGitTreeOptions {
  readonly subagents?: readonly OrchestrationV2Subagent[] | undefined;
  readonly providers?: readonly TraceProviderCatalogEntry[] | undefined;
  readonly mainModelSelection?: ModelSelection | null | undefined;
}

function projectRowsToEvents(input: {
  readonly rows: readonly OrchestrationV2ProjectedTurnItem[];
  readonly laneOf: (row: OrchestrationV2ProjectedTurnItem) => string;
  readonly modelByLane: ReadonlyMap<
    string,
    { readonly modelName: string | null; readonly providerName: string | null }
  >;
  readonly subagentById: ReadonlyMap<string, OrchestrationV2Subagent>;
  readonly workspace?: GitTreeWorkspace | undefined;
}): ProcessEvent[] {
  const unique = new Map<string, OrchestrationV2ProjectedTurnItem>();
  for (const row of input.rows) unique.set(itemKey(row.sourceThreadId, row.sourceItemId), row);
  const ordered = [...unique.values()].sort((a, b) => a.position - b.position);

  return ordered.map((row, index): ProcessEvent => {
    const item = row.item;
    const durationMs =
      item.startedAt && item.completedAt
        ? Math.max(
            0,
            DateTime.toEpochMillis(item.completedAt) - DateTime.toEpochMillis(item.startedAt),
          )
        : null;
    const durationLabel = formatDurationCompact(durationMs);
    const status = translateStatusLabel(item.status) ?? item.status;
    const lane = input.laneOf(row);
    const label = buildEventLabel(item, input.subagentById);
    const oneLineSummary = buildOneLineSummary(item, input.subagentById);
    const parentKey = item.parentItemId ? itemKey(row.sourceThreadId, item.parentItemId) : null;
    const laneModel = input.modelByLane.get(lane) ?? { modelName: null, providerName: null };
    const eventModel =
      item.type === "subagent"
        ? (input.modelByLane.get(`${row.sourceThreadId}:${item.subagentId}`) ?? laneModel)
        : laneModel;

    return {
      id: itemKey(row.sourceThreadId, row.sourceItemId),
      filePaths:
        input.workspace && row.visibility === "local"
          ? workspaceFilesForItem(item, input.workspace)
          : [],
      source: {
        sourceThreadId: row.sourceThreadId,
        sourceItemId: row.sourceItemId,
        entryId:
          item.type === "assistant_message" || item.type === "user_message"
            ? item.messageId
            : item.id,
      },
      index,
      row: index,
      time: index,
      lane,
      actor: lane,
      kind: kinds[item.type] ?? "activity",
      label,
      oneLineSummary,
      durationMs,
      durationLabel,
      summary:
        item.toolOutcome === "unknown_after_restart"
          ? translateMessage(workspaceMessages, "gittree.outcomeUnknownAfterRestart")
          : `${status} · ${
              durationMs !== null && durationMs >= 0
                ? translateMessage(workspaceMessages, "gittree.durationSeconds", {
                    seconds: (durationMs / 1000).toFixed(1),
                  })
                : translateMessage(workspaceMessages, "gittree.unknownDuration")
            }`,
      running: item.status === "running",
      fail: item.status === "failed",
      unverified: item.status === "cancelled" || item.status === "interrupted",
      statusCode: item.status,
      ...(parentKey && unique.has(parentKey) ? { reference: parentKey } : {}),
      evidenceTimestamp: item.startedAt
        ? DateTime.formatIso(item.startedAt)
        : translateMessage(workspaceMessages, "gittree.timeUnavailable"),
      ...(eventModel.modelName ? { evidenceModel: eventModel.modelName } : {}),
      detail: buildTraceDetail({
        item,
        durationMs,
        modelName: eventModel.modelName,
        providerName: eventModel.providerName,
        subagentById: input.subagentById,
        threadId: row.sourceThreadId,
      }),
      nativeNode: {
        id: itemKey(row.sourceThreadId, row.sourceItemId),
        parentId: parentKey && unique.has(parentKey) ? parentKey : null,
        depth: 0,
        timestamp: item.startedAt ? DateTime.formatIso(item.startedAt) : "",
      },
    };
  });
}

/** Project a subagent's own child-thread items into rich trace events. */
export function projectSubagentTraceEvents(input: {
  readonly rows: readonly OrchestrationV2ProjectedTurnItem[];
  readonly laneId: string;
  readonly modelName: string | null;
  readonly providerName: string | null;
  readonly workspace?: GitTreeWorkspace | undefined;
}): ProcessEvent[] {
  const modelByLane = new Map([
    [input.laneId, { modelName: input.modelName, providerName: input.providerName }],
  ]);
  return projectRowsToEvents({
    rows: input.rows,
    laneOf: () => input.laneId,
    modelByLane,
    subagentById: new Map(),
    workspace: input.workspace,
  });
}

/** Pure projection: stable source IDs replace rows on recovery, never append a replay. */
export function projectGitTree(
  rows: readonly OrchestrationV2ProjectedTurnItem[],
  title: string,
  nodes: readonly (Pick<OrchestrationV2ExecutionNode, "id" | "parentNodeId" | "kind"> &
    Partial<Pick<OrchestrationV2ExecutionNode, "status">>)[] = [],
  mainStatus?: string,
  workspace?: GitTreeWorkspace,
  options?: ProjectGitTreeOptions,
): ProcessFixture {
  const subagents = options?.subagents ?? [];
  const providers = options?.providers ?? [];
  const subagentById = new Map(subagents.map((subagent) => [subagent.id, subagent]));
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));

  const laneOf = (row: OrchestrationV2ProjectedTurnItem) => {
    let id = row.item.nodeId;
    const visited = new Set<string>();
    while (id && !visited.has(id)) {
      visited.add(id);
      const node = nodeMap.get(id);
      if (!node) break;
      if (node.kind === "subagent") return `${row.sourceThreadId}:${node.id}`;
      id = node.parentNodeId;
    }
    return `${row.sourceThreadId}:main`;
  };

  const uniqueRows = new Map<string, OrchestrationV2ProjectedTurnItem>();
  for (const row of rows) uniqueRows.set(itemKey(row.sourceThreadId, row.sourceItemId), row);
  const ordered = [...uniqueRows.values()].sort((a, b) => a.position - b.position);

  const primaryThreadId = ordered[0]?.sourceThreadId ?? subagents[0]?.threadId ?? "thread";
  const laneIdSet = new Set<string>(ordered.map(laneOf));
  for (const subagent of subagents) {
    laneIdSet.add(`${subagent.threadId}:${subagent.id}`);
  }
  const laneIds = [...laneIdSet];

  const mainModel = resolveModelDisplay({
    providers,
    modelSelection: options?.mainModelSelection,
  });

  const modelByLane = new Map<
    string,
    { readonly modelName: string | null; readonly providerName: string | null }
  >();
  for (const id of laneIds) {
    if (id.endsWith(":main")) {
      modelByLane.set(id, mainModel);
      continue;
    }
    const subagent = subagents.find((candidate) => id === `${candidate.threadId}:${candidate.id}`);
    if (subagent) {
      modelByLane.set(
        id,
        resolveModelDisplay({
          providers,
          providerInstanceId: subagent.providerInstanceId,
          model: subagent.model,
          modelSelection: subagent.modelSelection,
        }),
      );
    } else {
      modelByLane.set(id, { modelName: null, providerName: null });
    }
  }

  const events = projectRowsToEvents({
    rows: ordered,
    laneOf,
    modelByLane,
    subagentById,
    workspace,
  });

  const lanes: ProcessLane[] = laneIds.map((id) => {
    const isMain = id.endsWith(":main");
    const subagent = isMain
      ? undefined
      : subagents.find((candidate) => id === `${candidate.threadId}:${candidate.id}`);
    const laneEvents = events.filter((event) => event.lane === id);
    const resolvedModel = modelByLane.get(id) ?? { modelName: null, providerName: null };

    const rawStatusCode =
      (isMain
        ? mainStatus
        : (subagent?.status ?? nodes.find((node) => id.endsWith(`:${node.id}`))?.status)) ??
      laneEvents.filter((event) => event.running || event.statusCode === "waiting").at(-1)
        ?.statusCode ??
      laneEvents.at(-1)?.statusCode ??
      "idle";

    const durationMs =
      subagent?.startedAt && subagent.completedAt
        ? Math.max(
            0,
            DateTime.toEpochMillis(subagent.completedAt) -
              DateTime.toEpochMillis(subagent.startedAt),
          )
        : null;

    const laneName = isMain
      ? title
      : subagent?.title?.trim() ||
        translateMessage(workspaceMessages, "gittree.agentName", {
          id: cleanSubagentFallbackName(
            id.slice(primaryThreadId.length + 1) || (id.split(":").at(-1) ?? ""),
          ),
        });

    const baseLane: ProcessLane = {
      id,
      name: laneName,
      color: laneColor(id),
      relay: [id],
      statusLabel:
        translateStatusLabel(rawStatusCode) ??
        translateMessage(workspaceMessages, "gittree.status.unknown"),
    };

    if (!subagent && !resolvedModel.modelName && !isMain) {
      return baseLane;
    }

    return {
      ...baseLane,
      ...(isMain ? {} : { isSubagent: true }),
      ...(subagent
        ? {
            subagentId: subagent.id,
            childThreadId: subagent.childThreadId,
            prompt: subagent.prompt,
            result: subagent.result,
          }
        : {}),
      ...(resolvedModel.modelName ? { modelName: resolvedModel.modelName } : {}),
      ...(resolvedModel.providerName ? { providerName: resolvedModel.providerName } : {}),
      ...(durationMs !== null
        ? { durationMs, durationLabel: formatDurationCompact(durationMs) }
        : {}),
      ...(rawStatusCode ? { statusCode: rawStatusCode } : {}),
    };
  });

  return {
    nativeLayout: true,
    centeredTree: true,
    nodeLabels: false,
    timelineEnd: Math.max(1, events.length),
    actors: lanes.map((lane) => ({
      id: lane.id,
      name: lane.name,
      icon: "agent",
    })),
    icons: {},
    lanes,
    events,
  };
}
