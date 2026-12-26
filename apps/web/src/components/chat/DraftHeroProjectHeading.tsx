import { FolderIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useDomainI18n } from "~/i18n";
import { chatMessages } from "~/i18n/domains/chat";

export function DraftHeroProjectHeading({ children }: { children: ReactNode }) {
  const { t } = useDomainI18n(chatMessages);

  return (
    <div className="flex w-full flex-col items-center gap-3 text-center">
      <div className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
        <FolderIcon className="size-3.5 shrink-0" aria-hidden="true" />
        <span className="min-w-0 truncate">{children}</span>
      </div>
      <h1 className="w-full text-center font-semibold text-2xl tracking-tight text-foreground sm:text-3xl [@media(max-height:28rem)]:sr-only">
        {t("draftHero.whatShouldWeBuild")}
        {t("draftHero.questionMark")}
      </h1>
      <p className="max-w-lg text-sm text-muted-foreground [@media(max-height:30rem)]:hidden">
        {t("draftHero.subtitle")}
      </p>
    </div>
  );
}
