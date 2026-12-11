/* Copy the authorized site client into an isolated Phaser sandbox, without
 * overwriting the main Kanto game, and strip original analytics endpoints.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {addTorre2FormsToNativeCatalog} from './torre2-forms-compat.mjs';
import {ensureNativePortraitExport} from './torre2-native-portrait-compat.mjs';
import {ensureLeagueSpriteImports} from './torre2-league-sprite-import.mjs';
import {stripNativeSocialFooterLinks} from './torre2-native-social-compat.mjs';
import {ensureNativeWeatherFromMoveImport} from './torre2-native-weather-import-compat.mjs';
import {enableRayquazaForHomologation,rayquazaRequiredSpriteFiles} from './torre2-rayquaza-preview.mjs';
import {skinMenuScene} from './torre2-noncombat-button-skin.mjs';
import {removeCustomizeTitleOption,preloadPokedexOnePage} from './torre2-title-pokedex-fast.mjs';
import {restoreNativePokedexFamilies} from './torre2-pokedex-native-reset.mjs';

const source=path.resolve('site-capture/pokearena-client');
const root=path.resolve(process.env.PREVIEW_ROOT||'_site');
const dest=path.join(root,'arena2d');
await fs.mkdir(root,{recursive:true});
await fs.cp(source,dest,{recursive:true,force:true});
// The official image assets/ui/portada/dia.jpg is purely decorative.
// No 404 or placeholder: on an absent/bad JPEG, drop its preload and allow
// the ALREADY PRESENT native title-scene Graphics/halo background.
const {jpegLooksValid,omitUnavailableTitleLoad}=await import('./torre2-optional-title.mjs');
const nativeTitlePath=path.join(dest,'assets/ui/portada/dia.jpg');
let nativeTitleData=null;
try{nativeTitleData=await fs.readFile(nativeTitlePath)}catch(error){if(error?.code!=='ENOENT')throw error}
const hasVerifiedNativeTitle=jpegLooksValid(nativeTitleData);
if(!hasVerifiedNativeTitle)console.warn('Optional native title JPEG unavailable; using existing Phaser halo');

// World map and dashboard now render from native Phaser Graphics, not a picture.
// Install genuine CC0 environment sprites; fail the build if they cannot
// be verified. Never silently substitute another hand-drawn fake sprite.
const {installCC0WorldTiles}=await import('./install-cc0-world-tiles.mjs');
const cc0Tiles=await installCC0WorldTiles(dest);
console.log('Verified CC0 overworld sprites',JSON.stringify(cc0Tiles));
// Original licensed tree atlas, used only by external trainer-card scenery.
await fs.mkdir(path.join(dest,'assets/ui/scenic'),{recursive:true});
for(const file of ['trees-green.png','CREDITS.txt'])
 await fs.copyFile('reference-assets/scenic-v2/'+file,path.join(dest,'assets/ui/scenic',file));
const {installFRLGMaps}=await import('./install-frlg-location-tiles.mjs');
const frlgLocations=await installFRLGMaps(dest);
console.log('Original FireRed locality maps:',Object.keys(frlgLocations.locations));
// Optional personalized map from the user's uploaded FireRed illustration.
// Kept separate from the original FireRed city texture.
const customBrockFile='reference-assets/kanto/maps/custom-brock-map.webp';
let hasCustomBrock=false;
try{
 const picture=await fs.readFile(customBrockFile);
 if(picture.length<2500||picture.toString('ascii',0,4)!=='RIFF'||
   picture.toString('ascii',8,12)!=='WEBP')throw Error('Invalid Brock map');
 await fs.writeFile(path.join(dest,'assets/ui/torre2-brock-custom.webp'),picture);
 // The forest watermark patch must use a SEPARATE WebGL texture object.
 // A sub-frame added to the full-map texture could contaminate its UVs
 // when Phaser tileSprite flushes batches on Android WebGL.
 await fs.writeFile(path.join(dest,'assets/ui/torre2-brock-forest.webp'),picture);
 hasCustomBrock=true;
}catch(e){if(e.code!=='ENOENT')throw e}
console.log('Brock custom illustration found:',hasCustomBrock);
const {installFRLGNPCs}=await import('./install-frlg-npcs.mjs');
const originalNPCs=await installFRLGNPCs(dest);
const {installBadgeSprites}=await import('./install-badge-sprites.mjs');
await installBadgeSprites(dest);
// Bundle authentic FRLG GBA item icons locally; no runtime network dependency.
const {installFRLGMartItems}=await import('./install-frlg-mart-item-icons.mjs');
const martIcons=await installFRLGMartItems(dest);
console.log('Original FireRed Mart item icons verified:',JSON.stringify(martIcons));
// Pin the actual FireRed bag sprite in-repo: four authentic 64×64 frames.
// The build does not need a second network source, and native Phaser selects frame 0.
const bagPNG=await fs.readFile('reference-assets/kanto/ui/bag-male-frlg.png');
if(bagPNG.length<100||!bagPNG.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
 throw Error('Original FireRed bag sprite is not a PNG');
await fs.writeFile(path.join(dest,'assets/ui/frlg/items/bag-male.png'),bagPNG);

// Build-time mirror, same-origin static licensed PMD sprites, no runtime CDN.
const {installEarlyKantoSprites}=await import('./install-early-kanto-assets.mjs');
await installEarlyKantoSprites(dest);
const {installJohtoSpriteCollabAssets}=await import('./install-johto-sprites.mjs');
await installJohtoSpriteCollabAssets(dest);
// Alpha 0.76.2 new native species: their base-client packs answer HTTP 403;
// install the same credited SpriteCollab art (additive, never overwrites).
if(JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha==='0.76.2'||JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha==='0.77.3'||JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha==='1.4.1'){
 const {installAlpha0762SpeciesSprites}=await import('./install-alpha0762-species-sprites.mjs');
 console.log('Alpha 0.76.2 species sprites',JSON.stringify(await installAlpha0762SpeciesSprites(dest)));
}
// Only replace the original title-image bytes. The Phaser title scene, its
// buttons, animated background, layout, hotspots and menu flow stay identical.
// Keep the approved pixel logo as a small indexed PNG for fast mobile loading.
const titlePngBase64=(await fs.readFile('tools/pokearena/pokemon-torre-logo.b64','utf8')).trim();
const titlePng=Buffer.from(titlePngBase64,'base64');
if(!titlePng.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
 throw Error('Invalid Pokémon Torre title sprite PNG');
await fs.writeFile(path.join(dest,'assets/ui/logo.png'),titlePng);
const index=path.join(dest,'index.html');
let html=await fs.readFile(index,'utf8');
// The user's personal copy must not call the original site's analytics beacons.
html=html.replace(/<title>[^<]*<\/title>/i,'<title>Pokémon Torre</title>');
html=html.replace(/<script\s+src="\/analitica\.js"><\/script>/g,'');
html=html.replace(/<script\s+async\s+src="\/m\/s"><\/script>/g,'');
// The original site's footer links are not gameplay or fullscreen controls.
// Remove only external social anchors from our isolated solo copy.
html=stripNativeSocialFooterLinks(html);
// Original favicon and manifests must be relative to our subfolder.
html=html.replace('href="/favicon.png"','href="favicon.png"');
// Restore the ORIGINAL Poké Arena 2D responsive viewport and Phaser scaling.
// The previous injected landscape zoom moved #juego into <body> and overrode
// the canvas width/height. That broke click coordinates and native fullscreen.
// Do not inject viewport overrides, CSS transforms or polling resize loops.
html=html.replace('</head>','<meta name="referrer" content="no-referrer">\n</head>');
await fs.writeFile(index,html);

// Independent startup health check: HTML must explain blockers even if the
// Phaser JS import graph fails completely (before any game scene is created).
// Do not show online-game menus or connect to servers.
const diagnostics=`<style>
#pt2-boot-status{display:none;position:fixed;inset:0;background:#080c17;z-index:4000;color:#f1f6ff;
font:14px system-ui;align-items:center;justify-content:center;text-align:center;padding:20px}
#pt2-boot-card{width:min(420px,92vw);border:1px solid #42617d;border-radius:12px;padding:22px;
background:#102138;box-shadow:0 12px 40px #0007}
#pt2-boot-card h2{color:#ffdf73;margin:0 0 14px}#pt2-boot-card p{line-height:1.6}
#pt2-retry{font:700 15px system-ui;background:#ffe177;color:#102033;border:0;padding:12px 24px;border-radius:8px}
</style>
<div id="pt2-boot-status" role="status" aria-live="polite">
 <div id="pt2-boot-card"><h2>POKÉMON TORRE 2</h2>
 <p id="pt2-boot-message">Preparando a arena...</p>
 <button type="button" id="pt2-retry" onclick="location.reload()">TENTAR NOVAMENTE</button>
 <p style="font-size:12px;color:#a2b8cd">Abra no Chrome e vire o celular na horizontal. O jogo é solo.</p>
 </div>
</div>
<script>
(function(){
 var booted=false,reason='';
 var status=document.getElementById('pt2-boot-status');
 var message=document.getElementById('pt2-boot-message');
 function finished(){booted=!!(window.__pt2Started&&window.__pt2Game);
   if(booted)status.style.display='none';return booted}
 function show(error){if(finished())return;status.style.display='flex';
   message.textContent=error||'O jogo não conseguiu carregar. Verifique a conexão e abra no Chrome.'}
 window.addEventListener('error',function(e){if(!finished())reason=(e.message||'Falha ao carregar um arquivo').slice(0,190)});
 window.addEventListener('unhandledrejection',function(e){if(!finished())reason=String(e.reason?.message||e.reason||'Erro de inicialização').slice(0,190)});
 window.setTimeout(function(){if(!finished())show('Carregamento demorando mais que o normal. '+(reason||'Tente abrir no Chrome e atualizar a página.'))},17000);
 window.setInterval(finished,800);
})();
</script>`;
html=html.replace('</body>',diagnostics+'</body>');
await fs.writeFile(index,html);


// Load startup visuals in batches. Initial title/selection should not load
// every animation for every Pokémon before showing the menu on Android.
const clientSource=html.match(/src="(src-[0-9a-f]{10})\/main\.js"/)?.[1];
if(!clientSource)throw Error('Original Phaser source directory missing');
// Alpha 0.65.8 native pack knows the upstream roster, but not our separately
// installed, credited Kanto/Johto PMD species. Preserve ALL native packed
// resources; only missing entries can use genuine local SpriteCollab PNGs.
{
 const packFile=path.join(dest,clientSource,'paquetes.js');
 let nativePack;
 try{nativePack=await fs.readFile(packFile,'utf8');}
 catch(error){if(error?.code!=='ENOENT')throw error;}
 if(nativePack){
  const captureVersion=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8'));
  if(['0.70.0','0.71.3','0.76.2','0.77.3','1.4.1'].includes(captureVersion.officialAlpha)){
   // The latest official 0.70 PMD index includes 267 forms, while 19
   // costume packs are HTTP-403. This conditional is evaluated ONLY for
   // exactly that known Alpha and its original source fingerprint.
   const {routeInstalledKantoLooseSprites}=await import('./torre2-native-loose-pmd-compat.mjs');
   const {auditNativePacks}=await import('./audit-native-packs.mjs');
   const {verifyNativeVisualGate}=await import('./native-0713-release-gate.mjs');
   const coverage=await auditNativePacks(dest);
   const visualGate=verifyNativeVisualGate({
    alpha:captureVersion.officialAlpha,src:clientSource,
    forms:coverage.formCount,missing:coverage.missingFormCount,
    unclearedRights:coverage.pendingRightsForms.length,
    diagnostic:process.env.TORRE2_UPSTREAM_AUDIT==='1'
   });
   if(visualGate.diagnosticOnly)
    console.warn('NATIVE_DIAGNOSTIC_ONLY: '+visualGate.missing+
     ' forms lack sprites. Never publish or run full browser QA with missing art.');
   let substitutions=[];
   try{
    const evidence=JSON.parse(await fs.readFile(path.join(dest,'assets/pmd/torre2-visual-substitutes.json'),'utf8'));
    const assetAlpha=captureVersion.assetAlpha??captureVersion.officialAlpha;
    const assetSrc=captureVersion.assetSrc??clientSource;
    if(evidence.sourceDir!==assetSrc||evidence.alpha!==assetAlpha||
       evidence.sourceAuthentic!==false||
       evidence.visualSubstituteCount!==evidence.forms?.length)
     throw Error('Alpha 0.70 substitute graphic provenance mismatch');
    substitutions=evidence.forms;
   }catch(e){if(e.code!=='ENOENT')throw e}
   if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(captureVersion.officialAlpha)){
    try{
     const priority=JSON.parse(await fs.readFile(
      path.join(dest,'priority-licensed-pmd-report.json'),'utf8'));
     if(priority.src!==(captureVersion.assetSrc??clientSource)||
       priority.alpha!==(captureVersion.assetAlpha??captureVersion.officialAlpha)||
       priority.noncommercialOnly!==true||priority.sourceAuthentic!==false)
      throw Error('Priority licensed provenance source mismatch');
     substitutions.push(...priority.licensed.map(item=>item.dex));
    }catch(e){if(e.code!=='ENOENT')throw e}
   }
   // The local PMD audit proves that *every* routed source has all the
   // required PNG files; official packed forms retain their binary route.
   if(!Array.isArray(coverage.verifiedLooseForms)||
      coverage.verifiedLooseForms.length!==coverage.verifiedLoose)
    throw Error('Native loose sprite audit is incomplete');
   // 0.76.2 new species are installed loose from SpriteCollab (their base
   // packs answer 403): route exactly those 21 forms to assets/pmd.
   let looseForms=coverage.verifiedLooseForms;
   if(['0.76.2','0.77.3','1.4.1'].includes(captureVersion.officialAlpha)||JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha==='0.77.3'){
    const {ALPHA0762_SPRITE_FORMS}=await import('./install-alpha0762-species-sprites.mjs');
    const index=JSON.parse(html.match(/<script[^>]*id=["']paq["'][^>]*>([\s\S]*?)<\/script>/)[1]);
    const extra=ALPHA0762_SPRITE_FORMS.map(f=>f[0]).filter(k=>!index.formas?.[k]&&!looseForms.includes(k));
    looseForms=[...looseForms,...extra];
   }
   // 1.4.1: new native species/forms (SpriteCollab art) and Johto species that
   // became native are not in the audited 0.71.3 pack index: route every
   // manifest form that is absent from the index and present as loose PNGs.
   if(captureVersion.officialAlpha==='1.4.1'){
    const index=JSON.parse(html.match(/<script[^>]*id=["']paq["'][^>]*>([\s\S]*?)<\/script>/)[1]);
    const manifest141=JSON.parse(await fs.readFile(path.join(dest,'assets/pmd/manifest.json'),'utf8'));
    const extra=[];
    for(const k of Object.keys(manifest141)){
     if(index.formas?.[k]||looseForms.includes(k))continue;
     try{await fs.access(path.join(dest,'assets/pmd',k,'Idle-Anim.png'));extra.push(k)}catch{}
    }
    looseForms=[...looseForms,...extra];
    console.log('T2_141_LOOSE_FORMS',extra.length);
   }
   await fs.writeFile(packFile,routeInstalledKantoLooseSprites(
    nativePack,substitutions,looseForms));
   console.log(coverage.missingFormCount?'P2_NATIVE_SPRITES_DIAGNOSTIC':'P2_NATIVE_SPRITES_VERIFIED',JSON.stringify({
    officialForms:coverage.formCount,
    missing:coverage.missingFormCount,
    originalPacks:coverage.verifiedPacks,
    originalLoose:coverage.verifiedLoose,
    quarantinedAlternatives:coverage.verifiedSubstitutes,
    unclearedRights:coverage.pendingRightsForms.length,
    nativeSourceAuthentic:coverage.sourceAuthentic
   }));
  }else{
  const {allowIndependentSpriteCollabPMDInNativePacks}=await import('./torre2-pmd-pack-compat.mjs');
  const pmd=path.join(dest,'assets/pmd');
  const match=html.match(/<script[^>]*id=["']paq["'][^>]*>([\s\S]*?)<\/script>/);
  if(!match)throw Error('Official native 0.65.8 package index unavailable');
  const index=JSON.parse(match[1]);
  const manifest=JSON.parse(await fs.readFile(path.join(pmd,'manifest.json'),'utf8'));
  const availablePacks=(await fs.readdir(path.join(dest,'assets/p')))
   .filter(n=>/^[0-9a-f]{20}\.bin$/.test(n)).map(n=>n.slice(0,-4));
  if(!availablePacks.includes(index.comun))
   throw Error('Current P2 common native portrait pack missing');
  const declared=new Set([index.comun,...Object.values(index.formas||{})]);
  if(!availablePacks.every(n=>declared.has(n)))
   throw Error('REA capture includes unexpected native sprite pack');
  let verified=0;
  for(const dex of Object.keys(index.formas||{})){
   const native=manifest[dex];
   if(!native?.anims?.Idle)throw Error('Missing original PMD entry '+dex);
   for(const rel of [dex+'/portrait.png',
    ...Object.values(native.anims).map(a=>a.file)]){
    if(!/^[0-9]{4}(?:-[a-z0-9]+)*\/[a-zA-Z0-9_-]+(?:-Anim)?\.png$/.test(rel))
     throw Error('Unexpected original sprite path '+rel);
    const sprite=await fs.readFile(path.join(pmd,rel));
    if(sprite.length<80||sprite[0]!==137||sprite[1]!==80)
     throw Error('Missing verified native loose sprite '+rel);
    verified++;
   }
  }
  await fs.writeFile(packFile,
   allowIndependentSpriteCollabPMDInNativePacks(nativePack,availablePacks));
  console.log('P2_ALPHA0658_SPRITES_VERIFIED',JSON.stringify({
   nativeForms:Object.keys(index.formas).length,
   actualNativePacks:availablePacks.length,
   originalLoosePngs:verified,
   rule:'use current .bin if available, else previously verified genuine PMD PNG'
  }));
  }
 }
}

// The original client still preloads eight League PNGs that are no longer in
// its asset snapshot. Recreate only missing textures from its own native
// 8x8 icon patterns, never replacing available upstream or approved art.
const {installMissingNativeLeagueIcons}=await import('./install-native-league-icons.mjs');
await installMissingNativeLeagueIcons(dest,clientSource);
// Original League can still import ponerRetrato after Poké Arena replaced its
// sprite helper with casillaRetrato. Ensure the missing named export exists in
// our isolated copy, using only the already approved/native PMD texture.
const portraitModulePath=path.join(dest,clientSource,'sprites.js');
const portraitModuleSource=await fs.readFile(portraitModulePath,'utf8');
const compatiblePortraitModule=ensureNativePortraitExport(portraitModuleSource);
if(compatiblePortraitModule!==portraitModuleSource){
 await fs.writeFile(portraitModulePath,compatiblePortraitModule);
 console.log('Original League portrait compatibility installed (native textures only)');
}
const selectionFile=path.join(dest,clientSource,'escenas/seleccion.js');
const {paginateSelectionSource}=await import('./torre2-selection-pages.mjs');
const {loadNativeSelectionPage0713}=await import('./torre2-selection-load-0713.mjs');
const nativeSelectionAlpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
await fs.writeFile(selectionFile,loadNativeSelectionPage0713(
 paginateSelectionSource(await fs.readFile(selectionFile,'utf8')),nativeSelectionAlpha));
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(nativeSelectionAlpha))console.log('P2_ALPHA0713_NATIVE_SELECTION_PACK_PRELOAD');
 // The six-player Arena uses a DIFFERENT picker (selector.js), not the
 // VS CPU selection scene above. Its old 13-column grid overflowed mobile
 // and showed missing portrait markers. Group its native ROSTER into family
 // pages using the SAME display-only National Dex family model.
 const arenaSelectorFile=path.join(dest,clientSource,'selector.js');
 const {adaptArenaFamilySelectorSource}=await import('./torre2-arena-family-selector.mjs');
 await fs.writeFile(arenaSelectorFile,adaptArenaFamilySelectorSource(
  await fs.readFile(arenaSelectorFile,'utf8')));
 console.log('Arena preparar selector: 8 Pokémon families/page, native roster preserved');
const patches=[
 ['escenas/carga.js',[
  // The public Poké Arena CDN no longer provides balls20.png. No native
  // UI/gameplay source uses "ui-balls" after preload, so drop ONLY the
  // unavailable optional request in our isolated build. Preserve every
  // existing original pixel-art icon and input binding.
  ['this.load.spritesheet("ui-balls","assets/ui/balls20.png",{frameWidth:20,frameHeight:20});',''],
  ['preload(){texto(this,ANCHO/2,ALTO/2,"LOADING...",{tam:8,color:"#d6a63a",origen:.5});',
   'preload(){const txt=texto(this,ANCHO/2,ALTO/2,"LOADING...",{tam:8,color:"#d6a63a",origen:.5});this.load.on("progress",p=>txt.active&&txt.setText("LOADING... "+Math.round(p*100)+"%"));this.load.on("loaderror",f=>console.warn("Poké Arena resource failed",f?.src));'],
  ['const nombres=soloEstos?null:BASICAS;cargarPMD(this,usados,nombres);',
   'const nombres=soloEstos?null:BASICAS;if(!soloEstos){const finalesMenu=[...new Set(ROSTER.map(p=>p.evoluciones?.at(-1)??p).filter(f=>{const d=m[f.dex];return d?.anims?.Idle&&(d.feet??5)-(d.head??-16)<=36;}).map(f=>f.dex))].slice(0,12);usados=soloFormas(m,new Set([...formasDe(["bulbasaur","charmander","squirtle","pichu"]),...finalesMenu]));}cargarPMD(this,usados,nombres);'],
  ['crearAnimsHojas(this);generarTexturas(this);texturasUI(this);this.arrancar()',
   'crearAnimsHojas(this);generarTexturas(this);texturasUI(this);this.arrancar();window.__pt2Started=true']
 ]],
 ['escenas/titulo.js',[
  // Pokémon Torre 2: larger native Phaser pixel buttons (not CSS scaling).
  // Keep the original menu actions, keyboard navigation, frame art and
  // native fullscreen untouched. Fit all six PLAY buttons above the floor.
  ['const BX=320,BW=210,BH=MOVIL.activo?30:24,PASO=MOVIL.activo?32:27;',
   'const BX=320,BW=260,BH=MOVIL.activo?30:28,PASO=MOVIL.activo?32:29;'],
  ['const DISPOSICION={principal:MOVIL.activo?{y:114+BAJA,paso:27,alto:25}:{y:112+BAJA,paso:25,alto:23},jugar:{y:114+BAJA,paso:PASO},online:{y:113+BAJA,paso:PASO},ajustes:{y:114+BAJA,paso:PASO}};',
   'const DISPOSICION={principal:MOVIL.activo?{y:116+BAJA,paso:34,alto:32}:{y:112+BAJA,paso:32,alto:30},jugar:{y:104+BAJA,paso:26,alto:25},online:{y:110+BAJA,paso:PASO},ajustes:{y:112+BAJA,paso:PASO}};'],
  ['textoBoton(o),{tam:16,borde:4','textoBoton(o),{tam:18,borde:4'],
  // This single call creates all four icons AND their clickable HTML links.
  // No external social controls are created; fullscreen at x=624 remains.
  ['this.redes();','/* Torre 2: no social icons or link hitboxes beside fullscreen. */'],
  ['return m&&(m.feet??5)-(m.head??-16)<=36',
   'return m&&this.anims.exists(`${f.dex}-Idle-2`)&&(m.feet??5)-(m.head??-16)<=36'],
  ['if(!m||(m.feet??5)-(m.head??-16)>50)return;',
   'if(!m||!this.anims.exists(`${forma.dex}-Idle-2`)||(m.feet??5)-(m.head??-16)>50)return;']
 ]]
];
// Place the solo campaign beside the recovered original source so browsers do
// not depend on server APIs or external runtime assets for Kanto progression.
await fs.mkdir(path.join(dest,clientSource,'torre2'),{recursive:true});
// Only preload assets which the installer actually downloaded. Optional
// missing FireRed location files never trigger 404 in the Phaser client.
await fs.writeFile(path.join(dest,clientSource,'torre2','frlg-available.js'),
 'export const AVAILABLE_FRLG=Object.freeze('+JSON.stringify(
 Object.keys(frlgLocations.locations))+');\n'+
 'export const AVAILABLE_FRLG_FILES=Object.freeze('+JSON.stringify(
 Object.fromEntries(Object.entries(frlgLocations.locations).map(
 ([id,info])=>[id,info.file])))+');\n'+
 'export const AVAILABLE_FRLG_NPCS=Object.freeze('+JSON.stringify(
 originalNPCs.available)+');\n'+
 'export const AVAILABLE_OAK_INTRO=Object.freeze('+JSON.stringify(
 originalNPCs.introAvailable)+');\n'+
 'export const HAS_CUSTOM_BROCK='+JSON.stringify(hasCustomBrock)+';\n');
