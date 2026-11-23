// Test harness server: bundles the REAL components + REAL API handlers (Next.js itself is replaced by small shims).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { generateHandler, healthHandler } from "../../src/lib/server/handlers";
import { createRateLimiter } from "../../src/lib/server/rateLimit";
import { demoWorldContent } from "../../src/lib/domain/demoWorld";
import type { FetchLike } from "../../src/lib/ai/provider";

const root = path.resolve(import.meta.dirname, "../..");
const PORT = Number(process.env.PORT ?? 8130);
let mode: "demo" | "ai-ok" | "ai-flaky" | "ai-auth" = "demo";
let flakyHits = 0, aiCalls = 0;

const fakeFetch: FetchLike = async (_url, init) => {
  aiCalls++;
  if (mode === "ai-auth") return { ok: false, status: 401, text: async () => '{"error":"invalid key"}' };
  if (mode === "ai-flaky" && flakyHits++ === 0) return { ok: false, status: 503, text: async () => "overloaded" };
  const user = JSON.parse(init.body).messages[1].content as string;
  const input = JSON.parse(/INPUT_JSON: (\{.*\})/.exec(user)![1]);
  const w = demoWorldContent(input);
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: JSON.stringify({ ...w, name: "AI " + w.name }) } }] }) };
};

const bundle = await build({
  entryPoints: [path.join(root, "tests/ui/entry.tsx")], bundle: true, write: false, format: "iife", jsx: "automatic", target: "es2022", logLevel: "error",
  alias: { "@": path.join(root, "src"), "next/link": path.join(root, "tests/ui/shims/next-link.tsx"), "next/navigation": path.join(root, "tests/ui/shims/next-navigation.ts") },
  define: { "process.env.NODE_ENV": '"development"' },
});
const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8").replace(/@tailwind [a-z]+;/g, "");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>PARALLEL WORLD</title><style>${css}</style></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>`;

const limiter = createRateLimiter(1000);
const gen = () => generateHandler({ env: mode === "demo" ? {} : { OPENAI_API_KEY: "sk-test" }, fetchImpl: fakeFetch, limiter });
const read = (req: http.IncomingMessage) => new Promise<string>((r) => { let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => r(b)); });
async function send(res: http.ServerResponse, r: Response) { res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text()); }

http.createServer(async (req, res) => {
  const url = new URL(req.url!, "http://x");
  if (url.pathname === "/bundle.js") { res.writeHead(200, { "content-type": "text/javascript" }); return void res.end(bundle.outputFiles[0].text); }
  if (url.pathname === "/__mode") { mode = url.searchParams.get("m") as typeof mode; flakyHits = 0; aiCalls = 0; return void res.end("ok"); }
  if (url.pathname === "/__calls") return void res.end(String(aiCalls));
  if (url.pathname === "/api/health") return void (await send(res, await healthHandler({ env: mode === "demo" ? {} : { OPENAI_API_KEY: "sk-test" } })()));
  if (url.pathname === "/api/worlds/generate" && req.method === "POST") return void (await send(res, await gen()(new Request("http://x/api", { method: "POST", body: await read(req) }))));
  res.writeHead(200, { "content-type": "text/html" }); res.end(html);
}).listen(PORT, () => console.log("harness on " + PORT));
