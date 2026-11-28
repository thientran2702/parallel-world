// Browser tests of the real React components + real API handlers (Next.js replaced by shims). Run: node tests/ui/ui.e2e.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("/opt/npm-tools/node_modules/playwright")); }
const PORT = 20000 + Math.floor(Math.random() * 20000), BASE = `http://localhost:${PORT}`;
const fixture = fs.readFileSync(new URL("../fixtures/pw-v1.json", import.meta.url), "utf8");
const srv = spawn("node", ["--import", "tsx", "tests/ui/server.mts"], { env: { ...process.env, PORT: String(PORT) }, stdio: "ignore" });
for (let i = 0; i < 60; i++) { try { await fetch(BASE + "/api/health"); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
const mode = (m) => fetch(`${BASE}/__mode?m=${m}`);
process.on("exit", () => srv.kill());
await mode("demo");
const calls = async () => Number(await (await fetch(`${BASE}/__calls`)).text());

const res = []; let page, errors = [];
const as = (c, m) => { if (!c) throw new Error(m); };
const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => p.localeCompare(q))) : v));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function t(name, fn) { const e0 = errors.length; try { await fn(); as(errors.length === e0, "JS errors: " + errors.slice(e0).join(" | ")); res.push([1, name]); } catch (e) { res.push([0, name + " -> " + e.message.split("\n")[0]]); } }
const S = () => page.evaluate(() => JSON.parse(localStorage.getItem("pw-v2")));
const nav = async (p) => { await page.evaluate((p) => { history.pushState({}, "", p); dispatchEvent(new PopStateEvent("popstate")); }, p); await page.waitForTimeout(120); };
const path = () => page.evaluate(() => location.pathname);
const main = () => page.locator("main").innerText();
const tab = (k) => page.click(`.tabs button[data-v="${k}"]`);
async function fresh(ctx, url = "/") { page = await ctx.newPage(); errors = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_|fonts/.test(m.text())) errors.push(m.text()); }); page.on("dialog", (d) => d.accept()); await page.goto(BASE + url); await page.waitForSelector(".hero,.tabs,#q"); }
const snapAll = (s, wid) => Object.fromEntries(s.timelines.filter((x) => x.worldId === wid).map((x) => [x.id, JSON.stringify(x)]));
async function forkChain(wid) {
  await nav("/w/" + wid); await page.waitForSelector(".tabs");
  if (await page.locator("[data-act=fork-main]").count()) await page.click("[data-act=fork-main]");
  let before = await S(); const orig = before.timelines.find((x) => x.worldId === wid && !x.parentId); let parent = orig;
  for (const c of ["A", "B", "C", "A"]) {
    await tab("Overview"); const snaps = snapAll(await S(), wid);
    await page.click(`.opt[data-c="${c}"]`); const s = await S(); const n = s.timelines[s.timelines.length - 1];
    as(n.parentId === parent.id, "parent link"); as(n.events.slice(0, parent.events.length).every((e, i) => eq(e, parent.events[i])), "inherited events differ");
    as(n.events.filter((e) => e.originTimelineId !== n.id).length === parent.events.length, "inherited count"); as(n.events.filter((e) => e.originTimelineId === n.id).length === 5, "unique count");
    as(n.branchPoint.parentEventCount === parent.events.length, "branch point"); as(!!n.pending, "next decision");
    for (const id in snaps) as(JSON.stringify(s.timelines.find((x) => x.id === id)) === snaps[id], `ancestor/sibling ${id} modified`);
    as(s.active[wid] === n.id, "active"); as(await page.locator(".tabs button.on").innerText() === "Timeline", "lands on Timeline tab");
    as(await page.locator(".ev.shared").count() === parent.events.length && await page.locator(".branchpt").count() === 1, "shared/branch markers"); parent = n;
  }
}
const sizes = [[1280, 900, "desktop"], [768, 1024, "tablet"], [375, 740, "mobile"]];
const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await fresh(ctx);

await t("Initial load seeds 8 worlds / 8 timelines and writes pw-v2", async () => { const s = await S(); as(s.version === 2 && s.worlds.length === 8 && s.timelines.length === 8, "state"); as(await page.locator(".card").count() > 8, "cards"); });
await t("Nav: all 6 items open the right page and highlight", async () => {
  const want = { "Create World": "#q", "My Worlds": "h1:has-text('My worlds')", "World Events": "h1:has-text('World events')", Community: "h1:has-text('Community')", Profile: "h1:has-text('Profile')", Discover: ".hero" };
  for (const k in want) { await page.click(`nav a:has-text("${k}")`); await page.waitForSelector(want[k], { timeout: 2000 }); as(await page.locator("nav a.on").innerText() === k, "active " + k); } });