await Promise.all([
 ['src/progression.js','progression.js'],
 ['tools/pokearena/torre2-campaign-core.js','campaign-core.js'],
 ['tools/pokearena/torre2-trainer-rosters.js','torre2-trainer-rosters.js'],
 ['tools/pokearena/torre2-capture-mechanics.js','capture-mechanics.js'],
 ['tools/pokearena/torre2-capture-arena.js','capture-arena.js'],
 ['tools/pokearena/torre2-ball-sprites.js','ball-sprites.js'],
 ['tools/pokearena/torre2-ball-choreography.js','ball-choreography.js'],
 ['tools/pokearena/torre2-party-battle.js','party-battle.js'],
 ['tools/pokearena/torre2-shiny-fx.js','shiny-fx.js'],
 ['tools/pokearena/torre2-combat-boundary.js','combat-boundary.js'],
 ['tools/pokearena/torre2-gen3-types.js','gen3-types.js'],
 ['tools/pokearena/torre2-gen3-status.js','gen3-status.js'],
 ['tools/pokearena/torre2-trainer-items.js','trainer-items.js'],
 ['tools/pokearena/torre2-trainer-strategy.js','trainer-strategy.js'],
 ['tools/pokearena/gym-leader-loadouts.js','gym-leader-loadouts.js'],
 ['tools/pokearena/torre2-training.js','training.js'],
 ['tools/pokearena/torre2-weather.js','weather.js'],
 ['tools/pokearena/torre2-weather-pixels.js','weather-pixels.js'],
 ['tools/pokearena/torre2-weather-status-float.js','weather-status-float.js'],
 ['tools/pokearena/torre2-combat-visual-guard.js','combat-visual-guard.js'],
 ['tools/pokearena/torre2-rematch-policy.js','rematch-policy.js'],
 ['tools/pokearena/torre2-laboratory.js','laboratory.js'],
 ['tools/pokearena/torre2-training-input.js','training-input.js'],
 ['tools/pokearena/torre2-level-balance.js','level-balance.js'],
 ['tools/pokearena/torre2-campaign-sprites.js','campaign-sprites.js'],
 ['tools/pokearena/torre2-campaign-scene.js','campanha.js'],
 ['tools/pokearena/torre2-versus-intro.js','versus-intro.js'],
 ['tools/pokearena/torre2-versus-transition.js','versus-transition.js'],
 ['tools/pokearena/torre2-battle-path.js','battle-path.js'],
 ['tools/pokearena/torre2-trainer-cards.js','trainer-cards.js'],
 ['tools/pokearena/torre2-premium-art.js','premium-art.js'],
 ['tools/pokearena/torre2-card-portrait-cache.js','card-portrait-cache.js'],
 ['tools/pokearena/torre2-city-layout.js','city-layout.js'],
 ['tools/pokearena/torre2-city-scenery.js','city-scenery.js'],
 ['tools/pokearena/torre2-city-hub.js','city-hub.js'],
 ['tools/pokearena/torre2-path-actions.js','path-actions.js'],
 ['tools/pokearena/torre2-battle-report.js','battle-report.js'],
 ['tools/pokearena/torre2-hall-of-fame.js','hall-of-fame.js'],
 ['tools/pokearena/torre2-battle-bag.js','battle-bag.js'],
 ['tools/pokearena/torre2-battle-bag-limits.js','battle-bag-limits.js'],
 ['tools/pokearena/torre2-campaign-map-unified.js','campaign-map-unified.js'],
 ['tools/pokearena/torre2-campaign-art.js','campaign-art.js'],
 ['tools/pokearena/torre2-cc0-overworld.js','cc0-overworld.js'],
 ['tools/pokearena/torre2-frlg-location.js','frlg-location.js'],
 ['tools/pokearena/torre2-kanto-hotspots.js','kanto-hotspots.js'],
 ['tools/pokearena/torre2-kanto-route-layout.js','kanto-route-layout.js'],
 ['tools/pokearena/torre2-frlg-npc.js','frlg-npc.js'],
 ['tools/pokearena/torre2-frlg-interiors.js','frlg-interiors.js'],
 ['tools/pokearena/torre2-move-pool.js','move-pool.js'],
 ['tools/pokearena/torre2-collection-ui.js','collection-ui.js'],
 ['tools/pokearena/torre2-kanto-intro-moves.js','kanto-intro-moves.js'],
 ['tools/pokearena/kanto-ultimate-policy.js','kanto-ultimate-policy.js'],
 ['tools/pokearena/torre2-signature-fx.js','signature-fx.js'],
 ['tools/pokearena/torre2-finale13.js','finale13.js'],
 ['tools/pokearena/torre2-finale13-catalog.js','torre2-finale13-catalog.js'],
 ['tools/pokearena/torre2-next-batch-fx.js','next-batch-fx.js'],
 ['tools/pokearena/torre2-mega-patch-fx.js','mega-patch-fx.js'],
 ['tools/pokearena/torre2-species-fx.js','species-fx.js'],
 ['tools/pokearena/torre2-kanto-signatures-fx.js','kanto-signatures-fx.js'],
 ['tools/pokearena/torre2-next-specific-fx.js','next-specific-fx.js'],
 ['tools/pokearena/torre2-adapted-moves-fx.js','adapted-moves-fx.js'],
 ['tools/pokearena/torre2-early-route-fx.js','early-route-fx.js'],
 ['tools/pokearena/torre2-prebrock-damage-fx.js','prebrock-damage-fx.js'],
 ['tools/pokearena/torre2-clash-fx.js','clash-fx.js'],
 ['tools/pokearena/torre2-steel-fx.js','steel-fx.js'],
 ['tools/pokearena/torre2-route-data.js','route-data.js'],
 ['tools/pokearena/torre2-kanto-regions.js','kanto-regions.js'],
 ['tools/pokearena/torre2-kanto-tiles.js','kanto-tiles.js'],
 ['tools/pokearena/torre2-kanto-levels.js','kanto-levels.js'],
 ['tools/pokearena/torre2-kanto-world-map.js','kanto-world-map.js'],
 ['tools/pokearena/torre2-arena-tempo.js','arena-tempo.js'],
 ['tools/pokearena/torre2-early-kanto-species.js','early-kanto-species.js'],
 ['tools/pokearena/torre2-all-kanto-species.js','all-kanto-species.js'],
 ['tools/pokearena/torre2-johto-100-data.js','johto-100-data.js'],
 ['tools/pokearena/torre2-pokedex-families.js','pokedex-families.js'],
 ['tools/pokearena/torre2-pokedex-individual-roster.js','pokedex-individual-roster.js'],
 ['tools/pokearena/torre2-pokedex-family-cards.js','pokedex-family-cards.js'],
 ['tools/pokearena/torre2-johto-100-species.js','johto-100-species.js'],
 ['tools/pokearena/torre2-magmar-family.js','magmar-family.js'],
 ['tools/pokearena/torre2-wobbuffet-native.js','wobbuffet-native.js'],
 ['tools/pokearena/torre2-gen45-johto-learnsets.js','gen45-johto-learnsets.js'],
 ['tools/pokearena/torre2-evolution-kits.js','evolution-kits.js'],
 ['tools/pokearena/torre2-arena-move-policy.js','arena-move-policy.js'],
 ['tools/pokearena/torre2-deoxys-speed-dash.js','deoxys-speed-dash.js'],
 ['tools/pokearena/torre2-arena-approved-121.js','arena-approved-121.js'],
 ['tools/pokearena/torre2-arena-native-dodges.js','arena-native-dodges.js'],
 ['tools/pokearena/torre2-campaign-native-dodges.js','campaign-native-dodges.js'],
 ['tools/pokearena/torre2-auto-battle.js','auto-battle.js'],
 ['tools/pokearena/torre2-audio-settings.js','audio-settings.js'],
 ['tools/pokearena/torre2-frlg-learnsets.js','frlg-learnsets.js'],
 ['tools/pokearena/torre2-gen7-letsgo-learnsets.js','gen7-letsgo-learnsets.js'],
 ['tools/pokearena/torre2-gen45-kanto-learnsets.js','gen45-kanto-learnsets.js'],
 ['tools/pokearena/torre2-stab-tm-mastery.js','stab-tm-mastery.js'],
 ['tools/pokearena/torre2-gen5-existing-levels.js','gen5-existing-levels.js']
].map(async([source,name])=>{
 await fs.copyFile(path.resolve(source),path.join(dest,clientSource,'torre2',name));
}));
// Original, explicitly unapproved pilot PNG sprites for the Mewtwo lab.
// No source game moves or approved Arena VFX are overwritten.
const {generateJohtoPilotSheets}=await import('./torre2-pixel-sheets.mjs');
const johtoPilot=await generateJohtoPilotSheets(path.join(dest,'assets/torre2/johto-pilot'));
if(johtoPilot.length!==3||johtoPilot.some(s=>s.frames!==12||s.bytes<512))
 throw Error('Incomplete pilot spritesheet export; refusing placeholder art');
