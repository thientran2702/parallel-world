"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { getSupabaseClient } from "@/lib/supabase";
import { useTranslatedWorlds } from "@/lib/client/useTranslatedWorlds";
import ContextualCover from "@/components/ContextualCover";
import { assignUniqueCoverImages } from "@/lib/coverImages";
import { getCreatedWorldIds } from "@/lib/client/createdWorlds";
import { isWorldPublic } from "@/lib/worldVisibility";

interface WorldRow {
  id: string;
  title: string;
  premise: string;
  rules: unknown;
  cover_image_url: string | null;
  created_at: string;
}

interface NodeRow {
  id: string;
  world_id: string;
  parent_id: string | null;
  turn_number: number;
  action_taken: string | null;
  narrative: string | null;
  is_completed: boolean;
}

export default function Mine() {
  const { t, num } = useI18n();
  const [worlds, setWorlds] = useState<WorldRow[]>([]);
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [createdWorldIds, setCreatedWorldIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setCreatedWorldIds(getCreatedWorldIds());
    const supabase = getSupabaseClient();
    Promise.all([
      supabase.from("worlds").select("id,title,premise,rules,cover_image_url,created_at").order("created_at", { ascending: false }),
      supabase.from("timeline_nodes").select("id,world_id,parent_id,turn_number,action_taken,narrative,is_completed").order("turn_number", { ascending: true }),
    ]).then(([worldResult, nodeResult]) => {
      if (!active) return;
      if (worldResult.error || nodeResult.error) {
        setError(t("mine.loadError"));
      } else {
        setWorlds((worldResult.data ?? []) as WorldRow[]);
        setNodes((nodeResult.data ?? []) as NodeRow[]);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [t]);

  const joinedWorldIds = new Set(nodes.map((node) => node.world_id));
  const displayWorlds = useTranslatedWorlds(worlds);
  const createdWorldIdSet = new Set(createdWorldIds);
  const publicWorldIdSet = new Set(worlds.filter((world) => isWorldPublic(world.rules)).map((world) => world.id));
  const createdWorlds = displayWorlds.filter((world) => createdWorldIdSet.has(world.id));
  const joinedWorlds = displayWorlds.filter((world) =>
    joinedWorldIds.has(world.id) && !createdWorldIdSet.has(world.id) && publicWorldIdSet.has(world.id)
  );
  const allWorldCards = assignUniqueCoverImages([...createdWorlds, ...joinedWorlds]);
  const createdWorldCards = allWorldCards.slice(0, createdWorlds.length);
  const joinedWorldCards = allWorldCards.slice(createdWorlds.length);

  if (loading) return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("mine.title")}</h1>
      <p className="page-subtitle">{t("mine.subtitle")}</p>
      <div className="game-loading"><span className="spin" /> {t("common.loadingWorlds")}</div>
    </>
  );

  return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("mine.title")}</h1>
      <p className="page-subtitle">{t("mine.subtitle")}</p>
      {error && <div className="err">{error}</div>}

      <h2>{t("mine.created")}</h2>
      {createdWorlds.length ? (
        <div className="grid world-grid">
          {createdWorldCards.map((world) => (
            <article className="card world-grid-card" key={world.id}>
              <WorldCover world={world} imageUrl={world.coverImageUrl} />
              <div className="cb">
                <b className="d line-clamp-2">{world.title}</b>
                <p className="line-clamp-3">{world.premise}</p>
                <div className="meta"><span>{t("mine.branchCount", { n: num(nodes.filter((node) => node.world_id === world.id).length) })}</span></div>
                <Link className="btn p" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("mine.openGame")}</Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="note">{t("mine.createdEmpty")} <Link href="/create" style={{ color: "var(--cy)" }}>{t("mine.createFirst")}</Link></div>
      )}

      <h2>{t("mine.participating")}</h2>
      {joinedWorlds.length ? (
        <div className="grid world-grid">
          {joinedWorldCards.map((world) => {
            const branches = nodes.filter((node) => node.world_id === world.id);
            const forks = branches.filter((node) => node.parent_id !== null);
            return (
              <article className="card world-grid-card" key={world.id}>
                <WorldCover world={world} imageUrl={world.coverImageUrl} />
                <div className="cb">
                  <b className="d line-clamp-2">{world.title}</b>
                  <p>{t("mine.joinedStats", { turns: num(branches.length), forks: num(forks.length) })}</p>
                  <Link className="btn" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("mine.continue")}</Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="note">{t("mine.noParticipating")}</div>}
    </>
  );
}

function WorldCover({ world, imageUrl }: { world: WorldRow; imageUrl: string }) {
  return (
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
      className="cov supabase-world-cover h-48 w-full"
      imageUrl={imageUrl}
    />
  );
}