await t("Hero buttons, card Explore links and daily question work", async () => {
  await page.click('.hero a:has-text("Create a world")'); await page.waitForSelector("#q"); await nav("/");
  await page.click('.hero a:has-text("Explore the worlds")'); await page.waitForSelector(".dec"); as(await path() === "/w/w-veritas", "path"); await nav("/");
  await page.locator('.card a:has-text("Explore")').nth(3).click(); await page.waitForSelector(".tabs");
  await nav("/"); await page.click("[data-act=daily]"); await page.waitForSelector("#q"); as((await page.inputValue("#q")).length > 8 && (await path()) === "/create", "daily prefill"); });
await t("Discover: every category chip works", async () => { await nav("/"); for (const c of ["Fantasy", "Science Fiction", "Horror", "Dystopian", "Mystery", "Realistic", "Surreal", "All"]) { await page.click(`[data-act=filter][data-v="${c}"]`); as(await page.locator(".card, .note").count() > 0, c); } });
await t("Legacy Phase 1 share link /#w-veritas redirects to /w/w-veritas", async () => { await page.goto(BASE + "/#w-veritas"); await page.waitForSelector(".tabs"); as(await path() === "/w/w-veritas", "path " + await path()); await nav("/"); });
await t("Create (demo mode): banner, validation, Enter key, genre/tone, loading, saved world labelled demo", async () => {
  await nav("/create"); await page.waitForSelector("[data-testid=demo-banner]"); await page.fill("#q", ""); await page.click("#go"); as(/at least 8/.test(await page.locator("#err").innerText()), "empty err");
  await page.fill("#q", "What if rain fell upward in Hanoi?"); as((await page.locator("#err").innerText()) === "", "error clears");
  await page.click('[data-act=genre][data-v="Horror"]'); await page.click('[data-act=tone][data-v="Dark"]'); await page.click('[data-act=tone][data-v="Gritty"]');
  await page.route("**/api/worlds/generate", async (r) => { await new Promise((x) => setTimeout(x, 600)); r.continue().catch(() => {}); });
  await page.click("#go"); as(await page.locator(".spin").count() >= 1 && await page.locator("#go").isDisabled() && /Generating/.test(await page.locator("#go").innerText()), "loading state");
  await page.waitForFunction(() => /^\/w\/w-/.test(location.pathname) && location.pathname !== "/w/w-veritas"); await page.waitForSelector(".tabs"); await page.unroute("**/api/worlds/generate");
  const s = await S(); const w = s.worlds.find((x) => x.creator === "You"); as(w.category === "Horror" && w.tones.length === 2 && w.source.mode === "demo", "world meta");
  as(s.timelines.some((x) => x.worldId === w.id && !x.parentId), "timeline"); as(/demo-generated/.test(await main()), "demo label"); });
await t("Create: Enter submits, Surprise Me fills, XSS-style text is escaped", async () => {
  await nav("/create"); await page.click("[data-act=surprise]"); as((await page.inputValue("#q")).length > 8, "surprise");
  await page.fill("#q", 'What if <img src=x onerror="window.__x=1"> happened?'); await page.press("#q", "Enter"); await page.waitForSelector(".tabs"); await page.waitForTimeout(200); as(!(await page.evaluate(() => window.__x)), "script ran"); });
await t("Create (AI mode): AI banner, AI-generated label, provider recorded", async () => {
  await mode("ai-ok"); await nav("/"); await nav("/create"); await page.reload(); await page.waitForSelector("[data-testid=ai-banner]");
  await page.fill("#q", "What if clocks grew on trees?"); await page.click("#go"); await page.waitForSelector(".tabs"); await page.waitForFunction(() => /AI-generated/.test(document.body.innerText));
  const s = await S(); const w = s.worlds.at(-1); as(w.name.startsWith("AI ") && w.source.mode === "ai" && w.source.provider === "openai", "source " + JSON.stringify(w.source)); as(await calls() === 1, "one provider call"); });
await t("Create: transient provider failure is retried automatically and succeeds", async () => {
  await mode("ai-flaky"); await nav("/create"); await page.fill("#q", "What if bridges were alive?"); await page.click("#go"); await page.waitForSelector(".tabs", { timeout: 8000 }); as(await calls() === 2, "calls " + await calls()); });
await t("Create: auth error shows a clear message, no Retry button, nothing saved", async () => {
  await mode("ai-auth"); const n = (await S()).worlds.length; await nav("/create"); await page.fill("#q", "What if bells never rang?"); await page.click("#go"); await page.waitForSelector("[role=alert] .err:has-text('API key')");
  as(await page.locator("[data-act=retry]").count() === 0, "retry shown for non-retryable"); as(!(await page.locator("#go").isDisabled()), "button re-enabled"); as((await S()).worlds.length === n, "world saved on error"); });
