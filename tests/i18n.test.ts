import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { LOCALES, LOCALE_NAMES, LANG_STORAGE_KEY, isLocale, type Locale } from "../src/lib/i18n/locales";
import { MESSAGES, translate } from "../src/lib/i18n/translate";
import { loadLocale, saveLocale } from "../src/lib/i18n/storage";
import { looksLike } from "../src/lib/i18n/detect";
import { DEMO } from "../src/lib/i18n/content/demo";
import { FORK } from "../src/lib/i18n/content/fork";
import { demoWorldContent } from "../src/lib/domain/demoWorld";
import { CATEGORIES, TONES, WorldContentSchema } from "../src/lib/domain/schema";

const NON_EN = LOCALES.filter((l) => l !== "en");
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const SCRIPT: Record<string, RegExp> = { zh: /\p{Script=Han}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, ko: /\p{Script=Hangul}/u };

test("five locales, English first and default, native names for the selector", () => {
  assert.deepEqual([...LOCALES], ["en", "vi", "zh", "ja", "ko"]);
  assert.deepEqual(LOCALE_NAMES, { en: "English", vi: "Tiếng Việt", zh: "简体中文", ja: "日本語", ko: "한국어" });
  assert.ok(isLocale("ja") && !isLocale("fr") && !isLocale(null));
});

test("every locale defines exactly the same message keys as English", () => {
  const base = Object.keys(MESSAGES.en).sort();
  for (const l of NON_EN) assert.deepEqual(Object.keys(MESSAGES[l]).sort(), base, `${l} keys differ`);
  assert.ok(base.length > 150);
});

test("no empty strings and identical {placeholders} in every locale", () => {
  for (const [k, en] of Object.entries(MESSAGES.en))
    for (const l of NON_EN) {
      const v = (MESSAGES[l] as Record<string, string>)[k];
      assert.ok(v && v.trim().length > 0, `${l}.${k} is empty`);
      assert.equal(placeholders(v), placeholders(en), `${l}.${k} placeholders differ`);
    }
});

test("translations are real: >= 95% of strings differ from English and use the locale's script", () => {
  for (const l of NON_EN) {
    const keys = Object.keys(MESSAGES.en);
    const same = keys.filter((k) => (MESSAGES[l] as Record<string, string>)[k] === (MESSAGES.en as Record<string, string>)[k]);
    assert.ok(same.length / keys.length < 0.05, `${l}: ${same.length} untranslated: ${same.slice(0, 5)}`);
    if (SCRIPT[l]) { const miss = keys.filter((k) => !SCRIPT[l].test((MESSAGES[l] as Record<string, string>)[k])); assert.ok(miss.length / keys.length < 0.03, `${l} strings without ${l} script: ${miss.slice(0, 5)}`); }
  }
});

test("every category, tone and tab has a label in every locale", () => {
  for (const l of LOCALES) {
    for (const c of CATEGORIES) assert.notEqual(translate(l, `category.${c}`), `category.${c}`);
    for (const x of TONES) assert.notEqual(translate(l, `tone.${x}`), `tone.${x}`);
    for (const tab of ["Overview", "Rules", "History", "Characters", "Locations", "Events", "Timeline", "Forks", "Community"]) assert.notEqual(translate(l, `world.tab.${tab}`), `world.tab.${tab}`);
    for (const code of ["NETWORK", "AUTH", "TIMEOUT", "INVALID_OUTPUT", "BAD_RESPONSE", "UNKNOWN", "TOO_MANY_REQUESTS"]) assert.notEqual(translate(l, `error.${code}`), `error.${code}`);
  }
});

test("translate(): interpolation, English fallback, key fallback, no state", () => {
  assert.equal(translate("en", "world.fork", { id: "A", title: "X" }), "Fork A: X");
  assert.equal(translate("ja", "world.fork", { id: "B", title: "Y" }), "分岐 B：Y");
  assert.equal(translate("vi", "common.explorers", { n: 5 }), "5 người khám phá");
  assert.equal(translate("en", "no.such.key"), "no.such.key");
  assert.equal(translate("en", "common.explorers"), "{n} explorers", "missing params leave the placeholder");
  assert.equal(translate("zh" as Locale, "nav.discover"), translate("zh", "nav.discover"));
});

test("language preference: defaults to English, persists, ignores junk, survives broken storage", () => {
  const mem = new Map<string, string>();
  const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
  assert.equal(loadLocale(store), "en");
  saveLocale("ko", store); assert.equal(loadLocale(store), "ko");
  assert.deepEqual([...mem.keys()], [LANG_STORAGE_KEY], "only the language key is written");
  mem.set(LANG_STORAGE_KEY, "klingon"); assert.equal(loadLocale(store), "en");
  const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
  assert.equal(loadLocale(broken), "en"); assert.doesNotThrow(() => saveLocale("ja", broken));
  assert.equal(loadLocale(undefined), "en");
});

