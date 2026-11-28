"use client";
import { useEffect, useState } from "react";
import { useI18n } from "./I18n";
import { hasConfirmedLanguage } from "@/lib/i18n/storage";

type ModalStatus = "closed" | "open" | "closing";

export function LanguageWelcomeModal() {
  const { setLocale } = useI18n();
  const [status, setStatus] = useState<ModalStatus>("closed");

  useEffect(() => {
    if (!hasConfirmedLanguage()) setStatus("open");
  }, []);

  useEffect(() => {
    if (status !== "closing") return;
    const timer = window.setTimeout(() => setStatus("closed"), 240);
    return () => window.clearTimeout(timer);
  }, [status]);

  if (status === "closed") return null;

  const chooseLanguage = (locale: "vi" | "en") => {
    setLocale(locale);
    setStatus("closing");
  };

  return (
    <div className={`language-welcome-backdrop${status === "closing" ? " closing" : ""}`}>
      <section
        className="language-welcome-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="language-welcome-title"
        aria-describedby="language-welcome-description"
      >
        <p className="language-welcome-eyebrow" id="language-welcome-description">PARALLEL WORLD</p>
        <h1 id="language-welcome-title">Chọn ngôn ngữ / Choose your language</h1>
        <div className="language-welcome-options">
          <button type="button" className="language-welcome-option" onClick={() => chooseLanguage("vi")}>
            <strong>Tiếng Việt</strong>
            <span>Khám phá đa vũ trụ và tạo thế giới bằng Tiếng Việt</span>
          </button>
          <button type="button" className="language-welcome-option" onClick={() => chooseLanguage("en")}>
            <strong>English</strong>
            <span>Explore the multiverse and create worlds in English</span>
          </button>
        </div>
      </section>
    </div>
  );
}
