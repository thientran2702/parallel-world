import { WorldContentSchema, type Category, type WorldContent } from "../domain/schema";
import type { Locale } from "../i18n/locales";

export interface GenerateMeta { mode: "ai" | "demo"; provider: string; model: string; attempts: number }
export class ApiError extends Error {
  constructor(public code: string, message: string, public retryable: boolean) { super(message); }
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Calls the server route (the only place AI keys exist). Retries transient failures with backoff and re-validates the response. */
export async function requestWorld(input: { question: string; genre: Category; tones: string[]; language: Locale }, opts: { retries?: number; signal?: AbortSignal; fetchImpl?: typeof fetch } = {}): Promise<{ world: WorldContent; meta: GenerateMeta }> {
  const f = opts.fetchImpl ?? fetch, retries = opts.retries ?? 2;
  let last: ApiError = new ApiError("UNKNOWN", "Something went wrong.", true);
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await f("/api/worlds/generate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input), signal: opts.signal });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.world) {
        const parsed = WorldContentSchema.safeParse(data.world);
        if (!parsed.success) throw new ApiError("BAD_RESPONSE", "The server returned a world in an unexpected shape.", false);
        return { world: parsed.data, meta: data.meta };
      }
      last = new ApiError(data?.error?.code ?? "HTTP_" + res.status, data?.error?.message ?? "The server could not generate a world.", !!data?.error?.retryable);
    } catch (e) {
      if (e instanceof ApiError) last = e;
      else if (opts.signal?.aborted) throw new ApiError("ABORTED", "Cancelled.", false);
      else last = new ApiError("NETWORK", "Could not reach the server. Check your connection.", true);
    }
    if (!last.retryable || i === retries) break;
    await sleep(600 * 2 ** i);
  }
  throw last;
}

export async function fetchHealth(): Promise<{ mode: "ai" | "demo"; provider: string; configured: boolean } | null> {
  try { const r = await fetch("/api/health"); const j = await r.json(); return j.ai ?? null; } catch { return null; }
}
