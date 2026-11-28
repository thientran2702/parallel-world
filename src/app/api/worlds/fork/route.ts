import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";
import { createRateLimiter } from "@/lib/server/rateLimit";
import { readAIConfig } from "@/lib/ai/config";
import { LOCALES } from "@/lib/i18n/locales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

interface WorldRow {
  id: string;
  title: string;
  premise: string;
  rules: unknown;
  cover_image_url: string | null;
}

interface TimelineNodeRow {
  id: string;
  world_id: string;
  parent_id: string | null;
  turn_number: number;
  action_taken: string | null;
  narrative: string | null;
  stats: unknown;
  is_paradox: boolean;
  meme_data: unknown;
  next_cards: unknown;
  is_completed: boolean;
  ending_data: unknown;
  created_at: string;
}

const BodySchema = z.object({
  world_id: z.string().trim().min(1).max(100),
  node_id: z.string().trim().min(1).max(100),
  language: z.enum(LOCALES).default("vi"),
});
const limiter = createRateLimiter(readAIConfig(process.env).rateLimitPerMinute);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const fail = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } });

async function removeFork(supabase: ReturnType<typeof getSupabaseClient>, worldId: string): Promise<void> {
  const { error: nodesError } = await supabase.from("timeline_nodes").delete().eq("world_id", worldId);
  if (nodesError) console.error("[world-fork] Failed to remove partial timeline:", nodesError.code);
  const { error: worldError } = await supabase.from("worlds").delete().eq("id", worldId);
  if (worldError) console.error("[world-fork] Failed to remove partial world:", worldError.code);
}

export async function POST(req: Request): Promise<Response> {
  const clientKey = (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") || "local").slice(0, 64);
  const rate = limiter.check(clientKey, Date.now());
  if (!rate.ok) return fail(429, "TOO_MANY_REQUESTS", "Too many requests. Try again shortly.");

  let input: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 2048) return fail(413, "BAD_REQUEST", "Request body is too large.");
    input = JSON.parse(raw);
  } catch {
    return fail(400, "BAD_REQUEST", "Request body must be valid JSON.");
  }
  const parsed = BodySchema.safeParse(input);
  if (!parsed.success) return fail(400, "BAD_REQUEST", parsed.error.issues[0]?.message ?? "Invalid request.");
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  ) {
    return fail(503, "NOT_CONFIGURED", "Supabase public configuration is missing.");
  }

  try {
    const supabase = getSupabaseClient();
    const { data: worldData, error: worldError } = await supabase
      .from("worlds")
      .select("id,title,premise,rules,cover_image_url")
      .eq("id", parsed.data.world_id)
      .maybeSingle();
    if (worldError) return fail(500, "DATABASE_ERROR", "Could not load the source world.");
    if (!worldData) return fail(404, "WORLD_NOT_FOUND", "World not found.");
    const world: WorldRow = worldData;

    const { data: nodeData, error: nodesError } = await supabase
      .from("timeline_nodes")
      .select("id,world_id,parent_id,turn_number,action_taken,narrative,stats,is_paradox,meme_data,next_cards,is_completed,ending_data,created_at")
      .eq("world_id", world.id)
      .order("turn_number", { ascending: true })
      .order("created_at", { ascending: true });
    if (nodesError) return fail(500, "DATABASE_ERROR", "Could not load the source timeline.");

    const nodes = (nodeData ?? []) as TimelineNodeRow[];
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const selected = byId.get(parsed.data.node_id);
    if (!selected) return fail(404, "NODE_NOT_FOUND", "Timeline point not found in this world.");

    const history: TimelineNodeRow[] = [];
    const visited = new Set<string>();
    let current: TimelineNodeRow | null = selected;
    while (current) {
      if (visited.has(current.id)) return fail(409, "INVALID_TIMELINE", "Timeline history contains a cycle.");
      if (history.length >= 100) return fail(409, "INVALID_TIMELINE", "Timeline history is too long to fork.");
      visited.add(current.id);
      history.push(current);
      current = current.parent_id ? byId.get(current.parent_id) ?? null : null;
      if (history[history.length - 1].parent_id && !current) {
        return fail(409, "INVALID_TIMELINE", "Timeline history is incomplete.");
      }
    }
    history.reverse();

    const newWorldId = crypto.randomUUID();
    const now = new Date().toISOString();
    const suffix = parsed.data.language === "vi" ? " · Nhánh rẽ" : " · Fork";
    const rules = world.rules && typeof world.rules === "object" && !Array.isArray(world.rules)
      ? world.rules as Record<string, unknown>
      : {};
    const sourceRules: Record<string, unknown> = { ...rules };
    if (Array.isArray(world.rules)) sourceRules.locked_rules = world.rules;
    if (typeof world.rules === "string" && world.rules.trim()) sourceRules.immutable_rule = world.rules;
    const forkRules = {
      ...sourceRules,
      fork_count: 0,
      fork_source: {
        world_id: world.id,
        node_id: selected.id,
        turn_number: selected.turn_number,
        stats: selected.stats,
      },
    };
    const sourceTitle = world.title.slice(0, Math.max(1, 60 - suffix.length));
    const { error: insertWorldError } = await supabase.from("worlds").insert({
      id: newWorldId,
      title: `${sourceTitle}${suffix}`,
      premise: world.premise,
      rules: forkRules,
      cover_image_url: world.cover_image_url,
      created_at: now,
    });
    if (insertWorldError) {
      console.error("[world-fork] Failed to save fork world:", insertWorldError.code);
      return fail(500, "DATABASE_ERROR", "Could not save the forked world.");
    }

    const clonedIds = new Map(history.map((node) => [node.id, crypto.randomUUID()]));
    const clonedNodes = history.map((node) => ({
      id: clonedIds.get(node.id)!,
      world_id: newWorldId,
      parent_id: node.parent_id ? clonedIds.get(node.parent_id) ?? null : null,
      turn_number: node.turn_number,
      action_taken: node.action_taken,
      narrative: node.narrative,
      stats: node.stats,
      is_paradox: node.is_paradox,
      meme_data: node.meme_data,
      next_cards: node.next_cards,
      is_completed: false,
      ending_data: null,
      created_at: now,
    }));
    const { error: insertNodesError } = await supabase.from("timeline_nodes").insert(clonedNodes);
    if (insertNodesError) {
      console.error("[world-fork] Failed to clone timeline:", insertNodesError.code);
      await removeFork(supabase, newWorldId);
      return fail(500, "DATABASE_ERROR", "Could not copy the selected timeline history.");
    }

    const currentCount = typeof sourceRules.fork_count === "number" && Number.isFinite(sourceRules.fork_count)
      ? Math.max(0, Math.trunc(sourceRules.fork_count))
      : 0;
    const { error: updateSourceError } = await supabase
      .from("worlds")
      .update({ rules: { ...sourceRules, fork_count: currentCount + 1 } })
      .eq("id", world.id);
    if (updateSourceError) {
      console.error("[world-fork] Failed to update source fork count:", updateSourceError.code);
      await removeFork(supabase, newWorldId);
      return fail(500, "DATABASE_ERROR", "Could not update the source world's fork count.");
    }

    return json(201, { world_id: newWorldId, title: `${sourceTitle}${suffix}` });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("[world-fork] Unexpected request failure:", detail);
    return fail(500, "INTERNAL", "Something went wrong while creating the fork.");
  }
}
