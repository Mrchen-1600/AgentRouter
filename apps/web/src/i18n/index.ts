import { commonMessages } from "./domains/common";
import { getUiLocale, resetUiLocale, setUiLocale, useUiLocale } from "./store";
import { translateMessage, useDomainI18n } from "./translate";
import { translateServerText } from "./translateServerText";

export type { MessageCatalog, MessageEntry, MessageParams, UiLocale } from "./types";
export {
  commonMessages,
  getUiLocale,
  resetUiLocale,
  setUiLocale,
  translateMessage,
  translateServerText,
  useDomainI18n,
  useUiLocale,
};

export function useI18n() {
  return useDomainI18n(commonMessages);
}
