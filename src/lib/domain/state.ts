import { isLocale, type Locale } from "../i18n/locales";
import { demoWorldContent, hueOf } from "./demoWorld";
import { AppStateSchema, type AppState, type Category, type World, type WorldContent, type WorldSource } from "./schema";
import { createOriginalTimeline } from "./timeline";
import { veritasWorld } from "./veritas";
import { advanceSimulation, defaultTimelineSimulation, initialSimulation, type SimulationSnapshot } from "./simulation";
import { buildTemplateFork, applyFork, decisionDepth } from "./timeline";

export const emptyState = (): AppState => ({ version: 2, worlds: [], timelines: [], likes: {}, comments: {}, follows: {}, explored: {}, mine: {}, active: {} });

export interface NewWorldMeta { id: string; language?: Locale; question: string; tones: string[]; creator: string; now: number; source: WorldSource }

/** Wraps validated generated content into a stored World. */
export function toWorld(content: WorldContent, m: NewWorldMeta): World {
  const language = m.language ?? "en";
  const simulation = initialSimulation({ id: m.id, name: content.name, premise: content.premise, description: content.description, society: content.society, category: content.category, language });
  return { ...content, ...simulation, id: m.id, language, question: m.question, hue: hueOf(m.question), tones: m.tones, creator: m.creator, createdAt: m.now, explorers: 1, forks: 0, seedLikes: 0, source: m.source };
}

/** Adds a world and its original timeline. Never touches existing worlds. */
export function addWorld(state: AppState, world: World, timelineId: string, now: number): AppState {
  return {
    ...state,
    worlds: [...state.worlds, world],
    timelines: [...state.timelines, createOriginalTimeline(world, timelineId, now)],
    mine: { ...state.mine, [world.id]: { created: true } },
    explored: { ...state.explored, [world.id]: true },
  };
}

const SAMPLES: [string, Category, number, number][] = [
  ["What if the moon had been a second sun?", "Science Fiction", 9400, 880],
  ["What if the dead stayed in their homes?", "Horror", 7600, 1310],
  ["What if every citizen’s score was public and permanent?", "Dystopian", 8800, 990],
  ["What if magic returned in 1969?", "Fantasy", 6100, 1540],
  ["What if a city mapped itself?", "Mystery", 4300, 420],
  ["What if dreams were shared property?", "Surreal", 5200, 760],
  ["What if nobody could sleep?", "Realistic", 3900, 310],
];
const CREATORS = ["Nova", "Juno", "Atlas", "Mei"];

export function seedState(now = Date.now(), language: Locale = "en"): AppState {
  let s = emptyState();
  const v = veritasWorld(now, language);
  s = { ...s, worlds: [v], timelines: [createOriginalTimeline(v, "t-veritas", now)] };
  SAMPLES.forEach(([question, genre, explorers, forks], i) => {
    const tones = [i % 2 ? "Dark" : "Whimsical"];
    const w: World = {
      ...toWorld(demoWorldContent({ question, genre, tones, language }), { id: `w-s${i}`, question, tones, creator: CREATORS[i % 4], now: now - i * 864e5, source: { mode: "seed" } }),
      explorers, forks, seedLikes: 200 + i * 90,
    };
    s = { ...s, worlds: [...s.worlds, w], timelines: [...s.timelines, createOriginalTimeline(w, `t-s${i}`, now)] };
  });
  return s;
}

