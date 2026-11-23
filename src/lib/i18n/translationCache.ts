import type { Locale } from "./locales";

export function translationCacheKey(worldId: string, nodeId: string | null, locale: Locale): string {
  return `pw-translation:${worldId}:${nodeId ?? "world"}:${locale}`;
}

export function contentTranslationCacheKey(worldId: string, nodeId: string | null, locale: Locale, content: unknown): string {
  const json = JSON.stringify(content) ?? "";
  let hash = 2166136261;
  for (let i = 0; i < json.length; i++) {
    hash ^= json.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${translationCacheKey(worldId, nodeId, locale)}:${(hash >>> 0).toString(36)}`;
}

export function readTranslationCache<T>(worldId: string, nodeId: string | null, locale: Locale): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(translationCacheKey(worldId, nodeId, locale));
    return raw ? JSON.parse(raw) as T : null;
  } catch {
    return null;
  }
}

export function writeTranslationCache(worldId: string, nodeId: string | null, locale: Locale, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(translationCacheKey(worldId, nodeId, locale), JSON.stringify(value));
  } catch {
    // Translation remains usable for this session even if storage is unavailable.
  }
}

export async function translateCachedObject<T extends Record<string, unknown>>(
  worldId: string,
  nodeId: string | null,
  locale: Locale,
  content: T,
): Promise<T> {
  const key = contentTranslationCacheKey(worldId, nodeId, locale, content);
  const cached = (() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) as T : null;
    } catch {
      return null;
    }
  })();
  if (cached) return cached;
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ target: locale, content }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message ?? "Không thể dịch nội dung.");
  const translated = payload?.translated as T;
  if (typeof window !== "undefined") {
    try { localStorage.setItem(key, JSON.stringify(translated)); } catch {}
  }
  return translated;
}
