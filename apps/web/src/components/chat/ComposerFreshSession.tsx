import { EraserIcon } from "lucide-react";

import { translateMessage, type UiLocale } from "../../i18n";
import { chatMessages } from "../../i18n/domains/chat";
import type { ComposerBannerStackItem } from "./ComposerBannerStack";

/** Shown while `/clear` is armed; dismissing it keeps the current conversation. */
export function freshSessionBannerItem(
  onUndo: () => void,
  locale?: UiLocale,
): ComposerBannerStackItem {
  return {
    id: "fresh-session",
    variant: "info",
    icon: <EraserIcon />,
    title: translateMessage(chatMessages, "freshSession.title", undefined, locale),
    description: translateMessage(chatMessages, "freshSession.description", undefined, locale),
    dismissLabel: translateMessage(chatMessages, "freshSession.dismissLabel", undefined, locale),
    onDismiss: onUndo,
  };
}
