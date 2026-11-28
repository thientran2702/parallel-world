"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/I18n";
import EndingCard, { type EndingCardData } from "@/components/EndingCard";
import { getSupabaseClient } from "@/lib/supabase";
import { useTranslatedWorlds } from "@/lib/client/useTranslatedWorlds";
import { translateCachedObject } from "@/lib/i18n/translationCache";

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
  stats: unknown;
  is_completed: boolean;
  ending_data: unknown;
  created_at: string;
}

function immutableRule(world: WorldRow): string {
  if (world.rules && typeof world.rules === "object") {
    const record = world.rules as Record<string, unknown>;
    if (typeof record.immutable_rule === "string") return record.immutable_rule;
  }
  if (Array.isArray(world.rules)) {
    return world.rules.find((rule): rule is string => typeof rule === "string") ?? world.premise;
  }
  return world.premise;
}

function numberStats(stats: unknown) {
  if (!stats || typeof stats !== "object") return { order: 50, trust: 50, chaos: 30 };
  const value = stats as Record<string, unknown>;
  return {
    order: typeof value.order === "number" ? value.order : 50,
    trust: typeof value.trust === "number" ? value.trust : 50,
    chaos: typeof value.chaos === "number" ? value.chaos : 30,
  };
}

function endingRecord(node: NodeRow, defaultTitle: string) {
  if (!node.ending_data || typeof node.ending_data !== "object") return null;
  const record = node.ending_data as Record<string, unknown>;
  return {
    summary: typeof record.ending_summary === "string" ? record.ending_summary : "",
    title: typeof record.ending_title === "string"
      ? record.ending_title
      : typeof record.title === "string"
        ? record.title
        : defaultTitle,
    quote: typeof record.ending_quote === "string"
      ? record.ending_quote
      : typeof record.quote === "string"
        ? record.quote
        : node.action_taken || node.narrative || "",
  };
}

export default function Profile() {
  const { t, num, locale } = useI18n();
  const [worlds, setWorlds] = useState<WorldRow[]>([]);
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const displayWorlds = useTranslatedWorlds(worlds);
  const [translatedNodes, setTranslatedNodes] = useState<NodeRow[]>([]);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    Promise.all([
      supabase.from("worlds").select("id,title,premise,rules,cover_image_url,created_at"),
      supabase.from("timeline_nodes").select("id,world_id,parent_id,turn_number,action_taken,narrative,stats,is_completed,ending_data,created_at"),
    ]).then(([worldResult, nodeResult]) => {
      if (!active) return;
      if (worldResult.error || nodeResult.error) setError(t("profile.loadError"));
      else {
        setWorlds((worldResult.data ?? []) as WorldRow[]);
        setNodes((nodeResult.data ?? []) as NodeRow[]);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [t]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const values = await Promise.all(nodes.map(async (node) => {
        const translated = await translateCachedObject(node.world_id, node.id, locale, {
          action_taken: node.action_taken ?? "",
          narrative: node.narrative ?? "",
          ending_summary: node.ending_data && typeof node.ending_data === "object"
            ? (node.ending_data as Record<string, unknown>).ending_summary ?? ""
            : "",
          ending_title: node.ending_data && typeof node.ending_data === "object"
            ? (node.ending_data as Record<string, unknown>).ending_title ?? ""
            : "",
          ending_quote: node.ending_data && typeof node.ending_data === "object"
            ? (node.ending_data as Record<string, unknown>).ending_quote ?? ""
            : "",
        });
        return {
          ...node,
          action_taken: typeof translated.action_taken === "string" ? translated.action_taken : node.action_taken,
          narrative: typeof translated.narrative === "string" ? translated.narrative : node.narrative,
          ending_data: node.ending_data && typeof node.ending_data === "object"
            ? {
                ...(node.ending_data as Record<string, unknown>),
                ending_summary: translated.ending_summary ?? (node.ending_data as Record<string, unknown>).ending_summary,
                ending_title: translated.ending_title ?? (node.ending_data as Record<string, unknown>).ending_title,
                ending_quote: translated.ending_quote ?? (node.ending_data as Record<string, unknown>).ending_quote,
              }
            : node.ending_data,
        } as NodeRow;
      }));
      if (active) setTranslatedNodes(values);
    };
    if (nodes.length) void run();
    else setTranslatedNodes([]);
    return () => { active = false; };
  }, [nodes, worlds, locale]);

  const sourceNodes = translatedNodes.length ? translatedNodes : nodes;

  const endingCards = useMemo<EndingCardData[]>(() => {
    return sourceNodes
      .filter((node) => node.is_completed || !!endingRecord(node, t("game.defaultEndingTitle")))
      .map((node) => {
        const world = displayWorlds.find((item) => item.id === node.world_id);
        const ending = endingRecord(node, t("game.defaultEndingTitle"));
        const stats = numberStats(node.stats);
        return {
          id: node.id,
          worldTitle: world?.title ?? t("profile.unnamedWorld"),
          immutableRule: world ? immutableRule(world) : t("profile.unrecordedRule"),
          turns: node.turn_number,
          stats,
          title: ending?.title ?? t("game.defaultEndingTitle"),
          quote: ending?.quote ?? node.action_taken ?? node.narrative ?? "",
          summary: ending?.summary ?? node.narrative ?? "",
        };
      });
  }, [sourceNodes, displayWorlds, t]);

  if (loading) return (
    <>
      <h1 className="mb-6" style={{ fontSize: 40 }}>{t("profile.title")}</h1>
      <p className="page-subtitle">{t("profile.subtitle")}</p>
      <div className="game-loading"><span className="spin" /> {t("common.loadingWorlds")}</div>
    </>
  );

  const stat = (label: string, value: number) =>
    <div className="card"><div className="cb p-6 space-y-2"><b className="d">{label}</b><h2 style={{ margin: 0 }}>{num(value)}</h2></div></div>;

  return (
    <div className="py-8 space-y-10">
      <h1 className="mb-6" style={{ fontSize: 40 }}>{t("profile.title")}</h1>
      <p className="page-subtitle">{t("profile.subtitle")}</p>
      {error && <div className="err">{error}</div>}
      <div className="grid">
        {stat(t("profile.created"), worlds.length)}
        {stat(t("profile.forks"), nodes.length)}
        {stat(t("profile.endings"), endingCards.length)}
      </div>

      <h2 className="mb-6">{t("profile.collection")}</h2>
      {endingCards.length ? (
        <div className="ending-collection">
          {endingCards.map((card) => <EndingCard key={card.id} card={card} />)}
        </div>
      ) : (
        <div className="note">{t("profile.noEndings")}</div>
      )}
    </div>
  );
}
