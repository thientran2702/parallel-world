/**
 * Provider-independent AI contract. Everything above this layer (prompts, generators, handlers)
 * talks only to `AIProvider`, so switching vendors means adding one adapter in ./providers.
 */
export type AIErrorCode = "NOT_CONFIGURED" | "AUTH" | "RATE_LIMITED" | "UPSTREAM" | "TIMEOUT" | "INVALID_OUTPUT" | "BAD_REQUEST" | "TOO_MANY_REQUESTS";

export class AIError extends Error {
  constructor(public code: AIErrorCode, message: string, public retryable = false, public status = 502, public detail?: string) {
    super(message);
    this.name = "AIError";
  }
}

export interface GenerateRequest { system: string; user: string; temperature?: number; signal?: AbortSignal }
export interface GenerateResult { text: string; model: string }

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  /** "demo" providers return template output and must be labelled as such in the UI. */
  readonly mode: "ai" | "demo";
  generate(req: GenerateRequest): Promise<GenerateResult>;
}

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

/** Shared HTTP call with uniform error mapping. Upstream bodies and keys are never put in `message`. */
export async function callJson(fetchImpl: FetchLike, url: string, headers: Record<string, string>, body: unknown, signal?: AbortSignal): Promise<unknown> {
  let res;
  try {
    res = await fetchImpl(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal });
  } catch (e) {
    if (signal?.aborted || (e instanceof Error && e.name === "AbortError")) throw new AIError("TIMEOUT", "The AI provider took too long to respond.", true, 504);
    throw new AIError("UPSTREAM", "Could not reach the AI provider.", true, 502, e instanceof Error ? e.message : undefined);
  }
  const text = await res.text();
  if (!res.ok) {
    const detail = text.slice(0, 300);
    if (res.status === 401 || res.status === 403) throw new AIError("AUTH", "The AI provider rejected the server’s credentials. Check the API key.", false, 503, detail);
    if (res.status === 429) throw new AIError("RATE_LIMITED", "The AI provider is busy. Please retry in a moment.", true, 503, detail);
    if (res.status >= 500) throw new AIError("UPSTREAM", "The AI provider had an internal error.", true, 502, detail);
    throw new AIError("BAD_REQUEST", "The AI provider rejected the request. Check the model name and settings.", false, 502, detail);
  }
  try { return JSON.parse(text); } catch { throw new AIError("UPSTREAM", "The AI provider returned an unreadable response.", true, 502); }
}
