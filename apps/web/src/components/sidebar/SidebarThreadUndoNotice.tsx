import { useAtomValue } from "@effect/atom-react";
import { Undo2Icon } from "lucide-react";
import { useState } from "react";

import { undoLatestThreadAction, useThreadUndoNotice } from "../../hooks/showThreadUndoNotice";
import { useDomainI18n } from "../../i18n";
import { sidebarMessages } from "../../i18n/domains/sidebar";
import { shortcutLabelForCommand } from "../../keybindings";
import { cn } from "../../lib/utils";
import { primaryServerKeybindingsAtom } from "../../state/server";
import { InlineButton } from "../ui/button";
import { SidebarMenuItem } from "../ui/sidebar";

const UNDO_ACTION_MESSAGE_KEY = {
  Settled: "undo.action.Settled",
  Snoozed: "undo.action.Snoozed",
  Unpinned: "undo.action.Unpinned",
  Archived: "undo.action.Archived",
  Discarded: "undo.action.Discarded",
} as const;

/** Fills the free space in the sidebar footer's utility row, so it never moves or covers the list. */
export function SidebarThreadUndoNotice() {
  const { t } = useDomainI18n(sidebarMessages);
  const notice = useThreadUndoNotice((state) => state.notice);
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  // Short enough to fit beside the utility icons; screen readers hear the full summary.
  const summary = notice
    ? notice.count === 1
      ? t(UNDO_ACTION_MESSAGE_KEY[notice.action])
      : t("undo.summaryWithCount", {
          action: t(UNDO_ACTION_MESSAGE_KEY[notice.action]),
          count: notice.count,
        })
    : null;
  const undoShortcut = shortcutLabelForCommand(keybindings, "thread.undo");
  const undoLabel = undoShortcut
    ? t("undo.shortcutLabel", { shortcut: undoShortcut })
    : t("undo.label");

  // Keeps the last text on screen while it fades out, then unmounts on transitionend.
  const [shownSummary, setShownSummary] = useState(summary);
  if (summary && summary !== shownSummary) setShownSummary(summary);
  const text = summary ?? shownSummary;
  if (!text) return null;

  return (
    <SidebarMenuItem
      className="@container flex min-w-0 flex-1"
      aria-hidden={!summary}
      inert={!summary}
    >
      <div
        onTransitionEnd={(event) => {
          if (!summary && event.target === event.currentTarget) setShownSummary(null);
        }}
        // Reversed wrap: a summary that does not fit beside the undo button drops to a
        // second line that overflow hides, instead of truncating mid-word. Browse mode
        // reads the button first; the live announcement carries the full sentence.
        className={cn(
          "flex h-6 min-w-0 flex-1 flex-row-reverse flex-wrap gap-x-1 overflow-hidden text-2xs leading-6 whitespace-nowrap text-sidebar-muted-foreground transition-opacity duration-200 ease-out starting:opacity-0",
          !summary && "opacity-0",
        )}
      >
        <InlineButton className="min-w-0 shrink" onClick={undoLatestThreadAction}>
          {/* The icon's negative margin cancels its width, so beside the label it sits in
              clipped space; once the label is too wide it wraps away and the icon shows. */}
          <span className="flex h-6 min-w-0 flex-wrap justify-end overflow-hidden">
            <Undo2Icon className="-ml-4 h-6 w-4 @max-[1rem]:invisible" />
            <span>{undoLabel}</span>
          </span>
        </InlineButton>
        <span>{t("undo.summaryTrailing", { text })}</span>
      </div>
    </SidebarMenuItem>
  );
}
