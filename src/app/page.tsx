"use client";
import Link from "next/link";
import { useI18n } from "@/components/I18n";
import { Skeleton } from "@/components/States";
import { WorldGrid } from "@/components/WorldCard";
import { useAppState } from "@/lib/client/useAppState";

export default function Discover() {
  const s = useAppState(), { t } = useI18n();
  if (!s) return <Skeleton label={t("common.loadingWorlds")} />;

  const day = t(`daily.${new Date().getDate() % 3}`);
  const featured = [...s.worlds]
    .filter((world) => world.id !== "w-veritas")
    .sort((a, b) => b.explorers - a.explorers)
    .slice(0, 3);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="home-badge"><span aria-hidden="true" />{t("home.badge")}</div>
          <h1>
            <span>{t("home.title1")}</span>
            <span>{t("home.title2")}</span>
            <span className="home-title-accent">{t("home.title3")}</span>
          </h1>
          <p>{t("home.subtitle")}</p>
          <div className="home-hero-actions">
            <Link className="home-cta home-cta-primary" href="/create">{t("home.create")}</Link>
            <Link className="home-cta home-cta-secondary" href="/explore">{t("home.explore")}</Link>
          </div>
        </div>

        <section className="home-preview-card" aria-label={t("home.preview.title")}>
          <div className="home-preview-heading">
            <div className="home-preview-icon" aria-hidden="true">✦</div>
            <div>
              <span className="home-preview-overline">{t("home.preview.title")}</span>
              <h2>{t("home.preview.question")}</h2>
            </div>
            <span className="home-live-indicator"><i /> {t("home.live")}</span>
          </div>

          <div className="home-metrics" aria-label={t("simulation.title")}>
            {[["home.metricOrder", 78], ["home.metricTrust", 56], ["home.metricChaos", 32]].map(([key, value]) => (
              <div className="home-metric" key={key}>
                <div><span>{t(String(key))}</span><b>{value}%</b></div>
                <div className="home-metric-track"><i style={{ width: `${value}%` }} /></div>
              </div>
            ))}
          </div>

          <div className="home-timeline" aria-label={t("home.preview.title")}>
            <div className="home-timeline-origin">
              <span className="home-timeline-node-dot" />
              <span>{t("home.root")}</span>
            </div>
            <div className="home-timeline-branches">
              <div className="home-timeline-branch home-timeline-branch-a">
                <span>{t("home.branchA")}</span>
                <b>{t("home.preview.branchA")}</b>
              </div>
              <div className="home-timeline-branch home-timeline-branch-b">
                <span>{t("home.branchB")}</span>
                <b>{t("home.preview.branchB")}</b>
              </div>
            </div>
          </div>
        </section>
      </section>

      <section className="home-spotlight" aria-labelledby="home-daily-title">
        <div className="home-spotlight-copy">
          <span className="home-section-kicker">{t("home.spotlightLabel")}</span>
          <h2 id="home-daily-title">{t("discover.dailyTitle")}</h2>
          <p>{day}</p>
        </div>
        <Link className="home-spotlight-link" href={`/create?prompt=${encodeURIComponent(day)}`}>{t("home.dailyCta")}</Link>
      </section>

      <section className="home-steps-section" aria-labelledby="home-steps-title">
        <div className="home-section-heading">
          <span className="home-section-kicker">{t("home.howLabel")}</span>
          <h2 id="home-steps-title">{t("home.stepsTitle")}</h2>
        </div>
        <div className="home-steps">
          {[t("home.step1"), t("home.step2"), t("home.step3")].map((step, index) => (
            <article className="home-step-card" key={step}>
              <span className="home-step-number">0{index + 1}</span>
              <h3>{step}</h3>
              {index < 2 && <span className="home-step-arrow" aria-hidden="true">→</span>}
            </article>
          ))}
        </div>
      </section>

      <section className="home-worlds-section" aria-labelledby="home-worlds-title">
        <div className="home-section-heading">
          <span className="home-section-kicker">{t("home.worldsLabel")}</span>
          <h2 id="home-worlds-title">{t("home.worldsTitle")}</h2>
        </div>
        <WorldGrid worlds={featured} play className="home-featured-grid" />
      </section>
    </div>
  );
}
