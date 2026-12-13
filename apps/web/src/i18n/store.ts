import { useSyncExternalStore } from "react";

import type { UiLocale } from "./types";

const UI_LOCALE_STORAGE_KEY = "agentrouter:ui-locale:v1";
const CHINESE_LOCALE_PATTERN = /^zh(?:$|[-_])/i;
const listeners = new Set<() => void>();

function isUiLocale(value: unknown): value is UiLocale {
  return value === "zh-CN" || value === "en";
}

function readStoredLocale(): UiLocale | null {
  try {
    if (typeof window === "undefined") return null;
    const stored = window.localStorage.getItem(UI_LOCALE_STORAGE_KEY);
    return isUiLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function resolveSystemUiLocale(
  candidates: ReadonlyArray<string | null | undefined>,
): UiLocale {
  const primary = candidates.find(
    (value): value is string => typeof value === "string" && value.trim().length > 0,
  );
  return primary && CHINESE_LOCALE_PATTERN.test(primary.trim()) ? "zh-CN" : "en";
}

function detectSystemLocales(): ReadonlyArray<string | null | undefined> {
  const systemLocale =
    typeof window !== "undefined" ? window.desktopBridge?.getSystemLocale?.() : undefined;
  const browserLanguages =
    typeof navigator !== "undefined" ? [...(navigator.languages ?? []), navigator.language] : [];
  return [systemLocale, ...browserLanguages];
}

function defaultUiLocale(): UiLocale {
  // Keep Vitest deterministic on English regardless of host OS locale.
  if (import.meta.env.MODE === "test") return "en";
  return resolveSystemUiLocale(detectSystemLocales());
}

function syncDocumentLang(locale: UiLocale): void {
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = locale;
  }
}

let currentLocale: UiLocale = readStoredLocale() ?? defaultUiLocale();
syncDocumentLang(currentLocale);

export function getUiLocale(): UiLocale {
  return currentLocale;
}

export function setUiLocale(locale: UiLocale): void {
  if (currentLocale === locale) {
    syncDocumentLang(locale);
    return;
  }
  currentLocale = locale;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(UI_LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
  syncDocumentLang(locale);
  for (const listener of listeners) {
    listener();
  }
}

export function resetUiLocale(): void {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(UI_LOCALE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access failures.
  }
  const next = defaultUiLocale();
  currentLocale = next;
  syncDocumentLang(next);
  for (const listener of listeners) {
    listener();
  }
}

function subscribeUiLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUiLocale(): UiLocale {
  return useSyncExternalStore(subscribeUiLocale, getUiLocale, getUiLocale);
}
