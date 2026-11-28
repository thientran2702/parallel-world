import { DomainError } from "./errors";
import type { AppState, Choice, Decision, EventKind, Timeline, TimelineEvent, World } from "./schema";
import { FORK, fill } from "../i18n/content/fork";
import { FORK_TEMPLATES } from "./forkTemplates";
import { advanceSimulation, defaultTimelineSimulation } from "./simulation";

/** Content produced for a fork. Phase 2.0 produces it from templates; the AI Fork Engine will produce the same shape. */
export interface ForkContent {
  label: string;
  events: { kind: EventKind; title: string; text: string }[];
  next: Decision | null;
  characterUpdates: Record<string, { mood?: string; note?: string }>;
}
export interface ForkContext { world: World; parent: Timeline; choice: Choice; depth: number }
/** Swap point for the AI Fork Engine (Phase 2.3). May be async. */
export type ForkContentProducer = (ctx: ForkContext) => ForkContent | Promise<ForkContent>;

export const inheritedEvents = (tl: Timeline): TimelineEvent[] => tl.events.filter((e) => e.originTimelineId !== tl.id);
export const uniqueEvents = (tl: Timeline): TimelineEvent[] => tl.events.filter((e) => e.originTimelineId === tl.id);
export const decisionDepth = (tl: Timeline): number => tl.events.filter((e) => e.kind === "choice").length;
export const worldTimelines = (s: AppState, worldId: string): Timeline[] => s.timelines.filter((t) => t.worldId === worldId);
export const originalOf = (s: AppState, worldId: string): Timeline | undefined => worldTimelines(s, worldId).find((t) => !t.parentId);
export function activeTimeline(s: AppState, worldId: string): Timeline | undefined {
  const all = worldTimelines(s, worldId);
  return all.find((t) => t.id === s.active[worldId]) ?? all.find((t) => !t.parentId) ?? all[0];
}

/** Builds a world's original timeline from its generated content. */
export function createOriginalTimeline(world: World, id: string, now: number): Timeline {
  const T = FORK[world.language];
  const ev = (i: string, kind: EventKind, title: string, text: string): TimelineEvent => ({ id: `${id}-e${i}`, kind, title, text, originTimelineId: id });
  const events = [
    ev("0", "fact", T.premiseEvent, world.premise),
    ...world.history.map((h, i) => ev(String(i + 1), "event", h.era, h.text)),
    ev("m", "mystery", T.unresolved, `${world.conflicts[0].title}: ${world.conflicts[0].description}`),
  ];
  const characterStates = Object.fromEntries(world.characters.map((c) => [c.id, { mood: c.mood, notes: [] as string[] }]));
  const simulation = defaultTimelineSimulation(world, world.language);
  return { id, worldId: world.id, parentId: null, label: "Original timeline", createdAt: now, branchPoint: null, events, pending: world.firstEvent, characterStates, ...simulation };
}

function uniqueLabel(all: Timeline[], parentId: string, base: string): string {
  const n = all.filter((t) => t.parentId === parentId && (t.label === base || t.label.startsWith(base + " ("))).length;
  return n ? `${base} (${n + 1})` : base;
}

/**
 * Pure fork. Returns a NEW state; the parent timeline, the original timeline and every other
 * existing object are left untouched (they are reused by reference, never mutated).
 */
