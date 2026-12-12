/* Gen III lote 5 (Brick Break, Facade, Secret Power, Double-Edge).
 * Isolated Training lab only until the owner approves each animation.
 * Every layer is an ORIGINAL Poké Arena 2D spritesheet already loaded by the
 * base client (vfx.js#HOJAS), recoloured through vfx.hay()/PALETAS_VFX, and
 * animated with Phaser image transforms only. No Canvas 2D, no CSS, no
 * procedural shapes. Contact, damage, knockback and recoil use the native
 * P2 pipeline (luchador.js#recibir, including the kit-slot `recoil` field).
 *
 * Gen III mechanics (PokeAPI csv, version group 7, FireRed/LeafGreen):
 *  - Brick Break: Fighting physical 75/100, 15 PP, contact. Breaks Reflect
 *    and Light Screen on the target's side (no screens exist in the lab).
 *  - Facade: Normal physical 70/100, 20 PP, contact. Doubles its power when
 *    the user is burned, poisoned or paralysed.
 *  - Secret Power: Normal physical 70/100, 20 PP, contact, 30% side effect
 *    chosen by terrain (building: paralysis; the lab is a building fixture).
 *  - Double-Edge: Normal physical 100/100, 15 PP, contact, 1/3 recoil.
 */
import {johtoP2BodyContact,johtoP2Advance} from "./torre2-johto-four-native.js";

export const GEN3_LOTE5_IDS=Object.freeze([
 "brick-break","facade","secret-power","double-edge"]);
export const GEN3_LOTE5_PALETTES=Object.freeze({
 "brick-break":["chop-golpe","contragolpe-golpe","impactopuno-golpe","pedrusco-tierra"],
 facade:["potenciar-fuego","aterriza-golpe","hiper_impacto-golpe"],
 "secret-power":["shockwave-rayo","puf-golpe","impactopuno-rayo"],
 "double-edge":["estela-golpe","aterriza-golpe","hiper_impacto-golpe"]
});
export const GEN3_LOTE5_SPEC=Object.freeze({
 "brick-break":{effect:"Gen III: Lutador 75, contato; quebraria Reflect/Light Screen (sem telas no lab).",
  visual:"Mão levantada em corte, impacto de soco e entulho voando."},
 facade:{effect:"Gen III: Normal 70, contato; poder dobra se o usuário está queimado, envenenado ou paralisado.",
  visual:"Aura de fúria no usuário, investida e impacto maior quando potenciado."},
 "secret-power":{effect:"Gen III: Normal 70, contato; 30% de efeito do terreno (prédio: paralisia).",
  visual:"Três ondas de choque saem do usuário e estouram no alvo."},
 "double-edge":{effect:"Gen III: Normal 100, contato; recuo de 1/3 do dano causado.",
  visual:"Investida com rastro, colisão pesada e faíscas de recuo no usuário."}
});
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const round=Math.round;
const fade=(u,lo=.05,hi=.82)=>smooth(u/lo)*(1-smooth((u-hi)/(1-hi)));
const frameAt=(age,seconds,frames=4)=>
 Math.min(frames-1,Math.max(0,Math.floor(Math.max(0,age)/seconds*frames)));

/* Prefer the recoloured P2 variant; fall back to the untouched native sheet. */
function pick(scene,sheet,palette){
 const themed="vfx-"+sheet+"-"+palette;
 return scene.textures.exists(themed)?themed:"vfx-"+sheet;
}
function part(scene,texture,depth,tint=0xffffff){
 if(!scene.textures.exists(texture))return null;
 const img=scene.add.image(-999,-999,texture).setDepth(depth).setAlpha(0);
 if(tint!==0xffffff)img.setTint(tint);
 scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.NEAREST);
 return img;
}
function place(img,x,y,w,h,alpha=1,angle=0,flip=false,frame=null){
 if(!img)return;
 if(frame!=null)img.setFrame?.(Math.max(0,Math.floor(frame)));
 const a=clamp(alpha);
 img.setVisible(a>.015);
 if(a<=.015)return;
 img.setPosition(round(x),round(y)).setDisplaySize(round(w),round(h));
 img.setAlpha(a).setAngle(angle).setFlipX(flip);
}

