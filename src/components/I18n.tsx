"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, DEFAULT_UI_LOCALE, HTML_LANG, NUMBER_LOCALE, type Locale } from "@/lib/i18n/locales";
import { confirmLanguage, loadLocale, saveLocale } from "@/lib/i18n/storage";
import { dispatch, getState } from "@/lib/client/store";
import { localizeVeritasState } from "@/lib/domain/state";
import { hasKey, translate, type Params } from "@/lib/i18n/translate";

interface I18n { locale: Locale; setLocale: (l: Locale) => void; t: (key: string, params?: Params) => string; has: (key: string) => boolean; num: (n: number) => string }
const Ctx = createContext<I18n>({ locale: DEFAULT_UI_LOCALE, setLocale: () => {}, t: (k, p) => translate(DEFAULT_UI_LOCALE, k, p), has: hasKey, num: (n) => n.toLocaleString(NUMBER_LOCALE[DEFAULT_UI_LOCALE]) });
export const useI18n = () => useContext(Ctx);

/** UI language only. Stored under its own key (pw-lang); never touches world data. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, set] = useState<Locale>(DEFAULT_UI_LOCALE);
  useEffect(() => { set(loadLocale()); }, []);
  useEffect(() => { document.documentElement.lang = HTML_LANG[locale]; if (getState()) dispatch((st) => localizeVeritasState(st, locale)); }, [locale]);
  const setLocale = useCallback((l: Locale) => { set(l); saveLocale(l); confirmLanguage(); if (getState()) dispatch((st) => localizeVeritasState(st, l)); }, []);
  const value = useMemo<I18n>(() => ({ locale, setLocale, t: (k, p) => translate(locale, k, p), has: hasKey, num: (n) => n.toLocaleString(NUMBER_LOCALE[locale]) }), [locale, setLocale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
