"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { getSupabaseClient } from "@/lib/supabase";
import { useTranslatedWorlds } from "@/lib/client/useTranslatedWorlds";
import { translateClient } from "@/lib/translateClient";
import ContextualCover from "@/components/ContextualCover";
import { assignUniqueCoverImages } from "@/lib/coverImages";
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
  narrative: string | null;
  is_completed: boolean;
  next_cards: unknown;
  created_at: string;
}

function crisisTitle(rules: unknown): string {
  if (rules && typeof rules === "object") {
    const record = rules as Record<string, unknown>;
    if (typeof record.immutable_rule === "string") return record.immutable_rule;
  }
  return "";
}

export default function Events() {
  const { t, locale } = useI18n();
  const [worlds, setWorlds] = useState<WorldRow[]>([]);
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [translatedNodes, setTranslatedNodes] = useState<NodeRow[]>([]);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    Promise.all([
      supabase.from("worlds").select("id,title,premise,rules,cover_image_url,created_at").order("created_at", { ascending: false }).limit(12),
      supabase.from("timeline_nodes").select("id,world_id,parent_id,narrative,is_completed,next_cards,created_at").order("created_at", { ascending: false }),
    ]).then(([worldResult, nodeResult]) => {
      if (!active) return;
      if (worldResult.error || nodeResult.error) setError(t("events.loadError"));
      else {
        setWorlds(((worldResult.data ?? []) as WorldRow[]).filter((world) => isWorldPublic(world.rules)));
        setNodes((nodeResult.data ?? []) as NodeRow[]);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [t]);

  const displayWorlds = useTranslatedWorlds(worlds);
  useEffect(() => {
    let active = true;
    const run = async () => {
      const eventNodes = worlds.map((world) =>
        nodes.find((node) => node.world_id === world.id && node.parent_id === null) ??
        nodes.find((node) => node.world_id === world.id),
      ).filter((node): node is NodeRow => !!node);
      const content = Object.fromEntries(eventNodes.map((node) => [node.id, { narrative: node.narrative ?? "" }]));
      const translated = await translateClient(locale, content, { skipSameLanguage: false });
      const values = eventNodes.map((node) => ({
        ...node,
        narrative: typeof translated[node.id]?.narrative === "string" ? translated[node.id].narrative : node.narrative,
      }));
      if (active) setTranslatedNodes(values);
    };
    if (nodes.length && worlds.length) void run();
    else setTranslatedNodes([]);
    return () => { active = false; };
  }, [nodes, worlds, locale]);
  const sourceNodes = translatedNodes.length ? translatedNodes : nodes;
  const eventWorldCards = assignUniqueCoverImages(displayWorlds.map((world) => {
    const node = sourceNodes.find((item) => item.world_id === world.id && item.parent_id === null) ??
      sourceNodes.find((item) => item.world_id === world.id);
    return {
      ...world,
      description: node?.narrative ?? world.premise,
      locked_rules: world.rules && typeof world.rules === "object"
        ? (world.rules as Record<string, unknown>).locked_rules
        : "",
    };
  }));

  if (loading) return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("events.title")}</h1>
      <p className="page-subtitle">{t("events.sub")}</p>
      <div className="game-loading"><span className="spin" /> {t("common.loadingWorlds")}</div>
    </>
  );

  return (
    <>
      <h1 style={{ fontSize: 40 }}>{t("events.title")}</h1>
      <p className="page-subtitle">{t("events.sub")}</p>
      {error && <div className="err">{error}</div>}
      {displayWorlds.length ? (
        <div className="grid world-grid">
          {eventWorldCards.map((world) => {
            const node = sourceNodes.find((item) => item.world_id === world.id && item.parent_id === null) ??
              sourceNodes.find((item) => item.world_id === world.id);
            const title = crisisTitle(world.rules);
            return (
              <article className="card world-grid-card" key={world.id}>
                <ContextualCover
                  title={world.title}
                  description={node?.narrative ?? world.premise}
                  premise={world.premise}
                  genre={world.rules && typeof world.rules === "object" ? (world.rules as Record<string, unknown>).genre : ""}
                  tone={world.rules && typeof world.rules === "object" ? (world.rules as Record<string, unknown>).tone ?? (world.rules as Record<string, unknown>).tones : ""}
                  existingUrl={world.cover_image_url}
                  id={world.id}
                  rules={world.rules}
                  locked_rules={world.locked_rules}
                  className="cov supabase-world-cover h-48 w-full"
                  imageUrl={world.coverImageUrl}
                >
                  <b>{world.title}</b>
                </ContextualCover>
                <div className="cb">
                  <span className="tag">{node?.is_completed ? t("events.ended") : t("events.crisis")}</span>
                  <b className="d line-clamp-2">{title || world.premise}</b>
                  <p className="line-clamp-3">{node?.narrative || world.premise}</p>
                  <Link className="btn p" href={`/play/${world.id}`} style={{ textAlign: "center" }}>{t("events.decide")}</Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="note">{t("events.empty")}</div>}
    </>
  );
}
