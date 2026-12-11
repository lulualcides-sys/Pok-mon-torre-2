/* Alpha 0.76.2 / 0.77.3 equivalents for Torre 2 native patches written against 0.71.3.
 * Each entry maps the exact 0.71.3 anchor to the exact 0.76.2 native code and
 * returns the patched body, or null when the 0.76.2 code is not the expected
 * one (the caller then records adapter drift and blocks the release).
 * Native kits, slots and VFX stay untouched: only the same Torre 2 wrappers
 * are re-anchored.
 */
const once=(body,from,to)=>body.split(from).length===2?body.replace(from,to):null;

const ADAPTERS={
 // Boot preload: 0.76.2 loads no animations at boot (nombres=[]). Keep the
 // approved Torre 2 boot set (starters, Pichu line, 12 finals) with Idle/Walk
 // so title and first selection cards are animated, as on 0.71.3.
 'escenas/carga.js\nconst nombres=soloEstos?null:BASICAS;cargarPMD(this,usados,nombres);':(body,to)=>{
  const withImport=once(body,'import{cargarPMD,crearAnimsPMD,formasDe,soloFormas}from"../sprites.js"',
   'import{cargarPMD,crearAnimsPMD,formasDe,soloFormas,BASICAS}from"../sprites.js"');
  return withImport&&once(withImport,'const nombres=soloEstos?null:[];cargarPMD(this,usados,nombres);',to);
 },
 // kitActual: 0.76.2 adds this.fx (skin effects) next to this.aspecto.
 'luchador.js\nreturn this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit':(body,to)=>{
  const oldTail='(this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit)';
  if(!to.endsWith(oldTail))return null;
  return once(body,'return this.fx||this.aspecto?vfx.kitAspecto(kit,this.fx??this.aspecto):kit',
   to.slice(0,-oldTail.length)+'(this.fx||this.aspecto?vfx.kitAspecto(kit,this.fx??this.aspecto):kit)');
 },
 // Kit layering: 0.76.2 switched to reduce() with `sustituye`. Keep that
 // native merge, but still enumerate slots that exist only in layers.
 'luchador.js\nObject.entries(this.def.kit).map(([k,v])=>[k,Object.assign({},v,...capas.map(c=>c[k]??{}))])':body=>
  once(body,
   'Object.entries(this.def.kit).map(([k,v])=>[k,capas.reduce((a,c)=>c[k]?.sustituye?{...c[k]}:Object.assign(a,c[k]??{}),{...v})])',
   '[...new Set([...Object.keys(this.def.kit),...capas.flatMap(c=>Object.keys(c))])].map(k=>[k,capas.reduce((a,c)=>c[k]?.sustituye?{...c[k]}:Object.assign(a,c[k]??{}),{...(this.def.kit[k]??{})})])'),
 // 1.4.1: PLAY submenu starts with the LEAGUE group ("ligas"). The Kanto
 // campaign entry goes first, exactly as before.
 'escenas/titulo.js\njugar:[{id:"liga",txt:"LEAGUE"':body=>
  once(body,'jugar:[{id:"ligas",txt:"LEAGUE"','jugar:[{id:"kanto",txt:"KANTO CAMPAIGN",escena:"campanha",ico:"pokeball"},{id:"ligas",txt:"LEAGUE"'),
};
// ---- Poké Arena 2D 1.4.1 (owner HAR 2026-12-11): tried when the 0.76.2 form is absent ----
const ADAPTERS_141={
 // etapaDe: 1.4.1 resolves branched evolutions first (ramaPorEtapa). Keep it
 // and add the same Torre 2 guard for missing stages/stats.
 'datos.js\nfunction etapaDe(def,i){if(!i)return def;const e=def.evoluciones[i-1];return{...e,tipos:e.tipos??def.tipos,regen:e.regen??def.regen}}':(body,to)=>
  once(body,'function etapaDe(def,i){if(!i)return def;if(def.ramas&&def.rama==null)({def,etapa:i}=ramaPorEtapa(def,i));const e=def.evoluciones[i-1];return{...e,tipos:e.tipos??def.tipos,regen:e.regen??def.regen}}',
   to.replace('function etapaDe(def,i){if(!i)return def;','function etapaDe(def,i){if(!i)return def;if(def.ramas&&def.rama==null)({def,etapa:i}=ramaPorEtapa(def,i));')),
 // kitActual: 1.4.1 also applies vfx.kitFx when no skin is active.
 'luchador.js\nreturn this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit':(body,to)=>{
  const oldTail='(this.aspecto?vfx.kitAspecto(kit,this.aspecto):kit)';
  if(!to.endsWith(oldTail))return null;
  return once(body,'return conAspecto!==kit?conAspecto:vfx.kitFx(kit)',
   to.slice(0,-oldTail.length)+'(conAspecto!==kit?conAspecto:vfx.kitFx(kit))');
 },
 'main.js\nscene:[Carga,Titulo,Seleccion,Combate,Batalla,Reel,Preparar,':body=>
  once(body,'scene:[Carga,Titulo,Seleccion,Combate,Batalla,Survivors,Reel,Preparar,','scene:[Carga,Campanha,Titulo,Seleccion,Combate,Batalla,Survivors,Reel,Preparar,'),
 'main.js\nscene:[Carga,Campanha,Titulo,Seleccion,Combate,Batalla,Reel,Preparar,':body=>
  once(body,'scene:[Carga,Campanha,Titulo,Seleccion,Combate,Batalla,Survivors,Reel,Preparar,','scene:[Carga,Campanha,Titulo,Seleccion,JohtoLab,Combate,Batalla,Survivors,Reel,Preparar,'),
 // Eevee evolution sprites for native (non Torre 2) fights; 1.4.1 also releases fishing sprites.
 'escenas/combate.js\nsoltarPMD(this,m,dexs);':body=>
  once(body,'soltarPMD(this,m,new Set([...dexs,...Object.keys(peces)]));',
   'if(!d.torre2&&d.modo!=="online"&&[d.p1,d.p2,...(js??[]).flatMap(j=>j.lista??[j.id]),...(d.equipos?d.equipos.flat():[])].includes("eevee"))for(const dex of ["0196","0197"])if(m[dex])dexs.add(dex);soltarPMD(this,m,new Set([...dexs,...Object.keys(peces)]));'),
 // No Mega Evolution inside the Torre 2 campaign (1.4.1 adds the bloq.e check).
 'luchador.js\nif(intento?.mega&&!aturdido&&!this.dash&&!this.accion?.bloquea)':body=>
  once(body,'if(intento?.mega&&!aturdido&&!this.dash&&!this.accion?.bloquea&&!this.bloq?.e)',
   'if(!this.escena.datos?.torre2&&intento?.mega&&!aturdido&&!this.dash&&!this.accion?.bloquea&&!this.bloq?.e)'),
 // Campaign HP scaling wraps the 1.4.1 native formula (item mods and Eviolite kept).
 'luchador.js\nget hpMax(){return this.jefe?.vidaFija??Math.round(this.forma.hp*REGLAS.vidaGlobal*(this.jefe?.vida??1))}':body=>
  once(body,'get hpMax(){return this.jefe?.vidaFija??Math.round(this.forma.hp*REGLAS.vidaGlobal*(this.jefe?.vida??1)*(this.mods?.hp??1)*this.evio)}',
   'get hpMax(){const base=this.jefe?.vidaFija??Math.round(this.forma.hp*REGLAS.vidaGlobal*(this.jefe?.vida??1)*(this.mods?.hp??1)*this.evio);return this.escena.datos?.torre2?torre2ScaledHp(base,torre2FighterLevel(this)):base}'),
};

