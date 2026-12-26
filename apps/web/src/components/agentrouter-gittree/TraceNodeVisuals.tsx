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
      badgeClass: "bg-error-surface text-error-foreground",
      ringClass: "border-transparent",
    };
  }
  const itemType = event.detail?.itemType;
  switch (itemType) {
    case "user_message":
      return {
        icon: PlayIcon,
        badgeClass: "bg-secondary text-foreground",
        ringClass: "border-transparent",
      };
    case "assistant_message":
      return {
        icon: MessageSquareTextIcon,
        badgeClass: "bg-success/12 text-success-foreground",
        ringClass: "border-transparent",
      };
    case "reasoning":
      return {
        icon: BrainCircuitIcon,
        badgeClass: "bg-info/12 text-info-foreground",
        ringClass: "border-transparent",
      };
    case "subagent":
      return {
        icon: BotIcon,
        badgeClass: "bg-guest-surface text-guest-foreground",
        ringClass: "border-transparent",
      };
    case "command_execution":
      return {
        icon: TerminalIcon,
        badgeClass: "bg-warning-surface text-warning-foreground",
        ringClass: "border-transparent",
      };
    case "file_change":
      return {
        icon: FileCode2Icon,
        badgeClass: "bg-success/12 text-success-foreground",
        ringClass: "border-transparent",
      };
    case "file_search":
      return {
        icon: FileSearchIcon,
        badgeClass: "bg-info/12 text-info-foreground",
        ringClass: "border-transparent",
      };
    case "web_search":
      return {
        icon: GlobeIcon,
        badgeClass: "bg-info/12 text-info-foreground",
        ringClass: "border-transparent",
      };
    case "approval_request":
      return {
        icon: ShieldCheckIcon,
        badgeClass: "bg-warning-surface text-warning-foreground",
        ringClass: "border-transparent",
      };
    case "user_input_request":
      return {
        icon: HelpCircleIcon,
        badgeClass: "bg-warning-surface text-warning-foreground",
        ringClass: "border-transparent",
      };
    case "checkpoint":
      return {
        icon: BookmarkCheckIcon,
        badgeClass: "bg-secondary text-muted-foreground",
        ringClass: "border-transparent",
      };
    case "notification":
      return {
        icon: BellIcon,
        badgeClass: "bg-secondary text-muted-foreground",
        ringClass: "border-transparent",
      };
    case "proposed_plan":
    case "todo_list":
      return {
        icon: ListChecksIcon,
        badgeClass: "bg-info/12 text-info-foreground",
        ringClass: "border-transparent",
      };
    case "handoff":
      return {
        icon: ArrowRightLeftIcon,
        badgeClass: "bg-guest-surface text-guest-foreground",
        ringClass: "border-transparent",
      };
    case "compaction":
      return {
        icon: LayersIcon,
        badgeClass: "bg-secondary text-muted-foreground",
        ringClass: "border-transparent",
      };
    default:
      return {
        icon: WrenchIcon,
        badgeClass: "bg-info/12 text-info-foreground",
        ringClass: "border-transparent",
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
      return "bg-success/12 text-success-foreground";
    case "running":
    case "starting":
    case "preparing":
      return "bg-info/12 text-info-foreground";
    case "waiting":
    case "pending":
      return "bg-warning-surface text-warning-foreground";
    case "failed":
      return "bg-error-surface text-error-foreground";
    case "cancelled":
    case "interrupted":
      return "bg-warning-surface text-warning-foreground";
    default:
      return "bg-secondary text-muted-foreground";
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