console.log('Johto PNG pilot sprites:',JSON.stringify(johtoPilot));
// Exclude four review-active moves AND the five user-approved visuals.
 // The catalog retains all 43 candidates, while only pending PixelFX artwork
 // is rasterized; calculate the expected count from source, never hard-code.
const {generateJohtoPixelFXSheets}=await import('./torre2-pixelfx-sheets.mjs');
const [{JOHTO_PIXELFX_43},{JOHTO_LAB_REVIEW_4,JOHTO_APPROVED_5}]=await Promise.all([
 import('./torre2-johto-pixelfx-catalog.js'),
 import('./torre2-johto-lab-catalog.js')]);
const excluded=new Set([...JOHTO_LAB_REVIEW_4,...JOHTO_APPROVED_5]);
const expectedPixelFX=JOHTO_PIXELFX_43.filter(m=>!excluded.has(m.id)).length;
const pixelfxSheets=await generateJohtoPixelFXSheets(
 path.join(dest,'assets/torre2/johto-pixelfx'));
if(pixelfxSheets.length!==expectedPixelFX||pixelfxSheets.some(s=>s.frames!==12||s.bytes<512))
 throw Error('Incomplete PixelFX Johto spritesheets; refusing placeholders');
console.log('PixelFX Johto VFX generated:',pixelfxSheets.length);
await fs.cp('tools/pokearena/batch24',path.join(dest,clientSource,'torre2/batch24'),{recursive:true});
await fs.cp('tools/pokearena/surge3',path.join(dest,clientSource,'torre2/surge3'),{recursive:true});
await Promise.all([
 ['tools/pokearena/torre2-johto-lab-catalog.js','johto-lab-catalog.js'],
 ['tools/pokearena/torre2-johto-lab-scene.js','johto-lab-scene.js'],
 ['tools/pokearena/torre2-johto-lab-runtime.js','johto-lab-runtime.js'],
 ['tools/pokearena/torre2-johto-four-native.js','torre2-johto-four-native.js'],
 ['tools/pokearena/torre2-native-zap.js','native-zap.js'],
 ['tools/pokearena/torre2-johto-lab-pixelart.js','johto-lab-pixelart.js'],
 ['tools/pokearena/torre2-johto-lab-combat.js','johto-lab-combat.js'],
 ['tools/pokearena/torre2-johto-lab-cooldown.js','torre2-johto-lab-cooldown.js'],
 ['tools/pokearena/torre2-johto-motion.js','torre2-johto-motion.js'],
 ['tools/pokearena/torre2-johto-gen3-research.js','torre2-johto-gen3-research.js'],
 ['tools/pokearena/torre2-johto-gen3-mechanics.js','torre2-johto-gen3-mechanics.js'],
 ['tools/pokearena/torre2-johto-pixelfx-catalog.js','torre2-johto-pixelfx-catalog.js'],
 ['tools/pokearena/torre2-johto-pixelfx-runtime.js','torre2-johto-pixelfx-runtime.js']
].map(async([source,name])=>fs.copyFile(path.resolve(source),
 path.join(dest,clientSource,'torre2',name))));

patches.push(
 ['datos.js',[
  ['function etapaDe(def,i){if(!i)return def;const e=def.evoluciones[i-1];return{...e,tipos:e.tipos??def.tipos,regen:e.regen??def.regen}}',
   'function etapaDe(def,i){if(!i)return def;const e=def.evoluciones[i-1];if(!e)return def;const result={...def,...e,tipos:e.tipos??def.tipos,regen:e.regen??def.regen};for(const key of ["hp","atk","def","vel","regen"]){if(!Number.isFinite(result[key]))result[key]=def[key];}return result}'],
  ['const TIPOS={','import{addEarlyKantoSpecies}from"./torre2/early-kanto-species.js";import{addAllKantoSpecies}from"./torre2/all-kanto-species.js";import{addAllJohtoSpecies}from"./torre2/johto-100-species.js";import{attachMagmortarEvolution}from"./torre2/magmar-family.js";import{upgradeKantoEvolutionBattleKits}from"./torre2/evolution-kits.js";const TIPOS={'],
  ['const ROSTER=TODOS.filter(p=>!p.desactivado);',
   'TODOS.push(...addEarlyKantoSpecies(TODOS));TODOS.push(...addAllKantoSpecies(TODOS));TODOS.push(...addAllJohtoSpecies(TODOS));attachMagmortarEvolution(TODOS);upgradeKantoEvolutionBattleKits(TODOS);const ROSTER=TODOS.filter(p=>!p.desactivado);']
 ]],
 ['habilidades.js',[
  ['import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}from"./config.js";',
   'import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}from"./config.js";import{TORRE2_FORMS}from"./torre2/signature-fx.js";import{TORRE2_WOBBUFFET_FORMS}from"./torre2/wobbuffet-native.js";'],
  ['const FORMAS={proyectil,chorro,cono,zona,rayo,pulso,',
   'const FORMAS={...TORRE2_FORMS,...TORRE2_WOBBUFFET_FORMS,torre2_metronome:(l,h,extra)=>TORRE2_FORMS.torre2_metronome(l,h,extra,FORMAS),proyectil,chorro,cono,zona,rayo,pulso,']
 ]],
 ['luchador.js',[
  ['return this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit',
   'return ((base)=>({...base,...(!this.escena.datos?.torre2?Object.fromEntries(["lmb","rmb","q","e"].filter(slot=>base[slot]?.pendiente).map(slot=>[slot,{...base[slot],pendiente:false}])):{}),...(this.escena.datos?.torre2?Object.fromEntries(["lmb","rmb","q","e"].map(slot=>[slot,{nombre:"LOCKED",forma:"dash",tipo:"NORMAL",dano:0,alcance:0,coste:999999,cd:999999,anim:"Walk",pendiente:true}])):{}),...(this.escena.datos?.torre2?(this.lado===0?this.escena.datos.torre2Loadout:this.escena.datos.torre2OpponentLoadout):{})}))(this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit)']
 ]]
);
patches.push(
 ['main.js',[
  ['import{DEBUG,ANCHO,ALTO,VISTA,PANTALLA,REEL,caso,registrarNombres}from"./config.js";',
   'import{DEBUG,ANCHO,ALTO,VISTA,PANTALLA,REEL,caso,registrarNombres}from"./config.js";import{Campanha}from"./torre2/campanha.js";'],
  ['scene:[Carga,Titulo,Seleccion,Combate,Batalla,Reel,Preparar,',
   'scene:[Carga,Campanha,Titulo,Seleccion,Combate,Batalla,Reel,Preparar,'],
  ['iniciarAvisos(juego);iniciarChat(juego,ajustar);iniciarTarjetas(juego);vigilarVersion(juego);',
   'window.__pt2Game=juego;/* Offline Kanto: do not start online chat, account or polling services. */']
 ]],
 ['escenas/carga.js',[
  ['else this.scene.start("titulo")','else this.scene.start(q.has("original")?"titulo":"campanha")']
 ]],
 ['escenas/combate.js',[
  ['resultado(){this.fase="fin";',
   'resultado(){if(this.datos.torre2){const ganhou=this.victorias[0]>this.victorias[1];this.fase="fin";this.time.delayedCall(700,()=>this.scene.start("campanha",{finished:true,won:ganhou,marker:this.datos.torre2}));return;}this.fase="fin";'],
  ['salir(){this.soltarTiempo();',
   'salir(){this.soltarTiempo();if(this.datos.torre2)return this.scene.start("campanha");'],
  // The original Eevee gains fighter-local Johto branch choices. Load the
  // *installed* licensed PMD frames BEFORE combat, only when Eevee is used
  // in offline modes, so evolution cannot flash a missing texture on mobile.
  ['soltarPMD(this,m,dexs);',
   'if(!d.torre2&&d.modo!=="online"&&ids.includes("eevee"))for(const dex of ["0196","0197"])if(m[dex])dexs.add(dex);soltarPMD(this,m,dexs);']
 ]],
 ['luchador.js',[
  ['get defensa(){return(this.forma.def+(this.mega?this.forma.mega.def:0))*(this.jefe?.def??1)}','get defensa(){return(this.forma.def+(this.mega?this.forma.mega.def:0))*(this.jefe?.def??1)*(this.escena.datos?.torre2?2/(2+(this.est?.torre2Screech?.stages||0)):1)}'],
  ['if(intento?.mega&&!aturdido&&!this.dash&&!this.accion?.bloquea)',
   'if(!this.escena.datos?.torre2&&intento?.mega&&!aturdido&&!this.dash&&!this.accion?.bloquea)'],
  ['if(antes<this.expNecesaria&&this.exp>=this.expNecesaria&&!this.escena.sim){',
   'if(!this.escena.datos?.torre2&&antes<this.expNecesaria&&this.exp>=this.expNecesaria&&!this.escena.sim){']
 ]]
);

// Mud-Slap: authentic accuracy stages -1 through -6, lasting until
// switching or the end of the Kanto solo battle. Every on-target
// accuracy check uses 3/(3+stacks), but independent aiming still matters.
// This does NOT change the original client outside the Torre 2 campaign.
patches.push(
 ['luchador.js',[
  ['recibir(fuente,g){if(this.ko)return"nada";',
   'recibir(fuente,g){if(this.ko)return"nada";if(this.escena.datos?.torre2&&fuente&&fuente!==this&&!g.tick){const mud=Math.min(6,fuente.est?.torre2MudAccuracy?.stacks||0);if(mud>0&&Math.random()>=3/(3+mud))return"miss";}']
 ]]
);
// Fix CPU soft-lock: AI.elegir() previously returned early with only EVO/MEGA
// when EXP/ult meter allowed a transform, but the campaign blocks that input.
// As a result the enemy could stop fighting permanently. Skip the evolution
// *decision* exclusively in campaign and continue attack/defence planning.
patches.push(
 ['ia.js',[
  ['if(yo.puedeEvolucionar&&(d>c.evoDist||yo.hp/yo.hpMax<c.evoHp||s.vendido))',
   'if(!yo.escena.datos?.torre2&&yo.puedeEvolucionar&&(d>c.evoDist||yo.hp/yo.hpMax<c.evoHp||s.vendido))'],
  ['if(yo.puedeMega&&(d<c.megaDist||s.vendido))',
   'if(!yo.escena.datos?.torre2&&yo.puedeMega&&(d<c.megaDist||s.vendido))']
 ]]
);

