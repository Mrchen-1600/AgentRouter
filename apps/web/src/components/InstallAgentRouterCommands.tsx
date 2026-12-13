import { useDomainI18n } from "~/i18n";
import { p2FilesDiffsMiscMessages } from "~/i18n/domains/p2_files_diffs_misc";
import { cn } from "~/lib/utils";
import { CommandBlock } from "./CommandBlock";

export function InstallAgentRouterCommands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  const { t } = useDomainI18n(p2FilesDiffsMiscMessages);
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">{t("installAgentRouter.enableCliHint")}</p>
      <CommandBlock command={command} />
      <p className="text-xs text-muted-foreground">{t("installAgentRouter.fromSourceHint")}</p>
      <CommandBlock command={command.replace(/^agentrouter\b/, "node apps/server/dist/bin.mjs")} />
    </div>
  );
}
