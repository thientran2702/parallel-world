"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dispatch, getState, newId } from "@/lib/client/store";
import { useAppState } from "@/lib/client/useAppState";
import { addComment, likeCount, likeWorld, markExplored, setActive } from "@/lib/domain/state";
import { activeTimeline, applyFork, buildTemplateFork, decisionDepth, worldTimelines, inheritedEvents, uniqueEvents } from "@/lib/domain/timeline";
import { DecisionCard } from "./DecisionCard";
import { useI18n } from "./I18n";
import { Skeleton } from "./States";
import { TimelinePanel } from "./TimelinePanel";
import { useToast } from "./Toast";
import { coverStyle } from "./WorldCard";
import { displayLabel } from "./labels";
import { SimulationPanel } from "./SimulationPanel";

const TABS = ["Overview", "Rules", "History", "Characters", "Locations", "Events", "Timeline", "Forks", "Community"] as const;
type Tab = (typeof TABS)[number];
const link = { color: "var(--cy)" };

export function WorldView({ id, initialTab }: { id: string; initialTab?: string }) {
  const s = useAppState(), toast = useToast(), { t, num } = useI18n();
  const [tab, setTab] = useState<Tab>((TABS as readonly string[]).includes(initialTab ?? "") ? (initialTab as Tab) : "Overview");
  const [comment, setComment] = useState(""), [cerr, setCerr] = useState(false);
  const ready = s !== null;
  useEffect(() => { if (ready) dispatch((st) => markExplored(st, id)); }, [id, ready]);
  if (!s) return <Skeleton label={t("common.loadingWorld")} />;
  const w = s.worlds.find((x) => x.id === id);
  if (!w) return <div className="note">{t("world.notFound")} <Link href="/" style={link}>{t("world.back")}</Link></div>;
  const tl = activeTimeline(s, id);
  if (!tl) return <div className="note">{t("world.noTimeline")} <Link href="/" style={link}>{t("world.back")}</Link></div>;
  const tls = worldTimelines(s, id), par = tls.find((x) => x.id === tl.parentId);

  function fork(choiceId: "A" | "B" | "C") {
    try {
      const cur = getState()!, parent = cur.timelines.find((x) => x.id === tl!.id)!, choice = parent.pending!.choices.find((c) => c.id === choiceId)!;
      const content = buildTemplateFork({ world: cur.worlds.find((x) => x.id === id)!, parent, choice, depth: decisionDepth(parent) });
      dispatch((st) => applyFork(st, parent.id, choiceId, content, newId("t-"), Date.now()).state);
      setTab("Timeline"); toast(t("world.forkDone"));
    } catch { toast(t("error.fork")); }
  }
  const submitComment = () => { if (!comment.trim()) { setCerr(true); return; } dispatch((st) => addComment(st, id, comment.trim())); setComment(""); setCerr(false); };
  const copy = () => navigator.clipboard?.writeText(`${location.origin}/w/${id}`).then(() => toast(w.creator === "You" ? t("world.copiedOwn") : t("world.copied")), () => toast(t("world.copyFailed")));
  const creator = w.creator === "You" ? t("common.you") : w.creator;
  const L = w.language; // world content is rendered in its own language, whatever the UI language is

  const body: Record<Tab, React.ReactNode> = {
    Overview: <>
      <SimulationPanel snapshot={tl} language={L} />
      <div lang={L}><p>{w.description}</p><h2 lang="">{t("world.corePremise")}</h2><p>{w.premise}</p><p>{w.coreConcept}</p></div>
      <div className="two"><div><h3>{t("world.geography")}</h3><p lang={L}>{w.geography}</p></div><div><h3>{t("world.society")}</h3><p lang={L}>{w.society}</p></div><div><h3>{t("world.technology")}</h3><p lang={L}>{w.technology}</p></div></div>
      <h2>{t("world.conflicts")}</h2>{w.conflicts.map((c) => <div className="ev" lang={L} key={c.title}><small>{c.title}</small><br />{c.description}</div>)}
      <DecisionCard tl={tl} lang={L} onFork={fork} />
    </>,
    Rules: <>{w.rules.map((r, i) => <div className="ev" lang={L} key={i}><small>{t("world.rule", { n: i + 1 })}</small><br />{r}</div>)}</>,
    History: <>{w.history.map((h) => <div className="ev" lang={L} key={h.era + h.text}><small>{h.era}</small><br />{h.text}</div>)}</>,
    Characters: <><div className="grid">{w.characters.map((c) => { const st = tl.characterStates[c.id]; return (
      <div className="card" lang={L} key={c.id}><div className="cb"><b className="d">{c.name}</b><span className="tag">{c.role}</span>
        <p><i>{c.personality}</i><br />{t("world.goals")}: {c.goals.join("; ")}<br />{t("world.secrets")}: {c.secrets.join("; ")}<br /><span lang="">{t("world.mood", { m: st?.mood ?? c.mood })}</span><br />{c.relationships.map((r) => `${r.with}: ${r.nature}`).join(" · ")}</p></div></div>); })}</div>
      <div className="note">{t("world.chatNote")}</div></>,
    Locations: <div className="grid">{w.locations.map((l) => <div className="card" lang={L} key={l.name}><div className="cb"><b className="d">{l.name}</b><p>{l.description}</p></div></div>)}</div>,
    Events: <DecisionCard tl={tl} lang={L} onFork={fork} />,
    Timeline: <TimelinePanel tl={tl} parent={par} world={w} />,
    Forks: <div className="grid">{tls.map((x) => { const p = tls.find((y) => y.id === x.parentId); return (
      <div className="card" key={x.id}><div className="cb"><b className="d" lang={x.parentId ? L : undefined}>{displayLabel(x, t)}</b>
        <div className="meta"><span>{x.parentId ? t("world.forkedFrom", { p: p ? displayLabel(p, t) : "?" }) : t("world.original")}</span><span>{t("world.sharedUnique", { s: inheritedEvents(x).length, u: uniqueEvents(x).length })}</span></div>
        <button className={`btn ${x.id === tl.id ? "on" : ""}`} data-act="open" data-w={id} data-t={x.id} onClick={() => { dispatch((st) => setActive(st, id, x.id)); setTab("Timeline"); }}>{x.id === tl.id ? t("world.viewing") : t("world.view")}</button></div></div>); })}</div>,
    Community: <>
      <div className="row"><button className={`btn ${s.likes[id] ? "on" : ""}`} data-act="like" onClick={() => dispatch((st) => likeWorld(st, id))}>{s.likes[id] ? t("world.liked") : t("world.like")} ({num(likeCount(s, w))})</button></div>
      <h2>{t("world.comments")}</h2>{(s.comments[id] ?? []).map((c, i) => <div className="ev" key={i}>{c}</div>)}{!(s.comments[id] ?? []).length && <div className="note">{t("world.noComments")}</div>}
      <textarea id="cm" rows={2} maxLength={300} placeholder={t("world.commentPlaceholder")} value={comment} onChange={(e) => { setComment(e.target.value); setCerr(false); }} />
      <div className="err" id="err" role="alert">{cerr ? t("world.writeFirst") : ""}</div><button className="btn p" data-act="comment" onClick={submitComment}>{t("world.post")}</button></>,
  };

  return (
    <>
      <div className="cov" style={{ ...coverStyle(w.hue), height: 180, borderRadius: 16, marginBottom: 14 }}><b className="big" lang={L}>{w.name}</b></div>
      <div className="row"><span className="tag">{t(`category.${w.category}`)}</span>{w.source.mode === "demo" && <span className="tag">{t("common.demoGenerated")}</span>}{w.source.mode === "ai" && <span className="tag">{t("common.aiGenerated")}</span>}<span className="tag" data-testid="world-lang">{w.language.toUpperCase()}</span><span className="meta">{t("world.meta", { n: num(w.explorers), f: num(w.forks), c: creator })}</span></div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" data-act="copy" onClick={copy}>{t("world.share")}</button>
        {tl.parentId ? <button className="btn" data-act="fork-main" onClick={() => { dispatch((st) => setActive(st, id, tls.find((x) => !x.parentId)!.id)); setTab("Overview"); }}>{t("world.backToOriginal")}</button> : <span className="tag">{t("world.viewingOriginal")}</span>}
      </div>
      <div className="tabs" role="tablist">{TABS.map((k) => <button key={k} className={k === tab ? "on" : ""} role="tab" aria-selected={k === tab} data-act="tab" data-v={k} onClick={() => setTab(k)}>{t(`world.tab.${k}`)}</button>)}</div>
      {body[tab]}
    </>
  );
}
