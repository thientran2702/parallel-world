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
import { WORLD_PROMPTS, type WorldPromptIdea } from "@/data/worldPrompts";

const ERROR_CODES = ["NETWORK", "TOO_MANY_REQUESTS", "AUTH", "RATE_LIMITED", "UPSTREAM", "TIMEOUT", "INVALID_OUTPUT", "BAD_REQUEST", "NOT_CONFIGURED", "INTERNAL", "BAD_RESPONSE", "UNKNOWN", "DATABASE_ERROR", "AI_REQUEST_FAILED", "AI_INVALID_RESPONSE"];
const PROMPT_HISTORY_KEY = "pw-world-prompt-history-v1";

interface PromptHistory {
  seenIds: string[];
  lastId: string | null;
  quickIds: string[];
}

function promptLocale(locale: string): "vi" | "en" {
  return locale === "vi" ? "vi" : "en";
}

function findPromptId(text: string, locale: "vi" | "en"): string | null {
  const prompt = text.trim();
  return WORLD_PROMPTS.find((idea) => idea[locale] === prompt)?.id ?? null;
}

function pickRandom<T>(items: readonly T[], count: number): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled.slice(0, count);
}

function parsePromptHistory(value: unknown): PromptHistory {
  if (!value || typeof value !== "object") throw new Error("Stored prompt history is not an object.");
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.seenIds) || !Array.isArray(record.quickIds)) {
    throw new Error("Stored prompt history has an invalid shape.");
  }
  return {
    seenIds: record.seenIds.filter((id): id is string => typeof id === "string"),
    lastId: typeof record.lastId === "string" ? record.lastId : null,
    quickIds: record.quickIds.filter((id): id is string => typeof id === "string"),
  };
}

