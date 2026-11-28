import test from "node:test";
import assert from "node:assert/strict";
import { generateHandler } from "../src/lib/server/handlers";
import { createRateLimiter } from "../src/lib/server/rateLimit";
import { buildWorldPrompt, worldSystem } from "../src/lib/ai/prompts";
import { generateWorld } from "../src/lib/ai/worldGenerator";
import { DemoProvider } from "../src/lib/ai/providers/demo";
import { demoWorldContent } from "../src/lib/domain/demoWorld";
import { AppStateSchema, WorldContentSchema, type AppState } from "../src/lib/domain/schema";
import { addWorld, seedState, toWorld } from "../src/lib/domain/state";
import { applyFork, buildTemplateFork, decisionDepth, inheritedEvents, originalOf, uniqueEvents } from "../src/lib/domain/timeline";
import { migrateV1 } from "../src/lib/domain/migrate";
import { LOCALES, LOCALE_PROMPT_NAMES, type Locale } from "../src/lib/i18n/locales";
import { looksLike } from "../src/lib/i18n/detect";
import { FORK } from "../src/lib/i18n/content/fork";
import { clone, mockFetch, openaiReply, scripted } from "./helpers";
import fs from "node:fs";

const Q: Record<Locale, string> = { en: "What if rivers ran uphill?", vi: "Nếu các dòng sông chảy ngược lên cao thì sao?", zh: "假如河流向上流会怎样？", ja: "もし川が上へ流れたら？", ko: "만약 강이 위로 흐른다면?" };
const req = (b: unknown) => new Request("http://x/api", { method: "POST", body: JSON.stringify(b) });
const call = (env: Record<string, string>, f = mockFetch([]), body: unknown) => generateHandler({ env, fetchImpl: f, limiter: createRateLimiter(100) })(req(body));
const canon = (x: unknown) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v));
const text = (w: any) => [w.description, w.premise, w.coreConcept, w.society, w.geography, w.technology].join(" ");

test("API: language is accepted for all five languages, defaults to English, rejects unknown codes", async () => {
  for (const l of LOCALES) {
    const r = await call({}, undefined, { question: Q[l], genre: "Mystery", tones: [], language: l });
    const j = await r.json(); assert.equal(r.status, 200, l);
    assert.equal(WorldContentSchema.safeParse(j.world).success, true);
    assert.ok(looksLike(text(j.world), l), `demo output for ${l} is not in ${l}`);
  }
  const d = await call({}, undefined, { question: Q.en, genre: "Mystery" });
  assert.ok(looksLike(text((await d.json()).world), "en"), "default language is English");
  for (const bad of ["fr", "EN", "", 5, null]) assert.equal((await call({}, undefined, { question: Q.en, genre: "Mystery", language: bad })).status, 400, String(bad));
});

test("AI mode: the world language reaches the model (system prompt and INPUT_JSON), keys/category stay English", async () => {
  for (const l of LOCALES) {
    const f = mockFetch([openaiReply(JSON.stringify(demoWorldContent({ question: Q[l], genre: "Horror", tones: [], language: l })))]);
    const r = await call({ OPENAI_API_KEY: "k" }, f, { question: Q[l], genre: "Horror", tones: [], language: l });
    assert.equal(r.status, 200, l);
    const [sys, user] = f.calls[0].body.messages.map((m: any) => m.content);
    assert.ok(sys.includes(LOCALE_PROMPT_NAMES[l]), `system prompt names ${l}`);
    assert.match(sys, /Keep the JSON keys, the "category" value and the choice "id" values exactly as specified/);
    assert.equal(JSON.parse(/INPUT_JSON: (\{.*\})/.exec(user)![1]).language, l);
  }
  assert.notEqual(worldSystem("ja"), worldSystem("ko"));
  assert.ok(buildWorldPrompt({ question: Q.en, genre: "Fantasy", tones: [] }).user.includes('"language":"en"'));
});

