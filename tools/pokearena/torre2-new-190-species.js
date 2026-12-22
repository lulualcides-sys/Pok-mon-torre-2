/* Poké Arena 2D 1.9.0 species with the EXACT native kits (owner 2026-12-21:
 * "igual os golpes da base, não quero genérico"). Data: p190/species-data.js
 * (evaluated from the upstream roster); move forms: p190/*.js registered by
 * p190/bridge.js. Original 1.4.1 fighters are never modified. Sprites come from
 * SpriteCollab at build time (install-johto-sprites.mjs).
 */
import {NEW_190_ROWS} from "./new-190-data.js";
import {P190_ROOTS,P190_DARKRAI_MEGA} from "./p190/species-data.js";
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
 // Native Poké Arena 1.9.0 roots (exact upstream kits, forms and evolutions).
 // Original P2 species are never touched; a Torre-added (non-native) copy of the
 // same id/dex is replaced so its kit matches the base exactly.
 const nativeIds=new Set(),nativeDex=new Set();
 // Jirachi is retired ("desactivado") in the 1.4.1 roster and released in 1.9.0: it counts as new.
 for(const p of original){
  if(p.torre2ArenaAdded||p.desactivado===true)continue;
  for(const x of [p,...(p.evoluciones||[])]){nativeIds.add(canon(x.id||x.nombre));const d=String(x.dex||"");if(d)nativeDex.add(d.padStart(4,"0"))}
 }
 const added=[];
 // Mega Darkrai: the owner authorized extending the native Darkrai with its 1.9.0 Mega.
 {const dk=original.find(p=>p.id==="darkrai"&&!p.torre2ArenaAdded);
  if(dk&&dk.evoluciones?.[1]&&!dk.evoluciones[1].mega)dk.evoluciones[1].mega=structuredClone(P190_DARKRAI_MEGA);}
 for(const root of P190_ROOTS){
  const dexes=[root,...(root.evoluciones||[])].map(x=>String(x.dex||"").padStart(4,"0"));
  if(nativeIds.has(canon(root.id))||dexes.some(d=>nativeDex.has(d)))continue;
  const merged={...structuredClone(root),torre2New190:true,torre2ArenaAdded:true,torre2ArenaRegion:"POKEARENA190"};
  const at=original.findIndex(p=>(p.torre2ArenaAdded||p.desactivado===true)&&canon(p.id)===canon(root.id));
  if(at>=0)original[at]=merged;else added.push(merged);
 }
 return added;
}