/* ---- Brick Break: raised hand chop, then tiles shatter on the foe ----
 * chop (crescent, frames 10-19 = "chop-fuerte") over the attacker, native
 * impactopuno burst on real contact, and pedrusco-fin rubble flying out. */
function createBrickBreak(scene){
 const chop=part(scene,pick(scene,"chop","golpe"),1540);
 const fist=part(scene,pick(scene,"contragolpe","golpe"),1541);
 const burst=part(scene,pick(scene,"impactopuno","golpe"),1542);
 const rubble=Array.from({length:5},()=>part(scene,pick(scene,"pedrusco","tierra"),1543));
 return {sprites:[chop,fist,burst,...rubble],update(t,a,b,state={}){
  const actor=state.actor||a,dir=state.dirX??1,target=state.hitPoint||b;
  const wind=t<.5?fade(t/.5,.06,.86):0;
  place(chop,actor.x+dir*20,actor.y-10,52,72,wind*.95,dir<0?-8:8,dir<0,
   10+frameAt(t,.5,6));
  place(fist,actor.x+dir*14,actor.y-4,52,70,wind*.85,0,dir<0,
   12+frameAt(t,.5,7));
  const age=state.hitAge,hit=Number.isFinite(age)&&age>=0&&age<.42;
  const u=hit?clamp(age/.42):0;
  place(burst,target.x,target.y,56,56,hit?fade(u,.04,.78):0,0,false,
   10+frameAt(u,.7,8));
  rubble.forEach((img,i)=>{
   const side=i%2?1:-1,rise=Math.sin(u*Math.PI)*(14+i*3),
    drift=side*(6+i*5)*u+dir*u*10;
   place(img,target.x+drift,target.y+4-rise+u*u*20,17+i%2*3,17+i%2*3,
    hit?fade(u,.05,.8)*.95:0,i*36*u,false,12+frameAt(u,.85,8));
  });
 }};
}

/* ---- Facade: desperate charge wrapped in a rage aura ---- */
function createFacade(scene){
 const aura=part(scene,pick(scene,"potenciar","fuego"),1537);
 const rush=part(scene,pick(scene,"acometida","golpe"),1538);
 const burst=part(scene,pick(scene,"hiper_impacto","golpe"),1542);
 const ring=part(scene,pick(scene,"aterriza","golpe"),1541);
 return {sprites:[aura,rush,burst,ring],update(t,a,b,state={}){
  const actor=state.actor||a,dir=state.dirX??1,target=state.hitPoint||b;
  const wind=t<.6?fade(t/.6,.08,.9):0,boost=state.boosted?1.35:1;
  place(aura,actor.x,actor.y+18,64*boost,42*boost,wind*.9,0,false,
   frameAt(t,.6,4));
  place(rush,actor.x+dir*16,actor.y-3,66,32,(t<.5?fade(t/.5,.1,.82):0)*.75,
   0,dir<0,frameAt(t,.35,3));
  const age=state.hitAge,hit=Number.isFinite(age)&&age>=0&&age<.3;
  const u=hit?clamp(age/.3):0,alpha=hit?fade(u,.04,.8):0;
  place(burst,target.x,target.y,(state.boosted?66:56),(state.boosted?66:56),
   alpha,0,false,frameAt(u,1,6));
  place(ring,target.x,target.y+14,(state.boosted?92:70),38,alpha*.8,0,false,
   frameAt(u,1,3));
 }};
}

