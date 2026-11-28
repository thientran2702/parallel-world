export const LOCALES = ["en", "vi", "zh", "ja", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const DEFAULT_UI_LOCALE: Locale = "vi";
export const isLocale = (x: unknown): x is Locale => typeof x === "string" && (LOCALES as readonly string[]).includes(x);

/** Native names, shown in the language selector. Never translated. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", vi: "Tiếng Việt", zh: "简体中文", ja: "日本語", ko: "한국어" };
/** English names, used in AI prompts. */
export const LOCALE_PROMPT_NAMES: Record<Locale, string> = { en: "English", vi: "Vietnamese (Tiếng Việt)", zh: "Simplified Chinese (简体中文)", ja: "Japanese (日本語)", ko: "Korean (한국어)" };
export const HTML_LANG: Record<Locale, string> = { en: "en", vi: "vi", zh: "zh-Hans", ja: "ja", ko: "ko" };
export const NUMBER_LOCALE: Record<Locale, string> = { en: "en-US", vi: "vi-VN", zh: "zh-CN", ja: "ja-JP", ko: "ko-KR" };
export const LANG_STORAGE_KEY = "pw-lang";
