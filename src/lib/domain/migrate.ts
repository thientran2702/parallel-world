import { AppStateSchema, EVENT_KINDS, slug, type AppState, type Character, type Decision, type Timeline, type TimelineEvent, type World } from "./schema";
import { emptyState, normalizeAppState } from "./state";
import { veritasWorld } from "./veritas";
import { initialSimulation, defaultTimelineSimulation, advanceSimulation } from "./simulation";

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const arr = (x: unknown): any[] => (Array.isArray(x) ? x : []);

function migrateDecision(d: R | null | undefined): Decision | null {
  if (!d) return null;
  return { title: d.title, text: d.text, choices: arr(d.choices).map((c) => ({ id: c.id, title: c.t, description: c.d, consequence: c.d })) } as Decision;
}

function migrateWorld(w: R): World {
  if (w.id === "w-veritas") {
    // Re-hydrate the flagship world from its typed seed so VERITAS keeps stable character ids; keep the user's counters.
    return { ...veritasWorld(w.created ?? 0), explorers: w.explorers ?? 0, forks: w.forks ?? 0 };
  }
  const used = new Set<string>();
  const characters: Character[] = arr(w.chars).map((c) => {
    let id = slug(c.n), i = 2;
    while (used.has(id)) id = `${slug(c.n)}-${i++}`;
    used.add(id);
    return { id, name: c.n, role: c.role, personality: c.pers, goals: [c.goal], secrets: [c.secret], mood: c.mood, relationships: c.rel ? [{ with: "Others", nature: c.rel }] : [] };
  });
  const history = arr(w.history).map(([era, text]) => ({ era, text }));
  return {
    ...initialSimulation({ id: w.id, name: w.name, premise: w.premise, description: w.desc, society: w.society, category: w.cat, language: "en" }),
    id: w.id, language: "en", question: w.q ?? w.premise, hue: w.hue ?? 0, tones: arr(w.tones), creator: w.creator ?? "You", createdAt: w.created ?? 0,
    explorers: w.explorers ?? 0, forks: w.forks ?? 0, seedLikes: w.seedLike ?? 0, source: { mode: "migrated" },
    name: w.name, description: w.desc, category: w.cat, premise: w.premise, coreConcept: w.premise,
    rules: arr(w.rules), history, geography: w.geo, society: w.society, technology: w.tech, characters,
    locations: arr(w.locs).map(([name, description]) => ({ name, description })),
    conflicts: [
      { title: "Adopters versus skeptics", description: history[1]?.text ?? "Two camps disagree about the change." },
      { title: "Institutions versus individuals", description: history[2]?.text ?? "Old rules strain under the new reality." },
    ],
    firstEvent: migrateDecision(w.first) as Decision,
  };
}

export type MigrationResult = { ok: true; state: AppState } | { ok: false; error: string };

/** Converts a Phase 1.x `pw-v1` localStorage object into a Phase 2 AppState. Does not mutate the input. */
export function migrateV1(raw: unknown): MigrationResult {
  try {
    const old = raw as R;
    if (!old || !Array.isArray(old.worlds) || !Array.isArray(old.tls)) return { ok: false, error: "not a pw-v1 state" };
    const worlds = old.worlds.map(migrateWorld);
    const byId = new Map<string, R>(old.tls.map((t: R) => [t.id, t]));
    const originOf = (tl: R, i: number): string => (tl.parent && i < tl.inh ? originOf(byId.get(tl.parent)!, i) : tl.id);
    const timelines: Timeline[] = old.tls.map((tl: R): Timeline => {
      const w = worlds.find((x: World) => x.id === tl.worldId)!;
      const parent = tl.parent ? byId.get(tl.parent) : undefined;
      const events: TimelineEvent[] = arr(tl.events).map((e, i) => ({
        id: `${tl.id}-e${i}`, kind: (EVENT_KINDS as readonly string[]).includes(e.k) ? e.k : "event", title: e.t, text: e.x, originTimelineId: originOf(tl, i),
      }));
      let pending = migrateDecision(tl.pending);
      if (!parent && w.id === "w-veritas") pending = w.firstEvent;
      let branchPoint: Timeline["branchPoint"] = null;
      if (parent) {
        const choiceTitle = String(arr(tl.events)[tl.inh]?.t ?? "").replace(/^Choice: /, "");
        const found = arr(parent.pending?.choices).find((c) => c.t === choiceTitle);
        branchPoint = { parentEventCount: tl.inh, decisionTitle: parent.pending?.title ?? "Decision", choiceId: found?.id ?? "A", choiceTitle: choiceTitle || "Unknown" };
      }
      return {
        id: tl.id, worldId: tl.worldId, parentId: tl.parent ?? null, label: tl.label, createdAt: tl.created ?? 0, branchPoint, events, pending,
        characterStates: Object.fromEntries(w.characters.map((c) => [c.id, { mood: c.mood, notes: [] }])),
        ...defaultTimelineSimulation(w, w.language),
      };
    });
    const enrichedTimelines = timelines.map((tl) => {
      if (!tl.parentId) return tl;
      const parentTimeline = timelines.find((candidate) => candidate.id === tl.parentId);
      const world = worlds.find((candidate) => candidate.id === tl.worldId)!;
      const choice = parentTimeline?.pending?.choices.find((candidate) => candidate.id === tl.branchPoint?.choiceId);
      return parentTimeline && choice ? { ...tl, ...advanceSimulation(parentTimeline, choice, { language: world.language, depth: parentTimeline.events.filter((e) => e.kind === "choice").length, eventText: tl.events.slice(tl.branchPoint?.parentEventCount ?? 0).map((e) => e.text).join(" ") }) } : tl;
    });
    const bool = (m: R | undefined) => Object.fromEntries(Object.entries(m ?? {}).map(([k, v]) => [k, !!v]));
    const state: AppState = {
      ...emptyState(), worlds, timelines: enrichedTimelines, likes: bool(old.likes), follows: bool(old.follows), explored: bool(old.explored),
      comments: old.comments ?? {}, active: old.active ?? {},
      mine: Object.fromEntries(Object.entries((old.mine ?? {}) as R).map(([k, v]) => [k, { ...(v?.created ? { created: true } : {}), ...(v?.forked ? { forked: true } : {}) }])),
    };
    const normalized = normalizeAppState(state);
    const parsed = normalized ? AppStateSchema.safeParse(normalized) : AppStateSchema.safeParse(state);
    return parsed.success ? { ok: true, state: parsed.data } : { ok: false, error: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "unknown migration error" };
  }
}
