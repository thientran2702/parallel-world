const CREATED_WORLD_IDS_KEY = "pw-created-world-ids";

export function getCreatedWorldIds(): string[] {
  try {
    const raw = localStorage.getItem(CREATED_WORLD_IDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function rememberCreatedWorldId(id: string): void {
  const ids = getCreatedWorldIds();
  if (!ids.includes(id)) localStorage.setItem(CREATED_WORLD_IDS_KEY, JSON.stringify([...ids, id]));
}
