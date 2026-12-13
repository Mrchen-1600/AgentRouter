import type { ReactNode } from "react";
import type { DeviceToolVersions as ToolVersions } from "@agentrouter/contracts";
import { InlineButton } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "~/components/ui/popover";
import { useDomainI18n } from "~/i18n";
import { p2DevicePreviewMessages } from "~/i18n/domains/p2_device_preview";

export function DeviceToolVersions({
  tools,
  action,
  kind,
  owner,
  error,
}: {
  tools: ToolVersions | undefined;
  action?: ReactNode;
  kind?: keyof ToolVersions;
  owner?: string | undefined;
  error?: string | undefined;
}) {
  const { t } = useDomainI18n(p2DevicePreviewMessages);
  const selected = kind ? tools?.[kind] : undefined;
  const version =
    selected?.runningVersion ??
    (selected?.installedVersions.includes(selected.requiredVersion)
      ? selected.requiredVersion
      : selected?.installedVersions
          .toSorted((a, b) => a.localeCompare(b, undefined, { numeric: true }))
          .at(-1));
  const label = t(
    kind === "hub" ? "deviceToolVersions.deviceHub" : "deviceToolVersions.agentDevice",
  );
  return (
    <Popover>
      <PopoverTrigger
        aria-label={
          kind
            ? version
              ? t("deviceToolVersions.ariaVersion", { label, version })
              : selected
                ? t("deviceToolVersions.ariaNotInstalled", { label })
                : t("deviceToolVersions.ariaVersionUnknown", { label })
            : undefined
        }
        render={<InlineButton tone="muted" />}
      >
        {kind
          ? version
            ? `v${version}`
            : selected
              ? t("deviceToolVersions.notInstalled")
              : t("deviceToolVersions.versionUnknown")
          : error
            ? t("deviceToolVersions.versionsUnavailable")
            : t("deviceToolVersions.versions")}
      </PopoverTrigger>
      <PopoverPopup align="end" width="md">
        <PopoverTitle>{kind ? label : t("deviceToolVersions.deviceTools")}</PopoverTitle>
        {tools ? (
          <div className="mt-4 divide-y divide-border/50">
            {(
              [
                ["hub", t("deviceToolVersions.deviceHub"), tools.hub],
                ["agent", t("deviceToolVersions.agentDevice"), tools.agent],
              ] as const
            )
              .filter(([entryKind]) => !kind || entryKind === kind)
              .map(([entryKind, name, tool]) => (
                <div key={entryKind} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  {!kind ? <p className="text-xs font-medium">{name}</p> : null}
                  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-xs">
                    <dt className="text-muted-foreground">{t("deviceToolVersions.running")}</dt>
                    <dd className="text-right font-mono">
                      {tool.runningVersion ?? t("deviceToolVersions.notRunning")}
                    </dd>
                    <dt className="text-muted-foreground">{t("deviceToolVersions.required")}</dt>
                    <dd className="text-right font-mono">{tool.requiredVersion}</dd>
                    <dt className="text-muted-foreground">{t("deviceToolVersions.installed")}</dt>
                    <dd className="text-right font-mono break-words">
                      {tool.installedVersions.join(", ") || t("deviceToolVersions.none")}
                    </dd>
                  </dl>
                </div>
              ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-muted-foreground">{t("deviceToolVersions.notChecked")}</p>
        )}
        <p className="mt-4 border-t border-border/50 pt-3 text-xs text-muted-foreground">
          {owner
            ? t("deviceToolVersions.autoUpdateManagedBy", { owner })
            : t("deviceToolVersions.autoUpdate")}
        </p>
        {error ? (
          <p role="status" className="mt-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </PopoverPopup>
    </Popover>
  );
}
