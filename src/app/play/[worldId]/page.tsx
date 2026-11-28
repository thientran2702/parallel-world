"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { useI18n } from "@/components/I18n";
import EndingCard, { type EndingCardData } from "@/components/EndingCard";
import { getWorldContentLocale, translateClient } from "@/lib/translateClient";
import ContextualCover from "@/components/ContextualCover";
import { classifyEndingRarity, isEndingRarity, type EndingRarity } from "@/lib/game/endings";
import { rememberEndingCard } from "@/lib/client/endingCollection";
import { rememberCreatedWorldId } from "@/lib/client/createdWorlds";

interface WorldRow {
  id: string;
  title: string;
  premise: string;
  rules: unknown;
  cover_image_url: string | null;
  locked_rules?: unknown;
  what_if_question?: string | null;
  genre?: string | null;
  tones?: unknown;
  tone?: string | null;
  category?: string | null;
}

interface NodeRow {
  id: string;
  world_id: string;
  parent_id: string | null;
  turn_number: number;
  action_taken: string | null;
  narrative: string | null;
  stats: unknown;
  is_paradox: boolean;
  meme_data: unknown;
  next_cards: unknown;
  is_completed: boolean;
  ending_data: unknown;
  created_at: string;
}

interface NextCard {
  id: string;
  title: string;
  description: string;
  risk?: "low" | "medium" | "high";
}