// Pokédex (native): load the 26 real PMD base portraits + Idle animations
// before rendering its grid. The original client only preloads 4 starters at
// boot for Android speed, so most Pokédex images showed blank/black squares.
// Keep ALL original layout/controls/evolution tabs untouched. Evolutions
// download their own PMD Idle sheet on first click, and are cached thereafter.
patches.push(
 ['escenas/pokedex.js',[
  // Pending levels are visible in the native Pokédex, original sprites kept.
  ['const out=slot==="e"?["ULT"]:[];',
   'const out=slot==="e"?["ULT"]:[];if(h.torre2Unavailable)out.push("INATIVO");else if(h.torre2RequiresTM)out.push("ENSINAR TM");else if(Number.isInteger(h.torre2UnlockLevel))out.push("DESBLOQUEIA LV "+h.torre2UnlockLevel);if(h.pendiente&&h.torre2UnlockEvolution)out.push("EVOLVE "+h.torre2UnlockEvolution);'],
  // Original styled Pokedex: adjust only the card grid for 36 families.
  ['const COLS=5,CEL=44,GX=10,GY=36;',
   'const COLS=6,CEL=36,GX=10,GY=36;'],
  ['this.add.image(x+1,y+1,`retrato-${p.dex}`).setOrigin(0);',
   'this.add.image(x+1,y+1,`retrato-${p.dex}`).setOrigin(0).setDisplaySize(CEL-4,CEL-4);'],
  ['import{atacarEnMenu}from"../sprites.js";',
   'import{atacarEnMenu,cargarPMD,crearAnimsPMD,soloFormas}from"../sprites.js";'],
  ['init(datos){this.foco=Math.max(0,ROSTER.findIndex(p=>p.id===datos?.id));this.etapa=0}create(){',
   'init(datos){this.foco=Math.max(0,ROSTER.findIndex(p=>p.id===datos?.id));this.etapa=0}preload(){const m=this.registry.get("manifiesto");this._torre2DexForms=soloFormas(m,new Set(ROSTER.map(p=>p.dex)));cargarPMD(this,this._torre2DexForms,["Idle"]);}create(){crearAnimsPMD(this,this._torre2DexForms,["Idle"]);'],
  ['irEtapa(i){if(i===this.etapa)return;this.etapa=i;sfx("confirmar");this.refrescar(true)}',
   'irEtapa(i){if(i===this.etapa)return;const e=etapasDe(ROSTER[this.foco])[i];if(!e)return;const m=this.registry.get("manifiesto"),forms=soloFormas(m,new Set([e.dex]));if(forms[e.dex]&&!this.anims.exists(`${e.dex}-Idle-0`)){const waiting=cargarPMD(this,forms,["Idle"]);if(waiting){this.load.once("complete",()=>{if(!this.scene.isActive())return;crearAnimsPMD(this,forms,["Idle"]);this.irEtapa(i)});if(!this.load.isLoading())this.load.start();return;}crearAnimsPMD(this,forms,["Idle"]);}this.etapa=i;sfx("confirmar");this.refrescar(true)}']
 ]]
);
// Offline single-player UI clean-up: retain the site's original pixel font,
// title logo, animated background, controls, credit screen and other screens.
// Only online, multiplayer, chat, connected players and combat evolution go.
patches.push(
 ['escenas/titulo.js',[
  ['{id:"online",txt:"ONLINE",menu:"online",ico:"globo"},',''],
  // 1.4.1: online leaderboards are not part of the offline fan game.
  ['{id:"clasificaciones",txt:"LEADERBOARDS",escena:"clasificaciones",ico:"trofeo"},',''],
  ['[["tiktok",600],["youtube",578],["instagram",556],["discord",528]]','[["tiktok",600],["youtube",578],["instagram",556]]'],
  ['const halo=this.add.graphics().setDepth(999).setPosition(528,Y);halo.fillStyle(5793266,.45);halo.fillRoundedRect(-13,-13,26,26,6);this.tweens.add({targets:halo,alpha:.15,duration:700,yoyo:true,repeat:-1,ease:"Sine.easeInOut"});const flecha=this.flecha(1).setDepth(1e3).setPosition(505,Y);this.tweens.add({targets:flecha,x:509,duration:420,yoyo:true,repeat:-1,ease:"Sine.easeInOut"});const c=this.chapa(528,Y+19,"JOIN!");c.mover(-Math.round(c.w/2))',''],
  ['{id:"versus",txt:"2 PLAYERS",escena:"seleccion",datos:{previo:{modo:"versus"}},ico:"dos"},',''],
  ['jugar:[{id:"liga",txt:"LEAGUE"',
   'jugar:[{id:"kanto",txt:"KANTO CAMPAIGN",escena:"campanha",ico:"pokeball"},{id:"liga",txt:"LEAGUE"'],
  ['ajustes:[{id:"perfil",txt:"PROFILE",escena:"perfil",ficha:true,ico:"perfil"},','ajustes:['],
  ['this.time.addEvent({delay:CADA_GENTE,loop:true,callback:()=>this.consultarGente()});this.consultarGente();',''],
  ['this.puntoGente=this.add.graphics().setDepth(1e3);',
   'this.puntoGente=this.add.graphics().setDepth(1e3).setVisible(false);'],
  ['this.gente=texto(this,22,10,"",{tam:8,color:"#bfe9c8",borde:3}).setOrigin(0,.5).setDepth(1e3);',
   'this.gente=texto(this,22,10,"",{tam:8,color:"#bfe9c8",borde:3}).setOrigin(0,.5).setDepth(1e3).setVisible(false);'],
  ['if(this.scene.isActive()&&red.conectado)red.pedir("$cuantos",{version:VERSION}).catch(()=>{})',
   '/* No connected-player checks in solo game. */'],
  ['this.conectarOnline();this.consultarGente()',
   '/* Online menus are disabled in the solo game. */'],
  ['if(o.menu==="online"&&!red.cuenta&&!red.ficha)return this.scene.start("cuenta",{volver:"online"});',
   'if(o.menu==="online")return;'],
  ['this.botones.forEach((b,i)=>{if(!b.dato)return;b.dato.setText(this.datoOnline(b.id)??"").setX(this.derecha(i)+1+(b.nuevo?b.nuevo.width+5:0))})',
   '/* No online person counter or activity data. */']
 ]],
 ['escenas/seleccion.js',[
  ['import{atacarEnMenu,precargarLineas,alTerminarCarga,dexAspecto,auraAspecto,ponerRetrato}from"../sprites.js";',
   'import{atacarEnMenu,precargarLineas,alTerminarCarga,dexAspecto,auraAspecto,ponerRetrato,cargarPMD,crearAnimsPMD,soloFormas,formasDe}from"../sprites.js";'],
  ['init(datos){this.previo=datos?.previo}create(){',
   'init(datos){this.previo=datos?.previo}preload(){const m=this.registry.get("manifiesto");this._torre2Selecao=soloFormas(m,formasDe(ROSTER.map(p=>p.id)));cargarPMD(this,this._torre2Selecao,["Idle"]);}create(){crearAnimsPMD(this,this._torre2Selecao,["Idle"]);'],
  ['const MODOS=[{id:"cpu",nombre:"VS CPU"},{id:"versus",nombre:"2 PLAYERS"},{id:"entreno",nombre:"TRAINING"}];',
   'const MODOS=[{id:"cpu",nombre:"VS CPU"},{id:"entreno",nombre:"TRAINING"}];'],
  ['ANCHO/2-130+i*130,27,m.nombre','ANCHO/2-67+i*134,27,m.nombre']
 ]],
 ['tactil.js',[
  ['BOTONES=calcular(CONTROLES.tactil?.tam);this.botones=BOTONES;',
   // this.e (not the constructor-local `escena`): 0.76.2 moved this line
   // into PanelTactil.rehacer(), where `escena` is not in scope.
   'BOTONES=calcular(CONTROLES.tactil?.tam).filter(b=>!this.e?.datos?.torre2||b.slot!=="mega");this.botones=BOTONES;']
 ]],
 ['hud.js',[
  ['else if(l.puedeEvolucionar&&l.humano&&parpadeo)est.push(',
   'else if(!this.e.datos?.torre2&&l.puedeEvolucionar&&l.humano&&parpadeo)est.push('],
  ['else if(l.puedeMega&&l.humano&&parpadeo)est.push(',
   'else if(!this.e.datos?.torre2&&l.puedeMega&&l.humano&&parpadeo)est.push(']
 ]],
 ['escenas/combate.js',[
  [' · ${n(k.mega)} mega evolve','${this.datos?.torre2?"":" · "+n(k.mega)+" mega evolve"}'],
  [' · ${n(k2.mega)} Mega','${this.datos?.torre2?"":" · "+n(k2.mega)+" Mega"}'],
  [' · ${bp("mega")} mega evolve','${this.datos?.torre2?"":" · "+bp("mega")+" mega evolve"}']
 ]],
 ['main.js',[
  ['import{iniciarChat,reservaChat}from"./chat.js";',
   'const reservaChat=()=>0; /* No chat widget or reserved space in solo game. */']
 ]],
 ['escenas/carga.js',[
  ['else this.scene.start(q.has("original")?"titulo":"campanha")',
   'else this.scene.start("titulo")']
 ]]
);
// League and selection use their OWN scene caches. Preloading only the
// selection never fixed the green missing-texture squares in the League map.
// Load precisely the league opponents' actual portrait IDs before create().
patches.push(
 ['escenas/liga.js',[
  ['import{dexAspecto,ponerRetrato}from"../sprites.js";',
   'import{dexAspecto,ponerRetrato,cargarPMD,soloFormas}from"../sprites.js";'],
  ['init(datos){this.conGuia=!!datos?.tutorial;this.sys.settings.data={}}create(){',
   'init(datos){this.conGuia=!!datos?.tutorial;this.sys.settings.data={}}preload(){const m=this.registry.get("manifiesto");const needed=new Set();for(const circuit of LIGA.ligas)for(const rv of rivalesDe(circuit)){const p=ROSTER.find(q=>q.id===(rv.pokemon??rv.id));if(!p)continue;const stage=rv.etapa??rv.retrato;const actual=stage?etapaDe(p,stage):p;if(actual?.dex){needed.add(actual.dex);needed.add(dexAspecto(actual.dex,rv.aspecto,m));}}cargarPMD(this,soloFormas(m,needed),[]);}create(){'],
  ['if(dex!==p.dex)ponerRetrato(this,img,dex);',
   'ponerRetrato(this,img,dex);']
 ]],
 ['escenas/seleccion.js',[
  ['const img=this.add.image(x+2,y+3,`retrato-${p.dex}`).setOrigin(0);const bloqueado=',
   'const img=this.add.image(x+2,y+3,`retrato-${p.dex}`).setOrigin(0);ponerRetrato(this,img,p.dex);const bloqueado=']
 ]]
);
// Ice Beam uses original Chorro.pintarHaz renderer (Hyper Beam / Aura Storm).
// The client ships unchanged original palettes, plus this opt-in icy variant.
patches.push(['habilidades.js',[
 ['const aAspecto=',"PALETAS.hieloTorre2={contorno:0x0b2843,borde:0x5daaca,cuerpo:0x40b9e2,nucleo:0xe4fcff,hebra:0xffffff,hebraAtras:0x66c0dc,claro:0xdaf6ff,particula:\"chispa\"};HAZ.hieloTorre2={halo:0x65bbec,borde:0x143b61,cuerpo:0x68c6e8,nucleo:0xeaffff,veta:0xb0edff,motas:[0xffffff,0xacecff,0x54bbda,0x2787ad]};const aAspecto="],
 ["if(h.haz&&frente>cola)this.pintarHaz(dt,dispara,S,cos,sin,cola,frente,tc);","if(h.haz&&frente>cola)this.pintarHaz(dt,dispara,S,cos,sin,cola,frente,tc);if(h.paleta===\"hieloTorre2\"&&frente>cola){const gg=this.g,span=Math.max(1,frente-cola-14),step=Math.floor(tc*30);for(const b of S)for(let k=0;k<7;k++){const s=cola+8+((k*43+step*9)%span),side=k%2?1:-1,offset=side*(h.ancho*.69+3+Math.sin(tc*22+k*1.9)*2);const xx=Math.round(b.x+cos*s-sin*offset),yy=Math.round(b.y+sin*s+cos*offset-alturaRayo(b.alt,s));gg.fillStyle(0x113e5e,.9);gg.fillRect(xx-2,yy-4,5,9);gg.fillRect(xx-4,yy-2,9,5);gg.fillStyle(k%3===0?0xffffff:0x9eeafb,1);gg.fillRect(xx-1,yy-4,3,9);gg.fillRect(xx-4,yy-1,9,3);gg.fillStyle(0x49acdf,.9);gg.fillRect(xx-1,yy-1,3,3);}}"]
]]);
// New Steel Beam delegates the ORIGINAL Lucario Aura Storm Chorro renderer.
// The source renderer and its approved colors remain unchanged; only this
// named optional palette is installed. Native beam fragments/hit timing,
// real cursor steering, Clash, impact and depth stay owned by habilidades.js.
patches.push(['habilidades.js',[
 ['const aAspecto=',
  'PALETAS.metalTorre2={contorno:0x101f30,borde:0x5c788b,cuerpo:0x8fb9cb,nucleo:0xf8ffff,hebra:0xffffff,hebraAtras:0x91b7c9,claro:0xf0ffff,particula:"chispa"};HAZ.metalTorre2={halo:0x8fdde9,borde:0x213b51,cuerpo:0xb6d7e1,nucleo:0xffffff,veta:0xe7fcff,motas:[0xffffff,0xe6fbff,0xb5d9e4,0x739cab]};const aAspecto='
 ]
]]);
// Delegate Steel Beam to the EXACT original chorro function. No clone of
// its visual engine or modified native Aura Storm metadata.
patches.push(['habilidades.js',[
 ['torre2_metronome:(l,h,extra)=>TORRE2_FORMS.torre2_metronome(l,h,extra,FORMAS),proyectil,chorro,',
  'torre2_steelbeam:(l,h,extra)=>TORRE2_FORMS.torre2_steelbeam(l,h,extra,chorro),torre2_metronome:(l,h,extra)=>TORRE2_FORMS.torre2_metronome(l,h,extra,FORMAS),proyectil,chorro,'
 ]
]]);
// Level 50 versus level 6: adapt the FireRed level term and HP to the
// original Arena 2D damage pipeline without touching moves or visual effects.
patches.push(['luchador.js',[
 ['import{REGLAS,TIPOS,ESTADOS_TIPO,efectividad,etapaDe,umbralesExp}from"./datos.js";',
  'import{REGLAS,TIPOS,ESTADOS_TIPO,efectividad,etapaDe,umbralesExp}from"./datos.js";import{campaignFighterLevel as torre2FighterLevel,campaignDamageMultiplier as torre2DamageMultiplier,campaignScaledHp as torre2ScaledHp,CAMPAIGN_PLAYER_DAMAGE_BOOST as torre2PlayerDamageBoost}from"./torre2/level-balance.js";'],
 ['get hpMax(){return this.jefe?.vidaFija??Math.round(this.forma.hp*REGLAS.vidaGlobal*(this.jefe?.vida??1))}',
  'get hpMax(){const base=this.jefe?.vidaFija??Math.round(this.forma.hp*REGLAS.vidaGlobal*(this.jefe?.vida??1));return this.escena.datos?.torre2?torre2ScaledHp(base,torre2FighterLevel(this)):base}'],
 ['let d=g.dano*mult*(g.puro?1:REGLAS.danoGlobal);if(!g.puro){',
  'let d=g.dano*mult*(g.puro?1:REGLAS.danoGlobal);if(e.datos?.torre2&&!g.puro&&fuente&&fuente!==this&&Number.isInteger(fuente.lado)&&fuente.lado!==this.lado){d*=torre2DamageMultiplier(torre2FighterLevel(fuente),torre2FighterLevel(this));if(fuente.lado===0)d*=torre2PlayerDamageBoost;}if(!g.puro){']
]]);
// FireRed/LeafGreen has NO automatic HP refill merely from avoiding damage.
// Native Poké Arena 2D restores HP out of combat after REGLAS.curaTras;
// that arcade mechanic can cancel out real hits and stall campaign trainers.
// Disable ONLY this passive refill in Torre 2 battles. Explicit items,
// status healing, absorb/drain moves, and the original Arena modes are intact.
// Exact upstream string is checked; never patch a guessed native handler.
patches.push(['luchador.js',[
 ['if(t-this.ultimoDano>=REGLAS.curaTras&&this.hp<this.hpMax&&!helado&&!this.est.enfermo){',
  'if(t-this.ultimoDano>=REGLAS.curaTras&&this.hp<this.hpMax&&!helado&&!this.est.enfermo&&!this.escena.datos?.torre2){']
]]);
// Campaign-only Gen III matchups and STAB, preserving all approved renderers.
patches.push(['luchador.js',[
 ['import{CAMPO,COLOR,RADIO,limitarCampo}from"./config.js";',
  'import{CAMPO,COLOR,RADIO,limitarCampo}from"./config.js";import{gen3Effectiveness,gen3Stab,gen3BurnModifier,gen3Category,gen3Types}from"./torre2/gen3-types.js";import{weatherDamageMultiplier,weatherThunderMiss}from"./torre2/weather.js";import{wobbuffetBlocksStatus,wobbuffetAfterHit}from"./torre2/wobbuffet-native.js";'],
 ['const mult=g.puro||REGLAS.basicosNeutros&&g.slot==="lmb"?1:efectividad(g.tipo,this.tipos);',
  'const mult=g.puro?1:e.datos?.torre2?gen3Effectiveness(g.tipo,this.tipos):REGLAS.basicosNeutros&&g.slot==="lmb"?1:efectividad(g.tipo,this.tipos);if(e.datos?.torre2&&!mult){this.avisar("immune",()=>vfx.textoFlotante(e,this.x,this.y-this.alto-14,"NÃO AFETOU!",{color:"#b0bfcd",dur:700,sube:8}),1);return"miss"}'],
 ['if(fuente?.est.quemado)d*=ESTADOS_TIPO.FIRE.dano;',
  'if(e.datos?.torre2){d*=gen3Stab(g.tipo,fuente?.tipos);d*=gen3BurnModifier(g.tipo,fuente?.est)}else if(fuente?.est.quemado)d*=ESTADOS_TIPO.FIRE.dano;']
]]);
patches.push(['luchador.js',[
 ['get tipos(){return this.mega&&this.forma.mega.tipos||this.forma.tipos}',
  'get tipos(){const types=this.mega&&this.forma.mega.tipos||this.forma.tipos;return this.escena.datos?.torre2?gen3Types(types):types}'],
 ['if(this.est.congelado&&fuente!==this)d*=1-REGLAS.congelaReduce;',
  'if(!e.datos?.torre2&&this.est.congelado&&fuente!==this)d*=1-REGLAS.congelaReduce;']
]]);
// Persistent campaign status; native renderers still read the same est object.
patches.push(['luchador.js',[["import{CAMPO,COLOR,RADIO,limitarCampo}from\"./config.js\";","import{CAMPO,COLOR,RADIO,limitarCampo}from\"./config.js\";import{applyGen3Status,tickGen3Status,gen3StatusInput}from\"./torre2/gen3-status.js\";"],["ponerEstado(nombre,dur,datos={}){","ponerEstado(nombre,dur,datos={}){if(wobbuffetBlocksStatus(this,nombre))return;if(this.escena.datos?.torre2&&applyGen3Status(this,nombre,datos))return;"],["update(dt,intento){if(this.remoto)","update(dt,intento){if(this.escena.datos?.torre2&&!this.remoto){tickGen3Status(this,dt);intento=gen3StatusInput(this,intento)}if(this.remoto)"],["const ritmo=this.est.paralizado?ESTADOS_TIPO.ELECTRIC.ataque:1;","const ritmo=this.est.paralizado&&!this.est.paralizado.torre2Status?ESTADOS_TIPO.ELECTRIC.ataque:1;"],["const q=this.est[clave];if(!q)continue;","const q=this.est[clave];if(!q||q.torre2Status)continue;"],["if(this.est.confuso){mx=-mx;my=-my}","if(this.est.confuso&&!this.est.confuso.torre2Status){mx=-mx;my=-my}"],["const zz=this.est.dormido;if(zz){","const zz=this.est.dormido;if(zz&&!zz.torre2Status){"]]]);
patches.push(['luchador.js',[["this.hp=Math.max(this.inmortal?1:0,this.hp-d);","if(e.datos?.torre2&&d>0&&g.tipo===\"FIRE\"&&!g.puro&&this.est.congelado?.torre2Status)delete this.est.congelado;this.hp=Math.max(this.inmortal?1:0,this.hp-d);wobbuffetAfterHit(this,fuente,g,d);"],["this.ponerEstado(\"veneno\",v.dur,{dps:v.dps,fuente})","this.ponerEstado(v.toxic?\"toxic\":\"veneno\",v.dur,{dps:v.dps,fuente,toxic:v.toxic===true})"]]]);
patches.push(['habilidades.js',[["import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}from\"./config.js\";","import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}from\"./config.js\";import{weatherFromMove}from\"./torre2/weather.js\";"],["etiquetarAccion(l,accionAntes,h,slot);l.energia-=coste;","etiquetarAccion(l,accionAntes,h,slot);weatherFromMove(l,h);l.energia-=coste;"]]]);
patches.push(['escenas/preparar.js',[["if(dex!==p.dex&&!this.anims.exists(`${dex}-Idle-0`)){precargarLineas(this,[pl.id],[aspecto]);alTerminarCarga(this,()=>{t.mostrado=null;this.refrescar()});dex=p.dex}","if(!this.anims.exists(`${dex}-Idle-0`)){this.__torre2PreviewQueued??=new Set();if(!this.__torre2PreviewQueued.has(dex)){this.__torre2PreviewQueued.add(dex);precargarLineas(this,[pl.id],[aspecto]);alTerminarCarga(this,()=>{if(this.scene.isActive()&&this.anims.exists(`${dex}-Idle-0`)){t.mostrado=null;this.refrescar()}})}c.add(texto(this,52,55,\"LOADING...\",{tam:7}).setOrigin(.5));return}"]]]);
// Flash Cannon lowers Special Defense on an actual successful hit.
// The Arena 2D base has one generic defensive stat: apply the stage modifier
// ONLY to explicitly tagged SPECIAL Torre 2 moves, never to physical natives.
patches.push(['luchador.js',[[
 'd*=(fuente?.atk??1)/this.defensa;',
 'd*=(fuente?.atk??1)/this.defensa;if(e.datos?.torre2&&(g.categoria==="SPECIAL"||g.especial===true)&&this.est.torre2SteelSpDef?.stacks)d*=(2+Math.min(6,this.est.torre2SteelSpDef.stacks))/2;'
]]]);
// Final 13 only: status effects use native Luchador state lifetimes.
// Sand Attack: 28% accuracy loss on physical collision, never blind all hits.
// Light Screen: halve Special damage; Rain Dance affects Water and Fire.
// Preserve all approved VFX and non-Kanto game modes.
patches.push(['luchador.js',[
 ['recibir(fuente,g){if(this.ko)return"nada";',
  'recibir(fuente,g){if(this.ko)return"nada";if(this.escena?.datos?.torre2&&!g?.tick&&!g?.puro&&fuente?.est?.torre2SandAccuracy&&Math.random()<(fuente.est.torre2SandAccuracy.chance??.28))return"miss";if(this.escena?.datos?.torre2&&!g?.tick&&!g?.puro&&fuente&&fuente!==this&&weatherThunderMiss(this.escena.__torre2Weather,g?.nombre||fuente.kit?.[g?.slot]?.nombre))return"miss";'],
 ['let d=g.dano*mult*(g.puro?1:REGLAS.danoGlobal);',
  'let d=g.dano*mult*(g.puro?1:REGLAS.danoGlobal);if(e.datos?.torre2&&!g.puro){if(this.est.torre2LightScreen&&gen3Category(g.tipo)==="SPECIAL")d*=.5;d*=weatherDamageMultiplier(e.__torre2Weather,g.tipo,g.nombre||fuente?.kit?.[g.slot]?.nombre,g.tick?[]:fuente?.tipos);}']
]]);
// Native Poké Arena anotarEntreno(d) writes registroDano.push() even after
// direct damage in a Torre 2 trainer or laboratory fight. Unlike original
// training mode, those scenes may not own an initialized native hit ledger.
// Defend only our campaign/lab battle; do not alter original Arena 2D.
patches.push(['escenas/combate.js',[[
 'anotarEntreno(d){this.registroDano.push({t:this.t,d});',
 'anotarEntreno(d){if(this.datos?.torre2&&!Array.isArray(this.registroDano)){this.registroDano=[];this.comboActual=0;this.mejorCombo=0;this.ultimoGolpeEntreno=-Infinity;this.ultimoDano=0;}this.registroDano.push({t:this.t,d});'
]]]);
// Preload every member before first round: in-place swap never triggers LOADING.
patches.push(['escenas/combate.js',[[
 'const dexs=formasDe(d.jugadores?d.jugadores.map(j=>j.id):[d.p1,d.p2],d.jugadores?d.jugadores.map(j=>j.aspecto):d.aspectos);',
 'const ids=d.torre2?.party?[...d.torre2.party.friend,...d.torre2.party.foes].map(m=>m.id):d.jugadores?d.jugadores.map(j=>j.id):[d.p1,d.p2];const dexs=d.torre2?.party?new Set(ids.map(id=>{const found=buscar(id);return found?.etapa?found.def.evoluciones[found.etapa-1]?.dex??found.def.dex:found?.def?.dex}).filter(Boolean)):formasDe(ids,d.jugadores?d.jugadores.map(j=>j.aspecto):d.aspectos);'
]]]);
// KANTO-ONLY: fix the real Phaser Luchador renderer instead of only changing
// the HUD or a single sprite frame during a manual switch. Native walking,
// attacks and fainting may switch PMD atlases on every update. If an old
// animation survives a species replacement, discard it before render and
// recover the atlas for the active fighter. Preserve all other game modes.
patches.push(['luchador.js',[[
 'actualizarGraficos(dt=0){const r=CAMPO.ovalo?v=>v:Math.round;',
 'actualizarGraficos(dt=0){if(this.escena.datos?.torre2&&this.spr?.active){const actual=String(this.spr.texture?.key||""),due="pmd-"+this.dex+"-";if(actual.startsWith("pmd-")&&!actual.startsWith(due)){this.spr.anims.stop();const idle=due+"Idle";if(this.escena.textures.exists(idle))this.spr.setTexture(idle);this.claveAnim=null;this.__torre2RenderCorrections=(this.__torre2RenderCorrections||0)+1}}const r=CAMPO.ovalo?v=>v:Math.round;'
]]]);
// Movement only: new Pokémon walk at the same general tempo as the
// original Poké Arena 2D roster. Native Pokémon, campaign, status effects,
// attack speeds, animation FPS, hitboxes and approved VFX stay untouched.
patches.push(['luchador.js',[
 [
  'import*as vfx from"./vfx.js";',
  'import*as vfx from"./vfx.js";import{synchronizedArenaSpeed}from"./torre2/arena-tempo.js";'
 ],
 [
  'get velBase(){return(this.forma.vel+(this.mega?this.forma.mega.vel:0))*(this.jefe?.vel??1)}',
  'get velBase(){return synchronizedArenaSpeed(this.forma.vel+(this.mega?this.forma.mega.vel:0),{added:this.def.torre2ArenaAdded===true,kanto151:this.def.torre2Kanto151===true,johto100:this.def.torre2Johto100===true,campaign:!!this.escena.datos?.torre2})*(this.jefe?.vel??1)}'
 ]
]]);
// Only freshly-added Kanto BASE forms outside the campaign need enough
// opening energy to use both SKL (rmb) and Q once before they evolve.
// Native Poké Arena rosters, all evolved forms, and Kanto remain unchanged.
// Ultimates still need their authentic 100% charge.
patches.push(['luchador.js',[[
 'this.energia=energiaInicialDe(this.def);',
 'this.energia=!this.escena.datos?.torre2&&this.etapa===0&&this.def.torre2ArenaAdded?Math.min(REGLAS.energiaMax,Math.max(energiaInicialDe(this.def),(this.kit.rmb?.coste??0)+(this.kit.q?.coste??0)+5)):energiaInicialDe(this.def);'
]]]);
// Outside campaign, evolved forms may introduce new attack slots.
// Native kitActual enumerated base-only keys and silently lost those skills.
patches.push(['luchador.js',[[
 'Object.entries(this.def.kit).map(([k,v])=>[k,Object.assign({},v,...capas.map(c=>c[k]??{}))])',
 '[...new Set([...Object.keys(this.def.kit),...capas.flatMap(c=>Object.keys(c))])].map(k=>[k,Object.assign({},this.def.kit[k]??{},...capas.map(c=>c[k]??{}))])'
]]]);
// Guard old/unknown role names and genuinely absent slots in selection.
// Otherwise ficha() aborts halfway and the moves/evolution panel disappears.
patches.push(['escenas/seleccion.js',[
 ['const R=ROLES[r];','const R=ROLES[r]??ROLES.MIXTO;'],
 ['const h=p.kit[slot];const ky=','const h=p.kit?.[slot]??{nombre:"—",tipo:"NORMAL",coste:0,dano:0};const ky=']
]]);

