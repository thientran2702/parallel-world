export const WORLD_ARTWORK = [
  "/worlds/neon-city.webp",
  "/worlds/sky-isles.webp",
  "/worlds/desert-kingdom.webp",
  "/worlds/red-moon.webp",
] as const;

function stableHash(value: string): number {
  let hash = 7;
  for (let index = 0; index < value.length; index++) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function getWorldArtwork(coverImageUrl: unknown, id: unknown, genre: unknown = ""): string {
  if (typeof coverImageUrl === "string" && coverImageUrl.trim()) return coverImageUrl.trim();
  const normalizedGenre = typeof genre === "string" ? genre.trim().toLowerCase() : "";
  if (normalizedGenre.includes("fantasy") || normalizedGenre.includes("giả tưởng")) return "/worlds/sky-isles.webp";
  if (normalizedGenre.includes("horror") || normalizedGenre.includes("kinh dị")) return "/worlds/red-moon.webp";
  if (normalizedGenre.includes("mystery") || normalizedGenre.includes("bí ẩn") || normalizedGenre.includes("surreal") || normalizedGenre.includes("siêu thực")) return "/worlds/desert-kingdom.webp";
  if (normalizedGenre.includes("science") || normalizedGenre.includes("khoa học") || normalizedGenre.includes("dystopian") || normalizedGenre.includes("phản địa")) return "/worlds/neon-city.webp";
  const idString = typeof id === "string" ? id : "world";
  return WORLD_ARTWORK[stableHash(idString) % WORLD_ARTWORK.length];
}

