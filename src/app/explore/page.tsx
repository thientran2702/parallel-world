"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { useI18n } from "@/components/I18n";
import { translateCachedObject } from "@/lib/i18n/translationCache";
import ContextualCover from "@/components/ContextualCover";
import { assignUniqueCoverImages } from "@/lib/coverImages";

interface SupabaseWorld {
  id: string;
  title: string;
  premise: string;
  cover_image_url: string | null;
  created_at: string;
  rules?: unknown;
}

export default function ExplorePage() {
  const { t, locale } = useI18n();
  const [worlds, setWorlds] = useState<SupabaseWorld[]>([]);
  const [translatedWorlds, setTranslatedWorlds] = useState<SupabaseWorld[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSupabaseClient()
      .from("worlds")
      .select("id,title,premise,rules,cover_image_url,created_at")
      .order("created_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError(t("common.retry"));
        else setWorlds((data ?? []) as SupabaseWorld[]);
        setLoading(false);
      });
    return () => { active = false; };
  }, [t]);

  useEffect(() => {
    let active = true;
    const translateAll = async () => {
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
    if (worlds.length) void translateAll();
    else setTranslatedWorlds([]);
    return () => { active = false; };
  }, [worlds, locale]);

  const displayWorlds = translatedWorlds.length ? translatedWorlds : worlds;
  const worldsWithCovers = assignUniqueCoverImages(displayWorlds);

  return (
    <section>
      <header className="explore-heading">
        <span className="hero-eyebrow">{t("explore.liveBadge")}</span>
        <h1>{t("nav.explore")}</h1>
      </header>
      {loading && <div className="note">{t("common.loadingWorlds")}</div>}
      {error && <div className="err">{error}</div>}
      {!loading && !error && !worlds.length && <div className="note">{t("common.noMatch")}</div>}
      <div className="explore-grid world-grid">
        {worldsWithCovers.map((world) => (
          <article className="explore-card world-grid-card" key={world.id}>
            <ContextualCover
              title={world.title}
              description={world.premise}
              premise={world.premise}
              existingUrl={world.cover_image_url}
              id={world.id}
              rules={world.rules}
              genre={world.rules && typeof world.rules === "object" ? (world.rules as Record<string, unknown>).genre : ""}
              tone={world.rules && typeof world.rules === "object" ? (world.rules as Record<string, unknown>).tone ?? (world.rules as Record<string, unknown>).tones : ""}
              locked_rules={world.rules && typeof world.rules === "object" ? (world.rules as Record<string, unknown>).locked_rules : ""}
              className="explore-cover"
              imageUrl={world.coverImageUrl}
            >
              <span className="tag">{t("game.worldCode", { code: world.id.slice(0, 8).toUpperCase() })}</span>
            </ContextualCover>
            <div className="explore-card-body">
              <h2 className="line-clamp-2">{world.title}</h2>
              <p className="line-clamp-3">{world.premise}</p>
              <Link className="btn p" href={`/play/${world.id}`}>
                {t("common.explore")} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
