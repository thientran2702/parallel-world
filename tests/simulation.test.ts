import test from "node:test";
import assert from "node:assert/strict";
import { seedState, toWorld, normalizeAppState, localizeVeritasState } from "../src/lib/domain/state";
import { applyFork, buildTemplateFork, decisionDepth, uniqueEvents } from "../src/lib/domain/timeline";
import { demoWorldContent } from "../src/lib/domain/demoWorld";
import { LOCALES } from "../src/lib/i18n/locales";
import { sampleWorld } from "./helpers";

const validMetrics = (m: any) => Object.values(m).every((n: unknown) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 100);

test("every seeded world and original timeline has bounded simulation fields", () => {
  const state = seedState(1);
  for (const w of state.worlds) {
    assert.ok(validMetrics(w.metrics)); assert.ok(w.veritasDeviation >= 0 && w.veritasDeviation <= 100);
    assert.ok(w.butterflyNews.length >= 2 && w.butterflyNews.length <= 3);
    const tl = state.timelines.find((x) => x.worldId === w.id)!;
    assert.ok(validMetrics(tl.metrics)); assert.equal(tl.veritasDeviation, w.veritasDeviation);
  }
});

test("new demo and AI-wrapped worlds receive simulation defaults", () => {
  const content = demoWorldContent({ question: "What if truth became a currency?", genre: "Dystopian", tones: ["Dark"], language: "vi" });
  const world = toWorld(content, { id: "new-demo", question: "What if truth became a currency?", tones: ["Dark"], creator: "You", now: 1, language: "vi", source: { mode: "demo" } });
  assert.ok(validMetrics(world.metrics)); assert.equal(world.butterflyNews.length, 2); assert.ok(world.veritasDeviation >= 0);
  const aiWrapped = toWorld(sampleWorld("What if rain fell upward?"), { id: "new-ai", question: "What if rain fell upward?", tones: [], creator: "You", now: 1, source: { mode: "ai" } });
  assert.ok(validMetrics(aiWrapped.metrics));
});

test("each fork gets independent metrics and localized butterfly news", () => {
  const state = seedState(1, "vi"), parent = state.timelines[0], world = state.worlds[0];
  const choice = parent.pending!.choices[0];
  const content = buildTemplateFork({ world, parent, choice, depth: decisionDepth(parent) });
  const result = applyFork(state, parent.id, choice.id, content, "t-sim", 2);
  assert.ok(validMetrics(result.timeline.metrics));
  assert.equal(result.timeline.butterflyNews.length, 3);
  assert.ok(result.timeline.butterflyNews[0].startsWith("Quyết định"), "Vietnamese butterfly news should be localized");
  assert.notDeepEqual(result.timeline.metrics, parent.metrics);
  assert.deepEqual(state.timelines[0].metrics, parent.metrics, "parent remains unchanged");
});

test("legacy pw-v2 data missing simulation fields is normalized without losing worlds or forks", () => {
  let state = seedState(1);
  const parent = state.timelines[0], world = state.worlds[0], choice = parent.pending!.choices[0];
  const content = buildTemplateFork({ world, parent, choice, depth: 0 });
  state = applyFork(state, parent.id, choice.id, content, "t-old-fork", 2).state;
  const legacy: any = JSON.parse(JSON.stringify(state));
  legacy.worlds.forEach((w: any) => { delete w.metrics; delete w.veritasDeviation; delete w.butterflyNews; });
  legacy.timelines.forEach((t: any) => { delete t.metrics; delete t.veritasDeviation; delete t.butterflyNews; });
  const normalized = normalizeAppState(legacy);
  assert.ok(normalized);
  assert.equal(normalized!.worlds.length, state.worlds.length);
  assert.equal(normalized!.timelines.length, state.timelines.length);
  assert.ok(normalized!.timelines.every((t) => validMetrics(t.metrics) && t.butterflyNews.length >= 2));
});

test("built-in world and its sample fork content can be rebuilt in all five locales", () => {
  for (const locale of LOCALES) {
    const localized = localizeVeritasState(seedState(1, "en"), locale);
    const world = localized.worlds.find((w) => w.id === "w-veritas")!;
    assert.equal(world.language, locale);
    assert.equal(world.rules.length, 6);
    assert.equal(world.firstEvent.choices.length, 3);
    assert.equal(localized.timelines.find((t) => t.id === "t-veritas")!.pending!.title, world.firstEvent.title);
    const choice = localized.timelines.find((t) => t.id === "t-veritas")!.pending!.choices[0];
    const fork = buildTemplateFork({ world, parent: localized.timelines.find((t) => t.id === "t-veritas")!, choice, depth: 0 });
    if (locale !== "en") assert.ok(fork.events.every((e) => e.title.length > 0 && e.text.length > 0));
  }
});


test("switching built-in world locale translates existing sample forks without changing their simulation values", () => {
  let state = seedState(1, "en");
  const parent = state.timelines[0], choice = parent.pending!.choices[0];
  const content = buildTemplateFork({ world: state.worlds[0], parent, choice, depth: 0 });
  state = applyFork(state, parent.id, choice.id, content, "t-veritas-a", 2).state;
  const before = state.timelines.find((t) => t.id === "t-veritas-a")!;
  const vi = localizeVeritasState(state, "vi");
  const after = vi.timelines.find((t) => t.id === "t-veritas-a")!;
  assert.deepEqual(after.metrics, before.metrics);
  assert.equal(after.veritasDeviation, before.veritasDeviation);
  assert.ok(uniqueEvents(after).some((e) => e.text.includes("Quyết định") || e.text.includes("Dư luận")));
  assert.ok(after.butterflyNews[0].startsWith("Quyết định"));
});
