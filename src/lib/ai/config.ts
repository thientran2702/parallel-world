import { AIError, type AIProvider, type FetchLike } from "./provider";
import { AnthropicProvider } from "./providers/anthropic";
import { DemoProvider } from "./providers/demo";
import { OpenAICompatibleProvider } from "./providers/openai";

export type Env = Record<string, string | undefined>;
export interface AIConfig {
  provider: "auto" | "openai" | "anthropic" | "demo";
  openaiKey?: string; openaiBaseUrl: string; openaiModel: string;
  anthropicKey?: string; anthropicModel: string;
  timeoutMs: number; temperature: number; rateLimitPerMinute: number;
}

const num = (v: string | undefined, d: number, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) && v !== undefined && v !== "" ? Math.min(max, Math.max(min, n)) : d; };

/** Server-only. Reads configuration from environment variables. Keys never leave the server. */
export function readAIConfig(env: Env): AIConfig {
  const p = (env.AI_PROVIDER ?? "auto").toLowerCase();
  return {
    provider: (["auto", "openai", "anthropic", "demo"].includes(p) ? p : "auto") as AIConfig["provider"],
    openaiKey: env.OPENAI_API_KEY || undefined, openaiBaseUrl: env.OPENAI_BASE_URL || "https://api.openai.com/v1", openaiModel: env.OPENAI_MODEL || "gpt-4o-mini",
    anthropicKey: env.ANTHROPIC_API_KEY || undefined, anthropicModel: env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    timeoutMs: num(env.AI_TIMEOUT_MS, 60_000, 5_000, 120_000), temperature: num(env.AI_TEMPERATURE, 0.9, 0, 2), rateLimitPerMinute: num(env.RATE_LIMIT_PER_MINUTE, 6, 1, 600),
  };
}

export function resolveProviderName(c: AIConfig): "openai" | "anthropic" | "demo" {
  if (c.provider === "auto") return c.openaiKey ? "openai" : c.anthropicKey ? "anthropic" : "demo";
  return c.provider;
}

export function createProvider(c: AIConfig, fetchImpl: FetchLike): AIProvider {
  const name = resolveProviderName(c);
  if (name === "openai") {
    if (!c.openaiKey) throw new AIError("NOT_CONFIGURED", "AI_PROVIDER is openai but OPENAI_API_KEY is not set on the server.", false, 503);
    return new OpenAICompatibleProvider({ apiKey: c.openaiKey, baseUrl: c.openaiBaseUrl, model: c.openaiModel, fetchImpl });
  }
  if (name === "anthropic") {
    if (!c.anthropicKey) throw new AIError("NOT_CONFIGURED", "AI_PROVIDER is anthropic but ANTHROPIC_API_KEY is not set on the server.", false, 503);
    return new AnthropicProvider({ apiKey: c.anthropicKey, model: c.anthropicModel, fetchImpl });
  }
  return new DemoProvider();
}