export const toggle = (m: Record<string, boolean>, k: string) => ({ ...m, [k]: !m[k] });
export const likeWorld = (s: AppState, id: string): AppState => ({ ...s, likes: toggle(s.likes, id) });
export const followCreator = (s: AppState, name: string): AppState => ({ ...s, follows: toggle(s.follows, name) });
export const addComment = (s: AppState, id: string, text: string): AppState => ({ ...s, comments: { ...s.comments, [id]: [text, ...(s.comments[id] ?? [])] } });
export const setActive = (s: AppState, worldId: string, tlId: string): AppState => ({ ...s, active: { ...s.active, [worldId]: tlId } });
export function markExplored(s: AppState, id: string): AppState {
  if (s.explored[id]) return s;
  return { ...s, explored: { ...s.explored, [id]: true }, worlds: s.worlds.map((w) => (w.id === id ? { ...w, explorers: w.explorers + 1 } : w)) };
}
/** Adds simulation fields to legacy pw-v2 data before validation. Safe to run repeatedly. */
export function normalizeAppState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Record<string, any>;
  if (!Array.isArray(input.worlds) || !Array.isArray(input.timelines)) return null;
  const worlds = input.worlds.map((w: any) => {
    const sim = initialSimulation({ id: w.id, name: w.name ?? "Unknown", premise: w.premise ?? "", description: w.description ?? "", society: w.society ?? "", category: w.category, language: w.language ?? "en" });
    const name = w.id === "w-veritas"
      ? veritasWorld(w.createdAt ?? 0, isLocale(w.language) ? w.language : "en").name
      : w.name;
    return { ...w, name, metrics: w.metrics ?? sim.metrics, veritasDeviation: w.veritasDeviation ?? sim.veritasDeviation, butterflyNews: w.butterflyNews ?? sim.butterflyNews };
  });
  const worldById = new Map<string, any>(worlds.map((w: any) => [w.id, w]));
  const timelines: any[] = [];
  const timelineById = new Map<string, any>();
  for (const old of input.timelines) {
    const world = worldById.get(old.worldId);
    if (!world) { timelines.push(old); timelineById.set(old.id, old); continue; }
    const parent = old.parentId ? timelineById.get(old.parentId) : undefined;
    let sim: SimulationSnapshot;
    if (parent && old.branchPoint) {
      const choice = parent.pending?.choices?.find((c: any) => c.id === old.branchPoint.choiceId) ?? { id: old.branchPoint.choiceId, title: old.branchPoint.choiceTitle, description: "", consequence: "" };
      sim = advanceSimulation(parent, choice, { language: world.language ?? "en", depth: parent.events?.filter((e: any) => e.kind === "choice").length ?? 0, eventText: (old.events ?? []).slice(parent.events?.length ?? 0).map((e: any) => e.text).join(" ") });
    } else {
      sim = defaultTimelineSimulation(world, world.language ?? "en");
    }
    const next = { ...old, metrics: old.metrics ?? sim.metrics, veritasDeviation: old.veritasDeviation ?? sim.veritasDeviation, butterflyNews: old.butterflyNews ?? sim.butterflyNews };
    timelines.push(next); timelineById.set(next.id, next);
  }
  const parsed = AppStateSchema.safeParse({ ...input, worlds, timelines, version: 2 });
  return parsed.success ? parsed.data : null;
}

/** Rebuilds only the built-in seed world and its sample forks in the selected locale. User-created worlds are untouched. */
export function localizeVeritasState(state: AppState, language: Locale): AppState {
  const oldWorld = state.worlds.find((w) => w.id === "w-veritas");
  if (!oldWorld) return state;
  const localizedWorld = veritasWorld(oldWorld.createdAt, language);
  if (oldWorld.language === language && oldWorld.name === localizedWorld.name) return state;
  const world = { ...localizedWorld, explorers: oldWorld.explorers, forks: oldWorld.forks, seedLikes: oldWorld.seedLikes, creator: oldWorld.creator };
  const oldTimelines = state.timelines.filter((t) => t.worldId === world.id);
  const rootOld = oldTimelines.find((t) => !t.parentId);
  if (!rootOld) return { ...state, worlds: state.worlds.map((w) => w.id === world.id ? world : w) };
  let working: AppState = { ...state, worlds: state.worlds.map((w) => w.id === world.id ? world : w), timelines: [...state.timelines.filter((t) => t.worldId !== world.id), createOriginalTimeline(world, rootOld.id, rootOld.createdAt)] };
  for (const old of oldTimelines.filter((t) => t.parentId)) {
    const parent = working.timelines.find((t) => t.id === old.parentId);
    const choiceId = old.branchPoint?.choiceId;
    const choice = parent?.pending?.choices.find((c) => c.id === choiceId);
    if (!parent || !choice) continue;
    const content = buildTemplateFork({ world, parent, choice, depth: decisionDepth(parent) });
    const result = applyFork(working, parent.id, choice.id, content, old.id, old.createdAt);
    const localizedNews = advanceSimulation(parent, choice, { language, depth: decisionDepth(parent), eventText: content.events.map((e) => e.text).join(" ") }).butterflyNews;
    working = { ...result.state, timelines: result.state.timelines.map((t) => t.id === old.id ? { ...result.timeline, createdAt: old.createdAt, metrics: old.metrics, veritasDeviation: old.veritasDeviation, butterflyNews: localizedNews } : t) };
  }
  return { ...working, worlds: working.worlds.map((w) => w.id === world.id ? { ...w, explorers: oldWorld.explorers, forks: oldWorld.forks, seedLikes: oldWorld.seedLikes } : w), active: state.active };
}

export const validateState = (raw: unknown) => AppStateSchema.safeParse(raw);
export const likeCount = (s: AppState, w: World) => w.seedLikes + (s.likes[w.id] ? 1 : 0);
