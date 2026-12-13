import { HistoryIcon } from "lucide-react";

import { useDomainI18n } from "~/i18n";
import { p2FilesDiffsMiscMessages } from "~/i18n/domains/p2_files_diffs_misc";
import { MiddleTruncate } from "./ui/middle-truncate";

export function PreviousWorktreeItemContent({ branch }: { branch: string | null }) {
  const { t } = useDomainI18n(p2FilesDiffsMiscMessages);
  return (
    <span className="flex min-w-0 items-start gap-1.5">
      <HistoryIcon className="mt-1 size-3" />
      <span className="flex min-w-0 flex-col">
        <span>{t("previousWorktree.label")}</span>
        {branch ? (
          <span className="min-w-0 text-xs text-muted-foreground">
            <MiddleTruncate value={branch} />
          </span>
        ) : null}
      </span>
    </span>
  );
}