export function CreateForm() {
  const router = useRouter(), toast = useToast(), params = useSearchParams(), { t, locale } = useI18n();
  const promptParam = params.get("prompt") ?? params.get("q") ?? "";
  const [q, setQ] = useState(promptParam);
  const [selectedPromptId, setSelectedPromptId] = useState(() => findPromptId(promptParam, promptLocale(locale)));
  const [genre, setGenre] = useState<Category>("Fantasy");
  const [tones, setTones] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<"rules" | "world">("rules");
  const [err, setErr] = useState(false);
  const [fatal, setFatal] = useState<ApiError | null>(null);
  const [unsavedWorldId, setUnsavedWorldId] = useState("");
  const [quickIds, setQuickIds] = useState<string[]>([]);
  const [deckReady, setDeckReady] = useState(false);
  const [historyWarning, setHistoryWarning] = useState(false);
  const historyRef = useRef<PromptHistory>({ seenIds: [], lastId: null, quickIds: [] });
  const deckInitialized = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const phaseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (promptParam) {
      setQ(promptParam);
      setSelectedPromptId(findPromptId(promptParam, promptLocale(locale)));
      setErr(false);
    }
  }, [promptParam]);

  function savePromptHistory(history: PromptHistory) {
    historyRef.current = history;
    try {
      sessionStorage.setItem(PROMPT_HISTORY_KEY, JSON.stringify(history));
    } catch (cause) {
      console.error("[world-create] Could not persist prompt history in session storage:", cause);
      setHistoryWarning(true);
    }
  }

  useEffect(() => {
    if (deckInitialized.current) return;
    deckInitialized.current = true;
    let history: PromptHistory = { seenIds: [], lastId: null, quickIds: [] };
    try {
      const saved = sessionStorage.getItem(PROMPT_HISTORY_KEY);
      if (saved) history = parsePromptHistory(JSON.parse(saved));
    } catch (cause) {
      console.error("[world-create] Could not read prompt history from session storage:", cause);
      setHistoryWarning(true);
    }

    const validIds = new Set(WORLD_PROMPTS.map((idea) => idea.id));
    const currentId = findPromptId(promptParam, promptLocale(locale));
    let seenIds = new Set(history.seenIds.filter((id) => validIds.has(id)));
    if (currentId) seenIds.add(currentId);
    if (seenIds.size === validIds.size) {
      seenIds = new Set(currentId ? [currentId] : []);
    }

    const quickCandidates = WORLD_PROMPTS.filter((idea) =>
      !seenIds.has(idea.id) && idea.id !== currentId && idea.id !== history.lastId
    );
    const nextQuickIds = pickRandom(quickCandidates, 3).map((idea) => idea.id);
    nextQuickIds.forEach((id) => seenIds.add(id));
    setQuickIds(nextQuickIds);
    savePromptHistory({ seenIds: [...seenIds], lastId: history.lastId, quickIds: nextQuickIds });
    setDeckReady(true);
  // The deck and its first visible suggestions are initialized once per page visit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!deckReady || !selectedPromptId) return;
    const history = historyRef.current;
    if (history.seenIds.includes(selectedPromptId)) return;
    savePromptHistory({ ...history, seenIds: [...history.seenIds, selectedPromptId] });
  }, [deckReady, selectedPromptId]);

  function drawRandomPrompt() {
    const currentId = selectedPromptId ?? findPromptId(q, promptLocale(locale));
    const previous = historyRef.current;
    let seenIds = new Set(previous.seenIds);
    if (currentId) seenIds.add(currentId);
    let activeQuickIds = quickIds;
    const getCandidates = (seen: Set<string>, quick: string[], lastId: string | null) =>
      WORLD_PROMPTS.filter((idea) =>
        !seen.has(idea.id) &&
        !quick.includes(idea.id) &&
        idea.id !== currentId &&
        idea.id !== lastId &&
        idea[promptLocale(locale)] !== q.trim()
      );
    let candidates = getCandidates(seenIds, activeQuickIds, previous.lastId);

    if (!candidates.length && seenIds.size === WORLD_PROMPTS.length) {
      const excludedQuick = new Set(activeQuickIds);
      const nextQuick = pickRandom(
        WORLD_PROMPTS.filter((idea) =>
          idea.id !== currentId && idea.id !== previous.lastId && !excludedQuick.has(idea.id)
        ),
        3,
      ).map((idea) => idea.id);
      seenIds = new Set(currentId ? [currentId] : []);
      nextQuick.forEach((id) => seenIds.add(id));
      activeQuickIds = nextQuick;
      setQuickIds(nextQuick);
      candidates = getCandidates(seenIds, activeQuickIds, previous.lastId);
    }

    const selected = pickRandom(candidates, 1)[0];
    if (!selected) {
      setHistoryWarning(true);
      return;
    }
    seenIds.add(selected.id);
    savePromptHistory({ seenIds: [...seenIds], lastId: selected.id, quickIds: activeQuickIds });
    setQ(selected[promptLocale(locale)]);
    setSelectedPromptId(selected.id);
    setGenre(selected.genre);
    setErr(false);
  }

  function chooseQuickPrompt(idea: WorldPromptIdea) {
    const history = historyRef.current;
    const seenIds = new Set(history.seenIds);
    seenIds.add(idea.id);
    savePromptHistory({ ...history, seenIds: [...seenIds], lastId: idea.id });
    setQ(idea[promptLocale(locale)]);
    setSelectedPromptId(idea.id);
    setGenre(idea.genre);
    setErr(false);
  }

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

  const suggestions = quickIds
    .map((id) => WORLD_PROMPTS.find((idea) => idea.id === id))
    .filter((idea): idea is WorldPromptIdea => !!idea);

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
            onChange={(e) => {
              setQ(e.target.value);
              setSelectedPromptId(findPromptId(e.target.value, promptLocale(locale)));
              setErr(false);
            }}
          />
          <div className="create-input-meta">
            <span id="create-count" aria-live="polite">{t("create.charCount", { n: q.length, max: 200 })}</span>
            <button className="btn create-surprise" type="button" data-act="surprise" disabled={busy || !deckReady}
              onClick={drawRandomPrompt}>
              {t("create.surprise")}
            </button>
          </div>
          {historyWarning && <p className="create-history-warning" role="status">{t("create.promptHistoryWarning")}</p>}

          <div className="create-suggestions" role="group" aria-label={t("create.suggestions")}>
            <span className="create-field-label">{t("create.suggestions")}</span>
            <div className="create-suggestion-list">
              {suggestions.map((idea) => (
                <button className="create-suggestion" type="button" key={idea.id} disabled={busy} onClick={() => chooseQuickPrompt(idea)}>
                  {idea[promptLocale(locale)]}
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
