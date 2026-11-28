import { isLocale, type Locale } from "./i18n/locales";

const TRANSLATION_TIMEOUT_MS = 8_000;
const MAX_BATCH_ITEMS = 8;
const MAX_BATCH_CHARACTERS = 6_000;
const ENGLISH_WORDS = new Set(["a", "an", "and", "are", "as", "at", "be", "but", "for", "from", "if", "in", "is", "it", "of", "on", "or", "that", "the", "this", "to", "was", "were", "what", "when", "where", "who", "with", "would"]);
const pendingTranslations = new Map<string, Promise<string>>();

interface TranslationCacheEntry {
  source: string;
  translated: string;
}

function contentText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(contentText).join(" ");
  if (value && typeof value === "object") return Object.values(value).map(contentText).join(" ");
  return "";
}

function hasVietnameseDiacritics(value: unknown): boolean {
  return /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(contentText(value));
}

function isLikelyEnglish(value: unknown): boolean {
  const words = contentText(value).toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length < 2) return false;
  const englishWords = words.filter((word) => ENGLISH_WORDS.has(word)).length;
  return englishWords >= Math.max(1, Math.ceil(words.length * 0.2));
}

export function getWorldContentLocale(rules: unknown): Locale | undefined {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) return undefined;
  const language = (rules as Record<string, unknown>).language;
  return isLocale(language) ? language : undefined;
}

export function shouldSkipTranslation(value: unknown, target: Locale, sourceLocale?: Locale): boolean {
  if (sourceLocale) return sourceLocale === target;
  if (target === "vi") return hasVietnameseDiacritics(value);
  if (target === "en") return isLikelyEnglish(value);
  return true;
}

function cacheKey(target: Locale, source: string): string {
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `pw-content-translation:${target}:${(hash >>> 0).toString(36)}`;
}

function readCache(key: string, source: string): string | null {
  if (typeof window === "undefined") return null;
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const raw = window[name].getItem(key);
      if (!raw) continue;
      const entry = JSON.parse(raw) as TranslationCacheEntry;
      if (entry?.source === source && typeof entry.translated === "string") return entry.translated;
    } catch {
      continue;
    }
  }
  return null;
}

function writeCache(key: string, source: string, translated: string): void {
  if (typeof window === "undefined") return;
  const value = JSON.stringify({ source, translated } satisfies TranslationCacheEntry);
  try {
    window.localStorage.setItem(key, value);
    return;
  } catch {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      return;
    }
  }
}

function isNonTextKey(key: string): boolean {
  return /^(id|language|category|tone|tones|mode|type|key|slug|risk|rarity|metric|boundary|value|collapse_reason|fork_count|fork_source)$/i.test(key) || /_id$/i.test(key);
}

function collectStrings(value: unknown, output: string[], skip = false): void {
  if (skip) return;
  if (typeof value === "string") {
    if (value.trim()) output.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectStrings(item, output));
    return;
  }
  if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, item]) => collectStrings(item, output, isNonTextKey(key)));
  }
}

function replaceStrings<T>(value: T, translations: Map<string, string>, skip = false): T {
  if (skip) return value;
  if (typeof value === "string") return (translations.get(value) ?? value) as T;
  if (Array.isArray(value)) return value.map((item) => replaceStrings(item, translations)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      key,
      replaceStrings(item, translations, isNonTextKey(key)),
    ])) as T;
  }
  return value;
}

function makeBatches(values: string[]): string[][] {
  const batches: string[][] = [];
  let batch: string[] = [];
  let characters = 0;
  for (const value of values) {
    if (batch.length && (batch.length >= MAX_BATCH_ITEMS || characters + value.length > MAX_BATCH_CHARACTERS)) {
      batches.push(batch);
      batch = [];
      characters = 0;
    }
    batch.push(value);
    characters += value.length;
  }
  if (batch.length) batches.push(batch);
  return batches;
}

async function translateBatch(
  target: Locale,
  values: string[],
  timeoutMs: number,
): Promise<{ values: string[]; success: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ target, content: values }),
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(payload?.translated) ||
        payload.translated.length !== values.length ||
        payload.translated.some((value: unknown) => typeof value !== "string")) {
      return { values, success: false };
    }
    return { values: payload.translated as string[], success: true };
  } catch {
    return { values, success: false };
  } finally {
    clearTimeout(timeout);
  }
}

export async function translateClient<T>(
  target: Locale,
  content: T,
  options: { sourceLocale?: Locale; timeoutMs?: number; skipSameLanguage?: boolean } = {},
): Promise<T> {
  if ((options.sourceLocale && options.sourceLocale === target) || (target !== "vi" && target !== "en")) return content;
  if (options.skipSameLanguage !== false && shouldSkipTranslation(content, target, options.sourceLocale)) return content;
  if (typeof content === "string" && shouldSkipTranslation(content, target, options.sourceLocale)) return content;

  const strings: string[] = [];
  collectStrings(content, strings);
  const translations = new Map<string, string>();
  const missing = new Set<string>();

  for (const value of new Set(strings)) {
    if (shouldSkipTranslation(value, target, options.sourceLocale)) {
      translations.set(value, value);
      continue;
    }
    const key = cacheKey(target, value);
    const cached = readCache(key, value);
    if (cached !== null) {
      translations.set(value, cached);
    } else {
      missing.add(value);
    }
  }

  for (const batch of makeBatches([...missing])) {
    const valuesToTranslate = batch.filter((value) => !pendingTranslations.has(cacheKey(target, value)));
    if (valuesToTranslate.length) {
      const request = translateBatch(target, valuesToTranslate, options.timeoutMs ?? TRANSLATION_TIMEOUT_MS);
      valuesToTranslate.forEach((value, index) => {
        const key = cacheKey(target, value);
        const pending = request.then((results) => {
          const translated = results.values[index] ?? value;
          if (results.success) writeCache(key, value, translated);
          return translated;
        });
        pendingTranslations.set(key, pending);
      });
    }
    for (const value of batch) {
      const key = cacheKey(target, value);
      const pending = pendingTranslations.get(key);
      if (pending) {
        translations.set(value, await pending);
        if (pendingTranslations.get(key) === pending) pendingTranslations.delete(key);
      } else {
        translations.set(value, readCache(key, value) ?? value);
      }
    }
  }

  return replaceStrings(content, translations);
}