await t("Create: network failure shows Retry; Retry succeeds once the network is back", async () => {
  await mode("ai-ok"); await nav("/create"); await page.fill("#q", "What if maps could lie?");
  await page.route("**/api/worlds/generate", (r) => r.abort()); await page.click("#go"); await page.waitForSelector("[data-act=retry]", { timeout: 9000 }); as(/Could not reach/.test(await main()), "message");
  await page.unroute("**/api/worlds/generate"); await page.click("[data-act=retry]"); await page.waitForSelector(".tabs", { timeout: 8000 }); });
await t("Create: malformed server response is rejected client-side", async () => {
  await nav("/create"); await page.fill("#q", "What if salt could sing?"); const n = (await S()).worlds.length;
  await page.route("**/api/worlds/generate", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ world: { name: "x" }, meta: { mode: "ai" } }) }));
  await page.click("#go"); await page.waitForSelector("[role=alert] .err:has-text('unexpected shape')"); as((await S()).worlds.length === n, "saved"); await page.unroute("**/api/worlds/generate"); });
await t("Create: double-click sends exactly one request; inputs are locked while loading", async () => {
  await mode("ai-ok"); await nav("/create"); await page.fill("#q", "What if doors remembered us?"); let n = 0; page.on("request", (r) => { if (r.url().includes("/api/worlds/generate")) n++; });
  await page.route("**/api/worlds/generate", async (r) => { await new Promise((x) => setTimeout(x, 500)); r.continue().catch(() => {}); });
  await page.click("#go"); await page.click("#go", { force: true }).catch(() => {}); as(await page.locator("#q").isDisabled(), "input locked"); await page.waitForSelector(".tabs"); as(n === 1, "requests " + n); await page.unroute("**/api/worlds/generate"); });
await t("World page: all 9 tabs render and highlight", async () => { await nav("/w/w-veritas"); for (const k of ["Overview", "Rules", "History", "Characters", "Locations", "Events", "Timeline", "Forks", "Community"]) { await tab(k); as((await main()).length > 150, k + " empty"); as(await page.locator(".tabs button.on").innerText() === k, k); } });
await t("Built-in world content intact: rules, characters, conflicts, three choices with consequences", async () => {
  await tab("Overview"); const m = await main(); as(/Humans cannot knowingly tell lies/.test(m) && /ORACLE’s Ultimatum/.test(m) && /Major conflicts/.test(m), "overview");
  as(await page.locator(".opt").count() === 3 && /THE MACHINE TRUTH/.test(m) && /Trust shifts to a machine/.test(m), "choices"); await tab("Rules"); as(await page.locator(".ev").count() === 6, "6 rules"); await tab("Characters"); as(/Dr\. Elena Voss/.test(await main()) && /ORACLE/.test(await main()), "chars"); });
await t("Community tab: like toggles, empty comment errors, comment saved & escaped", async () => {
  await tab("Community"); await page.click("[data-act=like]"); as(/Liked/.test(await page.locator("[data-act=like]").innerText()), "liked"); await page.click("[data-act=like]");
  await page.click("[data-act=comment]"); as(/Write something/.test(await page.locator("#err").innerText()), "empty err"); await page.fill("#cm", "Great world <b>x</b>"); await page.click("[data-act=comment]"); as(/Great world/.test(await page.locator(".ev").first().innerText()) && await page.locator(".ev b").count() === 0, "comment"); });
await t("Copy share link gives feedback", async () => { await page.click("[data-act=copy]"); await page.waitForSelector(".toast"); });
await t("Fork A/B/C on the built-in world: distinct labels & next decisions; original untouched", async () => {
  await nav("/w/w-veritas"); const orig0 = JSON.stringify((await S()).timelines.find((x) => x.id === "t-veritas")); const labels = [], nexts = [];
  for (const c of ["A", "B", "C"]) { await tab("Overview"); if (await page.locator("[data-act=fork-main]").count()) await page.click("[data-act=fork-main]"); await page.click(`.opt[data-c="${c}"]`); const n = (await S()).timelines.at(-1); labels.push(n.label); nexts.push(n.pending.title); }
  as(new Set(labels).size === 3 && eq(nexts, ["The Reckoning", "The Quiet Network", "The Verification Act"]), "labels " + labels); as(JSON.stringify((await S()).timelines.find((x) => x.id === "t-veritas")) === orig0, "original changed"); });
