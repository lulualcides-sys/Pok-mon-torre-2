#!/usr/bin/env node
/* Pokémon Torre 2 — robot that plays the campaign by itself (owner 2026-11-22:
 * "monta o robô que joga sozinho"), so long playthroughs cost GitHub minutes,
 * not chat tokens. It plays REAL battles in the Phaser arena (AUTO on, VEL 2x)
 * like a player:
 *  - starts a fresh journey (createPlayerCampaign: starter only, no Mewtwo);
 *  - fights the next trainer/leader; heals at the Center when the team is down;
 *  - after two losses to the same opponent, trains in the tall grass;
 *  - in wild battles it captures NEW species (Poké Ball button, low HP) until
 *    the team has six; buys Poké Balls at the Mart when it runs out;
 *  - resolves Eevee's choice at random.
 * It writes a SHORT text report (JSON + Markdown): badges, battles, wins,
 * losses, captures, heals, time per badge, FPS and every JS error. Screenshots
 * only when something goes wrong.
 *
 * Usage: node tools/dev/campaign-robot.cjs --site _site --badges 3 --minutes 50 --out test-evidence/robo
 *   --badges tudo   plays the WHOLE game: 8 badges, Elite Four and Champion.
 *   --resume DIR    continues the journey saved by a previous part (DIR holds
 *                   save.json + report.json), so a long journey can be split
 *                   across several Actions runs (each run is limited to 6 h).
 */
'use strict';
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
let chromium;try{({chromium}=require('playwright-core'))}catch{({chromium}=require('playwright'))}
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d};
const SITE=path.resolve(arg('site','_site')),BADGES_ARG=String(arg('badges','3')),BADGES=/^(tudo|all|liga)$/i.test(BADGES_ARG)?Infinity:Number(BADGES_ARG),MINUTES=Number(arg('minutes',50));
const OUT=path.resolve(arg('out','test-evidence/campaign-robot')),STARTER=arg('starter','random'),PORT=Number(arg('port',4390));
// A fight is real-time and AUTO is not perfect: at the level cap a 4-6 Pokémon trainer can
// beat a full team several times in a row, so give up only after MAXLOSS tries (was 12).
const MAXLOSS=Number(arg('max-losses',40));
const RESUME=arg('resume',null)?path.resolve(arg('resume')):null;
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg',
 '.webp':'image/webp','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wasm':'application/wasm','.css':'text/css','.txt':'text/plain'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=(...a)=>console.log('[robo]',...a);

