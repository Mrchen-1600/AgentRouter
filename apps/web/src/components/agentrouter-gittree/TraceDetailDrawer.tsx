import {
  ArrowUpRightIcon,
  Clock3Icon,
  CpuIcon,
  ExternalLinkIcon,
  FileCode2Icon,
  GitBranchIcon,
  XIcon,
} from "lucide-react";
import ChatMarkdown from "~/components/ChatMarkdown";
import { useDomainI18n } from "~/i18n";
import { workspaceMessages } from "~/i18n/domains/workspace";
import { cn } from "~/lib/utils";
import type { GitTreeSource, ProcessEvent } from "./process-types";
import {
  formatClockRange,
  resolveStatusPillClass,
  resolveTraceNodeStyle,
} from "./TraceNodeVisuals";

const EVENT_KIND_KEYS: Readonly<Record<ProcessEvent["kind"], keyof typeof workspaceMessages>> = {
  activity: "gittree.event.activity",
  start: "gittree.event.start",
  commit: "gittree.event.commit",
  handoff: "gittree.event.handoff",
  checkpoint: "gittree.event.checkpoint",
  test: "gittree.event.test",
  review: "gittree.event.review",
  fork: "gittree.event.fork",
  merge: "gittree.event.merge",
  artifact: "gittree.event.artifact",
  tool: "gittree.event.tool",
  switch: "gittree.event.switch",
  compact: "gittree.event.compact",
  wait: "gittree.event.wait",
  xref: "gittree.event.xref",
  error: "gittree.event.error",
  retry: "gittree.event.retry",
};

const STATUS_KEYS: Readonly<Record<string, keyof typeof workspaceMessages>> = {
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
};

