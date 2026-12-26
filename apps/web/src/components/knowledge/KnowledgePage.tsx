import {
  type EnvironmentId,
  type KnowledgeEntryId,
  type KnowledgeHistoryId,
  type KnowledgeProposal,
  type KnowledgeScope,
  type ProjectId,
  type ThreadId,
} from "@agentrouter/contracts";
import { resolveProjectSettings } from "@agentrouter/shared/projectSettings";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  CheckCheckIcon,
  CheckIcon,
  DownloadIcon,
  FilePlus2Icon,
  FolderGit2Icon,
  GlobeIcon,
  HistoryIcon,
  LinkIcon,
  PaperclipIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { usePrimarySettings, useUpdateEnvironmentSettings } from "../../hooks/useSettings";
import { useProjects } from "../../state/entities";
import { useEnvironments, usePrimaryEnvironmentId } from "../../state/environments";
import {
  knowledgeAcknowledgeFreshCommand,
  knowledgeDeleteCommand,
  knowledgeInspectStaleCommand,
  knowledgeListProposalsQuery,
  knowledgeListQuery,
  knowledgeMountProjectFileCommand,
  knowledgeReadAttachmentCommand,
  knowledgeReadQuery,
  knowledgeRevertHistoryCommand,
  knowledgeReviewProposalCommand,
  knowledgeSetPinnedCommand,
  knowledgeUploadFileCommand,
  knowledgeUpsertCommand,
  readBrowserFileAsBase64,
  triggerBase64Download,
} from "../../state/knowledge";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { toastManager } from "../ui/toast";

type SelectedBucket =
  | { readonly scope: "global"; readonly environmentId: EnvironmentId }
  | {
      readonly scope: "project";
      readonly environmentId: EnvironmentId;
      readonly projectId: ProjectId;
    };

