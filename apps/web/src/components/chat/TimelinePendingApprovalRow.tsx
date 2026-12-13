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
import { WorkLogRow } from "./WorkLog";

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
    <WorkLogRow
      role="group"
      aria-label={presentationLabel}
      data-v2-item-type="approval_request"
      wrapLabel
      icon={
        <ToolActivityIconView
          icon={undefined}
          fallbackName={presentation.icon}
          className="block size-4 shrink-0 stroke-2 text-icon-muted"
          muted
        />
      }
      label={
        <code
          aria-label={presentationDetailLabel}
          className="block max-h-40 min-w-0 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-foreground select-text! wrap-anywhere [scrollbar-width:thin] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70"
          data-approval-detail="complete"
          tabIndex={0}
        >
          {approval.detail || presentationLabel}
        </code>
      }
    >
      <div className="ms-7.5 flex min-w-0 flex-col gap-1 pb-1 text-xs">
        {approval.appName ? (
          <span className="text-muted-foreground wrap-anywhere">{approval.appName}</span>
        ) : null}
        {approval.reason ? (
          <span className="text-muted-foreground select-text wrap-anywhere">{approval.reason}</span>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {canRespond ? (
            <>
              <span className="inline-flex items-center gap-1 text-warning">
                <ShieldIcon aria-hidden className="size-3 shrink-0" />
                {t("approval.waiting")}
              </span>
              {onRespondToApproval ? (
                <>
                  <span aria-hidden className="text-muted-foreground">
                    ·
                  </span>
                  <ComposerPendingApprovalActions
                    presentation="inline"
                    requestId={approval.requestId}
                    disabled={!canOperateThread}
                    isResponding={respondingRequestIds.includes(approval.requestId)}
                    canRespond={canRespond}
                    options={approval.options}
                    onRespondToApproval={onRespondToApproval}
                  />
                </>
              ) : null}
            </>
          ) : (
            <span className="text-warning">{t("approval.runProcessGone")}</span>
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
    </WorkLogRow>
  );
});
