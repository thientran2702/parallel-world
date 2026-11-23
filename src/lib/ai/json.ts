/** Extracts the first JSON object from model output, tolerating code fences and surrounding prose. */
export function extractJson(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON object found");
  return JSON.parse(t.slice(a, b + 1));
}