await t("Nested forks (4 generations) on the built-in world: ancestors/siblings never modified", () => forkChain("w-veritas"));
await t("Nested forks (4 generations) on a sample world", () => forkChain("w-s0"));
await t("Nested forks (4 generations) on a user-created world", async () => { const s = await S(); await forkChain(s.worlds.find((w) => w.creator === "You").id); });
await t("Timeline tab separates shared history, branch point and unique events; character states are per-timeline", async () => {
  await nav("/w/w-veritas"); await tab("Timeline"); const s = await S(); const tl = s.timelines.find((x) => x.id === s.active["w-veritas"]);
  as(await page.locator(".ev.shared").count() === tl.branchPoint.parentEventCount, "shared"); as(/Shared history from/.test(await main()) && /Unique to this timeline/.test(await main()) && /Branch point/.test(await main()), "headings");
  as(await page.locator(".ev:not(.shared)").count() === tl.events.length - tl.branchPoint.parentEventCount, "unique"); as(/Character states in this timeline/.test(await main()), "char states");
  await tab("Forks"); await page.click('[data-act=open][data-t="t-veritas"]'); as(/Original timeline events/.test(await main()) && await page.locator(".branchpt").count() === 0, "original view"); await tab("Characters"); as(/Mood in this timeline: Afraid/.test(await main()), "original mood unchanged"); });
await t("Original timeline: 'Back to original' hidden while viewing it", async () => { as(await page.locator("[data-act=fork-main]").count() === 0, "visible"); });
await t("Persistence: full reload keeps worlds, timelines, active timeline, likes, comments", async () => {
  const a = await S(); await page.reload(); await page.waitForSelector(".tabs,.hero"); await page.waitForTimeout(200); as(canon(a) === canon(await S()), "state differs");
  await nav("/w/w-veritas"); await tab("Community"); as(/Great world/.test(await main()), "comment"); await tab("Forks"); as(await page.locator(".grid .card").count() === a.timelines.filter((x) => x.worldId === "w-veritas").length, "forks"); });
await t("My Worlds: sections populated; Open timeline lands on the Timeline tab", async () => {
  await nav("/mine"); as(await page.locator(".grid .card").count() > 0, "empty"); const b = page.locator("[data-act=open]").first(); const tid = await b.getAttribute("data-t"); await b.click(); await page.waitForSelector(".ev");
  as(await page.locator(".tabs button.on").innerText() === "Timeline", "tab"); as(Object.values((await S()).active).includes(tid), "active"); });
await t("World Events and Community/Profile pages work", async () => {
  await nav("/events"); as(await page.locator("a:has-text('Decide')").count() >= 8, "decide links"); await page.locator("a:has-text('Decide')").first().click(); await page.waitForSelector(".dec");
  await nav("/community"); await page.click("[data-act=follow]"); await page.reload(); await page.waitForSelector("h1"); as(/Following/.test(await main()), "follow persisted"); await nav("/profile"); as(/Forks made/.test(await main()), "profile"); });
await t("Unknown world shows a recovery message", async () => { await nav("/w/nope"); as(/wasn’t found/.test(await main()), "msg"); });

// ---------------- Phase 2.0.1: multilingual ----------------
const LANGS = ["en", "vi", "zh", "ja", "ko"], HTML = { en: "en", vi: "vi", zh: "zh-Hans", ja: "ja", ko: "ko" };
const EXP = {
  en: { nav: ["Discover", "Create World", "My Worlds", "World Events", "Community", "Profile"], hero: "Create a world.", titles: ["Create a world", "My worlds", "World events", "Community", "Profile"], tabs: ["Overview", "Rules", "History", "Characters", "Locations", "Events", "Timeline", "Forks", "Community"], toast: "New timeline created. The original is unchanged.", shared: "Unique to this timeline", unique: "Branch point" },
  vi: { nav: ["Khám phá", "Tạo thế giới", "Thế giới của tôi", "Sự kiện thế giới", "Cộng đồng", "Hồ sơ"], hero: "Tạo một thế giới.", titles: ["Tạo một thế giới", "Thế giới của tôi", "Sự kiện thế giới", "Cộng đồng", "Hồ sơ"], tabs: ["Tổng quan", "Quy luật", "Lịch sử", "Nhân vật", "Địa điểm", "Sự kiện", "Dòng thời gian", "Nhánh", "Cộng đồng"], toast: "Đã tạo dòng thời gian mới. Bản gốc không thay đổi.", shared: "Riêng của dòng thời gian này", unique: "Điểm rẽ nhánh" },
  zh: { nav: ["发现", "创建世界", "我的世界", "世界事件", "社区", "个人资料"], hero: "创造一个世界。", titles: ["创建世界", "我的世界", "世界事件", "社区", "个人资料"], tabs: ["概览", "规则", "历史", "角色", "地点", "事件", "时间线", "分支", "社区"], toast: "已创建新的时间线，原始时间线保持不变。", shared: "此时间线独有", unique: "分支点" },
  ja: { nav: ["探索", "世界を作る", "マイワールド", "ワールドイベント", "コミュニティ", "プロフィール"], hero: "世界を作ろう。", titles: ["世界を作る", "マイワールド", "ワールドイベント", "コミュニティ", "プロフィール"], tabs: ["概要", "法則", "歴史", "キャラクター", "場所", "イベント", "時間軸", "分岐", "コミュニティ"], toast: "新しい時間軸を作成しました。元の時間軸は変わりません。", shared: "この時間軸に固有", unique: "分岐点" },
  ko: { nav: ["탐색", "세계 만들기", "내 세계", "세계 이벤트", "커뮤니티", "프로필"], hero: "세계를 만드세요.", titles: ["세계 만들기", "내 세계", "세계 이벤트", "커뮤니티", "프로필"], tabs: ["개요", "규칙", "역사", "등장인물", "장소", "이벤트", "타임라인", "분기", "커뮤니티"], toast: "새 타임라인을 만들었습니다. 원본은 바뀌지 않았습니다.", shared: "이 타임라인만의 이벤트", unique: "분기점" },
};
const QS = { en: "What if rivers ran uphill?", vi: "Nếu các dòng sông chảy ngược lên cao thì sao?", zh: "假如河流向上流会怎样？", ja: "もし川が上へ流れたら？", ko: "만약 강이 위로 흐른다면?" };
const SCRIPTRE = { en: /^[\x00-\x7f’“”—…]+$/, vi: /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i, zh: /\p{Script=Han}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}]/u, ko: /\p{Script=Hangul}/u };
const setLang = async (l, pg = page) => { await pg.selectOption("[data-testid=lang-select]", l); await pg.waitForTimeout(120); };
const wlang = () => page.evaluate(() => localStorage.getItem("pw-lang"));
const worldOf = (st, id) => st.worlds.find((w) => w.id === id);