export function applyFork(state: AppState, parentId: string, choiceId: Choice["id"], content: ForkContent, newId: string, now: number): { state: AppState; timeline: Timeline } {
  const parent = state.timelines.find((t) => t.id === parentId);
  if (!parent) throw new DomainError("NOT_FOUND", `Timeline ${parentId} not found`);
  if (!parent.pending) throw new DomainError("NO_DECISION", "This timeline has no open decision");
  const choice = parent.pending.choices.find((c) => c.id === choiceId);
  if (!choice) throw new DomainError("BAD_CHOICE", `Choice ${choiceId} does not exist`);
  const world = state.worlds.find((w) => w.id === parent.worldId);
  if (!world) throw new DomainError("NOT_FOUND", `World ${parent.worldId} not found`);

  const own: TimelineEvent[] = [
    { id: `${newId}-c`, kind: "choice", title: `${FORK[world.language].choicePrefix}${choice.title}`, text: choice.description, originTimelineId: newId },
    ...content.events.map((e, i) => ({ id: `${newId}-e${i}`, ...e, originTimelineId: newId })),
  ];
  const characterStates = Object.fromEntries(
    Object.entries(parent.characterStates).map(([id, st]) => {
      const u = content.characterUpdates[id];
      return [id, { mood: u?.mood ?? st.mood, notes: u?.note ? [...st.notes, u.note] : [...st.notes] }];
    }),
  );
  const timeline: Timeline = {
    id: newId, worldId: world.id, parentId: parent.id, createdAt: now,
    label: uniqueLabel(state.timelines, parent.id, content.label),
    branchPoint: { parentEventCount: parent.events.length, decisionTitle: parent.pending.title, choiceId, choiceTitle: choice.title },
    events: [...parent.events.map((e) => ({ ...e })), ...own],
    pending: content.next, characterStates,
    ...advanceSimulation(parent, choice, { language: world.language, depth: decisionDepth(parent), eventText: content.events.map((e) => `${e.title}: ${e.text}`).join(" ") }),
  };
  const next: AppState = {
    ...state,
    timelines: [...state.timelines, timeline],
    worlds: state.worlds.map((w) => (w.id === world.id ? { ...w, forks: w.forks + 1 } : w)),
    active: { ...state.active, [world.id]: newId },
    mine: { ...state.mine, [world.id]: { ...state.mine[world.id], forked: true } },
  };
  return { state: next, timeline };
}

/** Phase 2.0 fork content: hand-written for the built-in seed world, templated elsewhere. Replaced by the AI Fork Engine in Phase 2.3. */
export function buildTemplateFork({ world, choice, depth }: ForkContext): ForkContent {
  const t = world.id === "w-veritas" && world.language === "en" && depth === 0 ? FORK_TEMPLATES[choice.id] : undefined;
  if (t) {
    return {
      label: t.label,
      events: t.events.map((x, i) => ({ kind: (["consequence", "society", "reaction", "conflict"] as const)[i], title: ["Consequence", "Society", "Character reaction", "New conflict"][i], text: x })),
      next: t.next,
      characterUpdates: Object.fromEntries(Object.entries(t.moods).map(([id, mood]) => [id, { mood, note: `Moved to “${mood}” after “${t.label}”.` }])),
    };
  }
  const T = FORK[world.language];
  const chars = world.characters, c0 = chars[depth % chars.length], c1 = chars[(depth + 1) % chars.length];
  const n = T.next[depth % T.next.length];
  const kinds = ["consequence", "society", "reaction", "conflict"] as const;
  const texts = [
    fill(T.consequence, { choice: choice.title, desc: choice.description, cons: choice.consequence }),
    T.society[depth % T.society.length],
    fill(T.reaction, { c0: c0.name, c1: c1.name }),
    fill(T.conflict, { choice: choice.title }),
  ];
  return {
    label: choice.title,
    events: kinds.map((kind, i) => ({ kind, title: T.titles[i], text: texts[i] })),
    next: { title: n[0], text: n[1], choices: (["A", "B", "C"] as const).map((id, i) => ({ id, title: T.choices[i][0], description: T.choices[i][1], consequence: T.choices[i][2] })) },
    characterUpdates: { [c0.id]: { mood: T.moods[0], note: fill(T.notes[0], { choice: choice.title }) }, [c1.id]: { mood: T.moods[1], note: fill(T.notes[1], { choice: choice.title }) } },
  };
}
export const templateForkContent: ForkContentProducer = buildTemplateFork;
