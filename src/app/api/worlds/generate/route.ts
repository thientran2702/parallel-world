import { generateHandler } from "@/lib/server/handlers";
import { createRateLimiter } from "@/lib/server/rateLimit";
import { readAIConfig } from "@/lib/ai/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const limiter = createRateLimiter(readAIConfig(process.env).rateLimitPerMinute);
const handler = generateHandler({ env: process.env, fetchImpl: fetch as never, limiter, log: (m) => console.error(`[parallel-world] ${m}`) });

export async function POST(req: Request) { return handler(req); }