interface CollapseCause {
  metric: "order" | "trust" | "chaos";
  boundary: "low" | "high";
  value: number;
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

function rulesArray(rules: unknown): string[] {
  if (Array.isArray(rules)) return rules.filter((rule): rule is string => typeof rule === "string");
  if (rules && typeof rules === "object") {
    const record = rules as Record<string, unknown>;
    if (Array.isArray(record.locked_rules)) {
      return record.locked_rules.filter((rule): rule is string => typeof rule === "string");
    }
    if (typeof record.immutable_rule === "string") return [record.immutable_rule];
    for (const value of Object.values(record)) {
      if (Array.isArray(value)) return value.filter((rule): rule is string => typeof rule === "string");
    }
  }
  return [];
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

function cardArray(cards: unknown): NextCard[] {
  if (!Array.isArray(cards)) return [];
  return cards.filter((card): card is NextCard =>
    !!card && typeof card === "object" &&
    typeof (card as NextCard).id === "string" &&
    typeof (card as NextCard).title === "string" &&
    typeof (card as NextCard).description === "string"
  ).map((card) => ({
    ...card,
    risk: card.risk === "low" || card.risk === "high" ? card.risk : "medium",
  }));
}

function localizedWorldTrait(value: unknown, t: (key: string, params?: Record<string, string | number>) => string): string {
  if (typeof value !== "string") return "";
  const normalized = value.trim().toLowerCase();
  const keyMap: Record<string, string> = {
    whimsical: "tone.Whimsical",
    dark: "tone.Dark",
    hopeful: "tone.Hopeful",
    gritty: "tone.Gritty",
    grim: "tone.Grim",
    fantasy: "category.Fantasy",
    "science fiction": "category.Science Fiction",
    horror: "category.Horror",
    dystopian: "category.Dystopian",
    mystery: "category.Mystery",
    realistic: "category.Realistic",
    surreal: "category.Surreal",
  };
  const key = keyMap[normalized];
  return key ? t(key) : value.trim();
}

function immutableRule(world: WorldRow): string {
  if (Array.isArray(world.rules)) {
    return world.rules.find((rule): rule is string => typeof rule === "string") ?? world.premise;
  }
  if (world.rules && typeof world.rules === "object") {
    const record = world.rules as Record<string, unknown>;
    if (typeof record.immutable_rule === "string") return record.immutable_rule;
  }
  return world.premise;
}

function endingInfo(node: NodeRow | null, metadataNode: NodeRow | null = node) {
  if (!node?.ending_data || typeof node.ending_data !== "object") return null;
  const record = node.ending_data as Record<string, unknown>;
  const metadata = metadataNode?.ending_data && typeof metadataNode.ending_data === "object"
    ? metadataNode.ending_data as Record<string, unknown>
    : record;
  const collapseReason = Array.isArray(metadata.collapse_reason)
    ? metadata.collapse_reason.filter((cause): cause is CollapseCause =>
        !!cause && typeof cause === "object" &&
        ["order", "trust", "chaos"].includes(String((cause as CollapseCause).metric)) &&
        ["low", "high"].includes(String((cause as CollapseCause).boundary)) &&
        typeof (cause as CollapseCause).value === "number"
      )
    : [];
  return {
    summary: typeof record.ending_summary === "string" ? record.ending_summary : "",
    paradoxReason: typeof record.paradox_reason === "string" ? record.paradox_reason : "",
    title: typeof record.ending_title === "string"
      ? record.ending_title
      : typeof record.title === "string"
        ? record.title
        : "",
    quote: typeof record.ending_quote === "string"
      ? record.ending_quote
      : typeof record.quote === "string"
        ? record.quote
        : "",
    rarity: isEndingRarity(metadata.rarity) ? metadata.rarity : null,
    collapseReason,
  };
}

function worldTraits(world: WorldRow): { genre: string; tone: string } {
  let genre = world.genre ?? world.category ?? "";
  let tone = world.tone ?? "";
  if (!tone && Array.isArray(world.tones) && typeof world.tones[0] === "string") tone = world.tones[0];
  if (world.rules && typeof world.rules === "object") {
    const record = world.rules as Record<string, unknown>;
    if (!genre && typeof record.genre === "string") genre = record.genre;
    if (!tone) {
      if (typeof record.tone === "string") tone = record.tone;
      if (Array.isArray(record.tones) && typeof record.tones[0] === "string") tone = record.tones[0];
    }
  }
  return { genre: genre.trim(), tone: tone.trim() };
}

function shortTimelineTitle(node: NodeRow): string {
  const source = node.action_taken?.trim() || node.narrative?.trim() || "";
  if (!source) return "";
  const beforeColon = source.split(":")[0]?.trim();
  return beforeColon || source.slice(0, 80);
}

export default function PlayWorldPage() {
  const { worldId } = useParams<{ worldId: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const [world, setWorld] = useState<WorldRow | null>(null);
  const [nodes, setNodes] = useState<NodeRow[]>([]);
  const [translatedWorld, setTranslatedWorld] = useState<WorldRow | null>(null);
  const [translatedNodes, setTranslatedNodes] = useState<NodeRow[]>([]);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const [freeAction, setFreeAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showEnding, setShowEnding] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [forkingNodeId, setForkingNodeId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();
    Promise.all([
      supabase.from("worlds").select("id,title,premise,rules,cover_image_url").eq("id", worldId).maybeSingle(),
      supabase.from("timeline_nodes").select("id,world_id,parent_id,turn_number,action_taken,narrative,stats,is_paradox,meme_data,next_cards,is_completed,ending_data,created_at").eq("world_id", worldId).order("turn_number", { ascending: true }).order("created_at", { ascending: true }),
    ]).then(([worldResult, nodesResult]) => {
      if (!active) return;
      if (worldResult.error || !worldResult.data) {
        setError(t("game.worldNotFound"));
      } else {
        setWorld(worldResult.data as WorldRow);
      }
      if (nodesResult.error) {
        setError(t("game.timelineLoadError"));
      } else {
        const loaded = (nodesResult.data ?? []) as NodeRow[];
        setNodes(loaded);
        const leaves = loaded.filter((node) =>
          !loaded.some((child) => child.parent_id === node.id)
        );
        const latest = [...leaves].sort((a, b) =>
          b.turn_number - a.turn_number || b.created_at.localeCompare(a.created_at)
        )[0];
        setActiveNodeId(latest?.id ?? null);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [worldId]);

  useEffect(() => {
    let active = true;
    if (!world) return;
    const applyTranslations = async () => {
      try {
        const sourceLocale = getWorldContentLocale(world.rules);
        const worldContent = await translateClient(locale, {
          title: world.title,
          premise: world.premise,
          rules: world.rules,
        }, { sourceLocale });
        if (!active) return;
        setTranslatedWorld({
          ...world,
          title: typeof worldContent.title === "string" ? worldContent.title : world.title,
          premise: typeof worldContent.premise === "string" ? worldContent.premise : world.premise,
          rules: worldContent.rules ?? world.rules,
        });

        const nodeContent = Object.fromEntries(nodes.map((node) => [
          node.id,
          {
            action_taken: node.action_taken ?? "",
            narrative: node.narrative ?? "",
            meme_caption: node.meme_data && typeof node.meme_data === "object"
              ? (node.meme_data as { caption?: unknown }).caption ?? ""
              : "",
            next_cards: node.next_cards ?? [],
            ending_data: node.ending_data ?? {},
          },
        ]));
        const translatedContent = await translateClient(locale, nodeContent, { sourceLocale });
        const nextNodes = nodes.map((node) => {
          const content = translatedContent[node.id];
          return {
            ...node,
            action_taken: typeof content.action_taken === "string" ? content.action_taken : node.action_taken,
            narrative: typeof content.narrative === "string" ? content.narrative : node.narrative,
            meme_data: content.meme_caption
              ? { ...(node.meme_data && typeof node.meme_data === "object" ? node.meme_data as object : {}), caption: content.meme_caption }
              : node.meme_data,
            next_cards: content.next_cards ?? node.next_cards,
            ending_data: content.ending_data ?? node.ending_data,
          } as NodeRow;
        });
        if (active) setTranslatedNodes(nextNodes);
      } catch {
        if (active) {
          setTranslatedWorld(world);
          setTranslatedNodes(nodes);
        }
      }
    };
    void applyTranslations();
    return () => { active = false; };
  }, [worldId, locale, world, nodes]);

  const displayNodes = translatedNodes.length ? translatedNodes : nodes;
  const displayWorld = translatedWorld ?? world;
  const activeNode = displayNodes.find((node) => node.id === activeNodeId) ?? null;
  useEffect(() => {
    if (!activeNode || (!activeNode.is_completed && !endingInfo(activeNode))) return;
    setShowEnding(true);
    try {
      rememberEndingCard(activeNode.id);
    } catch (caught) {
      console.error("[play] Failed to save ending to local collection:", caught);
      setError(t("game.collectionSaveError"));
    }
  }, [activeNode?.id, activeNode?.is_completed, t]);
  const branchNodes = useMemo(() => {
    if (!activeNode) return [];
    const chain: NodeRow[] = [];
    const byId = new Map(displayNodes.map((node) => [node.id, node]));
    let current: NodeRow | null = activeNode;
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      chain.push(current);
      current = current.parent_id ? byId.get(current.parent_id) ?? null : null;
    }
    return chain.reverse();
  }, [activeNode, displayNodes]);

  const stats = useMemo(() => numberStats(activeNode?.stats), [activeNode]);

  const cards = cardArray(activeNode?.next_cards);
  const meme = activeNode?.meme_data && typeof activeNode.meme_data === "object"
    ? activeNode.meme_data as { meme_id?: string; caption?: string }
    : null;
  const narrative = activeNode?.narrative ?? world?.premise ?? "";
  const sourceActiveNode = nodes.find((node) => node.id === activeNodeId) ?? null;
  const ending = endingInfo(activeNode, sourceActiveNode);
  const isEnding = !!activeNode?.is_completed || !!ending;
  const worldTrait = displayWorld ? worldTraits(displayWorld) : { genre: "", tone: "" };
  const genreLabel = localizedWorldTrait(worldTrait.genre, t);
  const toneLabel = localizedWorldTrait(worldTrait.tone, t);

  async function takeTurn(action: string) {
    const text = action.trim();
    if (!text || generating) return;
    setGenerating(true);
    setError("");
    try {
      const response = await fetch("/api/turn", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ world_id: worldId, parent_id: activeNodeId, action_taken: text, language: locale }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.node) throw new Error(t("game.turnError"));
      const node = payload.node as NodeRow;
      setNodes((current) => [...current.filter((item) => item.id !== node.id), node]);
      setActiveNodeId(node.id);
      setFreeAction("");
    } catch (caught) {
      console.error("[play] Failed to generate turn:", caught);
      setError(t("game.turnError"));
    } finally {
      setGenerating(false);
    }
  }

  function selectNode(nodeId: string) {
    setActiveNodeId(nodeId || null);
  }

  async function forkAtNode(nodeId: string) {
    if (forkingNodeId) return;
    setForkingNodeId(nodeId);
    setError("");
    try {
      const response = await fetch("/api/worlds/fork", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ world_id: worldId, node_id: nodeId, language: locale }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || typeof payload?.world_id !== "string") {
        throw new Error(t("game.forkError"));
      }
      try {
        rememberCreatedWorldId(payload.world_id);
      } catch (caught) {
        console.error("[play] Fork created but could not be saved to local worlds:", caught);
        setError(t("game.forkSaveError"));
      }
      router.push(`/play/${encodeURIComponent(payload.world_id)}`);
    } catch (caught) {
      console.error("[play] Failed to create timeline fork:", caught);
      setError(t("game.forkError"));
    } finally {
      setForkingNodeId(null);
    }
  }

  async function finalizeBranch() {
    if (!world || !activeNode || finalizing) return;
    setFinalizing(true);
    setError("");
    const summary = ending?.summary || activeNode.narrative || world.premise;
    const quote = ending?.quote || meme?.caption || activeNode.action_taken || activeNode.narrative || world.premise;
    const title = ending?.title || t("game.defaultEndingTitle");
    const rarity: EndingRarity = ending?.rarity ?? classifyEndingRarity(stats, !!ending?.collapseReason.length);
    try {
      const supabase = getSupabaseClient();
      const { data, error: updateError } = await supabase
        .from("timeline_nodes")
        .update({
          is_completed: true,
          ending_data: {
            ending_summary: summary,
            ending_title: title,
            ending_quote: quote,
            paradox_reason: ending?.paradoxReason ?? "",
            rarity,
            collapse_reason: ending?.collapseReason ?? [],
          },
        })
        .eq("id", activeNode.id)
        .select("id,world_id,parent_id,turn_number,action_taken,narrative,stats,is_paradox,meme_data,next_cards,is_completed,ending_data,created_at")
        .single();
      if (updateError) throw new Error(t("game.saveEndingError"));
      setNodes((current) => current.map((node) => node.id === activeNode.id ? data as NodeRow : node));
      setShowEnding(true);
      try {
        rememberEndingCard(activeNode.id);
      } catch (caught) {
        console.error("[play] Ending saved but could not update local collection:", caught);
        setError(t("game.collectionSaveError"));
      }
    } catch (caught) {
      console.error("[play] Failed to save ending:", caught);
      setError(t("game.saveEndingError"));
    } finally {
      setFinalizing(false);
    }
  }

  if (loading) return <div className="game-loading"><span className="spin" /> {t("game.loading")}</div>;
  if (!world) return <div className="err">{error || t("game.worldNotFound")}</div>;

  const toneNames = new Set([
    "whimsical", "dark", "hopeful", "grim", "gritty",
    "fantasy", "science fiction", "horror", "dystopian", "mystery", "realistic", "surreal",
  ]);
  const isValidLockedRule = (value: unknown): value is string => {
    if (typeof value !== "string") return false;
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (toneNames.has(trimmed.toLowerCase())) return false;
    if (/^(tone|giọng điệu)\s*[:=]/i.test(trimmed)) return false;
    if (/^(genre|thể loại)\s*[:=]/i.test(trimmed)) return false;
    return true;
  };
  const sourceWorld = displayWorld ?? world;
  const rules = (sourceWorld?.locked_rules !== undefined
    ? rulesArray(sourceWorld.locked_rules)
    : rulesArray(sourceWorld?.rules)
  ).filter(isValidLockedRule);
  const chaosClass = stats.chaos >= 70 ? " chaos-high" : stats.chaos >= 45 ? " chaos-mid" : "";
  const statValues = [
    ["order", t("game.order"), stats.order],
    ["trust", t("game.trust"), stats.trust],
    ["chaos", t("game.chaos"), stats.chaos],
  ] as const;
  const dangerMetrics = statValues.filter(([, , value]) => value <= 20 || value >= 80);
  const isDangerZone = dangerMetrics.length > 0;
  const rootNode = displayNodes.find((node) => node.turn_number === 1 && node.parent_id === null) ?? null;
  const endingCard: EndingCardData | null = isEnding
    ? {
        id: activeNode?.id ?? world.id,
        worldTitle: displayWorld?.title ?? world.title,
        immutableRule: immutableRule(world),
        turns: branchNodes.length,
        stats,
        rarity: ending?.rarity ?? classifyEndingRarity(stats, !!ending?.collapseReason.length),
        title: ending?.title || t("game.defaultEndingTitle"),
        quote: ending?.quote || meme?.caption || activeNode?.action_taken || narrative,
        summary: ending?.summary || narrative,
      }
    : null;

  return (
    <div className={`game-shell${chaosClass}`}>
      <aside className="game-world">
        <ContextualCover
          title={displayWorld?.title ?? world.title}
          description={displayWorld?.premise ?? world.premise}
          premise={world.premise}
          genre={genreLabel}
          tone={toneLabel}
          existingUrl={world.cover_image_url}
          id={world.id}
          className="game-cover"
        >
          <div className="game-cover-noise" />
          <span className="game-cover-tag">{t("game.worldCode", { code: world.id.slice(0, 8).toUpperCase() })}</span>
          <h1>{displayWorld?.title ?? world.title}</h1>
        </ContextualCover>

        <section className="rules-lock">
          <div className="rules-title"><span aria-hidden="true">{t("game.lock")}</span> {t("game.originalRules")}</div>
          {(genreLabel || toneLabel) && (
            <div className="world-traits">
              {genreLabel && <span>{genreLabel}</span>}
              {toneLabel && <span>{toneLabel}</span>}
            </div>
          )}
          {rules.length ? rules.map((rule, index) => (
            <p key={`${rule}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b> {rule}</p>
          )) : <p><b>01</b> {displayWorld?.what_if_question?.trim() || displayWorld?.premise || world.premise}</p>}
        </section>

        <section className="game-stats" aria-label={t("game.statsLabel")}>
          {([
            [t("game.order"), stats.order, "#68e4ee"],
            [t("game.trust"), stats.trust, "#34d399"],
            [t("game.chaos"), stats.chaos, "#fb7185"],
          ] as const).map(([label, value, color]) => (
            <div className="game-stat" key={label}>
              <div><span>{label}</span><strong>{value}</strong></div>
              <div className="game-stat-track"><span style={{ width: `${value}%`, background: color }} /></div>
            </div>
          ))}
        </section>
      </aside>

      <section className="game-story">
        <header className="story-heading">
          <span>{t("game.turnLabel", { n: activeNode?.turn_number ?? 0 })}</span>
          {activeNode?.is_paradox && <b className="paradox-tag">{t("game.paradox")}</b>}
        </header>
        {isDangerZone && (
          <div className="danger-alert" role="status">
            <strong><span aria-hidden="true">!</span> {t("game.dangerZone")}</strong>
            <div>
              {dangerMetrics.map(([metric, label, value]) => (
                <span key={metric}>{label}: {value}</span>
              ))}
            </div>
          </div>
        )}
        <article className="story-panel">
          {activeNode?.action_taken && <p className="action-taken">{t("game.action", { text: activeNode.action_taken })}</p>}
          <p className="narrative">{narrative}</p>
          {!!ending?.collapseReason.length && (
            <div className="collapse-reason" role="alert">
              {ending.collapseReason.map((cause, index) => (
                <p key={`${cause.metric}-${cause.boundary}-${index}`}>
                  {t("game.collapseReason", {
                    metric: t(`game.${cause.metric}`),
                    boundary: t(`game.boundary.${cause.boundary}`),
                    value: cause.value,
                  })}
                </p>
              ))}
            </div>
          )}
          {meme?.caption && (
            <div className="meme-panel">
              <span>{t("game.memeLabel")}</span>
              <b>{meme.caption}</b>
            </div>
          )}
        </article>

        <section className="interventions">
          <h2>{t("game.interventions")}</h2>
          {isEnding ? (
            <p className="ending-finished">{ending?.summary || narrative}</p>
          ) : (
            <>
              {cards.length ? (
                <div className="intervention-grid grid-cols-1 md:grid-cols-3 items-stretch">
                  {cards.map((card, index) => (
                    <button className="intervention-card h-full flex flex-col justify-start items-start text-left" type="button" key={card.id} onClick={() => takeTurn(`${card.title}: ${card.description}`)} disabled={generating}>
                      <span>{t("game.choiceLabel", { n: String(index + 1).padStart(2, "0") })}</span>
                      <b className="min-h-[3.2rem]">{card.title}</b>
                      <p>{card.description}</p>
                      <small className={`risk-tag risk-${card.risk ?? "medium"}`}>{t(`game.risk.${card.risk ?? "medium"}`)}</small>
                    </button>
                  ))}
                </div>
              ) : <p className="hint">{t("game.freeActionHint")}</p>}
              {generating && <div className="turn-loading" role="status"><span className="spin" /> {t("game.simulating")}</div>}
              <div className="free-action">
                <textarea
                  value={freeAction}
                  onChange={(event) => setFreeAction(event.target.value)}
                  placeholder={t("game.actionPlaceholder")}
                  rows={3}
                />
                <button className="btn p" type="button" onClick={() => takeTurn(freeAction)} disabled={generating || !freeAction.trim()}>
                  {generating ? t("game.generating") : t("game.execute")}
                </button>
              </div>
              {activeNode && (
                <button className="btn ending-finalize" type="button" onClick={() => void finalizeBranch()} disabled={generating || finalizing}>
                  {finalizing ? t("game.finalizing") : t("game.finalize")}
                </button>
              )}
            </>
          )}
          {error && <div className="err">{error}</div>}
        </section>
      </section>

      <aside className="timeline-column">
        <h2>{t("game.timeline")}</h2>
        <div className="timeline-track">
          <span className="timeline-line" aria-hidden="true" />
          {rootNode && (
            <div className="timeline-entry">
              <button
                type="button"
                className={`timeline-node root-node${activeNodeId === rootNode.id ? " active" : ""}`}
                onClick={() => selectNode(rootNode.id)}
              >
                <span className="timeline-dot" aria-hidden="true" />
                <span>{t("game.rootTag")}</span>
                <b>{displayWorld?.title ?? world.title}</b>
              </button>
              <button className="timeline-fork" type="button" onClick={() => void forkAtNode(rootNode.id)} disabled={!!forkingNodeId}>
                {forkingNodeId === rootNode.id ? t("game.forking") : t("game.forkFromPoint")}
              </button>
            </div>
          )}
          {displayNodes.filter((node) => node.parent_id !== null && node.turn_number > 1).map((node) => (
            <div className="timeline-entry" key={node.id}>
              <button
                type="button"
                className={`timeline-node turn-${node.turn_number}${activeNodeId === node.id ? " active" : ""}`}
                onClick={() => selectNode(node.id)}
                title={node.narrative ?? node.action_taken ?? t("game.turnLabel", { n: node.turn_number })}
              >
                <span className="timeline-dot" aria-hidden="true" />
                <span>{t("game.turnLabel", { n: node.turn_number })}{node.is_completed ? ` · ${t("game.endingStatus")}` : node.is_paradox ? ` · ${t("game.paradox")}` : ""}</span>
                <b className="break-words line-clamp-2">{shortTimelineTitle(node) || t("game.newTurn")}</b>
              </button>
              <button className="timeline-fork" type="button" onClick={() => void forkAtNode(node.id)} disabled={!!forkingNodeId}>
                {forkingNodeId === node.id ? t("game.forking") : t("game.forkFromPoint")}
              </button>
            </div>
          ))}
        </div>
        {!nodes.length && <p className="hint">{t("game.noBranches")}</p>}
      </aside>
      {showEnding && endingCard && (
        <div className="ending-overlay" role="dialog" aria-modal="true" aria-label={t("ending.overlayLabel")}>
          <button className="ending-close" type="button" onClick={() => setShowEnding(false)} aria-label={t("ending.closeLabel")}>×</button>
          <EndingCard
            card={endingCard}
            onFork={activeNode ? () => void forkAtNode(activeNode.id) : undefined}
            forking={activeNode ? forkingNodeId === activeNode.id : false}
          />
        </div>
      )}
    </div>
  );
}
