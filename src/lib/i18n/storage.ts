import { DEFAULT_UI_LOCALE, LANG_STORAGE_KEY, isLocale, type Locale } from "./locales";

export const LANGUAGE_CONFIRMED_KEY = "pw_language_confirmed";
type Store = Pick<Storage, "getItem" | "setItem">;
/** The UI language lives under its own key so it can never touch world data (pw-v2). */
export function loadLocale(s: Store | undefined = typeof localStorage === "undefined" ? undefined : localStorage): Locale {
  try { const v = s?.getItem(LANG_STORAGE_KEY); return isLocale(v) ? v : DEFAULT_UI_LOCALE; } catch { return DEFAULT_UI_LOCALE; }
}
export function saveLocale(l: Locale, s: Store | undefined = typeof localStorage === "undefined" ? undefined : localStorage): void {
  try { s?.setItem(LANG_STORAGE_KEY, l); } catch { /* private mode: language still applies for this session */ }
}
export function hasConfirmedLanguage(s: Store | undefined = typeof localStorage === "undefined" ? undefined : localStorage): boolean {
  try { return s?.getItem(LANGUAGE_CONFIRMED_KEY) === "true"; } catch { return false; }
}
export function confirmLanguage(s: Store | undefined = typeof localStorage === "undefined" ? undefined : localStorage): void {
  try { s?.setItem(LANGUAGE_CONFIRMED_KEY, "true"); } catch { /* private mode: confirmation lasts for this session */ }
}