await t("i18n: first visit is English with a 5-language selector in the main navigation", async () => {
  const c2 = await browser.newContext(); const p2 = await c2.newPage(); const errs = []; p2.on("pageerror", (e) => errs.push(e.message)); await p2.goto(BASE + "/"); await p2.waitForSelector(".hero");
  as(await p2.inputValue("[data-testid=lang-select]") === "en", "default en"); as(await p2.evaluate(() => document.documentElement.lang) === "en", "html lang");
  as(eq(await p2.locator("nav .lang option").allInnerTexts(), ["English", "Tiếng Việt", "简体中文", "日本語", "한국어"]), "native option names"); as(await p2.evaluate(() => !!document.querySelector("nav select.lang")), "selector lives in nav");
  as(await p2.evaluate(() => localStorage.getItem("pw-lang")) === null, "nothing stored before the user chooses"); as(errs.length === 0, errs.join()); await c2.close(); });

for (const l of LANGS.filter((x) => x !== "en")) await t(`i18n [${l}]: menus, buttons and every page switch language instantly (no English UI left)`, async () => {
  await nav("/"); await setLang(l); const E = EXP[l];
  as(eq(await page.locator("nav a").allInnerTexts(), E.nav), "nav labels " + (await page.locator("nav a").allInnerTexts())); as(await page.evaluate(() => document.documentElement.lang) === HTML[l], "html lang");
  as((await page.locator(".hero h1").innerText()).includes(E.hero), "hero");
  const leftovers = /\b(Discover|Create World|My Worlds|World Events|Community|Profile|Explore|explorers|forks|Follow|Following|Decide|Reset|Loading|Surprise|Generate|Genre|Retry)\b/;
  const pages = ["/", "/create", "/mine", "/events", "/community", "/profile"]; const heads = [null, ...E.titles];
  for (const [i, pth] of pages.entries()) { await nav(pth); await page.waitForTimeout(80); const txt = await page.locator("nav, main, footer").evaluateAll((els) => els.map((e) => e.innerText).join("\n"));
    if (heads[i]) as(txt.includes(heads[i]), `${pth} heading "${heads[i]}"`); const m = txt.match(leftovers); as(!m, `${pth} still has English "${m && m[0]}"`); }
  await nav("/create"); as((await page.getAttribute("#q", "placeholder")).length > 4 && !/humans could never lie/.test(await page.getAttribute("#q", "placeholder")), "placeholder translated");
  as(await page.getAttribute("nav", "aria-label") !== "Main navigation" && await page.getAttribute("[data-testid=lang-select]", "aria-label") !== "Language", "aria labels translated"); await setLang("en"); });

