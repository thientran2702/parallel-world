import { DEFAULT_LOCALE, type Locale } from "./locales";
import { en } from "./messages/en";
import { ja } from "./messages/ja";
import { ko } from "./messages/ko";
import { vi } from "./messages/vi";
import { zh } from "./messages/zh";

export type Messages = Record<keyof typeof en, string>;
export type MessageKey = keyof typeof en;
export const MESSAGES: Record<Locale, Messages> = { en, vi, zh, ja, ko };
export type Params = Record<string, string | number>;

/** Pure translation: falls back to English, then to the key itself. Contains no application logic. */
export function translate(locale: Locale, key: string, params?: Params): string {
  const raw = (MESSAGES[locale] as Record<string, string>)[key] ?? (MESSAGES[DEFAULT_LOCALE] as Record<string, string>)[key] ?? key;
  return params ? raw.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : raw;
}

export const hasKey = (key: string): key is MessageKey => key in en;
