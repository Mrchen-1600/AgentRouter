export type UiLocale = "zh-CN" | "en";

export interface MessageEntry {
  readonly en: string;
  readonly "zh-CN": string;
}

export type MessageCatalog = Readonly<Record<string, MessageEntry>>;

export type MessageParams = Readonly<Record<string, string | number>>;
