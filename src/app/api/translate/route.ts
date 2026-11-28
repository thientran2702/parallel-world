import { z } from "zod";
import { generateGeminiJson, getGeminiErrorDetail, readGeminiApiKey, sanitizeGeminiJson } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BODY_BYTES = 32_000;
const MAX_TEXT_LENGTH = 8_000;

const ContentSchema = z.union([
  z.string().max(MAX_TEXT_LENGTH),
  z.array(z.string().max(MAX_TEXT_LENGTH)).max(32),
  z.record(z.unknown()),
]);

const BodySchema = z.object({
  target: z.enum(["vi", "en"]),
  content: ContentSchema,
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

function sameShape(source: unknown, translated: unknown): boolean {
  if (typeof source !== typeof translated) return false;
  if (source === null || translated === null) return source === translated;
  if (Array.isArray(source)) {
    return Array.isArray(translated) && source.length === translated.length &&
      source.every((value, index) => sameShape(value, translated[index]));
  }
  if (typeof source === "object") {
    if (!translated || typeof translated !== "object" || Array.isArray(translated)) return false;
    const sourceKeys = Object.keys(source);
    const translatedKeys = Object.keys(translated);
    return sourceKeys.length === translatedKeys.length &&
      sourceKeys.every((key) => key in translated && sameShape((source as Record<string, unknown>)[key], (translated as Record<string, unknown>)[key]));
  }
  return typeof source === "string" || Object.is(source, translated);
}

export async function POST(req: Request): Promise<Response> {
  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return json(400, { error: { code: "BAD_REQUEST", message: "Request body could not be read." } });
  }
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return json(413, { error: { code: "PAYLOAD_TOO_LARGE", message: "Translation request is too large." } });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json(400, { error: { code: "BAD_REQUEST", message: "Request body must be valid JSON." } });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message ?? "Invalid request." } });
  }

  try {
    const apiKey = readGeminiApiKey(process.env);
    if (!apiKey) {
      return json(503, { error: { code: "NOT_CONFIGURED", message: "GEMINI_API_KEY is not configured." } });
    }

    const { content, target } = parsed.data;
    const result = await generateGeminiJson(
      apiKey,
      JSON.stringify(content),
      `Translate all human-readable text to ${target === "vi" ? "natural Vietnamese" : "natural English"}. The input may be a string, a batch array of strings, or a nested JSON object. Preserve the exact JSON structure, key names, array positions, and number/boolean/null values. Return only valid JSON with exactly the same shape. Do not translate technical IDs or code-like keys. For Vietnamese, use natural sentence-case wording, not Title Case.`,
      { maxOutputTokens: 4096 },
    );

    let translated: unknown;
    try {
      translated = JSON.parse(sanitizeGeminiJson(result.text));
    } catch (error) {
      return json(502, { error: { code: "INVALID_TRANSLATION", message: getGeminiErrorDetail(error) } });
    }
    if (!sameShape(content, translated)) {
      return json(502, { error: { code: "INVALID_TRANSLATION", message: "The model returned a different JSON shape." } });
    }
    return json(200, { translated });
  } catch (error) {
    return json(502, { error: { code: "AI_REQUEST_FAILED", message: getGeminiErrorDetail(error) } });
  }
}
