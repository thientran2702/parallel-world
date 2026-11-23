import { demoWorldContent } from "../src/lib/domain/demoWorld";
import type { WorldContent } from "../src/lib/domain/schema";
import type { AIProvider, FetchLike } from "../src/lib/ai/provider";

export function deepFreeze<T>(o: T): T {
  if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o as object).forEach(deepFreeze); }
  return o;
}
export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
export const sampleWorld = (q = "What if rivers ran uphill?"): WorldContent => demoWorldContent({ question: q, genre: "Fantasy", tones: ["Dark"] });

/** A provider that replies with scripted texts, one per call. */
export function scripted(texts: (string | Error)[]): AIProvider & { calls: { system: string; user: string }[] } {
  const calls: { system: string; user: string }[] = [];
  let i = 0;
  return {
    name: "fake", model: "fake-1", mode: "ai", calls,
    async generate(req) { calls.push({ system: req.system, user: req.user }); const t = texts[Math.min(i++, texts.length - 1)]; if (t instanceof Error) throw t; return { text: t, model: "fake-1" }; },
  };
}

export type Call = { url: string; headers: Record<string, string>; body: any; signal?: AbortSignal };
/** Mock fetch recording calls; `replies` are consumed in order (last one repeats). */
export function mockFetch(replies: ({ status: number; body: unknown } | "network" | "hang")[]): FetchLike & { calls: Call[] } {
  const calls: Call[] = []; let i = 0;
  const f = (async (url: string, init: { headers: Record<string, string>; body: string; signal?: AbortSignal }) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body), signal: init.signal });
    const r = replies[Math.min(i++, replies.length - 1)];
    if (r === "network") throw new Error("ECONNRESET");
    if (r === "hang") return new Promise((_, rej) => init.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" }))));
    return { ok: r.status >= 200 && r.status < 300, status: r.status, text: async () => (typeof r.body === "string" ? r.body : JSON.stringify(r.body)) };
  }) as unknown as FetchLike & { calls: Call[] };
  f.calls = calls;
  return f;
}
export const openaiReply = (content: string) => ({ status: 200, body: { choices: [{ message: { content } }] } });
export const anthropicReply = (text: string) => ({ status: 200, body: { content: [{ type: "text", text }] } });