/* ---- Secret Power: three shock crescents and a puff of the terrain ---- */
function createSecretPower(scene){
 const waves=Array.from({length:3},()=>part(scene,pick(scene,"shockwave","rayo"),1540));
 const puff=part(scene,pick(scene,"puf","golpe"),1541);
 const spark=part(scene,pick(scene,"impactopuno","rayo"),1542);
 return {sprites:[...waves,puff,spark],update(t,a,b,state={}){
  const actor=state.actor||a,dir=state.dirX??1,target=state.hitPoint||b;
  waves.forEach((img,i)=>{
   const u=clamp((t-i*.12)/.4),alpha=t<.62?fade(u,.1,.8):0;
   place(img,actor.x+dir*(18+u*30+i*6),actor.y-6+(i-1)*8,
    24+u*14,24+u*14,alpha*.9,dir<0?180:0,false,frameAt(u,1,4));
  });
  const age=state.hitAge,hit=Number.isFinite(age)&&age>=0&&age<.34;
  const u=hit?clamp(age/.34):0,alpha=hit?fade(u,.04,.82):0;
  place(puff,target.x,target.y+4,54,54,alpha,0,false,frameAt(u,1,6));
  place(spark,target.x,target.y,50,50,alpha*(state.effect?1:.55),0,false,
   frameAt(u,.7,8));
 }};
}

/* ---- Double-Edge: reckless full-body charge, streak and crash ---- */
function createDoubleEdge(scene){
 const streak=part(scene,pick(scene,"estela","golpe"),1537);
 const crash=part(scene,pick(scene,"aterriza","golpe"),1541);
 const burst=part(scene,pick(scene,"hiper_impacto","golpe"),1542);
 const back=part(scene,pick(scene,"hiper_impacto","golpe"),1543);
 return {sprites:[streak,crash,burst,back],update(t,a,b,state={}){
  const actor=state.actor||a,dir=state.dirX??1,target=state.hitPoint||b;
  const wind=t<.62?fade(t/.62,.06,.84):0;
  place(streak,actor.x-dir*30,actor.y-4,120,64,wind*.9,0,dir<0,
   frameAt(t,.5,6));
  const age=state.hitAge,hit=Number.isFinite(age)&&age>=0&&age<.34;
  const u=hit?clamp(age/.34):0,alpha=hit?fade(u,.04,.8):0;
  place(crash,target.x,target.y+14,96,48,alpha*.85,0,false,frameAt(u,1,3));
  place(burst,target.x,target.y,70,70,alpha,0,false,frameAt(u,1,6));
  const rec=Number.isFinite(state.recoilAge)&&state.recoilAge>=0&&
   state.recoilAge<.28,ru=rec?clamp(state.recoilAge/.28):0;
  place(back,actor.x,actor.y,38,38,rec?fade(ru,.05,.75)*.8:0,0,false,
   frameAt(ru,1,6));
 }};
}

const FACTORIES=Object.freeze({
 "brick-break":createBrickBreak,facade:createFacade,
 "secret-power":createSecretPower,"double-edge":createDoubleEdge
});
const REQUIRED=Object.freeze({
 "brick-break":["vfx-chop","vfx-contragolpe","vfx-impactopuno","vfx-pedrusco"],
 facade:["vfx-potenciar","vfx-acometida","vfx-hiper_impacto","vfx-aterriza"],
 "secret-power":["vfx-shockwave","vfx-puf","vfx-impactopuno"],
 "double-edge":["vfx-estela","vfx-aterriza","vfx-hiper_impacto"]
});

export function makeGen3Lote5(scene,id){
 if(!scene?.textures||!FACTORIES[id])return null;
 if(!REQUIRED[id].every(t=>scene.textures.exists(t)))return null;
 const fx=FACTORIES[id](scene),sprites=fx.sprites.filter(Boolean);
 if(!sprites.length)throw Error("Gen3 lote 5 move missing animation layers: "+id);
 return {source:"pokearena2d-native-textures",id,sprites,
  update(progress,caster,target,state={}){fx.update(clamp(progress),caster,target,state)},
  destroy(){for(const s of sprites)if(s.active)s.destroy()}};
}