test("language detector accepts matching text and rejects the wrong language", () => {
  const sample: Record<Locale, string> = {
    en: "A world where rivers run uphill and every city must learn to follow the water.",
    vi: "Một thế giới nơi các dòng sông chảy ngược lên cao và mọi thành phố phải học cách đi theo dòng nước.",
    zh: "这是一个河流向上流淌的世界，每一座城市都必须学会追随流水而居。",
    ja: "川が上へ流れる世界。すべての都市は、水の流れに従って暮らすことを学ばなければならない。",
    ko: "강이 위로 흐르는 세상. 모든 도시는 물의 흐름을 따라 살아가는 법을 배워야 한다.",
  };
  for (const l of LOCALES) for (const m of LOCALES) assert.equal(looksLike(sample[l], m), l === m, `text in ${l} judged as ${m}`);
});

test("demo generator writes valid worlds in every language and genre", () => {
  const questions: Record<Locale, string> = { en: "What if rivers ran uphill?", vi: "Nếu các dòng sông chảy ngược lên cao thì sao?", zh: "假如河流向上流会怎样？", ja: "もし川が上へ流れたら？", ko: "만약 강이 위로 흐른다면?" };
  const seen = new Set<string>();
  for (const l of LOCALES) for (const genre of CATEGORIES) {
    const w = demoWorldContent({ question: questions[l], genre, tones: ["Dark", "Gritty"], language: l });
    assert.equal(WorldContentSchema.safeParse(w).success, true, `${l}/${genre} invalid`);
    assert.equal(w.category, genre);
    assert.ok(looksLike([w.description, w.premise, w.coreConcept, w.society].join(" "), l), `${l}/${genre}: text not in ${l}`);
    assert.equal(new Set(w.characters.map((c) => c.id)).size, 4, `${l}: character ids must be unique even for non-Latin names`);
    if (genre === "Fantasy") seen.add(w.description);
  }
  assert.equal(seen.size, 5, "each language produces different text");
  const ja = demoWorldContent({ question: questions.ja, genre: "Fantasy", tones: [], language: "ja" });
  assert.match(ja.premise, /川が上へ流れたら/); assert.ok(!/^もし/.test(ja.premise), "question opener stripped");
});

test("demo and fork templates are complete for every locale", () => {
  for (const l of LOCALES) {
    const d = DEMO[l], f = FORK[l];
    assert.equal(d.rules.length, 5); assert.equal(d.history.length, 4); assert.equal(d.choices.length, 3); assert.equal(d.names.length, 8);
    assert.equal(f.titles.length, 4); assert.equal(f.society.length, 4); assert.equal(f.next.length, 3); assert.equal(f.choices.length, 3);
    for (const c of CATEGORIES) assert.ok(d.genre[c], `${l} genre ${c}`);
    for (const x of TONES) assert.ok(d.tone[x], `${l} tone ${x}`);
    assert.ok(/\{premise\}/.test(d.event[1]) && /\{choice\}/.test(f.conflict));
  }
});

// ---- static guards: translations stay out of logic, and the UI has no hard-coded English ----
const root = path.resolve(import.meta.dirname, "..");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const rel = (f: string) => path.relative(root, f);

test("src/lib/i18n is self-contained: no imports from app logic, UI, AI or server code", () => {
  for (const f of walk(path.join(root, "src/lib/i18n")).filter((f) => f.endsWith(".ts"))) {
    for (const m of fs.readFileSync(f, "utf8").matchAll(/from\s+["']([^"']+)["']/g)) {
      const target = path.resolve(path.dirname(f), m[1]);
      assert.ok(m[1].startsWith(".") ? target.includes(path.join("src", "lib", "i18n")) : true, `${rel(f)} imports ${m[1]}`);
    }
  }
});

test("no hard-coded English UI text in components and pages (all text goes through t())", () => {
  const ALLOWED = new Set(["PARALLEL WORLD"]);
  const files = [...walk(path.join(root, "src/components")), ...walk(path.join(root, "src/app")).filter((f) => !f.includes("/api/"))].filter((f) => f.endsWith(".tsx"));
  const bad: string[] = [];
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const m of src.matchAll(/(?<=[\w"'}\/])>([^<>{}\n=;()]*[A-Za-z]{3,}[^<>{}\n=;()]*)</g)) { const txt = m[1].trim(); if (txt && !ALLOWED.has(txt)) bad.push(`${rel(f)}: text "${txt}"`); }
    for (const m of src.matchAll(/\b(placeholder|aria-label|title|alt)="([^"]*[A-Za-z]{3,}[^"]*)"/g)) bad.push(`${rel(f)}: ${m[1]}="${m[2]}"`);
  }
  assert.deepEqual(bad, []);
});

test("components only reach the dictionary through the i18n provider (no direct MESSAGES imports)", () => {
  for (const f of walk(path.join(root, "src/components")).filter((f) => f.endsWith(".tsx") || f.endsWith(".ts")))
    assert.ok(!/MESSAGES/.test(fs.readFileSync(f, "utf8")), rel(f));
});
