import { ShieldIcon } from "lucide-react";
import { memo, use } from "react";
import { useDomainI18n } from "~/i18n";
import { timelineMessages } from "~/i18n/domains/timeline";
import { type PendingApproval } from "../../session-logic";
import { InlineButton } from "../ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { ComposerPendingApprovalActions } from "./ComposerPendingApprovalActions";
import { ToolActivityIconView, type WorkEntryIconName } from "./TimelineToolActivityIcon";
import { TimelineRowCtx } from "./timelineRowContext";

const APPROVAL_PRESENTATION = {
  command: {
    icon: "terminal",
    labelKey: "approval.kind.command.label",
    detailLabelKey: "approval.kind.command.detailLabel",
  },
  "file-change": {
    icon: "square-pen",
    labelKey: "approval.kind.fileChange.label",
    detailLabelKey: "approval.kind.fileChange.detailLabel",
  },
  "file-read": {
    icon: "eye",
    labelKey: "approval.kind.fileRead.label",
    detailLabelKey: "approval.kind.fileRead.detailLabel",
  },
  permission: {
    icon: "wrench",
    labelKey: "approval.kind.permission.label",
    detailLabelKey: "approval.kind.permission.detailLabel",
  },
  "mcp-elicitation": {
    icon: "hammer",
    labelKey: "approval.kind.mcpElicitation.label",
    detailLabelKey: "approval.kind.mcpElicitation.detailLabel",
  },
} as const satisfies Record<
  PendingApproval["requestKind"],
  {
    icon: WorkEntryIconName;
    labelKey: keyof typeof timelineMessages;
    detailLabelKey: keyof typeof timelineMessages;
  }
>;

export const TimelinePendingApprovalRow = memo(function TimelinePendingApprovalRow({
  approval,
}: {
  approval: PendingApproval;
}) {
  const { t } = useDomainI18n(timelineMessages);
  const { respondingRequestIds, canOperateThread, onRespondToApproval } = use(TimelineRowCtx);
  const presentation = APPROVAL_PRESENTATION[approval.requestKind];
  const presentationLabel = t(presentation.labelKey);
  const presentationDetailLabel = t(presentation.detailLabelKey);
  const canRespond = approval.responseCapability === "live";
  const fullAccessOverrideQuestion = t("approval.fullAccessOverride.question");
  return (
    <div
      role="group"
      aria-label={presentationLabel}
      data-v2-item-type="approval_request"
      className="my-2 rounded-xl border-0 border-l-4 border-l-warning bg-warning-surface p-4 shadow-composer dark:shadow-composer-dark"
    >
      <div className="flex items-center gap-2 text-xs font-semibold text-warning-foreground">
        <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
        <ToolActivityIconView
          icon={undefined}
          fallbackName={presentation.icon}
          className="block size-3.5 shrink-0 stroke-2"
          muted={false}
        />
        <span>{presentationLabel}</span>
        {approval.appName ? (
          <>
            <span aria-hidden="true" className="font-normal text-muted-foreground">
              ·
            </span>
            <span className="font-normal text-muted-foreground">{approval.appName}</span>
          </>
        ) : null}
      </div>
      <div className="mt-2.5 rounded-lg bg-card p-3">
        <code
          aria-label={presentationDetailLabel}
          className="block max-h-40 min-w-0 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-foreground select-text! wrap-anywhere [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70"
          data-approval-detail="complete"
          tabIndex={0}
        >
          {approval.detail || presentationLabel}
        </code>
        {approval.reason ? (
          <p className="mt-1.5 text-xs text-muted-foreground select-text wrap-anywhere">
            {approval.reason}
          </p>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        {canRespond ? (
          <>
            {onRespondToApproval ? (
              <ComposerPendingApprovalActions
                presentation="inline"
                requestId={approval.requestId}
                disabled={!canOperateThread}
                isResponding={respondingRequestIds.includes(approval.requestId)}
                canRespond={canRespond}
                options={approval.options}
                onRespondToApproval={onRespondToApproval}
              />
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-warning-foreground">
                <ShieldIcon aria-hidden className="size-3.5 shrink-0" />
                {t("approval.waiting")}
              </span>
            )}
          </>
        ) : (
          <span className="font-medium text-warning-foreground">
            {t("approval.runProcessGone")}
          </span>
        )}
        {approval.fullAccessOverride ? (
          <Popover>
            <PopoverTrigger openOnHover render={<InlineButton tone="muted" />}>
              {fullAccessOverrideQuestion}
            </PopoverTrigger>
            <PopoverPopup
              aria-label={fullAccessOverrideQuestion}
              tooltipStyle
              side="top"
              className="max-w-[min(22rem,calc(100vw-2rem))] whitespace-normal"
            >
              {t(
                approval.fullAccessOverride === "ask_rule"
                  ? "approval.fullAccessOverride.askRule"
                  : "approval.fullAccessOverride.safetyCheck",
              )}
            </PopoverPopup>
          </Popover>
        ) : null}
      </div>
    </div>
  );
});
