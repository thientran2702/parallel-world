"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ApiError } from "@/lib/client/api";
import { rememberCreatedWorldId } from "@/lib/client/createdWorlds";
import { CATEGORIES, TONES, type Category } from "@/lib/domain/schema";
import { getContextualCoverImage } from "@/lib/coverImages";
import { useI18n } from "./I18n";
import ContextualCover from "./ContextualCover";
import { Spinner } from "./States";
import { useToast } from "./Toast";

const ERROR_CODES = ["NETWORK", "TOO_MANY_REQUESTS", "AUTH", "RATE_LIMITED", "UPSTREAM", "TIMEOUT", "INVALID_OUTPUT", "BAD_REQUEST", "NOT_CONFIGURED", "INTERNAL", "BAD_RESPONSE", "UNKNOWN", "DATABASE_ERROR", "AI_REQUEST_FAILED", "AI_INVALID_RESPONSE"];
const PROMPT_COUNT = 10;

export function CreateForm() {
  const router = useRouter(), toast = useToast(), params = useSearchParams(), { t, locale } = useI18n();
  const promptParam = params.get("prompt") ?? params.get("q") ?? "";
  const [q, setQ] = useState(promptParam);
  const [genre, setGenre] = useState<Category>("Fantasy");
  const [tones, setTones] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"rules" | "world">("rules");
  const [err, setErr] = useState(false);
  const [fatal, setFatal] = useState<ApiError | null>(null);
  const [unsavedWorldId, setUnsavedWorldId] = useState("");
  const abort = useRef<AbortController | null>(null);
  const phaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (promptParam) {
      setQ(promptParam);
      setErr(false);
    }
  }, [promptParam]);

  const previewTitle = q.trim() || t("create.blueprintDefaultTitle");
  const previewImage = useMemo(() => getContextualCoverImage({
    title: q.trim() || t("create.blueprintDefaultTitle"),
    description: q.trim(),
    premise: q.trim(),
    genre,
    tone: tones.join(", "),
  }), [q, genre, tones, t]);

  const errorText = (e: ApiError) => (ERROR_CODES.includes(e.code) ? t(`error.${e.code}`) : t("error.HTTP"));

  async function submit() {
    if (busy) return;
    if (q.trim().length < 8) { setErr(true); return; }
    setErr(false);
    setFatal(null);
    setUnsavedWorldId("");
    setBusy(true);
    setPhase("rules");
    abort.current = new AbortController();
    phaseTimer.current = setTimeout(() => setPhase("world"), 1200);
    try {
      const response = await fetch("/api/worlds/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q.trim(), genre, tones, language: locale, visibility }),
        signal: abort.current.signal,
      });
      const payload = await response.json();
      if (!response.ok) {
        const code = payload?.error?.code ?? "INTERNAL";
        throw new ApiError(code, payload?.error?.message ?? "Something went wrong.", response.status === 429 || response.status >= 500);
      }
      const worldId = payload?.world?.id;
      if (typeof worldId !== "string" || !worldId) throw new ApiError("BAD_RESPONSE", "The server returned a world in an unexpected shape.", false);
      try {
        rememberCreatedWorldId(worldId);
      } catch (cause) {
        console.error("[world-create] Could not save the created world to this browser:", cause);
        setUnsavedWorldId(worldId);
        setBusy(false);
        return;
      }
      toast(t("create.done"));
      router.push(`/play/${worldId}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ABORTED") return;
      setFatal(e instanceof ApiError ? e : new ApiError("UNKNOWN", "Something went wrong.", true));
      setBusy(false);
    } finally {
      if (phaseTimer.current) clearTimeout(phaseTimer.current);
    }
  }

  const suggestions = [0, 1, 2].map((index) => t(`surprise.${index}`));

  return (
    <div className="create-page mx-auto max-w-6xl">
      <header className="create-heading">
        <span className="home-section-kicker">{t("create.kicker")}</span>
        <h1>{t("create.title")}</h1>
        <p>{t("create.sub")}</p>
      </header>

      <div className="create-layout">
        <section className="create-form-panel" aria-label={t("create.title")}>
          <label htmlFor="q" className="create-field-label">{t("create.question")}</label>
          <textarea
            id="q"
            rows={3}
            maxLength={200}
            placeholder={t("create.placeholder")}
            value={q}
            disabled={busy}
            aria-describedby="create-count create-error"
            onChange={(e) => { setQ(e.target.value); setErr(false); }}
          />
          <div className="create-input-meta">
            <span id="create-count" aria-live="polite">{t("create.charCount", { n: q.length, max: 200 })}</span>
            <button className="btn create-surprise" type="button" data-act="surprise" disabled={busy}
              onClick={() => setQ(t(`surprise.${Math.floor(Math.random() * PROMPT_COUNT)}`))}>
              {t("create.surprise")}
            </button>
          </div>

          <div className="create-suggestions" role="group" aria-label={t("create.suggestions")}>
            <span className="create-field-label">{t("create.suggestions")}</span>
            <div className="create-suggestion-list">
              {suggestions.map((suggestion) => (
                <button className="create-suggestion" type="button" key={suggestion} disabled={busy} onClick={() => { setQ(suggestion); setErr(false); }}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="create-options">
            <fieldset>
              <legend className="create-field-label">{t("create.genre")}</legend>
              <div className="row">
                {CATEGORIES.map((category) => (
                  <button key={category} type="button" className={`btn create-option${category === genre ? " on" : ""}`}
                    data-act="genre" data-v={category} aria-pressed={category === genre} disabled={busy}
                    onClick={() => setGenre(category)}>{t(`category.${category}`)}</button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="create-field-label">{t("create.tone")}</legend>
              <div className="row">
                {TONES.map((tone) => {
                  const selected = tones.includes(tone);
                  return <button key={tone} type="button" className={`btn create-option${selected ? " on" : ""}`}
                    data-act="tone" data-v={tone} aria-pressed={selected} disabled={busy}
                    onClick={() => setTones(selected ? tones.filter((item) => item !== tone) : [...tones, tone])}>
                    {t(`tone.${tone}`)}
                  </button>;
                })}
              </div>
            </fieldset>
          </div>

          <div className="create-visibility">
            <span className="create-field-label">{t("create.visibility")}</span>
            <button type="button" className={`create-visibility-switch${visibility === "public" ? " is-public" : ""}`}
              role="switch" aria-checked={visibility === "public"} disabled={busy}
              onClick={() => setVisibility((value) => value === "public" ? "private" : "public")}>
              <span>{visibility === "public" ? t("create.visibilityPublic") : t("create.visibilityPrivate")}</span>
              <i aria-hidden="true" />
            </button>
            {visibility === "private" && <p className="create-private-note">{t("create.privateNotice")}</p>}
          </div>

          <div className="err" id="create-error" role="alert">{err ? t("create.tooShort") : ""}</div>
          {fatal && (
            <div className="create-api-error" role="alert">
              <strong>{fatal.code}</strong>
              <span>{fatal.message || errorText(fatal)}</span>
              {fatal.retryable && <button className="btn" type="button" onClick={() => void submit()}>{t("common.retry")}</button>}
            </div>
          )}
          {unsavedWorldId && (
            <div className="create-api-error" role="alert">
              <span>{t("create.localSaveError")}</span>
              <Link className="btn" href={`/play/${unsavedWorldId}`}>{t("create.openCreatedWorld")}</Link>
            </div>
          )}
          <button className="btn p create-submit" id="go" data-act="gen" disabled={busy} onClick={() => void submit()}>
            {busy ? <><Spinner /> {phase === "rules" ? t("create.constructing") : t("create.processingContext")}</> : t("create.generate")}
          </button>
        </section>

        <aside className="create-blueprint" aria-label={t("create.blueprintTitle")}>
          <div className="create-blueprint-heading">
            <div>
              <span className="home-section-kicker">{t("create.blueprintKicker")}</span>
              <h2>{t("create.blueprintTitle")}</h2>
            </div>
            <span className="home-live-indicator"><i /> {t("home.live")}</span>
          </div>
          <ContextualCover title={previewTitle} description={q} premise={q} genre={genre} tone={tones.join(", ")}
            imageUrl={previewImage} alt={t("create.previewImageAlt")} className="create-blueprint-cover">
            <b>{previewTitle}</b>
          </ContextualCover>
          <div className="create-blueprint-traits">
            <span>{t(`category.${genre}`)}</span>
            {tones.length ? tones.map((tone) => <span key={tone}>{t(`tone.${tone}`)}</span>) : <span>{t("create.toneUnselected")}</span>}
          </div>
          <p className="create-blueprint-premise">{q.trim() || t("create.blueprintPromptPlaceholder")}</p>
          <div className="create-blueprint-metrics" aria-label={t("simulation.title")}>
            {[
              [t("simulation.order"), 50, "order"],
              [t("simulation.trust"), 50, "trust"],
              [t("simulation.chaos"), 30, "chaos"],
            ].map(([label, value, key]) => (
              <div className="create-blueprint-metric" key={key}>
                <div><span>{label}</span><b>{value}%</b></div>
                <div className="home-metric-track"><i style={{ width: `${value}%` }} /></div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