// Johto Mewtwo Training lab: OFFLINE-only, additive, no campaign pool/save edits.
patches.push(
 ['main.js',[
  ['import{Campanha}from"./torre2/campanha.js";',
   'import{Campanha}from"./torre2/campanha.js";import{JohtoLab}from"./torre2/johto-lab-scene.js";'],
  ['scene:[Carga,Campanha,Titulo,Seleccion,Combate,Batalla,Reel,Preparar,',
   'scene:[Carga,Campanha,Titulo,Seleccion,JohtoLab,Combate,Batalla,Reel,Preparar,']
 ]],
 ['escenas/titulo.js',[[
  '{id:"entreno",txt:"TRAINING",escena:"seleccion",datos:{previo:{modo:"entreno"}},ico:"diana"},',
  '{id:"entreno",txt:"TRAINING",escena:"seleccion",datos:{previo:{modo:"entreno"}},ico:"diana"},{id:"johto-lab",txt:"MEWTWO TEST LAB",escena:"johto-lab",ico:"diana"},'
 ]]],
 ['torre2/signature-fx.js',[
  ["import * as vfx from '../vfx.js';",
   "import * as vfx from '../vfx.js';import{TORRE2_JOHTO_LAB_FORMS}from'./johto-lab-runtime.js';"],
  ['export const TORRE2_FORMS={',
   'export const TORRE2_FORMS={...TORRE2_JOHTO_LAB_FORMS,']
 ]],
 ['luchador.js',[[
  'this.kit=this.kitActual();this.x=x;',
  'this.kit=this.kitActual();if(this.escena.datos?.johtoLab&&this.lado===0)this.kit={...this.kit,...this.escena.datos.johtoLab.kit};this.x=x;'
 ]]],
 ['escenas/combate.js',[
  ['import{HUD}from"../hud.js";',
   'import{HUD}from"../hud.js";import{installJohtoLabCombat}from"../torre2/johto-lab-combat.js";'],
  ['if(this.entreno)this.crearPanelEntreno();',
   'if(this.entreno)this.crearPanelEntreno();if(d.johtoLab)installJohtoLabCombat(this);'],
  ['salir(){this.soltarTiempo();if(this.datos.torre2)',
   'salir(){this.soltarTiempo();if(this.datos.johtoLab)return this.scene.start("johto-lab",{slots:this.datos.johtoLab.slots});if(this.datos.torre2)']
 ]]
);
const upstreamUnmatched=[];
const captureAlpha=JSON.parse(await fs.readFile(path.join(dest,"version.json"),"utf8")).officialAlpha;
for(const [filename,changes] of patches){
 const filenameFull=path.join(dest,clientSource,filename);
 let body=await fs.readFile(filenameFull,'utf8');
 // New native form entries and adaptive grid already work in Alpha 0.71.3.
 // The 0.65.8-oriented grid/move/portrait patch is no longer applicable.
 if(filename==='escenas/pokedex.js'){
  const {preserveModernPokedex}=await import('./torre2-pokedex-modern-compat.mjs');
  const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
  if(preserveModernPokedex(body,alpha)){
   console.log('P2_ALPHA0713_NATIVE_POKEDEX_PRESERVED');
   continue;
  }
 }
 // Alpha 0.71.3 moves menu portrait logic to the native scene
 // (elegir/trio modes), making older preload and grid rewrites unsafe.
 if(filename==='escenas/seleccion.js'){
  const {adaptModernSelection}=await import('./torre2-native-selection-0713.mjs');
  const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
  const adapted=adaptModernSelection(body,alpha);
  if(adapted!==null){
   if(adapted!==body)await fs.writeFile(filenameFull,adapted);
   console.log('P2_ALPHA0713_NATIVE_SELECTION_PRESERVED');
   continue;
  }
 }
 for(const [from,to] of changes){
  if(!body.includes(from)){
   // Official Alpha 0.71.3 now uses LOCAL/CPU and has already removed
   // the legacy 2 PLAYERS tile. Preserve the current menu unchanged.
   if(filename==='escenas/titulo.js'&&
      from.startsWith('{id:"versus",txt:"2 PLAYERS"')&&to===''){
    const {acceptRemovedVersusEntry}=await import('./torre2-native-title-0713.mjs');
    const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
    if(acceptRemovedVersusEntry(body,alpha)){
     console.log('P2_ALPHA0713_NATIVE_LOCAL_MENU_PRESERVED');
     continue;
    }
   }
   // Alpha 0.71.3 removed the TRAINING tile from title; keep the
   // independent Johto lab as draft code, not a broken menu button.
   if(filename==='escenas/titulo.js' &&
      from.startsWith('{id:"entreno",txt:"TRAINING"')&&
      to.includes('johto-lab')){
    const {acceptRemovedTrainingTile}=await import('./torre2-native-title-0713.mjs');
    const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
    if(acceptRemovedTrainingTile(body,alpha)){
     console.log('P2_ALPHA0713_NO_LEGACY_TRAINING_TILE');
     continue;
    }
   }
   // The official 0.71.3 combat preloads team groups and the three Lake
   // guardians via flatMap. Augment only our Kanto party, preserving it.
   if(filename==='escenas/combate.js' &&
      from.startsWith('const dexs=formasDe(d.jugadores?')&&
      to.startsWith('const ids=d.torre2?.party?')){
    const {adaptModernCombatPreload}=await import('./torre2-combat-preload-0713.mjs');
    const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
    const updated=adaptModernCombatPreload(body,alpha);
    if(updated!==null){
     body=updated;
     console.log('P2_ALPHA0713_GROUP_COMBAT_PRELOAD_PRESERVED');
     continue;
    }
   }
   // Account/profile entry is absent or reformatted in newer offline title.
   // Remove only a confirmed profile item, never the whole settings menu.
   if(filename==='escenas/titulo.js' &&
      from.startsWith('ajustes:[{id:"perfil"') && to==='ajustes:['){
    const profile=/ajustes\s*:\s*\[\s*\{id:(["'])perfil\1,[^{}]{0,240}\},?/g;
    const found=[...body.matchAll(profile)];
    if(found.length===1){
     body=body.replace(found[0][0],'ajustes:[');
     continue;
    }
    // Upstream now gates the account tile with a DEBUG ternary.
    // Remove that one tile (both branches), retain SOUND/CONTROLS/LANGUAGE.
    const debugVariant='ajustes:[DEBUG?{id:"cuenta",txt:"DISCORD & EMAIL",escena:"perfil",datos:{ajustes:true},ficha:true,ico:"perfil"}:{id:"perfil",txt:"PROFILE",escena:"perfil",ficha:true,ico:"perfil"},';
    if(body.includes(debugVariant)){
     body=body.replace(debugVariant,'ajustes:[');
     continue;
    }
    // The upstream 2026-11-04 title switched the identical profile tile
    // from DEBUG to CUSTOMIZE. Match precisely; preserve SOUND/CONTROLS/
    // LANGUAGE/BACK and fail closed on any unrecognized menu structure.
    const customizeVariant='ajustes:[CUSTOMIZE?{id:"cuenta",txt:"DISCORD & EMAIL",escena:"perfil",datos:{ajustes:true},ficha:true,ico:"perfil"}:{id:"perfil",txt:"PROFILE",escena:"perfil",ficha:true,ico:"perfil"},';
    if(body.includes(customizeVariant)){
     body=body.replace(customizeVariant,'ajustes:[');
     continue;
    }
    if(found.length===0&&!/\bid\s*:\s*(["'])perfil\1/.test(body)){
     console.warn('Native title no longer exposes PROFILE in settings; no change');
     continue;
    }
    if(process.env.TORRE2_UPSTREAM_AUDIT==='1'){
     upstreamUnmatched.push({filename,issue:'profile menu changed',
      current:body.slice(Math.max(0,body.indexOf('ajustes:')-40),
        body.indexOf('ajustes:')+420)});
     continue;
    }
    throw Error('Unknown native account profile menu; refusing guessed removal');
   }
   // Current upstream title rearranges social icon positions. The entire
   // redes() call is stripped by the later exact, verified offline patch;
   // keep its inactive original implementation untouched.
   if(filename==='escenas/titulo.js' &&
      ((from.startsWith('[["tiktok",600]')&&to.includes('"instagram"')) ||
       (from.startsWith('const halo=this.add.graphics().setDepth(999)')&&to===''))){
    const {disableNativeTitleSocialLinks}=await import('./torre2-native-social-compat.mjs');
    disableNativeTitleSocialLinks(body); // fail closed if called in an unknown form
    console.warn('Native title social internals changed; offline call will be removed');
    continue;
   }
   // Upstream can remove or reformat the optional social UI call.
   // Strip it only when a single call is unambiguously identified; no links
   // should be created by the solo game's title scene.
   if(filename==='escenas/titulo.js'&&from==='this.redes();'&&to.includes('no social icons')){
    const {disableNativeTitleSocialLinks}=await import('./torre2-native-social-compat.mjs');
    body=disableNativeTitleSocialLinks(body);
    continue;
   }
   // Keep the native config import and add only the Kanto FX module.
   if(filename==='habilidades.js' &&
      from.startsWith('import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}') &&
      to.includes('TORRE2_FORMS')){
    const {injectNativeTorre2FormsImport}=await import('./torre2-native-habilidades-compat.mjs');
    body=injectNativeTorre2FormsImport(body);
    continue;
   }
   // Native passive HP regeneration changed form; disable only in campaign.
   if(filename==='luchador.js' &&
      from.startsWith('if(t-this.ultimoDano>=REGLAS.curaTras') &&
      to.includes('this.escena.datos?.torre2')){
    const {disableNativeCampaignPassiveRegen}=await import('./torre2-native-regen-compat.mjs');
    body=disableNativeCampaignPassiveRegen(body);
    continue;
   }
   // Optional upstream spritesheet is gone/reshaped; it is not used by
   // the native capture pipeline. Handle only this exact known dependency.
   if(filename==='escenas/carga.js'&&
      from.startsWith('this.load.spritesheet("ui-balls"')&&to===''){
    const {stripUnavailableUiBallsPreload}=await import('./torre2-native-asset-compat.mjs');
    body=stripUnavailableUiBallsPreload(body);
    continue;
   }
   // The original abilities module may reorder/extend its config imports.
   // Append only the Kanto weather hook; fail closed on ambiguous provenance.
   if(filename==='habilidades.js'&&
      from.startsWith('import{CAMPO,RADIO,VISTA,limitarCampo,fueraCampo}')&&
      to.includes('weatherFromMove')){
    body=ensureNativeWeatherFromMoveImport(body);
    continue;
   }
   // The native client sometimes reorders imported data symbols.
   // Keep the original import and add only this self-contained helper.
   if(filename==='luchador.js'&&from.startsWith('import{REGLAS,TIPOS,ESTADOS_TIPO,efectividad,etapaDe,umbralesExp}')){
    const dataImport=body.match(/import\{[^}]*\}from["']\.\/datos\.js["'];/);
    const helper='import{campaignFighterLevel as torre2FighterLevel,campaignDamageMultiplier as torre2DamageMultiplier,campaignScaledHp as torre2ScaledHp,CAMPAIGN_PLAYER_DAMAGE_BOOST as torre2PlayerDamageBoost}from"./torre2/level-balance.js";';
    if(!dataImport)throw Error('Native fighter data import changed beyond safe scope');
    if(!body.includes(helper))body=body.replace(dataImport[0],dataImport[0]+helper);
    continue;
   }
   // Original site startup calls change; no optional online code in Torre 2.
   if(filename==='main.js'&&from.startsWith('iniciarAvisos(juego);')){
    const marker='if(DEBUG)window.juego=juego;';
    if(!body.includes(marker))throw Error('Unknown upstream Phaser game startup');
    body=body.replace(marker,marker+'window.__pt2Game=juego;');
    body=body.replace(/\b(?:iniciarAvisos|iniciarChat|iniciarTarjetas|vigilarVersion)\(juego(?:,ajustar)?\);/g,'');
    continue;
   }
   if(filename==='main.js'&&from.includes('import{iniciarChat,reservaChat}')){
    const {removeOnlineChatPreservingNativeResize}=await import('./torre2-offline-chat-resize.mjs');
    body=removeOnlineChatPreservingNativeResize(body);
    continue;
   }
   // Native League's optional portrait warmup can move between releases.
   // Only Kanto's Phaser code is altered by this patch; never block its
   // release on an unrelated legacy-mode preload variation.
   if(filename==='escenas/liga.js'){
    // Preserve the portrait helper exported by this native Poké Arena version.
    if(from.startsWith('import{dexAspecto,ponerRetrato}')){
     body=ensureLeagueSpriteImports(body);
     continue;
    }
    // The native League has changed its init signature, but its PMD
    // portraits still must be preloaded BEFORE create() builds the cards.
    if(from.startsWith('init(datos)')){
     const begin=to.indexOf('preload(){'),end=to.lastIndexOf('create(){');
     if(begin<0||end<=begin||!body.includes('create(){'))
      throw Error('League bootstrap changed beyond safe preload injection');
     if(!body.includes('preload(){'))body=body.replace('create(){',
      to.slice(begin,end)+'create(){');
     continue;
    }
    if(from.startsWith('if(dex!==p.dex)')){
     body=body.replace(/if\([^)]*\)ponerRetrato\(this,img,dex\);/g,
      'ponerRetrato(this,img,dex);');
     continue;
    }
    console.warn('Optional League patch moved:',from.slice(0,70));
    continue;
   }
   // The upstream client occasionally changes the CAMPO renderer's
   // first statement. Apply the SAME Kanto-only wrong-texture guard at
   // the actual method entry, without rewriting native drawing logic.
   if(filename==='luchador.js'&&from.startsWith('actualizarGraficos(dt=0)')){
    const originalEntry='actualizarGraficos(dt=0){';
    if(!body.includes(originalEntry))
     throw Error('Changed Luchador graphics method; refusing unsafe patch');
    const guarded=to.slice(originalEntry.length).split('const r=CAMPO.ovalo')[0];
    if(!guarded||!guarded.includes('this.escena.datos?.torre2'))
     throw Error('Invalid scoped Kanto texture guard');
    body=body.replace(originalEntry,originalEntry+guarded);
    continue;
   }
   if(filename==='ia.js'&&from.startsWith('if(yo.puede')){
    const capability=from.includes('puedeMega')?'puedeMega':'puedeEvolucionar';
    const pattern=new RegExp('if\\s*\\(\\s*yo\\.'+capability+'\\s*&&');
    // 1.4.1 computes both decisions once: const evo=yo.puedeEvolucionar&&...,mega=yo.puedeMega&&...
    const modern=capability==='puedeMega'?'mega=yo.puedeMega&&!this.sinMega&&':'const evo=yo.puedeEvolucionar&&!this.sinMega,';
    if(pattern.test(body))body=body.replace(pattern,
     'if(!yo.escena.datos?.torre2&&yo.'+capability+'&&');
    else if(body.split(modern).length===2)body=body.replace(modern,capability==='puedeMega'?
     'mega=!yo.escena.datos?.torre2&&yo.puedeMega&&!this.sinMega&&':'const evo=!yo.escena.datos?.torre2&&yo.puedeEvolucionar&&!this.sinMega,');
    else console.warn('Native Arena AI has changed its optional '+capability+' branch');
    continue;
   }
   // Public source increased two menu row heights by one pixel in Oct 2026.
   // Accept ONLY this verified, exact native anchor; keep the previous
   // original responsive positioning and all customized game UI unchanged.
   if(filename==='escenas/titulo.js'&&from.startsWith('const DISPOSICION=')){
    const updated=from.replace('paso:27,alto:25','paso:28,alto:26')
     .replace('paso:25,alto:23','paso:26,alto:24');
    if(updated!==from&&body.includes(updated)){
     body=body.replace(updated,to);
     continue;
    }
   }
   // Public menu now stores the optional JOIN label on this.chapaJoin.
   // Drop the same legacy visual decoration; leave fullscreen and inputs intact.
   if(filename==='escenas/titulo.js'&&from.startsWith('const halo=this.add.graphics()')&&to===''){
    const updated=from.replace('const c=this.chapa(', 'const c=this.chapaJoin=this.chapa(');
    if(updated!==from&&body.includes(updated)){body=body.replace(updated,'');continue;}
   }
   // Upstream removed its old freeze damage-reduction rule entirely.
   // With no old rule left, the campaign freeze exemption is unnecessary.
   if(filename==='luchador.js'&&from.startsWith('if(this.est.congelado&&fuente!==this)')&&
      to.startsWith('if(!e.datos?.torre2&&')&&!body.includes('congelaReduce')){
    console.warn('Upstream removed legacy freeze reduction; scoped patch not needed');
    continue;
   }
   // Site original reordered the native ability constructors in October.
   // Add vetted Phaser VFX by catalog key: no native move is reordered,
   // overridden or removed by this compatibility adaptation.
   if(filename==='habilidades.js'&&from.startsWith('const FORMAS={')&&
      to.includes('...TORRE2_FORMS,')){
    body=addTorre2FormsToNativeCatalog(body);
    continue;
   }
   // Later native form inserts are located by semantic key, never by
   // original FORMAS constructor ordering. No approved VFX is replaced.
   if(filename==='habilidades.js'&&
      from.startsWith('torre2_metronome:(l,h,extra)=>TORRE2_FORMS.torre2_metronome(')&&
      to.startsWith('torre2_steelbeam:')){
    const before='torre2_metronome:(l,h,extra)=>TORRE2_FORMS.torre2_metronome(l,h,extra,FORMAS),';
    const steel='torre2_steelbeam:(l,h,extra)=>TORRE2_FORMS.torre2_steelbeam(l,h,extra,chorro),';
    if(!body.includes(before)||!body.includes('const FORMAS={...TORRE2_FORMS,')||
       !body.includes('chorro')||body.includes(steel))
     throw Error('Unknown native Phaser abilities catalog; cannot safely install Steel Beam');
    body=body.replace(before,steel+before);
    continue;
   }
   // Native status callbacks changed in a newer upstream client. The
   // campaign's Gen III status interceptor is already attached above to
   // ponerEstado itself; do not rewrite an unrelated native poison handler.
   if(filename==='luchador.js'&&
      from.startsWith('this.ponerEstado("veneno",v.dur,')&&
      to.includes('v.toxic?"toxic":"veneno"')){
    const pattern=/this\.ponerEstado\(\s*"veneno"\s*,\s*v\.dur\s*,\s*\{[^}]{0,140}\}\s*\)/;
    const match=body.match(pattern);
    if(match){
     body=body.replace(match[0],to);
    }else if(body.includes('applyGen3Status(this,nombre,datos)')&&
             body.includes('ponerEstado(')){
     console.warn('Native poison invocation changed; Kanto Gen3 status interceptor retained');
    }else throw Error('Cannot identify native status interceptor after upstream poison change');
    continue;
   }
   // The native training damage recorder now initializes differently.
   // Keep its original implementation; only ensure Kanto battles have
   // the native damage ledger before the unchanged recorder runs.
   if(filename==='escenas/combate.js'&&
      from.startsWith('anotarEntreno(d){this.registroDano.push(')&&
      to.includes('this.datos?.torre2&&!Array.isArray')){
    const entry='anotarEntreno(d){';
    const updated=body.match(/anotarEntreno\(d(?:,[^)]*)?\)\{/g)||[];
    if(updated.length>1)throw Error('Ambiguous native training recorder; refusing duplicate patch');
    if(!updated.length){
     // The original game removed the old damage ledger callback. This
     // legacy null-array guard is no longer relevant; do not invent a
     // replacement that would overwrite the upstream training engine.
     console.warn('Native anotarEntreno removed; old campaign ledger patch not needed');
     continue;
    }
    const guard='if(this.datos?.torre2&&!Array.isArray(this.registroDano)){this.registroDano=[];this.comboActual=0;this.mejorCombo=0;this.ultimoGolpeEntreno=-Infinity;this.ultimoDano=0;}';
    if(!body.includes(guard))body=body.replace(updated[0],updated[0]+guard);
    continue;
   }
   // The native fighter's speed getter now carries additional modifiers.
   // Wrap only the original base speed sum; never discard native modifiers
   // or apply our movement normalization outside added Kanto species.
   if(filename==='luchador.js'&&from.startsWith('get velBase(){return')&&
      to.includes('synchronizedArenaSpeed(')){
    const begin='get velBase(){',start=body.indexOf(begin);
    const end=start<0?-1:body.indexOf('}',start+begin.length);
    const native='this.forma.vel+(this.mega?this.forma.mega.vel:0)';
    if(start<0||end<0||body.indexOf(begin,start+1)>=0||
       !body.slice(start,start+350).includes(native))
     throw Error('Unrecognized native speed getter: '+body.slice(start,start+250));
    const updated='synchronizedArenaSpeed('+native+
      ',{added:this.def.torre2ArenaAdded===true,kanto151:this.def.torre2Kanto151===true,johto100:this.def.torre2Johto100===true,campaign:!!this.escena.datos?.torre2})';
    body=body.slice(0,start)+body.slice(start).replace(native,updated);
    continue;
   }
   // The original team-selection renderer changed its metadata field
   // names. Retain its updated built-in role/kit fallbacks; only fix the
   // previous exact unguarded expression if it still exists.
   if(filename==='escenas/seleccion.js'&&from==='const R=ROLES[r];'){
    if(body.includes('const R=ROLES[r]'))body=body.replace(
     'const R=ROLES[r]','const R=ROLES[r]??ROLES.MIXTO');
    else console.warn('Native team selection changed role lookup; preserving original');
    continue;
   }
   if(filename==='escenas/seleccion.js'&&
      from.startsWith('const h=p.kit[slot];const ky=')){
    if(body.includes('const h=p.kit[slot]'))
     body=body.replace('const h=p.kit[slot]',
      'const h=p.kit?.[slot]??{nombre:"—",tipo:"NORMAL",coste:0,dano:0}');
    else console.warn('Native team selection changed kit lookup; preserving original');
    continue;
   }
   // October upstream adjusted the fighter's underlying Defense formula.
   // Wrap its ORIGINAL result in the same campaign-only Screech multiplier;
   // never replace its base, Mega, boss or Arena-mode calculations.
   if(filename==='luchador.js'&&
      from.startsWith('get defensa(){return(')&&
      to.includes('torre2Screech')){
    const begin='get defensa(){return';
    const at=body.indexOf(begin),context=at<0?'':body.slice(at,at+420);
    if(at<0||body.indexOf(begin,at+1)>=0||
       !context.includes('this.forma.def')||
       !context.includes('this.jefe?.def')||
       context.includes('torre2Screech'))
     throw Error('Unknown native Defense getter; refusing nonlocal Screech modification: '+context);
    const factor='(this.escena?.datos?.torre2?2/(2+(this.est?.torre2Screech?.stages||0)):1)*';
    body=body.replace(begin,begin+factor);
    continue;
   }
   // The versioned Kanto Pokédex generator below completely rebuilds the
   // portrait cards with setDisplaySize(CEL-4,CEL-4). The older optional
   // exact-image-size patch is redundant after upstream changes its image
   // expression. Never rewrite or remove a changed native portrait.
   if(filename==='escenas/pokedex.js'&&
      from.startsWith('this.add.image(x+1,y+1,\`retrato-')&&
      to.includes('.setDisplaySize(CEL-4,CEL-4)')){
    console.warn('Native Pokédex portrait expression changed; Kanto card generator handles sizing');
    continue;
   }
   // The source app changed its legacy account-login redirect. Offline
   // solo mode already removes ONLINE menu actions from the actual menu
   // and disconnects chat/polling; never overwrite unrelated title logic.
   if(filename==='escenas/titulo.js'&&
      from.startsWith('if(o.menu==="online"&&!red.cuenta')&&
      to==='if(o.menu==="online")return;'){
    if(!body.includes('jugar:[{id:"kanto",txt:"KANTO CAMPAIGN"'))
     throw Error('Offline menu stripping not applied before title guard skip');
    console.warn('Legacy ONLINE-account redirect moved upstream; solo menu remains offline');
    continue;
   }
   // The original selection imports additional native sprite utilities
   // between releases. Append only the four names required by our preload;
   // preserve every upstream import and all original sprite/VFX functions.
   if(filename==='escenas/seleccion.js'&&
      from.startsWith('import{atacarEnMenu,precargarLineas,')&&
      to.includes('cargarPMD,crearAnimsPMD,soloFormas,formasDe')){
    const pattern=/import\{([^}]+)\}from"\.\.\/sprites\.js";/;
    const match=body.match(pattern);
    if(!match||!match[1].includes('atacarEnMenu')||
       !match[1].includes('ponerRetrato'))
     throw Error('Unknown original sprite module import; refusing guessed identifiers');
    const imports=match[1].split(',').map(s=>s.trim()),needed=[
     'cargarPMD','crearAnimsPMD','soloFormas','formasDe'];
    for(const name of needed)if(!imports.includes(name))imports.push(name);
    body=body.replace(match[0],'import{'+imports.join(',')+'}from"../sprites.js";');
    continue;
   }
   // The current title screen has a revised responsive layout. Retain
   // native button spacing and hitboxes; never replace unknown coordinates.
   if(filename==='escenas/titulo.js'&&from.startsWith('const DISPOSICION=')){
    console.warn('Updated native title layout preserved unchanged');
    continue;
   }
   // Optional title sprite heuristics were refactored upstream. The native
   // animation remains authoritative; do not apply outdated source rewrites.
   if(filename==='escenas/titulo.js'&&to.includes('this.anims.exists')&&
      (from.startsWith('return m&&')||from.startsWith('if(!m||'))){
    console.warn('Native title sprite condition retained after upstream refactor');
    continue;
   }
   // Native selection now computes mode-button x positions differently.
   // We already removed VERSUS and kept only VS CPU / TRAINING above.
   // Do not guess new hitbox positions by patching an obsolete literal.
   if(filename==='escenas/seleccion.js'&&
      from==='ANCHO/2-130+i*130,27,m.nombre'&&
      to==='ANCHO/2-67+i*134,27,m.nombre'){
    if(!body.includes('const MODOS=[{id:"cpu",nombre:"VS CPU"},{id:"entreno",nombre:"TRAINING"}];'))
     throw Error('Cannot preserve new native mode positioning without solo-mode filter');
    console.warn('Original selection mode-button positioning changed upstream; native coordinates kept');
    continue;
   }
   // The original HUD moved its optional evolve/mega text branches.
   // Disable only an intact old indicator condition inside Kanto battles.
   // If upstream removed the indicator entirely, nothing needs patching.
   if(filename==='hud.js'&&from.startsWith('else if(l.puede')&&
      to.includes('this.e.datos?.torre2')){
    const ability=from.includes('puedeMega')?'puedeMega':'puedeEvolucionar';
    const condition='l.'+ability+'&&l.humano&&parpadeo';
    if(body.includes(condition))
     body=body.replace(condition,'!this.e.datos?.torre2&&'+condition);
    else if(body.includes(ability))
     // Campaign fight XP and evolution buttons are independently disabled.
     // Preserve a changed native HUD expression instead of guessing its shape.
     console.warn('Changed original HUD '+ability+' expression kept; Kanto combat evolution is separately blocked');
    else console.warn('Original HUD no longer renders '+ability+' indicator');
    continue;
   }
   // Upstream selection portrait initializer has changed its visual chain.
   // Append the same fallback after the ORIGINAL img statement, preserving
   // its native size, origin, colors, frames and input hitboxes.
   if(filename==='escenas/seleccion.js'&&
      from.startsWith('const img=this.add.image(x+2,y+3,')&&
      to.includes('ponerRetrato(this,img,p.dex)')){
    // Current native selection creates the portrait through its own
    // casillaRetrato() helper. It already owns the sprite and fallback;
    // adding a second ponerRetrato would duplicate pixel art or distort
    // a native image. Retain the new original helper unchanged.
    if(body.includes('const{img}=casillaRetrato(this,x,y,TW,p.dex);')){
     console.warn('Native selection casillaRetrato already draws sprite; old image patch not needed');
     continue;
    }
    const key='const img=this.add.image(x+2,y+3,\`retrato-${p.dex}\`)';
    const at=body.indexOf(key),end=at<0?-1:body.indexOf(';',at+key.length);
    if(at<0||end<0||end-at>240)
     throw Error('Native selection portrait initializer changed; refusing to guess placement: '+body.slice(Math.max(0,body.indexOf('const bloqueado=')-330),body.indexOf('const bloqueado=')+200));
    if(!body.slice(end+1,end+155).includes('ponerRetrato(this,img,p.dex)'))
     body=body.slice(0,end+1)+'ponerRetrato(this,img,p.dex);'+body.slice(end+1);
    continue;
   }
   // The native roster filter may evolve without changing the TODOS source.
   // Insert Kanto species BEFORE the current native ROSTER declaration.
   if(filename==='datos.js'&&
      from==='const ROSTER=TODOS.filter(p=>!p.desactivado);'&&
      to.includes('upgradeKantoEvolutionBattleKits')){
    const declarations=body.match(/(?:export\s+)?const\s+ROSTER\s*=\s*[^;]{1,220};/g)||[];
    if(declarations.length!==1||!declarations[0].includes('TODOS'))
     throw Error('Unknown native ROSTER declaration; not injecting species');
    const setup='TODOS.push(...addEarlyKantoSpecies(TODOS));'+
     'TODOS.push(...addAllKantoSpecies(TODOS));'+
     'TODOS.push(...addAllJohtoSpecies(TODOS));'+
     'upgradeKantoEvolutionBattleKits(TODOS);';
    body=body.replace(declarations[0],setup+declarations[0]);
    continue;
   }
   // The upstream client now gives alternate forms their own typing.
   // Preserve that native fallback while changing types ONLY for Kanto.
   if(filename==='luchador.js'&&
      from==='get tipos(){return this.mega&&this.forma.mega.tipos||this.forma.tipos}'&&
      to.includes('gen3Types(types)')){
    const native='get tipos(){return this.mega&&this.forma.mega.tipos||this.alt?.tipos||this.forma.tipos}';
    if(body.split(native).length!==2)
     throw Error('Unknown native alternate-form type getter; refusing unsafe patch');
    body=body.replace(native,
     'get tipos(){const types=this.mega&&this.forma.mega.tipos||this.alt?.tipos||this.forma.tipos;return this.escena.datos?.torre2?gen3Types(types):types}');
    continue;
   }
   // P2 Alpha 0.65.8 adds native exports to config.js. Preserve its
   // original named imports and add ONLY the independent Kanto campaign.
   if(filename==='main.js'&&from.startsWith('import{DEBUG,ANCHO,ALTO,VISTA,PANTALLA,REEL,caso,registrarNombres}')&&
      to.includes('torre2/campanha.js')){
    const matches=body.match(/import\{[^;\n]{1,400}\}from"\.\/config\.js";/g)||[];
    if(matches.length!==1||body.includes('import{Campanha}from"./torre2/campanha.js";'))
     throw Error('Unrecognized public config import or campaign already installed');
    body=body.replace(matches[0],matches[0]+'import{Campanha}from"./torre2/campanha.js";');
    continue;
   }
   // Alpha 0.76.2: re-anchor the same Torre 2 patch on the new native code.
   if(['0.76.2','0.77.3','1.4.1'].includes(captureAlpha)){
    const {adaptAnchor0762}=await import('./torre2-alpha0762-anchors.mjs');
    const ported=adaptAnchor0762(filename,from,to,body);
    if(ported!==null){body=ported;continue;}
   }
   const {recordNativeAdapterMismatch}=await import('./native-adapter-drift.mjs');
   recordNativeAdapterMismatch({
    audit:process.env.TORRE2_UPSTREAM_AUDIT==='1',filename,
    anchor:from,source:body,issues:upstreamUnmatched
   });
   continue;
  }
  body=body.replace(from,to);
 }
 await fs.writeFile(filenameFull,body);
}
if(upstreamUnmatched.length){
 const file=path.resolve('site-capture/native-0713-adapter-drift.json');
 await fs.mkdir(path.dirname(file),{recursive:true});
 await fs.writeFile(file,JSON.stringify({
  candidateSource:clientSource,
  releaseBlocked:true,
  unmatched:upstreamUnmatched
 },null,2)+'\n');
 console.error('NATIVE_ADAPTER_DRIFT',JSON.stringify({
  count:upstreamUnmatched.length,
  files:[...new Set(upstreamUnmatched.map(x=>x.filename))],
  evidence:file
 }));
 throw Error('Upstream adapter drift: '+upstreamUnmatched.length+
  ' incompatible edits; diagnostic report saved; no release permitted');
}

// Finalize the *isolated* preload after all verified native module patches.
// The original title scene explicitly checks textures.exists('ui-portada')
// before touching its background pixels, so this cannot alter battles.
{
 const loader=path.join(dest,clientSource,'escenas/carga.js');
 const source=await fs.readFile(loader,'utf8');
 const patched=omitUnavailableTitleLoad(source,hasVerifiedNativeTitle);
 if(source!==patched)await fs.writeFile(loader,patched);
}

// Original Torre 2 release: make Rayquaza selectable in OUR offline Phaser
// arena and keep Mega's native animation/kit. Never change the upstream site.
// Fail the build if the roster, Mega kit or sprite assets changed or vanished.
const rayquazaRosterFile=path.join(dest,clientSource,'datos.js');
const nativeRoster=await fs.readFile(rayquazaRosterFile,'utf8');
const previewRoster=enableRayquazaForHomologation(nativeRoster);
const spriteManifest=JSON.parse(await fs.readFile(path.join(dest,'assets/pmd/manifest.json'),'utf8'));
for(const spriteFile of rayquazaRequiredSpriteFiles(spriteManifest))
 await fs.access(path.join(dest,'assets/pmd',spriteFile));
await fs.writeFile(rayquazaRosterFile,previewRoster);



console.log('Rayquaza / Mega Rayquaza added to the ORIGINAL Torre 2 arena; required PMD sprite assets verified.');

// Native menus only: install premium pixel borders, maintaining original
// callback/hitbox APIs. Never patch combate/batalla/hud/tactil or skill code.
// Keep approved campaign visuals, saves, sprites and battle behavior intact.
await fs.copyFile('tools/pokearena/torre2-noncombat-pixel-buttons.js',
 path.join(dest,clientSource,'torre2/noncombat-pixel-buttons.js'));
const skinAlpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
for(const scene of ['titulo','seleccion','preparar','pokedex']){
 const filename=path.join(dest,clientSource,'escenas',scene+'.js');
 const before=await fs.readFile(filename,'utf8');
 const after=skinMenuScene(before,scene,skinAlpha);
 if(before===after){
  if(scene==='pokedex'&&['0.71.3','0.76.2','0.77.3','1.4.1'].includes(skinAlpha)){
   console.log('P2_ALPHA0713_NATIVE_POKEDEX_SKIN_PRESERVED');
   continue;
  }
  throw Error('Button skin not installed: '+scene);
 }
 await fs.writeFile(filename,after);
}
console.log('Noncombat buttons applied only to supported native menus; modern Pokédex preserved');

// In source checkout the FRLG module has its namespaced file name; the
// captured Phaser client intentionally installs it with a short basename.
const arenaPolicyPath=path.join(dest,clientSource,'torre2/arena-move-policy.js');
const arenaPolicySource=await fs.readFile(arenaPolicyPath,'utf8');
const sourceImport="from './torre2-frlg-learnsets.js'";
if(!arenaPolicySource.includes(sourceImport))
 throw Error('Arena move source metadata import changed');
await fs.writeFile(arenaPolicyPath,arenaPolicySource.replace(sourceImport,
 "from './frlg-learnsets.js'")
 .replace("from './torre2-arena-approved-121.js'","from './arena-approved-121.js'")
 .replace("from './torre2-arena-native-dodges.js'","from './arena-native-dodges.js'"));

// Our Gen IV/V source imports the long repo filename; the captured
// Phaser folder uses a short basename. Rewrite ONLY the copied source.
const gen45Path=path.join(dest,clientSource,'torre2/gen45-kanto-learnsets.js');
const gen45Source=await fs.readFile(gen45Path,'utf8');
const gen45Import="from './torre2-frlg-learnsets.js'";
if(!gen45Source.includes(gen45Import))
 throw Error('Gen4/Gen5 source learnset import changed');
await fs.writeFile(gen45Path,gen45Source.replace(gen45Import,
 "from './frlg-learnsets.js'"));

// Independent, reversible Arena-only rules: never modify the original
// source-client files or the Kanto campaign's per-level battle loadouts.
const fighterPath=path.join(dest,clientSource,'luchador.js');
const fighterCode=await fs.readFile(fighterPath,'utf8');
if(!fighterCode.includes('class Luchador')||!fighterCode.includes('kitActual('))
 throw Error('Upstream Arena fighter incompatible with isolated move policy');
// Regression: Dodrio can remain at fractional HP (e.g. 0.4) after the
// final native poison tick. The HUD rounds that to an empty health bar,
// but recibir() does not call morir() unless HP is exactly <= 0.
// Resolve only sub-1 residual POISON HP on our added Arena species.
// Never change ordinary hits, poison potency, native client Pokémon,
// training immortality, campaign, approved VFX, or the K.O. callback.
const nativePoisonHit='this.hp=Math.max(this.inmortal?1:0,this.hp-d);';
if(fighterCode.split(nativePoisonHit).length!==2)
 throw Error('Upstream Arena poison HP path changed');
// Native HP regeneration can also start during the first 1.5s of a newly
// applied poison (before its first damaging tick sets ultimoDano).
// Don't let that small heal make the final poison tick non-lethal.
// Scope to Torre2-added Arena species and the active poison status only.
const {patchNativePoisonRegen}=await import('./torre2-native-poison-regen-0713.mjs');
const poisonHpFixed=fighterCode.replace(nativePoisonHit,
 nativePoisonHit+'if(!this.inmortal&&this.def?.torre2ArenaAdded===true&&!this.escena.datos?.torre2&&g.puro&&g.tick&&g.tipo==="POISON"&&this.hp>0&&this.hp<1)this.hp=0;');
const poisonAlpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
await fs.writeFile(fighterPath,patchNativePoisonRegen(poisonHpFixed,poisonAlpha));
await fs.appendFile(fighterPath,
 '\nimport{ROSTER as __torre2ArenaRoster}from"./datos.js";'+
 'import{installArenaMovePolicy}from"./torre2/arena-move-policy.js";'+
 'import{TEST_LIBRARY as __torre2ArenaApprovedLibrary}from"./torre2/move-pool.js";'+
 'installArenaMovePolicy(Luchador,__torre2ArenaRoster,__torre2ArenaApprovedLibrary);\n'+
 'import{installSpeedDeoxysUltimateDash}from"./torre2/deoxys-speed-dash.js";'+
 'installSpeedDeoxysUltimateDash(Luchador);\n');

// Optional OFF-by-default solo AUTO toggle: use the original CPU brain
// only for the real player's existing controller, never touching save data,
// attack timings, approved VFX, online matches or PvP.
// 1.4.1: Survivors is a fully local native minigame (no network calls); the
// owner asked for it. Offer it in PLAY and return there instead of the
// removed online "eventos" menu.
{
 const tf=path.join(dest,clientSource,'escenas/titulo.js');
 let t=await fs.readFile(tf,'utf8');
 if(t.includes('abrirSurvivors(){')){
  const a='{id:"arena",txt:"ARENA",escena:"preparar",ico:"espadas"},';
  const v='volver:{menu:"eventos",local:true}';
  if(t.split(a).length!==2||t.split(v).length!==2)throw new Error('Survivors offline anchors not found exactly once');
  t=t.replace(a,a+'{id:"survivors",txt:"SURVIVORS",ico:"llama"},').replace(v,'volver:{menu:"jugar",local:true}');
  await fs.writeFile(tf,t);
  console.log('T2_141_SURVIVORS_OFFLINE');
 }
}
for(const [filename,klass] of [['escenas/combate.js','Combate'],['escenas/batalla.js','Batalla']]){
 const entry=path.join(dest,clientSource,filename),text=await fs.readFile(entry,'utf8');
 if(!text.includes('class '+klass+' extends ')||!text.includes('create(){')||
    !text.includes('import{IA')||!text.includes('this.controles'))
  throw Error('Auto battle requires recognized native scene '+filename);
 await fs.appendFile(entry,
  '\nimport{bindAutoBattleToScene}from"../torre2/auto-battle.js";'+
  'bindAutoBattleToScene('+klass+',IA);\n');
}

// Legacy Kanto grid pagination is incompatible with the Alpha 0.71.3
// responsive National Dex. Preserve that native layout, form tabs and
// Pokédex data; retain the preapproved legacy pagination only for older
// verified releases. Never modify published Pages from this diagnostic.
const {unblockLocalBattleStarts}=await import('./torre2-local-battle-start-0713.mjs');
const {fixNativeBattleIds0713}=await import('./torre2-combat-ids-fix-0713.mjs');
const {setNativeStoneEdgeCooldown0713}=await import('./torre2-stone-edge-0713.mjs');
const modVersion=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
const localSelection=path.join(dest,clientSource,'escenas/seleccion.js');
const selectionBefore=await fs.readFile(localSelection,'utf8');
await fs.writeFile(localSelection,unblockLocalBattleStarts(selectionBefore,modVersion));
const combatPreload=path.join(dest,clientSource,'escenas/combate.js');
const oldCombat=await fs.readFile(combatPreload,'utf8');
await fs.writeFile(combatPreload,fixNativeBattleIds0713(oldCombat,modVersion));
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(modVersion))console.log('T2_COMBAT_PRELOAD_EEVEE_IDS_REFERENCE_FIXED');
const sourceDatos=path.join(dest,clientSource,'datos.js');
const nativeDataSource=await fs.readFile(sourceDatos,'utf8');
await fs.writeFile(sourceDatos,setNativeStoneEdgeCooldown0713(nativeDataSource,modVersion,3.5));
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(modVersion))console.log('T2_LOCAL_ARENA_LEAGUE_BATTLE_STARTS_AND_STONE_EDGE_3_5S');
const {paginateKantoPokedexSource}=await import('./torre2-pokedex-pages.mjs');
const {guardNativePokedexPagination}=await import('./torre2-pokedex-final-gate-0713.mjs');
const pokedexPath=path.join(dest,clientSource,'escenas/pokedex.js');
const paginationAlpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
const {paginateModernPokedex0713}=await import('./torre2-pokedex-page-0713.mjs');
const originalDexPage=await fs.readFile(pokedexPath,'utf8');
const verifiedDexPage=guardNativePokedexPagination(
 originalDexPage,paginationAlpha,paginateKantoPokedexSource);
const {loadModernPokedexPage0713}=await import('./torre2-pokedex-load-0713.mjs');
const {labelModernPokedexRoles}=await import('./torre2-pokedex-roles-0713.mjs');
const paginatedPokedex=labelModernPokedexRoles(
 loadModernPokedexPage0713(
  paginateModernPokedex0713(verifiedDexPage,paginationAlpha),paginationAlpha),
 paginationAlpha);
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(paginationAlpha))console.log('P2_ALPHA0713_NATIVE_POKEDEX_25_CARD_PAGES');
// Display-only adapter for native incomplete kits, including Ho-Oh,
// Crobat and Steelix; do NOT alter a single original P2 combat slot.
const safeSparsePokedex=`
const __pt2OriginalPokedexMovimientos=Pokedex.prototype.movimientos;
Pokedex.prototype.movimientos=function(...args){
 const kit=this.etapas?.[this.etapa]?.kit||{},slots=["lmb","rmb","q","e","esp"];
 if(!slots.some(slot=>!kit[slot]?.nombre||!kit[slot]?.forma))
  return __pt2OriginalPokedexMovimientos.apply(this,args);
 // The P2 renderer assumes every slot exists. For sparse kits (Unown,
 // Ho-Oh, Wobbuffet...) render a Pokédex-only readout; no battle mutation.
 const group=this.movs||(this.movs=this.add.container(0,0).setDepth(160));
 group.removeAll(true);
 const labels=["ATK","HAB 2","HAB 3","ULT","ESQUIVA"];
 const scaleX=Number(group.scaleX)||1,scaleY=Number(group.scaleY)||1;
 for(let i=0;i<slots.length;i++){
  const h=kit[slots[i]],valid=!!(h?.nombre&&h?.forma);
  const line=this.add.text((345-(Number(group.x)||0))/scaleX,
   (165+i*27-(Number(group.y)||0))/scaleY,
   labels[i]+": "+(valid?h.nombre:"SEM GOLPE"),{
    fontFamily:"Pixelify Sans,monospace",fontSize:"11px",
    color:valid?"#e2f2ff":"#91a6b9",
    stroke:"#081a2a",strokeThickness:2
   }).setOrigin(0,.5);
  group.add(line);
 }
};
`;
const {installIndividualPokedex0713}=await import('./torre2-pokedex-individual-0713.mjs');
const individualPokedex=installIndividualPokedex0713(
 paginatedPokedex,paginationAlpha);
const {restoreFamiliesAndMissingSprites0713}=await import('./torre2-pokedex-family-restore-0713.mjs');
const familyPokedex=restoreFamiliesAndMissingSprites0713(individualPokedex,paginationAlpha);
await fs.writeFile(pokedexPath,familyPokedex+safeSparsePokedex);
const pokedexParse=(await import('node:child_process')).spawnSync(
 process.execPath,['--check',pokedexPath],{encoding:'utf8'});
if(pokedexParse.status!==0)
 throw Error('Compiled Pokédex has invalid JavaScript syntax: '+pokedexParse.stderr);
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(paginationAlpha))
 console.log('T2_EVOLUTION_FAMILIES_RESTORED_AND_DIRECT_LOOSE_SPRITES');