(async()=>{
 await fsp.mkdir(OUT,{recursive:true});
 const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://x');
  const f=path.resolve(SITE,'.'+(u.pathname.endsWith('/')?u.pathname+'index.html':decodeURIComponent(u.pathname)));
  if(!f.startsWith(SITE)){res.writeHead(403);return res.end()}
  try{const d=await fsp.readFile(f);res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});res.end(d)}
  catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(PORT,'127.0.0.1',r));
 const exe=process.env.CHROME_BIN&&fs.existsSync(process.env.CHROME_BIN)?process.env.CHROME_BIN:undefined;
 const browser=await chromium.launch({executablePath:exe,headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:960,height:540}});
 const report={started:new Date().toISOString(),goalBadges:BADGES===Infinity?'tudo':BADGES,part:1,minutesTotal:0,minutes:MINUTES,starter:null,badges:0,stage:0,champion:false,
  battles:0,wins:0,losses:0,wild:0,captures:0,captureTries:0,heals:0,ballsBought:0,eevee:0,grindBattles:0,
  badgeTimeline:[],fps:{samples:0,avg:null,min:null},battleSecondsAvg:null,errors:[],stuck:null,finished:null,screenshots:[]};
 const errors=new Map();const addErr=(kind,msg)=>{const k=kind+': '+String(msg).slice(0,300);errors.set(k,(errors.get(k)||0)+1)};
 // Known bug of the native base client (BolaElectro.pintar → setPosition): a warning, never a robot failure.
 page.on('pageerror',e=>{const m=String(e.message||e);addErr(/setPosition/.test(m)&&/BolaElectro|pintar/.test(m+String(e.stack||''))?'aviso nativo':'pageerror',m)});
 // Full stack of in-battle frame errors (the native log only prints the message).
 await page.addInitScript(()=>{const o=console.error;window.__t2stacks=[];console.error=(...a)=>{try{if(a[1]?.stack)window.__t2stacks.push(String(a[0])+' '+String(a[1].stack).slice(0,1200))}catch{};return o.apply(console,a)}});
 page.on('console',m=>{if(m.type()==='error'&&!/favicon|Failed to load resource|WebSocket connection/.test(m.text()))addErr('console',m.text())});
 const shot=async name=>{const f=path.join(OUT,name+'.png');try{await page.screenshot({path:f});report.screenshots.push(path.basename(f))}catch{}};
 const t0=Date.now(),timeUp=()=>Date.now()-t0>MINUTES*60000;
 // Continue a journey from a previous part: same save, cumulative totals.
 let resumeSave=null;
 if(RESUME){
  resumeSave=JSON.parse(await fsp.readFile(path.join(RESUME,'save.json'),'utf8'));
  try{const prev=JSON.parse(await fsp.readFile(path.join(RESUME,'report.json'),'utf8'));
   for(const k of ['battles','wins','losses','wild','captures','captureTries','heals','ballsBought','eevee','grindBattles'])report[k]=Number(prev[k])||0;
   report.badgeTimeline=Array.isArray(prev.badgeTimeline)?prev.badgeTimeline:[];report.part=(Number(prev.part)||1)+1;
   report.minutesTotal=Number(prev.minutesTotal??prev.minutesUsed)||0;}catch{}
 }
 const fpsAll=[],battleSecs=[];
 try{
  await page.goto(`http://127.0.0.1:${PORT}/arena2d/?original=1`,{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__pt2Game?.scene?.isActive('titulo'),null,{timeout:120000});
  // Fresh player journey, AUTO battles at 2x speed.
  report.starter=await page.evaluate(async([starterArg,saved])=>{
   const src=[...document.scripts].find(s=>s.src?.includes('/main.js')).src;
   window.__core=await import(new URL('./torre2/campaign-core.js',src));
   localStorage.setItem('torre2-battle-speed','2');localStorage.setItem('torre2-tutorial-seen','1');
   let starter;
   if(saved){window.__core.saveCampaign(saved);starter=saved.starter}
   else{starter=starterArg==='random'?['bulbasaur','charmander','squirtle'][Math.floor(Math.random()*3)]:starterArg;
    window.__core.saveCampaign(window.__core.createPlayerCampaign(starter))}
   const g=window.__pt2Game;g.scene.getScenes(true)[0].scene.start('campanha');
   await new Promise(r=>{const t=setInterval(()=>{if(g.scene.isActive('campanha')){clearInterval(t);setTimeout(r,1500)}},100)});
   return starter;
  },[STARTER,resumeSave]);
  log('starter',report.starter);
  const state=()=>page.evaluate(()=>window.__core.readCampaign());
   // One real battle; resolves when the campaign scene is back.
  async function battle(wild){
   const before=await state();
   await page.evaluate(([wild])=>{const s=window.__pt2Game.scene.getScene('campanha');s.enterBattle(window.__core.readCampaign(),wild,{skipStory:true,leagueOk:true})},[wild]);
   try{await page.waitForFunction(()=>{const c=window.__pt2Game.scene.getScene('combate');return c?.sys.isActive()&&c.fase==='lucha'},null,{timeout:90000})}
   catch{await shot('falha-inicio-luta-'+report.battles);throw Error('a luta não começou em 90 s')}
   const bt=Date.now();let tried=false,aimSince=0,lastPotion=0;
   for(;;){
    await sleep(1000);
    const st=await page.evaluate(()=>{const g=window.__pt2Game,c=g.scene.getScene('combate');
     const active=c?.sys.isActive();const e=c?.luchadores?.[1];
     return {active,fps:g.loop.actualFps,foeHp:e?.hpMax?e.hp/e.hpMax:1,phase:c?.fase,canCapture:!!c?.__torre2WildCapture&&!c?.__torre2CaptureBusy}});
    if(!st.active)break;
    if(st.fps)fpsAll.push(st.fps);
    // Like a fan: when the fighter is below 35% HP and the bag has a Potion, open the
    // battle bag, heal and go back (real UI zones; the game limits uses per fight).
    if(st.phase==='lucha'&&Date.now()-lastPotion>5000){
     const used=await page.evaluate(async()=>{
      const sc=window.__pt2Game.scene.getScene('combate');const me=sc?.luchadores?.[0];if(!me?.hpMax||me.hp/me.hpMax>=.35)return null;
      const inv=window.__core.readCampaign().inventory||{};const id=['superpotion','potion'].find(k=>(inv[k]||0)>0);if(!id)return null;
      const zone=(key,val)=>sc.children.list.find(o=>o.type==='Zone'&&o.getData?.(key)!==undefined&&(val===undefined||o.getData(key)===val));
      const fire=z=>z?.emit('pointerdown',{},0,0,{stopPropagation(){}});
      const open=zone('torre2-battle-bag-open');if(!open)return null;fire(open);await new Promise(r=>setTimeout(r,350));
      const it=zone('torre2-battle-bag-item',id);if(!it){fire(zone('torre2-battle-bag-back'));return null}
      fire(it);await new Promise(r=>setTimeout(r,350));fire(zone('torre2-battle-bag-back'));return id});
     lastPotion=Date.now();if(used)report.battlePotions=(report.battlePotions||0)+1;
    }
    // A capture menu left open pauses the fight: close it like a player
    // tapping outside it (margin zone of the menu).
    if(st.phase==='torre2-aim'){aimSince||=Date.now();if(Date.now()-aimSince>4000){aimSince=0;report.menuClosed=(report.menuClosed||0)+1;
     await page.evaluate(()=>{const c=window.__pt2Game.scene.getScene('combate');
      const z=c.children.list.find(o=>o.type==='Zone'&&o.getData?.('torre2-capture-close'));z?.emit('pointerdown',{},0,0,{stopPropagation(){}})})}}
    else aimSince=0;
    // Capture a NEW species when its HP is low (the real Poké Ball button).
    if(wild&&!tried&&st.canCapture&&st.foeHp>0&&st.foeHp<.45&&st.phase==='lucha'){
     const want=await page.evaluate(()=>{const s=window.__core.readCampaign();const balls=(s.inventory?.pokeball||0)+(s.inventory?.greatball||0)+(s.inventory?.ultraball||0);if(!balls||!s.pendingWild)return false;
      if((window.__robotWant||[]).includes(s.pendingWild.id))return true;
      return s.team.length<6&&(window.__robotStuck||!(s.dexCaught||[]).includes(s.pendingWild.id))});
     if(want){tried=true;report.captureTries++;
      await page.evaluate(()=>{const c=window.__pt2Game.scene.getScene('combate');
       const z=c.children.list.find(o=>o.type==='Zone'&&o.getData?.('torre2-capture-single-button'));z?.emit('pointerdown',{},0,0,{stopPropagation(){}})});
      await sleep(400);
      await page.evaluate(()=>{const c=window.__pt2Game.scene.getScene('combate');
       const zs=c.children.list.filter(o=>o.type==='Zone'&&o.getData?.('torre2-capture-ball')&&o.getData('torre2-capture-ball')!=='masterball');const zones=[...zs].sort((a,b)=>['ultraball','greatball','pokeball'].indexOf(a.getData('torre2-capture-ball'))-['ultraball','greatball','pokeball'].indexOf(b.getData('torre2-capture-ball')));zones[0]?.emit('pointerdown',{},0,0,{stopPropagation(){}})});
     }
    }
    // A fight over 6 minutes is recorded (print + warning) and left like a
    // player would, so one odd battle never ends the whole journey.
    if(Date.now()-bt>360000){await shot('luta-longa-'+report.battles);report.longBattles=(report.longBattles||0)+1;
     addErr('aviso','luta passou de 6 min (fase '+st.phase+')');
     await page.evaluate(()=>window.__pt2Game.scene.getScene('combate').scene.start('campanha'));break}
   }
   await page.waitForFunction(()=>window.__pt2Game.scene.isActive('campanha'),null,{timeout:60000});
   await sleep(1200);
   battleSecs.push((Date.now()-bt)/1000);
   const after=await state();
   report.battles++;
   const won=after.wins>before.wins;won?report.wins++:after.losses>before.losses&&report.losses++;
   if(wild)report.wild++;
   const caught=(after.team.length+after.box.length)-(before.team.length+before.box.length);if(caught>0)report.captures+=caught;
   // Close the report/evolution panels exactly like returning to the map.
   await page.evaluate(()=>{const s=window.__pt2Game.scene.getScene('campanha');s.renderCampaign(window.__core.readCampaign())});
   await sleep(600);
   return {won,before,after};
  }
  // Owner 2026-11-30: "quero o robô jogando igual uma pessoa jogaria, usando
  // tudo que é possível". Before every trainer fight it prepares like a player:
  // teaches the TMs it owns, equips the strongest legal moves (HAB2/HAB3, and
  // ULT from the level the game allows), gives battle items to the team,
  // swaps stronger PC Pokémon in, cures status with bag medicine (buying it
  // outside the League) and leads with the best Pokémon against the opponent.
  async function prepare(){
   const out=await page.evaluate(async()=>{
    const src=[...document.scripts].find(x=>x.src?.includes('/main.js')).src;
    const c=window.__core;
    const MP=await import(new URL('./torre2/move-pool.js',src));
    const I=await import(new URL('./torre2/individuality.js',src));
    const done={tms:0,moves:0,items:0,cures:0,swaps:0,lead:null};
    const SE={NORMAL:['FIGHTING'],FIRE:['WATER','GROUND','ROCK'],WATER:['ELECTRIC','GRASS'],GRASS:['FIRE','ICE','POISON','FLYING','BUG'],ELECTRIC:['GROUND'],
     ICE:['FIRE','FIGHTING','ROCK','STEEL'],FIGHTING:['FLYING','PSYCHIC'],POISON:['GROUND','PSYCHIC'],GROUND:['WATER','GRASS','ICE'],FLYING:['ELECTRIC','ICE','ROCK'],
     PSYCHIC:['BUG','GHOST','DARK'],BUG:['FIRE','FLYING','ROCK'],ROCK:['WATER','GRASS','FIGHTING','GROUND','STEEL'],GHOST:['GHOST','DARK'],DRAGON:['ICE','DRAGON'],DARK:['FIGHTING','BUG'],STEEL:['FIRE','FIGHTING','GROUND']};
    let s=c.readCampaign();const o=c.currentOpponent(s);
    const foe=[...new Set([...(c.kantoTypes(o?.id)||[]),String(c.STAGES?.[s.stage]?.type||'').toUpperCase()].filter(Boolean))];
    const good=new Set(foe.flatMap(t=>SE[t]||[]));
    const weak=new Set(foe.flatMap(t=>Object.entries(SE).filter(([,a])=>a.includes(t)).map(([d])=>d)));
    const lv=m=>m?.progression?.level||5;
    const types=m=>(c.kantoTypes(m?.id)||[]).map(x=>String(x).toUpperCase());
    const score=m=>lv(m)*10+(types(m).some(t=>good.has(t))?25:0)-(types(m).some(t=>weak.has(t))?20:0);
    // 1) PC: a clearly stronger Pokémon replaces the weakest team member.
    if(!c.inLeague?.(s)){for(let k=0;k<6;k++){s=c.readCampaign();if(s.team.length>=6||!s.box.length)break;let bi=0;s.box.forEach((m,i)=>{if(score(m)>score(s.box[bi]))bi=i});try{const r=c.withdrawPokemon(s,bi);if(r===false||r?.ok===false)break;done.swaps++}catch{break}}
     for(let k=0;k<6;k++){s=c.readCampaign();if(s.team.length<6||!s.box.length)break;
     let bi=-1;s.box.forEach((m,i)=>{if(bi<0||score(m)>score(s.box[bi]))bi=i});
     let ti=-1;s.team.forEach((m,i)=>{if(i===(s.active||0))return;if(ti<0||score(m)<score(s.team[ti]))ti=i});
     if(bi<0||ti<0||score(s.box[bi])<=score(s.team[ti])+15)break;
     try{if(c.swapPokemon(s,ti,bi)===false)break;done.swaps++}catch{break}}}
    // 2) TMs: each owned TM goes to the strongest compatible team member.
    for(let k=0;k<20;k++){s=c.readCampaign();const tms=[...(s.inventory?.tms||[])];let taught=false;
     for(const tm of tms){const order=s.team.map((m,i)=>i).sort((a,b)=>lv(s.team[b])-lv(s.team[a]));
      for(const i of order){const r=c.teachTM(c.readCampaign(),tm,i);if(r?.ok){done.tms++;taught=true;break}}if(taught)break}
     if(!taught)break}
    // 3) Moves: strongest legal moves in HAB2/HAB3/ULT, favouring super effective ones.
    s=c.readCampaign();
    for(let i=0;i<s.team.length;i++){for(const slot of [1,2,3]){s=c.readCampaign();const m=s.team[i];if(!m)continue;
     let pool=[];try{pool=MP.availableMoves(m)}catch{continue}
     const cur=MP.selectedMoves(m);const val=mv=>Number(mv?.dano||0)*(good.has(String(mv?.tipo||'').toUpperCase())?1.5:1);
     const curVal=val(pool.find(x=>x.id===cur[slot]));
     const cand=pool.filter(x=>!cur.includes(x.id)&&val(x)>curVal).sort((a,b)=>val(b)-val(a));
     for(const mv of cand.slice(0,6)){if(c.equipCampaignMove(s,i,slot,mv.id)){done.moves++;break}}}}
    // 4) Battle items: type item for a matching Pokémon, strong general items
    // to the best fighters; EXP items stay for training.
    s=c.readCampaign();const general=['choiceband','leftovers','focusband','scopelens','quickclaw','kingsrock','shellbell','brightpowder','laxincense','whiteherb','mentalherb'];
    const order=s.team.map((m,i)=>i).sort((a,b)=>score(s.team[b])-score(s.team[a]));
    for(const i of order){s=c.readCampaign();const m=s.team[i];if(!m||I.heldItemOf(m))continue;
     const held=s.inventory?.held||{};const own=Object.keys(held).filter(k=>held[k]>0);
     const typeItem=own.find(k=>types(m).includes(String(I.HELD_ITEMS[k]?.type||'').toUpperCase()));
     const only=own.find(k=>I.HELD_ITEMS[k]?.only?.includes(m.id));
     const key=only||typeItem||general.find(k=>own.includes(k));if(!key)continue;
     const next=I.equipItem(s,m.uid,key);if(next){c.saveCampaign(next);done.items++}}
    // 5) Status: cure with bag medicine (buy outside the League).
    const cures=['fullheal','antidote','paralyzeheal','awakening','burnheal','iceheal'];
    s=c.readCampaign();
    for(let i=0;i<s.team.length;i++){const m=c.readCampaign().team[i];if(!m||!(m.hp>0)||(!m.status&&!m.confusion))continue;
     for(const id of cures){let st=c.readCampaign();if(!((st.inventory?.[id]||0)>0)&&!c.inLeague?.(st))c.purchaseItem(st,id);
      const r=c.useStatusCure(c.readCampaign(),id,i);if(r?.ok){done.cures++;break}}}
    // 5b) Stock Super Potions/Potions for the fight (outside the League), keeping money for balls.
    if(!c.inLeague?.(c.readCampaign())){for(const id of ['superpotion','potion']){for(let k=0;k<10;k++){const st=c.readCampaign();
      if((st.inventory?.[id]||0)>=6||Number(st.money||0)<600)break;const r=c.purchaseItem(st,id);if(r===false||r?.ok===false)break;done.potions=(done.potions||0)+1}}}
    // 6) Lead with the best healthy Pokémon against this opponent.
    s=c.readCampaign();let best=-1;s.team.forEach((m,i)=>{if(!(m.hp>0))return;if(best<0||score(m)>score(s.team[best]))best=i});
    if(best>=0&&best!==s.active){c.selectTeamMember(s,best);done.lead=s.team[best].id}
    return done});
   report.prep=report.prep||{};
   for(const k of ['tms','moves','items','cures','swaps','potions'])report.prep[k]=(report.prep[k]||0)+(out[k]||0);
   if(out.lead)report.prep.leads=(report.prep.leads||0)+1;
  }
  let lastKey='',lossesHere=0,attemptsHere=0,grindLeft=0,lastBadges=(await state()).badges?.length||0;
  while(!timeUp()){
   let s=await state();
   report.badges=(s.badges||[]).length;report.stage=s.stage;report.champion=!!s.champion;
   if(report.badges>lastBadges){report.badgeTimeline.push({badges:report.badges,minutes:+(report.minutesTotal+(Date.now()-t0)/60000).toFixed(1),battles:report.battles});lastBadges=report.badges;log('insígnia',report.badges)}
   if(s.champion||report.badges>=BADGES){report.finished=s.champion?'campeão':'meta de insígnias';break}
   // Eevee choice, Center, Mart.
   const ev=await page.evaluate(()=>{const s=window.__core.readCampaign(),p=window.__core.pendingEeveeEvolution(s);if(!p)return false;window.__core.chooseEeveeEvolution(s,p.uid,'random');return true});
   if(ev)report.eevee++;
   s=await state();
   if(s.team.every(m=>(m.hp??100)<=0)||(s.team[s.active]?.hp??100)<=0||s.team.some(m=>(m.hp??100)<(s.leagueRun?70:35))){const how=await page.evaluate(()=>{const c=window.__core;let s=c.readCampaign();
     if(c.healTeam(s)!==false)return 'center';
     // Inside the League: bag medicine only (FireRed rules).
     let used=0;for(let i=0;i<s.team.length;i++){for(let k=0;k<4;k++){s=c.readCampaign();const m=s.team[i];if(!m||!((m.hp??100)>0)||(m.hp??100)>=80)break;
      const item=(s.inventory?.superpotion||0)>0?'superpotion':(s.inventory?.potion||0)>0?'potion':null;if(!item)break;const r=c.usePotion(s,item,i);if(r?.ok===false)break;used++}}
     return 'potions:'+used});
     if(how==='center')report.heals++;else report.potionsUsed=(report.potionsUsed||0)+Number(how.split(':')[1]||0)}
   s=await state();
   // Before the League: stock up on Super Potions (no Center or Mart inside).
   if(s.stage===8&&!s.leagueRun&&(s.inventory?.superpotion||0)<20){const n=await page.evaluate(()=>{let n=0;for(let i=0;i<25;i++){const s=window.__core.readCampaign();if((s.inventory?.superpotion||0)>=20)break;const r=window.__core.purchaseItem(s,'superpotion');if(r?.ok===false)break;n++}return n});report.potionsBought=(report.potionsBought||0)+n}
   if((s.inventory?.pokeball||0)<2&&s.money>=600){const n=await page.evaluate(()=>{let n=0;for(let i=0;i<5;i++){const r=window.__core.purchaseItem(window.__core.readCampaign(),'pokeball');if(r?.ok===false)break;n++}return n});report.ballsBought+=n}
   s=await state();
   const opp=await page.evaluate(()=>{const o=window.__core.currentOpponent(window.__core.readCampaign());return o?{id:o.id,leader:!!o.leader,name:o.name}:null});
   const key=s.stage+':'+s.trainer;
   if(key!==lastKey){lastKey=key;lossesHere=0;attemptsHere=0;grindLeft=0}
   // Stuck = the same opponent beat us MAXLOSS times even with training between.
   // Owner 2026-11-29: losing again and again → capture Pokémon and train
   // the team up to the map's level cap before the next try.
   if(lossesHere>=2){
    const lv=await page.evaluate(async()=>{const src=[...document.scripts].find(x=>x.src?.includes('/main.js')).src;
     const K=await import(new URL('./torre2/kanto-levels.js',src));const s=window.__core.readCampaign();
     const cap=K.currentLevelCap(s.stage),lows=s.team.map(m=>m.progression?.level||5);return {cap,min:Math.min(...lows),size:s.team.length}});
    report.levelCap=lv.cap;
    // Owner 2026-11-30: go back where Pokémon with a type advantage live,
    // catch them, put them in the team and train them.
    const plan=await page.evaluate(()=>{const c=window.__core,s=c.readCampaign();
     const SE={NORMAL:['FIGHTING'],FIRE:['WATER','GROUND','ROCK'],WATER:['ELECTRIC','GRASS'],GRASS:['FIRE','ICE','POISON','FLYING','BUG'],ELECTRIC:['GROUND'],
      ICE:['FIRE','FIGHTING','ROCK','STEEL'],FIGHTING:['FLYING','PSYCHIC'],POISON:['GROUND','PSYCHIC'],GROUND:['WATER','GRASS','ICE'],FLYING:['ELECTRIC','ICE','ROCK'],
      PSYCHIC:['BUG','GHOST','DARK'],BUG:['FIRE','FLYING','ROCK'],ROCK:['WATER','GRASS','FIGHTING','GROUND','STEEL'],GHOST:['GHOST','DARK'],DRAGON:['ICE','DRAGON'],DARK:['FIGHTING','BUG'],STEEL:['FIRE','FIGHTING','GROUND']};
     const o=c.currentOpponent(s);const foeTypes=[...new Set([...(c.kantoTypes(o?.id)||[]),String(c.STAGES?.[s.stage]?.type||'').toUpperCase()].filter(Boolean))];
     const good=new Set(foeTypes.flatMap(t=>SE[t]||[]));
     const bad=new Set(foeTypes.flatMap(t=>Object.entries(SE).filter(([d,a])=>a.includes(t)).map(([d])=>d)));
     const score=id=>{const ts=c.kantoTypes(id)||[];return ts.some(x=>good.has(x))?(ts.some(x=>bad.has(x))?1:2):0};
     let best=null;for(let st=Math.min(7,s.stage);st>=0;st--){if(st===s.stage&&s.stage>=8)continue;let w=[];try{w=[...new Set(c.wildAvailability(st).available||[])]}catch{}
      const ids=w.filter(id=>score(id)>0);if(ids.length&&(!best||ids.length>best.ids.length||st>best.st))best={st,ids};if(best&&best.st===st&&ids.length>=2)break}
     window.__robotWant=best?.ids||[];window.__robotArea=best&&best.st!==s.stage?best.st:(s.stage>=8?7:null);
     return {foe:o?.name||o?.id,foeTypes,good:[...good],area:window.__robotArea,want:window.__robotWant}});
    report.lastPlan=plan;
    if(lv.min<lv.cap||lv.size<6){await page.evaluate(()=>{window.__robotStuck=true});grindLeft=Math.max(grindLeft,3)}
    else if(lossesHere>=MAXLOSS){report.stuck={stage:s.stage,trainer:s.trainer,opponent:opp?.name||opp?.id,attempts:attemptsHere,losses:lossesHere,atCap:true};await shot('travado-'+key.replace(':','-'));break}
   }
   if(attemptsHere>=600){report.stuck={stage:s.stage,trainer:s.trainer,opponent:opp?.name||opp?.id,attempts:attemptsHere,losses:lossesHere};await shot('travado-'+key.replace(':','-'));break}
   // After a loss: train in the tall grass (more each time; also captures
   // new species) before trying the same opponent again.
   const wantWild=grindLeft>0||(s.team.length<3&&Math.random()<.35);
   if(wantWild){
    const w=await page.evaluate(()=>{const c=window.__core,s=c.readCampaign();const area=window.__robotArea;
     let r=Number.isInteger(area)&&area!==s.stage?c.startWildEncounter(s,Math.random,area,null):c.startWildEncounter(s,Math.random,null,null);
     if(r?.ok===false&&Number.isInteger(area))r=c.startWildEncounter(c.readCampaign(),Math.random,null,null);return r?.ok!==false});
    if(w)await page.evaluate(()=>{// Put a captured advantage Pokémon from the PC into the team (replaces the lowest level non-advantage one).
     const c=window.__core,s=c.readCampaign(),want=window.__robotWant||[];const bi=s.box.findIndex(m=>want.includes(m.id));if(bi<0||s.team.length<6)return;
     const lv=m=>m.progression?.level||5;let ti=-1;s.team.forEach((m,i)=>{if(want.includes(m.id))return;if(ti<0||lv(m)<lv(s.team[ti]))ti=i});
     if(ti>=0&&ti!==(s.active||0)){try{c.swapPokemon(s,ti,bi);window.__robotSwaps=(window.__robotSwaps||0)+1}catch{}}});
    if(w){attemptsHere++;const grinding=grindLeft>0;await battle(true);if(grinding){report.grindBattles++;grindLeft--}if(!grindLeft)await page.evaluate(()=>{window.__robotStuck=false});continue}
    grindLeft=0;
   }
   attemptsHere++;
   try{await prepare()}catch(e){addErr('aviso','preparação: '+e.message)}
   const r=await battle(false);
   if(!r.won){lossesHere++;grindLeft=Math.min(8,1+lossesHere)}
  }
  if(!report.finished&&!report.stuck)report.finished='tempo esgotado';
 }catch(e){report.finished='erro do robô';addErr('robot',e.message);await shot('erro-robo')}
 finally{
  report.minutesUsed=+((Date.now()-t0)/60000).toFixed(1);
  report.minutesTotal=+(report.minutesTotal+report.minutesUsed).toFixed(1);
  // The journey so far, for the next part (--resume).
  try{const save=await page.evaluate(()=>window.__core?.readCampaign());if(save)await fsp.writeFile(path.join(OUT,'save.json'),JSON.stringify(save))}catch{}
  if(fpsAll.length){report.fps={samples:fpsAll.length,avg:+(fpsAll.reduce((a,b)=>a+b,0)/fpsAll.length).toFixed(1),min:+Math.min(...fpsAll).toFixed(1)}}
  if(battleSecs.length)report.battleSecondsAvg=+(battleSecs.reduce((a,b)=>a+b,0)/battleSecs.length).toFixed(1);
  report.errors=[...errors].map(([msg,count])=>({msg,count}));
  try{report.errorStacks=[...new Set(await page.evaluate(()=>window.__t2stacks||[]))].slice(0,5)}catch{}
  if(report.errors.length)await shot('ultimo-estado-com-erros');
  await fsp.writeFile(path.join(OUT,'report.json'),JSON.stringify(report,null,2));
  await fsp.writeFile(path.join(OUT,'report.md'),markdown(report));
  console.log(markdown(report));
  await browser.close().catch(()=>{});server.close();
  // Fail the job only for JS errors, a robot error or a stuck journey —
  // losing battles is normal play.
  process.exitCode=report.errors.some(e=>e.msg.startsWith('pageerror')||e.msg.startsWith('robot'))||report.stuck?1:0;
 }
})();

