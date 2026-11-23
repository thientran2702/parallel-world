/** In-memory sliding-window limiter. Fine for one server process; use Redis/Upstash when running several instances (see README). */
export function createRateLimiter(limit: number, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return {
    check(key: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) { hits.set(key, recent); return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - recent[0])) / 1000) }; }
      recent.push(now); hits.set(key, recent);
      if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
      return { ok: true, retryAfterSec: 0 };
    },
  };
}
export type RateLimiter = ReturnType<typeof createRateLimiter>;