if(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(paginationAlpha))
 console.log('P2_ALPHA0713_POKEDEX_INDIVIDUAL_SPECIES_AND_JOHTO_PRELOAD');

// The base client already ships the five Greninja styles for Froakie,
// Frogadier and Greninja. Use the ORIGINAL sprites, metadata and red aura;
// expose them in the independent local Arena without modifying upstream.
const {installGreninjaVariants}=await import('./torre2-greninja-variants.mjs');
const greninjaVariants=await installGreninjaVariants(dest,clientSource);
console.log('Native Greninja 5-skin reuse:',JSON.stringify(greninjaVariants));

// Apply OFFLINE-only unlock AFTER native Greninja's own source compatibility
// checks; the installer must inspect the unmodified upstream lock expression.
// Rayquaza and the 100 Johto species must be selectable in OUR offline
// Arena/Training/VS only. Keep native kits untouched; leave ranked unchanged.
const johtoSelectionPath=path.join(dest,clientSource,'escenas/seleccion.js');
const johtoSelection=await fs.readFile(johtoSelectionPath,'utf8');
// Source versions can legitimately add new permissions to the OFFLINE
// selection rule. Preserve the full ORIGINAL rule as fallback; only override
// with an affirmative offline allow for Johto and Rayquaza. Fail closed on
// unrecognized or ambiguous upstream source.
const candidates=[...johtoSelection.matchAll(/const bloqueado=([^;\n]{40,500});/g)];
// 1.4.1: the lock lives in cerrado(id) and the selection adapter already
// opened the whole offline roster (ranked/challenge locks kept).
const offline141=johtoSelection.includes('this.modo==="ranked"?!desbloqueadoRanked(id):false}');
if(offline141)console.log('T2_141_OFFLINE_ROSTER_ALREADY_OPEN');
else if(candidates.length!==1||
   !candidates[0][1].includes('desbloqueado')||
   !candidates[0][1].includes('ranked')){
 const i=johtoSelection.indexOf('bloqueado=');
 throw Error('Unrecognized upstream native selection locking rule: '+
  johtoSelection.slice(Math.max(0,i-110),i+540));
}
const originalExpression=candidates[0]?.[1]??"";
const protectedLock='const __torre2Offline=["cpu","entreno","versus"].includes(this.modo);'+
 'const __torre2IsJohto=f=>{const n=Number(f?.dex);return Number.isInteger(n)&&n>=152&&n<=251};'+
 'const __torre2Solo=__torre2Offline&&(p.id==="rayquaza"||__torre2IsJohto(p)||'+
 'p.evoluciones?.some(__torre2IsJohto)||p.torre2Johto100===true);'+
 'const bloqueado=__torre2Solo?false:('+originalExpression+');';
