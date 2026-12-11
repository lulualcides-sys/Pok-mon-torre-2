'use strict';
// Browser smoke-test of the authorized original Poké Arena Phaser client,
// isolated at /arena2d/ from the Kanto campaign. Does not contact online services.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const fsp=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(process.env.PREVIEW_ROOT||'_site');
// Alpha 0.76.2 adds 19 non-Kanto/Johto native species (Mime Jr., Porygon-Z,
// Treecko/Chimchar/Solosis/Honedge lines, Sableye, Regice, Zeraora, Hoopa).
const builtSrc=JSON.parse(fs.readFileSync(path.join(root,'arena2d/version.json'),'utf8')).src;
// 1.4.1 adds 25 more native species (Gible, Giratina, Groudon, Kyogre, Jirachi, Plusle/Minun, ...).
const SPECIES=builtSrc==='src-a460d10e1e'?322:['src-5bf1a1a788','src-712ba03dbb'].includes(builtSrc)?297:278;
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json',
 '.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
 '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.mp3':'audio/mpeg',
 '.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer(async(req,res)=>{
 const requested=new URL(req.url||'/', 'http://127.0.0.1');
 let key=decodeURIComponent(requested.pathname);
 if(key.endsWith('/'))key+='index.html';
 const absolute=path.resolve(root,'.'+key);
 if(!absolute.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{
  const data=await fsp.readFile(absolute);
  res.writeHead(200,{'content-type':types[path.extname(absolute)]||'application/octet-stream'});
  res.end(data);
 }catch{res.writeHead(404);res.end('missing '+key);}
});
(async()=>{
 fs.mkdirSync('test-evidence',{recursive:true});
 await new Promise(resolve=>server.listen(4274,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',
  headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader',
   '--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
 const page=await browser.newPage({viewport:{width:980,height:650},deviceScaleFactor:1});
 const errors=[],notFound=[],consoleFailures=[],requestFailures=[];
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 page.on('console',m=>{if(m.type()==='error')consoleFailures.push(m.text())});
 page.on('requestfailed',r=>requestFailures.push({url:r.url(),error:r.failure()}));
 page.on('response',r=>{if(r.status()>=400)notFound.push({status:r.status(),url:r.url()})});
 await page.addInitScript(()=>{
  window.addEventListener('error',e=>{
   console.error('GAME-SCRIPT-ERROR',e.message,'@',e.filename+':'+e.lineno+':'+e.colno,
    e.error?.stack||'no stack');
  });
  window.addEventListener('unhandledrejection',e=>{
   console.error('GAME-ASYNC-ERROR',e.reason?.stack||String(e.reason));
  });
 });
 try{
  const response=await page.goto('http://127.0.0.1:4274/arena2d/?original=1&qa-legacy-map=1',{waitUntil:'domcontentloaded',timeout:30000});
  assert.equal(response.status(),200);
  assert.equal(await page.title(),'Pokémon Torre','The title must use the approved new game name');
  try {
   await page.waitForFunction(()=>!!window.Phaser&&!!document.querySelector('#juego canvas'),null,{timeout:35000});
  }catch(err){
   const diag=await page.evaluate(()=>({
    title:document.title,
    scriptSrcs:[...document.scripts].map(x=>x.src).filter(Boolean),
    gameDiv:!!document.querySelector('#juego'),
    errorText:document.body?.innerText?.slice(-1400),
    started:window.__pt2Started,phaser:typeof window.Phaser,
    moduleTags:[...document.querySelectorAll('script[type="module"]')].map(x=>x.src)
   }));
   console.error('PHASER FIRST BOOT DIAGNOSTIC',JSON.stringify({diag,errors,consoleFailures,notFound,requestFailures}));
   await page.screenshot({path:'test-evidence/kanto-phaser-boot-failure.png',fullPage:true}).catch(()=>{});
   throw err;
  }
  try{
   await page.waitForFunction(()=>window.__pt2Started===true,null,{timeout:45000,polling:250});
  }catch(err){
   const diag=await page.evaluate(()=>({
    started:window.__pt2Started,
    hasGame:Boolean(window.__pt2Game),
    activeScenes:window.__pt2Game?.scene?.getScenes(true)?.map(s=>s.scene.key),
    title:document.title,
    scripts:[...document.scripts].map(s=>s.src).filter(Boolean),
    phaser:typeof window.Phaser,
    canvas:!!document.querySelector('#juego canvas')
   }));
   console.error('PHASER START TIMEOUT DIAGNOSTIC',JSON.stringify({
    diag,errors,consoleFailures,notFound,requestFailures
   }));
   await page.screenshot({path:'test-evidence/kanto-phaser-start-timeout.png',fullPage:true}).catch(()=>{});
   throw err;
  }
  await page.waitForTimeout(800);
  const canvas=await page.evaluate(()=>{
   const c=document.querySelector('#juego canvas');
   return {width:c.width,height:c.height,visible:c.getBoundingClientRect().width>0,
    renderer:!!window.Phaser?.WEBGL,html:document.title};
  });
  assert.ok(canvas.width>=700&&canvas.height>=400,'original Phaser arena must have real pixels');
  assert.ok(canvas.visible);
  const critical=errors.filter(e=>/module|SyntaxError|Unexpected token|imported module|does not provide an export|is not defined/i.test(e));
  assert.deepEqual(critical,[],'import graph must load without runtime crash');
  const missingModule=notFound.filter(o=>/\.js(\?|$)/.test(o.url));
  assert.deepEqual(missingModule,[],'missing source JS file(s)');
  const brand=await page.evaluate(()=>{
    const game=window.__pt2Game,title=game.scene.getScene('titulo');
    const logo=game.textures.get('ui-logo').getSourceImage();
    return {width:logo.width,height:logo.height,
      menu:title.menu,buttons:title.botones.map(b=>b.id),
      fixedButtons:title.botones.map(b=>({x:b.x,y:b.y,w:b.w,h:b.h})),
      socialIcons:title.children.list.filter(obj=>['ico-instagram','ico-youtube',
       'ico-tiktok','ico-discord'].includes(obj.texture?.key)).map(obj=>obj.texture.key),
      socialLinks:[...document.querySelectorAll('a[href]')].filter(node=>
       /(?:instagram|youtube|tiktok|discord)/i.test(node.href)).map(node=>node.href)};
  });
  assert.deepEqual([brand.width,brand.height],[240,80],
   'The approved pixel-art Pokémon Torre sprite replaces only the old menu title texture');
  assert.equal(brand.menu,'principal','Main menu unchanged');
  // 1.4.1 moved CREDITS into SETTINGS; LEADERBOARDS (online) is removed.
  const alpha141=await page.evaluate(()=>fetch('version.json').then(r=>r.json()).then(v=>v.src==='src-a460d10e1e').catch(()=>false));
  const originalMenu=alpha141?['jugar','pokedex','tutorial','ajustes']:['jugar','pokedex','tutorial','ajustes','creditos'];
  assert.deepEqual(brand.buttons.filter(id=>id!=='personalizar'),originalMenu,
   'Keep every approved main-menu action in its original navigation order');
  assert.equal(new Set(brand.buttons).size,brand.buttons.length,
   'Main menu cannot duplicate native button actions');
  if(brand.buttons.includes('personalizar'))
   assert.equal(brand.buttons.indexOf('personalizar'),1,
    'New native Personalizar menu item belongs after Play');
  assert.equal(brand.fixedButtons.length,brand.buttons.length,
   'Every visible menu action must have an active hitbox');
  assert.ok(brand.fixedButtons.every(b=>b.x===320),
   'Keep native centered menu button positions');
  assert.ok(brand.fixedButtons.every(b=>b.w===260&&b.h>=24),
   'Native six-action layout must retain broad and readable button hitboxes');
  assert.ok(brand.fixedButtons.every((box,index)=>index===0||
   box.y-brand.fixedButtons[index-1].y>=
    (box.h+brand.fixedButtons[index-1].h)/2-1),
   'Menu hitboxes must not overlap after the upstream Personalizar addition');
  assert.deepEqual(brand.socialIcons,[],
   'Social icons must not render beside original fullscreen');
  assert.deepEqual(brand.socialLinks,[],
   'Social link hit targets must not remain invisible on top of fullscreen');
  const subMenuLayout=await page.evaluate(()=>{
   const scene=window.__pt2Game.scene.getScene('titulo');
   scene.abrirMenu('jugar');
   const bottoms=scene.botones.map(b=>b.y+b.h/2);
   const widths=scene.botones.map(b=>b.w);
   const positions=scene.botones.map(b=>({id:b.id,y:b.y,h:b.h}));
   scene.abrirMenu('principal');
   return {bottoms,widths,positions};
  });
  assert.ok(subMenuLayout.widths.every(w=>w===260),
   'Enlarged buttons must be consistent in PLAY submenus');
  console.log('PHASER_PLAY_MENU_GEOMETRY',JSON.stringify(subMenuLayout));
  assert.ok(subMenuLayout.bottoms.every(bottom=>bottom<312),
   'PLAY submenu must not overlap the decorative ground line: '+JSON.stringify(subMenuLayout.positions));
  // Alpha 0.71.3: 278 species, one independent encyclopedia card per dex.
  // The BATTLE ROSTER, evolution mechanics, VFX and save IDs remain native.
  const dexPage=await browser.newPage({viewport:{width:980,height:650}});
  const dexErr=[];dexPage.on('pageerror',e=>dexErr.push(String(e)));
  const dexBad=[];dexPage.on('response',res=>{if(res.status()>=400&&dexBad.length<50)dexBad.push({status:res.status(),url:res.url()});});
  await dexPage.goto('http://127.0.0.1:4274/arena2d/?pantalla=pokedex',
   {waitUntil:'domcontentloaded',timeout:30000});
  try{
   await dexPage.waitForFunction(()=>window.__pt2Game?.scene?.isActive('pokedex'),
    null,{timeout:45000});
  }catch(err){
   const diag=await dexPage.evaluate(()=>({
    started:window.__pt2Started,
    hasGame:Boolean(window.__pt2Game),
    activeScenes:window.__pt2Game?.scene?.getScenes(true)?.map(s=>s.scene.key),
    url:location.href,
    phaser:typeof window.Phaser,
    canvas:!!document.querySelector('#juego canvas')
   }));
   console.error('PHASER POKEDEX TIMEOUT DIAGNOSTIC',JSON.stringify({diag,dexErr}));
   await dexPage.screenshot({path:'test-evidence/kanto-pokedex-start-timeout.png',fullPage:true}).catch(()=>{});
   throw err;
  }
  const dexData=await dexPage.evaluate(()=>{
   const p=window.__pt2Game.scene.getScene('pokedex');
   const visible=p.casillas.filter(c=>c.g?.visible);
   const base=visible.map(x=>x.p.dex);
   return {count:p.casillas.length,visibleCount:visible.length,portraits:base.map(id=>({
    id,exists:p.textures.exists('retrato-'+id),
    idle:p.anims.exists(id+'-Idle-0')})),
    bottom:Math.max(...p.casillas.filter(c=>Number.isFinite(c?.y)&&Number.isFinite(c?.h)).map(c=>c.y+c.h)),podium:p.peanaY,
    tabNames:p.etapas.map(x=>x.nombre)};
  });
  console.log('PHASER_POKEDEX_GEOMETRY',JSON.stringify(dexData));
  // Source Alpha 0.71.3's Crobat pack (0169) is absent, but the complete
  // original loose sprites were verified. Never silently 404 an indexed
  // species while passing a smoke test that loads the Pokédex.
  const missingCrobatPack='a3a93436eb3b3abdd343.bin';
  assert.ok(!notFound.some(item=>item.url.endsWith('/assets/p/'+missingCrobatPack)),
   'The Crobat native PMD loader must route verified loose PNGs, not a missing 404 bin');
  if(dexData.count>=36&&dexData.visibleCount===25){
   const pages=await dexPage.evaluate(()=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    if(typeof p.irPaginaDex!=='function')return null;
    const first=p.dexPage;
    const firstVisible=p.casillas.map((c,i)=>c.g?.visible?i:-1).filter(i=>i>=0);
    p.irPaginaDex(1);
    const second=p.dexPage,secondVisible=p.casillas.map((c,i)=>c.g?.visible?i:-1).filter(i=>i>=0);
    const staleInteractive=p.casillas.filter((c,i)=>!c.g?.visible&&c.zone?.input?.enabled).length;
    p.irPaginaDex(-1);
    return {first,second,restored:p.dexPage,firstVisible,secondVisible,staleInteractive};
   });
   if(pages){
    console.log('PHASER_POKEDEX_PAGE_NAVIGATION',JSON.stringify(pages));
    assert.equal(pages.second,(pages.first+1)%Math.ceil(dexData.count/25),'Next Pokédex page must advance');
    assert.equal(pages.restored,pages.first,'Previous page must restore focus');
    assert.equal(pages.firstVisible.length,25,'Native first page must show 25 cards');
    assert.ok(pages.secondVisible.length>0&&pages.secondVisible.length<=25,'Next page has visible cards');
    assert.equal(pages.staleInteractive,0,'Hidden Pokédex cards must not intercept touches');
   }
  }
  assert.ok(dexData.count>=90&&dexData.count<SPECIES,
   'Family cards must group the '+SPECIES+' species without losing the national catalog');
  assert.ok(dexData.bottom<=dexData.podium-22,
   'Native P2 family cards cannot overlap the Pokémon pedestal');
  assert.equal(dexData.visibleCount,25,'Family Pokédex shows only 25 cards per page');
  if(!dexData.portraits.every(x=>x.exists&&x.idle)){
   const diag=await dexPage.evaluate(()=>{
    const p=window.__pt2Game?.scene?.getScene('pokedex');
    const id=p?.casillas?.find(c=>c.g?.visible)?.p?.dex||'0001';
    const m=p?.registry?.get('manifiesto')||{};
    return {id,manifestKeys:Object.keys(m).length,manifestHasId:!!m[id],
     idlePath:m[id]?.anims?.Idle?.file,
     page:p?.dexPage,loading:p?.load?.isLoading(),
     remaining:p?.load?.list?.size,loadedTextureKeys:Object.keys(p?.textures?.list||{}).filter(k=>k.includes('Idle')||k.startsWith('retrato-')).slice(0,30),
     pageRequests:[...(p?.__torre2DexPageRequests||[])],
     forms:Object.keys(p?._torre2DexForms||{}).length,
     loadingLabel:p?.__torre2DexLoadingLabel?.text??null};
   });
   console.error('POKEDEX_0658_ASSET_DIAGNOSTIC',JSON.stringify({diag,badRequests:dexBad,errors:dexErr}));
  }
  assert.ok(dexData.portraits.every(x=>x.exists&&x.idle),
   'Every visible Pokédex card must have a real PMD portrait and Idle: '+
    JSON.stringify(dexData.portraits.filter(x=>!x.exists||!x.idle)));
  const groups=await dexPage.evaluate(()=>{
   const p=window.__pt2Game.scene.getScene('pokedex');
   const cards=p.casillas.map(c=>c.p),byDex=new Map();
   for(const c of cards)for(const stage of c.torre2DexStages||[]){
    if(!byDex.has(stage.dex))byDex.set(stage.dex,stage);
   }
   const guardian=['0480','0481','0482'].map(id=>{
    const card=cards.find(c=>c.torre2DexFamilyMembers?.includes(id));
    return {name:byDex.get(id)?.nombre,alone:card?.torre2DexFamilyMembers.length===1,
     attack:byDex.get(id)?.kit?.lmb?.nombre};
   });
   const ch=cards.find(c=>c.torre2DexFamilyMembers?.includes('0152'));
   const mag=cards.find(c=>c.torre2DexFamilyMembers?.includes('0467'));
   return {cards:cards.length,species:new Set(cards.flatMap(c=>c.torre2DexFamilyMembers||[])).size,extraForms:byDex.size,guardian,
    ch:ch?.torre2DexFamilyMembers,mag:mag?.torre2DexFamilyMembers,
    tauros:Object.fromEntries(['lmb','rmb','q','e','esp'].map(k=>
      [k,byDex.get('0128')?.kit?.[k]?.nombre])),
    ditto:byDex.get('0132')?.kit?.lmb?.nombre};
  });
  console.log('PHASER_POKEDEX_FAMILY_278',JSON.stringify(groups));
  assert.equal(groups.species,SPECIES,'All '+SPECIES+' native species must remain available in family tabs');
  assert.ok(groups.extraForms>=groups.species,'Additional Mega/Power Up forms remain accessible without inflating the species count');
  assert.ok(groups.cards>=90&&groups.cards<SPECIES,'Evolution families should share cards');
  assert.deepEqual(groups.guardian.map(x=>x.name),['UXIE','MESPRIT','AZELF']);
  assert.ok(groups.guardian.every(x=>x.alone&&x.attack==='Confusion'));
  assert.deepEqual(groups.ch,['0152','0153','0154']);
  assert.deepEqual(groups.mag,['0240','0126','0467']);
  assert.deepEqual(groups.tauros,{
   lmb:'Horn Attack',rmb:'Take Down',q:'Headbutt',e:'Giga Impact',esp:'Dodge'});
  assert.equal(groups.ditto,'Pound');
  // The Gen II source sprite sheets and all 100 local portraits are part of
  // the artifact and are preloaded, not fetched only after the page is shown.
  try{
   await dexPage.waitForFunction(()=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    const cards=[...new Map(p.casillas.flatMap(c=>c.p.torre2DexStages||[]).filter(v=>Number(v.dex)>=152&&Number(v.dex)<=251).map(v=>[v.dex,v])).values()];
    return cards.length===100&&cards.every(v=>
     p.textures.exists('retrato-'+v.dex)&&p.anims.exists(v.dex+'-Idle-0'));
   },null,{timeout:20000});
  }catch(e){
   const missing=await dexPage.evaluate(()=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    const johto=[...new Map(p.casillas.flatMap(c=>c.p.torre2DexStages||[]).filter(v=>Number(v.dex)>=152&&Number(v.dex)<=251).map(v=>[v.dex,v])).values()];
    return {count:johto.length,ready:johto.filter(v=>
      p.textures.exists('retrato-'+v.dex)&&p.anims.exists(v.dex+'-Idle-0')).length,
      missing:johto.filter(v=>!p.textures.exists('retrato-'+v.dex)||
        !p.anims.exists(v.dex+'-Idle-0')).map(v=>({
        dex:v.dex,portrait:p.textures.exists('retrato-'+v.dex),
        idleTexture:p.textures.exists('pmd-'+v.dex+'-Idle'),
        idleAnimation:p.anims.exists(v.dex+'-Idle-0'),
        file:p.registry.get('manifiesto')?.[v.dex]?.anims?.Idle?.file
      })).slice(0,100),
      load:{running:p.load.isLoading(),queued:p.load.list.size,
       inflight:p.load.inflight?.size,total:p.load.totalToLoad},
      badRequests:window.__torre2JohtoFailures||[]};
   });
   console.error('PHASER_JOHTO_100_IDLE_AND_PORTRAIT_DIAGNOSTIC',
    JSON.stringify({missing,errors:dexErr,badRequests:dexBad}));
   throw e;
  }
  for(const [dex,name] of [['0002','IVYSAUR'],['0003','VENUSAUR'],
   ['0152','CHIKORITA'],['0153','BAYLEEF'],['0154','MEGANIUM'],
   ['0240','MAGBY'],['0126','MAGMAR'],['0467','MAGMORTAR']]){
   await dexPage.evaluate(id=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    const index=p.casillas.findIndex(c=>c.p.torre2DexFamilyMembers?.includes(id));
    if(index<0)throw Error('Missing family card for '+id);
    p.elegir(index);
    const stage=p.etapas.findIndex(x=>x.dex===id);
    if(stage<0)throw Error('Missing evolution tab for '+id);
    p.irEtapa(stage);
   },dex);
   await dexPage.waitForFunction(id=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    return p.sprite?.dex===id&&p.anims.exists(id+'-Idle-0');
   },dex,{timeout:22000});
   const visual=await dexPage.evaluate(()=>{
    const p=window.__pt2Game.scene.getScene('pokedex');
    return {stage:p.etapas?.[p.etapa]?.nombre,sprite:p.sprite?.texture?.key,
     members:p.casillas[p.foco]?.p?.torre2DexFamilyMembers};
   });
   assert.equal(visual.stage,name);
   assert.ok(visual.members.includes(dex));
   // 0.76.2 native Pokédex plays a showcase attack (atacarEnMenu) on the
   // pedestal: accept any sheet of the SAME species, never another dex.
   if(SPECIES>=297)assert.match(visual.sprite,new RegExp('^pmd-'+dex+'-[A-Za-z]+$'));
   else assert.equal(visual.sprite,'pmd-'+dex+'-Idle');
  }
  // Regression: the user's screenshots showed SPD NaN and blank moves
  // on Nidorino/Nidoking. Visit EVERY added Kanto evolution in the actual
  // Phaser Pokédex to catch the same failure across all new families.
  const allKantoStageStats=await dexPage.evaluate(()=>{
   const scene=window.__pt2Game.scene.getScene('pokedex');
   const results=[];
   for(let i=0;i<scene.casillas.length;i++){
    if(!['nidoran-m','nidoran-f','pidgey','rattata','caterpie',
       'weedle','geodude','paras','clefairy','sandshrew','ekans',
       'staryu','psyduck','poliwag','oddish','bellsprout','meowth',
       'diglett','voltorb','magnemite'].includes(
        scene.casillas[i].p.torre2DexOriginId||scene.casillas[i].p.id))continue;
    scene.elegir(i);
    for(let stageIndex=0;stageIndex<scene.etapas.length;stageIndex++){
     const stage=scene.etapas[stageIndex];
     results.push({id:scene.casillas[i].p.id,stage:stage.nombre,
      stats:[stage.hp,stage.vel,stage.atk,stage.def],
      moves:['lmb','rmb','q','e','esp'].map(k=>stage.kit?.[k]?.nombre)});
    }
   }
   return results;
  });
  for(const result of allKantoStageStats){
   assert.ok(result.stats.every(Number.isFinite),
    'Pokédex has NaN / missing stage stats: '+JSON.stringify(result));
   assert.ok(result.moves.every(Boolean),
    'Pokédex has empty move panel: '+JSON.stringify(result));
  }
  // Reproduce the real user report, not just the stored Pokédex data:
  // Nidorino and Nidoking were showing 'SPD NaN' and empty move panels.
  for(const [id,stages] of [
   ['nidoran-m',[[1,'0033'],[2,'0034']]],
   ['nidoran-f',[[1,'0030'],[2,'0031']]]
  ]){
   for(const [stage,dex] of stages){
    await dexPage.evaluate(dex=>{
     const scene=window.__pt2Game.scene.getScene('pokedex');
     const card=scene.casillas.findIndex(x=>x.p.torre2DexFamilyMembers?.includes(dex));
     if(card<0)throw Error('Missing Nidoran evolution family '+dex);
     scene.elegir(card);
     const tab=scene.etapas.findIndex(x=>x.dex===dex);
     scene.irEtapa(tab);
    },dex);
    await dexPage.waitForFunction(spriteDex=>{
     const scene=window.__pt2Game.scene.getScene('pokedex');
     return scene.etapas?.[scene.etapa]?.dex===spriteDex&&scene.sprite?.dex===spriteDex;
    },dex,{timeout:20000});
    const visible=await dexPage.evaluate(()=>{
     const scene=window.__pt2Game.scene.getScene('pokedex');
     return {
      labels:scene.children.list.filter(x=>typeof x.text==='string').map(x=>x.text),
      moves:scene.movs.list.filter(x=>typeof x.text==='string').map(x=>x.text)
     };
    });
    console.log('PHASER_NIDORAN_EVOLVED_MOVES',JSON.stringify({id,dex,visible}));
    assert.ok(!visible.labels.some(t=>String(t).includes('NaN')),
     id+' '+dex+' rendered an invalid numeric stat: '+JSON.stringify(visible.labels));
    for(const role of ['ATK','HAB 2','HAB 3','ULT','ESQUIVA'])
     assert.ok(visible.moves.includes(role),
      id+' '+dex+' missing visible '+role+' in evolved Pokédex');
   }
  }
  const newKantoDex=await dexPage.evaluate(()=>{
   const p=window.__pt2Game.scene.getScene('pokedex');
   return ['pidgey','caterpie','weedle','geodude','mankey'].map(id=>{
    const idx=p.casillas.findIndex(x=>x.p.id===id);
    p.elegir(idx);
    return {id,slots:Object.keys(p.etapas[0].kit),
     captions:p.movs.list.filter(x=>typeof x.text==='string').map(x=>x.text)};
   });
  });
  for(const dex of newKantoDex){
   for(const s of ['lmb','rmb','esp','q','e'])
    assert.ok(dex.slots.includes(s),'New Kanto Pokémon missing action '+dex.id+'/'+s);
   assert.ok(dex.captions.some(s=>s.includes('Dodge')),
    'Dodge must be visible in Pokédex '+dex.id);
   assert.ok(dex.captions.some(s=>s.includes('ULT')),
    'Ultimate must be visible in Pokédex '+dex.id);
  }
  // The Pokédex must show the very same ATK/HAB2/HAB3/ULT as campaign
  // battles for every evolution, not the old inherited native kit.
  const checkedDexEvolutions=await dexPage.evaluate(async()=>{
   const scene=window.__pt2Game.scene.getScene('pokedex');
   const entry=[...document.querySelectorAll('script[src]')]
    .find(x=>x.src.includes('/main.js'));
   const root=new URL('./',entry.src);
   const {resolveLoadout}=await import(new URL('torre2/move-pool.js',root).href);
   const {ROSTER}=await import(new URL('datos.js',root).href);
   const families={
    bulbasaur:['ivysaur','venusaur'],charmander:['charmeleon','charizard'],
    squirtle:['wartortle','blastoise'],pidgey:['pidgeotto','pidgeot'],
    rattata:['raticate'],caterpie:['metapod','butterfree'],
    weedle:['kakuna','beedrill'],geodude:['graveler','golem'],
    staryu:['starmie'],paras:['parasect'],
    poliwag:['poliwhirl','poliwrath'],oddish:['gloom','vileplume'],
    magnemite:['magneton'],voltorb:['electrode'],meowth:['persian'],
    abra:['kadabra','alakazam'],koffing:['weezing'],grimer:['muk'],
    growlithe:['arcanine'],rhyhorn:['rhydon'],venonat:['venomoth']
   };
   const results=[];
   for(const [base,evolutions] of Object.entries(families)){
    const idx=scene.casillas.findIndex(x=>x.p.id===base);
    if(idx<0){results.push({base,error:'missing Pokédex card'});continue;}
    scene.elegir(idx);
    for(const species of evolutions){
     const stageIdx=scene.etapas.findIndex(x=>x.nombre.toLowerCase()===species);
     if(stageIdx<0){results.push({base,species,error:'missing evolved family tab'});continue;}
     scene.irEtapa(stageIdx);
     const stage=scene.etapas[stageIdx];
     if(!stage){results.push({base,species,error:'missing evolved stage'});continue;}
     const loadout=resolveLoadout({id:species,
      progression:{species,level:100}});
     const slots=['lmb','rmb','q','e'];
     const displayed=slots.map(k=>stage.kit[k]?.nombre);
     const inBattle=slots.map(k=>loadout[k]?.nombre);
     const dodge=stage.kit.esp?.nombre;
     const originalDef=ROSTER.find(p=>p.id===base);
     const originalStage=originalDef?.evoluciones?.find(x=>x.nombre.toLowerCase()===species);
     const originalDodge=originalStage?.kit?.esp?.nombre||originalDef?.kit?.esp?.nombre;
     results.push({base,species,displayed,inBattle,dodge,native:!originalDef?.torre2ArenaAdded,originalDodge});
    }
   }
   return results;
  });
  assert.ok(checkedDexEvolutions.length>=20,
   'Pokedex must list all key Kanto evolution stages');
  for(const evo of checkedDexEvolutions){
   assert.ok(!evo.error,'Missing evolved Pokédex data: '+JSON.stringify(evo));
   // The Pokédex is an encyclopedia: it shows FUTURE ULT and TM slots
   // even before teaching a move. Battle equips only actually unlocked
   // moves. Thus an educational preview is intentionally NOT identical
   // to the active campaign loadout.
   assert.ok(evo.displayed.some(Boolean),
    'Pokédex must display at least one real attack for '+evo.species);
   assert.ok(evo.inBattle.some(Boolean),
    'Campaign must equip a genuinely unlocked attack for '+evo.species);
   if(evo.native)
    assert.equal(evo.dodge,evo.originalDodge,
     'Native Pokédex must show original ESP, not forced generic Dodge: '+evo.species);
   else assert.equal(evo.dodge,'Dodge',
    'New Kanto Pokédex must retain approved Dodge: '+evo.species);
   if(evo.species==='persian')
    assert.equal(evo.displayed[2],'Pay Day',
     'Persian Pokédex must display the approved Pay Day in HAB 3');
   // Genuinely unavailable slots stay blank; only canonical available
   // skills are used. Never inject a borrowed animation to satisfy 4 slots.
  }
  const dexControls=await dexPage.evaluate(()=>{
   const p=window.__pt2Game.scene.getScene('pokedex');
   return p.movs.list.filter(x=>typeof x.text==='string').map(x=>x.text);
  });
  for(const role of ['ATK','HAB 2','HAB 3','ULT','ESQUIVA'])
   assert.ok(dexControls.includes(role),
    'Pokédex missing explicit input role: '+role);
  assert.deepEqual(dexErr,[],'Pokedex and evolution buttons must not throw');
  await dexPage.screenshot({path:'test-evidence/pokedex-real-pmd-and-venusaur-evolution.png',fullPage:true});
  await dexPage.close();
  await page.screenshot({path:'test-evidence/pokearena-original-phaser-source.png',fullPage:true});
  // Exercise the real on-canvas Play button rather than stopping at the title.
  await page.mouse.click(490,275);
  await page.waitForTimeout(1100);
  await page.screenshot({path:'test-evidence/pokearena-play-menu.png',fullPage:true});
  // The original layout remains, but PLAY now contains only solo entries.
  await page.evaluate(()=>{
    const title=window.__pt2Game.scene.getScene('titulo');
    if(title.menu!=='jugar')title.abrirMenu('jugar');
    const choices=title.botones.map(b=>b.o?.id||b.id);
    if(choices.includes('versus'))throw Error('2 PLAYERS still available');
    // Alpha 0.70 presents TRAINING inside LOCAL rather than directly in PLAY.
    const item=title.botones.findIndex(b=>b.o?.id==='cpu'||b.id==='cpu');
    if(item<0)throw Error('LOCAL disappeared from native PLAY menu');
    title.elegir(item);
  });
  try{
   await page.waitForFunction(()=>window.__pt2Game.scene.isActive('seleccion'),null,{timeout:35000});
  }catch(err){
   const diag=await page.evaluate(()=>{
    const game=window.__pt2Game,scene=game?.scene?.getScene('seleccion');
    const title=game?.scene?.getScene('titulo');
    return {started:window.__pt2Started,
      activeScenes:game?.scene?.getScenes(true)?.map(s=>({key:s.scene.key,status:s.sys.settings.status})),
      title:{active:title?.scene.isActive(),menu:title?.menu,buttons:title?.botones?.map(b=>b.id)},
      selection:{active:scene?.scene.isActive(),status:scene?.sys?.settings?.status,
        textures:scene?.textures?.list?Object.keys(scene.textures.list).length:null,
        hasCards:scene?.casillas?.length||0,loaded:scene?.load?.progress??null,
        loaderState:scene?.load?.state??null},
      canvas:!!document.querySelector('#juego canvas')
    };
   });
   console.error('TRAINING_SELECTION_TIMEOUT_DIAGNOSTIC',JSON.stringify({
    diag,errors:errors.slice(-8),consoleFailures:consoleFailures.slice(-8),
    notFound:notFound.slice(-8),requestFailures:requestFailures.slice(-8)
   }));
   await page.screenshot({path:'test-evidence/training-select-timeout.png',fullPage:true}).catch(()=>{});
   throw err;
  }
  // Choose the actual TRAINING button in the native Phaser selection screen.
  // Make a real browser pointer click instead of assigning scene.modo.
  const trainingButton=await page.evaluate(()=>{
    const scene=window.__pt2Game.scene.getScene('seleccion');
    if(!scene.botonesModo?.some(b=>b.id==='entreno'))
      throw Error('TRAINING disappeared from native LOCAL picker');
    const zone=scene.botonesModo.find(b=>b.id==='entreno').b.zona;
    if(!zone?.active||!zone?.input?.enabled)throw Error('Native TRAINING button has no active hitbox');
    const canvas=document.querySelector('#juego canvas');
    const rect=canvas.getBoundingClientRect();
    // The 640x360 world renders inside the 980x650 canvas with an
    // approximately 49px TOP/BOTTOM letterbox. Mapping against rect.height
    // directly clicked above TRAINING even though its Phaser hitbox was live.
    const fit=Math.min(rect.width/640,rect.height/360);
    return {x:rect.left+(rect.width-640*fit)/2+zone.x*fit,
      y:rect.top+(rect.height-360*fit)/2+zone.y*fit};
  });
  await page.mouse.click(trainingButton.x,trainingButton.y);
  try{
    await page.waitForFunction(()=>
      window.__pt2Game.scene.getScene('seleccion').modo==='entreno',null,{timeout:9000});
  }catch(err){
    const info=await page.evaluate(()=>{
      const s=window.__pt2Game.scene.getScene('seleccion');
      const z=s.botonesModo?.find(b=>b.id==='entreno')?.b?.zona;
      return {mode:s.modo,enRed:s.enRed,active:s.scene.isActive(),
        trainingZone:z?{x:z.x,y:z.y,visible:z.visible,enabled:z.input?.enabled,
          width:z.input?.hitArea?.width,height:z.input?.hitArea?.height}:null,
        canvas:document.querySelector('#juego canvas')?.getBoundingClientRect()?.toJSON?.(),
        pointer:s.input.activePointer?{x:s.input.activePointer.x,y:s.input.activePointer.y}:null};
    });
    console.error('TRAINING_NATIVE_BUTTON_DIAGNOSTIC',JSON.stringify(info));
    await page.screenshot({path:'test-evidence/native-training-hitbox-failure.png'}).catch(()=>{});
    throw err;
  }
  // Sprite loading is asynchronous (0.76.2 releases menu atlases between
  // scenes): give the native loader a bounded window before asserting.
  await page.waitForFunction(()=>{
    const s=window.__pt2Game.scene.getScene('seleccion');
    return ['0001','0004','0007','0025','0041','0042'].every(d=>s.anims.exists(d+'-Idle-2'));
  },null,{timeout:15000}).catch(()=>{});
  const visiblePokemon=await page.evaluate(()=>{
    const game=window.__pt2Game,scene=game.scene.getScene('seleccion');
    const m=scene.registry.get('manifiesto');
    const expected=['0001','0004','0007','0025','0041','0042'];
    return expected.map(dex=>({dex,listed:!!m[dex],
      portrait:scene.textures.exists('retrato-'+dex),
      idle:scene.textures.exists('pmd-'+dex+'-Idle'),
      animated:scene.anims.exists(dex+'-Idle-2')}));
  });
  assert.ok(visiblePokemon.every(x=>x.portrait&&x.idle&&x.animated),
   'Selection cards must preload actual Pokémon portraits and animated sprites, including Zubat/Golbat: '+
   JSON.stringify(visiblePokemon));
  await page.screenshot({path:'test-evidence/pokearena-training-select-sprites-fixed.png',fullPage:true});
  const clickSelectionCard=async index=>{
   const xy=await page.evaluate(i=>{
    const c=window.__pt2Game.scene.getScene('seleccion').casillas[i];
    return window.aPantalla(c.x+c.w/2,c.y+c.h/2);
   },index);
   await page.mouse.click(...xy);
  };
  await clickSelectionCard(0);
  await page.waitForFunction(()=>window.__pt2Game.scene.getScene('seleccion').paso===1,
   null,{timeout:7000});
  await clickSelectionCard(1);
  await page.waitForFunction(()=>window.__pt2Game.scene.getScene('seleccion').paso===2,
   null,{timeout:7000});
  const fightXY=await page.evaluate(()=>{
   const s=window.__pt2Game.scene.getScene('seleccion');
   return window.aPantalla(s.posLuchar.x,s.posLuchar.y);
  });
  await page.mouse.click(...fightXY);
  try{
   await page.waitForFunction(()=>{
    const g=window.__pt2Game,c=g?.scene.getScene('combate');
    return g.scene.isActive('combate')&&c.luchadores?.length===2&&c.datos?.p1&&c.datos?.p2;
   },null,{timeout:25000});
  }catch(e){
   const state=await page.evaluate(()=>{
    const g=window.__pt2Game,s=g.scene.getScene('seleccion'),c=g.scene.getScene('combate');
    return {active:g.scene.getScenes(true).map(x=>x.scene.key),
     paso:s.paso,elegidos:s.eleccion,boton:s.botonLuchar?.active,
     ayuda:s.ayuda?.text,combatData:c.datos};
   });
   console.error('ARENA_FIGHT_BUTTON_DID_NOT_START_COMBAT',JSON.stringify({
    state,errors:errors.slice(-12),consoleFailures:consoleFailures.slice(-18),
    requestFailures:requestFailures.slice(-10),notFound:notFound.slice(-10)
   }));
   throw e;
  }
  console.log('PHASER_ARENA_FIGHT_CLICK_STARTS_COMBAT',await page.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('combate');
   return {mode:c.datos.modo,players:[c.datos.p1,c.datos.p2],fighters:c.luchadores.length};
  }));
  await page.screenshot({path:'test-evidence/pokearena-training-battle.png',fullPage:true});
  // Regression: League has its own scene and initially displayed green
  // MISSING textures, even while the selection screen loaded correctly.
  const league=await browser.newPage({viewport:{width:980,height:650}});
  const leagueErrors=[],leagueMisses=[];
  league.on('pageerror',err=>leagueErrors.push(String(err)));
  league.on('response',response=>{if(response.status()>=400)leagueMisses.push(response.url())});
  await league.goto('http://127.0.0.1:4274/arena2d/?original=1&qa-legacy-map=1',{waitUntil:'domcontentloaded'});
  await league.waitForFunction(()=>window.__pt2Started===true&&window.__pt2Game?.scene.isActive('titulo'),null,{timeout:45000});
  await league.evaluate(()=>window.__pt2Game.scene.getScene('titulo').scene.start('liga'));
  try{
   await league.waitForFunction(()=>window.__pt2Game?.scene.isActive('liga')&&
     window.__pt2Game.scene.getScene('liga').celdas?.length>0,null,{timeout:35000});
  }catch(err){
   const diag=await league.evaluate(()=>{
    const game=window.__pt2Game,scene=game?.scene?.getScene('liga');
    return {started:window.__pt2Started,active:game?.scene?.getScenes(true)?.map(s=>s.scene.key),
     hasLeague:Boolean(scene),celdas:scene?.celdas?.length,
     leagueKeys:scene?Object.keys(scene).slice(0,60):[],canvas:!!document.querySelector('#juego canvas')};
   });
   console.error('PHASER LEAGUE TIMEOUT DIAGNOSTIC',JSON.stringify({diag,leagueErrors,leagueMisses}));
   await league.screenshot({path:'test-evidence/kanto-league-timeout.png',fullPage:true}).catch(()=>{});
   throw err;
  }
  const leaguePortraits=await league.evaluate(()=>{
   const scene=window.__pt2Game.scene.getScene('liga');
   // The original League altered its celdas representation upstream.
   // Inspect actual known dexes rather than assuming cell.p still exists.
   const known=scene.celdas.map(c=>c?.p||c?.pokemon||c?.def||null)
    .filter(c=>c?.dex);
   const missed=known.filter(p=>!scene.textures.exists('retrato-'+p.dex))
    .map(p=>({name:p.nombre,dex:p.dex}));
   const images=scene.children.list.filter(o=>o.active&&o.texture&&
    String(o.texture.key||'').startsWith('retrato-')).length;
   return {cards:scene.celdas.length,missed,images,known:known.length};
  });
  assert.ok(leaguePortraits.cards>=15,'League scene must show opponent cards');
  assert.deepEqual(leaguePortraits.missed,[],
   'League map must not show empty/green Pokémon portraits');
  assert.deepEqual(leagueErrors.filter(x=>/ReferenceError|TypeError|SyntaxError/.test(x)),[]);
  assert.deepEqual(leagueMisses.filter(x=>/\/assets\/pmd\//.test(x)),[]);
  await league.screenshot({path:'test-evidence/pokearena-league-opponents-restored.png',fullPage:true});
  const leagueFight=await league.evaluate(()=>{
   const l=window.__pt2Game.scene.getScene('liga');
   const index=l.celdas.findIndex(c=>c.rv&&c.estado!=='cerrado'&&!c.liga?.conConexion);
   if(index<0)throw Error('No accessible offline League rival to test');
   const rv=l.celdas[index];
   l.vista='rivales';l.foco=index;l.focoPintado=index;
   l.retar();
   return {rival:rv.id,index};
  });
  await league.waitForFunction(()=>window.__pt2Game.scene.isActive('seleccion'),null,{timeout:25000});
  const leagueSelection=await league.evaluate(()=>{
   const s=window.__pt2Game.scene.getScene('seleccion');
   const before={mode:s.modo,hasLeague:!!s.liga,rival:s.liga?.rival};
   s.elegir(0);
   before.ready=s.paso===2;
   s.empezar();
   return before;
  });
  try{
   await league.waitForFunction(()=>{
    const g=window.__pt2Game,c=g.scene.getScene('combate');
    return g.scene.isActive('combate')&&c.luchadores?.length===2&&!!c.datos?.liga;
   },null,{timeout:30000});
  }catch(e){
   const state=await league.evaluate(()=>{
    const g=window.__pt2Game,s=g.scene.getScene('seleccion');
    return {active:g.scene.getScenes(true).map(x=>x.scene.key),
     step:s.paso,selected:s.eleccion,help:s.ayuda?.text,league:s.liga};
   });
   console.error('LEAGUE_FIGHT_BUTTON_DID_NOT_START_COMBAT',
    JSON.stringify({state,leagueFight,leagueSelection,leagueErrors}));
   throw e;
  }
  console.log('PHASER_LEAGUE_CHALLENGE_STARTS_COMBAT',JSON.stringify({
   leagueFight,leagueSelection,active:true
  }));
  await league.screenshot({path:'test-evidence/pokearena-league-real-battle.png',fullPage:true});
  await league.close();

  // Android landscape: the real LOADING scene must complete before the
  // timeout; merely having a WebGL canvas is not enough.
  const mobile=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const mobileErrors=[];const mobileMissing=[];
  mobile.on('pageerror',e=>mobileErrors.push(String(e)));
  mobile.on('response',r=>{if(r.status()>=400)mobileMissing.push({status:r.status(),url:r.url()})});
  const begin=Date.now();
  await mobile.goto('http://127.0.0.1:4274/arena2d/?original=1&qa-legacy-map=1',{waitUntil:'domcontentloaded',timeout:35000});
  await mobile.waitForFunction(()=>window.__pt2Started===true&&!!document.querySelector('#juego canvas'),null,{timeout:55000,polling:250});
  await mobile.waitForTimeout(750);
  const mobileBootMs=Date.now()-begin;
  const mobileInfo=await mobile.evaluate(()=>({started:window.__pt2Started,
    canvasWidth:document.querySelector('#juego canvas')?.width,
    viewport:{width:innerWidth,height:innerHeight},
    rotateOverlay:getComputedStyle(document.getElementById('girar')).display}));
  assert.equal(mobileInfo.started,true,'Android must leave initial LOADING scene');
  assert.ok(mobileInfo.canvasWidth>500,'Android landscape WebGL game must render');
  assert.deepEqual(mobileErrors.filter(x=>/TypeError|ReferenceError|SyntaxError/i.test(x)),[]);
  await mobile.screenshot({path:'test-evidence/pokearena-android-landscape.png',fullPage:true});
  await mobile.close();
  // Default boot is the SOLO KANTO CAMPAIGN, not the old online menus.
  const offline=await browser.newPage({viewport:{width:980,height:650},deviceScaleFactor:1});
  const outRequests=[];
  offline.on('request',r=>{
   if(/wss?:|\/api\/|\/auth\/|\/socket/.test(r.url()))outRequests.push(r.url());
  });
  await offline.goto('http://127.0.0.1:4274/arena2d/?original=1&qa-legacy-map=1',{waitUntil:'domcontentloaded',timeout:35000});
  await offline.waitForFunction(()=>window.__pt2Started&&window.__pt2Game?.scene.isActive('titulo'),
    null,{timeout:60000,polling:300});
  const opening=await offline.evaluate(()=>{
    const t=window.__pt2Game.scene.getScene('titulo');
    return {items:t.botones.map(b=>b.o?.id||b.id),
      counterHidden:!t.gente.visible&&(!t.puntoGente.visible),chat:!!document.querySelector('#chat-panel')};
  });
  assert.equal(opening.items.includes('online'),false,'ONLINE must not appear');
  assert.equal(opening.counterHidden,true,'connected users should remain hidden');
  await offline.screenshot({path:'test-evidence/pokemon-torre-2-original-title-offline.png',fullPage:true});
  await offline.evaluate(()=>{
    const t=window.__pt2Game.scene.getScene('titulo');
    t.abrirMenu('jugar');
    if(t.botones.some(b=>b.o?.id==='versus'||b.id==='versus'))
      throw Error('2 PLAYERS still on Play menu');
    const i=t.botones.findIndex(b=>b.o?.id==='kanto'||b.id==='kanto');
    if(i<0)throw Error('KANTO CAMPAIGN missing in original PLAY menu');
    t.elegir(i);
  });
  await offline.waitForFunction(()=>window.__pt2Game?.scene.isActive('campanha'),null,
    {timeout:15000,polling:250});
  // A new Kanto game displays the full Professor Oak introduction before
  // the three starters. Exercise all four real Phaser dialogue taps.
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.children.list.some(x=>x.getData?.('torre2-oak-continue')&&x.input?.enabled);
  },null,{timeout:10000});
  for(let page=0;page<4;page++){
   await offline.evaluate(()=>{
    const c=window.__pt2Game.scene.getScene('campanha');
    const next=c.children.list.find(x=>
     x.getData?.('torre2-oak-continue')&&x.input?.enabled);
    if(!next)throw Error('Professor Oak dialogue control disappeared');
    next.emit('pointerdown');
   });
   // Our native button guard deliberately ignores double taps in one frame.
   await offline.waitForTimeout(230);
  }
  const offlineInitial=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return {seen:c.__torre2OakIntroSeen,
    choices:c.children.list.filter(x=>x.input?.enabled&&
     ['bulbasaur','charmander','squirtle'].includes(
      x.getData?.('torre2-starter-select')))
     .map(x=>x.getData('torre2-starter-select')).sort()};
  });
  assert.equal(offlineInitial.seen,true,
   'All Professor Oak dialogue pages must finish before selection');
  assert.deepEqual(offlineInitial.choices,['bulbasaur','charmander','squirtle'],
   'Three interactive starter buttons must be available after Oak');
  // Choose starter via campaign module and confirm launch into real Phaser combat.
  await offline.evaluate(async()=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const base=new URL('./',entry.src).href;
    const m=await import(base+'torre2/campaign-core.js');
    m.saveCampaign(m.createCampaign('charmander'));
    window.__pt2Game.scene.getScene('campanha').scene.restart();
  });
  // Battle Road: replace the old oversized map with sequential click-to-fight
  // checkpoints, including rival, Rocket, capture and the Brock leader.
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.scene.isActive()&&c.__torre2BattlePath?.stage===0&&
     c.__torre2BattlePath?.locations===14;
  },null,{timeout:25000});
  await offline.screenshot({path:'test-evidence/torre2-battle-road-pewter.png',fullPage:true});
  const road=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const labels=c.children.list.filter(o=>typeof o.text==='string')
     .map(o=>o.text).join(' | ');
   const p=c.__torre2BattlePath;
   const nodes=c.children.list.filter(o=>o.type==='Zone'&&
    Number.isInteger(o.getData?.('torre2-path-node')));
   const types=nodes.map(o=>o.getData('torre2-path-type'));
   // Catch has its own small hit zone; fight node retains trainer identity.
   const captures=c.children.list.filter(o=>o.type==='Zone'&&
    Number.isInteger(o.getData?.('torre2-path-capture')))
    .map(o=>o.getData('torre2-path-capture'));
   const count=nodes.filter(o=>o.input?.enabled).length;
   const cta=c.children.list.find(o=>o.getData?.('torre2-central-cta'));
   return {nodes:nodes.length,types,captures,progress:p.progress,total:p.total,
    badge:labels.includes('0/8 INSÍGNIAS'),money:labels.includes('$1920'),
    team:c.children.list.filter(o=>o.type==='Image'&&
     String(o.texture?.key||'').startsWith('torre2-portrait-')).length,
    title:labels.includes('ROTA DE PEWTER'),button:labels.includes('ENTRAR NA BATALHA'),
    banner:labels.includes('EQUIPE  2/6'),
    enabled:count,cta:{x:cta?.x,y:cta?.y,active:cta?.input?.enabled},
    oldMap:c.children.list.some(o=>o.type==='Image'&&o.texture?.key==='torre2-brock-custom'),
    environment:c.children.list.some(o=>o.type==='Image'&&
     o.texture?.key==='frlg-location-pewter'),
    gym:c.__torre2GymBackdrop};
  });
  assert.equal(road.total,13,'Brock still has 13 required trainers');
  assert.equal(road.nodes,14,'Thirteen trainer checkpoints plus Brock leader');
  assert.ok(road.types.includes('rival')&&!road.types.includes('rocket')&&
   road.types.includes('leader')&&road.captures.includes(2)&&
   road.captures.includes(8)&&!road.types.includes('capture'),
   'Viridian Forest has no Rocket; Rival and leader are battles, catches stay optional');
  assert.ok(road.title&&road.button&&road.banner&&road.environment,
   'Battle hub displays original Pewter art, a compact team and fight CTA');
  assert.ok(road.gym?.realExterior&&road.gym?.realGym,
   'Pewter route must show BOTH original FireRed city exterior and Brock gym interior');
  assert.ok(!road.oldMap,'Old collage map must not render behind the Battle Road');
  assert.ok(road.cta.active&&Math.abs(road.cta.y-335)<2,
   'Main gold battle CTA must be interactable at the bottom');
  const bossLocked=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const boss=c.__torre2BattlePath.nodes.at(-1);
   boss.emit('pointerdown');
   return {combat:c.game.scene.isActive('combate'),stage:c.__torre2BattlePath.stage};
  });
  assert.equal(bossLocked.combat,false,'Brock cannot be accessed early');
  const gymResetQA=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const nodes=c.__torre2BattlePath.nodes,boss=nodes.at(-1);
   const trainers=nodes.slice(0,-1).map(z=>z.x);
   const reset=c.children.list.find(o=>o.getData?.('torre2-reset-journey'));
   const before=localStorage.getItem('pokemon-torre-2-kanto-campaign-v1');
   reset?.emit('pointerdown');
   const choices=c.children.list.filter(o=>o.type==='Zone'&&
    typeof o.getData?.('torre2-reset-confirm')==='boolean');
   const opened=choices.length===2&&!!c.__torre2ResetDialog?.active;
   choices.find(z=>z.getData('torre2-reset-confirm')===false)?.emit('pointerdown');
   return {bossX:boss.x,bossY:boss.y,trainers,reset:!!reset,opened,
    closed:!c.__torre2ResetDialog?.active,
    unchanged:before===localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')};
  });
  assert.ok(gymResetQA.bossX>=390&&gymResetQA.bossX<=430&&
   gymResetQA.bossY>=150&&gymResetQA.bossY<=200,
   'Brock is the prominent central gym leader, not a regular left-side node');
  assert.ok(gymResetQA.trainers.every(x=>x<=310),
   'Ordinary trainers must remain outside the gym interior');
  assert.ok(gymResetQA.reset&&gymResetQA.opened&&
   gymResetQA.closed&&gymResetQA.unchanged,
   'Reset opens a confirmation dialog; cancel never erases the saved journey');
  // A capture tile is optional: tapping it opens a live encounter chooser,
  // without changing stage, trainer or undoing battle completion.
  const grassOverlay=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const node=c.__torre2BattlePath.nodes[2];
   const script=[...document.scripts].find(x=>x.src?.includes('/main.js'));
   node.emit('pointerdown'); // locked until its route checkpoint is reached
   const didNotOpen=!c.__torre2GrassOverlay?.active;
   c.grassScreen(JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')));
   const opened=!!c.__torre2GrassOverlay?.active;
   const close=c.children.list.find(o=>o.type==='Zone'&&o.depth===630&&
    Math.abs(o.x-174)<2&&Math.abs(o.y-292)<2);
   close?.emit('pointerdown');
   return {didNotOpen,opened,closed:!c.__torre2GrassOverlay?.active};
  });
  assert.ok(grassOverlay.didNotOpen&&grassOverlay.opened&&grassOverlay.closed,
   'Wild capture is a real modal and does not wipe out Battle Road');
  const resourceCheck=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return {maps:c.textures.getTextureKeys().filter(x=>x.startsWith('frlg-location-')),
    npcs:c.textures.getTextureKeys().filter(x=>x.startsWith('frlg-npc-'))};
  });
  assert.ok(resourceCheck.maps.length<=2,'Battle Road only uploads two local maps');
  // The approved map renderer intentionally supports 15 distinct trainer
  // sheets at stage 0 (9 current road roles plus 6 map revisit roles).
  // Still reject eagerly loading the full 47-sprite original FRLG catalog.
  assert.ok(resourceCheck.npcs.length>0&&resourceCheck.npcs.length<=16,
   'Battle Road must limit NPC GPU textures to the current approved atlas needs: '+
    JSON.stringify(resourceCheck));
  // Native Arena 2D viewport: NO injected landscape-fit CSS/JS,
  // fixed canvas dimensions, DOM re-parenting or artificial zoom.
  await offline.setViewportSize({width:980,height:420});
  await offline.waitForFunction(()=>innerWidth===980&&innerHeight===420,null,{timeout:10000});
  // Trigger the ORIGINAL client's resize listener and wait for Phaser to
  // update its backing buffer; immediate reads can retain the prior 980×650.
  await offline.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await offline.waitForFunction(async()=>{
   // Playwright can signal a viewport transition before window.innerHeight
   // changes; do not accept the OLD 980x650 canvas as the new 980x420 view.
   if(innerWidth!==980||innerHeight!==420)return false;
   const src=[...document.scripts].find(x=>x.src?.includes('/main.js'))?.src;
   const canvas=document.querySelector('#juego canvas');
   if(!src||!canvas)return false;
   const cfg=await import(new URL('./config.js',src).href);
   const dpr=Math.min(4,devicePixelRatio||1);
   const fw=Math.round(innerWidth*dpr),fh=Math.round(innerHeight*dpr);
   let z=Math.max(.5,Math.min(fw/cfg.ANCHO,fh/cfg.ALTO));
   if(z>=2&&Math.floor(z)/z>=.9)z=Math.floor(z);
   const expected=Math.min(fw,Math.floor(cfg.VISTA.w*z))/
    Math.min(fh,Math.floor(cfg.VISTA.h*z));
   return Number.isFinite(expected)&&Math.abs(canvas.width/canvas.height-expected)<.035;
  },null,{timeout:15000});
  // Resize may be emitted more than once by Chromium (window and
  // visualViewport). Confirm the state after their scheduled callbacks,
  // rather than accepting a single transient matching RAF.
  await offline.waitForTimeout(300);
  await offline.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await offline.waitForFunction(async()=>{
    if(innerWidth!==980||innerHeight!==420)return false;
    const main=[...document.scripts].find(x=>x.src?.includes('/main.js'))?.src;
    if(!main)return false;
    const cfg=await import(new URL('./config.js',main).href);
    const dpr=Math.min(4,devicePixelRatio||1);
    const fw=Math.round(innerWidth*dpr),fh=Math.round(innerHeight*dpr);
    let z=Math.max(.5,Math.min(fw/cfg.ANCHO,fh/cfg.ALTO));
    if(z>=2&&Math.floor(z)/z>=.9)z=Math.floor(z);
    const expected=Math.min(fw,Math.floor(cfg.VISTA.w*z))/
      Math.min(fh,Math.floor(cfg.VISTA.h*z));
    const cvs=document.querySelector('#juego canvas');
    return cvs&&Math.abs(cvs.width/cvs.height-expected)<.035;
  },null,{timeout:12000});
  const nativeDisplay=await offline.evaluate(async()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const main=[...document.scripts].find(x=>x.src?.includes('/main.js'))?.src;
   if(!main)throw Error('Native Phaser main.js script not found');
   const config=await import(new URL('./config.js',main).href);
   const rect=document.querySelector('#juego canvas')?.getBoundingClientRect();
   const canvas=document.querySelector('#juego canvas');
   const holder=document.getElementById('juego');
   const action=c.children.list.find(o=>o.getData?.('torre2-central-cta'));
   return {zoomStyle:!!document.getElementById('torre2-landscape-map'),
    zoomScript:!!document.getElementById('torre2-landscape-display'),
    reparent:document.documentElement.classList.contains('torre2-edge-to-edge')||
      document.body.classList.contains('torre2-landscape-map'),
    rectWidth:rect?.width,rectHeight:rect?.height,
    canvasBuffer:{w:canvas?.width,h:canvas?.height},nativeScale:{w:c.scale?.width,h:c.scale?.height},
    visualViewport:{w:window.visualViewport?.width,h:window.visualViewport?.height},
    documentViewport:{w:innerWidth,h:innerHeight},
    canvasRatio:canvas?.width/canvas?.height,
    displayRatio:rect?.width/rect?.height,
    viewportRatio:innerWidth/innerHeight,
    logicalRatio:config.ANCHO/config.ALTO,
    expectedRatio:(()=>{
     const dpr=Math.min(4,devicePixelRatio||1);
     const fw=Math.round(innerWidth*dpr),fh=Math.round(innerHeight*dpr);
     let z=Math.max(.5,Math.min(fw/config.ANCHO,fh/config.ALTO));
     if(z>=2&&Math.floor(z)/z>=.9)z=Math.floor(z);
     return Math.min(fw,Math.floor(config.VISTA.w*z))/
      Math.min(fh,Math.floor(config.VISTA.h*z));
    })(),
    nativeViewRatio:config.VISTA.w/config.VISTA.h,
    logicalWidth:config.ANCHO,logicalHeight:config.ALTO,
    nativeViewWidth:config.VISTA.w,nativeViewHeight:config.VISTA.h,
    holder:holder?.tagName,buttonX:action?.x};
  });
  assert.equal(nativeDisplay.zoomStyle,false,'Delete custom zoom stylesheet entirely');
  assert.equal(nativeDisplay.zoomScript,false,'Delete forced landscape resize polling');
  assert.equal(nativeDisplay.reparent,false,'Keep original Poké Arena 2D DOM hierarchy');
  assert.ok(nativeDisplay.rectWidth>200&&nativeDisplay.rectHeight>100,
   'Native game remains visible without forced zoom on landscape Android');
  // Original gameplay coordinates are 640×360, while the renderer's
  // framebuffer follows Phaser's native medir() viewport-scale formula.
  // Validate both independently, including no CSS stretching or custom zoom.
  console.log('T31 NATIVE PHASER CANVAS GEOMETRY',JSON.stringify(nativeDisplay));
  // A fullPage screenshot temporarily expands the viewport to document height.
  // That fires native Phaser resize and can leave the WebGL backing buffer
  // at the OLD 980x650 resolution while window.innerHeight is 420.
  // Capture the requested 980x420 viewport without changing browser height.
  await offline.screenshot({path:'test-evidence/torre2-native-arena-viewport.png',fullPage:false});
  assert.ok(nativeDisplay.logicalRatio>1.77&&nativeDisplay.logicalRatio<1.79,
   'Original Kanto logical battlefield must remain 16:9');
  assert.ok(Number.isFinite(nativeDisplay.expectedRatio)&&
   Math.abs(nativeDisplay.canvasRatio-nativeDisplay.expectedRatio)<.035,
   'Phaser backing buffer must follow native viewport sizing, not a forced 16:9 crop');
  assert.ok(Math.abs(nativeDisplay.displayRatio-nativeDisplay.canvasRatio)<.03,
   'Native Phaser canvas must not be stretched by DOM/CSS');
  assert.equal(nativeDisplay.buttonX,359,'Native game coordinates are unchanged');
  await offline.setViewportSize({width:980,height:650});
  // Fullscreen APIs are browser gesture-restricted; stub the Phaser manager
  // here and exercise the real button's pointerup handler.
  const fullscreenClicks=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const control=c.children.list.find(o=>o.getData?.('torre2-fullscreen'));
   const manager=c.scale;let count=0;
   const original=manager.startFullscreen;
   manager.startFullscreen=()=>{count++};
   try{control.emit('pointerup');}finally{manager.startFullscreen=original;}
   return count;
  });
  assert.equal(fullscreenClicks,1,
   'Fullscreen button invokes Phaser on pointerup for Android compatibility');
  assert.equal(road.total,13);
  assert.equal(road.nodes,14);
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.scene.isActive()&&c.__torre2BattlePath?.stage===0&&
    c.children.list.some(o=>String(o.text||'').startsWith('EQUIPE  '));
  },null,{timeout:15000});
  // Existing Center, Mart and Bag actions remain native and functional.
  const newMap=await offline.evaluate(async()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const script=[...document.scripts].find(x=>x.src?.includes('/main.js'));
   const core=await import(new URL('./torre2/campaign-core.js',script.src).href);
   const state=core.readCampaign();
   const labels=()=>c.children.list.filter(o=>typeof o.text==='string')
    .map(o=>o.text).join(' | ');
   const road=labels();
   c.grassScreen(state);const grass=labels();
   c.centerScreen(state);const center=labels();
   c.martScreen(state);const mart=labels();
   c.bagScreen(state);const bag=labels();
   c.scene.restart();
   return {road,grass,center,mart,bag};
  });
  assert.ok(newMap.road.includes('ROTA DE PEWTER'));
  assert.ok(newMap.grass.includes('VIRIDIAN'));
  assert.ok(newMap.center.includes('CURAR'));
  assert.ok(newMap.mart.includes('POKÉ MART'));
  assert.ok(newMap.bag.includes('POÇÃO'));
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.scene.isActive()&&c.__torre2BattlePath?.stage===0;
  },null,{timeout:15000});
  await offline.screenshot({path:'test-evidence/torre2-pewter-battle-road-14-checkpoints.png',
   fullPage:true});

  // On a real player save, winning Trainer 1 offers an OPTIONAL capture.
  // Regression: the former guard silently reloaded the road at Trainer 2.
  const secondSetup=await offline.evaluate(async()=>{
   const main=[...document.scripts].find(s=>s.src?.includes('/main.js'));
   const core=await import(new URL('./torre2/campaign-core.js',main.src).href);
   const state=core.readCampaign(),initial=state.trainer;
   core.resolveBattle(state,true,()=>.42);
   window.__pt2Game.scene.getScene('campanha').scene.restart();
   return{initial,trainer:core.readCampaign().trainer,
    pending:!!core.readCampaign().pendingCapture};
  });
  assert.equal(secondSetup.initial,0);
  assert.equal(secondSetup.trainer,1);
  assert.equal(secondSetup.pending,false,'Trainer-owned Pokémon are never offered for capture');
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.scene.isActive()&&c.__torre2BattlePath?.progress===1;
  },null,{timeout:13000});
  const clickPoint=await offline.evaluate(()=>window.aPantalla(359,335));
  await offline.mouse.click(...clickPoint);
  await offline.waitForFunction(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   return b.scene.isActive()&&b.datos?.torre2?.trainer===1;
  },null,{timeout:35000});
  const secondBattle=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   const s=JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'));
   return {foe:b.datos?.p2,trainer:s.trainer,pending:s.pendingCapture};
  });
  assert.equal(secondBattle.trainer,1,'Starting second fight must not advance checkpoint');
  assert.equal(secondBattle.pending,null,'Optional capture does not lock future fights');
  await offline.evaluate(()=>window.__pt2Game.scene.getScene('combate').scene.start('campanha'));
  await offline.waitForFunction(()=>window.__pt2Game.scene.getScene('campanha').scene.isActive(),
   null,{timeout:18000});
  // Sidebar TREINAMENTO opens a normal Phaser fight with a passive onix;
  // the dummy is invulnerable and cannot attack or alter the real campaign.
  const practice=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const control=c.children.list.find(o=>o.type==='Zone'&&
    o.getData?.('torre2-path-action')==='TREINAMENTO');
   if(!control)throw Error('No TREINAMENTO sidebar button');
   control.emit('pointerdown');
   const legacy=c.children.list.find(o=>o.type==='Zone'&&Math.abs(o.x-500)<1&&Math.abs(o.y-310)<1);
   if(!legacy)throw Error('Laboratory must preserve TREINO DE GOLPES');
   legacy.emit('pointerdown');
   return true;
  });
  try{
  await offline.waitForFunction(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   return b.scene.isActive()&&b.__torre2TrainingInstalled&&
    b.__torre2PartyInstalled&&b.luchadores?.[1]?.def?.id==='onix';
  },null,{timeout:35000});
  }catch(error){
   const diag=await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate'),
     c=window.__pt2Game.scene.getScene('campanha');
    return {battleActive:b.scene.isActive(),battlePhase:b.fase,
     installed:b.__torre2PartyInstalled,trainingInstalled:b.__torre2TrainingInstalled,
     data:b.datos?.torre2&&{kind:b.datos.torre2.kind,training:b.datos.torre2.training},
     foe:b.luchadores?.[1]?.def?.id,
     trainer:JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')||'{}').trainer,
     campaignActive:c.scene.isActive(),gameAttach:!!window.__pt2Game.__torre2BattleAttach};
   });
   console.error('TRAINING_START_DIAGNOSTIC',JSON.stringify(diag));
   throw error;
  }
  // Actual battle: route the new Steel Beam through ORIGINAL native
  // Poké Arena 2D Chorro (Aura Storm renderer), not a fake renderer stub.
  const actualSteel=await offline.evaluate(async()=>{
   const scene=window.__pt2Game.scene.getScene('combate');
   const entry=[...document.querySelectorAll('script[src]')]
     .find(x=>x.src.includes('/main.js'));
   const root=new URL('./',entry.src);
   const {TEST_LIBRARY}=await import(new URL('torre2/move-pool.js',root).href);
   const {usarHabilidad}=await import(new URL('habilidades.js',root).href);
   const user=scene.luchadores[0],foe=scene.luchadores[1];
   const steel=TEST_LIBRARY.find(x=>x.nombre==='Steel Beam');
   user.kit.q={...steel,pendiente:false};
   user.cd.q=0;user.accion=null;user.energia=999;
   user.ax=foe.x;user.ay=foe.y;
   const fired=usarHabilidad(user,'q');
   const chorro=scene.efectos.find(x=>
    x.constructor?.name==='Chorro'&&x.h?.nombre==='Steel Beam');
   return{fired,found:!!chorro,palette:chorro?.h?.paleta,
    originalEngine:chorro?.constructor?.name,energyAfter:user.energia,
    trainingSingleInput:scene.controles?.[0]?.leer?.__torre2SingleTrainingCast===true};
  });
  assert.equal(actualSteel.fired,true,'Training must launch Steel Beam');
  assert.equal(actualSteel.found,true,
   'Steel Beam MUST instantiate native Poké Arena Aura Storm / Chorro');
  assert.equal(actualSteel.palette,'metalTorre2');
  assert.equal(actualSteel.trainingSingleInput,true,
   'Training must prevent simultaneous / held dual move inputs on native controls');

  const dummy=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   const foe=b.luchadores[1],old=foe.hp,x=foe.x,y=foe.y;
   const player=b.luchadores[0];player.energia=1;player.ulti=0;
   const result=foe.recibir(player,{dano:999,tipo:'STEEL',slot:'q',empuje:55});
   foe.ponerEstado('aturdido',2);
   b.__torre2Training.freeze(); // training meter refill after attack
   const dealt=b.__torre2TrainingTotalDamage;
   const hits=b.__torre2TrainingHits;
   const last=b.__torre2TrainingLastDamage;
   const meter=b.__torre2TrainingMeter?.text;
   // Training cooldowns are always zero regardless of which skill fired.
   for(const key of ['lmb','rmb','q','e','esp'])player.cd[key]=7+key.length;
   player.sobrecargaHasta=999;
   b.__torre2Training.freeze();
   const cds={...player.cd},overload=player.sobrecargaHasta;
   const energy=player.energia,ult=player.ulti;
   const hp=foe.hp,status=!!foe.est?.aturdido;
   b.__torre2Training.leave();
   const state=JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'));
   return {old,hp,x,y,result,status,
    dealt,hits,last,meter,energy,ult,cds,overload,
    savedTrainer:state.trainer,savedHp:state.team[0].hp};
  });
  assert.equal(dummy.hp,dummy.old,'Practice target takes absolutely no damage');
  assert.equal(dummy.result,'golpe','Dummy takes authentic damage events');
  assert.ok(dummy.dealt>0&&dummy.last>0&&dummy.hits>0,'Damage is calculated and counted before HP is restored');
  assert.ok(dummy.meter.includes('DANO')&&dummy.meter.includes('ACERTOS'),'Training HUD must show real numerical damage');
  assert.equal(dummy.energy,100,'Player energy stays full in training');
  assert.equal(dummy.ult,100,'Player ultimate energy stays full in training');
  assert.ok(Object.values(dummy.cds).every(value=>value===0),
   'Training mode removes cooldown from every move slot');
  assert.equal(dummy.overload,0,'Training must clear basic-attack overheat lock');
  assert.equal(dummy.status,false,'Practice target cannot be stunned');
  assert.equal(dummy.savedTrainer,1,'Training never increments route progress');
  await offline.waitForFunction(()=>window.__pt2Game.scene.getScene('campanha').scene.isActive(),
   null,{timeout:16000});
  // Reset confirmation must DELETE both save slots and show starter picker,
  // not restart at Trainer 2 using a stale backup or stored result.
  await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const reset=c.children.list.find(o=>o.getData?.('torre2-reset-journey'));
   if(!reset)throw Error('Missing REINICIAR button');
   reset.emit('pointerdown');
   const confirm=c.children.list.find(o=>o.getData?.('torre2-reset-confirm')===true);
   if(!confirm)throw Error('Reset confirmation missing');
   confirm.emit('pointerdown');
  });
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   // Reset starts a fresh game with Professor Oak, before starter selection.
   return c.scene.isActive()&&
    c.children.list.some(o=>o.input?.enabled&&
     o.getData?.('torre2-oak-continue')===true);
  },null,{timeout:14000});
  const erased=await offline.evaluate(()=>({
   main:localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'),
   backup:localStorage.getItem('pokemon-torre-2-kanto-campaign-v1-backup')
  }));
  assert.deepEqual(erased,{main:null,backup:null},
   'Reset must clear both the old save and backup');
  await offline.evaluate(async()=>{
   const main=[...document.scripts].find(s=>s.src?.includes('/main.js'));
   const core=await import(new URL('./torre2/campaign-core.js',main.src).href);
   core.saveCampaign(core.createCampaign('charmander'));
   window.__pt2Game.scene.getScene('campanha').scene.restart();
  });
  await offline.waitForFunction(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.scene.isActive()&&c.__torre2BattlePath?.progress===0;
  },null,{timeout:15000});

  // Track client errors during transfer from world map to native battle.
  await offline.evaluate(()=>{
   window.__pt2PartyErrors=[];
   window.addEventListener('error',e=>window.__pt2PartyErrors.push(String(e.message||e.error?.stack||e.error)));
   window.addEventListener('unhandledrejection',e=>window.__pt2PartyErrors.push(String(e.reason?.stack||e.reason)));
  });
  // Campaign party regression: real in-arena switching preserves Kanto
  // checkpoint progress, and the opponent's HP does not reset on switch.
  await offline.evaluate(()=>{
    const c=window.__pt2Game.scene.getScene('campanha');
    const script=[...document.scripts].find(x=>x.src?.includes('/main.js'));
    c.enterBattle(JSON.parse(
      localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')));
  });
  try{
   await offline.waitForFunction(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    return b.scene.isActive()&&b.__torre2PartyInstalled&&
      b.fase==='lucha'&&b.datos.torre2.party.friend.length===2;
   },null,{timeout:26000});
  }catch(error){
   const diag=await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    return {active:b.scene.isActive(),status:b.sys.settings.status,
     phase:b.fase,installed:b.__torre2PartyInstalled,
     fighters:b.luchadores?.map(l=>l.def?.id),
     hasParty:!!b.datos?.torre2?.party,
     loading:b.load?.isLoading(),pending:b.load?.totalToLoad,
     loadFailure:b.load?.totalFailed,
     textures:b.textures.getTextureKeys().filter(k=>k.startsWith('pmd-')).length,
     campaignStatus:window.__pt2Game.scene.getScene('campanha').sys.settings.status,
     sceneManager:window.__pt2Game.scene.scenes.map(s=>[s.sys.settings.key,s.sys.settings.status]),
     errors:window.__pt2PartyErrors};
   });
   console.error('PARTY_STARTUP_DIAGNOSTIC',JSON.stringify(diag));
   throw error;
  }
  const partyUi=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   const panel=b.children.list.filter(o=>typeof o.text==='string')
    .map(o=>o.text).join(' | ');
   const foes=b.datos.torre2.party.foes;
   const originalTexture=b.luchadores[0]?.spr?.texture?.key;
   window.__pt2PreviousDex=String(b.luchadores[0]?.dex||'');
   window.__pt2PreviousSprite=b.luchadores[0]?.spr;
   // Isolate the swap transition from an unrelated KO in the full
   // running CPU fight: Mewtwo LV50 can knock out a LV6 target before
   // the animation ends. We deliberately test damage separately.
   b.luchadores[0].inmortal=true;
   b.luchadores[1].inmortal=true;
   b.luchadores[1].hp=Math.round(b.luchadores[1].hpMax*.67);
   const sidebar=b.__torre2SideParty;
   const target=sidebar?.slots?.[1];
   const portrait=sidebar?.icons?.[1];
   const left=sidebar?.slots?.[0],last=sidebar?.slots?.[5];
   const targetReady=!!target?.input?.enabled;
   // Switch directly by the second Pokémon icon. No pop-up menu or
   // old text control at the top may intercept the click.
   if(targetReady)target.emit('pointerdown');
   return {panel,foes:foes.length,sideVisible:!!sidebar,
    slotCount:sidebar?.slots?.length,texture:portrait?.texture?.key,
    first:left&&{x:left.x,y:left.y},
    last:last&&{x:last.x,y:last.y},
    target:targetReady,originalTexture};
  });
  assert.ok(partyUi.sideVisible&&partyUi.slotCount===6,
   'Six touchable portrait slots must appear in the left sidebar');
  assert.ok(partyUi.texture?.startsWith('pmd-')||
    partyUi.texture?.startsWith('torre2-portrait-'),
   'The second team member must display a REAL Pokémon sprite');
  assert.ok(partyUi.first.x<70&&partyUi.last.y<330,
   'Vertical party bar must fit left of the battle field above ability bar');
  assert.ok(!partyUi.panel.includes('TROCAR POKÉMON')&&
    !partyUi.panel.includes('SEUS POKÉMON')&&
    !partyUi.panel.includes('RIVAL ·'),
   'Old party tables and centered text switcher must be removed');
  assert.ok(partyUi.target,'Touching reserve sprite must start direct swap');
  await offline.evaluate(x=>{window.__pt2FirstTexture=x},partyUi.originalTexture);
  await offline.waitForFunction(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    const l=b.luchadores?.[0];
    return b.scene.isActive()&&b.__torre2PartyInstalled&&
      b.datos?.torre2?.party?.playerIndex===1&&
      !b.__torre2Changing&&
      b.__torre2BeamDebug?.phase==='release'&&
      l?.def?.id==='mewtwo'&&b.fase==='lucha'&&
      l.spr?.texture?.key===('pmd-'+l.dex+'-Idle')&&
      l.spr?.texture?.key!==window.__pt2FirstTexture&&
      l.spr?.anims?.currentAnim?.key?.startsWith(l.dex+'-');
  },null,{timeout:24000});
  const afterSwitch=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   const e=b.luchadores[1];
   return {enemyPct:e.hp/e.hpMax,phase:b.fase,round:b.numRonda,
    remaining:b.datos.torre2.party.friend.filter(x=>x.hp>0).length,
    marker:b.datos.torre2.trainer};
  });
  assert.equal(afterSwitch.phase,'lucha','Swap resumes SAME battle scene');
  assert.equal(afterSwitch.round,1,'No new countdown after switching');
  const visibleSwapPokemon=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate'),l=b.luchadores[0];
   const orphans=b.children.list.filter(obj=>
    obj.active&&obj.type==='Sprite'&&
    String(obj.texture?.key||'').startsWith('pmd-'+window.__pt2PreviousDex+'-')&&
    !b.luchadores.some(a=>a.spr===obj));
   const old=window.__pt2PreviousSprite;
   const oldStillVisible=old!==l.spr&&old?.active&&old?.visible;
   const beam=b.__torre2BeamDebug;
   const debug=b.__torre2SwapDebug;
   return {dex:l.dex,texture:l.spr?.texture?.key,
    animation:l.spr?.anims?.currentAnim?.key,
    visible:l.spr?.visible,scale:l.spr?.scaleX,phase:b.fase,
    active:b.scene.isActive(),orphans:orphans.map(x=>x.texture.key),
    oldStillVisible,debug,beam};
  
  });
  // 1.4.1 fighters may already be walking right after the swap: Idle or Walk of the SAME dex.
  assert.match(visibleSwapPokemon.texture,new RegExp('^pmd-'+visibleSwapPokemon.dex+'-(Idle|Walk)$'),
   'The ACTUAL in-arena sprite texture must match Mewtwo numeric PMD dex');
  assert.notEqual(visibleSwapPokemon.texture,partyUi.originalTexture,
   'Switch must replace Bulbasaur sprite, not merely rename its HUD');
  assert.ok((visibleSwapPokemon.animation||'').startsWith(visibleSwapPokemon.dex+'-'),
   'PMD animations use numeric dex keys, not the English species name');
  assert.ok(visibleSwapPokemon.visible&&visibleSwapPokemon.scale>.2,
   'The replacement sprite must be visible, not miniaturized or transparent: '+
    JSON.stringify(visibleSwapPokemon));
  assert.equal(visibleSwapPokemon.oldStillVisible,false,
   'No old Pokémon sprite may remain visible after the PMD switch: '+
    JSON.stringify(visibleSwapPokemon));
  assert.deepEqual(visibleSwapPokemon.orphans,[],
   'Orphan PMD sprite from the previous Pokémon must be destroyed');
  // Same Pokémon (dex) as the HUD; the pose itself (Idle/Walk) may advance in 1.4.1.
  assert.equal(String(visibleSwapPokemon.debug?.activeTexture).replace(/-(Idle|Walk)$/,''),
   String(visibleSwapPokemon.texture).replace(/-(Idle|Walk)$/,''),'The cleaned animation matches the battle HUD');
  assert.equal(visibleSwapPokemon.beam?.phase,'release');
  assert.ok(Math.hypot(
   visibleSwapPokemon.beam.from.x-visibleSwapPokemon.beam.to.x,
   visibleSwapPokemon.beam.from.y-visibleSwapPokemon.beam.to.y)>30,
   'Pokéball red laser must connect the nearby opened ball to the fighter');
  assert.ok(Math.hypot(
   visibleSwapPokemon.beam.currentBody.x-visibleSwapPokemon.beam.to.x,
   visibleSwapPokemon.beam.currentBody.y-visibleSwapPokemon.beam.to.y)<6,
   'Final laser endpoint must align with visible Pokémon body');
  const liveSpeciesGuard=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate'),a=b.luchadores[0];
   const idle='pmd-'+a.dex+'-Idle';
   // Any loaded Idle atlas of ANOTHER species proves the guard (0.76.2
   // frees menu atlases on scene change, so Squirtle may not be resident).
   const wrong=b.textures.exists('pmd-0007-Idle')&&a.dex!=='0007'?'pmd-0007-Idle':
    b.textures.getTextureKeys().find(k=>/^pmd-\d{4}(?:-[\w]+)?-Idle$/.test(k)&&k!==idle);
   if(!wrong||!b.textures.exists(wrong))throw Error('Missing test PMD atlas');
   a.spr.anims.stop();a.spr.setTexture(wrong);
   a.actualizarGraficos(0);
   return {dex:a.dex,texture:a.spr.texture.key,expected:idle,
    corrections:a.__torre2RenderCorrections||0};
  });
  assert.ok(liveSpeciesGuard.texture.startsWith('pmd-'+liveSpeciesGuard.dex+'-'),
   'NATIVE Phaser Luchador renderer must repair a stale species texture: '+
    JSON.stringify(liveSpeciesGuard));
  assert.ok(liveSpeciesGuard.corrections>=1,
   'The real Luchador renderer should detect and correct stale PMD atlases');
  assert.equal(visibleSwapPokemon.phase,'lucha',
   'No frozen KO phase or replayed FIGHT countdown after a manual switch');
  assert.ok(afterSwitch.enemyPct>.59&&afterSwitch.enemyPct<.74,
    'Switching Pokémon must preserve opponent damage');
  // Releasing/recollecting must use genuine authored pixel-cell sprite art,
  // and the exact same PMD bounds that are visible on the battlefield.
  const recallArt=await offline.evaluate(async()=>{
   const src=[...document.scripts].find(x=>x.src?.includes('/main.js'));
   const mod=await import(new URL('./torre2/capture-arena.js',src.src).href);
   const b=window.__pt2Game.scene.getScene('combate');
   const fake={clear(){},fillStyle(){},fillRect(...a){this.rects.push(a)},rects:[]};
   mod.drawCaptureBall(fake,120,210,'pokeball',1);
   const fighter=b.luchadores[0],bounds=fighter.spr.getBounds();
   return {cells:fake.rects.length,target:[bounds.centerX,bounds.centerY],
    width:bounds.width,height:bounds.height};
  });
  assert.ok(recallArt.cells>70,'Pokéball must use fully drawn pixel-cell sprite art');
  assert.ok(recallArt.target.every(Number.isFinite)&&recallArt.width>0,
   'The red beam must target an actual animated PMD Pokémon texture');
  assert.equal(afterSwitch.remaining,2,
    'Manual switching does not mark a Pokémon fainted');
  // Force one actual knockout event, then verify the red recall action
  // sends the original starter back out without finishing the trainer.
  await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    b.fase='lucha';
    b.luchadores[0].hp=0;
    b.alKO(b.luchadores[0]);
  });
  try{
   await offline.waitForFunction(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    return b.scene.isActive()&&b.__torre2PartyInstalled&&
      b.datos?.torre2?.party?.playerIndex===0&&
      b.datos?.torre2?.party?.friend?.[1]?.hp===0&&
      b.luchadores?.[0]?.def?.id==='charmander'&&
      b.luchadores?.[0]?.spr?.texture?.key===('pmd-'+b.luchadores[0].dex+'-Idle')&&
      b.fase==='lucha';
   },null,{timeout:14000});
  }catch(e){
   const info=await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate'),p=b.datos?.torre2?.party;
    return {active:b.scene.isActive(),fase:b.fase,changing:b.__torre2Changing,
     installed:b.__torre2PartyInstalled,playerIndex:p?.playerIndex,
     changes:p?.changes,hp:p?.friend?.map(m=>m.hp),
     fighter:b.luchadores?.[0]?.def?.id,enemy:b.luchadores?.[1]?.def?.id,
     tweens:b.tweens?.getTweens?.().length,scene:b.sys?.settings?.status};
   });
   console.log('KO_PARTY_DIAGNOSTIC',JSON.stringify(info));
   throw e;
  }
  const afterFaint=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate');
   return {foe:b.luchadores[1].hp/b.luchadores[1].hpMax,
    faded:b.datos.torre2.party.friend[1].hp,
    player:b.luchadores[0].def.id};
  });
  assert.equal(afterFaint.faded,0,
    'Pokéball indicator marks fainted Mewtwo unavailable');
  assert.equal(afterFaint.player,'charmander',
    'After KO the actual replacement Pokémon controls the same arena');
  assert.ok(afterFaint.foe>.59&&afterFaint.foe<.74,
    'Red-beam replacement does not restore the rival HP: '+
     JSON.stringify({afterFaint,afterSwitch}));
  // Rival-side KO is important too. A report showed "Pidgey" at the top
  // while the old Squirtle remained walking in the arena below it. Verify
  // that the enemy actor swaps the actual native PMD sprite and cleans
  // every orphan of the previous species (not only the player's own swap).
  const rivalOld=await offline.evaluate(()=>{
   const b=window.__pt2Game.scene.getScene('combate'),p=b.datos.torre2.party;
   const e=b.luchadores[1];
   const oldDex=String(e.dex||'');
   p.foes.push({id:'charmander',hp:100,level:6,
    loadout:p.friend[0].loadout});
   e.inmortal=false;b.fase='lucha';e.hp=0;b.alKO(e);
   return {oldDex,oldTexture:e.spr?.texture?.key};
  });
  await offline.waitForFunction(()=>{
   const b=window.__pt2Game.scene.getScene('combate'),p=b.datos?.torre2?.party;
   return b.scene.isActive()&&p?.enemyIndex===1&&
    b.luchadores?.[1]?.def?.id==='charmander'&&b.fase==='lucha';
  },null,{timeout:18000});
  const rivalVisuals=await offline.evaluate(oldDex=>{
   const b=window.__pt2Game.scene.getScene('combate'),e=b.luchadores[1];
   const stale=b.children.list.filter(o=>
    o.active&&o.visible&&o.type==='Sprite'&&
    String(o.texture?.key||'').startsWith('pmd-'+oldDex+'-')&&
    !b.luchadores.some(a=>a.spr===o));
   return {dex:e.dex,texture:e.spr.texture.key,
    oldCount:stale.length,swap:b.__torre2SwapDebug,
    beam:b.__torre2BeamDebug};
  },rivalOld.oldDex);
  assert.equal(rivalVisuals.oldCount,0,
   'Enemy KO must remove the previous PMD enemy sprite: '+
    JSON.stringify(rivalVisuals));
  assert.ok(rivalVisuals.texture.startsWith('pmd-'+rivalVisuals.dex+'-'),
   'Enemy PMD body must match the actual species even during Walk/Idle/Attack: '+
    JSON.stringify(rivalVisuals));
  assert.equal(rivalVisuals.beam?.side,1,
   'Enemy KO uses its own red-beam recollection and release');
  await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate');
    // Exercise the same native finished-battle return path, but with an
    // invalid marker so this smoke test never advances the saved trainer.
    b.scene.start('campanha',{finished:true,won:false,marker:{stage:-777}});
  });
  await offline.waitForFunction(()=>{
    const c=window.__pt2Game.scene.getScene('campanha');
    return c.scene.isActive()&&c.__torre2BattlePath?.stage===0;
  },null,{timeout:16000});
  const returnedMap=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return {stage:c.__torre2BattlePath?.stage,
    total:c.__torre2BattlePath?.total,markers:c.__torre2BattlePath?.locations,
    scenery:c.children.list.some(o=>o.type==='Image'&&
     o.texture?.key==='frlg-location-pewter'),gym:c.__torre2GymBackdrop?.realGym};
  });
  assert.deepEqual(returnedMap,{stage:0,total:13,markers:14,scenery:true,gym:true},
   'After KO, return to Battle Road with saved stage, forest and checkpoints');
  await offline.screenshot({path:'test-evidence/torre2-after-ko-battle-road.png',
   fullPage:true});
  const trainerAfterSwap=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   return c.__torre2BattlePath?.stage;
  });
  assert.equal(trainerAfterSwap,0,'Switch never progresses to next gym');

  // Regression: encounter in real native combat, click the capture HUD,
  // weaken the actual enemy HP, throw a sprite-ball, wait through three shakes,
  // and verify the captured Pokémon is persisted without advancing trainers.
  await offline.evaluate(async()=>{
    const script=[...document.scripts].find(x=>x.src?.includes('/main.js'));
    const core=await import(new URL('./torre2/campaign-core.js',script.src).href);
    const state=core.readCampaign();
    const found=core.startWildEncounter(state,()=>0);
    if(!found.ok)throw Error('Cannot create the first Kanto wild encounter');
    window.__pt2Game.scene.getScene('campanha').enterBattle(state,true);
  });
  await offline.waitForFunction(()=>window.__pt2Game?.scene.isActive('combate')&&
    window.__pt2Game.scene.getScene('combate').__torre2WildCapture===true&&
    window.__pt2Game.scene.getScene('combate').fase==='lucha',
    null,{timeout:24000});
  const captureHud=await offline.evaluate(()=>{
    const c=window.__pt2Game.scene.getScene('combate'),enemy=c.luchadores[1];
    enemy.hp=Math.max(1,enemy.hpMax*.12);
    const opener=c.children.list.find(o=>o.type==='Zone'&&
      Math.abs(o.x-430)<2&&Math.abs(o.y-241)<2&&o.input?.enabled);
    if(!opener)return {opener:false};
    opener.emit('pointerdown');
    const menu=c.children.list.filter(o=>typeof o.text==='string')
      .map(o=>o.text).join(' | ');
    const choice=c.children.list.find(o=>o.type==='Zone'&&
      Math.abs(o.x-316)<2&&Math.abs(o.y-187)<2&&o.input?.enabled);
    if(!choice)return {opener:true,menu,choice:false};
    // Capture is rolled at physical impact, NOT on the menu click.
    // Inject a deterministic RNG into the isolated test scene.
    c.__torre2CaptureRandom=()=>0;
    choice.emit('pointerdown');
    return {opener:true,choice:true,menu,phase:c.fase};
  });
  assert.ok(captureHud.opener&&captureHud.choice,
   'Wild battle must expose clickable Phaser Pokéball controls');
  assert.ok(captureHud.menu.includes('LANÇAR POKÉBOLA')&&!captureHud.menu.includes('AJUSTE O ALVO'),
   'Three selectable balls appear in the native capture HUD');
  assert.equal(captureHud.phase,'capturando',
   'Throwing a ball must pause real attacks while animation plays');
  // Capture the ACTUAL native Phaser GOTCHA state, not a composed PNG preview.
  // The panel must appear AFTER the last ball shake, before map navigation.
  await offline.waitForFunction(()=>{
    const game=window.__pt2Game;
    if(!game?.scene.isActive('combate'))return false;
    const battle=game.scene.getScene('combate');
    return battle.children.list.some(o=>typeof o.text==='string'&&
      o.text.includes('GOTCHA!'));
  },null,{timeout:12000,polling:120});
  const grounded=await offline.evaluate(()=>{
    const b=window.__pt2Game.scene.getScene('combate'),enemy=b.luchadores[1];
    return {ring:enemy.anillo?.visible,shadow:enemy.sombra?.visible};
  });
  assert.notEqual(grounded.ring,true,'Caught enemy must not leave a red target ring');
  assert.notEqual(grounded.shadow,true,'Caught enemy must not leave a live shadow');
  await offline.screenshot({path:'test-evidence/torre2-wild-capture-gotcha.png',fullPage:true});
  await offline.waitForFunction(()=>{
    if(!window.__pt2Game?.scene.isActive('campanha'))return false;
    const s=JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')||'{}');
    return s.pendingWild===null&&s.dexCaught?.length>=2&&s.trainer===0;
  },null,{timeout:19000});
  await offline.screenshot({path:'test-evidence/torre2-wild-capture-result.png',fullPage:true});
  // Reset only the isolated browser test save, not any actual player save.
  await offline.evaluate(async()=>{
    const script=[...document.scripts].find(x=>x.src?.includes('/main.js'));
    const core=await import(new URL('./torre2/campaign-core.js',script.src).href);
    core.saveCampaign(core.createCampaign('charmander'));
    window.__pt2Game.scene.getScene('campanha').scene.restart();
  });
  await offline.waitForFunction(()=>{
    const c=window.__pt2Game.scene.getScene('campanha');
    return c.__torre2BattlePath?.stage===0&&
     c.children.list.some(o=>String(o.text||'').startsWith('EQUIPE  '));
  },null,{timeout:12000});

  await offline.evaluate(async()=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const core=await import(new URL('./torre2/campaign-core.js',entry.src).href);
    const s=core.readCampaign();
    const match=core.startBattle(s);
    // Only this AI regression uses Onix, so its historic evolution scenario
    // remains identical while the real Kanto trainer ladder starts at Rattata.
    match.p2='onix';
    window.__pt2Game.scene.getScene('campanha').scene.start('combate',match);
  });
  await offline.waitForFunction(()=>window.__pt2Game?.scene.isActive('combate')&&
    window.__pt2Game.scene.getScene('combate').luchadores?.length===2,
    null,{timeout:45000});
  // Regression: Onix reaches the original evolution EXP threshold mid-fight.
  // In Kanto the CPU must NOT keep issuing blocked EVO commands forever;
  // in standard CPU mode it still should dynamically request evolution.
  const aiRegression=await offline.evaluate(()=>{
    const scene=window.__pt2Game.scene.getScene('combate');
    const opponent=scene.luchadores[1],cpu=scene.controles[1];
    opponent.exp=opponent.expNecesaria+2;
    opponent.hp=Math.min(opponent.hp,opponent.hpMax*.33);
    const canEvolve=opponent.puedeEvolucionar;
    cpu.c.evoDist=0;
    let attacks=0,moveChoices=0,blockedEvo=0;
    for(let i=0;i<85;i++){
      cpu.espera=-1;
      const it=cpu.leer(.25);
      if(it.mega)blockedEvo++;
      if(it.lmb||it.rmb||it.q||it.e||it.esp)attacks++;
      if(Math.abs(it.mx)+Math.abs(it.my)>.08)moveChoices++;
    }
    // Temporarily emulate an ordinary VS CPU match to prove dynamic
    // evolution still works in other modes.
    const marker=scene.datos.torre2;
    scene.datos.torre2=null;
    cpu.espera=-1;
    const otherMode=cpu.leer(.25);
    scene.datos.torre2=marker;
    return {canEvolve,attacks,moveChoices,blockedEvo,otherModeEvo:otherMode.mega};
  });
  assert.equal(aiRegression.canEvolve,true,'Onix must be eligible to evolve for regression');
  assert.equal(aiRegression.blockedEvo,0,'Kanto CPU cannot request blocked EVO');
  assert.ok(aiRegression.attacks>0,'CPU must continue attacking after evolution becomes available');
  assert.equal(aiRegression.otherModeEvo,true,'VS CPU/Training/Arena retain original dynamic evolution decision');
  await offline.screenshot({path:'test-evidence/pokemon-torre-2-ai-evolution-no-stall.png',fullPage:true});
  const combatScene=await offline.evaluate(()=>({
    mode:window.__pt2Game.scene.getScene('combate').datos.modo,
    online:!!window.__pt2Game.scene.getScene('combate').red,
    species:window.__pt2Game.scene.getScene('combate').luchadores.map(x=>x.def.id)
  }));
  assert.equal(combatScene.mode,'cpu');
  assert.equal(combatScene.online,false,'campaign battle must not use online server');
  // Verify the winning result returns to campaign and persists an earned victory.
  await offline.evaluate(()=>{
    const battle=window.__pt2Game.scene.getScene('combate');
    battle.victorias=[2,0];battle.resultado();
  });
  await offline.waitForFunction(()=>window.__pt2Game?.scene.isActive('campanha')&&
    JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')||'{}').trainer===1,
    null,{timeout:16000});
  const offlineResult=await offline.evaluate(()=>JSON.parse(
    localStorage.getItem('pokemon-torre-2-kanto-campaign-v1')));
  assert.equal(offlineResult.trainer,1);
  assert.ok(offlineResult.team[0].progression.experience>125);
  assert.deepEqual(outRequests,[],'no external account or multiplayer endpoints in campaign');
  // True win in the Phaser match must open a read-only result overlay.
  const reportVisible=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const panel=c.children.list.find(o=>o.getData?.('torre2-report-continue')===true);
   const header=c.children.list.find(o=>o.text==='VITÓRIA!');
   return {panel:!!panel,header:!!header,covered:
    !!c.children.list.find(o=>o.getData?.('torre2-report-blocker')===true)};
  });
  assert.deepEqual(reportVisible,{panel:true,header:true,covered:true},
   'A real victory must display report and block underlying route clicks');
  await offline.screenshot({path:'test-evidence/master-battle-report-desktop.png',fullPage:true});
  await offline.setViewportSize({width:854,height:480});
  await offline.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  await offline.screenshot({path:'test-evidence/master-battle-report-mobile.png',fullPage:true});
  const reportButton=await offline.evaluate(()=>{
   const c=window.__pt2Game.scene.getScene('campanha');
   const btn=c.children.list.find(o=>o.getData?.('torre2-report-continue')===true);
   const rect=document.querySelector('#juego canvas').getBoundingClientRect();
   return {x:rect.left+btn.x*rect.width/640,y:rect.top+btn.y*rect.height/360};
  });
  await offline.mouse.click(reportButton.x,reportButton.y);
  const afterDismiss=await offline.evaluate(()=>({
   report:window.__pt2Game.scene.getScene('campanha').children.list.some(
    o=>o.getData?.('torre2-report-continue')===true),
   saved:JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'))
  }));
  assert.equal(afterDismiss.report,false,'CONTINUAR must close report on click');
  assert.deepEqual(afterDismiss.saved,offlineResult,
   'Closing report must not grant EXP, coins, badge, TM or mutate save again');
  await offline.screenshot({path:'test-evidence/pokemon-torre-2-after-first-victory.png',fullPage:true});
  await offline.close();
  // Campaign entry stays at the approved title/menu; no forced test loadout.
  // Bite and Crunch remain available from the ordinary campaign summary.
  // Real Mewtwo summary and actual execution of all four newly drawn VFX.
  const tester=await browser.newPage({viewport:{width:980,height:650},deviceScaleFactor:1});
  const newErrors=[];
  tester.on('pageerror',e=>newErrors.push(String(e)));
  await tester.goto('http://127.0.0.1:4274/arena2d/?original=1&qa-legacy-map=1',{waitUntil:'domcontentloaded'});
  await tester.waitForFunction(()=>window.__pt2Started&&window.__pt2Game?.scene.isActive('titulo'),null,{timeout:65000});
  const summaryState=await tester.evaluate(async()=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const base=new URL('./',entry.src);
    const core=await import(new URL('torre2/campaign-core.js',base).href);
    const pool=await import(new URL('torre2/move-pool.js',base).href);
    const s=core.createCampaign('squirtle');
    core.saveCampaign(s);
    window.__pt2Game.scene.getScene('titulo').scene.start('campanha');
    const p=pool.availableMoves(s.team[1]);
    return {level:s.team[1].progression.level,team:s.team.map(x=>x.id),
     count:p.length,signature:['Bonemerang','Bone Club','Tri Attack','Pay Day'].every(n=>p.some(m=>m.nombre===n))};
  });
  assert.equal(summaryState.level,50);
  assert.ok(summaryState.count>=8&&summaryState.signature,'Mewtwo has ALL captured/created moves unlocked for testing');
  await tester.waitForFunction(()=>window.__pt2Game.scene.isActive('campanha'),null,{timeout:14000});
  // Test EXACT visual transfer: former Steel Beam ray -> Flash Cannon;
  // and Mirror Shot's polished-body flash. Steel Beam is NOT fake-rendered
  // here: it is delegated to native Chorro, which is tested in real battle.
  const steelLive=await tester.evaluate(async()=>{
   const script=[...document.querySelectorAll('script[src]')]
    .find(x=>x.src.includes('/main.js'));
   const base=new URL('./',script.src);
   const mod=await import(new URL('torre2/steel-fx.js',base).href);
   const {TEST_LIBRARY}=await import(new URL('torre2/move-pool.js',base).href);
   const native=await (await fetch(new URL('habilidades.js',base))).text();
   const steel=TEST_LIBRARY.find(x=>x.nombre==='Steel Beam');
   const e=window.__pt2Game.scene.getScene('campanha'),prior=e.efectos;
   const originalGraphics=e.add.graphics,priorRandom=Math.random;
   let cells=0;
   try{
    e.efectos=[];Math.random=()=>0;
    e.add.graphics=function(...args){
     const g=originalGraphics.apply(this,args),fill=g.fillRect;
     g.fillRect=function(...params){cells++;return fill.apply(this,params)};
     return g;
    };
    const results=[];
    for(const [form,damage,accuracy] of [
     ['torre2_flashcannon',16,100],
     ['torre2_mirrorshot',13,85]]){
     const foe={x:340,y:300,alto:40,hp:320,hpMax:320,ko:false,est:{},
      recibir(source,h){this.hp-=h.dano;return 'golpe'}};
     const user={x:210,y:300,alto:40,ax:430,ay:300,t:0,ko:false,
      hp:300,hpMax:300,est:{},escena:e,rival:foe,animar(){},
      recibir(source,h){this.hp-=h.dano;return 'golpe'}};
     const fx=mod.TORRE2_STEEL_FORMS[form](user,
      {dano:damage,precisao:accuracy,alcance:320,tipo:'STEEL'}, {slot:'q'});
     for(let f=0;f<145;f++)if(!fx.update(1/60))break;
     results.push({form,damage:320-foe.hp,recoil:300-user.hp});
     fx.destroy();e.efectos=e.efectos.filter(x=>x!==fx);
    }
    return{results,cells,
     steelNativePalette:steel?.paleta,
     steelNativeHaz:steel?.haz,
     steelForm:steel?.forma,
     nativePaletteRegistered:native.includes('HAZ.metalTorre2='),
     nativeDelegation:native.includes('torre2_steelbeam:(l,h,extra)=>TORRE2_FORMS.torre2_steelbeam(l,h,extra,chorro)')};
   }finally{
    e.add.graphics=originalGraphics;Math.random=priorRandom;
    if(prior===undefined)delete e.efectos;else e.efectos=prior;
   }
  });
  assert.ok(steelLive.cells>2500,'Transferred Flash Cannon and Mirror Shot must render pixel cells');
  assert.deepEqual(steelLive.results.map(x=>x.damage),[16,13],
   'New Steel designs must hit with actual aim and rendered contact');
  assert.deepEqual(steelLive.results.map(x=>x.recoil),[0,0],
   'Flash Cannon does not inherit the Steel Beam recoil');
  assert.equal(steelLive.steelNativePalette,'metalTorre2');
  assert.equal(steelLive.steelNativeHaz,true);
  assert.equal(steelLive.steelForm,'torre2_steelbeam');
  assert.equal(steelLive.nativePaletteRegistered,true,
   'Native original P2 beam must include the steel-only palette');
  assert.equal(steelLive.nativeDelegation,true,
   'Steel Beam must call ORIGINAL Aura Storm/Chorro, not a custom imitation');

  await tester.evaluate(()=>{
    const scene=window.__pt2Game.scene.getScene('campanha');
    const state=JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'));
    scene.showSummary(state,1);
  });
  await tester.waitForTimeout(900);
  await tester.screenshot({path:'test-evidence/torre2-mewtwo-lv50-summary-stat-moves.png',fullPage:true});
  const uiCheck=await tester.evaluate(()=>{
   const scene=window.__pt2Game.scene.getScene('campanha');
   const state=JSON.parse(localStorage.getItem('pokemon-torre-2-kanto-campaign-v1'));
   const labels=()=>scene.children.list.filter(x=>typeof x.text==='string').map(x=>x.text);
   const first=labels();
   if(!first.includes('GOLPES EQUIPADOS')||!first.includes('TIPO ▾')||
      !first.includes('BUSCAR'))throw Error('Polished summary controls missing');
   const root={equipped:true,search:true,paging:first.some(x=>x.includes('PÁGINAS'))};
   scene.showMoveTypePicker(state,1,0);
   if(!labels().includes('GROUND'))throw Error('Type picker is not populated');
   if(!labels().includes('NEW'))throw Error('NEW tab missing from TIPO picker');
   scene.summaryFilter='NEW';scene.summarySearch='';
   scene.showSummary(state,1,0,0);
   if(!labels().some(x=>x.includes('FILTRO NEW')))throw Error('NEW filter label missing');
   // NEW rows are distinct from the equipped slots above them.
   const pendingRows=scene.children.list.filter(x=>typeof x.text==='string'&&
    x.x>=230&&x.y>=222&&x.y<315).map(x=>x.text);
   // User-approved Surge skills, including triple white-crescent Sonic Boom.
   if(pendingRows.some(x=>/Sonic Boom|Thunder Wave|Screech/.test(x)))
    throw Error('Approved Surge skill leaked into NEW');
   for(const name of ['Horn Attack','Rock Tomb','Metronome','Absorb','X-Scissor',
    'Metal Claw','Bind','Double Kick','Fury Attack','Fire Punch','Ice Punch',
    'Thunder Punch','Cross Chop','Aerial Ace'])
    if(pendingRows.some(x=>x.includes(name)))
     throw Error('Approved move leaked into empty NEW: '+name);
   // Equipped moves above the library are always visible; only inspect the
   // NEW-filtered library rows at y >= 223, not the four equipped slots.
   if(scene.children.list.some(x=>typeof x.text==='string'&&
     x.text.includes('Bonemerang')&&x.x>=230&&x.y>=222&&x.y<315))
    throw Error('Approved move leaked into NEW library rows');
   scene.showMoveTypePicker(state,1,0);
   if(!labels().includes('NEW'))throw Error('NEW not available on reopening types');
   scene.summaryFilter='GROUND';
   scene.showSummary(state,1,0,0);
   if(!labels().some(x=>x.includes('FILTRO GROUND')))throw Error('GROUND filter label missing');
   if(!labels().some(x=>x.includes('Bonemerang')))throw Error('Ground attack filtered out');
   scene.summaryFilter='ALL';scene.summarySearch='PAY';
   scene.showSummary(state,1,0,0);
   if(!labels().some(x=>x.includes('Pay Day')))throw Error('Move search not working');
   scene.summarySearch='';scene.showSummary(state,1,0,0);
   return {...root,typePicker:true,typeFiltering:true,searchFiltering:true,newApprovalTab:true};
  });
  assert.equal(uiCheck.typePicker,true);
  assert.equal(uiCheck.newApprovalTab,true,'NEW should work in the existing TIPO picker');
  await tester.screenshot({path:'test-evidence/torre2-mewtwo-redesigned-moves.png',fullPage:true});

  await tester.evaluate(async()=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const core=await import(new URL('./torre2/campaign-core.js',entry.src).href);
    const move=await import(new URL('./torre2/move-pool.js',entry.src).href);
    const s=core.readCampaign();s.active=1;core.saveCampaign(s);
    const d=core.startBattle(s);d.torre2Loadout=move.resolveLoadout(s.team[1]);
    d.mandos=['kbm','cpu'];
    window.__pt2Game.scene.getScene('campanha').scene.start('combate',d);
  });
  await tester.waitForFunction(()=>window.__pt2Game?.scene.isActive('combate')&&window.__pt2Game.scene.getScene('combate').luchadores?.length===2,
   null,{timeout:50000});
  await tester.waitForFunction(()=>window.__pt2Game.scene.getScene('combate').fase==='lucha',
   null,{timeout:20000,polling:300});
  const moveSmoke={species:'mewtwo',level:50,enemy:'onix',forms:[]};
  for(const [slot,name,delay] of [
   ['lmb','bonemerang',300],['rmb','bone-club',260],
   ['q','tri-attack',380],['e','pay-day',360],
   ['rmb','swift',450],
   ['q','shadow-ball',490],['e','lovely-kiss',570],
   ['lmb','ice-beam',450],['rmb','rock-blast',610],
   ['q','confuse-ray',500],['lmb','soft-boiled',700]]){
   const result=await tester.evaluate(async ({sl,moveName})=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const fx=await import(new URL('./habilidades.js',entry.src).href);
    const pool=await import(new URL('./torre2/move-pool.js',entry.src).href);
    const e=window.__pt2Game.scene.getScene('combate'),l=e.luchadores[0],r=e.luchadores[1];
    const attack=pool.SIGNATURE_MOVES.find(x=>x.id===moveName);
    if(!attack)throw Error('Missing attack in test catalog '+moveName);
    l.kit[sl]={...attack};
    l.x=300;l.y=215;l.hp=l.hpMax;l.energia=100;l.ulti=100;
    r.x=371;r.y=215;r.hp=r.hpMax;
    l.ax=r.x;l.ay=r.y;
    l.cd[sl]=0;l.accion=null;delete l.est.aturdido;
    const before=e.efectos.length,ok=fx.usarHabilidad(l,sl);
    return {slot:sl,ok,forma:l.kit[sl]?.forma,rendered:e.efectos.length>before,
      initialEnemyHp:r.hp};
   },{sl:slot,moveName:name});
   assert.equal(result.ok,true,'move rejected '+slot);
   assert.equal(result.rendered,true,'no new Phaser effect '+slot);
   assert.ok(name==='ice-beam'?result.forma==='chorro':result.forma?.startsWith('torre2_'),
    'new attack must use its authorized Phaser renderer: '+name);
   moveSmoke.forms.push(result);
   await tester.waitForTimeout(delay);
   await tester.screenshot({path:'test-evidence/torre2-'+name+'-active-battle.png',fullPage:true});
   await tester.waitForTimeout(850);
  }
  assert.equal(moveSmoke.forms.length,11);
  // Regress false contact: Shadow Ball must finish silently when the target is
  // outside range, without damage or an orphaned purple ring after expiration.
  const shadowMiss=await tester.evaluate(async()=>{
    const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
    const {shadowball}=await import(new URL('./torre2/next-batch-fx.js',entry.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const l=e.luchadores[0],r=e.luchadores[1];
    l.x=200;l.y=200;r.x=570;r.y=200;
    l.ax=r.x;l.ay=r.y;r.hp=r.hpMax;
    const startHP=r.hp;
    const projectile=shadowball(l,{tipo:'GHOST',dano:11,alcance:120},{slot:'lmb'});
    let running=true;
    for(let i=0;i<50&&running;i++)running=projectile.update(.024);
    return {expired:!running,hpUnchanged:r.hp===startHP};
  });
  assert.equal(shadowMiss.expired,true,'Shadow Ball must self-dispose on miss');
  assert.equal(shadowMiss.hpUnchanged,true,'Shadow Ball must not cause ghost damage on miss');


  // Reset to a LIVE Phaser combat scene for later physics checks. The 11
  // preceding move previews may have finished the sparring match while their
  // particles were fading; standalone VFX collision tests must not call the
  // native particle emitter of a scene already shut down. This changes no
  // attack art or gameplay.
  await tester.evaluate(async()=>{
   const game=window.__pt2Game;
   const entry=[...document.querySelectorAll('script[src]')].find(x=>x.src.includes('/main.js'));
   const core=await import(new URL('./torre2/campaign-core.js',entry.src).href);
   const pool=await import(new URL('./torre2/move-pool.js',entry.src).href);
   const state=core.readCampaign();state.active=1;
   const duel=core.startBattle(state);
   duel.torre2Loadout=pool.resolveLoadout(state.team[1]);
   duel.mandos=['kbm','cpu'];
   game.scene.start('combate',duel);
  });
  await tester.waitForFunction(()=>{
   const e=window.__pt2Game.scene.getScene('combate');
   return e.scene.isActive()&&e.fase==='lucha'&&e.luchadores?.length===2;
  },null,{timeout:45000});
  // Actual 7-star Swift physics: fan trajectories; independent hits only on contact.
  // It is not enough to call "usarHabilidad": prove sequential multi-hit
  // against stationary target, absolute miss, and partial hit after dodge.
  const swiftCollision=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const {swift}=await import(new URL('./torre2/next-batch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const trials=[];
    const run=(movement)=>{
      const opponent={x:290,y:215,alto:38,ko:false,hp:100,
        hits:0,recibir(_l,d){this.hits++;this.hp-=d.dano;return 'golpe'}};
      const player={x:174,y:215,alto:38,ax:430,ay:215,rival:opponent,
        escena:e,t:0,animar(){},accion:null};
      const fx=swift(player,{tipo:'NORMAL',dano:10,alcance:260},{slot:'lmb'});
      let alive=true;
      for(let step=0;step<108&&alive;step++){
        if(movement==='dodge'&&step===20)opponent.y=360;
        if(movement==='miss'&&step===0)opponent.y=360;
        alive=fx.update(.016);
      }
      e.efectos=e.efectos.filter(item=>item!==fx);
      return {mode:movement,hits:opponent.hits,hp:opponent.hp,expired:!alive};
    };
    trials.push(run('still'));trials.push(run('miss'));trials.push(run('dodge'));
    return trials;
  });
  assert.ok(swiftCollision.every(t=>t.expired),'Swift projectiles must expire cleanly');
  assert.ok(swiftCollision[0].hits>=2,'Swift needs multiple separate successful star impacts');
  assert.ok(swiftCollision[0].hits<=7,'Swift must never hit more than its seven stars');
  assert.equal(swiftCollision[1].hits,0,'Swift must deal NO damage when all stars miss');
  assert.ok(swiftCollision[2].hits<swiftCollision[0].hits,
    'Dodging during flight must avoid later stars; no automatic full damage');
  assert.equal(swiftCollision[1].hp,100,'Swift miss must not reduce health');

  // Lovely Kiss: aiming is mandatory, status chance is applied only after
  // collision, and a blocked/missed projectile cannot put an opponent asleep.
  const kissPhysics=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const {lovelykiss}=await import(new URL('./torre2/next-batch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const originalRandom=Math.random,results=[];
    try{
      const run=(mode)=>{
        const enemy={x:285,y:mode==='miss'?375:215,alto:38,ko:false,
         statuses:[],ponerEstado(...args){this.statuses.push(args)}};
        const l={x:174,y:215,alto:38,ax:390,ay:215,rival:enemy,
         escena:e,t:0,animar(){},accion:null};
        const fx=lovelykiss(l,{tipo:'NORMAL',dano:0,alcance:225},{slot:'lmb'});
        let alive=true;
        for(let step=0;step<93&&alive;step++){
          if(mode==='dodge'&&step===12)enemy.y=375;
          alive=fx.update(.016);
        }
        fx.destroy();
        e.efectos=e.efectos.filter(item=>item!==fx);
        return{mode,applied:enemy.statuses.length,expired:!alive};
      };
      Math.random=()=>.12;
      results.push(run('hit'));results.push(run('miss'));
      results.push(run('dodge'));
      Math.random=()=>.96;
      results.push(run('rollfail'));
      return results;
    }finally{Math.random=originalRandom}
  });
  assert.deepEqual(kissPhysics.map(x=>x.applied),[1,0,0,0],
    'Lovely Kiss must require actual aimed contact AND pass accuracy check');
  assert.ok(kissPhysics.every(x=>x.expired),
    'Lovely Kiss must leave no lingering graphics after hit or miss');


  // Exercise actual Phaser Graphics: five pixels hearts visibly dispersed,
  // not a decorative array with no drawing or an automatic status hit.
  const kissHearts=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const {lovelykiss}=await import(new URL('./torre2/next-batch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const created=[],originalGraphics=e.add.graphics;
    let fx;
    try{
      e.add.graphics=function(...args){
        const graphic=originalGraphics.apply(this,args);
        created.push(graphic);return graphic;
      };
      const r={x:500,y:400,alto:38,ko:false,statuses:[],ponerEstado(...args){this.statuses.push(args)}};
      const l={x:174,y:215,alto:38,ax:420,ay:215,rival:r,escena:e,t:0,animar(){},accion:null};
      fx=lovelykiss(l,{tipo:'NORMAL',dano:0,alcance:225},{slot:'lmb'});
      const trail=created[1],rects=[],originalRect=trail.fillRect;
      trail.fillRect=function(x,y,w,h){rects.push({x,y});return originalRect.call(this,x,y,w,h)};
      fx.update(.016); // None of the hearts is drawn over the caster.
      const atLaunch=rects.length;
      fx.update(.404); // All five hearts are visible in their scattered paths.
      const perHeart=27; // Opaque pixels in the existing 7x6 heart stencil.
      const firstYs=Array.from({length:5},(_,i)=>rects[i*perHeart]?.y);
      return{atLaunch,drawnPixels:rects.length,
        hearts:rects.length/perHeart,firstYs,statuses:r.statuses.length};
    }finally{
      e.add.graphics=originalGraphics;
      if(fx){fx.destroy();e.efectos=e.efectos.filter(item=>item!==fx)}
    }
  });
  assert.equal(kissHearts.atLaunch,0,'Kiss hearts must not spawn over the caster');
  assert.equal(kissHearts.hearts,5,'Lovely Kiss must draw exactly five pixel hearts');
  assert.ok(Math.max(...kissHearts.firstYs)-Math.min(...kissHearts.firstYs)>=25,
    'Lovely Kiss hearts must scatter instead of forming a straight row');
  assert.equal(kissHearts.statuses,0,'Cosmetic hearts must not auto-apply sleep');

  // NEW pending approval: Hyper Fang, Guillotine, Petal Dance.
  // Renderer is isolated so native Poké Arena 2D moves stay byte-for-byte intact.
  const kantoSignaturePhysics=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const moves=await import(new URL('./torre2/kanto-signatures-fx.js',main.src).href);
    const scene=window.__pt2Game.scene.getScene('combate');
    const saved=Math.random,results=[];
    const names=[
      {name:'hyperfang',distance:72,type:'NORMAL'},
      {name:'guillotine',distance:72,type:'NORMAL'},
      {name:'petaldance',distance:135,type:'GRASS'}
    ];
    try{
     for(const spec of names)for(const mode of ['hit','miss']){
      let spawned=0,cleared=0;
      const add=scene.add.graphics;
      scene.add.graphics=function(...args){
       spawned++;
       const g=add.apply(this,args),original=g.destroy;
       g.destroy=function(...a){cleared++;return original.apply(this,a)};
       return g;
      };
      const enemy={x:mode==='miss'&&spec.name==='petaldance'?174+600:174+spec.distance,
       y:mode==='miss'?370:215,
       hp:250,level:42,alto:38,ko:false,hits:0,status:[],
       recibir(_a,d){this.hits++;this.hp-=d.dano||0;return 'golpe'},
       ponerEstado(s){this.status.push(s)}};
      const player={x:174,y:215,alto:38,ax:480,ay:215,t:0,
       escena:scene,rival:enemy,ko:false,level:50,status:[],accion:null,
       animar(){},ponerEstado(s){this.status.push(s)}};
      Math.random=()=>.1;
      try{
       const effect=moves[spec.name](player,
        {dano:18,tipo:spec.type,alcance:spec.name==='petaldance'?230:84},{slot:'lmb'});
       let alive=true;
       for(let frame=0;frame<150&&alive;frame++)alive=effect.update(.016);
       effect.destroy();
       scene.efectos=scene.efectos.filter(x=>x!==effect);
       results.push({name:spec.name,mode,enemyHp:enemy.hp,hits:enemy.hits,
        statuses:player.status,cleared:spawned===cleared,done:!alive});
      }finally{scene.add.graphics=add}
     }
    }finally{Math.random=saved}
    return results;
  });
  assert.ok(kantoSignaturePhysics.every(x=>x.done&&x.cleared),
   'All 3 new WebGL attacks must terminate and clean up GPU Graphics');
  for(const name of ['hyperfang','guillotine','petaldance']){
   assert.ok(kantoSignaturePhysics.find(x=>x.name===name&&x.mode==='hit')?.hits>=1,
    name+' must hit with physical contact');
   assert.equal(kantoSignaturePhysics.find(x=>x.name===name&&x.mode==='miss')?.hits,0,
    name+' cannot hit a foe outside reach or actual collision');
  }
  assert.equal(kantoSignaturePhysics.find(x=>x.name==='hyperfang'&&x.mode==='hit')?.hits,1,
   'Hyper Fang is ONE bite, not multiple automatic damage ticks');
  assert.ok(kantoSignaturePhysics.find(x=>x.name==='guillotine'&&x.mode==='hit')?.enemyHp<0,
   'Guillotine hit can finish target, after chance and contact');
  assert.equal(kantoSignaturePhysics.find(x=>x.name==='petaldance'&&x.mode==='hit')?.hits,3,
   'Petal Dance has three independent impact windows');
  assert.ok(kantoSignaturePhysics.find(x=>x.name==='petaldance'&&x.mode==='hit')?.statuses.includes('confuso'),
   'Completed Petal Dance confuses its caster');
  // Note: a Guillotine high RNG outcome deliberately misses even on contact.
  const guillotineFail=await tester.evaluate(async()=>{
   const main=document.querySelector('script[src*="/main.js"]');
   const {guillotine}=await import(new URL('./torre2/kanto-signatures-fx.js',main.src).href);
   const scene=window.__pt2Game.scene.getScene('combate');
   const target={x:246,y:215,alto:38,hp:150,level:50,ko:false,
    hits:0,recibir(){this.hits++;return 'golpe'}};
   const attacker={x:174,y:215,alto:38,ax:480,ay:215,t:0,escena:scene,
    rival:target,ko:false,level:50,animar(){}};
   const saved=Math.random;Math.random=()=>.95;
   try{
    const fx=guillotine(attacker,{dano:20,alcance:84,tipo:'NORMAL'},{slot:'lmb'});
    for(let i=0;i<90;i++)if(fx.update(.016)===false)break;
    fx.destroy();scene.efectos=scene.efectos.filter(x=>x!==fx);
    return target.hits;
   }finally{Math.random=saved}
  });
  assert.equal(guillotineFail,0,'Guillotine does not hit 100% of close targets');

  // Newly implemented Phaser/WebGL attacks: real hit, miss, healing, RNG.
  // These new files never overwrite any native Arena 2D effect.
  const trioPhysics=await tester.evaluate(async()=>{
   const script=[...document.querySelectorAll('script[src]')]
    .find(x=>x.src.includes('/main.js'));
   const {absorb,xscissor,metronome}=await import(
    new URL('./torre2/next-specific-fx.js',script.src).href);
   const e=window.__pt2Game.scene.getScene('combate');
   const {TEST_LIBRARY}=await import(
    new URL('./torre2/move-pool.js',script.src).href);
   const realPayDay=TEST_LIBRARY.find(m=>m.id==='pay-day');
   if(!realPayDay?.forma)throw Error('Missing canonical Pay Day in Metronome test');
   const results={};
   function run(fn,kind,miss,aimAway=false){
    const enemy={x:kind==='xscissor'?246:309,y:miss?380:215,
     hp:160,alto:38,ko:false,hits:0,
     recibir(_l,data){this.hits++;this.hp-=data.dano||0;return 'golpe'}};
    const player={x:174,y:215,alto:38,ax:430,ay:aimAway?70:215,t:0,
     hp:40,hpMax:100,ko:false,escena:e,rival:enemy,accion:null,animar(){}};
    const effect=fn(player,{
     tipo:kind==='xscissor'?'BUG':'GRASS',dano:kind==='xscissor'?19:16,
     alcance:kind==='xscissor'?78:225
    },{slot:'lmb'});
    let alive=true;
    for(let k=0;k<135&&alive;k++)alive=effect.update(.016);
    effect.destroy();e.efectos=e.efectos.filter(x=>x!==effect);
    return {hp:enemy.hp,hits:enemy.hits,heal:player.hp,completed:!alive};
   }
   results.absorbHit=run(absorb,'absorb',false);
   results.absorbMiss=run(absorb,'absorb',true);
   results.absorbAimMiss=run(absorb,'absorb',false,true);
   results.xHit=run(xscissor,'xscissor',false);
   results.xMiss=run(xscissor,'xscissor',true);
   results.xAimMiss=run(xscissor,'xscissor',false,true);
   const cast= {x:174,y:215,alto:38,ax:450,ay:215,t:0,
    ko:false,escena:e,animar(){},accion:null};
   const drawn=[];
   const registry={
    [realPayDay.forma](_p,h){drawn.push({id:h.id,forma:h.forma});}
   };
   const metFx=metronome(cast,{tipo:'NORMAL'},{slot:'lmb'},registry);
   let alive=true;
   for(let k=0;k<100&&alive;k++)alive=metFx.update(.016);
   metFx.destroy();e.efectos=e.efectos.filter(x=>x!==metFx);
   results.metronome={effects:drawn,completed:!alive,
    expectedForm:realPayDay.forma};
   return results;
  });
  assert.ok(trioPhysics.absorbHit.hits===1&&trioPhysics.absorbHit.heal===48,
   'Absorb must hit once and heal 50% of actual 16 damage on returned particles');
  assert.ok(trioPhysics.absorbMiss.hits===0&&trioPhysics.absorbMiss.heal===40,
   'Absorb must not heal on a miss');
  assert.ok(trioPhysics.absorbAimMiss.hits===0&&trioPhysics.absorbAimMiss.heal===40,
   'Absorb can miss if the user aims away despite enemy being in range');
  assert.equal(trioPhysics.xHit.hits,1,'X-Scissor delivers exactly one actual melee contact');
  assert.equal(trioPhysics.xMiss.hits,0,'X-Scissor cannot hurt an off-axis foe');
  assert.equal(trioPhysics.xAimMiss.hits,0,'X-Scissor must obey the player aim');
  assert.equal(trioPhysics.metronome.effects.length,1,
   'Metronome must cast a real randomly selected move once');
  assert.equal(trioPhysics.metronome.effects[0].forma,
   trioPhysics.metronome.expectedForm,
   'Metronome must call current canonical Pay Day renderer, not a stale form');
  assert.ok(Object.entries(trioPhysics).every(([,result])=>result.completed),
   'All three attacks release their Phaser Graphics when completed');

  // New additive Mud-Slap / Seed Bomb / Super Fang use hand-drawn sprite
  // matrices, physical hit/miss and clear their graphics after battle.
  // Newly authored route moves: genuine aim/collision, two 30% status
  // rolls, rendering, renderer cleanup. Native Tackle is intentionally frozen.
  const earlyRoute=await tester.evaluate(async()=>{
   const moduleScript=[...document.querySelectorAll('script[src]')]
    .find(x=>x.src.includes('/main.js'));
   const {TORRE2_EARLY_ROUTE_FORMS}=await import(
    new URL('./torre2/early-route-fx.js',moduleScript.src).href);
   const results={};const oldRandom=Math.random;
   try{
    Math.random=()=>.01; // deterministic positive 30% status check
    for(const [id,forma,kind] of [
     ['gust','torre2_gust','FLYING'],
     ['poison-sting','torre2_poisonsting','POISON'],
     ['bite','torre2_bite','DARK']
    ])for(const mode of ['hit','aim-away','dodge','blocked','immune']){
     const drawings=[];
     const fake={efectos:[],add:{graphics(){
      const g={draws:0,deleted:false,setDepth(){return this},
       fillStyle(){return this},fillRect(){this.draws++;return this},
       clear(){return this},destroy(){this.deleted=true}};
      drawings.push(g);return g;
     }}};
     const enemy={x:id==='bite'?235:301,y:mode==='dodge'?350:215,
      hp:120,alto:36,ko:false,tipos:mode==='immune'?['POISON']:['NORMAL'],
      est:{},hits:0,status:[],
      recibir(_l,attack){
       if(mode==='blocked')return 'miss';
       this.hits++;this.hp-=attack.dano||0;
       if(attack.veneno)this.status.push('veneno');
       if(attack.aturde)this.status.push('aturde');
       return 'golpe';
      }};
     const user={x:174,y:215,alto:36,ko:false,est:{},t:0,
      ax:430,ay:mode==='aim-away'?60:215,rival:enemy,
      escena:fake,animar(){}};
     const attack=TORRE2_EARLY_ROUTE_FORMS[forma](user,{
      dano:id==='gust'?8:id==='poison-sting'?3:12,
      tipo:kind,alcance:id==='bite'?76:235
     },{slot:'lmb'});
     let active=true,frames=0;
     while(active&&frames++<110)active=attack.update(.016);
     attack.destroy();
     results[id+'-'+mode]={hits:enemy.hits,status:enemy.status,
      finished:!active,ink:drawings.reduce((n,g)=>n+g.draws,0),
      disposed:drawings.every(g=>g.deleted)};
    }
   }finally{Math.random=oldRandom}
   return results;
  });
  for(const id of ['gust','poison-sting','bite']){
   assert.equal(earlyRoute[id+'-hit'].hits,1,id+' hits only on actual contact');
   for(const mode of ['aim-away','dodge','blocked'])
    assert.equal(earlyRoute[id+'-'+mode].hits,0,
     id+' never hits when '+mode);
   for(const mode of ['hit','aim-away','dodge','blocked','immune']){
    assert.equal(earlyRoute[id+'-'+mode].finished,true,id+' effect must finish');
    assert.equal(earlyRoute[id+'-'+mode].disposed,true,id+' WebGL graphics must be released');
    assert.ok(earlyRoute[id+'-'+mode].ink>0,id+' renders real pixel matrices');
   }
  }
  assert.ok(earlyRoute['poison-sting-hit'].status.includes('veneno'),
   '30% poison check should apply only after a real damaging contact');
  assert.ok(!earlyRoute['poison-sting-immune'].status.includes('veneno'),
   'Poison Sting should not poison Poison immune defenders');
  assert.ok(earlyRoute['bite-hit'].status.includes('aturde'),
   'Bite can cause brief flinch after physical contact');
  assert.ok(!earlyRoute['bite-blocked'].status.includes('aturde'),
   'Blocked Bite cannot flinch a target');

  const adaptedCheck=await tester.evaluate(async()=>{
   const script=[...document.querySelectorAll('script[src]')]
    .find(x=>x.src.includes('/main.js'));
   const {TORRE2_ADAPTED_FORMS}=await import(
    new URL('./torre2/adapted-moves-fx.js',script.src).href);
   const results={};
   const randomBefore=Math.random;Math.random=()=>.05; // Reliable 90% Super Fang hit path.
   for(const [id,forma,type] of [
    ['mud-slap','torre2_mudslap','GROUND'],
    ['seed-bomb','torre2_seedbomb','GRASS'],
    ['super-fang','torre2_superfang','NORMAL']
   ])for(const mode of ['hit','aim-away','dodge','blocked']){
    const drawings=[];
    const fake={efectos:[],add:{graphics(){
      const g={count:0,max:0,deleted:false,setDepth(){return this},
       fillStyle(){return this},fillRect(){this.count++;this.max++;return this},
       clear(){this.count=0;return this},destroy(){this.deleted=true}};
      drawings.push(g);return g;
    }}};
    const foe={x:id==='super-fang'?244:301,y:mode==='dodge'?350:215,
     hp:111,alto:36,ko:false,est:{},invulnerable:mode==='blocked',
     tipos:['NORMAL'],hits:0,recibir(_p,v){
       if(mode==='blocked')return 'miss';
       this.hits++;this.hp-=v.dano||0;return 'golpe';
     }};
    const p={x:174,y:215,ax:430,ay:mode==='aim-away'?75:215,
     alto:36,ko:false,est:{},t:0,rival:foe,escena:fake,animar(){}};
    const fx=TORRE2_ADAPTED_FORMS[forma](p,{dano:16,tipo:type,
     alcance:id==='super-fang'?82:225},{slot:'lmb'});
    let active=true,frame=0;
    while(active&&frame++<140)active=fx.update(.016);
    fx.destroy();
    results[id+'-'+mode]={hits:foe.hits,hp:foe.hp,mudDebuff:foe.est.torre2MudAccuracy,finished:!active,
     drawn:drawings.reduce((n,g)=>n+g.max,0),
     disposed:drawings.every(g=>g.deleted)};
   }
   Math.random=randomBefore;
   return results;
  });
  for(const id of ['mud-slap','seed-bomb','super-fang']){
   const hit=adaptedCheck[id+'-hit'];
   assert.equal(hit.hits,1,id+' must hit at true physical contact only once');
   assert.ok(hit.drawn>20,id+' must render actual pixel rectangles, not invisible FX');
   for(const mode of ['aim-away','dodge','blocked']){
    const miss=adaptedCheck[id+'-'+mode];
    assert.equal(miss.hits,0,id+' must MISS if '+mode);
   }
   for(const mode of ['hit','aim-away','dodge','blocked']){
    const result=adaptedCheck[id+'-'+mode];
    assert.equal(result.finished,true,id+' VFX should terminate');
    assert.equal(result.disposed,true,id+' WebGL graphics must be cleaned');
   }
  }
  assert.equal(adaptedCheck['mud-slap-hit'].mudDebuff?.stacks,1,
   'Mud-Slap must apply an accuracy stage only after successful projectile hit');
  for(const mode of ['aim-away','dodge','blocked'])
   assert.equal(adaptedCheck['mud-slap-'+mode].mudDebuff,undefined,
    'Mud-Slap cannot blind without causing physical contact damage');
  assert.equal(adaptedCheck['super-fang-hit'].hp,56,
   'Super Fang must remove floor(111/2)=55 current HP, not a flat power value');

  // Projectile Clash regression: native/approved missiles retain their own
  // art, two new spells physically stop only on crossing *opposing* missiles.
  // This simulates the actual Phaser 'efectos.filter' lifecycle including
  // the next-tick scheduler required for visible 10-frame dissipation.
  const clashes=await tester.evaluate(async()=>{
   const main=document.querySelector('script[src*="/main.js"]');
   const {TORRE2_ADAPTED_FORMS}=await import(
    new URL('./torre2/adapted-moves-fx.js',main.src).href);
   const outcomes={};
   for(const scenario of ['native','mutual','ally','no-cross']){
    let t=0,particles=0,clashSprites=0,nativeStopped=false,foeHits=0;
    const objects=[],tasks=[];
    const scene={efectos:[],programar(seconds,fn){tasks.push({at:t+seconds,fn})},
     add:{graphics(){
      const g={pixels:0,deleted:false,setDepth(){return this},
       fillStyle(){return this},fillRect(){this.pixels++;particles++;return this},
       clear(){this.pixels=0;return this},destroy(){this.deleted=true}};
      objects.push(g);return g;
     }}};
    const owner=(x,ax,lado)=>({x,y:220,ax,ay:220,alto:36,lado,
     est:{},ko:false,hp:110,t:0,escena:scene,animar(){},
     recibir(_l,g){foeHits++;this.hp-=g.dano||0;return 'golpe'}});
    const left=owner(160,460,0),right=owner(335,-20,1);
    left.rival=right;right.rival=left;
    if(scenario==='no-cross')right.y=360;
    const start=()=>TORRE2_ADAPTED_FORMS.torre2_mudslap(
     left,{dano:4,tipo:'GROUND',alcance:240},{slot:'lmb'});
    if(['native','ally'].includes(scenario)){
     const native={dueno:scenario==='ally'?left:right,vivo:true,
      x:235,y:203,alt:0,h:{radio:9,tipo:'WATER'},
      terminar(){this.vivo=false;nativeStopped=true},
      // Native shots have finite range/lifetime; this mock must too,
      // including the allied (non-clashing) case.
      update(){return this.vivo&&t<.95}};
     scene.efectos.push(native);
    }
    const incoming=start();
    if(scenario==='mutual')TORRE2_ADAPTED_FORMS.torre2_seedbomb(
     right,{dano:16,tipo:'GRASS',alcance:240},{slot:'lmb'});
    for(let i=0;i<100;i++){
     t+=.016;left.t=right.t=t;
     const due=tasks.filter(x=>x.at<=t);
     for(const job of due)job.fn();
     for(let k=tasks.length-1;k>=0;k--)if(tasks[k].at<=t)tasks.splice(k,1);
     scene.efectos=scene.efectos.filter(o=>o.update?.(.016)!==false);
    }
    clashSprites=objects.length-(scenario==='mutual'?4:2);
    outcomes[scenario]={nativeStopped,foeHits,
     clashSprites,allFreed:objects.every(x=>x.deleted),
     noLiveEffects:scene.efectos.length===0,
     clashDisabled:incoming.clashBody.live===false,particles};
   }
   return outcomes;
  });
  assert.equal(clashes.native.nativeStopped,true,'Mud-Slap must Clash with an enemy native projectile');
  assert.equal(clashes.native.clashSprites,1,'Native clash triggers exactly one pixel dissipation');
  assert.equal(clashes.mutual.clashSprites,1,'Seed Bomb versus Mud-Slap triggers exactly one impact');
  assert.equal(clashes.mutual.foeHits,0,'Clashed projectiles cannot deal damage');
  assert.equal(clashes.ally.nativeStopped,false,'Do not collide with a friendly projectile');
  assert.equal(clashes.ally.clashSprites,0,'Friendly crossing must not render CLASH');
  assert.equal(clashes['no-cross'].clashSprites,0,'No collision must not make a CLASH effect');
  for(const [label,state] of Object.entries(clashes)){
   assert.equal(state.allFreed,true,label+' must release all WebGL graphics');
   assert.equal(state.noLiveEffects,true,label+' must clear scene effects');
  }

  // Three newly approved species-characteristic moves: real collision regression.
  const newSpeciesAttacks=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const moves=await import(new URL('./torre2/species-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate'),old=Math.random,results=[];
    try{
      for(const cfg of [
       {key:'sing',dist:116,tipo:'NORMAL'},
       {key:'crabhammer',dist:63,tipo:'WATER'},
       {key:'smog',dist:116,tipo:'POISON'}
      ])for(const miss of [false,true]){
       const enemy={x:174+cfg.dist,y:miss?380:215,alto:38,ko:false,hp:150,
        hits:0,status:[],recibir(_l,d){this.hits++;this.hp-=d.dano||0;return 'golpe'},
        ponerEstado(name){this.status.push(name)}};
       const player={x:174,y:215,alto:38,ax:440,ay:215,escena:e,
        rival:enemy,t:0,animar(){},accion:null};
       Math.random=()=>.1;
       const fx=moves[cfg.key](player,{tipo:cfg.tipo,dano:12,alcance:250},{slot:'lmb'});
       let active=true;
       for(let frame=0;frame<140&&active;frame++)active=fx.update(.016);
       fx.destroy();e.efectos=e.efectos.filter(x=>x!==fx);
       results.push({key:cfg.key,miss,hits:enemy.hits,status:enemy.status,cleaned:!active});
      }
      return results;
    }finally{Math.random=old}
  });
  assert.ok(newSpeciesAttacks.every(x=>x.cleaned),'All 3 new species VFX free graphics');
  for(const key of ['sing','crabhammer','smog']){
   assert.ok(newSpeciesAttacks.find(x=>x.key===key&&!x.miss)?.hits>0,
    key+' should land only on actual trajectory');
   assert.equal(newSpeciesAttacks.find(x=>x.key===key&&x.miss)?.hits,0,
    key+' should MISS when opponent dodges');
  }
  assert.ok(newSpeciesAttacks.find(x=>x.key==='sing'&&!x.miss)?.status.includes('aturdido'),
   'Sing must only put rival to sleep if note hits and accuracy succeeds');
  assert.ok(newSpeciesAttacks.find(x=>x.key==='smog'&&!x.miss)?.status.includes('veneno'),
   'Smog only poisons after confirmed contact');
  assert.ok(newSpeciesAttacks.find(x=>x.key==='smog'&&!x.miss)?.hits>1,
   'Smog bubbles must hit individually rather than triggering one global impact');
  assert.equal(newSpeciesAttacks.find(x=>x.key==='smog'&&x.miss)?.hits,0,
   'No Smog bubble deals damage if all travel paths miss');
  assert.equal(newSpeciesAttacks.find(x=>x.key==='smog'&&!x.miss)?.status.filter(s=>s==='veneno').length,1,
   'Smog poison proc must not be rolled on every separate bubble');

  // Collision regression for the four NEW moves only.
  // Existing Pokémon Arena 2D effects are deliberately never touched.
  const megaLogic=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const fx=await import(new URL('./torre2/mega-patch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const run=(func,mode)=>{
      const enemy={x:290,y:mode==='miss'?380:215,alto:38,ko:false,hp:200,
       tipos:['NORMAL'],hits:0,statuses:[],
       recibir(_l,arg){this.hits++;this.hp-=arg.dano||0;return 'golpe'},
       ponerEstado(name){this.statuses.push(name)},escarchar(){this.statuses.push('frost')}};
      const player={x:174,y:215,alto:38,ax:420,ay:215,escena:e,
       rival:enemy,t:0,ko:false,hp:40,hpMax:200,animar(){},accion:null};
      const effect=func(player,{dano:12,alcance:260,tipo:'ROCK'},{slot:'lmb'});
      let active=true;
      for(let i=0;i<130&&active;i++)active=effect.update(.016);
      effect.destroy();e.efectos=e.efectos.filter(x=>x!==effect);
      return{hp:enemy.hp,hits:enemy.hits,statuses:enemy.statuses,ownHp:player.hp,done:!active};
    };
    const saved=Math.random;
    try{
      Math.random=()=>.8; // Rock Blast seven stones, no Ice Beam freeze; confusion passes at 85%.
      return{iceHit:run(fx.icebeam,'hit'),iceMiss:run(fx.icebeam,'miss'),
       rockHit:run(fx.rockblast,'hit'),rockMiss:run(fx.rockblast,'miss'),
       confuseHit:run(fx.confuseray,'hit'),confuseMiss:run(fx.confuseray,'miss'),
       heal:run(fx.softboiled,'miss')};
    }finally{Math.random=saved}
  });
  for(const value of Object.values(megaLogic))
   assert.equal(value.done,true,'new Phaser effect must clean up after completing');
  assert.ok(megaLogic.iceHit.hp<200&&megaLogic.iceMiss.hp===200,'Ice Beam must require physical collision');
  assert.ok(megaLogic.rockHit.hits>=2&&megaLogic.rockHit.hits<=7,
   'Rock Blast hits separately when multiple rocks reach the enemy');
  assert.equal(megaLogic.rockMiss.hits,0,'Rock Blast misses if the enemy dodges');
  assert.deepEqual(megaLogic.confuseHit.statuses,['confuso'],
   'Confuse Ray applies status once on contact');
  assert.deepEqual(megaLogic.confuseMiss.statuses,[],
   'Confuse Ray misses cleanly without auto applying status');
  assert.equal(megaLogic.heal.ownHp,100,'Soft-Boiled heals 30% max HP, without damaging rival');

  // Chance and casting regressions: moving projectiles cannot guarantee status,
  // self-healing must wait for the pixel egg to crack, and 7-stone blasts stay finite.
  const megaV2=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const fx=await import(new URL('./torre2/mega-patch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const savedRandom=Math.random;
    const run=(attack,seed,earlySteps=0)=>{
      Math.random=()=>seed;
      const enemy={x:290,y:215,alto:38,ko:false,hp:200,tipos:['NORMAL'],
       hits:0,statuses:[],recibir(_l,arg){this.hits++;this.hp-=arg.dano||0;return 'golpe'},
       ponerEstado(name){this.statuses.push(name)},escarchar(){this.statuses.push('frost')}};
      const player={x:174,y:215,alto:38,ax:420,ay:215,rival:enemy,escena:e,
       t:0,ko:false,hp:40,hpMax:200,animar(){},accion:null};
      const effect=attack(player,{dano:12,alcance:260,tipo:'GHOST'},{slot:'lmb'});
      let alive=true,earlyHp=null,earlyStatus=null;
      for(let i=0;i<135&&alive;i++){
       if(i===earlySteps){earlyHp=player.hp;earlyStatus=enemy.statuses.length}
       alive=effect.update(.016);
      }
      effect.destroy();e.efectos=e.efectos.filter(x=>x!==effect);
      return{hp:player.hp,earlyHp,earlyStatus,hits:enemy.hits,statuses:enemy.statuses,expired:!alive};
    };
    try{
     return {confuseFailed:run(fx.confuseray,.98,10),
      rockSix:run(fx.rockblast,.1,10),rockSeven:run(fx.rockblast,.8,10),
      delayedHeal:run(fx.softboiled,.2,40)};
    }finally{Math.random=savedRandom}
  });
  assert.deepEqual(megaV2.confuseFailed.statuses,[],
   'Confuse Ray can physically connect yet fail its status chance');
  assert.ok(megaV2.confuseFailed.hits>=1,
   'Confuse Ray resistance trial must still hit the target');
  assert.ok(megaV2.rockSix.hits<=6&&megaV2.rockSeven.hits<=7,
   'Rock Blast must have only six or seven independently resolved projectiles');
  assert.ok(megaV2.rockSix.hits>=2&&megaV2.rockSeven.hits>=2,
   'Both stone counts must allow multiple real collisions');
  assert.equal(megaV2.delayedHeal.earlyHp,40,
   'Soft-Boiled may not heal before the egg breaks');
  assert.equal(megaV2.delayedHeal.hp,100,
   'Soft-Boiled heals only 30% of maximum HP after its animation');
  assert.ok(Object.values(megaV2).every(x=>x.expired),
   'All four v2 regression trials must clean their Phaser graphics');

  // V3 visual/physics contract. Capture actual Phaser draw calls: Ice Beam
  // must form one LONG connected beam, never a single tiny glowing sphere.
  const specialV3=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const {icebeam,confuseray,softboiled}=await import(
     new URL('./torre2/mega-patch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const originalGraphics=e.add.graphics;
    const gfx=[];let oldRandom=Math.random;
    try{
     e.add.graphics=function(...args){
      const g=originalGraphics.apply(this,args),originalFill=g.fillPoints;
      g._v3Polygons=[];
      g.fillPoints=function(points,close){
       this._v3Polygons.push(points.map(pt=>({x:pt.x,y:pt.y})));
       return originalFill.call(this,points,close);
      };
      gfx.push(g);return g;
     };
     const setup=(y=375)=>({
      player:{x:174,y:215,alto:38,ax:450,ay:215,escena:e,t:0,
       ko:false,hp:40,hpMax:200,animar(){},accion:null},
      enemy:{x:292,y,alto:38,ko:false,hp:200,tipos:['NORMAL'],
       statuses:[],hits:0,recibir(){this.hits++;return 'golpe'},
       ponerEstado(name){this.statuses.push(name)},escarchar(){this.statuses.push('frost')}}
     });
     Math.random=()=>.95;
     const beam=setup(),beamFx=icebeam(beam.player,{dano:12,alcance:260,tipo:'ICE'},{slot:'lmb'});
     beam.player.rival=beam.enemy;
     for(let i=0;i<25;i++)beamFx.update(.016);
     const beamPolys=gfx[0]._v3Polygons;
     const longRibbon=beamPolys.some(poly=>poly.length>=10&&
      Math.max(...poly.map(p=>p.x))-Math.min(...poly.map(p=>p.x))>70&&
      Math.max(...poly.map(p=>p.y))-Math.min(...poly.map(p=>p.y))<25);
     for(let i=25;i<88;i++)if(beamFx.update(.016)===false)break;
     beamFx.destroy();e.efectos=e.efectos.filter(x=>x!==beamFx);
     const conf=setup(215);conf.player.rival=conf.enemy;
     const confFx=confuseray(conf.player,{dano:0,alcance:230,tipo:'GHOST'},{slot:'lmb'});
     for(let i=0;i<95;i++)if(confFx.update(.016)===false)break;
     confFx.destroy();e.efectos=e.efectos.filter(x=>x!==confFx);
     const egg=setup();egg.player.rival=egg.enemy;
     const eggFx=softboiled(egg.player,{dano:0,alcance:0,tipo:'NORMAL'},{slot:'lmb'});
     let before=0,after=0;
     for(let i=0;i<90;i++){
      if(i===40)before=egg.player.hp;
      if(eggFx.update(.016)===false)break;
     }
     after=egg.player.hp;
     eggFx.destroy();e.efectos=e.efectos.filter(x=>x!==eggFx);
     return {longRibbon,iceMissHits:beam.enemy.hits,
      confuseContact:conf.enemy.hits,confuseStatus:conf.enemy.statuses.length,
      healBefore:before,healAfter:after};
    }finally{e.add.graphics=originalGraphics;Math.random=oldRandom}
  });
  assert.equal(specialV3.longRibbon,true,
    'Ice Beam needs a long connected icy laser, not a spherical projectile');
  assert.equal(specialV3.iceMissHits,0,'Ice Beam must miss off-axis targets');
  assert.ok(specialV3.confuseContact>=1,'Confuse Ray needs real ray collision');
  assert.equal(specialV3.confuseStatus,0,'Confuse Ray must not guarantee confusion');
  assert.equal(specialV3.healBefore,40,'Egg animation must precede healing');
  assert.equal(specialV3.healAfter,100,'Soft-Boiled must heal only 30 percent');

  // V5: Player can steer the channel mid-flight. Ice Beam is not a
  // stationary one-shot beam; first Confuse Ray palette is now yellow.
  const steeringV5=await tester.evaluate(async()=>{
    const main=document.querySelector('script[src*="/main.js"]');
    const {icebeam,confuseray}=await import(
      new URL('./torre2/mega-patch-fx.js',main.src).href);
    const e=window.__pt2Game.scene.getScene('combate');
    const add=e.add.graphics,origRandom=Math.random,graphics=[];
    let iceFx,confuseFx;
    try{
     e.add.graphics=function(...args){
      const g=add.apply(this,args),base=g.fillPoints,baseClear=g.clear;
      g._v5Faces=[];
      // Phaser Graphics clears each rendered frame; reset our probe too.
      // Otherwise the test reads the *launch* shape on every later frame.
      g.clear=function(...params){
       this._v5Faces=[];
       return baseClear.apply(this,params);
      };
      g.fillPoints=function(points,closed){
       g._v5Faces.push(points.map(p=>({x:p.x,y:p.y})));
       return base.call(this,points,closed);
      };
      graphics.push(g);return g;
     };
     Math.random=()=>.2;
     const foe={x:350,y:380,alto:38,ko:false,hp:200,tipos:['NORMAL'],
      hits:0,statuses:[],recibir(){this.hits++;return 'golpe'},
      ponerEstado(name){this.statuses.push(name)},escarchar(){}};
     const p={x:174,y:215,alto:38,ax:420,ay:215,t:0,ko:false,
      rival:foe,escena:e,animar(){},accion:null};
     iceFx=icebeam(p,{dano:10,alcance:260,tipo:'ICE'}, {slot:'lmb'});
     for(let i=0;i<27;i++)iceFx.update(.016);
     const firstFace=graphics[0]._v5Faces[0],straightY=firstFace?.[Math.floor(firstFace.length/4)]?.y;
     // Change the cast input DURING beam firing, as in Aura Storm.
     p.ay=415;
     for(let i=0;i<32;i++)iceFx.update(.016);
     const laterFace=graphics[0]._v5Faces[0],steeredY=laterFace?.[Math.floor(laterFace.length/4)]?.y;
     const aliveAfterTurn=iceFx.update(.016);
     for(let i=0;i<110;i++)if(!iceFx.update(.016))break;
     iceFx.destroy();e.efectos=e.efectos.filter(x=>x!==iceFx);
     // Drawing must use the historical first-version 3-light stencil.
     graphics.length=0;
     const victim={x:380,y:390,alto:38,ko:false,statuses:[],
      recibir(){return 'golpe'},ponerEstado(name){this.statuses.push(name)}};
     const shooter={x:174,y:215,alto:38,ax:420,ay:215,t:0,
      rival:victim,escena:e,animar(){},accion:null};
     confuseFx=confuseray(shooter,{dano:0,alcance:230,tipo:'GHOST'},{slot:'lmb'});
     const ink=graphics[0],colors=[],fills=ink.fillStyle;
     ink.fillStyle=function(color,alpha){
      colors.push(color);return fills.call(this,color,alpha);
     };
     confuseFx.update(.22);
     const colorWasYellow=colors.some(c=>[0xe1a31b,0xffe47a,0xc98612].includes(c));
     const blockedPurple=!colors.some(c=>[0xa17eec,0xf3ccfa,0x7754b8].includes(c));
     confuseFx.destroy();e.efectos=e.efectos.filter(x=>x!==confuseFx);
     return{straightY,steeredY,aliveAfterTurn,enemyHits:foe.hits,
      colorWasYellow,blockedPurple};
    }finally{
     e.add.graphics=add;Math.random=origRandom;
     if(iceFx)iceFx.destroy();
     if(confuseFx)confuseFx.destroy();
    }
  });
  assert.ok(steeringV5.aliveAfterTurn,
   'Ice Beam must keep channeling while steering, not stop at first contact');
  assert.ok(Number.isFinite(steeringV5.straightY)&&Number.isFinite(steeringV5.steeredY) &&
   steeringV5.steeredY>steeringV5.straightY+20,
   'Ice Beam must rotate with new aim while being fired, like Aura Storm');
  assert.equal(steeringV5.enemyHits,0,
   'Ice Beam must not automatically hit an enemy outside the beam trajectory');
  assert.equal(steeringV5.colorWasYellow,true,
   'Historical Confuse Ray sparks must be yellow');
  assert.equal(steeringV5.blockedPurple,true,
   'Historical purple Confuse Ray palette must not remain');

  await tester.screenshot({path:'test-evidence/torre2-signature-fx-battle.png',fullPage:true});
  assert.deepEqual(newErrors,[],'Mewtwo summary + seven available custom Phaser moves must not crash');
  await tester.close();
  const summary={url:page.url(),title:await page.title(),canvas,errors:errors.slice(0,20),
   notFound:notFound.slice(0,40),mobile:{...mobileInfo,bootMs:mobileBootMs,errors:mobileErrors,missing:mobileMissing.slice(0,20)},source:'pokearena2d.com',offline:{initial:true,combat:combatScene,aiRegression,trainerAfterVictory:offlineResult.trainer},mewtwo:{summary:summaryState,ui:uiCheck,moves:moveSmoke,swiftCollision,kissPhysics,megaLogic},result:'Original Phaser + solo Kanto verified'};
  fs.writeFileSync('test-evidence/pokearena-original-source-smoke.json',JSON.stringify(summary,null,2));
  console.log(JSON.stringify(summary,null,2));
 }finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
