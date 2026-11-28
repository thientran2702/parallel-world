"use client";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18n";

type ModalStatus = "closed" | "open" | "closing";

export function LanguageWelcomeModal() {
  const { setLocale } = useI18n();
  const [status, setStatus] = useState<ModalStatus>("closed");
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("pw_language_confirmed") !== "true") setStatus("open");
    } catch {
      setStatus("open");
    }
  }, []);

  useEffect(() => {
    if (status === "closed") return;

    const background = Array.from(document.querySelectorAll<HTMLElement>("#nav, #app, footer"));
    const previousInert = background.map((element) => element.inert);
    const previousOverflow = document.body.style.overflow;
    background.forEach((element) => { element.inert = true; });
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus();

    return () => {
      background.forEach((element, index) => { element.inert = previousInert[index]; });
      document.body.style.overflow = previousOverflow;
    };
  }, [status]);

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
        ref={dialogRef}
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
            <span>Khám phá đa vũ trụ và kiến tạo thế giới bằng tiếng Việt</span>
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
