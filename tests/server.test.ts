import test from "node:test";
import assert from "node:assert/strict";
import { generateHandler, healthHandler } from "../src/lib/server/handlers";
import { createRateLimiter } from "../src/lib/server/rateLimit";
import { WorldContentSchema } from "../src/lib/domain/schema";
import { mockFetch, openaiReply, sampleWorld } from "./helpers";

const SECRET = "sk-live-SUPERSECRET123456";
const req = (body: unknown, headers: Record<string, string> = {}) => new Request("http://x/api/worlds/generate", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers });
const valid = { question: "What if rivers ran uphill?", genre: "Mystery", tones: ["Dark"] };
const mk = (env: Record<string, string> = {}, f = mockFetch([]), limit = 100, now?: () => number) => generateHandler({ env, fetchImpl: f, limiter: createRateLimiter(limit), now });
const bodyOf = async (r: Response) => ({ status: r.status, json: await r.json() });

test("demo mode (no keys): 200 with a schema-valid world labelled demo, and no outbound calls", async () => {
  const f = mockFetch([]);
  const r = await bodyOf(await mk({}, f)(req(valid)));
  assert.equal(r.status, 200); assert.equal(r.json.meta.mode, "demo"); assert.equal(r.json.meta.provider, "demo");
  assert.equal(WorldContentSchema.safeParse(r.json.world).success, true);
  assert.equal(r.json.world.category, "Mystery");
  assert.equal(f.calls.length, 0);
});

test("AI mode: calls the provider server-side, returns validated world, key never appears in the response", async () => {
  const f = mockFetch([openaiReply(JSON.stringify(sampleWorld("What if rivers ran uphill?")))]);
  const res = await mk({ OPENAI_API_KEY: SECRET }, f)(req(valid));
  const text = await res.text();
  assert.equal(res.status, 200); assert.ok(!text.includes(SECRET));
  const j = JSON.parse(text);
  assert.equal(j.meta.mode, "ai"); assert.equal(j.meta.provider, "openai"); assert.equal(j.meta.attempts, 1);
  assert.equal(f.calls.length, 1); assert.equal(f.calls[0].headers.authorization, `Bearer ${SECRET}`);
  assert.match(f.calls[0].body.messages[1].content, /rivers ran uphill/);
});

test("input validation: bad JSON, short/long question, unknown genre/tone, oversize body", async () => {
  const h = mk();
  const cases: [unknown, number][] = [["{nope", 400], [{ ...valid, question: "short" }, 400], [{ ...valid, question: "x".repeat(201) }, 400], [{ ...valid, genre: "Western" }, 400], [{ ...valid, tones: ["Evil"] }, 400], [{ genre: "Fantasy" }, 400], [{ ...valid, question: "x".repeat(5000) }, 413]];
  for (const [b, status] of cases) { const r = await bodyOf(await h(req(b))); assert.equal(r.status, status, JSON.stringify(b).slice(0, 60)); assert.equal(r.json.error.retryable, false); }
});

test("control characters and extra whitespace are normalized before reaching the model", async () => {
  const f = mockFetch([openaiReply(JSON.stringify(sampleWorld()))]);
  await mk({ OPENAI_API_KEY: "k" }, f)(req({ ...valid, question: "What  if\u0000\n\n rivers\tran uphill?" }));
  assert.match(f.calls[0].body.messages[1].content, /"question":"What if rivers ran uphill\?"/);
});

test("rate limiting returns 429 + Retry-After, then recovers after the window", async () => {
  let t = 1_000_000;
  const h = mk({}, mockFetch([]), 3, () => t);
  for (let i = 0; i < 3; i++) assert.equal((await h(req(valid))).status, 200);
  const blocked = await h(req(valid));
  assert.equal(blocked.status, 429); assert.ok(Number(blocked.headers.get("retry-after")) > 0);
  assert.equal((await blocked.json()).error.retryable, true);
  t += 61_000;
  assert.equal((await h(req(valid))).status, 200);
});

test("rate limits are per client address", async () => {
  const h = mk({}, mockFetch([]), 1);
  assert.equal((await h(req(valid, { "x-forwarded-for": "1.1.1.1" }))).status, 200);
  assert.equal((await h(req(valid, { "x-forwarded-for": "1.1.1.1" }))).status, 429);
  assert.equal((await h(req(valid, { "x-forwarded-for": "2.2.2.2" }))).status, 200);
});

test("provider failures return safe, typed errors (no key, no upstream body)", async () => {
  const cases: [number, number, string, boolean][] = [[401, 503, "AUTH", false], [429, 503, "RATE_LIMITED", true], [500, 502, "UPSTREAM", true], [400, 502, "BAD_REQUEST", false]];
  for (const [up, status, code, retry] of cases) {
    const res = await mk({ OPENAI_API_KEY: SECRET }, mockFetch([{ status: up, body: { error: { message: `bad key ${SECRET}` } } }]))(req(valid));
    const text = await res.text(), j = JSON.parse(text);
    assert.equal(res.status, status, code); assert.equal(j.error.code, code); assert.equal(j.error.retryable, retry);
    assert.ok(!text.includes(SECRET) && !text.includes("bad key"));
  }
});

test("invalid AI output twice -> 502 INVALID_OUTPUT (retryable); once -> repaired and succeeds", async () => {
  const bad = openaiReply('{"name":"x"}');
  const r1 = await bodyOf(await mk({ OPENAI_API_KEY: "k" }, mockFetch([bad, bad]))(req(valid)));
  assert.equal(r1.status, 502); assert.equal(r1.json.error.code, "INVALID_OUTPUT"); assert.equal(r1.json.error.retryable, true);
  const r2 = await bodyOf(await mk({ OPENAI_API_KEY: "k" }, mockFetch([bad, openaiReply(JSON.stringify(sampleWorld()))]))(req(valid)));
  assert.equal(r2.status, 200); assert.equal(r2.json.meta.attempts, 2);
});

test("explicit provider without a key -> 503 NOT_CONFIGURED", async () => {
  const r = await bodyOf(await mk({ AI_PROVIDER: "openai" })(req(valid)));
  assert.equal(r.status, 503); assert.equal(r.json.error.code, "NOT_CONFIGURED"); assert.equal(r.json.error.retryable, false);
});

test("health reports mode and provider but never any secret", async () => {
  for (const env of [{}, { OPENAI_API_KEY: SECRET }, { ANTHROPIC_API_KEY: SECRET }, { AI_PROVIDER: "openai" }]) {
    const res = await healthHandler({ env })(); const text = await res.text(); const j = JSON.parse(text);
    assert.equal(res.status, 200); assert.ok(!text.includes(SECRET));
    assert.ok(["demo", "ai"].includes(j.ai.mode));
  }
  assert.equal(JSON.parse(await (await healthHandler({ env: {} })()).text()).ai.mode, "demo");
  assert.equal(JSON.parse(await (await healthHandler({ env: { OPENAI_API_KEY: "k" } })()).text()).ai.provider, "openai");
  assert.equal(JSON.parse(await (await healthHandler({ env: { AI_PROVIDER: "openai" } })()).text()).ai.configured, false);
});
