"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { ApiError } from "@/lib/client/api";
import { CATEGORIES, TONES, type Category } from "@/lib/domain/schema";
import { useI18n } from "./I18n";
import { ErrorBox, Spinner } from "./States";
import { useToast } from "./Toast";

const ERROR_CODES = ["NETWORK", "TOO_MANY_REQUESTS", "AUTH", "RATE_LIMITED", "UPSTREAM", "TIMEOUT", "INVALID_OUTPUT", "BAD_REQUEST", "NOT_CONFIGURED", "INTERNAL", "BAD_RESPONSE", "UNKNOWN", "DATABASE_ERROR", "AI_REQUEST_FAILED", "AI_INVALID_RESPONSE"];

export function CreateForm() {
  const router = useRouter(), toast = useToast(), params = useSearchParams(), { t, locale } = useI18n();
  const [q, setQ] = useState(params.get("prompt") ?? params.get("q") ?? "");
  const [genre, setGenre] = useState<Category>("Fantasy");
  const [tones, setTones] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const [fatal, setFatal] = useState<ApiError | null>(null);
  const abort = useRef<AbortController | null>(null);

  const errorText = (e: ApiError) => (ERROR_CODES.includes(e.code) ? t(`error.${e.code}`) : t("error.HTTP"));

  async function submit() {
    if (busy) return;
    if (q.trim().length < 8) { setErr(true); return; }
    setErr(false); setFatal(null); setBusy(true);
    abort.current = new AbortController();
    try {
      const response = await fetch("/api/worlds/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q.trim(), genre, tones, language: locale }),
        signal: abort.current.signal,
      });
      const payload = await response.json();
      if (!response.ok) {
        const code = payload?.error?.code ?? "INTERNAL";
        throw new ApiError(code, payload?.error?.message ?? "Something went wrong.", response.status === 429 || response.status >= 500);
      }
      toast(t("create.done"));
      router.push(`/play/${payload.world.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "ABORTED") return;
      setFatal(e instanceof ApiError ? e : new ApiError("UNKNOWN", "Something went wrong.", true));
      setBusy(false);
    }
  }

  return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("create.title")}</h1>
      <p style={{ color: "var(--mut)" }}>{t("create.sub")}</p>
      <label htmlFor="q" className="d" style={{ fontSize: 14 }}>{t("create.question")}</label>
      <input id="q" maxLength={200} placeholder={t("create.placeholder")} value={q} disabled={busy}
        onChange={(e) => { setQ(e.target.value); setErr(false); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }} />
      <div className="row" style={{ margin: "12px 0" }}>
        <button className="btn" data-act="surprise" disabled={busy} onClick={() => setQ(t(`surprise.${Math.floor(Math.random() * 5)}`))}>{t("create.surprise")}</button>
      </div>
      <p className="d" style={{ fontSize: 14, margin: "14px 0 6px" }}>{t("create.genre")}</p>
      <div className="row">{CATEGORIES.map((c) => <button key={c} className={`btn ${c === genre ? "on" : ""}`} data-act="genre" data-v={c} aria-pressed={c === genre} disabled={busy} onClick={() => setGenre(c)}>{t(`category.${c}`)}</button>)}</div>
      <p className="d" style={{ fontSize: 14, margin: "14px 0 6px" }}>{t("create.tone")}</p>
      <div className="row">{TONES.map((x) => { const on = tones.includes(x); return <button key={x} className={`btn ${on ? "on" : ""}`} data-act="tone" data-v={x} aria-pressed={on} disabled={busy} onClick={() => setTones(on ? tones.filter((y) => y !== x) : [...tones, x])}>{t(`tone.${x}`)}</button>; })}</div>
      <div className="err" id="err" role="alert">{err ? t("create.tooShort") : ""}</div>
      {fatal && (
        <div className="create-api-error" role="alert">
          <strong>{fatal.code}</strong>
          <span>{fatal.message || errorText(fatal)}</span>
          {fatal.retryable && <button className="btn" type="button" onClick={() => void submit()}>{t("common.retry")}</button>}
        </div>
      )}
      <button className="btn p" id="go" data-act="gen" disabled={busy} onClick={() => void submit()} style={{ marginTop: 8 }}>
        {busy ? <><Spinner /> {t("create.constructing")}</> : t("create.generate")}
      </button>
    </>
  );
}