await t("i18n: world page tabs, buttons, notifications, timeline headings and kinds are translated; world content stays as written", async () => {
  await nav("/w/w-veritas"); await page.waitForSelector(".tabs"); await tab("Overview"); await setLang("ja"); const E = EXP.ja;
  as(eq(await page.locator(".tabs button").allInnerTexts(), E.tabs), "tabs"); as(/Humans cannot knowingly tell lies\./.test(await main()), "premise unchanged"); as(await page.locator('main [lang="en"]').count() > 3, "content tagged with the world language");
  await page.click('.opt[data-c="B"]'); await page.waitForSelector(".toast"); as((await page.locator(".toast").innerText()) === E.toast, "toast: " + await page.locator(".toast").innerText());
  const m = await main(); as(m.includes(E.shared) && m.includes(E.unique), "timeline headings"); const kinds = await page.locator(".ev small").allInnerTexts(); as(kinds.every((k) => !/^(fact|event|choice|consequence|society|reaction|conflict|mystery)$/.test(k)), "event kinds translated: " + kinds.slice(0, 4));
  await tab("Forks"); as(/元の時間軸/.test(await main()) && /The Silent World/.test(await main()), "original label translated; fork label is world content");
  await tab("Community"); as(/コメント/.test(await main()), "community tab"); await page.click("[data-act=comment]"); as(/何か書いて/.test(await page.locator("#err").innerText()), "validation message"); await setLang("en"); });

await t("i18n: the chosen language is remembered after reload and in new tabs; junk values fall back to English", async () => {
  await nav("/"); await setLang("ko"); as(await wlang() === "ko", "stored"); await page.reload(); await page.waitForSelector(".hero");
  as(await page.inputValue("[data-testid=lang-select]") === "ko" && (await page.locator("nav a").first().innerText()) === "탐색", "after reload");
  const p2 = await ctx.newPage(); await p2.goto(BASE + "/"); await p2.waitForSelector(".hero"); as(await p2.inputValue("[data-testid=lang-select]") === "ko", "new tab"); await p2.close();
  await page.evaluate(() => localStorage.setItem("pw-lang", "klingon")); await page.reload(); await page.waitForSelector(".hero"); as(await page.inputValue("[data-testid=lang-select]") === "en", "junk -> en");
  await setLang("ja"); await nav("/w/w-veritas"); await page.reload(); await page.waitForSelector(".tabs"); as((await page.locator(".tabs button").first().innerText()) === "概要", "language kept on a world page after reload"); await setLang("en"); });

await t("i18n integrity: switching UI language never changes saved data (byte-identical pw-v2), forks, timeline ids or progress", async () => {
  for (const pth of ["/w/w-veritas", "/w/w-s0", "/mine", "/events", "/community", "/"]) { await nav(pth); await page.waitForTimeout(80); }
  await nav("/w/w-veritas"); await tab("Overview"); if (await page.locator("[data-act=fork-main]").count()) await page.click("[data-act=fork-main]"); await page.click('.opt[data-c="C"]'); await tab("Overview"); await page.click('.opt[data-c="A"]');
  const raw0 = await page.evaluate(() => localStorage.getItem("pw-v2")); const s0 = JSON.parse(raw0); const ids0 = s0.timelines.map((x) => x.id), active0 = s0.active["w-veritas"], forks0 = s0.worlds.find((w) => w.id === "w-veritas").forks;
  for (const l of [...LANGS.filter((x) => x !== "en"), "en", "zh", "en"]) { await setLang(l);
    for (const pth of ["/w/w-veritas", "/w/w-s0", "/mine", "/events", "/community", "/profile", "/create", "/"]) { await nav(pth); await page.waitForTimeout(60); if (pth === "/w/w-veritas") for (const k of ["Rules", "Characters", "Timeline", "Forks", "Community", "Overview"]) await tab(k); }
    const raw = await page.evaluate(() => localStorage.getItem("pw-v2")); as(raw === raw0, `pw-v2 changed after switching to ${l}`); }
  const s1 = await S(); as(eq(s1.timelines.map((x) => x.id), ids0) && s1.active["w-veritas"] === active0 && s1.worlds.find((w) => w.id === "w-veritas").forks === forks0, "ids/active/forks"); as(await wlang() === "en", "language key is separate"); });

await t("world language: defaults to the UI language, follows it until the user picks one, then stays", async () => {
  await mode("demo"); await nav("/create"); await setLang("vi"); as(await page.inputValue("[data-testid=world-language]") === "vi", "follows vi"); await setLang("ja"); as(await page.inputValue("[data-testid=world-language]") === "ja", "follows ja");
  await page.selectOption("[data-testid=world-language]", "ko"); await setLang("zh"); as(await page.inputValue("[data-testid=world-language]") === "ko", "explicit choice kept"); as((await page.locator(".hint").innerText()).includes("语言") || /界面/.test(await page.locator(".hint").innerText()), "hint translated"); await setLang("en"); });

