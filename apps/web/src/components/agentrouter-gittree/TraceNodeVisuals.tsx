import {
  AlertTriangleIcon,
  ArrowRightLeftIcon,
  BellIcon,
  BookmarkCheckIcon,
  BotIcon,
  BrainCircuitIcon,
  FileCode2Icon,
  FileSearchIcon,
  GlobeIcon,
  HelpCircleIcon,
  LayersIcon,
  ListChecksIcon,
  MessageSquareTextIcon,
  PlayIcon,
  ShieldCheckIcon,
  TerminalIcon,
  WrenchIcon,
} from "lucide-react";
import type { ProcessEvent } from "./process-types";

export interface TraceNodeStyle {
  readonly icon: typeof WrenchIcon;
  readonly badgeClass: string;
  readonly ringClass: string;
}

export function resolveTraceNodeStyle(event: ProcessEvent): TraceNodeStyle {
  if (event.fail || event.kind === "error") {
    return {
      icon: AlertTriangleIcon,
      badgeClass: "bg-error-surface text-error-foreground ring-1 ring-error/30",
      ringClass: "border-error/40",
    };
  }
  const itemType = event.detail?.itemType;
  switch (itemType) {
    case "user_message":
      return {
        icon: PlayIcon,
        badgeClass: "bg-primary/10 text-primary ring-1 ring-primary/20",
        ringClass: "border-primary/30",
      };
    case "assistant_message":
      return {
        icon: MessageSquareTextIcon,
        badgeClass: "bg-success/12 text-success-foreground ring-1 ring-success/25",
        ringClass: "border-success/35",
      };
    case "reasoning":
      return {
        icon: BrainCircuitIcon,
        badgeClass: "bg-update/12 text-update-foreground ring-1 ring-update/25",
        ringClass: "border-update/35",
      };
    case "subagent":
      return {
        icon: BotIcon,
        badgeClass: "bg-guest-surface text-guest-foreground ring-1 ring-guest/30",
        ringClass: "border-guest/40",
      };
    case "command_execution":
      return {
        icon: TerminalIcon,
        badgeClass: "bg-warning-surface text-warning-foreground ring-1 ring-warning/25",
        ringClass: "border-warning/35",
      };
    case "file_change":
      return {
        icon: FileCode2Icon,
        badgeClass:
          "bg-diff-addition/15 text-diff-addition-foreground ring-1 ring-diff-addition/30",
        ringClass: "border-diff-addition/40",
      };
    case "file_search":
      return {
        icon: FileSearchIcon,
        badgeClass: "bg-info/12 text-info-foreground ring-1 ring-info/25",
        ringClass: "border-info/35",
      };
    case "web_search":
      return {
        icon: GlobeIcon,
        badgeClass: "bg-info/12 text-info-foreground ring-1 ring-info/25",
        ringClass: "border-info/35",
      };
    case "approval_request":
      return {
        icon: ShieldCheckIcon,
        badgeClass: "bg-warning-surface text-warning-foreground ring-1 ring-warning/25",
        ringClass: "border-warning/35",
      };
    case "user_input_request":
      return {
        icon: HelpCircleIcon,
        badgeClass: "bg-warning-surface text-warning-foreground ring-1 ring-warning/25",
        ringClass: "border-warning/35",
      };
    case "checkpoint":
      return {
        icon: BookmarkCheckIcon,
        badgeClass: "bg-muted text-muted-foreground ring-1 ring-border/80",
        ringClass: "border-border",
      };
    case "notification":
      return {
        icon: BellIcon,
        badgeClass: "bg-muted text-muted-foreground ring-1 ring-border/80",
        ringClass: "border-border",
      };
    case "proposed_plan":
    case "todo_list":
      return {
        icon: ListChecksIcon,
        badgeClass: "bg-update/12 text-update-foreground ring-1 ring-update/25",
        ringClass: "border-update/35",
      };
    case "handoff":
      return {
        icon: ArrowRightLeftIcon,
        badgeClass: "bg-guest-surface text-guest-foreground ring-1 ring-guest/30",
        ringClass: "border-guest/40",
      };
    case "compaction":
      return {
        icon: LayersIcon,
        badgeClass: "bg-muted text-muted-foreground ring-1 ring-border/80",
        ringClass: "border-border",
      };
    default:
      return {
        icon: WrenchIcon,
        badgeClass: "bg-info/12 text-info-foreground ring-1 ring-info/25",
        ringClass: "border-info/35",
      };
  }
}

export function resolveStatusDotClass(statusCode: string | undefined): string {
  switch (statusCode) {
    case "completed":
      return "bg-success";
    case "running":
    case "starting":
    case "preparing":
    case "queued":
      return "bg-info";
    case "waiting":
    case "pending":
      return "bg-warning";
    case "failed":
      return "bg-error";
    case "cancelled":
    case "interrupted":
      return "bg-warning";
    default:
      return "bg-muted-foreground/50";
  }
}

export function resolveStatusPillClass(statusCode: string | undefined): string {
  switch (statusCode) {
    case "completed":
      return "bg-success/12 text-success-foreground ring-1 ring-success/25";
    case "running":
    case "starting":
    case "preparing":
      return "bg-info/12 text-info-foreground ring-1 ring-info/25";
    case "waiting":
    case "pending":
      return "bg-warning-surface text-warning-foreground ring-1 ring-warning/25";
    case "failed":
      return "bg-error-surface text-error-foreground ring-1 ring-error/30";
    case "cancelled":
    case "interrupted":
      return "bg-warning-surface text-warning-foreground ring-1 ring-warning/25";
    default:
      return "bg-muted text-muted-foreground ring-1 ring-border/70";
  }
}

export function formatClockRange(
  startedAtIso: string | null | undefined,
  completedAtIso: string | null | undefined,
): string | null {
  const formatOne = (iso: string | null | undefined): string | null => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    const s = String(date.getSeconds()).padStart(2, "0");
    const ms = String(date.getMilliseconds()).padStart(3, "0");
    return `${h}:${m}:${s}.${ms}`;
  };
  const start = formatOne(startedAtIso);
  const end = formatOne(completedAtIso);
  if (start && end && start !== end) return `${start} → ${end}`;
  return start ?? end;
}
