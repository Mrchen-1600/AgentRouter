import { getUiLocale, setUiLocale, useUiLocale } from "./store";
import type { MessageCatalog, MessageParams, UiLocale } from "./types";

function formatMessage(template: string, params?: MessageParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

export function translateMessage<const T extends MessageCatalog, K extends keyof T & string>(
  catalog: T,
  key: K,
  params?: MessageParams,
  locale: UiLocale = getUiLocale(),
): string {
  const entry = catalog[key];
  if (!entry) return key;
  return formatMessage(entry[locale], params);
}

export function useDomainI18n<const T extends MessageCatalog>(catalog: T) {
  const locale = useUiLocale();
  return {
    locale,
    setLocale: setUiLocale,
    t: <K extends keyof T & string>(key: K, params?: MessageParams): string =>
      translateMessage(catalog, key, params, locale),
  };
}
