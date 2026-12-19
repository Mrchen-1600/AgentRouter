import {
  type EnvironmentId,
  type FileSemanticMeta,
  type ProjectEntry,
  type ProjectId,
  type ScopedThreadRef,
  type ServerProvider,
} from "@agentrouter/contracts";
import {
  BotIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  FolderTreeIcon,
  LayersIcon,
  PencilIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { useEnvironmentSettings } from "../../hooks/useSettings";
import { useTheme } from "../../hooks/useTheme";
import { useWorkspaceMutationRefresh } from "../../hooks/useWorkspaceMutationRefresh";
import { cn } from "../../lib/utils";
import {
  useQuietThreadProjection,
  useThreadShell,
  useThreadVisibleTurnItems,
} from "../../state/entities";
import { useEnvironmentProviders } from "../../state/environments";
import {
  fileMetadataGenerateCommand,
  fileMetadataListQuery,
  fileMetadataUpdateSummaryCommand,
} from "../../state/fileMetadata";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { PierreEntryIcon } from "../chat/PierreEntryIcon";
import { projectGitTree } from "../agentrouter-gittree/projection";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { RefreshIcon } from "../ui/refresh-icon";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { toastManager } from "../ui/toast";
import {
  buildSemanticFileGroups,
  extractThreadFileAttributions,
  formatAttributionBadge,
  mergeFileSemanticView,
  type MergedFileSemanticView,
} from "./fileAttribution";
import { useDirectoryEntries } from "./useDirectoryEntries";
import { graphs, useTaskGraphRecord } from "../../state/taskGraph";
import { PublishedGraphResult } from "../knowledge/PublishedGraphResult";

function SavedNodeFiles({
  threadRef,
  projectId,
}: {
  threadRef: ScopedThreadRef;
  projectId: ProjectId;
}) {
  const g = useTaskGraphRecord({ ...threadRef, projectId });
  const n = g?.viewedAttempt;
  const [show, setShow] = useState<"report" | "diff" | null>(null);
  const canDiff =
    !!n?.sha &&
    g?.attempts.some((a) => a.id === n.id && a.attempt === n.attempt && a.sha === n.sha);
  const diff = useEnvironmentQuery(
    show === "diff" && canDiff && g && n
      ? graphs.diff({
          environmentId: threadRef.environmentId,
          input: { projectId, threadId: g.threadId, node: n.id },
        })
      : null,
  );
  if (!g || !n) return null;
  return (
    <div className="space-y-2 px-2 text-xs">
      {n.submission && (
        <p>
          {n.handoff ? "已交接成果" : "已收件摘要"}：{n.submission.summary}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {n.handoff && (
          <Button
            variant="outline"
            size="xs"
            aria-expanded={show === "report"}
            onClick={() => setShow(show === "report" ? null : "report")}
          >
            查看已交接报告
          </Button>
        )}
        {canDiff && (
          <Button
            variant="outline"
            size="xs"
            aria-expanded={show === "diff"}
            onClick={() => setShow(show === "diff" ? null : "diff")}
          >
            查看固定版本差异
          </Button>
        )}
      </div>
      {show === "report" && (
        <PublishedGraphResult address={g} n={n} environmentId={threadRef.environmentId} />
      )}
      {show === "diff" && canDiff && (
        <pre className="overflow-auto whitespace-pre-wrap">
          {diff.error ??
            (diff.data
              ? diff.data.sha !== n.sha
                ? "版本已更新，请重新打开当前节点。"
                : diff.data.text || "固定版本相对任务基线没有文件改动。"
              : "正在读取…")}
          {diff.data?.truncated ? "（差异已截断）" : ""}
        </pre>
      )}
    </div>
  );
}

const EMPTY_PROVIDERS: readonly ServerProvider[] = [];

type ExplorerViewMode = "tree" | "grouped";

interface TreeNode {
  readonly path: string;
  readonly name: string;
  readonly kind: ProjectEntry["kind"];
  readonly depth: number;
  readonly view: MergedFileSemanticView;
}

function buildFlattenedTree(
  mergedItems: readonly MergedFileSemanticView[],
  expandedDirs: ReadonlySet<string>,
  query: string,
): readonly TreeNode[] {
  const needle = query.trim().toLowerCase();
  const byParent = new Map<string, MergedFileSemanticView[]>();
  for (const item of mergedItems) {
    const slash = item.relativePath.lastIndexOf("/");
    const parent = slash >= 0 ? item.relativePath.slice(0, slash) : "";
    const list = byParent.get(parent) ?? [];
    list.push(item);
    byParent.set(parent, list);
  }
  for (const children of byParent.values()) {
    children.sort((a, b) => {
      if (a.entry.kind !== b.entry.kind) return a.entry.kind === "directory" ? -1 : 1;
      return a.relativePath.localeCompare(b.relativePath);
    });
  }

  if (needle) {
    return mergedItems
      .filter((item) => {
        if (item.relativePath.toLowerCase().includes(needle)) return true;
        if (item.summary?.toLowerCase().includes(needle)) return true;
        if (item.attribution?.agentLabel.toLowerCase().includes(needle)) return true;
        if (item.attribution?.modelName?.toLowerCase().includes(needle)) return true;
        return false;
      })
      .sort((a, b) => a.relativePath.localeCompare(b.relativePath))
      .map((item) => ({
        path: item.relativePath,
        name: item.relativePath,
        kind: item.entry.kind,
        depth: 0,
        view: item,
      }));
  }

  const output: TreeNode[] = [];
  const walk = (parentPath: string, depth: number) => {
    const children = byParent.get(parentPath);
    if (!children) return;
    for (const child of children) {
      const name = child.relativePath.slice(child.relativePath.lastIndexOf("/") + 1);
      output.push({
        path: child.relativePath,
        name,
        kind: child.entry.kind,
        depth,
        view: child,
      });
      if (child.entry.kind === "directory" && expandedDirs.has(child.relativePath)) {
        walk(child.relativePath, depth + 1);
      }
    }
  };
  walk("", 0);
  return output;
}

export interface SemanticFileExplorerProps {
  readonly environmentId: EnvironmentId;
  readonly cwd: string;
  readonly projectId?: ProjectId | undefined;
  readonly projectName: string;
  readonly threadRef: ScopedThreadRef;
  readonly selectedPath: string | null;
  readonly onOpenFile: (relativePath: string) => void;
  readonly onRefreshSelectedFile?: (() => void) | undefined;
  readonly workspaceMutationId: string | null;
}

export function SemanticFileExplorer({
  environmentId,
  cwd,
  projectId,
  projectName,
  threadRef,
  selectedPath,
  onOpenFile,
  onRefreshSelectedFile,
  workspaceMutationId,
}: SemanticFileExplorerProps) {
  const { resolvedTheme } = useTheme();
  const [viewMode, setViewMode] = useState<ExplorerViewMode>("tree");
  const [query, setQuery] = useState("");
  const [expandedDirs, setExpandedDirs] = useState<ReadonlySet<string>>(() => new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<string>>(() => new Set());
  const [taskOutputsExpanded, setTaskOutputsExpanded] = useState(true);
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [generating, setGenerating] = useState(false);
  const [metaOverrides, setMetaOverrides] = useState<ReadonlyMap<string, FileSemanticMeta>>(
    () => new Map(),
  );
  const autoRequestedRef = useRef<Set<string>>(new Set());

  const autoGenerateEnabled = useEnvironmentSettings(
    environmentId,
    (settings) => settings.fileAutoGenerateSummaries,
  );

  const {
    entries: directoryEntries,
    load,
    refresh,
    ready,
    error,
    missingRoot,
    isPending,
  } = useDirectoryEntries(environmentId, cwd);

  useWorkspaceMutationRefresh({
    mutationId: workspaceMutationId,
    refresh,
    resourceKey: `semantic-files:${environmentId}:${cwd}`,
  });

  const rows = useThreadVisibleTurnItems(threadRef);
  const shell = useThreadShell(threadRef);
  const detail = useQuietThreadProjection(threadRef);
  const lineage = shell?.lineage ?? detail?.projection.thread.lineage;
  const providersByEnvironment = useEnvironmentProviders();
  const providers = providersByEnvironment.get(environmentId) ?? EMPTY_PROVIDERS;

  const mainStatus =
    shell?.runtime?.status === "idle" ? shell?.latestRun?.status : shell?.runtime?.status;
  const gitTreeData = projectGitTree(
    rows,
    shell?.title ?? projectName,
    detail?.projection.nodes,
    mainStatus,
    { workspaceRoot: cwd },
    {
      subagents: detail?.projection.subagents,
      providers,
      mainModelSelection: shell?.modelSelection ?? detail?.projection.thread.modelSelection ?? null,
    },
  );

  const filePaths = directoryEntries
    .filter((entry) => entry.kind === "file")
    .map((entry) => entry.path);
  const filePathsKey = filePaths.join("\0");

  const metadataQuery = useEnvironmentQuery(
    filePaths.length > 0
      ? fileMetadataListQuery({
          environmentId,
          input: {
            projectId: projectId ?? null,
            cwd,
            relativePaths: filePaths,
          },
        })
      : null,
  );

  const runGenerate = useAtomCommand(fileMetadataGenerateCommand);
  const runUpdateSummary = useAtomCommand(fileMetadataUpdateSummaryCommand);

  const serverMetaByPath = new Map<string, FileSemanticMeta>(
    (metadataQuery.data?.items ?? []).map((item) => [item.relativePath, item] as const),
  );
  for (const [overrideKey, overrideMeta] of metaOverrides.entries()) {
    const prefix = `${cwd}\0`;
    if (overrideKey.startsWith(prefix)) {
      serverMetaByPath.set(overrideMeta.relativePath, overrideMeta);
    }
  }

  const { attributions, inputFiles } = extractThreadFileAttributions({
    threadId: threadRef.threadId,
    workspaceRoot: cwd,
    rows,
    gitTreeData,
    workspaceFilePaths: new Set(filePaths),
  });

  const mergedItems = mergeFileSemanticView({
    entries: directoryEntries,
    serverMetaByPath,
    liveAttributions: attributions,
    inputFiles,
  });

  const currentTaskOutputs = mergedItems.filter(
    (item) => item.entry.kind === "file" && item.isCurrentTaskOutput,
  );
  const treeNodes = buildFlattenedTree(mergedItems, expandedDirs, query);
  const groups = buildSemanticFileGroups(
    query.trim()
      ? mergedItems.filter((item) => {
          const needle = query.trim().toLowerCase();
          return (
            item.relativePath.toLowerCase().includes(needle) ||
            (item.summary?.toLowerCase().includes(needle) ?? false) ||
            (item.attribution?.agentLabel.toLowerCase().includes(needle) ?? false)
          );
        })
      : mergedItems,
  );

  const dispatchLazyGenerate = useEffectEvent((batch: readonly string[]) => {
    void runGenerate({
      environmentId,
      input: {
        projectId: projectId ?? null,
        cwd,
        relativePaths: batch,
      },
    }).then((res) => {
      if (res._tag === "Success" && res.value.generatedCount > 0) {
        void metadataQuery.refresh();
      }
    });
  });

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- dispatches a one-shot background metadata RPC when visible files lack cached summaries
  useEffect(() => {
    if (!autoGenerateEnabled || !metadataQuery.data || !filePathsKey) return;
    const paths = filePathsKey.split("\0").filter(Boolean);
    const existingByPath = new Map(
      metadataQuery.data.items.map((item) => [item.relativePath, item] as const),
    );
    const unrequested = paths.filter((relativePath) => {
      const key = `${cwd}:${relativePath}`;
      if (autoRequestedRef.current.has(key)) return false;
      const meta = existingByPath.get(relativePath);
      return !meta || (!meta.summary && meta.summarySource !== "manual");
    });
    if (unrequested.length === 0) return;
    const batch = unrequested.slice(0, 20);
    for (const rel of batch) {
      autoRequestedRef.current.add(`${cwd}:${rel}`);
    }
    dispatchLazyGenerate(batch);
  }, [autoGenerateEnabled, cwd, filePathsKey, metadataQuery.data]);

  const toggleDirectory = (dirPath: string) => {
    setExpandedDirs((previous) => {
      const next = new Set(previous);
      if (next.has(dirPath)) {
        next.delete(dirPath);
      } else {
        next.add(dirPath);
        void load(dirPath);
      }
      return next;
    });
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((previous) => {
      const next = new Set(previous);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const handleRefresh = () => {
    setMetaOverrides(new Map());
    refresh();
    void metadataQuery.refresh();
    onRefreshSelectedFile?.();
  };

  const handleManualGenerate = async () => {
    if (filePaths.length === 0 || generating) return;
    setGenerating(true);
    const result = await runGenerate({
      environmentId,
      input: {
        projectId: projectId ?? null,
        cwd,
        relativePaths: filePaths.slice(0, 20),
        force: true,
      },
    });
    setGenerating(false);
    if (result._tag === "Success") {
      setMetaOverrides((previous) => {
        const next = new Map(previous);
        for (const item of result.value.items) {
          next.set(`${cwd}\0${item.relativePath}`, item);
        }
        return next;
      });
      void metadataQuery.refresh();
      toastManager.add({
        type: "success",
        title: `已更新 ${result.value.generatedCount} 个文件的用途说明`,
      });
    }
  };

  const handleSaveSummary = async (relativePath: string) => {
    const res = await runUpdateSummary({
      environmentId,
      input: {
        projectId: projectId ?? null,
        cwd,
        relativePath,
        summary: editingDraft.trim() || null,
      },
    });
    if (res._tag === "Success") {
      setMetaOverrides((previous) => {
        const next = new Map(previous);
        next.set(`${cwd}\0${res.value.relativePath}`, res.value);
        return next;
      });
      setEditingPath(null);
      setEditingDraft("");
      void metadataQuery.refresh();
    }
  };

  const renderFileRow = (
    item: MergedFileSemanticView,
    options: {
      readonly displayLabel: string;
      readonly depth: number;
      readonly showDirHint?: boolean;
    },
  ) => {
    const selected = selectedPath === item.relativePath;
    const isEditing = editingPath === item.relativePath;
    const parentDir = item.relativePath.includes("/")
      ? item.relativePath.slice(0, item.relativePath.lastIndexOf("/"))
      : null;

    return (
      <div
        key={item.relativePath}
        style={{ paddingLeft: `${8 + options.depth * 14}px` }}
        className={`group flex min-w-0 flex-col gap-0.5 overflow-hidden rounded-md py-1.5 pr-2 transition-colors ${
          selected ? "bg-accent text-accent-foreground" : "hover:bg-muted/50"
        }`}
      >
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-left"
            onClick={() => onOpenFile(item.relativePath)}
          >
            <PierreEntryIcon
              pathValue={item.relativePath}
              kind="file"
              theme={resolvedTheme}
              className="size-3.5 shrink-0"
            />
            <span className="truncate text-xs font-medium text-foreground">
              {options.displayLabel}
            </span>
            {options.showDirHint && parentDir ? (
              <span className="truncate text-3xs text-muted-foreground/70">{parentDir}</span>
            ) : null}
          </button>
          <div className="flex min-w-0 max-w-full items-center gap-1">
            {item.attribution ? (
              <Badge
                size="sm"
                variant={item.attribution.agentRole === "subagent" ? "outline" : "secondary"}
              >
                <span className="truncate">{formatAttributionBadge(item.attribution)}</span>
              </Badge>
            ) : item.isTaskInput ? (
              <Badge size="sm" variant="outline">
                输入资料
              </Badge>
            ) : null}
            {!isEditing ? (
              <button
                type="button"
                aria-label="编辑文件说明"
                className="shrink-0 rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
                onClick={(event) => {
                  event.stopPropagation();
                  setEditingPath(item.relativePath);
                  setEditingDraft(item.summary ?? "");
                }}
              >
                <PencilIcon className="size-3" />
              </button>
            ) : null}
          </div>
        </div>

        {isEditing ? (
          <div className="mt-1 flex items-center gap-1 pl-5">
            <Input
              size="sm"
              placeholder="输入一句简短说明..."
              value={editingDraft}
              onChange={(event) => setEditingDraft(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleSaveSummary(item.relativePath);
                if (event.key === "Escape") {
                  setEditingPath(null);
                  setEditingDraft("");
                }
              }}
            />
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label="保存说明"
              onClick={() => void handleSaveSummary(item.relativePath)}
            >
              <CheckIcon className="size-3" />
            </Button>
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label="取消编辑"
              onClick={() => {
                setEditingPath(null);
                setEditingDraft("");
              }}
            >
              <XIcon className="size-3" />
            </Button>
          </div>
        ) : item.summary ? (
          <div className="truncate pl-5 text-2xs text-muted-foreground">{item.summary}</div>
        ) : null}
      </div>
    );
  };

  return (
    <div
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background"
      data-semantic-file-explorer={`${environmentId}:${cwd}`}
    >
      <div className="flex shrink-0 flex-col gap-1.5 border-b border-border/60 p-2">
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="刷新文件与说明"
                  onClick={handleRefresh}
                />
              }
            >
              <RefreshIcon refreshing={isPending} />
            </TooltipTrigger>
            <TooltipPopup>刷新工作区文件</TooltipPopup>
          </Tooltip>
          <div className="min-w-0 flex-1">
            <Input
              size="sm"
              type="search"
              placeholder="搜索文件名、Agent 或用途说明..."
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
          </div>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={generating || filePaths.length === 0}
                  aria-label="生成当前目录文件说明"
                  onClick={() => void handleManualGenerate()}
                />
              }
            >
              <SparklesIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipPopup>生成/刷新当前目录文件一句话说明</TooltipPopup>
          </Tooltip>
        </div>

        <div className="inline-flex w-fit items-center gap-0.5 rounded-lg border border-border/70 bg-muted/50 p-0.5 shadow-2xs">
          <button
            type="button"
            aria-pressed={viewMode === "tree"}
            onClick={() => setViewMode("tree")}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 text-2xs transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              viewMode === "tree"
                ? "bg-background font-medium text-foreground shadow-xs ring-1 ring-inset ring-border/60"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
            )}
          >
            <FolderTreeIcon className="size-3 shrink-0" />
            <span>目录结构</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "grouped"}
            onClick={() => setViewMode("grouped")}
            className={cn(
              "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 text-2xs transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              viewMode === "grouped"
                ? "bg-background font-medium text-foreground shadow-xs ring-1 ring-inset ring-border/60"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
            )}
          >
            <LayersIcon className="size-3 shrink-0" />
            <span>按 Agent 分组</span>
          </button>
        </div>
      </div>

      {error ? (
        <button
          type="button"
          onClick={handleRefresh}
          className="p-3 text-left text-xs text-destructive"
        >
          {missingRoot ? `工作区目录不存在：${cwd}。恢复原目录后点击刷新。` : error}
        </button>
      ) : null}

      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-2.5">
        {missingRoot && lineage?.graphNode && projectId ? (
          <SavedNodeFiles threadRef={threadRef} projectId={projectId} />
        ) : !ready && error ? null : !ready && directoryEntries.length === 0 ? (
          <div className="px-2 py-4 text-xs text-muted-foreground">正在加载工作区文件...</div>
        ) : viewMode === "tree" ? (
          <>
            {currentTaskOutputs.length > 0 && !query.trim() ? (
              <div className="mb-3 rounded-xl border border-border/75 bg-muted/40 p-2.5 shadow-2xs">
                <button
                  type="button"
                  className="flex w-full items-center justify-between text-2xs font-semibold text-foreground"
                  onClick={() => setTaskOutputsExpanded((prev) => !prev)}
                >
                  <span className="flex items-center gap-1.5">
                    <BotIcon className="size-3.5 text-primary" />
                    本次任务 Agent 产出 ({currentTaskOutputs.length})
                  </span>
                  {taskOutputsExpanded ? (
                    <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                  ) : (
                    <ChevronRightIcon className="size-3.5 text-muted-foreground" />
                  )}
                </button>
                {taskOutputsExpanded ? (
                  <div className="mt-1.5 flex flex-col gap-0.5">
                    {currentTaskOutputs.map((item) =>
                      renderFileRow(item, {
                        displayLabel: item.relativePath.slice(
                          item.relativePath.lastIndexOf("/") + 1,
                        ),
                        depth: 0,
                        showDirHint: true,
                      }),
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}

            {treeNodes.length === 0 ? (
              <div className="px-2 py-4 text-xs text-muted-foreground">未找到匹配的文件</div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {treeNodes.map((node) => {
                  if (node.kind === "directory") {
                    const expanded = expandedDirs.has(node.path);
                    return (
                      <button
                        key={node.path}
                        type="button"
                        style={{ paddingLeft: `${8 + node.depth * 14}px` }}
                        onClick={() => toggleDirectory(node.path)}
                        className="flex w-full items-center gap-1.5 rounded-md py-1.5 pr-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted/50"
                      >
                        {expanded ? (
                          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        {expanded ? (
                          <FolderOpenIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : (
                          <FolderIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                        <span className="truncate">{node.name}</span>
                      </button>
                    );
                  }
                  return renderFileRow(node.view, {
                    displayLabel: node.name,
                    depth: node.depth,
                  });
                })}
              </div>
            )}
          </>
        ) : groups.length === 0 ? (
          <div className="px-2 py-4 text-xs text-muted-foreground">未找到匹配的文件</div>
        ) : (
          <div className="flex flex-col gap-2">
            {groups.map((group) => {
              const collapsed = collapsedGroups.has(group.id);
              return (
                <div
                  key={group.id}
                  className="rounded-lg border border-border/70 bg-muted/15 p-1.5"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center justify-between gap-2 rounded px-1.5 py-1 text-left hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      {collapsed ? (
                        <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate text-xs font-semibold text-foreground">
                        {group.title}
                      </span>
                      {group.subtitle ? (
                        <span className="truncate text-2xs text-muted-foreground">
                          {group.subtitle}
                        </span>
                      ) : null}
                    </div>
                    <Badge size="sm" variant="secondary">
                      {group.items.length}
                    </Badge>
                  </button>
                  {!collapsed ? (
                    <div className="mt-1 flex flex-col gap-0.5">
                      {group.items.map((item) =>
                        renderFileRow(item, {
                          displayLabel: item.relativePath.slice(
                            item.relativePath.lastIndexOf("/") + 1,
                          ),
                          depth: 0,
                          showDirHint: true,
                        }),
                      )}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