await t("world language: a Korean world created from a Chinese UI is Korean, tagged KO, and does not change when the UI language changes", async () => {
  await mode("demo"); await nav("/create"); await setLang("zh"); await page.selectOption("[data-testid=world-language]", "ko"); await page.fill("#q", QS.ko); let body = null;
  page.once("request", (r) => { if (r.url().includes("/api/worlds/generate")) body = JSON.parse(r.postData()); }); await page.click("#go"); await page.waitForSelector(".tabs"); await page.waitForTimeout(150);
  as(body && body.language === "ko" && body.question === QS.ko, "request body " + JSON.stringify(body)); const st = await S(); const w = st.worlds.at(-1);
  as(w.language === "ko" && SCRIPTRE.ko.test(w.description) && SCRIPTRE.ko.test(w.premise) && SCRIPTRE.ko.test(w.characters[0].name), "stored content is Korean"); as(w.source.mode === "demo", "demo");
  as(await page.locator("[data-testid=world-lang]").innerText() === "KO" && (await page.locator(".tabs button").first().innerText()) === "概览", "UI stays Chinese"); as(await page.locator('main [lang="ko"]').count() > 0, "content marked lang=ko");
  const before = JSON.stringify(worldOf(st, w.id)); await setLang("en"); await page.waitForTimeout(100); as(JSON.stringify(worldOf(await S(), w.id)) === before, "world changed after UI switch"); as(SCRIPTRE.ko.test(await page.locator("main").innerText()), "Korean content still shown in the English UI");
  await tab("Overview"); await page.click('.opt[data-c="A"]'); const n = (await S()).timelines.at(-1); as(n.events.some((e) => e.title.startsWith("선택: ")) && SCRIPTRE.ko.test(n.events.at(-3).text), "fork content written in the world's language"); as(n.parentId !== null && (await S()).timelines.filter((x) => x.worldId === w.id).length === 2, "fork stored"); });

for (const l of LANGS) await t(`world language [${l}]: demo generation through the UI writes the world in ${l}`, async () => {
  await mode("demo"); await nav("/create"); await setLang("en"); await page.selectOption("[data-testid=world-language]", l); await page.fill("#q", QS[l]); await page.click("#go"); await page.waitForSelector(".tabs");
  const w = (await S()).worlds.at(-1); as(w.language === l && SCRIPTRE[l].test(w.description + w.coreConcept + w.characters[1].name) && w.question === QS[l], `${l}: ${w.description}`); if (l !== "en") as(!/^[\x00-\x7f’“”]+$/.test(w.rules.join("")), "rules localized"); });

await t("world language: AI mode passes the language through to the provider (Japanese)", async () => {
  await mode("ai-ok"); await nav("/create"); await page.reload(); await page.waitForSelector("[data-testid=ai-banner]"); await page.selectOption("[data-testid=world-language]", "ja"); await page.fill("#q", QS.ja); await page.click("#go"); await page.waitForSelector(".tabs");
  const w = (await S()).worlds.at(-1); as(w.source.mode === "ai" && w.language === "ja" && w.name.startsWith("AI ") && SCRIPTRE.ja.test(w.description), JSON.stringify([w.source, w.language, w.description])); await mode("demo"); });

await t("i18n errors: provider/network failures and empty states are shown in the UI language", async () => {
  await mode("ai-auth"); await nav("/create"); await setLang("ja"); await page.fill("#q", "もし鐘が鳴らなかったら？"); await page.click("#go"); await page.waitForSelector("[role=alert] .err:has-text('API キー')"); as(await page.locator("[data-act=retry]").count() === 0, "no retry for auth"); await mode("ai-ok");
  await setLang("zh"); await page.fill("#q", "假如地图会说谎会怎样？"); await page.route("**/api/worlds/generate", (r) => r.abort()); await page.click("#go"); await page.waitForSelector("[data-act=retry]", { timeout: 9000 }); as(/无法连接到服务器/.test(await main()) && (await page.locator("[data-act=retry]").innerText()) === "重试", "network error + retry in zh"); await page.unroute("**/api/worlds/generate");
  await setLang("ko"); await page.fill("#q", "짧음"); await page.click("#go"); as((await page.locator("#err").innerText()) === "8자 이상의 질문을 입력하세요.", "validation in ko"); await mode("demo"); await setLang("en");
  const c2 = await browser.newContext(); const p2 = await c2.newPage(); await p2.addInitScript(() => localStorage.setItem("pw-lang", "zh")); await p2.goto(BASE + "/mine"); await p2.waitForSelector("h1");
  const m = await p2.locator("main").innerText(); as(m.includes("你还没有创建过世界。") && m.includes("还没有分支。") && m.includes("还没有已保存的时间线"), "empty states in zh");
  await c2.close(); const c3 = await browser.newContext(); const p3 = await c3.newPage(); await p3.addInitScript(() => localStorage.setItem("pw-lang", "vi")); await p3.goto(BASE + "/w/nope"); await p3.waitForSelector(".note");
  as(/Không tìm thấy thế giới/.test(await p3.locator("main").innerText()), "not-found in vi"); await c3.close(); });

