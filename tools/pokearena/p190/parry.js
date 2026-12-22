/* Poké Arena 2D 1.9.0 parry (Tinkaton Q): brief spin that returns projectiles, energy balls,
 * rays and beams towards the aim. Port of hh/je/wo/fh/parryAtrapa/lh from upstream habilidades.js. */
import * as vfx from "../../vfx.js";
import {sonar} from "../../sonido.js";
import {REGLAS} from "../../datos.js";
import {rivalesDe} from "../../habilidades.js";
import {medioGiro} from "./tinkaton.js";
// var without initializer: habilidades.js may run conAyudaParry before this module body (import cycle).
var ayuda;
export function conAyudaParry(f){ayuda=f}
const difAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const esUlti=o=>o?.extra?.slot==="e"||!!o?.extra?.comoUlti;
const BOLAS=new Set(["bolaSombra","bolaFuego","bolaShuriken"]);
export function abrirParry(l,h){
 const giro=h.giro??.35;
 l.ponerEstado("contra",h.dur);l.contraH=h;
 l.parryMira=Math.atan2(l.ay-l.y,l.ax-l.x);
 medioGiro(l,h,giro);
 l.accion={hasta:l.t+giro,bloquea:true,lento:.2};
 sonar("dash",l.x,{tono:1.5});
 if(!l.escena.sim)vfx.rafaga(l.escena,"chispa",l.x,l.y-l.alto*.5,vfx.tono(h,15067115),4);
}
function masCerca(lista,a,max=Infinity){
 let mejor=null,dm=max;
 for(const o of lista){const d=o.x!=null?Math.hypot(o.x-a.x,o.y-a.y):0;if(d<dm){dm=d;mejor=o}}
 return mejor;
}
// A returned shot carries the parry slot: resolve the real move behind it.
function golpeReal(e,de,cerca,h){
 if(!h?.parry)return h;
 const o=masCerca(e.efectos.filter(i=>(i.l??i.dueno)===de&&(i.hOrigen??i.h)&&!(i.hOrigen??i.h).parry),cerca,70);
 return o?o.hOrigen??o.h:h;
}
function rivalEnMira(l,ang){
 let mejor=null,dm=.35;
 for(const r of rivalesDe(l)){
  if(!r||r.ko)continue;
  const d=Math.abs(difAng(Math.atan2(r.y-l.y,r.x-l.x),ang));
  if(d<dm){dm=d;mejor=r}
 }
 return mejor;
}
export function parryAtrapa(l,de,g){
 const f=golpeReal(l.escena,de,l,g?.slot?de.kit?.[g.slot]:null)?.forma;
 return !!g?.proyectil||BOLAS.has(f)||["proyectil","rayo","chorro"].includes(f);
}
export function resolverParry(l,h,atacante,g){
 const A=ayuda(),e=l.escena,r=atacante&&atacante!==l&&!atacante.ko?atacante:l.rival;
 e.hitstop(90);sonar("clash",l.x,{tono:1.3});
 vfx.textoFlotante(e,l.x,l.y-l.alto-6,"PARRY!",{color:"#f9a8d4",dur:900,sube:12});
 if(!e.sim){
  vfx.rafaga(e,"estrella",l.x,l.y-l.alto*.5,vfx.tono(h,16361684),6);
  vfx.rafaga(e,"chispa",l.x,l.y-l.alto*.5,16777215,8);
 }
 l.accion={hasta:l.t+.12,bloquea:true,lento:0};
 const slot=A.ranuraDe(l,h);
 l.cd[slot]=Math.min(l.cd[slot]??0,h.cdAcierto??.4);
 l.energia=Math.min(REGLAS.energiaMax,l.energia+(h.coste??0)*(h.recupera??1));
 if(!r||r.ko||l.ko)return;
 const real=golpeReal(e,r,l,g?.slot?r.kit?.[g.slot]:null),forma=real?.forma;
 const ang=Number.isFinite(g?.mira)?g.mira:l.parryMira??l.angulo??0;
 const apuntar=()=>{l.ax=l.x+Math.cos(ang)*120;l.ay=l.y+Math.sin(ang)*120;l.angulo=ang};
 if(BOLAS.has(forma)){
  const bola=masCerca(e.efectos.filter(o=>o instanceof A.BolaSombra&&o.l===r&&o.vivo&&o.vuela),l);
  if(bola){
   l.ponerEstado("bloqueo",.3);
   const blanco=rivalEnMira(l,ang);
   Object.assign(bola,{l,blanco,sinBlanco:!blanco,extra:{...bola.extra,slot,comoUlti:esUlti(bola)},
    ang,ang0:ang,recorrido:0,alt0:bola.alt,golpes:0,sigGolpe:bola.t,dMin:void 0,enContacto:false,fallo:void 0});
   bola.contras.clear();
   return;
  }
 }
 if(g?.proyectil||forma==="proyectil"){
  const p=masCerca(e.efectos.filter(o=>o instanceof A.Proyectil&&o.dueno===r&&o.vivo),l,60),base=p?.h??real;
  if(!base)return;
  const h2={...base,dano:(p?.dano??base.dano??0)*(h.devuelve??1),alAcertar:void 0,hojaNace:null,lanza:void 0,sequito:void 0,revienta:void 0,alCursor:void 0};
  const extra={slot,comoUlti:esUlti(p)||g?.slot==="e",fantasma:p?.extra.fantasma,tela:p?.extra.tela};
  if(p)extra.desde={x:p.x,y:p.y,alt:p.alt};
  p?.destroy();
  if(p)vfx.anillo(e,extra.desde.x,extra.desde.y-extra.desde.alt,3,16,vfx.tono(base,16777215),180,2);
  e.programar(0,()=>{if(l.ko||r.ko)return;apuntar();e.efectos.push(new A.Proyectil(e,l,h2,ang,extra))});
  return;
 }
 const rayo=forma==="rayo",chorro=forma==="chorro";
 if(!rayo&&!chorro&&!BOLAS.has(forma))return;
 const h2={...real,alAcertar:void 0,dano:(real.dano??0)*(h.devuelve??1)*(rayo||chorro?h.rebote??1:1),
  anim:"Attack",lanzar:.06,carga:Math.min(real.carga??.06,.06),giro:0,giroCarga:0,coste:0,cd:0,
  cargas:void 0,francotirador:void 0,critTrampa:void 0,sequito:void 0,lanza:void 0,growth:void 0,
  recarga:void 0,retroceso:void 0,permite:void 0,ciclo:void 0};
 const extra={slot,comoUlti:g?.slot==="e"};
 if(rayo||chorro){
  vfx.anillo(e,l.x+Math.cos(l.angulo??0)*8,l.y-l.alto*.5,4,26,vfx.tono(real,16777215),220,3);
  e.cameras.main.shake(90,.005);
 }
 if(rayo)for(const o of e.efectos)if(o instanceof A.TramoRayo&&o.l===r){o.segs=null;o.t=o.dur}
 if(chorro){l.ponerEstado("bloqueo",.3);h2.fuerzaClash=(real.fuerzaClash??1)*(h.fuerzaRebote??5)}
 e.programar(rayo?.02:.04,()=>{
  if(l.ko||r.ko)return;
  apuntar();
  if(rayo){l.animar("Attack",.3,.05);A.soltarRayo(l,h2,extra,l.angulo,l.manif.anims.Attack?.cabeza?"Attack":"Shoot")}
  else if(chorro)A.chorro(l,h2,extra);
  else A[forma](l,h2,extra);
 });
}
