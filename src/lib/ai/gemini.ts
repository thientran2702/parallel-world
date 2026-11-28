export const GEMINI_FLASH_MODEL = "gemini-3.8-flash";
const GEMINI_V1BETA_MODELS = "https://generativelanguage.googleapis.com/v1beta/models";

class GeminiHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function readGeminiApiKey(env: Record<string, string | undefined> = process.env): string {
  const value = env.GEMINI_API_KEY;
  return value?.trim().replace(/^["']|["']$/g, "") ?? "";
}

export function sanitizeGeminiJson(text: string): string {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const arrayStart = cleaned.indexOf("[");
  const arrayEnd = cleaned.lastIndexOf("]");
  if (start >= 0 && end > start && (arrayStart < 0 || start < arrayStart)) {
    cleaned = cleaned.slice(start, end + 1);
  } else if (arrayStart >= 0 && arrayEnd > arrayStart) {
    cleaned = cleaned.slice(arrayStart, arrayEnd + 1);
  }
  return cleaned;
}

export function getGeminiErrorDetail(error: unknown): string {
  if (!error) return "";
  if (error instanceof Error && error.message) {
    const message = error.message.trim();
    if (message.length) return message.slice(0, 1000);
  }
  if (typeof error === "object") {
    const record = error as Record<string, unknown>;
    const candidates = [
      record.message,
      record.response,
      record.body,
      record.error,
      record.statusText,
    ];
    for (const candidate of candidates) {
      if (typeof candidate === "string" && candidate.trim()) return candidate.trim().slice(0, 1000);
      if (candidate && typeof candidate === "object") {
        try {
          const serialized = JSON.stringify(candidate);
          if (serialized && serialized !== "{}") return serialized.slice(0, 1000);
        } catch {
          // Ignore serialization failures and continue to the next candidate.
        }
      }
    }
  }
  return String(error).slice(0, 1000);
}

export async function generateGeminiJson(
  apiKey: string,
  contents: string,
  systemInstruction: string,
  options: { maxOutputTokens?: number } = {},
): Promise<{ text: string; model: string }> {
  const requestBody = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents: [{ parts: [{ text: contents }] }],
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: options.maxOutputTokens ?? 1200,
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const callModel = async (model: string): Promise<Response> =>
    fetch(`${GEMINI_V1BETA_MODELS}/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
      cache: "no-store",
    });

  const parseResponse = async (response: Response, model: string): Promise<{ text: string; model: string }> => {
    const body = await response.text().catch(() => "");
    if (!response.ok) {
      throw new GeminiHttpError(response.status, `Gemini HTTP ${response.status} for ${model}: ${body || "Model request failed."}`);
    }
    const result = JSON.parse(body) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    if (!text) throw new Error("Gemini returned an empty response.");
    return { text: sanitizeGeminiJson(text), model };
  };

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await callModel(GEMINI_FLASH_MODEL);
      if (response.status === 404) break;
      if (response.status === 503 || response.status === 429) {
        const body = await response.text().catch(() => "");
        lastError = new GeminiHttpError(response.status, `Gemini HTTP ${response.status} for ${GEMINI_FLASH_MODEL}: ${body || "Model request failed."}`);
        if (attempt < 3) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        break;
      }
      return await parseResponse(response, GEMINI_FLASH_MODEL);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Could not generate content with Gemini.");
      break;
    }
  }

  try {
    const listResponse = await fetch(GEMINI_V1BETA_MODELS, {
      headers: { "x-goog-api-key": apiKey },
      cache: "no-store",
    });
    if (!listResponse.ok) {
      const body = await listResponse.text().catch(() => "");
      throw new Error(`Gemini model discovery HTTP ${listResponse.status}: ${body || "Could not list models."}`);
    }

    const payload = await listResponse.json() as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    const fallbacks = (payload.models ?? [])
      .filter((model): model is { name: string; supportedGenerationMethods?: string[] } =>
        typeof model.name === "string" &&
        /^models\/gemini/i.test(model.name) &&
        /flash/i.test(model.name) &&
        !/preview/i.test(model.name) &&
        model.supportedGenerationMethods?.includes("generateContent") === true
      )
      .map((model) => model.name.replace(/^models\//, ""))
      .filter((model) => model !== GEMINI_FLASH_MODEL)
      .filter((model, index, models) => models.indexOf(model) === index)
      .sort((a, b) => {
        const aStable = !a.includes("preview");
        const bStable = !b.includes("preview");
        if (aStable !== bStable) return aStable ? -1 : 1;
        return a.localeCompare(b);
      });

    if (!fallbacks.length) throw lastError ?? new Error("No stable Gemini Flash model with generateContent was found.");

    for (const model of fallbacks) {
      try {
        const response = await callModel(model);
        if (response.status === 503 || response.status === 429) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          continue;
        }
        return await parseResponse(response, model);
      } catch (error) {
        if (error instanceof GeminiHttpError && (error.status === 503 || error.status === 429)) continue;
        if (error instanceof Error) lastError = error;
      }
    }

    throw lastError ?? new Error("No Gemini Flash fallback model could complete generateContent.");
  } catch (error) {
    throw error instanceof Error ? error : new Error(lastError?.message ?? "Could not generate content with Gemini.");
  }
}
