import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { migrateV1 } from "../src/lib/domain/migrate";
import { AppStateSchema } from "../src/lib/domain/schema";
import { deepFreeze } from "./helpers";

const raw = JSON.parse(fs.readFileSync(new URL("./fixtures/pw-v1.json", import.meta.url), "utf8"));
// The fixture is a real localStorage dump from the Phase 1.1 app: 9 worlds, 17 timelines, 8 forks (nested), a created world, a like, a comment and a follow.

test("fixture is a genuine Phase 1.1 export", () => {
  assert.equal(raw.worlds.length, 9); assert.equal(raw.tls.length, 17); assert.equal(raw.tls.filter((t: any) => t.parent).length, 8);
});

test("migrates the Phase 1.1 state without errors and without mutating the input", () => {
  const frozen = deepFreeze(JSON.parse(JSON.stringify(raw)));
  const r = migrateV1(frozen);
  assert.ok(r.ok, r.ok ? "" : r.error);
  if (!r.ok) return;
  assert.equal(r.state.worlds.length, 9); assert.equal(r.state.timelines.length, 17);
  assert.equal(AppStateSchema.safeParse(r.state).success, true);
});

test("every world, timeline, fork parent and event count is preserved", () => {
  const r = migrateV1(raw); assert.ok(r.ok); if (!r.ok) return;
  const s = r.state;
  for (const ow of raw.worlds) assert.ok(s.worlds.some((w) => w.id === ow.id), `world ${ow.id}`);
  for (const ot of raw.tls) {
    const t = s.timelines.find((x) => x.id === ot.id)!;
    assert.ok(t, `timeline ${ot.id}`);
    assert.equal(t.parentId, ot.parent ?? null);
    assert.equal(t.label, ot.label);
    assert.equal(t.events.length, ot.events.length);
    assert.deepEqual(t.events.map((e) => e.title), ot.events.map((e: any) => e.t));
    assert.equal(t.pending?.title, ot.pending?.title);
  }
});

test("forks gain branch points and inherited-vs-unique origin ids across generations", () => {
  const r = migrateV1(raw); assert.ok(r.ok); if (!r.ok) return;
  const s = r.state;
  for (const ot of raw.tls.filter((t: any) => t.parent)) {
    const t = s.timelines.find((x) => x.id === ot.id)!, p = s.timelines.find((x) => x.id === ot.parent)!;
    assert.equal(t.branchPoint!.parentEventCount, ot.inh);
    assert.equal(t.events.filter((e) => e.originTimelineId !== t.id).length, ot.inh, `inherited count of ${t.id}`);
    assert.deepEqual(t.events.slice(0, ot.inh).map((e) => e.text), p.events.slice(0, ot.inh).map((e) => e.text));
    assert.ok(t.events.slice(ot.inh).every((e) => e.originTimelineId === t.id));
  }
  // a grandchild must attribute grandparent events to the grandparent / original, not to its parent
  const gc = s.timelines.find((t) => { const p = s.timelines.find((x) => x.id === t.parentId); return p?.parentId; })!;
  const parent = s.timelines.find((x) => x.id === gc.parentId)!;
  assert.ok(gc.events.some((e) => e.originTimelineId === parent.parentId), "original's events keep the original as origin");
});

test("built-in world keeps stable character ids, rules, and its original timeline decision", () => {
  const r = migrateV1(raw); assert.ok(r.ok); if (!r.ok) return;
  const v = r.state.worlds.find((w) => w.id === "w-veritas")!;
  assert.deepEqual(v.characters.map((c) => c.id), ["elena", "mira", "kai", "oracle"]);
  assert.equal(v.rules.length, 6);
  assert.equal(r.state.timelines.find((t) => t.id === "t-veritas")!.pending!.title, "ORACLE’s Ultimatum");
  assert.equal(v.explorers >= 18420, true);
});

test("generated worlds keep their content; likes, comments, follows and active timelines carry over", () => {
  const r = migrateV1(raw); assert.ok(r.ok); if (!r.ok) return;
  const created = raw.worlds.find((w: any) => w.creator === "You");
  const m = r.state.worlds.find((w) => w.id === created.id)!;
  assert.equal(m.name, created.name); assert.equal(m.category, "Horror"); assert.equal(m.premise, created.premise);
  assert.equal(m.characters.length, created.chars.length);
  assert.equal(m.characters[0].goals[0], created.chars[0].goal);
  assert.equal(m.source.mode, "migrated");
  assert.equal(r.state.likes["w-veritas"], true);
  assert.deepEqual(r.state.comments["w-veritas"], ["Fixture comment"]);
  assert.ok(Object.values(r.state.follows).some(Boolean));
  assert.deepEqual(r.state.active, raw.active);
  assert.equal(r.state.mine[created.id].created, true);
});

test("garbage input is rejected cleanly", () => {
  for (const bad of [null, 5, "x", {}, { worlds: "x", tls: [] }, { worlds: [], tls: null }]) assert.equal(migrateV1(bad).ok, false);
  const broken = JSON.parse(JSON.stringify(raw)); broken.worlds[1].rules = [];
  assert.equal(migrateV1(broken).ok, false, "schema violations are reported, not hidden");
});
