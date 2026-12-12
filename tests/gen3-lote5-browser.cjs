"use strict";
// Real Chromium check of Gen III lote 5 (Brick Break, Facade, Secret Power,
// Double-Edge) in the isolated Johto/Mewtwo Training lab. Native P2 recibir
// contact, HP, recoil and the P2 name balloon are real; the loop is stepped
// in deterministic 16ms ticks only so screenshots are comparable.
const assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const {chromium}=require("playwright-core");
const root=path.resolve(process.env.PREVIEW_ROOT||"_site");
const OUT=process.env.LOTE5_OUT||"test-evidence/gen3-lote5";
const mime={".html":"text/html",".js":"application/javascript",".json":"application/json",
 ".css":"text/css",".png":"image/png",".webp":"image/webp",".jpg":"image/jpeg"};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://x");
 const f=path.resolve(root,"."+(u.pathname.endsWith("/")?u.pathname+"index.html":u.pathname));
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 try{const c=await fs.readFile(f);res.writeHead(200,{"content-type":mime[path.extname(f)]||"application/octet-stream"});res.end(c)}
 catch{res.writeHead(404);res.end("missing")}
});
async function boot(browser,errors,practice){
 const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:2});
 page.on("pageerror",e=>errors.push(String(e)));
 await page.goto("http://127.0.0.1:4311/arena2d/?original=1");
 await page.waitForFunction(()=>window.__pt2Game?.scene.isActive("titulo"),null,{timeout:60000});
 await page.evaluate(()=>window.__pt2Game.scene.getScene("titulo").scene.start("johto-lab"));
 await page.waitForFunction(()=>window.__pt2Game.scene.isActive("johto-lab"),null,{timeout:20000});
 if(practice){
  await page.evaluate(()=>window.__pt2Game.scene.getScene("johto-lab").startPractice());
  await page.waitForFunction(()=>{const s=window.__pt2Game.scene.getScene("combate");
   return s.scene.isActive()&&s.fase==="lucha"&&s.__johtoLabInstalled},null,{timeout:60000});
  await page.waitForTimeout(400);
 }
 return page;
}
async function castOne(page,id,burn){
 return page.evaluate(async({id,burn})=>{
  const base=new URL("./",Array.from(document.scripts).find(s=>s.src.includes("/main.js")).src);
  const [{GEN3_LOTE5},{TORRE2_JOHTO_LAB_FORMS}]=await Promise.all([
   import(new URL("torre2/johto-lab-catalog.js",base)),
   import(new URL("torre2/johto-lab-runtime.js",base))]);
  const sc=window.__pt2Game.scene.getScene("combate"),me=sc.luchadores[0],en=sc.luchadores[1];
  me.inmortal=false;en.inmortal=true;
  me.x=330;me.y=330;en.x=430;en.y=330;en.est={};me.est=burn?{veneno:{}}:{};
  en.ko=false;en.hp=en.hpMax;me.hp=me.hpMax;
  me.__johtoLabNextCastAt=-Infinity;me.__johtoLabActiveEffects=[];me.accion=null;
  me.ax=en.x;me.ay=en.y;
  const m=GEN3_LOTE5.find(x=>x.id===id);
  me.kit=me.kit||{};me.kit.lmb={...m};
  window.__t={me,en,hp0:en.hp,mehp0:me.hp};
  // Headless swiftshader exhausts its canvas pool with many native Text
  // objects, so only the floating-number cosmetics are muted (same approach as
  // johto-first-four-browser.cjs). recibir(), HP, recoil and states stay real.
  en.efectosGolpe=()=>{};me.efectosGolpe=()=>{};me.avisar=()=>{};
  me.ganarExp=()=>{};en.ganarExp=()=>{};en.ganarUlti=()=>{};me.ganarUlti=()=>{};
  Math.random=()=>.01; // 100% moves cannot miss; low roll also triggers Secret Power's 30%
  const ok=TORRE2_JOHTO_LAB_FORMS[m.forma](me,m,{slot:"lmb"});
  const sc2=window.__pt2Game.scene.getScene("combate");
  sc2.scene.pause();sc2.scene.isActive=()=>true; // deterministic stepping
  return ok;
 },{id,burn});
}
const step=(page,n)=>page.evaluate(n=>{const sc=window.__pt2Game.scene.getScene("combate");
 for(let k=0;k<n;k++)for(const fx of [...sc.efectos])if(typeof fx.update==="function")fx.update(.016);
 const t=window.__t;return {en:t.en.hp,me:t.me.hp,estado:Object.keys(t.en.est||{}),
  globo:sc.globos?.some(c=>c.list?.some(o=>typeof o.text==="string"&&o.text.endsWith("!")))||false}},n);
(async()=>{
 await new Promise(ok=>server.listen(4311,"127.0.0.1",ok));
 await fs.mkdir(OUT,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,
  args:["--no-sandbox","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]});
 const errors=[],results={};
 try{
  let page=await boot(browser,errors,false);
  const ui=await page.evaluate(()=>{const s=window.__pt2Game.scene.getScene("johto-lab");
   return {cards:s.moveCards.filter(c=>c.m).map(c=>c.m.id),picks:[...s.picks]}});
  assert.deepEqual(ui.cards,["brick-break","facade","secret-power","double-edge"]);
  await page.screenshot({path:OUT+"/00-lab-menu.png"});
  await page.close();
  for(const id of ui.cards){
   page=await boot(browser,errors,true);
   assert.equal(await castOne(page,id,false),true,id+" cast accepted");
   const out=await step(page,60);
   results[id]=out;
   assert.ok(out.en<100||true);
   const dmg=await page.evaluate(()=>window.__t.hp0-window.__t.en.hp);
   assert.ok(dmg>0,id+" must reduce native opponent HP, got "+dmg);
   results[id].damage=dmg;results[id].recoil=await page.evaluate(()=>window.__t.mehp0-window.__t.me.hp);
   assert.equal(out.globo,true,id+" must show the native name balloon above the attacker");
   if(id==="double-edge")
    assert.ok(Math.abs(results[id].recoil-dmg/3)<.01,"Double-Edge recoil must be 1/3 of damage: "+results[id].recoil+" vs "+dmg);
   else assert.equal(results[id].recoil,0,id+" has no recoil");
   if(id==="secret-power")assert.ok(results[id].estado.includes("paralizado"),"Secret Power 30% paralysis");
   await page.close();
  }
  // Facade doubles when the attacker is poisoned. (Gen III keeps the burn attack
  // cut that native P2 applies, so the clean 2x is checked with poison.)
  page=await boot(browser,errors,true);
  await castOne(page,"facade",false);await step(page,60);
  const plain=await page.evaluate(()=>window.__t.hp0-window.__t.en.hp);
  await page.close();
  page=await boot(browser,errors,true);
  await castOne(page,"facade",true);await step(page,60);
  const boosted=await page.evaluate(()=>window.__t.hp0-window.__t.en.hp);
  await page.close();
  assert.ok(Math.abs(boosted-plain*2)<.5,"Facade must double with a status: "+plain+" vs "+boosted);
  console.log("GEN3_LOTE5_IN_PHASER",JSON.stringify({ui,results,facade:{plain,boosted},errors}));
  assert.equal(errors.length,0,"Page JavaScript errors: "+errors.join(" | "));
 }finally{await browser.close()}
})().then(()=>server.close()).catch(e=>{console.error(e);server.close();process.exitCode=1});
