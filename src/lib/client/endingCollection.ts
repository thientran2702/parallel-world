const ENDING_COLLECTION_KEY = "pw-ending-collection-v1";

export function getEndingCollectionIds(): string[] {
  const raw = localStorage.getItem(ENDING_COLLECTION_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || parsed.some((id) => typeof id !== "string")) {
    throw new Error("The ending collection has an invalid format.");
  }
  return [...new Set(parsed.filter((id): id is string => typeof id === "string"))];
}

export function rememberEndingCard(id: string): void {
  const ids = getEndingCollectionIds();
  if (!ids.includes(id)) localStorage.setItem(ENDING_COLLECTION_KEY, JSON.stringify([...ids, id]));
}