function markdown(r){
 const ok=!r.stuck&&!r.errors.length;
 return ['## Robô da campanha — '+(ok?'✅ sem problemas':'⚠️ precisa de atenção'),'',
  `- **Resultado:** ${r.finished} · ${r.badges} insígnia(s)${r.goalBadges==='tudo'?' · meta: zerar o jogo (8 insígnias + Liga)':' de '+r.goalBadges} · etapa ${r.stage}${r.champion?' · 🏆 CAMPEÃO':''}`,
  `- **Inicial:** ${r.starter} · **parte ${r.part}** · ${r.minutesUsed} min nesta parte, ${r.minutesTotal} min no total`,
  `- **Lutas:** ${r.battles} (${r.wins} vitórias, ${r.losses} derrotas; ${r.wild} selvagens, ${r.grindBattles} de treino) · média ${r.battleSecondsAvg??'-'} s por luta`,
  r.prep?`- **Preparação antes das lutas:** ${r.prep.tms||0} TMs ensinadas · ${r.prep.moves||0} golpes trocados · ${r.prep.items||0} itens equipados · ${r.prep.cures||0} status curados · ${r.prep.potions||0} poções compradas · ${r.battlePotions||0} usadas em luta · ${r.prep.swaps||0} trocas com o PC · ${r.prep.leads||0} vezes escolheu quem abre a luta`:'',
  r.potionsUsed||r.potionsBought?`- **Liga:** ${r.potionsBought||0} Super Poções compradas · ${r.potionsUsed||0} poções usadas`:'',
  `- **Capturas:** ${r.captures} de ${r.captureTries} tentativas · **Centro:** ${r.heals}× · **Poké Balls compradas:** ${r.ballsBought} · **Eevee:** ${r.eevee}`,
  `- **FPS na luta:** média ${r.fps.avg??'-'}, mínimo ${r.fps.min??'-'} (${r.fps.samples} amostras)`,
  r.badgeTimeline.length?'- **Insígnias:** '+r.badgeTimeline.map(b=>`#${b.badges} em ${b.minutes} min/${b.battles} lutas`).join(' · '):'- **Insígnias:** nenhuma ainda',
  r.errorStacks?.length?'- **Pilha dos erros:**\n'+r.errorStacks.map(x=>'  - `'+x.replace(/\n/g,' ⏎ ').slice(0,600)+'`').join('\n'):'',
  r.lastPlan?`- **Estratégia ao travar:** contra ${r.lastPlan.foe} (${(r.lastPlan.foeTypes||[]).join('/')}) → capturar ${(r.lastPlan.want||[]).join(', ')||'—'} na área ${r.lastPlan.area??'atual'}`:'',
  r.stuck?`- **Travou:** etapa ${r.stuck.stage}, treinador ${r.stuck.trainer} (${r.stuck.opponent}) depois de ${r.stuck.attempts} tentativas e ${r.stuck.losses} derrotas`:'- **Travou:** não',
  r.errors.length?'- **Erros:**\n'+r.errors.map(e=>`  - ${e.count}× ${e.msg}`).join('\n'):'- **Erros:** nenhum',
  r.screenshots.length?'- **Prints:** '+r.screenshots.join(', '):'',''].join('\n');
}
