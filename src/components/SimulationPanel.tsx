"use client";
import type { SimulationSnapshot } from "@/lib/domain/simulation";
import { useI18n } from "./I18n";

const KEYS = ["order", "freedom", "trust", "chaos"] as const;
export function SimulationPanel({ snapshot, language }: { snapshot: SimulationSnapshot; language: string }) {
  const { t, num } = useI18n();
  return <section className="simulation-panel" aria-label={t("simulation.title")} lang={language}>
    <h2>{t("simulation.title")}</h2>
    <div className="simulation-grid">
      {KEYS.map((key) => <div className="simulation-stat" key={key}>
        <div className="simulation-stat-head"><b>{t(`simulation.${key}`)}</b><strong>{num(snapshot.metrics[key])}/100</strong></div>
        <div className="simulation-track" role="progressbar" aria-label={t(`simulation.${key}`)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={snapshot.metrics[key]}><span style={{ width: `${snapshot.metrics[key]}%` }} /></div>
      </div>)}
    </div>
    <div className="simulation-deviation"><span>{t("simulation.deviation")}</span><strong>{num(snapshot.veritasDeviation)}%</strong></div>
    <h3>{t("simulation.news")}</h3>
    <ul className="simulation-news">{snapshot.butterflyNews.map((item, i) => <li key={`${i}-${item}`}>{item}</li>)}</ul>
  </section>;
}
