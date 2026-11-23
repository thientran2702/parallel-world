import { z } from "zod";
import { generateGeminiJson, getGeminiErrorDetail, readGeminiApiKey, sanitizeGeminiJson } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  target: z.enum(["vi", "en"]),
  content: z.union([
    z.string(),
    z.array(z.string()),
    z.record(z.unknown()),
  ]),
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: { code: "BAD_REQUEST", message: "Request body must be valid JSON." } });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message ?? "Invalid request." } });
  }

  const apiKey = readGeminiApiKey(process.env);
  if (!apiKey) {
    return json(503, { error: { code: "NOT_CONFIGURED", message: "GEMINI_API_KEY is not configured." } });
  }

  try {
    const result = await generateGeminiJson(
      apiKey,
      JSON.stringify(parsed.data.content),
      `Translate all human-readable text to ${parsed.data.target === "vi" ? "natural Vietnamese" : "natural English"} and preserve the exact JSON structure, key names, array positions, and number/boolean values. Return only valid JSON with the same shape. Do not translate technical IDs or code-like keys. For Vietnamese, use sentence-case capitalization, not Title Case.`,
    );
    let translated: unknown;
    try {
      translated = JSON.parse(sanitizeGeminiJson(result.text));
    } catch (error) {
      return json(502, { error: { code: "INVALID_TRANSLATION", message: getGeminiErrorDetail(error) } });
    }
    return json(200, { translated });
  } catch (error) {
    return json(502, { error: { code: "AI_REQUEST_FAILED", message: getGeminiErrorDetail(error) } });
  }
}
