import type { EnvironmentId, KnowledgeProposal, ProjectId, ThreadId } from "@agentrouter/contracts";
import { useNavigate } from "@tanstack/react-router";
import {
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";

import {
  knowledgeReviewProposalCommand,
  threadKnowledgeProposalsQuery,
} from "../../state/knowledge";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { toastManager } from "../ui/toast";

export interface ThreadKnowledgeProposalBannerProps {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId | null;
  readonly threadId: ThreadId;
}

export function ThreadKnowledgeProposalBanner({
  environmentId,
  projectId,
  threadId,
}: ThreadKnowledgeProposalBannerProps) {
  const navigate = useNavigate();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const proposalsResult = useEnvironmentQuery(
    threadKnowledgeProposalsQuery({
      environmentId,
      input: {
        targetScope: "all",
        projectId,
        sourceThreadId: threadId,
        status: "pending",
      },
    }),
  );
  const runReview = useAtomCommand(knowledgeReviewProposalCommand);
  const proposals = proposalsResult.data?.proposals ?? [];

  if (proposals.length === 0) return null;

  const handleReview = async (proposal: KnowledgeProposal, decision: "approve" | "reject") => {
    setBusyId(proposal.id);
    const result = await runReview({
      environmentId,
      input: { proposalId: proposal.id, decision },
    });
    setBusyId(null);
    if (result._tag === "Success") {
      if (expandedId === proposal.id) setExpandedId(null);
      void proposalsResult.refresh();
      toastManager.add({
        type: "success",
        title: decision === "approve" ? "已批准并写入知识库" : "已忽略该知识建议",
      });
    }
  };

  return (
    <div className="mb-2 flex max-h-72 flex-col gap-1.5 overflow-y-auto">
      {proposals.map((proposal) => {
        const expanded = expandedId === proposal.id;
        const busy = busyId === proposal.id;
        const scopeLabel = proposal.targetScope === "global" ? "全局知识库" : "项目知识库";
        const actionLabel =
          proposal.mode === "update"
            ? `更新${scopeLabel}${proposal.targetEntryTitle ? `「${proposal.targetEntryTitle}」` : ""}`
            : `沉淀到${scopeLabel}`;
        return (
          <section
            key={proposal.id}
            aria-label={`知识沉淀确认：${proposal.title}`}
            className="rounded-xl border border-warning/35 bg-warning-surface/70 px-3 py-2.5 text-xs shadow-2xs backdrop-blur-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <BookOpenIcon className="size-3.5 shrink-0 text-warning-foreground" />
                  <span className="font-semibold text-foreground">{actionLabel}</span>
                  <Badge size="sm" variant="secondary">
                    {proposal.authorLabel}
                  </Badge>
                </div>
                <p className="mt-1 truncate font-medium text-foreground">{proposal.title}</p>
                {proposal.summary ? (
                  <p className="mt-0.5 line-clamp-2 text-2xs leading-relaxed text-muted-foreground">
                    {proposal.summary}
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setExpandedId(expanded ? null : proposal.id)}
                >
                  {expanded ? (
                    <ChevronDownIcon className="size-3" />
                  ) : (
                    <ChevronRightIcon className="size-3" />
                  )}
                  预览
                </Button>
                <Button
                  size="xs"
                  disabled={busy}
                  onClick={() => void handleReview(proposal, "approve")}
                >
                  <CheckIcon className="size-3" />
                  批准合入
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void handleReview(proposal, "reject")}
                >
                  <XIcon className="size-3" />
                  忽略
                </Button>
              </div>
            </div>
            {expanded ? (
              <div className="mt-2 border-t border-border/60 pt-2">
                {proposal.rationale ? (
                  <p className="mb-1.5 text-2xs text-muted-foreground">
                    沉淀理由：{proposal.rationale}
                  </p>
                ) : null}
                <pre className="max-h-36 overflow-auto rounded-md border border-border/60 bg-background/90 p-2 font-mono text-2xs leading-relaxed whitespace-pre-wrap break-words text-foreground">
                  {proposal.content.slice(0, 1_500)}
                </pre>
                <div className="mt-1.5 flex justify-end">
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      void navigate({ to: "/knowledge" });
                    }}
                  >
                    在知识库中编辑后合入
                    <ExternalLinkIcon className="size-3" />
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