await t("i18n: Create form genres, tones, language labels and numbers follow the UI language", async () => {
  await nav("/create"); await setLang("ja"); as(eq(await page.locator("[data-act=tone]").allInnerTexts(), ["ダーク", "ユーモラス", "希望に満ちた", "ざらついた"]), "tones"); as(/ホラー/.test(await page.locator("[data-act=genre]").evaluateAll((e) => e.map((x) => x.innerText).join())), "genres");
  as(await page.locator('[data-act=genre][data-v="Horror"]').count() === 1, "data hooks stay English"); await nav("/"); as(/探索者 [\d,]+ 人/.test(await main()), "formatted counts"); await setLang("en"); });

for (const l of LANGS.filter((x) => x !== "en")) await t(`Responsive mobile (375px) in ${l}: no overflow, tap targets >= 36px`, async () => {
  await page.setViewportSize({ width: 375, height: 740 }); await nav("/"); await setLang(l);
  for (const p of ["/", "/create", "/mine", "/events", "/community", "/profile", "/w/w-veritas"]) { await nav(p); as(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `overflow on ${p}`); }
  for (const k of ["Rules", "Characters", "Timeline", "Forks", "Community"]) { await tab(k); const bad = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest(".tabs,nav"); }).length); as(bad === 0, `${k} clipped ${bad}`); }
  const sm = await page.evaluate(() => [...document.querySelectorAll("button,.btn,nav a,nav select")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.height < 36; }).length); as(sm === 0, `${sm} small tap targets`); await setLang("en"); await page.setViewportSize({ width: 1280, height: 900 }); });

await t("Migration: Phase 1.1 (pw-v1) data is converted in the browser and keeps forks, worlds, comments", async () => {
  const p2 = await ctx.newPage(); await p2.goto(BASE + "/"); await p2.evaluate((f) => { localStorage.clear(); localStorage.setItem("pw-v1", f); }, fixture); await p2.reload(); await p2.waitForSelector(".hero");
  const s = await p2.evaluate(() => JSON.parse(localStorage.getItem("pw-v2"))); const old = JSON.parse(fixture);
  as(s.version === 2 && s.worlds.length === old.worlds.length && s.timelines.length === old.tls.length, "counts"); as(s.timelines.filter((x) => x.parentId).length === 8, "forks"); as(s.comments["w-veritas"][0] === "Fixture comment", "comment");
  await p2.evaluate(() => { history.pushState({}, "", "/mine"); dispatchEvent(new PopStateEvent("popstate")); }); await p2.waitForSelector("[data-act=open]"); await p2.locator("[data-act=open]").first().click(); await p2.waitForSelector(".branchpt");
  as(await p2.locator(".ev.shared").count() > 0, "shared events shown for migrated fork"); as(!!(await p2.evaluate(() => localStorage.getItem("pw-v1"))), "old data kept as backup"); await p2.close(); });
await t("Corrupted saved data does not break the app (falls back safely and keeps a backup)", async () => {
  const p2 = await ctx.newPage(); const errs = []; p2.on("pageerror", (e) => errs.push(e.message)); await p2.goto(BASE + "/");
  for (const bad of ["{not json", '{"version":2,"worlds":"x"}']) { await p2.evaluate((b) => { localStorage.clear(); localStorage.setItem("pw-v2", b); }, bad); await p2.reload(); await p2.waitForSelector(".card"); }
  as(errs.length === 0, errs.join()); as(!!(await p2.evaluate(() => localStorage.getItem("pw-v2-corrupt"))), "backup"); await p2.close(); });
await t("Reset data clears and reseeds", async () => { await nav("/profile"); await page.click("[data-act=reset]"); await page.waitForSelector(".hero"); const s = await S(); as(s.worlds.length === 8 && s.timelines.length === 8, "reseed"); });
for (const [w, h, n] of sizes) await t(`Responsive ${n} (${w}px): no horizontal overflow or clipped elements; tap targets >= 36px on mobile`, async () => {
  await page.setViewportSize({ width: w, height: h }); for (const p of ["/", "/create", "/mine", "/events", "/community", "/profile", "/w/w-veritas"]) { await nav(p); as(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "overflow on " + p); }
  for (const k of ["Rules", "Characters", "Timeline", "Forks", "Community"]) { await tab(k); const bad = await page.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !e.closest(".tabs,nav"); }).length); as(bad === 0, k + " clipped " + bad); }
  if (w < 500) { const sm = await page.evaluate(() => [...document.querySelectorAll("button,.btn,nav a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.height < 36; }).length); as(sm === 0, sm + " small tap targets"); } });

await browser.close(); srv.kill();
console.log(res.map((r) => (r[0] ? "PASS  " : "FAIL  ") + r[1]).join("\n")); const ok = res.filter((r) => r[0]).length; console.log(`\n${ok}/${res.length} passed`); process.exit(ok === res.length ? 0 : 1);
