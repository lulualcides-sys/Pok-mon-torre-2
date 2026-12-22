/* Poké Arena 2D 1.9.0 fighter hooks (rage, stacks, snow cloak, disguise, colour, weather, berserk)
 * installed on the base Luchador prototype. Ports the equivalent luchador.js call sites of 1.9.0
 * without rewriting the base class. Only acts on fighters whose forma carries the 1.9.0 fields. */
import * as vfx from "../../vfx.js";
import {ganarIra,vivirIra,factorIra,pintarIra,celdasDe} from "./ira.js";
import {sangrar,apilar,vigilarPilas,congelar} from "./pilas.js";
import {frenesi,sangreVikinga,romperDefensas,chupaVida,resiste,bufar,alargarFuror} from "./perrserker.js";
import {noCae} from "./annihilape.js";
import {soltarBaba} from "./goodra.js";
import {abrigo,vigilarManto} from "./mamoswine.js";
import {cambiarColor,tiposColor,tinteColor} from "./kecleon.js";
import {vigilarTrapo} from "./mimikyu.js";
import {climaCastform} from "./castform.js";
const wrapGetter=(proto,name,make)=>{
 const d=Object.getOwnPropertyDescriptor(proto,name);
 if(!d?.get)return;
 Object.defineProperty(proto,name,{...d,get(){return make(d.get.call(this),this)}});
};
export function installP190Engine(Luchador){
 const proto=Luchador.prototype;
 wrapGetter(proto,"cadencia",(v,l)=>l.forma?.berserk?v*frenesi(l):v);
 wrapGetter(proto,"tipos",(v,l)=>(l.est?.colorido&&tiposColor(l))||v);

 const ponerEstado=proto.ponerEstado;
 proto.ponerEstado=function(s,t,i){
  if(this.est?.furor&&resiste(this,s))return;
  return ponerEstado.call(this,s,t,i);
 };

 const update=proto.update;
 proto.update=function(dt,intento){
  const r=update.call(this,dt,intento);
  if(this.ko||!(dt>0))return r;
  if(this.forma?.ira)vivirIra(this,dt);
  if(this.est?.heridas)sangrar(this,dt);
  const clima=this.alt?.clima;
  if(clima&&this.formaDura<clima.dur)climaCastform(this,clima,dt);
  return r;
 };

 const graficos=proto.actualizarGraficos;
 proto.actualizarGraficos=function(dt=0){
  const r=graficos.call(this,dt);
  try{
   if((this.def?.trapo||this.trapoRoto))vigilarTrapo(this);
   vigilarPilas(this);
   if(this.forma?.abrigo||this.mantoN)vigilarManto(this);
   if(this.forma?.ira||this.iraG||this.venaG)pintarIra(this);
   if(this.forma?.berserk)bufar(this);
  }catch(e){if(!this.__p190Warned){this.__p190Warned=true;console.error("p190 graphics hook",e)}}
  return r;
 };

 const hielo=proto.vigilarHielo;
 if(hielo)proto.vigilarHielo=function(...a){
  const helado=hielo.apply(this,a);
  if(!helado&&this.est?.colorido&&!this.ko&&this.spr&&!this.spr.tintFill){this.spr.setTint(tinteColor(this));this.coloreado=true}
  else if(this.coloreado&&!helado&&this.spr&&!this.spr.tintFill&&!this.est?.colorido){this.coloreado=false;this.spr.clearTint()}
  return helado;
 };

 const recibir=proto.recibir;
 proto.recibir=function(fuente,g){
  if(this.ko||!g)return recibir.call(this,fuente,g);
  const externo=fuente&&fuente!==this;
  if(g.rompeDefensas&&externo&&!g.puro)romperDefensas(this);
  // Mimikyu disguise rag: the first non-pure hit only breaks it.
  if(this.def?.trapo&&!this.est.roto&&!g.puro&&externo){
   this.ponerEstado("roto",this.def.trapo.remienda);
   return "bloqueo";
  }
  let dano=g.dano;
  if(!g.puro&&externo){
   if(fuente.forma?.ira?.mult)dano*=factorIra(fuente);
   if(fuente.forma?.berserk)dano*=sangreVikinga(fuente);
  }
  if(dano!==g.dano)g={...g,dano};
  const aguante=this.est.aguante,antes=this.hp,
   inmortal=this.inmortal;
  if(aguante&&externo)this.inmortal=true;
  let res;
  try{res=recibir.call(this,fuente,g)}finally{if(aguante&&externo)this.inmortal=inmortal}
  const h=antes-this.hp;
  if(aguante&&externo&&h>0){aguante.n+=h;if(this.hp-0<1)noCae(this)}
  if(res==="golpe"||h>0){
   if(h>0&&externo){
    if(this.forma?.ira)ganarIra(this,((this.forma.ira.recibir*h)/this.hpMax)*(this.est.potencia?.iraX??1));
    if(this.est.roto&&!g.tick&&this.def?.trapo)this.est.roto.hasta=this.t+this.def.trapo.remienda;
   }
   if(fuente?.forma?.pilas&&externo&&g.slot&&(!g.tick||(g.slot==="e"&&fuente.forma.pilas.cadaTick)))apilar(this,fuente,g);
   if(this.forma?.cambiaColor&&externo&&g.tipo&&!g.tick)cambiarColor(this,g.tipo);
   if(fuente?.forma?.baba&&externo&&g.slot&&g.slot!=="lmb"&&!g.tick)soltarBaba(fuente,this);
   if(g.hielaEntero&&!this.ko&&this.hp>0)congelar(this,g.hielaEntero,h);
   if(externo&&h>0)golpeDado(fuente,this,g,h);
  }
  return res;
 };
}
// Attacker side of 1.9.0 `alGolpear`: rage gain, furor extension, snow cloak refresh, berserk life steal.
function golpeDado(l,objetivo,g,h){
 if(l.ko)return;
 const ira=l.forma?.ira;
 if(ira&&g.slot){(l.acierto??={})[g.slot]=l.t}
 if(ira&&!g.puro&&!g.sinIra)ganarIra(l,ira.pegar*(g.tick?.2:1)*(ira.gasto&&l.hp<l.hpMax*.5?1.5:1));
 if(l.est?.furor&&g.slot==="lmb")alargarFuror(l);
 if(l.forma?.abrigo&&l.kit?.[g.slot]?.abriga&&!g.tick&&!g.puro)abrigo(l);
 const roba=!g.puro&&(l.forma?.berserk?chupaVida(l,g):0);
 if(roba){
  l.hp=Math.min(l.hpMax,l.hp+h*roba*(l.mods?.curas??1));
  if(!l.escena.sim)vfx.textoFlotante(l.escena,l.x,l.y-l.alto-12,`+${Math.max(1,Math.round(h*roba))}`,{color:"#86efac"});
 }
}
// Vikavolt battery AI: stand still while charging when nothing threatens (1.9.0 vikavolt.js).
export function plantarse(luchador,ctx){
 const ira=luchador.forma?.ira;
 return ira?.clase!=="bateria"||ira.quieto==null||celdasDe(luchador)>=(ira.tramos??3)||!ctx.r||ctx.r.ko||ctx.d<150||luchador.hp<luchador.hpMax*.3
  ?false:!ctx.amenazas.some(t=>t.t<.9);
}
// Lazy portrait loader: new species have no portrait preloaded in the scene (the base only loads
// the lines it knows), which left "__MISSING" icons in the HUD and the results table. Any Image asking
// for retrato-<dex> that is not loaded fetches assets/pmd/<dex>/portrait.png and swaps it in.
const PENDIENTES=new Map;
export function installPortraitFallback(){
 const P=globalThis.Phaser;
 const proto=P?.GameObjects?.Image?.prototype;
 if(!proto||proto.__p190Retratos)return;
 proto.__p190Retratos=true;
 const original=proto.setTexture;
 proto.setTexture=function(key,frame){
  if(typeof key==="string"&&key.startsWith("retrato-")&&this.scene?.textures&&!this.scene.textures.exists(key)){
   const escena=this.scene,esperando=PENDIENTES.get(key)??new Set;
   esperando.add(this);
   if(!PENDIENTES.has(key)){
    PENDIENTES.set(key,esperando);
    const dex=key.slice(8),img=new Image;
    img.onload=()=>{
     if(!escena.textures.exists(key))escena.textures.addImage(key,img);
     for(const o of esperando){
      if(!o.active||!o.scene)continue;
      const dw=o.displayWidth,dh=o.displayHeight,escalado=o.scaleX!==1||o.scaleY!==1;
      original.call(o,key,frame);
      if(escalado)o.setDisplaySize(dw,dh);
     }
     PENDIENTES.delete(key);
    };
    img.onerror=()=>PENDIENTES.delete(key);
    img.src=`assets/pmd/${dex}/portrait.png`;
   }
  }
  return original.call(this,key,frame);
 };
}
installPortraitFallback();