export function TraceDetailDrawer({
  event,
  canShowInTimeline,
  sourceUnavailable,
  hasSubagentLane,
  onClose,
  onOpenFile,
  onShowSource,
  onInspectSubagent,
}: {
  readonly event: ProcessEvent;
  readonly canShowInTimeline: boolean;
  readonly sourceUnavailable: boolean;
  readonly hasSubagentLane: boolean;
  readonly onClose: () => void;
  readonly onOpenFile: (relativePath: string) => void;
  readonly onShowSource: (source: GitTreeSource) => void;
  readonly onInspectSubagent: (laneId: string) => void;
}) {
  const { t } = useDomainI18n(workspaceMessages);
  const style = resolveTraceNodeStyle(event);
  const Icon = style.icon;
  const detail = event.detail;
  const statusKey = event.statusCode ? STATUS_KEYS[event.statusCode] : undefined;
  const statusText = statusKey ? t(statusKey) : (event.statusCode ?? t("gittree.status.unknown"));
  const timing = formatClockRange(detail?.startedAtIso, detail?.completedAtIso);
  const files = event.filePaths ?? [];
  const subagentLaneId = detail?.subagentLaneId ?? null;

  return (
    <aside
      aria-label={t("gittree.traceDetailTitle")}
      data-testid="trace-node-detail"
      className="flex max-h-1/2 min-h-0 shrink-0 flex-col border-t border-border bg-card shadow-lg"
    >
      <div className="flex items-start gap-2.5 border-b border-border/70 px-3.5 py-2.5">
        <span
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg",
            style.badgeClass,
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-xs font-semibold text-foreground">{event.label}</h3>
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 text-3xs font-medium",
                resolveStatusPillClass(event.statusCode),
              )}
            >
              {statusText}
            </span>
          </div>
          {event.oneLineSummary && event.oneLineSummary !== event.label ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
              {event.oneLineSummary}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={t("gittree.closeDetail")}
          onClick={onClose}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <XIcon className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
        <div className="flex flex-wrap items-center gap-1.5 text-2xs">
          <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/45 px-2 py-0.5 font-mono tabular-nums text-foreground">
            <Clock3Icon className="size-3 text-muted-foreground" aria-hidden="true" />
            {event.durationLabel ?? t("gittree.unknownDuration")}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/45 px-2 py-0.5 text-muted-foreground">
            {t(EVENT_KIND_KEYS[event.kind])}
            {detail?.toolName ? (
              <span className="font-mono text-foreground/85">· {detail.toolName}</span>
            ) : null}
          </span>
          {detail?.providerName || detail?.modelName ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/45 px-2 py-0.5 text-foreground/90">
              <CpuIcon className="size-3 text-muted-foreground" aria-hidden="true" />
              {detail.providerName && detail.modelName && detail.providerName !== detail.modelName
                ? `${detail.providerName} · ${detail.modelName}`
                : (detail.modelName ?? detail.providerName)}
            </span>
          ) : null}
          {detail?.exitCode !== null && detail?.exitCode !== undefined ? (
            <span
              className={cn(
                "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-3xs",
                detail.exitCode === 0
                  ? "bg-success/12 text-success-foreground"
                  : "bg-error-surface text-error-foreground",
              )}
            >
              {t("gittree.metaExitCode", { code: detail.exitCode })}
            </span>
          ) : null}
          {timing ? (
            <span className="inline-flex items-center rounded-md border border-border/60 bg-background/70 px-2 py-0.5 font-mono text-3xs tabular-nums text-muted-foreground">
              {timing}
            </span>
          ) : null}
        </div>

        {detail?.errorMessage ? (
          <div className="rounded-lg border border-error/30 bg-error-surface p-2.5 text-xs text-error-foreground">
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              <span>{t("gittree.sectionError")}</span>
              {detail.errorCode ? (
                <span className="rounded bg-error/15 px-1.5 py-0.5 font-mono text-3xs">
                  {detail.errorCode}
                </span>
              ) : null}
            </div>
            <pre className="max-h-36 overflow-auto font-mono text-2xs whitespace-pre-wrap break-words">
              {detail.errorMessage}
            </pre>
          </div>
        ) : null}

        {detail?.command ? (
          <TraceTextSection title={t("gittree.sectionCommand")} content={detail.command} />
        ) : null}

        {detail?.subagentPrompt ? (
          <TraceTextSection title={t("gittree.sectionPrompt")} content={detail.subagentPrompt} />
        ) : null}

        {detail?.inputPreview ? (
          <TraceTextSection title={t("gittree.sectionInput")} content={detail.inputPreview} />
        ) : null}

        {detail?.changedFiles && detail.changedFiles.length > 0 ? (
          <div className="space-y-1.5">
            <div className="text-2xs font-medium text-muted-foreground">
              {t("gittree.sectionFiles")}
            </div>
            <div className="divide-y divide-border/50 overflow-hidden rounded-lg border border-border/70 bg-muted/25">
              {detail.changedFiles.map((file) => (
                <div
                  key={`${file.operation}:${file.path}`}
                  className="flex items-center gap-2 px-2.5 py-1.5 text-xs"
                >
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-3xs uppercase text-muted-foreground">
                    {file.operation}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-foreground/90">
                    {file.path}
                  </span>
                  {file.additions !== undefined || file.deletions !== undefined ? (
                    <span className="shrink-0 font-mono text-3xs tabular-nums">
                      <span className="text-diff-addition-foreground">+{file.additions ?? 0}</span>{" "}
                      <span className="text-diff-deletion-foreground">-{file.deletions ?? 0}</span>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {detail?.subagentResult ? (
          <TraceTextSection title={t("gittree.sectionResult")} content={detail.subagentResult} />
        ) : null}

        {detail?.outputPreview ? (
          <TraceTextSection title={t("gittree.sectionOutput")} content={detail.outputPreview} />
        ) : null}

        {detail?.textPreview ? (
          <TraceTextSection
            title={t("gittree.sectionContent")}
            content={detail.textPreview}
            markdown={
              detail.itemType === "assistant_message" ||
              detail.itemType === "user_message" ||
              detail.itemType === "proposed_plan"
            }
          />
        ) : null}

        {files.length > 0 ? (
          <div className="space-y-1.5">
            <div className="text-2xs font-medium text-muted-foreground">
              {t("gittree.eventFiles")}
            </div>
            <ul className="flex flex-wrap gap-1.5" aria-label={t("gittree.eventFiles")}>
              {files.map((path) => (
                <li key={path}>
                  <button
                    type="button"
                    aria-label={t("gittree.openFile", { path })}
                    onClick={() => onOpenFile(path)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border/80 bg-background px-2 py-1 font-mono text-2xs text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <FileCode2Icon className="size-3 shrink-0" aria-hidden="true" />
                    <span className="max-w-56 truncate">{path}</span>
                    <ExternalLinkIcon className="size-2.5 opacity-60" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {subagentLaneId && hasSubagentLane ? (
            <button
              type="button"
              onClick={() => onInspectSubagent(subagentLaneId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-guest/30 bg-guest-surface px-2.5 py-1.5 text-xs font-medium text-guest-foreground transition-colors hover:bg-guest/15"
            >
              <GitBranchIcon className="size-3.5" aria-hidden="true" />
              {t("gittree.viewSubagentTrace")}
              <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {canShowInTimeline && event.source ? (
            <button
              type="button"
              onClick={() => onShowSource(event.source!)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              {t("gittree.showInTimeline")}
            </button>
          ) : null}
        </div>
        {sourceUnavailable ? (
          <p role="status" className="text-xs text-muted-foreground">
            {t("gittree.sourceUnavailable")}
          </p>
        ) : null}
      </div>
    </aside>
  );
}

function TraceTextSection({
  title,
  content,
  markdown = false,
}: {
  readonly title: string;
  readonly content: string;
  readonly markdown?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="text-2xs font-medium text-muted-foreground">{title}</div>
      {markdown ? (
        <div className="rounded-lg border border-border/70 bg-background p-2.5">
          <ChatMarkdown text={content} cwd={undefined} parseRawHtml={false} className="text-xs" />
        </div>
      ) : (
        <pre className="max-h-40 overflow-auto rounded-lg border border-border/70 bg-code p-2.5 font-mono text-2xs leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
          {content}
        </pre>
      )}
    </div>
  );
}
