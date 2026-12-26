import {
  type EnvironmentId,
  type KnowledgeEntryId,
  type KnowledgeEntrySummary,
  type KnowledgeProposal,
  type ProjectId,
  type ThreadId,
} from "@agentrouter/contracts";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangleIcon,
  ArrowUpCircleIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  CheckCheckIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import {
  knowledgeAcknowledgeFreshCommand,
  knowledgeDeleteCommand,
  knowledgeDistillThreadCommand,
  knowledgeInspectStaleCommand,
  knowledgeListProposalsQuery,
  threadKnowledgeListQuery,
  knowledgeProposePromoteCommand,
  knowledgeReadQuery,
  knowledgeReviewProposalCommand,
  knowledgeSetPinnedCommand,
  knowledgeUploadFileCommand,
  knowledgeUpsertCommand,
  readBrowserFileAsBase64,
} from "../../state/knowledge";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import ChatMarkdown from "../ChatMarkdown";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { toastManager } from "../ui/toast";

export interface ThreadKnowledgePanelProps {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId | null;
  readonly threadId: ThreadId;
  readonly visible: boolean;
}

export function ThreadKnowledgePanel({
  environmentId,
  projectId,
  threadId,
  visible,
}: ThreadKnowledgePanelProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedEntryId, setExpandedEntryId] = useState<KnowledgeEntryId | null>(null);
  const [showGlobal, setShowGlobal] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerScope, setComposerScope] = useState<"thread" | "project">("thread");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSummary, setDraftSummary] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const listResult = useEnvironmentQuery(
    visible
      ? threadKnowledgeListQuery({
          environmentId,
          input: {
            scope: "all",
            projectId,
            threadId,
            ...(searchQuery.trim() ? { query: searchQuery.trim() } : {}),
          },
        })
      : null,
  );

  const proposalsResult = useEnvironmentQuery(
    visible
      ? knowledgeListProposalsQuery({
          environmentId,
          input: {
            targetScope: "all",
            projectId,
            status: "pending",
          },
        })
      : null,
  );

  const detailResult = useEnvironmentQuery(
    expandedEntryId
      ? knowledgeReadQuery({
          environmentId,
          input: { entryId: expandedEntryId },
        })
      : null,
  );

  const runUpsert = useAtomCommand(knowledgeUpsertCommand);
  const runUpload = useAtomCommand(knowledgeUploadFileCommand);
  const runDelete = useAtomCommand(knowledgeDeleteCommand);
  const runProposePromote = useAtomCommand(knowledgeProposePromoteCommand);
  const runDistillThread = useAtomCommand(knowledgeDistillThreadCommand);
  const runReviewProposal = useAtomCommand(knowledgeReviewProposalCommand);
  const runSetPinned = useAtomCommand(knowledgeSetPinnedCommand);
  const runAcknowledgeFresh = useAtomCommand(knowledgeAcknowledgeFreshCommand);
  const runInspectStale = useAtomCommand(knowledgeInspectStaleCommand);

  const entries = listResult.data?.entries ?? [];
  const pendingProposals = proposalsResult.data?.proposals ?? [];
  const threadEntries = entries.filter((entry) => entry.scope === "thread");
  const projectEntries = entries.filter((entry) => entry.scope === "project");
  const globalEntries = entries.filter((entry) => entry.scope === "global");
  const expandedDetail = detailResult.data ?? null;

  const refreshAll = () => {
    void listResult.refresh();
    void proposalsResult.refresh();
    if (expandedEntryId) void detailResult.refresh();
  };

  const handleCreateNote = async () => {
    const title = draftTitle.trim();
    if (!title) {
      toastManager.add({ type: "error", title: "请填写知识标题" });
      return;
    }
    setBusy(true);
    const result = await runUpsert({
      environmentId,
      input: {
        scope: composerScope === "project" && projectId ? "project" : "thread",
        projectId,
        threadId: composerScope === "thread" ? threadId : null,
        title,
        summary: draftSummary.trim(),
        content: draftContent,
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      setComposerOpen(false);
      setDraftTitle("");
      setDraftSummary("");
      setDraftContent("");
      setExpandedEntryId(result.value.id);
      refreshAll();
      toastManager.add({ type: "success", title: "已写入共享知识库" });
    }
  };

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    let count = 0;
    for (const file of Array.from(files)) {
      const contentBase64 = await readBrowserFileAsBase64(file).catch(() => null);
      if (!contentBase64) continue;
      const result = await runUpload({
        environmentId,
        input: {
          scope: projectId ? "project" : "thread",
          projectId,
          threadId: projectId ? null : threadId,
          fileName: file.name,
          ...(file.type ? { mimeType: file.type } : {}),
          contentBase64,
        },
      });
      if (result._tag === "Success") count++;
    }
    setBusy(false);
    if (count > 0) {
      refreshAll();
      toastManager.add({ type: "success", title: `已上传 ${count} 份知识资料` });
    }
  };

  const handleDistill = async () => {
    if (!projectId) {
      toastManager.add({ type: "error", title: "当前会话未关联项目，无法提炼至项目知识库" });
      return;
    }
    setBusy(true);
    const result = await runDistillThread({
      environmentId,
      input: {
        threadId,
        projectId,
        targetScope: "project",
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      toastManager.add({
        type: "success",
        title:
          result.value.status === "auto-approved"
            ? "已提炼并自动合入项目知识库"
            : "已生成项目知识提升提案，请确认合入",
      });
    }
  };

  const handlePromoteEntry = async (
    entry: KnowledgeEntrySummary,
    targetScope: "project" | "global",
  ) => {
    if (targetScope === "project" && !projectId) {
      toastManager.add({ type: "error", title: "当前会话未关联项目" });
      return;
    }
    setBusy(true);
    const fullContent =
      expandedDetail?.id === entry.id ? expandedDetail.content : `${entry.summary}\n`;
    const result = await runProposePromote({
      environmentId,
      input: {
        targetScope,
        targetProjectId: targetScope === "project" ? projectId : null,
        mode: "create",
        sourceThreadId: threadId,
        sourceEntryId: entry.id,
        title: entry.title,
        summary: entry.summary,
        content: fullContent,
        tags: [...entry.tags],
        sourceFiles: [...entry.sourceFiles],
        rationale: "由操作员从任务共享黑板发起提升。",
      },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      toastManager.add({
        type: "success",
        title:
          result.value.status === "auto-approved"
            ? `已自动提升至${targetScope === "project" ? "项目" : "全局"}知识库`
            : "已提交提升提案，请在顶部确认合入",
      });
    }
  };

  const handleReviewProposal = async (
    proposal: KnowledgeProposal,
    decision: "approve" | "reject",
  ) => {
    setBusy(true);
    const result = await runReviewProposal({
      environmentId,
      input: { proposalId: proposal.id, decision },
    });
    setBusy(false);
    if (result._tag === "Success") {
      refreshAll();
      toastManager.add({
        type: "success",
        title: decision === "approve" ? "已批准并合入知识库" : "已驳回提案",
      });
    }
  };

  const handleDelete = async (entryId: KnowledgeEntryId) => {
    setBusy(true);
    const res = await runDelete({ environmentId, input: { entryId } });
    setBusy(false);
    if (res._tag === "Success" && res.value.deleted) {
      if (expandedEntryId === entryId) setExpandedEntryId(null);
      refreshAll();
    }
  };

  const handleTogglePinned = async (entryId: KnowledgeEntryId, nextPinned: boolean) => {
    setBusy(true);
    const res = await runSetPinned({ environmentId, input: { entryId, pinned: nextPinned } });
    setBusy(false);
    if (res._tag === "Success") {
      refreshAll();
      toastManager.add({
        type: "success",
        title: nextPinned ? "已置顶，将常驻 Agent 上下文" : "已取消置顶",
      });
    }
  };

  const handleAcknowledgeFresh = async (entryId: KnowledgeEntryId, prevSourceCount: number) => {
    setBusy(true);
    const res = await runAcknowledgeFresh({ environmentId, input: { entryId } });
    setBusy(false);
    if (res._tag === "Success") {
      refreshAll();
      const prunedCount = Math.max(0, prevSourceCount - res.value.sourceFiles.length);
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
    setBusy(true);
    const res = await runInspectStale({ environmentId, input: { entryId } });
    setBusy(false);
    if (res._tag === "Success") {
      refreshAll();
      if (res.value.outcome === "proposal_created") {
        toastManager.add({
          type: "success",
          title: "已生成更新提案，请在顶部确认合入",
          description: res.value.reason,
        });
      } else {
        toastManager.add({
          type: "info",
          title: res.value.outcome === "still_fresh" ? "巡检完成：规则仍有效" : "无需巡检更新",
          description: res.value.reason,
        });
      }
    }
  };

  const renderEntryCard = (entry: KnowledgeEntrySummary) => {
    const expanded = expandedEntryId === entry.id;
    const content = expandedDetail?.id === entry.id ? expandedDetail.content : undefined;
    const renderAsMarkdown =
      entry.kind !== "mounted-file" || /\.(?:md|markdown)$/i.test(entry.mountedRelativePath ?? "");
    return (
      <div
        key={entry.id}
        className="overflow-hidden rounded-lg bg-card transition-colors hover:bg-accent/40"
      >
        <button
          type="button"
          className="flex w-full cursor-pointer items-start justify-between gap-2.5 p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          onClick={() => setExpandedEntryId(expanded ? null : entry.id)}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {expanded ? (
                <ChevronDownIcon className="size-3.5 shrink-0 text-primary" />
              ) : (
                <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              {entry.pinned ? <PinIcon className="size-3 shrink-0 text-primary" /> : null}
              <span className="truncate text-xs font-medium text-foreground">{entry.title}</span>
            </div>
            {entry.matchSnippet ? (
              <p className="mt-1 line-clamp-2 pl-5 text-2xs leading-relaxed text-foreground/85">
                {entry.matchSnippet}
              </p>
            ) : entry.summary ? (
              <p className="mt-1 line-clamp-2 pl-5 text-2xs leading-relaxed text-muted-foreground">
                {entry.summary}
              </p>
            ) : null}
            {entry.staleSourceFiles && entry.staleSourceFiles.length > 0 ? (
              <div className="mt-1.5 flex items-center gap-1 pl-5 text-3xs font-medium text-warning-foreground">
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
          </div>
          <Badge size="sm" variant="secondary">
            {entry.kind === "mounted-file"
              ? "实时挂载"
              : entry.authorLabel || (entry.authorKind === "agent" ? "Agent" : "用户")}
          </Badge>
        </button>

        {expanded ? (
          <div className="border-t border-border/50 bg-muted/20 px-3 py-2.5">
            <div className="max-h-56 overflow-auto rounded-lg border border-border/50 bg-background/80 p-2.5">
              {content === undefined ? (
                <p className="text-2xs text-muted-foreground">加载中...</p>
              ) : renderAsMarkdown ? (
                <ChatMarkdown
                  text={content}
                  cwd={undefined}
                  parseRawHtml={false}
                  className="text-xs"
                />
              ) : (
                <pre className="font-mono text-2xs leading-relaxed whitespace-pre-wrap break-words">
                  {content}
                </pre>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {entry.scope === "thread" ? (
                  <>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={busy || !projectId || expandedDetail?.id !== entry.id}
                      onClick={() => void handlePromoteEntry(entry, "project")}
                    >
                      <ArrowUpCircleIcon className="size-3" />
                      提升到项目
                    </Button>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={busy || expandedDetail?.id !== entry.id}
                      onClick={() => void handlePromoteEntry(entry, "global")}
                    >
                      <ArrowUpCircleIcon className="size-3" />
                      提升到全局
                    </Button>
                  </>
                ) : null}
                {entry.scope !== "thread" ? (
                  <Button
                    size="xs"
                    variant={entry.pinned ? "secondary" : "outline"}
                    disabled={busy}
                    onClick={() => void handleTogglePinned(entry.id, !entry.pinned)}
                  >
                    {entry.pinned ? (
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
                {entry.staleSourceFiles && entry.staleSourceFiles.length > 0 ? (
                  <>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void handleAcknowledgeFresh(entry.id, entry.sourceFiles.length)
                      }
                    >
                      <CheckCheckIcon className="size-3" />
                      确认仍有效
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void handleInspectStale(entry.id)}
                    >
                      <SparklesIcon className="size-3" />
                      巡检更新
                    </Button>
                  </>
                ) : null}
                {entry.sourceThreadId && entry.sourceThreadId !== threadId ? (
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      void navigate({
                        to: "/$environmentId/$threadId",
                        params: { environmentId, threadId: entry.sourceThreadId! },
                      });
                    }}
                  >
                    回溯来源任务
                    <ArrowUpRightIcon className="size-3" />
                  </Button>
                ) : null}
              </div>
              <Button
                size="xs"
                variant="ghost"
                disabled={busy}
                onClick={() => void handleDelete(entry.id)}
              >
                <Trash2Icon className="size-3" />
                删除
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-background">
      <div className="flex shrink-0 flex-col gap-2.5 border-b border-border/50 bg-muted/15 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary">
              <BookOpenIcon className="size-3.5" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-foreground">
              分层共享知识库
            </span>
          </div>
          <Button
            size="xs"
            variant="ghost"
            onClick={() => {
              void navigate({ to: "/knowledge" });
            }}
          >
            管理全部
            <ExternalLinkIcon className="size-3" />
          </Button>
        </div>

        <Input
          size="sm"
          placeholder="搜索正文、标题、摘要或标签..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.currentTarget.value)}
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="xs"
            variant="secondary"
            disabled={busy}
            onClick={() => setComposerOpen((prev) => !prev)}
          >
            <PlusIcon className="size-3" />
            新建黑板/知识
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            accept=".md,.markdown,.txt,.json,.yaml,.yml,.csv,.pdf,.docx,.xlsx,.png,.jpg,.jpeg,.webp"
            onChange={(event) => {
              void handleUpload(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
          <Button
            size="xs"
            variant="outline"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon className="size-3" />
            上传资料
          </Button>
          <Button
            size="xs"
            variant="outline"
            disabled={busy || !projectId}
            onClick={() => void handleDistill()}
          >
            <SparklesIcon className="size-3" />
            提炼本次任务
          </Button>
        </div>
      </div>

      {composerOpen ? (
        <div className="flex shrink-0 flex-col gap-2 border-b border-border/60 bg-muted/20 p-3">
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant={composerScope === "thread" ? "secondary" : "ghost"}
              onClick={() => setComposerScope("thread")}
            >
              当前任务黑板
            </Button>
            {projectId ? (
              <Button
                size="xs"
                variant={composerScope === "project" ? "secondary" : "ghost"}
                onClick={() => setComposerScope("project")}
              >
                项目公共知识
              </Button>
            ) : null}
          </div>
          <Input
            size="sm"
            placeholder="标题（例如：多子代理接口约定）"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.currentTarget.value)}
          />
          <Input
            size="sm"
            placeholder="一句话摘要（选填）"
            value={draftSummary}
            onChange={(event) => setDraftSummary(event.currentTarget.value)}
          />
          <Textarea
            size="sm"
            rows={4}
            placeholder="写入 Markdown 正文，主控与子代理将自动可见索引并按需读取..."
            value={draftContent}
            onChange={(event) => setDraftContent(event.currentTarget.value)}
          />
          <div className="flex items-center justify-end gap-1.5">
            <Button size="xs" variant="ghost" onClick={() => setComposerOpen(false)}>
              取消
            </Button>
            <Button size="xs" disabled={busy} onClick={() => void handleCreateNote()}>
              保存
            </Button>
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {listResult.error ? (
          <div
            role="alert"
            className="mb-3 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-destructive">知识库连接异常，暂时无法同步</span>
              <Button size="xs" variant="outline" onClick={refreshAll}>
                重试
              </Button>
            </div>
            <p className="mt-1 break-words text-2xs text-destructive/85">{listResult.error}</p>
          </div>
        ) : null}

        {pendingProposals.length > 0 ? (
          <div className="mb-3 rounded-lg border border-warning/30 bg-warning-surface p-2.5">
            <div className="mb-1.5 text-xs font-semibold text-warning-foreground">
              待确认知识提升 ({pendingProposals.length})
            </div>
            <div className="flex flex-col gap-2">
              {pendingProposals.map((proposal) => (
                <div
                  key={proposal.id}
                  className="rounded-md border border-border/70 bg-background p-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-medium text-foreground">{proposal.title}</span>
                    <Badge size="sm" variant="secondary">
                      {proposal.targetScope === "global" ? "升至全局" : "升至项目"}
                    </Badge>
                  </div>
                  {proposal.summary ? (
                    <p className="mt-1 text-2xs text-muted-foreground">{proposal.summary}</p>
                  ) : null}
                  <div className="mt-2 flex items-center gap-1.5">
                    <Button
                      size="xs"
                      disabled={busy}
                      onClick={() => void handleReviewProposal(proposal, "approve")}
                    >
                      <CheckIcon className="size-3" />
                      批准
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
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              当前任务共享黑板 ({threadEntries.length})
            </span>
          </div>
          {listResult.data === null ? (
            listResult.error ? null : (
              <p role="status" className="text-xs text-muted-foreground">
                正在读取任务黑板…
              </p>
            )
          ) : threadEntries.length === 0 ? (
            <p className="rounded-md border border-dashed border-border/60 px-2.5 py-3 text-2xs text-muted-foreground">
              主 Agent 或子 Agent 写入的任务级共享上下文会实时显示在这里，跨 worktree 共享。
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">{threadEntries.map(renderEntryCard)}</div>
          )}
        </div>

        <div className="mb-4">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
              当前项目公共知识 ({projectEntries.length})
            </span>
          </div>
          {listResult.data === null && listResult.error ? null : projectEntries.length === 0 ? (
            <p className="rounded-md border border-dashed border-border/60 px-2.5 py-3 text-2xs text-muted-foreground">
              暂无项目知识。可上传架构文档、代码地图，或从任务黑板提升沉淀。
            </p>
          ) : (
            <div className="flex flex-col gap-1.5">{projectEntries.map(renderEntryCard)}</div>
          )}
        </div>

        <div>
          <button
            type="button"
            className="mb-1.5 flex w-full items-center justify-between text-2xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
            onClick={() => setShowGlobal((prev) => !prev)}
          >
            <span>工作台全局知识 ({globalEntries.length})</span>
            {showGlobal ? (
              <ChevronDownIcon className="size-3.5" />
            ) : (
              <ChevronRightIcon className="size-3.5" />
            )}
          </button>
          {showGlobal ? (
            globalEntries.length === 0 ? (
              <p className="rounded-md border border-dashed border-border/60 px-2.5 py-3 text-2xs text-muted-foreground">
                暂无全局知识，点击右上角「管理全部」即可添加跨项目通用规范。
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">{globalEntries.map(renderEntryCard)}</div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
