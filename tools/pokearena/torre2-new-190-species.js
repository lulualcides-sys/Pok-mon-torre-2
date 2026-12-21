/* Poké Arena 2D 1.9.0 additions as ADDITIVE Torre 2 species (owner request
 * 2026-12-21: "só os golpes novos e os Pokémon novos"). Same rules as the
 * Johto 100: original P2 fighters are never touched; a species that the native
 * roster already owns (by id or dex) is skipped; kits use ONLY executable
 * library moves legal in the row's PokeAPI learnset (no invented moves, no
 * Hyper Beam fallback, empty slots stay empty). Sprites: SpriteCollab (build time).
 */
import {NEW_190_ROWS} from "./new-190-data.js";
import {johtoMoveLibrary,johto100Kit} from "./johto-100-species.js";
const canon=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
 .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
// PMD/SpriteCollab form keys: Galarian Meowth is form 0002 of #0052.
const FORM_DEX=Object.freeze({"meowth-galar":"0052-0002"});
export const dexKey=p=>FORM_DEX[p[1]]||String(p[0]).padStart(4,"0");
const byNumber=new Map(NEW_190_ROWS.map(p=>[p[0],p]));
const children=new Map();
for(const p of NEW_190_ROWS){
 if(!p[9]||!byNumber.has(p[9]))continue;
 if(!children.has(p[9]))children.set(p[9],[]);
 children.get(p[9]).push(p);
}
const lineage=(p,seen=new Set())=>{
 if(seen.has(p[0]))return [];seen.add(p[0]);
 return (children.get(p[0])||[]).flatMap(q=>[q,...lineage(q,seen)]);
};
const dash=Object.freeze({nombre:"Dodge",forma:"dash",tipo:"NORMAL",dano:0,dist:95,dur:.20,cd:4.2,anim:"Walk"});
const stats=p=>({
 hp:Math.round(40+p[3]*.63),vel:Math.round(58+p[8]*.66),
 atk:Math.round((p[4]+p[6])/2)/85,def:Math.round((p[5]+p[7])/2)/82,regen:4
});
const stage=(p,kit)=>({dex:dexKey(p),nombre:p[1].toUpperCase().replace("-GALAR",""),tipos:[...p[2]],...stats(p),kit});
export function addNew190Species(original){
 const library=johtoMoveLibrary(original);
 const names=new Set(),dexes=new Set();
 const reg=f=>{if(!f)return;for(const n of [f.id,f.nombre]){const k=canon(n);if(k)names.add(k)}
  const d=String(f.dex||"");if(d)dexes.add(d.padStart(4,"0"))};
 for(const p of original){reg(p);reg(p.mega);for(const s of p.evoluciones||[]){reg(s);reg(s.mega)}}
 const result=[];
 for(const p of NEW_190_ROWS){
  // Roots only: stages with a parent inside this set hang under that root;
  // Annihilape (parent Primeape) is bridged below.
  if(p[9]&&byNumber.has(p[9]))continue;
  if(p[9]&&!byNumber.has(p[9]))continue;
  if(names.has(canon(p[1]))||dexes.has(dexKey(p)))continue;
  const kit=johto100Kit(p,library);
  result.push({
   id:p[1],dex:dexKey(p),nombre:p[1].toUpperCase().replace("-GALAR",""),
   torre2New190:true,torre2ArenaAdded:true,torre2ArenaRegion:"POKEARENA190",
   tipos:[...p[2]],rol:["FIGHTING","GROUND","ROCK"].includes(p[2][0])?"FISICO":"MIXTO",
   lema:"POKÉ ARENA 1.9.0",...stats(p),ia:{rango:115},kit:{...kit,esp:{...dash}},
   evoluciones:lineage(p).map(q=>stage(q,johto100Kit(q,library)))
  });
 }
 // Annihilape evolves from Primeape: extend the Torre 2 Mankey family only
 // (the native roster is read-only); idempotent.
 const ape=NEW_190_ROWS.find(p=>p[1]==="annihilape");
 const mankey=[...original,...result].find(p=>p.id==="mankey"&&p.torre2ArenaAdded===true);
 if(ape&&mankey&&!(mankey.evoluciones||[]).some(e=>String(e.dex)==="0979"))
  mankey.evoluciones=[...(mankey.evoluciones||[]),stage(ape,johto100Kit(ape,library))];
 // Perrserker needs Galarian Meowth as its root; both live in NEW_190_ROWS.
 return result;
}