test("AI replies in the wrong language are rejected and repaired; persistent wrong language fails", async () => {
  const english = JSON.stringify(demoWorldContent({ question: Q.en, genre: "Fantasy", tones: [], language: "en" }));
  const japanese = JSON.stringify(demoWorldContent({ question: Q.ja, genre: "Fantasy", tones: [], language: "ja" }));
  const p = scripted([english, japanese]); (p as any).mode = "ai";
  const out = await generateWorld(p, { question: Q.ja, genre: "Fantasy", tones: [], language: "ja" });
  assert.equal(out.attempts, 2);
  assert.match(p.calls[1].user, /must be written in Japanese/);
  const stubborn = scripted([english]);
  await assert.rejects(generateWorld(stubborn, { question: Q.ja, genre: "Fantasy", tones: [], language: "ja" }), (e: any) => e.code === "INVALID_OUTPUT");
  const wrongForEn = scripted([japanese]);
  await assert.rejects(generateWorld(wrongForEn, { question: Q.en, genre: "Fantasy", tones: [], language: "en" }), (e: any) => e.code === "INVALID_OUTPUT");
  const demo = await generateWorld(new DemoProvider(), { question: Q.ja, genre: "Fantasy", tones: [], language: "ja" });
  assert.equal(demo.attempts, 1, "demo output is not language-policed");
});

test("existing data without a language field loads as English and is otherwise unchanged", () => {
  const s = seedState(1);
  const old = clone(s) as any; old.worlds.forEach((w: any) => delete w.language);
  const parsed = AppStateSchema.parse(old);
  assert.ok(parsed.worlds.every((w) => w.language === "en"));
  assert.equal(canon({ ...parsed, worlds: parsed.worlds.map(({ language, ...w }) => w) }), canon({ ...s, worlds: s.worlds.map(({ language, ...w }) => w) }));
});

test("Phase 1.1 migration stamps worlds as English and keeps everything else", () => {
  const r = migrateV1(JSON.parse(fs.readFileSync(new URL("./fixtures/pw-v1.json", import.meta.url), "utf8")));
  assert.ok(r.ok); if (!r.ok) return;
  assert.ok(r.state.worlds.every((w) => w.language === "en")); assert.equal(r.state.timelines.length, 17);
});

for (const l of LOCALES) {
  test(`world in ${l}: original timeline and nested forks are written in ${l}; parents never change`, () => {
    let s: AppState = seedState(1);
    const w = toWorld(demoWorldContent({ question: Q[l], genre: "Fantasy", tones: ["Dark"], language: l }), { id: "w-x", language: l, question: Q[l], tones: ["Dark"], creator: "You", now: 5, source: { mode: "demo" } });
    s = addWorld(s, w, "t-x", 5);
    assert.equal(s.worlds.at(-1)!.language, l);
    let parent = originalOf(s, "w-x")!;
    assert.equal(parent.events[0].title, FORK[l].premiseEvent); assert.equal(parent.events.at(-1)!.title, FORK[l].unresolved);
    const snaps = new Map([[parent.id, JSON.stringify(parent)]]);
    for (const [i, c] of (["A", "B", "C", "A"] as const).entries()) {
      const world = s.worlds.find((x) => x.id === "w-x")!, choice = parent.pending!.choices.find((x) => x.id === c)!;
      const r = applyFork(s, parent.id, c, buildTemplateFork({ world, parent, choice, depth: decisionDepth(parent) }), `t-${i}`, 9);
      s = r.state; const n = r.timeline;
      assert.equal(uniqueEvents(n)[0].title, `${FORK[l].choicePrefix}${choice.title}`);
      assert.deepEqual(uniqueEvents(n).slice(1).map((e) => e.title), [...FORK[l].titles]);
      assert.equal(inheritedEvents(n).length, parent.events.length);
      assert.ok(looksLike(uniqueEvents(n).slice(1).map((e) => e.text).join(" "), l), `fork text is not in ${l}`);
      for (const [id, snap] of snaps) assert.equal(JSON.stringify(s.timelines.find((t) => t.id === id)), snap);
      snaps.set(n.id, JSON.stringify(n)); parent = n;
    }
    assert.equal(AppStateSchema.safeParse(JSON.parse(JSON.stringify(s))).success, true);
  });
}

test("built-in world and sample fork templates follow each of the five selected locales", () => {
  for (const l of LOCALES) {
    const s = seedState(1, l);
    const world = s.worlds[0], parent = s.timelines[0];
    assert.equal(world.language, l);
    assert.equal(parent.pending!.title, world.firstEvent.title);
    const f = buildTemplateFork({ world, parent, choice: parent.pending!.choices[0], depth: 0 });
    assert.ok(f.label.length > 0);
    assert.deepEqual(f.events.map((e) => e.title), [...FORK[l].titles]);
    assert.ok(looksLike(f.events.map((e) => e.text).join(" "), l));
  }
});
