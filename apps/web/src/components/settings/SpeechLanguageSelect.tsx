import type { EnvironmentSpeechStatus } from "@agentrouter/contracts";
import { effectiveSpeechLanguage } from "@agentrouter/shared/speech";
import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import { getUiLocale, useDomainI18n, type UiLocale } from "../../i18n";
import { p2Settings4Messages } from "../../i18n/domains/p2_settings_4";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";

const languageNamesByLocale: Record<UiLocale, Intl.DisplayNames> = {
  en: new Intl.DisplayNames(["en"], { type: "language" }),
  "zh-CN": new Intl.DisplayNames(["zh-CN"], { type: "language" }),
};
export const languageLabel = (code: string, locale: UiLocale = getUiLocale()) =>
  languageNamesByLocale[locale].of(code) ?? code;

type ModelLanguages = Pick<
  Extract<EnvironmentSpeechStatus, { supported: true }>,
  "languages" | "supportsLanguageDetection"
>;

export function SpeechLanguageSelect({ model }: { readonly model: ModelLanguages | null }) {
  const { t, locale } = useDomainI18n(p2Settings4Messages);
  const preference = useClientSettings((settings) => settings.speechLanguage);
  const languages = model?.languages ?? [];
  const resolved = model
    ? effectiveSpeechLanguage(
        { languages, supportsLanguageDetection: model.supportsLanguageDetection ?? false },
        preference,
      )
    : preference;
  const effectiveLabel =
    resolved === "auto" ? t("speechLang.autoDetect") : languageLabel(resolved, locale);
  const unavailable =
    preference !== "auto" && preference !== resolved
      ? t("speechLang.unavailable", { language: languageLabel(preference, locale) })
      : null;
  const label = unavailable
    ? t("speechLang.effectiveWithUnavailable", { effective: effectiveLabel, unavailable })
    : preference === "auto" && resolved !== "auto"
      ? t("speechLang.autoWithEffective", { effective: effectiveLabel })
      : effectiveLabel;
  return (
    <Select
      value={preference}
      disabled={!model}
      onValueChange={(value) => {
        if (value) void updateClientSettings({ speechLanguage: value });
      }}
    >
      <SelectTrigger size="sm" aria-label={t("speechLang.ariaLabel")} className="max-w-64">
        <SelectValue>{label}</SelectValue>
      </SelectTrigger>
      <SelectPopup align="end" alignItemWithTrigger={false}>
        <SelectItem value="auto">{t("speechLang.auto")}</SelectItem>
        {unavailable ? (
          <SelectItem value={preference} disabled>
            {unavailable}
          </SelectItem>
        ) : null}
        {languages
          .toSorted((left, right) =>
            languageLabel(left, locale).localeCompare(languageLabel(right, locale)),
          )
          .map((code) => (
            <SelectItem key={code} value={code}>
              {languageLabel(code, locale)}
            </SelectItem>
          ))}
      </SelectPopup>
    </Select>
  );
}
