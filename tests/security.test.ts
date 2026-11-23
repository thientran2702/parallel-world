import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" || e.name === ".next" || e.name === "legacy" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(root).filter((f) => /\.(ts|tsx|mjs|json|md|css|example)$/.test(f) || f.endsWith(".env.example"));
const rel = (f: string) => path.relative(root, f);
const clientSide = (f: string) => /^src\/(components|lib\/client|lib\/domain)\//.test(rel(f)) || (/^src\/app\//.test(rel(f)) && !rel(f).startsWith("src/app/api/"));

test("browser-side code never imports server or AI modules", () => {
  for (const f of files.filter(clientSide).filter((f) => /\.tsx?$/.test(f))) {
    const src = fs.readFileSync(f, "utf8");
    assert.ok(!/from\s+["'][^"']*(lib\/ai|lib\/server|\.\.\/ai|\.\.\/server)[^"']*["']/.test(src), `${rel(f)} imports server-only code`);
  }
});

test("process.env and API-key variable names appear only in server files", () => {
  const allowed = new Set(["src/lib/ai/config.ts", "src/lib/supabase.ts", "src/app/api/worlds/generate/route.ts", "src/app/api/health/route.ts", "src/app/api/turn/route.ts"]);
  for (const f of files.filter((f) => /^src\//.test(rel(f)) && /\.tsx?$/.test(f))) {
    const src = fs.readFileSync(f, "utf8");
    if (/process\.env|OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY/.test(src)) assert.ok(allowed.has(rel(f)), `${rel(f)} touches env/keys`);
  }
});

test("NEXT_PUBLIC_ variables are limited to Supabase credentials; no hard-coded secrets", () => {
 for (const f of files.filter((f) => !rel(f).replace(/\\/g, "/").startsWith("tests/") && !f.endsWith(".md"))) {
    const src = fs.readFileSync(f, "utf8");
    const publicVars = [...src.matchAll(/NEXT_PUBLIC_[A-Z0-9_]+/g)].map((match) => match[0]);
    assert.ok(publicVars.every((name) => name === "NEXT_PUBLIC_SUPABASE_URL" || name === "NEXT_PUBLIC_SUPABASE_ANON_KEY" || name === "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), `${rel(f)} uses an unexpected NEXT_PUBLIC_ variable`);
    assert.ok(!/sk-[A-Za-z0-9_-]{20,}/.test(src) && !/sk-ant-[A-Za-z0-9_-]{10,}/.test(src), `${rel(f)} looks like it contains a key`);
  }
});

test(".env.example documents every variable the server reads, with no values for secrets", () => {
  const ex = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  const cfg = fs.readFileSync(path.join(root, "src/lib/ai/config.ts"), "utf8");
  const used = [...new Set([...cfg.matchAll(/env\.([A-Z_]+)/g)].map((m) => m[1]))];
  assert.ok(used.length >= 9);
  for (const v of used) assert.match(ex, new RegExp(`^${v}=`, "m"), `${v} missing from .env.example`);
  assert.match(ex, /^OPENAI_API_KEY=$/m); assert.match(ex, /^ANTHROPIC_API_KEY=$/m);
  assert.match(ex, /^GEMINI_API_KEY=$/m);
  assert.match(ex, /^NEXT_PUBLIC_SUPABASE_URL=$/m);
  assert.match(ex, /^NEXT_PUBLIC_SUPABASE_ANON_KEY=$/m);
  assert.match(ex, /^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$/m);
});

test(".gitignore keeps real env files out of git", () => {
  const gi = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
  assert.match(gi, /^\.env\.local$/m); assert.match(gi, /^\.env$/m);
});
