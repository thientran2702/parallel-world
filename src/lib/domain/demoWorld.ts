import { DEMO, type DemoText } from "../i18n/content/demo";
import { DEFAULT_LOCALE, type Locale } from "../i18n/locales";
import { CATEGORIES, slug, type Category, type WorldContent } from "./schema";

export interface WorldInput { question: string; genre: Category; tones: string[]; language?: Locale }

const hashOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const STOP = /^(what|would|could|that|have|were|with|never|every|world|there|their|about|when|then)$/i;
const fill = (s: string, p: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * DEMO MODE ONLY. A template-based generator used when no AI provider is configured.
 * It writes in the requested world language, reuses the question's own words, but does not understand them.
 * Real worlds come from the AI provider.
 */
export function demoWorldContent({ question, genre, tones, language = DEFAULT_LOCALE }: WorldInput): WorldContent {
  const T: DemoText = DEMO[language] ?? DEMO[DEFAULT_LOCALE];
  const h = hashOf(question), pick = <A,>(a: A[], k = 0) => a[(h + k) % a.length];
  const tone = tones.length ? tones.map((t) => T.tone[t] ?? t).join(T.join) : T.measured;
  const g = T.genre[genre] ?? genre;
  const premise = question.replace(/[?？。.!！\s]+$/u, "").replace(T.prefix, "").trim();
  const P = { premise, tone, genre: g };
  const words = question.replace(/[^\p{L}\p{N}\s]/gu, "").split(/\s+/).filter((w) => w.length > 3 && !STOP.test(w));
  const key = ([...words].sort((a, b) => b.length - a.length)[0] ?? "Echo").toUpperCase();
  const names = [0, 1, 2, 3].map((i) => T.names[(h + i * 3) % T.names.length]);
  return {
    name: (T.keyed ? `${key} ${pick(T.cores)}` : pick(T.cores)).slice(0, 60),
    description: fill(T.description, P).slice(0, 300),
    category: CATEGORIES.includes(genre) ? genre : "Realistic",
    premise: (language === "en" || language === "vi" ? cap(premise) : premise).concat(T.end).slice(0, 300),
    coreConcept: fill(T.concept, P),
    rules: T.rules,
    history: T.history.map(([era, text]) => ({ era, text })),
    geography: T.geography, society: fill(T.society, P), technology: T.technology,
    characters: names.map((n, i) => ({
      id: slug(n), name: n, role: T.roles[i], personality: T.pers[i], goals: [T.goals[i]], secrets: [T.secrets[i]], mood: T.moods[i],
      relationships: [{ with: names[(i + 1) % 4], nature: T.rel[i] }],
    })),
    locations: T.locations.map(([name, description]) => ({ name, description })),
    conflicts: T.conflicts.map(([title, description]) => ({ title, description })),
    firstEvent: {
      title: T.event[0], text: fill(T.event[1], P).slice(0, 700),
      choices: T.choices.map(([title, description, consequence], i) => ({ id: (["A", "B", "C"] as const)[i], title, description, consequence })),
    },
  };
}
export const hueOf = (question: string) => hashOf(question) % 360;
