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
            className="rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface px-4 py-3.5 text-xs shadow-composer dark:shadow-composer-dark"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-warning-foreground">
                  <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
                  <BookOpenIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-semibold">{actionLabel}</span>
                  <Badge size="sm" variant="secondary">
                    {proposal.authorLabel}
                  </Badge>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {proposal.title}
                </p>
                {proposal.summary ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                    {proposal.summary}
                  </p>
                ) : null}
              </div>
              <Button
                size="xs"
                variant="ghost-muted"
                onClick={() => setExpandedId(expanded ? null : proposal.id)}
              >
                {expanded ? (
                  <ChevronDownIcon className="size-3" />
                ) : (
                  <ChevronRightIcon className="size-3" />
                )}
                预览
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => void handleReview(proposal, "approve")}
              >
                <CheckIcon className="size-3.5" />
                批准合入
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void handleReview(proposal, "reject")}
              >
                <XIcon className="size-3.5" />
                忽略
              </Button>
              <Button
                size="xs"
                variant="ghost-muted"
                onClick={() => {
                  void navigate({ to: "/knowledge" });
                }}
              >
                在知识库中查看
                <ExternalLinkIcon className="size-3" />
              </Button>
            </div>
            {expanded ? (
              <div className="mt-3 border-t border-border/60 pt-2.5">
                {proposal.rationale ? (
                  <p className="mb-1.5 text-xs text-muted-foreground">
                    沉淀理由：{proposal.rationale}
                  </p>
                ) : null}
                <pre className="max-h-36 overflow-auto rounded-lg bg-card p-3 font-mono text-2xs leading-relaxed whitespace-pre-wrap break-words text-foreground">
                  {proposal.content.slice(0, 1_500)}
                </pre>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
