import { z } from "zod";
import { LOCALES } from "../i18n/locales";

export const CATEGORIES = ["Fantasy", "Science Fiction", "Horror", "Dystopian", "Mystery", "Realistic", "Surreal"] as const;
export const TONES = ["Dark", "Whimsical", "Hopeful", "Gritty"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Tone = (typeof TONES)[number];

const s = (max: number, min = 1) => z.string().trim().min(min).max(max);
export const SurvivalMetricsSchema = z.object({ order: z.number().int().min(0).max(100), freedom: z.number().int().min(0).max(100), trust: z.number().int().min(0).max(100), chaos: z.number().int().min(0).max(100) });
const defaultMetrics = () => ({ order: 50, freedom: 50, trust: 50, chaos: 30 });
const defaultNews = () => ["Institutions begin adapting to the world's defining rule.", "Communities report the first unexpected social consequences."];


export const ChoiceSchema = z.object({
  id: z.enum(["A", "B", "C"]),
  title: s(80),
  description: s(300),
  /** Short preview of what this choice leads to. Used by the future AI Fork Engine as a seed. */
  consequence: s(400),
});

export const DecisionSchema = z
  .object({ title: s(120), text: s(700), choices: z.array(ChoiceSchema).length(3) })
  .superRefine((d, ctx) => {
    const ids = new Set(d.choices.map((c) => c.id));
    const titles = new Set(d.choices.map((c) => c.title.toLowerCase()));
    if (ids.size !== 3) ctx.addIssue({ code: "custom", message: "choices must use ids A, B and C once each" });
    if (titles.size !== 3) ctx.addIssue({ code: "custom", message: "choice titles must be distinct" });
  });

export const CharacterSchema = z.object({
  id: s(40),
  name: s(80),
  role: s(120),
  personality: s(400),
  goals: z.array(s(300)).min(1).max(4),
  secrets: z.array(s(300)).min(1).max(3),
  mood: s(80),
  relationships: z.array(z.object({ with: s(80), nature: s(250) })).max(6),
});

const WorldBase = z.object({
  name: s(60),
  description: s(300),
  category: z.enum(CATEGORIES),
  premise: s(300),
  coreConcept: s(700),
  rules: z.array(s(300)).min(4).max(8),
  history: z.array(z.object({ era: s(40), text: s(500) })).min(3).max(8),
  geography: s(800),
  society: s(800),
  technology: s(800),
  characters: z.array(CharacterSchema).min(3).max(6),
  locations: z.array(z.object({ name: s(80), description: s(400) })).min(3).max(6),
  conflicts: z.array(z.object({ title: s(100), description: s(500) })).min(2).max(5),
  firstEvent: DecisionSchema,
});

function uniqueCharacters(w: { characters: { id: string; name: string }[] }, ctx: z.RefinementCtx) {
  if (new Set(w.characters.map((c) => c.id)).size !== w.characters.length)
    ctx.addIssue({ code: "custom", message: "character ids must be unique" });
  if (new Set(w.characters.map((c) => c.name.toLowerCase())).size !== w.characters.length)
    ctx.addIssue({ code: "custom", message: "character names must be unique" });
}

/** What the AI (or demo generator) must return. */
export const WorldContentSchema = WorldBase.superRefine(uniqueCharacters);

export const WorldSchema = WorldBase.extend({
  id: s(60),
  question: s(300),
  /** Language the world content is written in. Independent of the UI language. */
  language: z.enum(LOCALES).default("en"),
  hue: z.number().min(0).max(360),
  tones: z.array(z.string()).max(4),
  creator: s(60),
  createdAt: z.number(),
  explorers: z.number().int().min(0),
  forks: z.number().int().min(0),
  seedLikes: z.number().int().min(0).default(0),
  source: z.object({ mode: z.enum(["ai", "demo", "seed", "migrated"]), provider: s(40).optional(), model: s(80).optional() }),
  metrics: SurvivalMetricsSchema.default(defaultMetrics()),
  veritasDeviation: z.number().int().min(0).max(100).default(0),
  butterflyNews: z.array(s(500)).min(2).max(3).default(defaultNews),
}).superRefine(uniqueCharacters);

export const EVENT_KINDS = ["fact", "event", "choice", "consequence", "society", "reaction", "conflict", "mystery", "hypothesis"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const TimelineEventSchema = z.object({
  id: s(80),
  kind: z.enum(EVENT_KINDS),
  title: s(200),
  text: s(1200),
  /** The timeline that created this event. Events whose origin differs from the owning timeline are inherited history. */
  originTimelineId: s(80),
});

export const BranchPointSchema = z.object({
  parentEventCount: z.number().int().min(0),
  decisionTitle: s(200),
  choiceId: z.enum(["A", "B", "C"]),
  choiceTitle: s(100),
});

export const TimelineSchema = z.object({
  id: s(80),
  worldId: s(60),
  parentId: s(80).nullable(),
  label: s(160),
  createdAt: z.number(),
  branchPoint: BranchPointSchema.nullable(),
  events: z.array(TimelineEventSchema),
  pending: DecisionSchema.nullable(),
  /** Timeline-specific character state, keyed by character id. */
  characterStates: z.record(z.object({ mood: s(80), notes: z.array(s(400)) })),
  metrics: SurvivalMetricsSchema.default(defaultMetrics()),
  veritasDeviation: z.number().int().min(0).max(100).default(0),
  butterflyNews: z.array(s(500)).min(2).max(3).default(defaultNews),
});

export const AppStateSchema = z.object({
  version: z.literal(2),
  worlds: z.array(WorldSchema),
  timelines: z.array(TimelineSchema),
  likes: z.record(z.boolean()),
  comments: z.record(z.array(z.string())),
  follows: z.record(z.boolean()),
  explored: z.record(z.boolean()),
  mine: z.record(z.object({ created: z.boolean().optional(), forked: z.boolean().optional() })),
  active: z.record(z.string()),
});

export type Choice = z.infer<typeof ChoiceSchema>;
export type Decision = z.infer<typeof DecisionSchema>;
export type Character = z.infer<typeof CharacterSchema>;
export type WorldContent = z.infer<typeof WorldContentSchema>;
export type World = z.infer<typeof WorldSchema>;
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type BranchPoint = z.infer<typeof BranchPointSchema>;
export type Timeline = z.infer<typeof TimelineSchema>;
export type AppState = z.infer<typeof AppStateSchema>;
export type WorldSource = World["source"];

/** Stable id from a name. Works for any script: Latin names are transliterated, others fall back to a short hash. */
export function slug(s: string): string {
  const latin = s.toLowerCase().replace(/đ/g, "d").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  return latin || "c-" + [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
}
