export const ENDING_RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type EndingRarity = (typeof ENDING_RARITIES)[number];

export interface EndingStats {
  order: number;
  trust: number;
  chaos: number;
}

export function isEndingRarity(value: unknown): value is EndingRarity {
  return typeof value === "string" && ENDING_RARITIES.includes(value as EndingRarity);
}

export function classifyEndingRarity(stats: EndingStats, collapsed = false): EndingRarity {
  if (collapsed) return "common";
  if (stats.order >= 75 && stats.trust >= 75 && stats.chaos <= 20) return "legendary";
  if ([stats.order, stats.trust, stats.chaos].some((value) => value <= 25 || value >= 75)) return "rare";
  return "epic";
}
