"use client";
import type { Timeline } from "@/lib/domain/schema";
import { useI18n } from "./I18n";
import { displayLabel } from "./labels";

export function DecisionCard({ tl, lang, onFork, busy }: { tl: Timeline; lang: string; onFork: (choiceId: "A" | "B" | "C") => void; busy?: boolean }) {
  const { t } = useI18n();
  const d = tl.pending;
  if (!d) return <div className="note">{t("world.noDecision")}</div>;
  return (
    <div className="dec" lang={lang}>
      <span className="tag">{displayLabel(tl, t)}</span>
      <h3 style={{ marginTop: 8 }}>{d.title}</h3>
      <p style={{ margin: 0 }}>{d.text}</p>
      <div className="opts">
        {d.choices.map((c) => (
          <button key={c.id} className="opt" data-act="fork" data-t={tl.id} data-c={c.id} disabled={busy} onClick={() => onFork(c.id)}>
            <b>{t("world.fork", { id: c.id, title: c.title })}</b>
            <span>{c.description}</span>
            <span style={{ display: "block", marginTop: 6, fontStyle: "italic" }}>{c.consequence}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