// Patches made obsolete by native 0.76.2 code. Each one requires positive
// evidence that the native replacement is present.
const OBSOLETE={
 // 0.76.2 preparar.js uses pedirBasicas() with de-duplication and a
 // refresh callback, which is what the Torre 2 preview queue added.
 'escenas/preparar.js':body=>body.includes('if(pedirBasicas(this,[p.dex,dex,...formasDe([pl.id],[aspecto])],()=>{if(this.scene.isActive()){t.mostrado=null;this.refrescar()}})){'),
};

// Alpha 0.77.3: native imports that only gained extra names. The Torre 2
// patch appends its own imports after the native one, so keep the native
// import exactly as it is and append the same Torre 2 text after it.
const GROWN_IMPORTS={
 'luchador.js\nimport{CAMPO,COLOR,RADIO,limitarCampo}from"./config.js";':
  'import{CAMPO,COLOR,RADIO,limitarCampo,estiloFuente}from"./config.js";',
};

export function adaptAnchor0762(filename,from,to,body){
 const adapter=ADAPTERS[filename+'\n'+from];
 if(adapter){const r=adapter(body,to);if(r!==null)return r}
 const a141=ADAPTERS_141[filename+'\n'+from];
 if(a141)return a141(body,to);
 if(adapter)return null;
 const grown=GROWN_IMPORTS[filename+'\n'+from];
 if(grown&&to.startsWith(from))return once(body,grown,grown+to.slice(from.length));
 const obsolete=OBSOLETE[filename];
 if(obsolete&&from.startsWith('if(dex!==p.dex&&!this.anims.exists(`${dex}-Idle-0`)){precargarLineas(')&&obsolete(body))
  return body;
 return null;
}
