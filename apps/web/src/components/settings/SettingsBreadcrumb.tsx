import { useDomainI18n } from "../../i18n";
import { settingsMessages } from "../../i18n/domains/settings";
import {
  WorkspaceBreadcrumb,
  WorkspaceBreadcrumbItem,
  WorkspaceBreadcrumbSeparator,
} from "../WorkspaceBreadcrumb";
import {
  getSettingsSectionLabel,
  SETTINGS_SECTION_LABELS,
  type SettingsPath,
} from "./settingsSearch";

export function SettingsBreadcrumb({ pathname }: { pathname: string }) {
  const { locale, t } = useDomainI18n(settingsMessages);
  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  const sectionLabel =
    normalizedPathname === "/settings/open-source-licenses"
      ? t("breadcrumb.openSourceLicenses")
      : normalizedPathname in SETTINGS_SECTION_LABELS
        ? getSettingsSectionLabel(normalizedPathname as SettingsPath, locale)
        : null;

  return (
    <WorkspaceBreadcrumb ariaLabel={t("breadcrumb.ariaLabel")}>
      {sectionLabel ? (
        <>
          <WorkspaceBreadcrumbItem>{t("breadcrumb.settings")}</WorkspaceBreadcrumbItem>
          <WorkspaceBreadcrumbSeparator />
        </>
      ) : null}
      <WorkspaceBreadcrumbItem current className="truncate">
        {sectionLabel ?? t("breadcrumb.settings")}
      </WorkspaceBreadcrumbItem>
    </WorkspaceBreadcrumb>
  );
}
