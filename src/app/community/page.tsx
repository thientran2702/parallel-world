"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { getSupabaseClient } from "@/lib/supabase";
import { useTranslatedWorlds } from "@/lib/client/useTranslatedWorlds";
import ContextualCover from "@/components/ContextualCover";
import { assignUniqueCoverImages } from "@/lib/coverImages";

interface WorldRow {
  id: string;
  title: string;
  premise: string;
  cover_image_url: string | null;
  created_at: string;
  rules?: unknown;
}

interface NodeRow {
  id: string;
  world_id: string;
  parent_id: string | null;
}

export default function Community() {
  const { t, num } = useI18n();
  const [worlds, setWorlds] = useState<WorldRow[]>([]);
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    Promise.all([
      supabase.from("worlds").select("id,title,premise,rules,cover_image_url,created_at").order("created_at", { ascending: false }),
      supabase.from("timeline_nodes").select("id,world_id,parent_id"),
    ]).then(([worldResult, nodeResult]) => {
      if (!active) return;
      if (worldResult.error || nodeResult.error) setError(t("community.loadError"));
      else {
        setWorlds((worldResult.data ?? []) as WorldRow[]);
        setNodes((nodeResult.data ?? []) as NodeRow[]);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [t]);

  const forkCount = (worldId: string) =>
    nodes.filter((node) => node.world_id === worldId && node.parent_id !== null).length;

  const displayWorlds = useTranslatedWorlds(worlds);
  const ranked = [...displayWorlds].sort((a, b) => forkCount(b.id) - forkCount(a.id) || b.created_at.localeCompare(a.created_at));
  const popularWorlds = ranked.slice(0, 8);
  const newWorlds = displayWorlds.slice(0, 8);
  const allWorldCards = assignUniqueCoverImages([...popularWorlds, ...newWorlds]);
  const popularWorldCards = allWorldCards.slice(0, popularWorlds.length);
  const newWorldCards = allWorldCards.slice(popularWorlds.length);

  if (loading) return <div className="game-loading"><span className="spin" /> {t("common.loadingWorlds")}</div>;

  return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("community.title")}</h1>
      {error && <div className="err">{error}</div>}

      <h2>{t("community.mostForked")}</h2>
      {ranked.length ? (
        <div className="grid world-grid">
          {popularWorldCards.map((world, index) => (
            <article className="card world-grid-card" key={world.id}>
              <CommunityCover world={world} imageUrl={world.coverImageUrl} />
              <div className="cb">
                <div className="meta"><span className="tag">#{index + 1}</span></div>
                <b className="d line-clamp-2">{world.title}</b>
                <p className="line-clamp-3">{world.premise}</p>
                <div className="meta"><span>{t("community.forkCount", { n: num(forkCount(world.id)) })}</span></div>
                <Link className="btn p" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("common.explore")}</Link>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="note">{t("common.noMatch")}</div>}

      <h2>{t("community.new")}</h2>
      {displayWorlds.length ? (
        <div className="grid world-grid">
          {newWorldCards.map((world) => (
            <article className="card world-grid-card" key={world.id}>
              <CommunityCover world={world} imageUrl={world.coverImageUrl} />
              <div className="cb">
                <b className="d line-clamp-2">{world.title}</b>
                <p className="line-clamp-3">{world.premise}</p>
                <Link className="btn" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("common.explore")}</Link>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="note">{t("common.noMatch")}</div>}
    </>
  );
}

function CommunityCover({ world, imageUrl }: { world: WorldRow; imageUrl: string }) {
  return (
    <ContextualCover
      title={world.title}
      description={world.premise}
      premise={world.premise}
      existingUrl={world.cover_image_url}
      id={world.id}
      rules={world.rules}
      className="cov supabase-world-cover h-48 w-full"
      imageUrl={imageUrl}
    />
  );
}