if(!offline141)await fs.writeFile(johtoSelectionPath,
 johtoSelection.replace(candidates[0][0],protectedLock));

// Avoid stale attack VFX on mobile browsers and GitHub Pages caching.
// Previously all revisions imported exactly the same /src-8d89349697/*.js
// URL: a ?v= query added to /arena2d/ never invalidated those modules.
// Fingerprint the FINAL patched JS and place that entire original Phaser
// module tree under a fresh, content-addressed src-xxxxxxxxxx directory.
// Johto Lab adds a seventh button to PLAY. The native upstream title
// layout can change independently of the older premium-menu patch, so fit
// this one submenu AFTER all other source rewrites and before fingerprinting.
// Reject unknown geometries instead of letting a hidden, unclickable button
// through Pages. All other scenes and the battle HUD are untouched.
{
 const titleFile=path.join(dest,clientSource,'escenas/titulo.js');
 const nativeTitle=await fs.readFile(titleFile,'utf8');
 const {fitJohtoLabTitleMenu}=await import('./torre2-native-title-0713.mjs');
 const alpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
 const {source:adjusted,labIncluded}=fitJohtoLabTitleMenu(nativeTitle,alpha);
 if(adjusted!==nativeTitle)await fs.writeFile(titleFile,adjusted);
 console.log(labIncluded
  ?'MEWTWO LAB seven-button PLAY layout validated'
  :'P2_ALPHA0713_NATIVE_MENU_NO_UNSUPPORTED_JOHTO_LAB');
}

