import { AIError, callJson, type AIProvider, type FetchLike, type GenerateRequest, type GenerateResult } from "../provider";

export interface OpenAIOptions { apiKey: string; baseUrl: string; model: string; fetchImpl: FetchLike; name?: string }

/** Works with OpenAI and any OpenAI-compatible endpoint (set OPENAI_BASE_URL). */
export class OpenAICompatibleProvider implements AIProvider {
  readonly mode = "ai" as const;
  readonly name: string;
  readonly model: string;
  constructor(private o: OpenAIOptions) { this.name = o.name ?? "openai"; this.model = o.model; }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const body: Record<string, unknown> = {
      model: this.o.model,
      messages: [{ role: "system", content: req.system }, { role: "user", content: req.user }],
      response_format: { type: "json_object" },
    };
    if (req.temperature !== undefined) body.temperature = req.temperature;
    const json = (await callJson(this.o.fetchImpl, `${this.o.baseUrl.replace(/\/+$/, "")}/chat/completions`, { authorization: `Bearer ${this.o.apiKey}` }, body, req.signal)) as { choices?: { message?: { content?: string } }[] };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new AIError("UPSTREAM", "The AI provider returned an empty answer.", true, 502);
    return { text, model: this.o.model };
  }
}
