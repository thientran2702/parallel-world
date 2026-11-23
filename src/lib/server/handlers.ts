import { z } from "zod";
import { CATEGORIES, TONES } from "../domain/schema";
import { LOCALES } from "../i18n/locales";
import { AIError } from "../ai/provider";
import type { FetchLike } from "../ai/provider";
import { createProvider, readAIConfig, resolveProviderName, type Env } from "../ai/config";
import { generateWorld } from "../ai/worldGenerator";
import type { RateLimiter } from "./rateLimit";

export interface HandlerDeps { env: Env; fetchImpl: FetchLike; limiter: RateLimiter; now?: () => number; log?: (msg: string) => void }

const MAX_BODY = 4096;
const BodySchema = z.object({
  question: z.string().transform((s) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim()).pipe(z.string().min(8, "Enter a question of at least 8 characters.").max(200, "Keep the question under 200 characters.")),
  genre: z.enum(CATEGORIES),
  tones: z.array(z.enum(TONES)).max(4).default([]),
  language: z.enum(LOCALES).default("en"),
});

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const fail = (status: number, code: string, message: string, retryable: boolean, headers?: Record<string, string>) => json(status, { error: { code, message, retryable } }, headers);
const clientKey = (req: Request) => (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local").slice(0, 64);

export function generateHandler(d: HandlerDeps) {
  return async (req: Request): Promise<Response> => {
    const now = d.now?.() ?? Date.now();
    const rl = d.limiter.check(clientKey(req), now);
    if (!rl.ok) return fail(429, "TOO_MANY_REQUESTS", `Too many requests. Try again in ${rl.retryAfterSec}s.`, true, { "retry-after": String(rl.retryAfterSec) });
    const raw = await req.text();
    if (raw.length > MAX_BODY) return fail(413, "BAD_REQUEST", "Request is too large.", false);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return fail(400, "BAD_REQUEST", "Request body must be JSON.", false); }
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.", false);
    const config = readAIConfig(d.env);
    try {
      const provider = createProvider(config, d.fetchImpl);
      const out = await generateWorld(provider, parsed.data, { timeoutMs: config.timeoutMs, temperature: config.temperature });
      return json(200, { world: out.content, meta: { mode: provider.mode, provider: provider.name, model: out.model, attempts: out.attempts } });
    } catch (e) {
      if (e instanceof AIError) {
        d.log?.(`generate failed: ${e.code} ${e.detail ?? ""}`.trim());
        return fail(e.status, e.code, e.message, e.retryable);
      }
      d.log?.("generate failed: unexpected error");
      return fail(500, "INTERNAL", "Something went wrong on the server.", true);
    }
  };
}

export function healthHandler(d: Pick<HandlerDeps, "env">) {
  return async (): Promise<Response> => {
    const c = readAIConfig(d.env), name = resolveProviderName(c);
    const configured = name === "demo" || (name === "openai" ? !!c.openaiKey : !!c.anthropicKey);
    return json(200, { status: "ok", ai: { mode: name === "demo" ? "demo" : "ai", provider: name, configured, model: name === "openai" ? c.openaiModel : name === "anthropic" ? c.anthropicModel : "template-v1" } });
  };
}
