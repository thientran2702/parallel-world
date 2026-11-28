"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LOCALES, LOCALE_NAMES, isLocale } from "@/lib/i18n/locales";
import { I18nProvider, useI18n } from "./I18n";
import { LanguageWelcomeModal } from "./LanguageWelcomeModal";
import { ToastProvider } from "./Toast";

const NAV = [["/explore", "nav.explore"], ["/create", "nav.create"], ["/mine", "nav.mine"], ["/events", "nav.events"], ["/community", "nav.community"], ["/profile", "nav.profile"]] as const;

function Frame({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter(), { t, locale, setLocale } = useI18n();
  // Phase 1.x share links looked like /#w-veritas. Keep them working.
  useEffect(() => {
    const go = () => { const m = /^#(w-[\w-]+)$/.exec(location.hash); if (m) router.replace(`/w/${m[1]}`); };
    go(); addEventListener("hashchange", go); return () => removeEventListener("hashchange", go);
  }, [router]);
  return (
    <ToastProvider>
      <nav id="nav" aria-label={t("nav.main")}>
        <span className="logo">PARALLEL WORLD</span>
        {NAV.map(([href, key]) => <Link key={href} href={href} className={path.startsWith(href) ? "on" : ""}>{t(key)}</Link>)}
        <select className="lang" data-testid="lang-select" aria-label={t("nav.language")} value={locale} onChange={(e) => { if (isLocale(e.target.value)) setLocale(e.target.value); }}>
          {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_NAMES[l]}</option>)}
        </select>
      </nav>
      <main id="app">{children}</main>
      <footer>PARALLEL WORLD {t("footer", { v: "2.1.0" })}</footer>
    </ToastProvider>
  );
}
export const Shell = ({ children }: { children: ReactNode }) => <I18nProvider><Frame>{children}</Frame><LanguageWelcomeModal /></I18nProvider>;