/* Real-time analogue of each Gen III effect, documented per move. */
export function gen3Lote5Facade(l){
 const est=l?.est||{};
 return Boolean(est.quemado||est.quema||est.veneno||est.paralizado);
}

const DURATION=Object.freeze({
 "brick-break":.78,facade:.82,"secret-power":.74,"double-edge":.86});
const HIT_AT=Object.freeze({
 "brick-break":.34,facade:.4,"secret-power":.33,"double-edge":.36});

export function castGen3Lote5(l,h,extra,nativeRadio=18){
 const e=l?.escena,r=l?.rival,id=h?.id;
 if(!e?.datos?.johtoLab||!r||r.ko||!FACTORIES[id])return false;
 const visual=makeGen3Lote5(e,id);
 if(!visual)return false;
 const source={x:l.x,y:l.y},aimX=Number.isFinite(l.ax)?l.ax:r.x,
  aimY=Number.isFinite(l.ay)?l.ay:r.y;
 const angle=Math.atan2(aimY-source.y,aimX-source.x),
  ux=Math.cos(angle),distance=Math.hypot(aimX-source.x,aimY-source.y),
  duration=DURATION[id],maxRange=Math.max(1,h.alcance||95),
  advance=Math.min(maxRange+22,Math.max(0,distance-17)),
  srcVisual={x:source.x,y:source.y-l.alto*.5},
  aimedVisual={x:source.x+ux*maxRange,y:source.y-l.alto*.5};
 const boosted=id==="facade"&&gen3Lote5Facade(l);
 let age=0,hitAt=-Infinity,hitPoint=null,nextHit=false,done=false,
  recoilAt=-Infinity,effect=false;
 const action={hasta:l.t+duration,bloquea:true,lento:0,angulo:angle};
 l.accion=action;
 l.animar(h.anim||"Attack",duration,.14);
 const contact=()=>{
  if(r.ko||l.ko||r.est?.vuelo)return;
  if(Math.random()>h.precisao/100)return;
  const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy)||1;
  const before=r.hp;
  const result=r.recibir(l,{dano:h.dano*(boosted?2:1),tipo:h.tipo,
   slot:extra?.slot,surge:extra?.surge,empuje:id==="double-edge"?18:14,
   dirX:dx/d,dirY:dy/d,proyectil:false,tick:false});
  if(result!=="golpe")return;
  hitAt=age;hitPoint={x:r.x,y:r.y-r.alto*.5};
  // Secret Power: 30% terrain effect; the lab is a "building" => paralysis.
  if(id==="secret-power"&&Math.random()<.3){
   effect=true;r.ponerEstado?.("paralizado",3);
  }
  // Double-Edge: recoil is applied by native luchador.js#recibir through the
  // kit slot `recoil` field (1/3 of the damage actually dealt).
  if(id==="double-edge"&&before>r.hp)recoilAt=age+.02;
 };
 const obj={update(dt){
  age+=Math.max(0,Math.min(.05,Number(dt)||0));
  if(age>=duration||l.ko||!e.scene.isActive()){obj.destroy();return false}
  const next=johtoP2Advance(source,angle,advance,age/.19);
  l.x=next.x;l.y=next.y;l.limitar?.();
  if(!nextHit&&age>=HIT_AT[id]){
   nextHit=true;
   if(johtoP2BodyContact(r,l.x,l.y,24,0,nativeRadio))contact();
  }
  visual.update(age/duration,srcVisual,hitPoint||aimedVisual,{
   hitAge:age-hitAt,hitPoint,actor:{x:l.x,y:l.y-l.alto*.5},dirX:ux,
   boosted,effect,recoilAge:age-recoilAt});
  return true;
 },destroy(){
  if(done)return;
  done=true;visual.destroy();
  if(l.accion===action)l.accion=null;
 }};
 e.efectos.push(obj);
 return true;
}
