/* Poké Arena 2D 1.9.0 options of the shared forms (tajo, dash) used by the new species:
 * hammer swing, animation timing, dash auras and the hide / decoy / sneak endings. */
import * as vfx from "../../vfx.js";
import {Manto,EcoHelado,Cascos,Ecos} from "./auras_dash.js";
import {Proa} from "./proa.js";
import {soltarSenuelo,abrirSneak,emboscar} from "./kecleon.js";
import {gigante} from "./krookodile.js";
import {cargarBateria,gastarBateria,cargarDisparando} from "./ira.js";
import {esconderse} from "./mimikyu.js";
export const es190=l=>!!l?.def?.torre2New190;
const suma=(a,n)=>a.durations.slice(0,n).reduce((s,x)=>s+x,0);
// Seconds until the chosen frame (fotogramaGolpe) lands exactly on the hit.
export function golpeEn(l,h,anim,lanzar){
 const f=h.fotogramaGolpe?.[anim],a=f!=null&&l.manif.anims[l.resolverAnim(anim)];
 return !a||!(a.hitFrame>0)||f===a.hitFrame?lanzar:lanzar*suma(a,a.hitFrame)/Math.max(1,suma(a,f));
}
export function animarEntero(l,h,anim,lanzar){
 const a=l.manif.anims[l.resolverAnim(anim)],hit=golpeEn(l,h,anim,lanzar),total=suma(a,a.durations.length);
 const k=Math.max(.5,(a.hitFrame>0?suma(a,a.hitFrame):total*.4)/60/hit),dur=total/60/k;
 l.animar(anim,dur,hit,dur);
 return dur;
}
export function martilloDe(h,golpes,cierra){
 if(!h.martillo||golpes!==1)return null;
 return cierra?(h.martilloFinal?{...h.martillo,fuerte:true}:null):h.martillo;
}
const CON_ECOS=["fuego","rayo","golpe","acero","dragon","sombra","veneno","agua","rodar"];
export const hojaDash190=(e,h)=>h.nombre==="Shadow Sneak"||h.sinHoja||h.proa||h.manto?null
 :h.estilo==="rapido"&&vfx.hay(e,"quickattack")?vfx.hojaAspecto(e,"quickattack",h.aspecto):null;
export function aurasDash(l,h,ang){
 const e=l.escena;
 if(!es190(l))return;
 if(!e.sim&&l.dash){
  if(h.proa)e.efectos.push(new Proa(l,h,ang));
  if(h.manto)e.efectos.push(new Manto(l,h,ang));
  if(h.ecoHelado)e.efectos.push(new EcoHelado(l,h,ang));
  if(h.cascos)e.efectos.push(new Cascos(l,h,ang));
  if(h.dano&&CON_ECOS.includes(h.estilo)&&h.nombre!=="Shadow Sneak"&&
   !(h.sinHoja||h.proa||h.manto||h.ecoHelado||h.cascos||h.dibujo||vfx.hay(e,h.hoja)))e.efectos.push(new Ecos(l,h,ang));
 }
 if(h.oculta&&l.dash){
  const fin=l.dash.fin;
  l.dash.fin=()=>{fin?.();if(h.senuelo)soltarSenuelo(l,h.senuelo);esconderse(l,h.oculta)};
 }
 if(h.sneak)abrirSneak(l,h);
}
// Kit seen by the form for this cast: giant Krookodile, Vikavolt cells, Kecleon ambush (and Protean colour).
export const antesDeLanzar=(l,h,slot)=>es190(l)?emboscar(l,cargarBateria(l,gigante(l,h)),slot):h;
export function trasLanzar(l,h,slot){
 if(!es190(l))return;
 if(h.celdas)gastarBateria(l,h.celdas);
 cargarDisparando(l,slot);
 l.ultimaRanura=slot;
 if(slot!=="lmb"&&slot!=="esp")l.ultimaHab={slot,t:l.t};
}
