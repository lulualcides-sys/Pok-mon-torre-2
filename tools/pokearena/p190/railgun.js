/* Native Poké Arena 2D 1.9.0 Zap Cannon (forma "railgun") and its "riel" beam trace.
 * Deobfuscated copy of upstream habilidades.js (An, Rn, mo, Cn); same behavior. */
import * as vfx from "../../vfx.js";
import {sonar} from "../../sonido.js";
import {boca} from "../../habilidades.js";
let ayuda={};
export const conAyudaRailgun=h=>{ayuda=h};
const anguloAlObjetivo=l=>Math.atan2(l.ay-l.y,l.ax-l.x);
// Little ellipse of pixels drawn across the beam direction.
function elipsePixeles(g,x,y,cos,sin,radio,colorA,colorB,alfa){
 const ancho=radio*.33,pasos=Math.max(8,Math.round(radio*5));
 for(let i=0;i<pasos;i++){
  const ang=i/pasos*Math.PI*2,ex=Math.cos(ang)*radio,ey=Math.sin(ang)*ancho;
  g.fillStyle(Math.sin(ang)>0?colorA:colorB,alfa);
  g.fillRect(Math.round(x-sin*ex+cos*ey),Math.round(y+cos*ex+sin*ey),1,1);
 }
}
class CargaRiel{
 constructor(luchador,def,anim){
  this.l=luchador;this.h=def;this.e=luchador.escena;this.anim=anim;this.t=0;this.chispa=0;
  this.g=this.e.sim?null:this.e.add.graphics().setDepth(1500);
 }
 update(dt){
  const {l,h,g,e}=this;
  this.t+=dt;
  if(this.t>=h.carga||l.ko||!g){this.destroy();return false}
  g.clear();
  const ang=anguloAlObjetivo(l),cos=Math.cos(ang),sin=Math.sin(ang),b=boca(l,ang,8,this.anim),
   x=b.x,y=b.y-b.alt,avance=this.t/h.carga,c1=vfx.tono(h,16710083),c2=vfx.tono(h,3718648);
  for(let i=0;i<3;i++){
   const k=avance*3.4-i;if(k<=0)continue;
   const d=4+i*6,r=5+i+Math.sin(this.t*40+i*2)*.6;
   elipsePixeles(g,x+cos*d,y+sin*d,cos,sin,r,c1,c2,Math.min(1,k));
  }
  this.chispa-=dt;
  if(this.chispa<=0){this.chispa=.07;
   vfx.rafaga(e,"chispa",x+cos*(6+avance*12),y+sin*(6+avance*12),vfx.tono(h,16436245),1)}
  return true;
 }
 destroy(){this.g?.destroy();this.g=null}
}
// Trace painter used by soltarRayo when def.trazo==="riel".
export function pintarRiel(escena,puntos,def){
 if(escena.sim)return null;
 const g=escena.add.graphics().setDepth(1500),grosor=Math.max(5,def.ancho*.5),segs=[];
 let total=0;
 for(let i=1;i<puntos.length;i++){
  const a=puntos[i-1],b=puntos[i],n=Math.hypot(b.x-a.x,b.y-a.y)||1;
  segs.push({a,c:(b.x-a.x)/n,s:(b.y-a.y)/n,n,desde:total});total+=n;
 }
 const en=d=>{const s=segs.find(q=>d<=q.desde+q.n)??segs[segs.length-1],k=d-s.desde;
  return {x:s.a.x+s.c*k,y:s.a.y+s.s*k,c:s.c,s:s.s}};
 const c1=vfx.tono(def,16710083),c2=vfx.tono(def,3718648),c3=vfx.tono(def,16436245),anillos=[];
 for(let d=12;d<total-4;d+=26)anillos.push(d);
 const inicio=en(0);let t=0,cuadro=-1;
 escena.efectos.push({
  update:dt=>{
   t+=dt;
   if(!g.active)return false;
   if(t>=.36){g.destroy();return false}
   const q=Math.floor(t*30);if(q===cuadro)return true;
   cuadro=q;g.clear();
   if(t<.16){const k=1-t/.16;
    vfx.rayoQuebradoPor(g,puntos,{desv:2+3*k,ramas:3,grosor:Math.max(2,Math.round(7*k)),color:c3,nucleo:16777215,puntas:true})}
   for(const d of anillos){
    const m=(t-d/total*.025)/.28;if(m<0||m>1)continue;
    const p=en(d);elipsePixeles(g,p.x,p.y,p.c,p.s,grosor*(.7+.9*m),c1,c2,1-m*m);
   }
   if(t<.14)elipsePixeles(g,inicio.x,inicio.y,inicio.c,inicio.s,4+t*100,c3,c1,1-t/.14);
   return true;
  },
  destroy:()=>g.destroy()
 });
 return g;
}
function railgun(luchador,def,extra){
 const escena=luchador.escena,animBoca=luchador.manif.anims[def.anim]?.cabeza?def.anim:"Shoot";
 luchador.animar(def.anim,def.carga+.25,def.carga);
 const accion=luchador.accion={hasta:luchador.t+def.carga+.12,bloquea:true,lento:def.lento??1,permite:def.permite,imparable:true};
 escena.efectos.push(new CargaRiel(luchador,def,animBoca));
 sonar("surge",luchador.x,{tono:1.5,vol:.45});
 luchador.programar(def.carga,()=>{
  if(luchador.ko)return;
  const ang=anguloAlObjetivo(luchador);
  luchador.posar(def.anim,luchador.t+.25);
  if(luchador.accion===accion)accion.angulo=ang;
  ayuda.soltarRayo(luchador,{...def,trazo:"riel"},extra,ang,animBoca);
  if(def.retroceso&&!luchador.remoto){luchador.empX-=Math.cos(ang)*def.retroceso;luchador.empY-=Math.sin(ang)*def.retroceso}
  escena.sim||escena.cameras.main.shake(140,.006);
 });
}
export const FORMAS_RAILGUN={railgun};
