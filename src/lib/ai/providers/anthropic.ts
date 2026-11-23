import { AIError, callJson, type AIProvider, type FetchLike, type GenerateRequest, type GenerateResult } from "../provider";

export interface AnthropicOptions { apiKey: string; model: string; fetchImpl: FetchLike; baseUrl?: string; maxTokens?: number }

export class AnthropicProvider implements AIProvider {
  readonly mode = "ai" as const;
  readonly name = "anthropic";
  readonly model: string;
  constructor(private o: AnthropicOptions) { this.model = o.model; }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const body: Record<string, unknown> = { model: this.o.model, max_tokens: this.o.maxTokens ?? 4096, system: req.system, messages: [{ role: "user", content: req.user }] };
    if (req.temperature !== undefined) body.temperature = req.temperature;
    const json = (await callJson(this.o.fetchImpl, `${(this.o.baseUrl ?? "https://api.anthropic.com").replace(/\/+$/, "")}/v1/messages`, { "x-api-key": this.o.apiKey, "anthropic-version": "2023-06-01" }, body, req.signal)) as { content?: { type: string; text?: string }[] };
    const text = (json.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    if (!text) throw new AIError("UPSTREAM", "The AI provider returned an empty answer.", true, 502);
    return { text, model: this.o.model };
  }
}
