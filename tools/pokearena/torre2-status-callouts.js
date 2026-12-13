/* Pokémon Torre 2 — status callouts in campaign battles (lista 2, item 15).
 * The base client already animates every status on the body (flames, poison
 * bubbles, Z's, ducks, sparks, ice) and shows POISONED!/ASLEEP!/CONFUSED!/
 * WOKEN UP!. This only adds the pop-ups it LACKS: BURNED!, PARALYZED!,
 * FROZEN! and a CURED! when a status ends. Cosmetic: never touches damage.
 */
import * as vfx from '../vfx.js';
const ON=[
 ['quemado','BURNED!','#ff9a5a'],['quema','BURNED!','#ff9a5a'],
 ['paralizado','PARALYZED!','#ffe14a'],['congelado','FROZEN!','#9be0ff']];
const CURE=['veneno','quemado','quema','paralizado','congelado','confuso'];
export function statusChanges(prev,est){
 const out=[];
 for(const [k,txt,col] of ON)if(est?.[k]&&!prev[k]&&!out.some(o=>o.text===txt))out.push({text:txt,color:col});
 for(const k of CURE)if(prev[k]&&!est?.[k]){out.push({text:'CURED!',color:'#9dffb0'});break}
 return out;
}
export function installStatusCallouts(scene){
 if(!scene?.events||scene.__torre2StatusCallouts)return;
 scene.__torre2StatusCallouts=true;
 const seen=new Map();
 const tick=()=>{
  for(const l of scene.luchadores||[]){
   if(!l?.est)continue;
   const prev=seen.get(l)||{};
   const cur={};for(const k of [...ON.map(o=>o[0]),...CURE])cur[k]=!!l.est[k];
   if(!l.ko&&!(l.hp<=0)){
    for(const c of statusChanges(prev,l.est))
     try{vfx.textoFlotante(scene,l.x,l.y-(l.alto||40)-20,c.text,{color:c.color,dur:900,sube:10,retraso:80})}catch{}
   }
   seen.set(l,cur);
  }
 };
 scene.events.on('update',tick);
 scene.events.once('shutdown',()=>scene.events.off('update',tick));
}
