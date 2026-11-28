// End-to-end tests for PARALLEL WORLD. Usage: node tests/e2e.js [baseUrl]
// Needs Playwright (npm i -D playwright && npx playwright install chromium) and a static server on baseUrl.
let chromium;try{({chromium}=require("playwright"))}catch(e){({chromium}=require("/opt/npm-tools/node_modules/playwright"))}
const BASE=process.argv[2]||"http://localhost:8123/index.html";
const res=[];let page,errors=[];
const rd=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("pw-v1")));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const as=(c,m)=>{if(!c)throw new Error(m)};
async function t(name,fn){const e0=errors.length;try{await fn();as(errors.length===e0,"JS errors: "+errors.slice(e0).join(" | "));res.push([1,name])}catch(e){res.push([0,name+" -> "+e.message.split("\n")[0]])}}
const go=async h=>{await page.evaluate(h=>{location.hash=h},h);await page.waitForTimeout(80)};
const txt=s=>page.locator(s).first().innerText();
const tlOf=(S,id)=>S.tls.find(x=>x.id===id);
async function fresh(ctx){page=await ctx.newPage();errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error"&&!/Failed to load resource|ERR_/.test(m.text()))errors.push(m.text())});page.on("dialog",d=>d.accept());await page.goto(BASE);await page.waitForSelector(".hero")}
async function forkChain(wid,label){
  await go(wid);await page.click('.tabs button:has-text("Overview")');
  if(await page.locator('[data-act=fork-main]').count())await page.click('[data-act=fork-main]');
  let S=await rd();const orig=S.tls.find(x=>x.worldId===wid&&!x.parent);const snaps={[orig.id]:JSON.stringify(orig)};
  let parent=orig,ids=[];
  for(const c of ["A","B","C","A"]){
    await page.click('.tabs button:has-text("Overview")');await page.click(`.opt[data-c="${c}"]`);
    S=await rd();const n=S.tls[S.tls.length-1];
    as(n.parent===parent.id,label+": parent link");as(n.inh===parent.events.length,label+": inh="+n.inh+" parent len "+parent.events.length);
    as(n.events.length===parent.events.length+5,label+": event count");as(!!n.pending,label+": pending decision");
    as(eq(n.events.slice(0,n.inh),parent.events),label+": inherited events identical");
    for(const id in snaps)as(JSON.stringify(tlOf(S,id))===snaps[id],label+": ancestor "+id+" modified");
    snaps[n.id]=JSON.stringify(n);parent=n;ids.push(n.id)}
  as(S.active[wid]===parent.id,label+": active timeline");return ids}
(async()=>{
 const br=await chromium.launch();const ctx=await br.newContext({viewport:{width:1280,height:900}});await fresh(ctx);
 await t("Initial load seeds 8 worlds and 8 original timelines",async()=>{const S=await rd();as(S.worlds.length===8&&S.tls.length===8,"counts "+S.worlds.length+"/"+S.tls.length);as(await page.locator(".card").count()>8,"cards")});
 await t("Nav: all 6 items open the right page",async()=>{
  const want={Discover:".hero","Create World":"#q","My Worlds":"h1:has-text('My worlds')","World Events":"h1:has-text('World events')",Community:"h1:has-text('Community')",Profile:"h1:has-text('Profile')"};
  for(const k in want){await page.click(`nav a:has-text("${k}")`);await page.waitForSelector(want[k],{timeout:1500});as(await page.locator("nav a.on").innerText()===k,"active nav for "+k)}
  await page.click("nav .logo");});
 await t("Discover: every category chip works, empty state is shown",async()=>{
  await go("");for(const c of ["Fantasy","Science Fiction","Horror","Dystopian","Mystery","Realistic","Surreal","All"]){await page.click(`[data-act=filter][data-v="${c}"]`);as(await page.locator(".card, .note").count()>0,c)}});
 await t("Discover: Daily What If prefills the Create form",async()=>{await go("");await page.click("[data-act=daily]");await page.waitForSelector("#q");as((await page.inputValue("#q")).length>8,"prefill")});
 await t("Hero buttons, card Explore links and Back-to-original button work",async()=>{
  await go("");await page.click('.hero a:has-text("Create a world")');await page.waitForSelector("#q");
  await go("");await page.click('.hero a:has-text("Explore the worlds")');await page.waitForSelector(".dec");as((await page.evaluate(()=>location.hash))==="#w-veritas","hash");
  await go("");await page.locator('.card a:has-text("Explore")').nth(3).click();await page.waitForSelector(".tabs");
  await go("w-veritas");await page.click('.opt[data-c="B"]');await page.click('[data-act=fork-main]');as(await page.locator(".tabs button.on").innerText()==="Overview"&&/ORACLE/.test(await page.locator(".dec").innerText()),"back to original shows the original decision")});
 await t("Create: empty and short input show an error",async()=>{await go("create");await page.fill("#q","");await page.click("#go");as(/at least 8/.test(await txt("#err")),"msg");await page.fill("#q","short");await page.click("#go");as(/at least 8/.test(await txt("#err")),"msg2")});
 await t("Create: Surprise Me fills the box",async()=>{await go("create");await page.click("[data-act=surprise]");as((await page.inputValue("#q")).length>8,"fill")});
 let newId;
 await t("Create: full flow (genre+tone) shows loading, saves world, opens it",async()=>{
  await go("create");await page.fill("#q","What if rain fell upward in Hanoi?");await page.click('[data-act=genre][data-v="Horror"]');await page.click('[data-act=tone][data-v="Dark"]');await page.click('[data-act=tone][data-v="Gritty"]');
  await page.click("#go");as(await page.locator(".spin").count()===1,"spinner");await page.waitForFunction(()=>/^#w-/.test(location.hash)&&location.hash!=="#w-veritas");
  newId=(await page.evaluate(()=>location.hash)).slice(1);const S=await rd();const w=S.worlds.find(x=>x.id===newId);as(w&&w.cat==="Horror"&&w.tones.length===2,"world data");as(S.tls.some(x=>x.worldId===newId&&!x.parent),"timeline");as(await page.locator("h1,.cov b").first().innerText()!=="","title")});
 await t("Create: pressing Enter in the question box submits",async()=>{await go("create");await page.fill("#q","What if shadows could vote?");await page.press("#q","Enter");await page.waitForFunction(()=>/^#w-/.test(location.hash)&&location.hash!=="#w-veritas",null,{timeout:3000});});
 await t("Create: XSS-style input is escaped",async()=>{await go("create");await page.fill("#q",'What if <img src=x onerror="window.__x=1"> happened?');await page.click("#go");await page.waitForFunction(()=>/^#w-/.test(location.hash),null,{timeout:3000});await page.waitForTimeout(200);as(!(await page.evaluate(()=>window.__x)),"script ran")});
 await t("World page: all 9 tabs render content",async()=>{await go("w-veritas");for(const k of ["Overview","Rules","History","Characters","Locations","Events","Timeline","Forks","Community"]){await page.click(`.tabs button:has-text("${k}")`);as((await page.locator("main").innerText()).length>200,k+" empty");as(await page.locator(".tabs button.on").innerText()===k,k+" not active")}});
 await t("Community tab: like toggles, empty comment errors, comment saved and persists",async()=>{
  await page.click('.tabs button:has-text("Community")');await page.click("[data-act=like]");as(/Liked/.test(await txt("[data-act=like]")),"liked");await page.click("[data-act=like]");as(!/Liked/.test(await txt("[data-act=like]")),"unliked");
  await page.click("[data-act=comment]");as(/Write something/.test(await txt("#err")),"empty err");await page.fill("#cm","Great world <b>x</b>");await page.click("[data-act=comment]");as(/Great world/.test(await txt(".ev")),"shown");as(await page.locator(".ev b").count()===0,"escaped")});
 await t("Copy share link button gives feedback",async()=>{await page.click("[data-act=copy]");await page.waitForSelector(".toast")});
 let chain;
 await t("Seed world: Fork A/B/C each produce distinct content & independent timelines",async()=>{
  await go("w-veritas");await page.click('.tabs button:has-text("Overview")');if(await page.locator('[data-act=fork-main]').count())await page.click('[data-act=fork-main]');
  const labels=[];for(const c of ["A","B","C"]){await page.click('.tabs button:has-text("Overview")');if(await page.locator('[data-act=fork-main]').count())await page.click('[data-act=fork-main]');await page.click(`.opt[data-c="${c}"]`);const S=await rd();labels.push(S.tls[S.tls.length-1].label);}
  as(new Set(labels).size===3,"labels "+labels);const S=await rd();const o=S.tls.find(x=>x.id==="t-veritas");as(o.events.length===6&&o.pending.title==="ORACLE’s Ultimatum"&&!o.parent,"original changed")});
 await t("Seed world: 4 generations of nested forks, no ancestor ever modified",async()=>{chain=await forkChain("w-veritas","veritas")});
 await t("Generic world: 4 generations of nested forks",async()=>{await forkChain("w-s0","s0")});
 await t("Created world: 4 generations of nested forks",async()=>{await forkChain(newId,"created")});
 await t("Timeline tab: shared vs unique events are clearly separated",async()=>{
  await go("w-veritas");await page.click('.tabs button:has-text("Timeline")');const S=await rd();const tl=tlOf(S,S.active["w-veritas"]);
  as(await page.locator(".ev.shared").count()===tl.inh,"shared count "+await page.locator(".ev.shared").count()+" vs "+tl.inh);
  as(await page.locator(".ev:not(.shared)").count()===tl.events.length-tl.inh,"unique count");
  as(await page.locator(".branchpt").count()===1,"missing branch-point divider")});
 await t("Forks tab lists every timeline with parent info, and View switches the active one",async()=>{
  await page.click('.tabs button:has-text("Forks")');const S=await rd();const n=S.tls.filter(x=>x.worldId==="w-veritas").length;as(await page.locator(".grid .card").count()===n,"cards "+n);
  await page.click('[data-act=open][data-t="t-veritas"]');as((await rd()).active["w-veritas"]==="t-veritas","active");as(/Original timeline/.test(await txt(".ev small, .ev b")+await page.locator("main").innerText()),"orig shown")});
 await t("Original timeline: 'switch to original' hidden while viewing it",async()=>{as(await page.locator("[data-act=fork-main]").count()===0,"button visible on original")});
 await t("Persistence: reload keeps worlds, timelines, active timeline, likes, comments",async()=>{
  const a=await rd();await page.reload();await page.waitForSelector(".hero,.tabs");const b=await rd();as(eq(a,b),"state differs after reload");
  await go("w-veritas");await page.click('.tabs button:has-text("Community")');as(/Great world/.test(await page.locator("main").innerText()),"comment lost");
  await page.click('.tabs button:has-text("Forks")');as(await page.locator(".grid .card").count()===b.tls.filter(x=>x.worldId==="w-veritas").length,"forks lost")});
 await t("My Worlds: sections populated, 'Open timeline' lands on the Timeline tab",async()=>{
  await go("mine");as(await page.locator(".grid .card").count()>0,"empty");const btn=page.locator('[data-act=open]').first();const tid=await btn.getAttribute("data-t");await btn.click();await page.waitForSelector(".ev");as(await page.locator(".tabs button.on").innerText()==="Timeline","tab is "+await page.locator(".tabs button.on").innerText());as((await rd()).active[(await page.evaluate(()=>location.hash)).slice(1)]===tid,"active tl")});
 await t("My Worlds: empty-state wording is specific per section",async()=>{const c=await browserEmpty(ctx);as(/forked|explored|favorite|created/i.test(c)&&!/No worlds here yet/.test(c),"generic empty text: "+c.slice(0,80))});
 await t("World Events: every 'Decide' link opens its world",async()=>{await go("events");const n=await page.locator("a:has-text('Decide')").count();as(n>=8,"n="+n);await page.locator("a:has-text('Decide')").first().click();await page.waitForSelector(".dec")});
 await t("Community: follow toggles and persists; Profile counts match",async()=>{await go("community");await page.click("[data-act=follow]");await page.reload();await page.waitForSelector("h1");as(/Following/.test(await page.locator("main").innerText()),"follow lost");await go("profile");const S=await rd();as(new RegExp(String(S.tls.filter(x=>x.parent).length)).test(await page.locator("main").innerText()),"fork count")});
 await t("Unknown world link shows a recovery message",async()=>{await go("w-doesnotexist");as(/wasn’t found/.test(await page.locator("main").innerText()),"msg")});
 await t("Corrupted / wrong-shaped localStorage does not break the app",async()=>{for(const bad of ["{not json",'{"worlds":"x"}','{"worlds":[],"tls":null}']){await page.evaluate(b=>localStorage.setItem("pw-v1",b),bad);await page.goto(BASE);await page.waitForSelector(".hero",{timeout:3000});as(await page.locator(".card").count()>0,"cards for "+bad)}});
 await t("Reset data button clears and reseeds",async()=>{await go("profile");await page.click("[data-act=reset]");await page.waitForSelector(".hero");const S=await rd();as(S.worlds.length===8&&S.tls.length===8,"reseed")});
 for(const [w,h,n] of [[1280,900,"desktop"],[768,1024,"tablet"],[375,740,"mobile"]]){
  await t(`Responsive ${n} (${w}px): no horizontal overflow on any page/tab`,async()=>{await page.setViewportSize({width:w,height:h});
   for(const hh of ["","create","mine","events","community","profile","w-veritas"]){await go(hh);as(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"page overflow on #"+hh)}
   for(const k of ["Rules","Characters","Timeline","Forks","Community"]){await page.click(`.tabs button:has-text("${k}")`);const bad=await page.evaluate(()=>[...document.querySelectorAll("main *")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&!e.closest(".tabs,nav")}).length);as(bad===0,k+": "+bad+" clipped elements")}
   const sm=await page.evaluate(()=>[...document.querySelectorAll("button,.btn,nav a")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.height<36}).length);if(w<500)as(sm===0,sm+" tap targets under 36px")})}
 await br.close();
 const ok=res.filter(r=>r[0]).length;console.log(res.map(r=>(r[0]?"PASS  ":"FAIL  ")+r[1]).join("\n"));console.log(`\n${ok}/${res.length} passed`);process.exit(ok===res.length?0:1)
})();
async function browserEmpty(){await page.evaluate(()=>{localStorage.removeItem("pw-v1")});await page.goto(BASE);await page.waitForSelector(".hero");await go("mine");return page.locator("main").innerText()}