export function KnowledgePage() {
  const navigate = useNavigate();
  const { environments } = useEnvironments();
  const primaryEnvironmentId = usePrimaryEnvironmentId();
  const projects = useProjects();
  const primarySettings = usePrimarySettings();
  const [selectedBucket, setSelectedBucket] = useState<SelectedBucket | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEntryId, setSelectedEntryId] = useState<KnowledgeEntryId | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const [draftSummary, setDraftSummary] = useState<string | null>(null);
  const [draftTags, setDraftTags] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState<string | null>(null);
  const [mountPath, setMountPath] = useState("");
  const [showMountInput, setShowMountInput] = useState(false);
  const [editingProposalId, setEditingProposalId] = useState<string | null>(null);
  const [proposalDraftTitle, setProposalDraftTitle] = useState("");
  const [proposalDraftContent, setProposalDraftContent] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBucket: SelectedBucket | null =
    selectedBucket ??
    (primaryEnvironmentId ? { scope: "global", environmentId: primaryEnvironmentId } : null);

  const activeEnvironmentId = activeBucket?.environmentId ?? primaryEnvironmentId;
  const activeProjectId = activeBucket?.scope === "project" ? activeBucket.projectId : null;
  const activeEnvironmentSettings =
    environments.find((environment) => environment.environmentId === activeEnvironmentId)
      ?.serverConfig?.settings ?? primarySettings;
  const effectiveAutomationHooks = resolveProjectSettings(
    activeEnvironmentSettings,
    activeProjectId,
  ).settings.automationHooks;
  const hasProjectAutomationHooksOverride =
    activeProjectId !== null &&
    activeEnvironmentSettings.projectSettingsOverrides[activeProjectId]?.automationHooks !==
      undefined;
  const updateEnvironmentSettings = useUpdateEnvironmentSettings(activeEnvironmentId);

  const listResult = useEnvironmentQuery(
    activeBucket
      ? knowledgeListQuery({
          environmentId: activeBucket.environmentId,
          input: {
            scope: activeBucket.scope,
            projectId: activeProjectId,
            ...(searchQuery.trim() ? { query: searchQuery.trim() } : {}),
          },
        })
      : null,
  );

  const proposalsResult = useEnvironmentQuery(
    activeBucket
      ? knowledgeListProposalsQuery({
          environmentId: activeBucket.environmentId,
          input: {
            targetScope: activeBucket.scope,
            projectId: activeProjectId,
            status: "pending",
          },
        })
      : null,
  );

  const detailResult = useEnvironmentQuery(
    activeBucket && selectedEntryId && !isCreating
      ? knowledgeReadQuery({
          environmentId: activeBucket.environmentId,
          input: { entryId: selectedEntryId },
        })
      : null,
  );

  const runUpsert = useAtomCommand(knowledgeUpsertCommand);
  const runUpload = useAtomCommand(knowledgeUploadFileCommand);
  const runReadAttachment = useAtomCommand(knowledgeReadAttachmentCommand);
  const runMount = useAtomCommand(knowledgeMountProjectFileCommand);
  const runDelete = useAtomCommand(knowledgeDeleteCommand);
  const runReviewProposal = useAtomCommand(knowledgeReviewProposalCommand);
  const runRevertHistory = useAtomCommand(knowledgeRevertHistoryCommand);
  const runSetPinned = useAtomCommand(knowledgeSetPinnedCommand);
  const runAcknowledgeFresh = useAtomCommand(knowledgeAcknowledgeFreshCommand);
  const runInspectStale = useAtomCommand(knowledgeInspectStaleCommand);

  const entries = listResult.data?.entries ?? [];
  const pendingProposals = proposalsResult.data?.proposals ?? [];
  const rawDetail = detailResult.data ?? null;
  const detail = !isCreating && rawDetail && rawDetail.id === selectedEntryId ? rawDetail : null;
  const isLoadingSelectedDetail = !isCreating && selectedEntryId !== null && detail === null;

  const clearDraftOverrides = () => {
    setDraftTitle(null);
    setDraftSummary(null);
    setDraftTags(null);
    setDraftContent(null);
  };

  const refreshAll = () => {
    void listResult.refresh();
    void proposalsResult.refresh();
    if (selectedEntryId) void detailResult.refresh();
  };

  const selectEntry = (entryId: KnowledgeEntryId) => {
    setIsCreating(false);
    setSelectedEntryId(entryId);
    setShowHistory(false);
    clearDraftOverrides();
  };

  const startNewEntry = () => {
    setIsCreating(true);
    setSelectedEntryId(null);
    setShowHistory(false);
    setDraftTitle("");
    setDraftSummary("");
    setDraftTags("");
    setDraftContent("");
  };

  const currentTitle = isCreating ? (draftTitle ?? "") : (draftTitle ?? detail?.title ?? "");
  const currentSummary = isCreating
    ? (draftSummary ?? "")
    : (draftSummary ?? detail?.summary ?? "");
  const currentTags = isCreating ? (draftTags ?? "") : (draftTags ?? detail?.tags.join(", ") ?? "");
  const currentContent = isCreating
    ? (draftContent ?? "")
    : (draftContent ?? detail?.content ?? "");

  const handleSave = async () => {
    if (!activeBucket || isLoadingSelectedDetail) return;
    const title = currentTitle.trim();
    if (!title) {
      toastManager.add({ type: "error", title: "请填写知识标题" });
      return;
    }
    setBusy(true);
    const tags = currentTags
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    const result = await runUpsert({
      environmentId: activeBucket.environmentId,
      input: {
        ...(!isCreating && selectedEntryId ? { entryId: selectedEntryId } : {}),
        scope: activeBucket.scope,
        projectId: activeProjectId,
        title,
        summary: currentSummary.trim(),
        content: currentContent,
        tags,
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      const saved = result.value;
      setIsCreating(false);
      setSelectedEntryId(saved.id);
      setDraftTitle(saved.title);
      setDraftSummary(saved.summary);
      setDraftTags(saved.tags.join(", "));
      setDraftContent(saved.content);
      refreshAll();
      toastManager.add({ type: "success", title: "知识已保存" });
    }
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!activeBucket || !files || files.length === 0) return;
    setBusy(true);
    let uploadedCount = 0;
    let lastId: KnowledgeEntryId | null = null;
    for (const file of Array.from(files)) {
      const contentBase64 = await readBrowserFileAsBase64(file).catch(() => null);
      if (!contentBase64) continue;
      const result = await runUpload({
        environmentId: activeBucket.environmentId,
        input: {
          scope: activeBucket.scope,
          projectId: activeProjectId,
          fileName: file.name,
          ...(file.type ? { mimeType: file.type } : {}),
          contentBase64,
        },
      });
      if (result._tag === "Success") {
        uploadedCount++;
        lastId = result.value.id;
      }
    }
    setBusy(false);
    if (uploadedCount > 0) {
      setIsCreating(false);
      if (lastId) setSelectedEntryId(lastId);
      clearDraftOverrides();
      refreshAll();
      toastManager.add({ type: "success", title: `已上传 ${uploadedCount} 份知识文件` });
    }
  };

  const handleMountFile = async () => {
    if (!activeBucket || activeBucket.scope !== "project") return;
    const relativePath = mountPath.trim();
    if (!relativePath) return;
    setBusy(true);
    const result = await runMount({
      environmentId: activeBucket.environmentId,
      input: {
        projectId: activeBucket.projectId,
        relativePath,
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      const mounted = result.value;
      setMountPath("");
      setShowMountInput(false);
      setIsCreating(false);
      setSelectedEntryId(mounted.id);
      setDraftTitle(mounted.title);
      setDraftSummary(mounted.summary);
      setDraftTags(mounted.tags.join(", "));
      setDraftContent(mounted.content);
      refreshAll();
      toastManager.add({ type: "success", title: "已挂载项目文件" });
    }
  };

  const handleDelete = async (entryId: KnowledgeEntryId) => {
    if (!activeBucket) return;
    setBusy(true);
    const result = await runDelete({
      environmentId: activeBucket.environmentId,
      input: { entryId },
    });
    setBusy(false);
    if (result._tag === "Success" && result.value.deleted) {
      if (selectedEntryId === entryId) {
        setSelectedEntryId(null);
        clearDraftOverrides();
      }
      refreshAll();
      toastManager.add({ type: "success", title: "知识条目已删除" });
    }
  };

  const handleDownloadAttachment = async (entryId: KnowledgeEntryId) => {
    if (!activeBucket) return;
    const result = await runReadAttachment({
      environmentId: activeBucket.environmentId,
      input: { entryId },
    });
    if (result._tag === "Success") {
      triggerBase64Download(result.value);
    }
  };

  const handleReviewProposal = async (
    proposal: KnowledgeProposal,
    decision: "approve" | "reject",
    useEdited = false,
  ) => {
    if (!activeBucket) return;
    setBusy(true);
    const result = await runReviewProposal({
      environmentId: activeBucket.environmentId,
      input: {
        proposalId: proposal.id,
        decision,
        ...(useEdited && proposalDraftTitle.trim()
          ? { editedTitle: proposalDraftTitle.trim() }
          : {}),
        ...(useEdited ? { editedContent: proposalDraftContent } : {}),
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      setEditingProposalId(null);
      refreshAll();
      toastManager.add({
        type: "success",
        title: decision === "approve" ? "已批准并合入知识库" : "已驳回该提案",
      });
    }
  };

  const handleRevertHistory = async (historyId: KnowledgeHistoryId) => {
    if (!activeBucket) return;
    setBusy(true);
    const result = await runRevertHistory({
      environmentId: activeBucket.environmentId,
      input: { historyId },
    });
    setBusy(false);
    if (result._tag === "Success" && result.value.reverted) {
      if (result.value.deletedEntryId && selectedEntryId === result.value.deletedEntryId) {
        setSelectedEntryId(null);
      }
      clearDraftOverrides();
      refreshAll();
      toastManager.add({ type: "success", title: "已撤销该次知识变更" });
    }
  };

  const handleTogglePinned = async (entryId: KnowledgeEntryId, nextPinned: boolean) => {
    if (!activeBucket) return;
    setBusy(true);
    const result = await runSetPinned({
      environmentId: activeBucket.environmentId,
      input: { entryId, pinned: nextPinned },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      toastManager.add({
        type: "success",
        title: nextPinned ? "已置顶，将常驻 Agent 上下文" : "已取消置顶",
      });
    }
  };

  const handleAcknowledgeFresh = async (entryId: KnowledgeEntryId) => {
    if (!activeBucket) return;
    const prevSourceCount = detail?.id === entryId ? detail.sourceFiles.length : 0;
    setBusy(true);
    const result = await runAcknowledgeFresh({
      environmentId: activeBucket.environmentId,
      input: { entryId },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      const prunedCount = Math.max(0, prevSourceCount - result.value.sourceFiles.length);
      toastManager.add({
        type: "success",
        title:
          prunedCount > 0
            ? `已确认规则仍有效，并清理了 ${prunedCount} 个已失效文件关联`
            : "已刷新文件指纹，确认规则仍有效",
      });
    }
  };

  const handleInspectStale = async (entryId: KnowledgeEntryId) => {
    if (!activeBucket) return;
    setBusy(true);
    const result = await runInspectStale({
      environmentId: activeBucket.environmentId,
      input: { entryId },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      if (result.value.outcome === "proposal_created") {
        toastManager.add({
          type: "success",
          title: "已生成更新提案，请在左侧审阅合入",
          description: result.value.reason,
        });
      } else {
        toastManager.add({
          type: "info",
          title: result.value.outcome === "still_fresh" ? "巡检完成：规则仍有效" : "无需巡检更新",
          description: result.value.reason,
        });
      }
    }
  };

  const jumpToThread = (threadId: ThreadId) => {
    if (!activeEnvironmentId) return;
    void navigate({
      to: "/$environmentId/$threadId",
      params: { environmentId: activeEnvironmentId, threadId },
    });
  };

  const switchBucket = (bucket: SelectedBucket) => {
    setSelectedBucket(bucket);
    setSelectedEntryId(null);
    setIsCreating(false);
    setShowHistory(false);
    clearDraftOverrides();
  };

  const scopeBadgeLabel = (scope: KnowledgeScope) =>
    scope === "global" ? "全局" : scope === "project" ? "项目" : "任务黑板";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <BookOpenIcon className="size-4 shrink-0 text-primary" />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-foreground">共享知识库</h1>
            <p className="truncate text-xs text-muted-foreground">
              全局与项目级公共知识，供主控与子代理按需读取与持续演进
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>自动沉淀知识</span>
            <Switch
              checked={effectiveAutomationHooks.knowledgeAutoDistill}
              onCheckedChange={(checked) => {
                const nextValue = Boolean(checked);
                if (activeProjectId !== null && hasProjectAutomationHooksOverride) {
                  const currentOverride =
                    activeEnvironmentSettings.projectSettingsOverrides[activeProjectId] ?? {};
                  updateEnvironmentSettings({
                    projectSettingsOverrides: {
                      [activeProjectId]: {
                        ...currentOverride,
                        automationHooks: {
                          ...effectiveAutomationHooks,
                          knowledgeAutoDistill: nextValue,
                        },
                      },
                    },
                  });
                  return;
                }
                updateEnvironmentSettings({
                  automationHooks: { knowledgeAutoDistill: nextValue },
                });
              }}
            />
          </label>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Agent 提升自动合入</span>
            <Switch
              checked={primarySettings.knowledgeAutoApprovePromote}
              onCheckedChange={(checked) => {
                updateEnvironmentSettings({ knowledgeAutoApprovePromote: Boolean(checked) });
              }}
            />
          </label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            accept=".md,.markdown,.txt,.json,.yaml,.yml,.csv,.pdf,.docx,.xlsx,.png,.jpg,.jpeg,.webp,.ts,.tsx,.js,.py,.go,.rs"
            onChange={(event) => {
              void handleUploadFiles(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={!activeBucket || busy}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon className="size-3.5" />
            上传文件
          </Button>
          {activeBucket?.scope === "project" ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => setShowMountInput((prev) => !prev)}
            >
              <LinkIcon className="size-3.5" />
              挂载项目文档
            </Button>
          ) : null}
          <Button size="sm" disabled={!activeBucket || busy} onClick={startNewEntry}>
            <PlusIcon className="size-3.5" />
            新建知识
          </Button>
        </div>
      </header>

      {showMountInput && activeBucket?.scope === "project" ? (
        <div className="flex shrink-0 items-center gap-2 border-b border-border/60 bg-muted/30 px-5 py-2">
          <span className="text-xs text-muted-foreground">项目相对路径：</span>
          <div className="max-w-md flex-1">
            <Input
              size="sm"
              placeholder="例如 docs/architecture.md 或 BRIEF.md"
              value={mountPath}
              onChange={(event) => setMountPath(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void handleMountFile();
              }}
            />
          </div>
          <Button
            size="xs"
            disabled={!mountPath.trim() || busy}
            onClick={() => void handleMountFile()}
          >
            确认挂载
          </Button>
          <Button size="xs" variant="ghost" onClick={() => setShowMountInput(false)}>
            取消
          </Button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside className="flex w-52 shrink-0 flex-col border-r border-border/75 bg-sidebar/55 p-3">
          <div className="mb-1.5 px-2 text-2xs font-medium uppercase tracking-wide text-muted-foreground">
            知识范围
          </div>
          {primaryEnvironmentId ? (
            <button
              type="button"
              onClick={() => switchBucket({ scope: "global", environmentId: primaryEnvironmentId })}
              className={`mb-2 flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                activeBucket?.scope === "global"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              <GlobeIcon className="size-3.5 shrink-0" />
              <span className="truncate">工作台全局知识</span>
            </button>
          ) : null}

          <div className="mb-1.5 mt-2 px-2 text-2xs font-medium uppercase tracking-wide text-muted-foreground">
            项目知识库 ({projects.length})
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
            {projects.map((project) => {
              const selected =
                activeBucket?.scope === "project" &&
                activeBucket.projectId === project.id &&
                activeBucket.environmentId === project.environmentId;
              return (
                <button
                  key={`${project.environmentId}:${project.id}`}
                  type="button"
                  onClick={() =>
                    switchBucket({
                      scope: "project",
                      environmentId: project.environmentId,
                      projectId: project.id,
                    })
                  }
                  className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                    selected
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`}
                >
                  <FolderGit2Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{project.title}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex w-80 shrink-0 flex-col border-r border-border/70">
          <div className="border-b border-border/60 p-3">
            <div className="flex items-center gap-2">
              <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <Input
                  size="sm"
                  placeholder="搜索标题、摘要、标签或正文..."
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.currentTarget.value)}
                />
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
            {pendingProposals.length > 0 ? (
              <div className="mb-3 rounded-lg border-0 border-l-2 border-l-warning bg-warning-surface p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-warning-foreground">
                    待确认合入提案 ({pendingProposals.length})
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {pendingProposals.map((proposal) => {
                    const editing = editingProposalId === proposal.id;
                    return (
                      <div key={proposal.id} className="rounded-md bg-card p-2.5 text-xs">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-medium text-foreground">{proposal.title}</span>
                          <Badge size="sm" variant="secondary">
                            {proposal.mode === "update" ? "更新" : "新建"}
                          </Badge>
                        </div>
                        {proposal.rationale ? (
                          <p className="mt-1 text-2xs text-muted-foreground">
                            {proposal.rationale}
                          </p>
                        ) : null}
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-2xs text-muted-foreground">
                          <span>提议方：{proposal.authorLabel}</span>
                          {proposal.sourceThreadId ? (
                            <button
                              type="button"
                              className="inline-flex items-center gap-0.5 text-primary hover:underline"
                              onClick={() => jumpToThread(proposal.sourceThreadId!)}
                            >
                              查看来源任务
                              <ArrowUpRightIcon className="size-3" />
                            </button>
                          ) : null}
                        </div>
                        {editing ? (
                          <div className="mt-2 flex flex-col gap-1.5">
                            <Input
                              size="sm"
                              value={proposalDraftTitle}
                              onChange={(event) => setProposalDraftTitle(event.currentTarget.value)}
                            />
                            <textarea
                              rows={6}
                              value={proposalDraftContent}
                              onChange={(event) =>
                                setProposalDraftContent(event.currentTarget.value)
                              }
                              className="w-full rounded-md border border-input bg-background p-2 font-mono text-2xs text-foreground focus:outline-none focus:ring-1 focus:ring-inset focus:ring-ring"
                            />
                            <div className="flex items-center gap-1.5">
                              <Button
                                size="xs"
                                disabled={busy}
                                onClick={() => void handleReviewProposal(proposal, "approve", true)}
                              >
                                <CheckIcon className="size-3" />
                                保存并批准
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setEditingProposalId(null)}
                              >
                                取消
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <pre className="mt-1.5 max-h-24 overflow-y-auto whitespace-pre-wrap rounded bg-muted/50 p-1.5 font-mono text-2xs text-muted-foreground">
                              {proposal.content.slice(0, 400)}
                            </pre>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <Button
                                size="xs"
                                disabled={busy}
                                onClick={() => void handleReviewProposal(proposal, "approve")}
                              >
                                <CheckIcon className="size-3" />
                                批准合入
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                disabled={busy}
                                onClick={() => {
                                  setEditingProposalId(proposal.id);
                                  setProposalDraftTitle(proposal.title);
                                  setProposalDraftContent(proposal.content);
                                }}
                              >
                                编辑后批准
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                disabled={busy}
                                onClick={() => void handleReviewProposal(proposal, "reject")}
                              >
                                <XIcon className="size-3" />
                                驳回
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/70 px-4 py-10 text-center">
                <FilePlus2Icon className="mb-2 size-6 text-muted-foreground/60" />
                <p className="text-xs font-medium text-foreground">暂无知识条目</p>
                <p className="mt-1 text-2xs text-muted-foreground">
                  点击右上角「新建知识」或「上传文件」添加架构说明、代码地图或业务规则
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {entries.map((entry) => {
                  const active = !isCreating && selectedEntryId === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => selectEntry(entry.id)}
                      className={`flex flex-col gap-1 rounded-lg p-2.5 text-left transition-colors ${
                        active
                          ? "bg-secondary text-foreground"
                          : "bg-transparent hover:bg-accent/55"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="flex min-w-0 items-center gap-1 truncate text-xs font-semibold text-foreground">
                          {entry.pinned ? (
                            <PinIcon className="size-3 shrink-0 text-primary" />
                          ) : null}
                          <span className="truncate">{entry.title}</span>
                        </span>
                        <Badge size="sm" variant="secondary">
                          {entry.kind === "mounted-file"
                            ? "挂载"
                            : entry.kind === "attachment-note"
                              ? "附件"
                              : scopeBadgeLabel(entry.scope)}
                        </Badge>
                      </div>
                      {entry.matchSnippet ? (
                        <p className="line-clamp-2 rounded bg-muted/50 px-1.5 py-0.5 text-2xs text-foreground/85">
                          {entry.matchSnippet}
                        </p>
                      ) : entry.summary ? (
                        <p className="line-clamp-2 text-2xs text-muted-foreground">
                          {entry.summary}
                        </p>
                      ) : null}
                      {entry.staleSourceFiles && entry.staleSourceFiles.length > 0 ? (
                        <div className="flex items-center gap-1 text-3xs font-medium text-warning-foreground">
                          <AlertTriangleIcon className="size-3 shrink-0" />
                          <span className="truncate">
                            关联代码已变更（{entry.staleSourceFiles.slice(0, 2).join("、")}
                            {entry.staleSourceFiles.length > 2
                              ? ` 等 ${entry.staleSourceFiles.length} 个`
                              : ""}
                            ）
                          </span>
                        </div>
                      ) : null}
                      <div className="flex items-center justify-between gap-2 text-3xs text-muted-foreground/80">
                        <span className="truncate">{entry.authorLabel}</span>
                        <span className="shrink-0">{entry.updatedAt.slice(0, 10)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {!isCreating && !selectedEntryId ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <BookOpenIcon className="mb-3 size-8 text-muted-foreground/50" />
              <h2 className="text-sm font-medium text-foreground">选择一条知识查看或编辑</h2>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                主 Agent 与所有子 Agent 在执行任务时都会自动获得这里的轻量目录索引，并按需读取正文。
              </p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <Badge size="sm" variant="secondary">
                    {activeBucket ? scopeBadgeLabel(activeBucket.scope) : ""}
                  </Badge>
                  {detail?.kind === "mounted-file" && detail.mountedRelativePath ? (
                    <Badge size="sm" variant="outline">
                      挂载路径：{detail.mountedRelativePath}
                    </Badge>
                  ) : null}
                  {detail?.staleSourceFiles && detail.staleSourceFiles.length > 0 ? (
                    <>
                      <Badge size="sm" variant="warning">
                        <AlertTriangleIcon className="size-3" />
                        关联文件已变更：{detail.staleSourceFiles.slice(0, 2).join("、")}
                        {detail.staleSourceFiles.length > 2
                          ? ` 等 ${detail.staleSourceFiles.length} 个`
                          : ""}
                      </Badge>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void handleAcknowledgeFresh(detail.id)}
                      >
                        <CheckCheckIcon className="size-3" />
                        确认仍有效
                      </Button>
                      <Button
                        size="xs"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => void handleInspectStale(detail.id)}
                      >
                        <SparklesIcon className="size-3" />
                        巡检更新
                      </Button>
                    </>
                  ) : null}
                  {detail?.attachmentName ? (
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => void handleDownloadAttachment(detail.id)}
                    >
                      <PaperclipIcon className="size-3" />
                      {detail.attachmentName}
                      <DownloadIcon className="size-3" />
                    </Button>
                  ) : null}
                  {detail?.sourceThreadId ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => jumpToThread(detail.sourceThreadId!)}
                    >
                      回溯来源任务
                      <ArrowUpRightIcon className="size-3" />
                    </Button>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {detail ? (
                    <Button
                      size="xs"
                      variant={detail.pinned ? "secondary" : "outline"}
                      disabled={busy}
                      onClick={() => void handleTogglePinned(detail.id, !detail.pinned)}
                    >
                      {detail.pinned ? (
                        <>
                          <PinOffIcon className="size-3" />
                          取消置顶
                        </>
                      ) : (
                        <>
                          <PinIcon className="size-3" />
                          置顶常驻
                        </>
                      )}
                    </Button>
                  ) : null}
                  {detail && detail.history.length > 0 ? (
                    <Button
                      size="xs"
                      variant={showHistory ? "secondary" : "outline"}
                      onClick={() => setShowHistory((prev) => !prev)}
                    >
                      <HistoryIcon className="size-3" />
                      历史 ({detail.history.length})
                    </Button>
                  ) : null}
                  {!isCreating && selectedEntryId ? (
                    <Button
                      size="xs"
                      variant="destructive-outline"
                      disabled={busy}
                      onClick={() => void handleDelete(selectedEntryId)}
                    >
                      <Trash2Icon className="size-3" />
                      删除
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    disabled={busy || isLoadingSelectedDetail}
                    onClick={() => void handleSave()}
                  >
                    {isLoadingSelectedDetail ? "加载中..." : "保存更改"}
                  </Button>
                </div>
              </div>

              {showHistory && detail ? (
                <div className="mb-4 rounded-lg border border-border/70 bg-muted/20 p-3">
                  <div className="mb-2 text-xs font-semibold text-foreground">
                    变更历史（可一键撤销自动或手动合入）
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {detail.history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded border border-border/60 bg-background px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-medium text-foreground">{item.action}</span>
                          <span className="ml-2 text-muted-foreground">{item.actorLabel}</span>
                          <span className="ml-2 text-2xs text-muted-foreground">
                            {item.createdAt.replace("T", " ").slice(0, 19)}
                          </span>
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={busy}
                          onClick={() => void handleRevertHistory(item.id)}
                        >
                          <RotateCcwIcon className="size-3" />
                          撤销此变更
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    标题
                  </label>
                  <Input
                    disabled={isLoadingSelectedDetail}
                    value={currentTitle}
                    placeholder="例如：支付系统核心架构与代码地图"
                    onChange={(event) => setDraftTitle(event.currentTarget.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      一句话摘要（用于自动注入 Agent 索引）
                    </label>
                    <Input
                      disabled={isLoadingSelectedDetail}
                      value={currentSummary}
                      placeholder="留空则自动从正文提炼"
                      onChange={(event) => setDraftSummary(event.currentTarget.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      标签（英文逗号分隔）
                    </label>
                    <Input
                      disabled={isLoadingSelectedDetail}
                      value={currentTags}
                      placeholder="architecture, code-map, domain"
                      onChange={(event) => setDraftTags(event.currentTarget.value)}
                    />
                  </div>
                </div>
                {detail && detail.sourceFiles.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-2xs text-muted-foreground">
                    <span>关联文件：</span>
                    {detail.sourceFiles.map((file) => (
                      <Badge key={file} size="sm" variant="outline">
                        {file}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                <div className="flex min-h-80 flex-1 flex-col">
                  <label className="mb-1 block text-xs font-medium text-muted-foreground">
                    正文内容 (Markdown)
                  </label>
                  <textarea
                    rows={16}
                    disabled={isLoadingSelectedDetail}
                    value={currentContent}
                    placeholder="# 核心背景与约定&#10;&#10;在此编写项目架构、模块边界、业务规则或参考资料..."
                    onChange={(event) => setDraftContent(event.currentTarget.value)}
                    className="min-h-72 w-full flex-1 resize-y rounded-md border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-1 focus:ring-inset focus:ring-ring disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
