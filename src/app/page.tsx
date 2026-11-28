"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import ContextualCover from "@/components/ContextualCover";
import { assignUniqueCoverImages } from "@/lib/coverImages";
import { getSupabaseClient } from "@/lib/supabase";
import { translateCachedObject } from "@/lib/i18n/translationCache";
import { isWorldPublic } from "@/lib/worldVisibility";

interface PublicWorld {
  id: string;
  title: string;
  premise: string;
  cover_image_url: string | null;
  created_at: string;
  rules?: unknown;
}

interface TimelineNode {
  world_id: string;
  parent_id: string | null;
}

export default function Discover() {
  const { t } = useI18n();

  const day = t(`daily.${new Date().getDate() % 3}`);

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
        <FeaturedWorlds />
      </section>
    </div>
  );
}

function FeaturedWorlds() {
  const { t, locale, num } = useI18n();
  const [worlds, setWorlds] = useState<PublicWorld[]>([]);
  const [nodes, setNodes] = useState<TimelineNode[]>([]);
  const [translatedWorlds, setTranslatedWorlds] = useState<PublicWorld[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [translationError, setTranslationError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabaseClient();
      const worldResult = await supabase
        .from("worlds")
        .select("id,title,premise,rules,cover_image_url,created_at")
        .order("created_at", { ascending: false })
        .limit(3);

      if (!active) return;
      if (worldResult.error) {
        setError(true);
        setLoading(false);
        return;
      }

      const latestWorlds = ((worldResult.data ?? []) as PublicWorld[])
        .filter((world) => isWorldPublic(world.rules))
        .slice(0, 3);
      setWorlds(latestWorlds);
      if (!latestWorlds.length) {
        setLoading(false);
        return;
      }

      const nodeResult = await supabase
        .from("timeline_nodes")
        .select("world_id,parent_id")
        .in("world_id", latestWorlds.map((world) => world.id));

      if (!active) return;
      if (nodeResult.error) setError(true);
      else setNodes((nodeResult.data ?? []) as TimelineNode[]);
      setLoading(false);
    };

    void load().catch((cause: unknown) => {
      console.error("[home-featured] Failed to load public worlds:", cause);
      if (active) {
        setError(true);
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const translateAll = async () => {
      setTranslationError(false);
      setTranslatedWorlds([]);
      const values = await Promise.all(worlds.map(async (world) => {
        const translated = await translateCachedObject(world.id, null, locale, {
          title: world.title,
          premise: world.premise,
        });
        return {
          ...world,
          title: typeof translated.title === "string" ? translated.title : world.title,
          premise: typeof translated.premise === "string" ? translated.premise : world.premise,
        };
      }));
      if (active) setTranslatedWorlds(values);
    };
    if (worlds.length) {
      void translateAll().catch((cause: unknown) => {
        console.error("[home-featured] Failed to translate public worlds:", cause);
        if (active) {
          setTranslatedWorlds(worlds);
          setTranslationError(true);
        }
      });
    }
    else setTranslatedWorlds([]);
    return () => { active = false; };
  }, [worlds, locale]);

  if (loading) return <div className="note">{t("common.loadingWorlds")}</div>;
  if (error) return <div className="err" role="alert">{t("home.worldsError")}</div>;
  if (!worlds.length) return <div className="note">{t("home.noFeatured")}</div>;

  const displayWorlds = translatedWorlds.length === worlds.length ? translatedWorlds : worlds;
  const worldsWithCovers = assignUniqueCoverImages(displayWorlds);

  return (
    <>
      {translationError && <p className="hint" role="status">{t("home.translationError")}</p>}
      <div className="grid home-featured-grid">
        {worldsWithCovers.map((world) => {
        const worldNodes = nodes.filter((node) => node.world_id === world.id);
        const turns = worldNodes.length;
        const forks = worldNodes.filter((node) => node.parent_id !== null).length;
        const rules = world.rules && typeof world.rules === "object" ? world.rules as Record<string, unknown> : {};
          return (
            <article className="card home-world-card" key={world.id}>
            <ContextualCover
              title={world.title}
              description={world.premise}
              premise={world.premise}
              existingUrl={world.cover_image_url}
              id={world.id}
              rules={world.rules}
              genre={rules.genre}
              tone={rules.tone ?? rules.tones}
              locked_rules={rules.locked_rules}
              className="cov"
              imageUrl={world.coverImageUrl}
            >
              <b>{world.title}</b>
            </ContextualCover>
            <div className="cb">
              <p lang={locale}>{world.premise}</p>
              <div className="meta">
                <span>{t("mine.branchCount", { n: num(turns) })}</span>
                <span>{t("common.forks", { n: num(forks) })}</span>
              </div>
              <Link className="btn p" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("home.openGame")}</Link>
            </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
