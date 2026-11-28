import test from "node:test";
import assert from "node:assert/strict";
import { AppStateSchema, WorldContentSchema, type AppState } from "../src/lib/domain/schema";
import { addWorld, seedState, toWorld, validateState } from "../src/lib/domain/state";
import { applyFork, buildTemplateFork, decisionDepth, inheritedEvents, uniqueEvents, originalOf, activeTimeline } from "../src/lib/domain/timeline";
import { DomainError } from "../src/lib/domain/errors";
import { clone, deepFreeze, sampleWorld } from "./helpers";

const fork = (s: AppState, parentId: string, c: "A" | "B" | "C", id: string) => {
  const parent = s.timelines.find((t) => t.id === parentId)!, world = s.worlds.find((w) => w.id === parent.worldId)!;
  const choice = parent.pending!.choices.find((x) => x.id === c)!;
  return applyFork(s, parentId, c, buildTemplateFork({ world, parent, choice, depth: decisionDepth(parent) }), id, 1000);
};

test("seed state is valid and contains the built-in world plus 7 sample worlds", () => {
  const s = seedState(1);
  assert.equal(validateState(s).success, true);
  assert.equal(s.worlds.length, 8); assert.equal(s.timelines.length, 8);
  assert.equal(s.worlds[0].id, "w-veritas");
  assert.deepEqual(s.worlds[0].rules.length, 6);
  assert.deepEqual(s.worlds[0].firstEvent.choices.map((c) => c.title), ["THE OPEN WORLD", "THE SILENT WORLD", "THE MACHINE TRUTH"]);
});

test("world schema rejects malformed generated worlds", () => {
  const ok = sampleWorld();
  assert.equal(WorldContentSchema.safeParse(ok).success, true);
  const bad = (mut: (w: any) => void) => { const w = clone(ok) as any; mut(w); return WorldContentSchema.safeParse(w).success; };
  assert.equal(bad((w) => w.firstEvent.choices.pop()), false, "2 choices");
  assert.equal(bad((w) => (w.firstEvent.choices[1].title = w.firstEvent.choices[0].title)), false, "duplicate choice titles");
  assert.equal(bad((w) => (w.firstEvent.choices[1].id = "A")), false, "duplicate choice ids");
  assert.equal(bad((w) => delete w.premise), false, "missing premise");
  assert.equal(bad((w) => (w.rules = ["only one"])), false, "too few rules");
  assert.equal(bad((w) => (w.category = "Western")), false, "unknown category");
  assert.equal(bad((w) => (w.characters[1].name = w.characters[0].name)), false, "duplicate character names");
  assert.equal(bad((w) => (w.name = "x".repeat(200))), false, "name too long");
  assert.equal(bad((w) => (w.characters = w.characters.slice(0, 2))), false, "too few characters");
});

test("fork never mutates parent or original (deep-frozen state) and returns a new state", () => {
  const s = deepFreeze(seedState(1));
  const orig = s.timelines.find((t) => t.id === "t-veritas")!;
  const before = JSON.stringify(s);
  for (const c of ["A", "B", "C"] as const) {
    const r = fork(s, "t-veritas", c, `t-${c}`);
    assert.notEqual(r.state, s);
    assert.equal(JSON.stringify(s), before, "input state untouched");
    assert.equal(r.state.timelines.find((t) => t.id === "t-veritas"), orig, "original reused by reference");
  }
});

test("built-in world forks A/B/C produce distinct, hand-written content and next decisions", () => {
  const s = seedState(1);
  const out = (["A", "B", "C"] as const).map((c) => fork(s, "t-veritas", c, `t-${c}`).timeline);
  assert.deepEqual(out.map((t) => t.label), ["The Open World", "The Silent World", "The Machine Truth"]);
  assert.deepEqual(out.map((t) => t.pending!.title), ["The Reckoning", "The Quiet Network", "The Verification Act"]);
  assert.equal(new Set(out.map((t) => t.events.at(-4)!.text)).size, 3);
  assert.equal(out[0].characterStates.elena.mood, "Alarmed");
  assert.equal(out[2].characterStates.elena.mood, "Defeated");
  assert.equal(s.timelines[0].characterStates.elena.mood, "Afraid", "original character state unchanged");
});

