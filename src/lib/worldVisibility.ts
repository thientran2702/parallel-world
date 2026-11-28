export function isWorldPublic(rules: unknown): boolean {
  if (!rules || typeof rules !== "object" || Array.isArray(rules)) return true;
  return (rules as Record<string, unknown>).visibility !== "private";
}