// The original client formerly had a poser() beside the logo. Its new
// 2026 design switched to ponerFondo() and removed that method entirely.
// Keep BOTH native source layouts supported: update the old poser when
// present, or ADD a standalone native PMD Sprite decoration to the new
// title. This is not a fake canvas overlay; real Idle/Attack animations,
// exact original x=110/530 positions, and original PMD resources only.
{
 const file=path.join(dest,clientSource,'escenas/titulo.js');
 let source=await fs.readFile(file,'utf8');
 const original="posar(){const finales=ROSTER.map(p=>p.evoluciones?.at(-1)??p).filter(f=>{const m=this.manifiesto[f.dex];return m&&this.anims.exists(`${f.dex}-Idle-2`)&&(m.feet??5)-(m.head??-16)<=36});Phaser.Utils.Array.Shuffle(finales);";
 const oldReplacement="posar(){const elegible=f=>{const m=this.manifiesto[f.dex];return m&&this.textures.exists(`pmd-${f.dex}-Idle`)&&this.anims.exists(`${f.dex}-Idle-2`)&&(m.feet??5)-(m.head??-16)<=36};const finales=ROSTER.map(p=>p.evoluciones?.at(-1)??p).filter(elegible);if(finales.length<2){const vistos=new Set(finales.map(f=>f.dex));for(const f of ROSTER.flatMap(p=>[p,...(p.evoluciones??[])])){if(vistos.has(f.dex)||!elegible(f))continue;finales.push(f);vistos.add(f.dex);if(finales.length>=12)break;}}Phaser.Utils.Array.Shuffle(finales);";
 const currentClass='class Titulo extends Phaser.Scene{constructor(){super("titulo")}';
 const currentInit='this.manifiesto=this.registry.get("manifiesto");fondoMenu(this);this.ponerFondo();';
 const modernMethod="torre2Posar(){const elegible=f=>{const m=this.manifiesto[f.dex];return m&&this.textures.exists(`pmd-${f.dex}-Idle`)&&this.anims.exists(`${f.dex}-Idle-2`)&&(m.feet??5)-(m.head??-16)<=36};const finales=ROSTER.map(p=>p.evoluciones?.at(-1)??p).filter(elegible);const vistos=new Set(finales.map(f=>f.dex));if(finales.length<2){for(const f of ROSTER.flatMap(p=>[p,...(p.evoluciones??[])])){if(vistos.has(f.dex)||!elegible(f))continue;finales.push(f);vistos.add(f.dex);if(finales.length>=12)break;}}Phaser.Utils.Array.Shuffle(finales);[[110,2],[530,6]].forEach(([x,fila],i)=>{const f=finales[i];if(!f)return;const m=this.manifiesto[f.dex],zoom=2,suelo=114+BAJA;const sombra=this.add.graphics().setDepth(5.15);sombra.fillStyle(0,.35);sombra.fillEllipse(x,suelo,46,10);const spr=this.add.sprite(x,suelo-(m.feet??5)*zoom,`pmd-${f.dex}-Idle`).setScale(zoom).setDepth(5.25).play(`${f.dex}-Idle-${fila}`);this.time.addEvent({delay:3200+i*1600,loop:true,callback:()=>spr.active&&atacarEnMenu(this,spr,f.dex,fila)})})}";
 if(source.includes(original)){
  source=source.replace(original,oldReplacement);
  console.log('Torre2 title restored original native PMD logo mascots');
 }else if(source.includes(currentClass)&&source.includes(currentInit)&&!source.includes('posar(){')){
  source=source.replace(currentClass,currentClass+modernMethod);
  source=source.replace(currentInit,currentInit+'this.torre2Posar();');
  if(!source.includes('import{atacarEnMenu}from"../sprites.js";'))
   source='import{atacarEnMenu}from"../sprites.js";'+source;
  console.log('Torre2 title 2026 native PMD mascots restored beside logo');
 }else{
  throw Error('Unknown native title structure; cannot safely restore original Pokémon');
 }
 await fs.writeFile(file,source);
}
// Apply UI-only release adjustments after every native title/Pokédex patch.
// Removing CUSTOMIZE does not alter SETTINGS, PLAY or battle controls.
{
 const titleFile=path.join(dest,clientSource,'escenas/titulo.js');
 const before=await fs.readFile(titleFile,'utf8');
 const after=removeCustomizeTitleOption(before);
 await fs.writeFile(titleFile,after);
 console.log('Native title CUSTOMIZE tile:',after===before?'not present':'removed');
 const dexFile=path.join(dest,clientSource,'escenas/pokedex.js');
 const dex=await fs.readFile(dexFile,'utf8');
 const dexAlpha=JSON.parse(await fs.readFile(path.join(dest,'version.json'),'utf8')).officialAlpha;
 const {modernPokedexOrLegacy}=await import('./torre2-pokedex-final-gate-0713.mjs');
 const finalDex=modernPokedexOrLegacy(dex,dexAlpha,
  source=>restoreNativePokedexFamilies(preloadPokedexOnePage(source)));
 if(finalDex!==dex)await fs.writeFile(dexFile,finalDex);
 console.log(['0.71.3','0.76.2','0.77.3','1.4.1'].includes(dexAlpha)
  ?'Alpha 0.71.3: native responsive Pokedex preserved; obsolete legacy family-grid rewrite omitted'
  :'Legacy National Dex family pages and lazy portrait preload restored');
}
const vfxFingerprint=createHash('sha256');
vfxFingerprint.update(await fs.readFile('reference-assets/scenic-v2/trees-green.png'));
// External campaign art must also invalidate the published module directory.
for(const file of ['torre2-premium-art.js','torre2-trainer-cards.js','torre2-city-scenery.js'])
 vfxFingerprint.update(await fs.readFile('tools/pokearena/'+file));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-campaign-art.js'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-campaign-scene.js'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-pixel-sheets.mjs'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-pixelfx-sheets.mjs'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-johto-signatures.mjs'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-johto-first-four-sheets.mjs'));
vfxFingerprint.update(await fs.readFile('tools/pokearena/torre2-johto-four-native.js'));
vfxFingerprint.update(await fs.readFile(
 path.join(dest,'assets/torre2/johto-pixelfx/manifest.json')));

for(const filename of [
 'escenas/seleccion.js','escenas/preparar.js','torre2/combat-boundary.js','torre2/gen3-types.js','torre2/gen3-status.js','torre2/trainer-items.js','torre2/trainer-strategy.js','torre2/campaign-core.js',
 'main.js','habilidades.js','luchador.js','datos.js','aspectos.js','torre2/arena-tempo.js','escenas/titulo.js','escenas/pokedex.js','escenas/carga.js',
 'torre2/next-specific-fx.js','torre2/adapted-moves-fx.js','torre2/early-route-fx.js','torre2/prebrock-damage-fx.js','torre2/finale13.js','torre2/torre2-finale13-catalog.js','torre2/clash-fx.js','torre2/steel-fx.js','torre2/signature-fx.js','torre2/johto-lab-catalog.js','torre2/johto-lab-scene.js','torre2/johto-lab-runtime.js','torre2/torre2-johto-four-native.js','torre2/johto-lab-pixelart.js','torre2/johto-lab-combat.js','torre2/torre2-johto-lab-cooldown.js','torre2/torre2-johto-motion.js','torre2/torre2-johto-gen3-research.js','torre2/torre2-johto-gen3-mechanics.js','torre2/torre2-johto-pixelfx-catalog.js','torre2/torre2-johto-pixelfx-runtime.js',
 'escenas/combate.js','escenas/batalla.js','torre2/auto-battle.js',
 'torre2/arena-move-policy.js','torre2/deoxys-speed-dash.js',
 'torre2/arena-approved-121.js','torre2/arena-native-dodges.js',
 'torre2/move-pool.js','torre2/gen45-kanto-learnsets.js','torre2/stab-tm-mastery.js','torre2/kanto-intro-moves.js','torre2/early-kanto-species.js','torre2/all-kanto-species.js','torre2/campanha.js','torre2/versus-intro.js','torre2/battle-path.js',
 'torre2/hall-of-fame.js','torre2/party-battle.js','torre2/weather.js','torre2/weather-pixels.js','torre2/rematch-policy.js','torre2/laboratory.js','torre2/training.js','torre2/training-input.js','torre2/campaign-map-unified.js','torre2/level-balance.js',
 'torre2/campaign-art.js','torre2/cc0-overworld.js','torre2/frlg-location.js','torre2/frlg-npc.js','torre2/kanto-hotspots.js','torre2/frlg-interiors.js','torre2/frlg-available.js','torre2/kanto-regions.js','torre2/kanto-tiles.js','torre2/kanto-levels.js','torre2/kanto-world-map.js','torre2/capture-mechanics.js','torre2/capture-arena.js','torre2/ball-sprites.js','torre2/ball-choreography.js','torre2/campaign-sprites.js','torre2/kanto-signatures-fx.js'
])vfxFingerprint.update(await fs.readFile(path.join(dest,clientSource,filename)));
for(const name of (await fs.readdir('tools/pokearena/batch24')).sort())
 vfxFingerprint.update(await fs.readFile(path.join(dest,clientSource,'torre2/batch24',name)));
for(const name of (await fs.readdir('tools/pokearena/surge3')).sort())
 vfxFingerprint.update(await fs.readFile(path.join(dest,clientSource,'torre2/surge3',name)));
const versionedSource='src-'+vfxFingerprint.digest('hex').slice(0,10);
if(versionedSource===clientSource)throw Error('VFX fingerprint collides with upstream dir');
const finalHTML=await fs.readFile(index,'utf8');
const oldModule='src="'+clientSource+'/main.js"';
if(!finalHTML.includes(oldModule))
 throw Error('Main Phaser module URL not found for cache-busted revision');
// A GitHub Pages deploy can finish while a mobile WebView keeps the old
// /arena2d/index.html. The JS tree is content-addressed; also make the
// HTML independently verify the latest published version once per load.
const freshnessGuard=`<script>
(function(){
 const shown=document.querySelector('meta[name="pokemon-torre-build"]')?.content;
 if(!shown||location.protocol==='file:')return;
 const check='version.json?refresh='+encodeURIComponent(shown)+'-'+Date.now();
 fetch(check,{cache:'no-store',credentials:'omit'})
  .then(r=>r.ok?r.json():null)
  .then(v=>{
   const latest=v&&v.modules;
   if(!/^src-[a-f0-9]{10}$/.test(latest||'')||latest===shown)return;
   const url=new URL(location.href);
   const key='torre2-release';
   if(url.searchParams.get(key)===latest)return;
   url.searchParams.set(key,latest);
   // Changing URL ensures the stale HTML and all ESM imports get
   // a genuinely new CDN cache key; never change campaign saves.
   location.replace(url.toString());
  }).catch(()=>{});
})();
</script>`;
const stampedHTML=finalHTML.replace(oldModule,
 'src="'+versionedSource+'/main.js"')
 .replace('</head>',
 '<meta name="pokemon-torre-build" content="'+versionedSource+'">\n'+freshnessGuard+'\n</head>');
await fs.writeFile(index,stampedHTML);
await fs.rename(path.join(dest,clientSource),path.join(dest,versionedSource));
console.log('Versioned Phaser modules for mobile cache:',versionedSource);

const raw=JSON.parse(await fs.readFile('site-capture/CAPTURE-REPORT.json','utf8'));
await fs.writeFile(path.join(dest,'version.json'),JSON.stringify({
 src:raw.sourceVersions?.selected||null,modules:versionedSource,
 pixelFXVersion:versionedSource,localMirror:true
}));
await fs.writeFile(path.join(dest,'capture-provenance.json'),JSON.stringify({
 source:raw.source,files:raw.totalFiles,version:raw.sourceVersions?.selected,
 originalCatalog:raw.sourceCatalog,capturedAt:raw.completed,personalUse:true,
 notice:'Source client reproduction in Phaser: standalone training/lobby only. Pokémon Torre 1 Kanto campaign integration pending.'
},null,2));
console.log('Isolated Phaser site client ready:',dest);