test("fork records branch point, inherited vs unique events, independent character states", () => {
  const s = seedState(1);
  const { state, timeline: a } = fork(s, "t-veritas", "A", "t-a");
  const orig = originalOf(state, "w-veritas")!;
  assert.equal(a.parentId, "t-veritas");
  assert.deepEqual(a.branchPoint, { parentEventCount: orig.events.length, decisionTitle: "ORACLE’s Ultimatum", choiceId: "A", choiceTitle: "THE OPEN WORLD" });
  assert.equal(inheritedEvents(a).length, orig.events.length);
  assert.equal(uniqueEvents(a).length, 5);
  assert.deepEqual(inheritedEvents(a).map((e) => e.id), orig.events.map((e) => e.id));
  assert.equal(activeTimeline(state, "w-veritas")!.id, "t-a");
  assert.equal(state.worlds[0].forks, s.worlds[0].forks + 1);
  assert.equal(state.mine["w-veritas"].forked, true);
  assert.equal(validateState(state).success, true);
});

for (const worldId of ["w-veritas", "w-s0", "created"]) {
  test(`4 generations of nested forks on ${worldId}: every ancestor stays byte-identical`, () => {
    let s = seedState(1);
    if (worldId === "created") {
      const w = toWorld(sampleWorld("What if rain fell upward?"), { id: "w-new", question: "What if rain fell upward?", tones: [], creator: "You", now: 5, source: { mode: "demo" } });
      s = addWorld(s, w, "t-new", 5);
    }
    const wid = worldId === "created" ? "w-new" : worldId;
    let parent = originalOf(s, wid)!;
    const snaps = new Map<string, string>([[parent.id, JSON.stringify(parent)]]);
    for (const [i, c] of (["A", "B", "C", "A"] as const).entries()) {
      const r = fork(s, parent.id, c, `t-g${i}`);
      s = r.state;
      assert.equal(r.timeline.parentId, parent.id);
      assert.equal(inheritedEvents(r.timeline).length, parent.events.length, "inherits everything up to the branch point");
      assert.equal(uniqueEvents(r.timeline).length, 5);
      assert.ok(r.timeline.pending, "next decision present");
      assert.deepEqual(r.timeline.events.slice(0, parent.events.length), parent.events);
      for (const [id, snap] of snaps) assert.equal(JSON.stringify(s.timelines.find((t) => t.id === id)), snap, `ancestor ${id} modified`);
      snaps.set(r.timeline.id, JSON.stringify(r.timeline));
      parent = r.timeline;
    }
    assert.equal(decisionDepth(parent), 4);
    assert.equal(new Set(s.timelines.map((t) => t.id)).size, s.timelines.length, "unique timeline ids");
    assert.equal(validateState(JSON.parse(JSON.stringify(s))).success, true, "valid after JSON round-trip");
  });
}

test("forking the same choice twice gives distinct timelines with numbered labels", () => {
  let s = seedState(1);
  s = fork(s, "t-veritas", "A", "t-1").state;
  s = fork(s, "t-veritas", "A", "t-2").state;
  s = fork(s, "t-veritas", "A", "t-3").state;
  assert.deepEqual(s.timelines.filter((t) => t.parentId === "t-veritas").map((t) => t.label), ["The Open World", "The Open World (2)", "The Open World (3)"]);
});

test("sibling forks are independent of each other", () => {
  const s0 = seedState(1);
  const a = fork(s0, "t-veritas", "A", "t-a");
  const b = fork(a.state, "t-veritas", "B", "t-b");
  assert.equal(JSON.stringify(b.state.timelines.find((t) => t.id === "t-a")), JSON.stringify(a.timeline));
  assert.notDeepEqual(a.timeline.characterStates, b.timeline.characterStates);
});

test("invalid forks throw typed DomainErrors", () => {
  const s = seedState(1);
  assert.throws(() => fork(s, "nope", "A", "x"), (e: unknown) => e instanceof Error);
  const tl = s.timelines[0];
  const content = buildTemplateFork({ world: s.worlds[0], parent: tl, choice: tl.pending!.choices[0], depth: 0 });
  assert.throws(() => applyFork(s, "nope", "A", content, "x", 1), (e) => e instanceof DomainError && e.code === "NOT_FOUND");
  const closed = { ...s, timelines: s.timelines.map((t) => (t.id === "t-veritas" ? { ...t, pending: null } : t)) };
  assert.throws(() => applyFork(closed, "t-veritas", "A", content, "x", 1), (e) => e instanceof DomainError && e.code === "NO_DECISION");
});

test("app state survives a JSON round-trip unchanged (persistence format)", () => {
  const s = seedState(7);
  assert.deepEqual(AppStateSchema.parse(JSON.parse(JSON.stringify(s))), s);
});
