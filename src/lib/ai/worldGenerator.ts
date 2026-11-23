import { WorldContentSchema, slug, type WorldContent } from "../domain/schema";
import type { WorldInput } from "../domain/demoWorld";
import { AIError, type AIProvider } from "./provider";
import { extractJson } from "./json";
import { looksLike } from "../i18n/detect";
import { DEFAULT_LOCALE, LOCALE_PROMPT_NAMES, type Locale } from "../i18n/locales";
import { buildWorldPrompt, repairNote } from "./prompts";

export interface GenerateOptions { maxAttempts?: number; timeoutMs?: number; temperature?: number }
export interface GenerateOutput { content: WorldContent; attempts: number; model: string }

const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []);
const jaccard = (a: Set<string>, b: Set<string>) => { const i = [...a].filter((x) => b.has(x)).length; return i / Math.max(1, a.size + b.size - i); };

/** Fixes mechanical fields the model should not be trusted with. */
function prepare(raw: unknown, input: WorldInput): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r: Record<string, unknown> = { ...(raw as Record<string, unknown>), category: input.genre };
  if (Array.isArray(r.characters)) {
    const used = new Set<string>();
    r.characters = (r.characters as unknown[]).map((c) => {
      if (!c || typeof c !== "object" || typeof (c as { name?: unknown }).name !== "string") return c;
      let id = slug((c as { name: string }).name), i = 2;
      while (used.has(id)) id = `${slug((c as { name: string }).name)}-${i++}`;
      used.add(id);
      return { ...c, id, relationships: Array.isArray((c as { relationships?: unknown }).relationships) ? (c as { relationships: unknown[] }).relationships : [] };
    });
  }
  return r;
}

function semanticIssues(w: WorldContent, language: Locale, check: boolean): string[] {
  const issues: string[] = [];
  if (check && !looksLike([w.description, w.premise, w.coreConcept, w.society, w.geography, w.technology].join(" "), language))
    issues.push(`the text must be written in ${LOCALE_PROMPT_NAMES[language]}`);
  const c = w.firstEvent.choices;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++)
    if (jaccard(words(c[i].consequence), words(c[j].consequence)) > 0.6) issues.push(`choices ${c[i].id} and ${c[j].id} have near-identical consequences; make them lead to different futures`);
  return issues;
}

/** Drops relationship references to characters that do not exist. */
function normalize(w: WorldContent): WorldContent {
  const names = new Set(w.characters.map((c) => c.name.toLowerCase()));
  return { ...w, characters: w.characters.map((c) => ({ ...c, relationships: c.relationships.filter((r) => names.has(r.with.toLowerCase()) && r.with.toLowerCase() !== c.name.toLowerCase()) })) };
}

export async function generateWorld(provider: AIProvider, input: WorldInput, opts: GenerateOptions = {}): Promise<GenerateOutput> {
  const maxAttempts = opts.maxAttempts ?? 2, timeoutMs = opts.timeoutMs ?? 60_000;
  const { system, user } = buildWorldPrompt(input);
  let note = "", lastIssues: string[] = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    let text: string, model: string;
    try {
      ({ text, model } = await provider.generate({ system, user: user + note, temperature: opts.temperature ?? 0.9, signal: ac.signal }));
    } finally { clearTimeout(timer); }
    try {
      const parsed = WorldContentSchema.safeParse(prepare(extractJson(text), input));
      if (!parsed.success) {
        lastIssues = parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
      } else {
        const sem = semanticIssues(parsed.data, input.language ?? DEFAULT_LOCALE, provider.mode === "ai");
        if (!sem.length) return { content: normalize(parsed.data), attempts: attempt, model };
        lastIssues = sem;
      }
    } catch (e) {
      lastIssues = [`reply was not valid JSON (${e instanceof Error ? e.message : "parse error"})`];
    }
    note = repairNote(lastIssues);
  }
  throw new AIError("INVALID_OUTPUT", "The AI returned a world that failed validation. Please retry.", true, 502, lastIssues.join("; "));
}
