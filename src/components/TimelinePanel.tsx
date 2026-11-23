"use client";
import type { Timeline, TimelineEvent, World } from "@/lib/domain/schema";
import { inheritedEvents, uniqueEvents } from "@/lib/domain/timeline";
import { useI18n } from "./I18n";
import { displayLabel } from "./labels";
import { SimulationPanel } from "./SimulationPanel";

export function TimelinePanel({ tl, parent, world }: { tl: Timeline; parent?: Timeline; world: World }) {
  const { t } = useI18n();
  const sh = inheritedEvents(tl), un = uniqueEvents(tl);
  const Ev = ({ e, shared }: { e: TimelineEvent; shared?: boolean }) => (
    <div className={`ev ${e.kind} ${shared ? "shared" : ""}`} lang={world.language}><small>{t(`kind.${e.kind}`)}</small><br /><b>{e.title}</b><br />{e.text}</div>
  );
  return (
    <>
      <SimulationPanel snapshot={tl} language={world.language} />
      <div className="note">{t("timeline.summary", { label: displayLabel(tl, t), s: sh.length, u: un.length })}</div>
      {sh.length > 0 && (
        <>
          <div className="grp">{t("timeline.shared", { p: parent ? displayLabel(parent, t) : t("timeline.parent") })}</div>
          {sh.map((e) => <Ev key={e.id} e={e} shared />)}
          <div className="branchpt">{t("timeline.branch")}{tl.branchPoint ? ` (${tl.branchPoint.decisionTitle}: ${tl.branchPoint.choiceTitle})` : ""}</div>
        </>
      )}
      <div className="grp">{sh.length ? t("timeline.unique") : t("timeline.originalEvents")}</div>
      {un.map((e) => <Ev key={e.id} e={e} />)}
      <div className="grp">{t("timeline.states")}</div>
      <div className="grid">
        {world.characters.map((c) => {
          const st = tl.characterStates[c.id];
          return <div key={c.id} className="card" lang={world.language}><div className="cb"><b className="d">{c.name}</b><span className="tag">{st?.mood ?? c.mood}</span>{st?.notes.length ? <p>{st.notes[st.notes.length - 1]}</p> : <p>{t("timeline.noChanges")}</p>}</div></div>;
        })}
      </div>
    </>
  );
}
