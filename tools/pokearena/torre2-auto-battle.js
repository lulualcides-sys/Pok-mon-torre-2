import {WEATHER_MOVES,weatherSpeciesMultiplier} from './weather.js';
import {gen3Effectiveness,gen3Stab} from './gen3-types.js';
/* Optional single-player AUTO button backed by the native Poké Arena IA.
 * Kanto campaign starts ON; original Arena modes start OFF. No stat bonuses,
 * battle math, cooldown or approved VFX changes. */
// Campaign AUTO level 2: more proactive than the previous above-Hard
// profile. Native AI still owns attacks, dodges, energy and move cooldowns.
// NO native Maestro 35% hidden damage multiplier or player stat bonuses.
export const CAMPAIGN_AUTO_OFFENSIVE=Object.freeze({
 reaccion:.02,error:0,esquiva:.86,basicos:1,reflejo:.10,
 reflejoRival:.18,agresividad:1,juicio:1,umbralUlti:.60,ventaja:1
});
// These are actual native offensive decision thresholds in cerebros.js.
// Unlike the cfg.basicos field (projectile threat awareness), c.pBasico
// gates firing LMB; pConGanas/pSinGanas gate offensive RMB/Q decisions.
// Clone per-player brain, never mutate the source shared by enemy or Arena.
export function tuneCampaignAutoBrain(scene,brain){
 if(!scene?.datos?.torre2||!brain?.c||typeof brain.c!=='object')return brain;
 const c=brain.c;
 brain.c={...c,
  pBasico:Math.min(c.pBasico??.30,.14),
  pConGanas:Math.min(c.pConGanas??.30,.20),
  pSinGanas:Math.min(c.pSinGanas??.50,.34),
  pSeguro:Math.min(c.pSeguro??.85,.68),
  pAhorro:Math.min(c.pAhorro??.50,.08),
  reservaEnergia:Math.min(c.reservaEnergia??60,30),
  energiaTope:Math.min(c.energiaTope??95,72),
  pPlantarse:Math.min(c.pPlantarse??.50,.22),
  rodeo:Math.min(c.rodeo??.60,.36),
  lateral:Math.min(c.lateral??.25,.14),
  rangoBanda:Math.min(c.rangoBanda??25,18)
 };
 return brain;
}
// Native combat reuses one Phaser fighter instance when a new enemy is sent
// out. Prefer the active opposite-side fighter over a stale rival pointer;
// never aim at a defeated or allied member while a recall is underway.
export function livingCampaignOpponent(scene,actor){
 if(!actor)return null;
 const active=scene?.luchadores?.find(other=>
  other&&other!==actor&&Number(other.hp)>0&&!other.ko&&
  !(Number.isFinite(actor.lado)&&Number.isFinite(other.lado)&&
    actor.lado===other.lado));
 if(active)return active;
 const rival=actor.rival;
 return rival&&rival!==actor&&Number(rival.hp)>0&&!rival.ko?rival:null;
}
// Campaign AUTO only. Fill true native offensive gaps, never bypass move
// readiness, invent a skill, change damage, or override a chosen cast/dodge.
export function pressureCampaignAutoInput(scene,actor,input,brain=null){
 if(!scene?.datos?.torre2||scene.fase!=='lucha'||!actor||!input||
    typeof input!=='object'||input.esp||input.lmb||input.rmb||input.q||input.e||
    input.mega)return input;
 const foe=livingCampaignOpponent(scene,actor);
 if(!foe||foe.ko||!(Number(foe.hp)>0)||!(Number(actor.hp)>0)||
    !Number.isFinite(actor.x)||!Number.isFinite(actor.y)||
    !Number.isFinite(foe.x)||!Number.isFinite(foe.y))return input;
 const dx=foe.x-actor.x,dy=foe.y-actor.y,distance=Math.hypot(dx,dy);
 if(distance<1||distance>950)return input;
 const ux=dx/distance,uy=dy/distance;
 const basic=actor.kit?.lmb;
 const range=Number(basic?.alcance??basic?.largo??0);
 const basicReach=Number.isFinite(range)&&range>0?range:0;
 // No reckless pressure while badly hurt or the native AI is evading.
 const hpRatio=Number(actor.hpMax)>0?actor.hp/actor.hpMax:1;
 if(hpRatio<.32)return input;
 const danger=Array.isArray(scene.efectos)&&scene.efectos.some(effect=>
  effect?.vivo&&effect?.dueno&&effect.dueno!==actor&&
  Number.isFinite(effect.x)&&Number.isFinite(effect.y)&&
  Math.hypot(effect.x-actor.x,effect.y-actor.y)<85);
 let output=input;
 // Correct the old idle-only chase: native AI often circles sideways, so
 // the old check (movement magnitude < .12) was almost never reached.
 const approachAt=Math.max(55,Math.min(140,basicReach?basicReach*.76:75));
 // T19: a genuine Cerulean battle exposed a four-minute standoff against
 // Sandshrew at 15% HP while our healthy Geodude remained far away. The
 // original chase respected ANY backward native motion, even when the
 // opponent was nearly defeated. Close the gap only for a safe finisher;
 // never replace attacks, dodge, cooldowns, targeting or a risky retreat.
 const foeFraction=Number(foe.hpMax)>0?foe.hp/foe.hpMax:1;
 const finishChase=hpRatio>=.55&&foeFraction>0&&foeFraction<=.25&&
  distance>approachAt*1.5;
 if(hpRatio>=.43&&!danger&&distance>approachAt*1.15){
  const mx=Number(input.mx)||0,my=Number(input.my)||0;
  const magnitude=Math.hypot(mx,my);
  const forward=magnitude>.12?(mx*ux+my*uy)/magnitude:0;
  // Native defensive retreat is preserved unless a clearly weaker foe
  // has <=25% HP, our fighter is healthy and no projectile is nearby.
  if(magnitude<.12)output={...input,mx:ux,my:uy};
  else if((forward>=-.05&&forward<.60)||(finishChase&&forward<-.05)){
   const blend=finishChase?0.86:0.76;
   const wx=blend*ux+(1-blend)*mx/magnitude;
   const wy=blend*uy+(1-blend)*my/magnitude;
   const norm=Math.hypot(wx,wy)||1;
   output={...input,mx:wx/norm,my:wy/norm};
  }
 }
 // ACTUAL basic attack opportunity: native cooldown, energy, heat,
 // invulnerability and animation locks all remain enforced.
 if(!basic||basic.pendiente||basicReach<=0||distance>basicReach*.86||
    !(Number(actor.cd?.lmb)<=0)||!(Number(actor.energia)>=(basic.coste??0))||
    !Number.isFinite(actor.energia)||
    Number(actor.calor??0)>=(brain?.c?.calorTope??80)||
    actor.dash||actor.accion?.bloquea||
    actor.est?.aturdido||actor.est?.dormido||actor.est?.congelado||
    actor.est?.recarga||foe.est?.contra||foe.est?.disfraz||
    (foe.est?.invul?.hasta??0)>(actor.t??0)||
    (foe.est?.vuelo?.hasta??0)>(actor.t??0))return output;
 // A pressured attack must face the live foe. Native IA may be holding a
 // pre-switch aim from the previous enemy. Only update aim when this helper
 // added LMB; never override a native skill, dash, dodge or manual controls.
 return {...output,lmb:true,ax:foe.x,ay:foe.y};
}
// Filter ALL native weather requests, not just our own suggestions.
// Otherwise the source IA can choose Rain Dance every time RMB/Q is ready,
// even when rain is active, and starve the battle of damaging attacks.
export function chooseCampaignAutoWeatherInput(scene,actor,input){
 if(!scene?.datos?.torre2||scene.fase!=='lucha'||scene.pausado||
   scene.__torre2Changing||scene.__torre2BattleBagOpen||
   scene.__torre2BallTransitions||scene.__torre2CaptureBusy||
   !actor||!input||typeof input!=='object'||actor.ko||
   !(Number(actor.hp)>0)||!(Number(actor.hpMax)>0)||
   actor.hp/actor.hpMax<.35||actor.dash||
   actor.accion?.bloquea||actor.est?.aturdido||
   actor.est?.dormido||actor.est?.congelado||actor.est?.recarga||
   input.esp||input.mega)return input;
 const foe=livingCampaignOpponent(scene,actor);
 if(!foe||!Array.isArray(actor.tipos)||!actor.tipos.length||
   !Array.isArray(foe.tipos)||!foe.tipos.length)return input;
 const weather=scene.__torre2Weather;
 if(!weather||typeof weather.kind!=='string')return input;
 const weatherSlots=['rmb','q','e'].filter(slot=>
  Boolean(WEATHER_MOVES[actor.kit?.[slot]?.nombre]));
 if(!weatherSlots.length)return input;
 const score=kind=>{
  if(!kind||kind==='none')return 0;
  const status={kind,remaining:20};
  const own=weatherSpeciesMultiplier(status,actor.tipos);
  const rival=weatherSpeciesMultiplier(status,foe.tipos);
  return (own-1)+(1-rival)*.75;
 };
 const existing=Number(weather.remaining)>0?weather.kind:'none';
 const baseline=score(existing);
 const foeHealth=Number(foe.hpMax)>0?foe.hp/foe.hpMax:1;
 const danger=()=>Array.isArray(scene.efectos)&&scene.efectos.some(effect=>
  effect?.vivo&&effect?.dueno&&effect.dueno!==actor&&
  Number.isFinite(effect.x)&&Number.isFinite(effect.y)&&
  Math.hypot(effect.x-actor.x,effect.y-actor.y)<95);
 const canCast=slot=>{
  // Weather is a setup action, never a charged finisher (E).
  if(slot==='e'||foeHealth<=.40)return false;
  const move=actor.kit?.[slot],kind=WEATHER_MOVES[move?.nombre];
  if(!kind||!move.forma||move.pendiente||move.torre2Unavailable||
     existing===kind)return false;
  const advantage=score(kind),gain=advantage-baseline;
  // Only cast if the net type matchup improves. Do not refresh an active
  // weather in its last seconds; attack until it naturally expires.
  if((advantage<.12&&!(baseline<-.15&&advantage>=0))||
     gain<.12)return false;
  if(!Number.isFinite(actor.cd?.[slot])||actor.cd[slot]>0||
     !Number.isFinite(actor.energia)||actor.energia<Number(move.coste||0)||
     Number(actor.calor??0)>=80||danger())return false;
  return true;
 };
 const nativeWeather=weatherSlots.filter(slot=>Boolean(input[slot]));
 const nativeOffense=['rmb','q','e'].some(slot=>
  input[slot]&&!weatherSlots.includes(slot));
 if(nativeWeather.length){
  // An actual damaging skill or charged finisher always wins over weather.
  const selected=!nativeOffense&&nativeWeather.find(canCast);
  if(selected){
   // Preserve an already legal single native weather decision verbatim.
   if(nativeWeather.length===1&&!input.lmb)return input;
   return {...input,lmb:false,rmb:selected==='rmb',
    q:selected==='q',e:false,mega:false};
  }
  const filtered={...input};
  for(const slot of nativeWeather)filtered[slot]=false;
  // Do not re-select another weather after rejecting the native IA's
  // request. The next stage can now use a real ready offensive skill.
  return filtered;
 }
 if(nativeOffense||input.rmb||input.q||input.e)return input;
 // A native basic already in actual range is more useful than setup.
 const basic=actor.kit?.lmb;
 const basicRange=Number(basic?.alcance??basic?.largo??0);
 const distance=Math.hypot(Number(foe.x)-Number(actor.x),
  Number(foe.y)-Number(actor.y));
 if(input.lmb&&Number.isFinite(distance)&&basicRange>0&&
    distance<=basicRange*.85)return input;
 // No automatic weather on a nearly defeated target or during danger.
 for(const slot of ['rmb','q']){
  if(canCast(slot))return {...input,lmb:false,rmb:slot==='rmb',
   q:slot==='q',e:false,mega:false};
 }
 return input;
}
// Prefer REAL equipped damage skills whenever the native IA would idle,
// attack beyond LMB reach or waste a frame trying to repeat climate.
// Native energy, cooldowns, action locks, range and approved VFX remain
// authoritative. Never fabricate an attack, equip a move or use ULT here.
export function pressureCampaignAutoSkillInput(scene,actor,input,brain=null){
 if(!scene?.datos?.torre2||scene.fase!=='lucha'||scene.pausado||
   scene.__torre2Changing||scene.__torre2BattleBagOpen||
   scene.__torre2BallTransitions||scene.__torre2CaptureBusy||
   !actor||!input||typeof input!=='object'||input.esp||input.mega||
   input.rmb||input.q||input.e||actor.ko||actor.dash||
   actor.accion?.bloquea||actor.est?.aturdido||
   actor.est?.dormido||actor.est?.congelado||actor.est?.recarga||
   !(Number(actor.hp)>0)||!(Number(actor.hpMax)>0)||
   actor.hp/actor.hpMax<.38||
   !Number.isFinite(actor.energia)||
   Number(actor.calor??0)>=(brain?.c?.calorTope??80))return input;
 const foe=livingCampaignOpponent(scene,actor);
 if(!foe||!Number.isFinite(foe.x)||!Number.isFinite(foe.y)||
   !Number.isFinite(actor.x)||!Number.isFinite(actor.y)||
   foe.est?.contra||foe.est?.disfraz||
   (foe.est?.invul?.hasta??0)>(actor.t??0)||
   (foe.est?.vuelo?.hasta??0)>(actor.t??0))return input;
 const distance=Math.hypot(foe.x-actor.x,foe.y-actor.y);
 const basic=actor.kit?.lmb;
 const basicRange=Number(basic?.alcance??basic?.largo??0);
 if(input.lmb&&basicRange>0&&distance<=basicRange*.85)return input;
 const skills=['rmb','q'].map(slot=>({slot,move:actor.kit?.[slot]}))
  .filter(({slot,move})=>{
   if(!move||!move.forma||move.pendiente||move.torre2Unavailable||
      WEATHER_MOVES[move.nombre]||move.ulti||!(Number(move.dano)>0)||
      !Number.isFinite(actor.cd?.[slot])||actor.cd[slot]>0||
      actor.energia<Number(move.coste||0))return false;
   const range=Number(move.alcance??move.largo??165);
   return Number.isFinite(range)&&range>0&&distance<=range*.85;
  }).sort((a,b)=>Number(b.move.dano)-Number(a.move.dano));
 if(!skills.length)return input;
 const chosen=skills[0].slot;
 return {...input,lmb:false,rmb:chosen==='rmb',q:chosen==='q',
  ax:foe.x,ay:foe.y};
}
export const campaignAutoProfile=scene=>scene?.datos?.torre2?
 CAMPAIGN_AUTO_OFFENSIVE:'normal';
// League is a separate NATIVE offline mode, not the Kanto campaign. Its
// AUTO may evolve, but never changes the original species, moves, VFX or stats.
const LEAGUE_MODES=new Set(['liga','league']);
export const isLeagueAutoBattle=scene=>{
 const d=scene?.datos;
 return Boolean(d&&!d.torre2&&(LEAGUE_MODES.has(String(d.modo||'').toLowerCase())||
  d.league===true||d.liga===true||
  (d.liga&&typeof d.liga==='object')||
  // Tournament and Gyms run the native 'cpu' scene against trainer teams, so
  // AUTO dropped the evolution input there (owner 2026-12-22: same as League).
  Boolean(d.torneo)||Boolean(d.gimnasio)));
};
// Owner 2026-12-22: AUTO evolves and plays the League tactics in EVERY offline
// mode except the Kanto campaign (its evolutions belong to the save).
export const isEvolvingAutoBattle=scene=>!scene?.datos?.torre2&&
 (isLeagueAutoBattle(scene)||autoBattleAllowed(scene));
// Arena and Survivors put many fighters on the field: the native IA picks its
// own target there, so the 1v1 chase and move assists stay out of its way.
const isDuel=scene=>!(scene?.luchadores?.length>2);
// Gyms keep starting in manual, as before; League and Tournament start in AUTO.
const autoStartsOn=scene=>Boolean(scene.datos?.torre2)||
 (isLeagueAutoBattle(scene)&&!scene.datos.gimnasio);
// Aggressive decision-making only; NO Maestro damage, speed or energy buffs.
export const LEAGUE_AUTO_TACTICAL=Object.freeze({
 reaccion:.03,error:0,esquiva:.84,basicos:1,reflejo:.12,
 reflejoRival:.16,agresividad:.96,juicio:1,umbralUlti:.62,ventaja:1
});
export function tuneLeagueAutoBrain(scene,brain){
 if(!isEvolvingAutoBattle(scene)||!brain?.c||typeof brain.c!=='object')return brain;
 const c=brain.c;
 brain.c={...c,
  pBasico:Math.min(c.pBasico??.30,.17),
  pConGanas:Math.min(c.pConGanas??.30,.20),
  pSinGanas:Math.min(c.pSinGanas??.50,.34),
  pAhorro:Math.min(c.pAhorro??.50,.14),
  reservaEnergia:Math.min(c.reservaEnergia??60,35),
  pPlantarse:Math.min(c.pPlantarse??.50,.25),
  rangoBanda:Math.min(c.rangoBanda??25,19)
 };
 return brain;
}
// Supplement genuine native IA gaps during League only. The original fight
// engine still enforces timing, aim, energy, cooldown, dodge, status and EVO.
// Wobbuffet uses reactive moves with zero direct damage and zero range.
// Native damage-only tactical scoring suppresses all four attacks; pick a
// ready counter based on genuine incoming damage (or foe's current kit),
// without inventing contact, altering cooldowns or touching manual/PvP.
export function wobbuffetAutoInput(scene,actor,input){
 const d=scene?.datos||{};
 const mode=String(d.modo||'').toLowerCase();
 if(!actor||actor.def?.id!=='wobbuffet'||d.torre2||d.online||
    d.ranked||scene.enLinea||scene.red||scene.sim||
    !(['cpu','arena','entreno','liga','league'].includes(mode)||
      isLeagueAutoBattle(scene))||
    scene.fase!=='lucha'||scene.pausado||actor.ko||
    !(Number(actor.hp)>0)||actor.accion?.bloquea||actor.dash||
    actor.est?.aturdido||actor.est?.dormido||actor.est?.congelado||
    !input||typeof input!=='object'||input.esp||input.mega||
    input.lmb||input.rmb||input.q||input.e)return input;
 const foe=livingCampaignOpponent(scene,actor);
 if(!foe||foe.ko||!(Number(foe.hp)>0))return input;
 const moves=['lmb','rmb','q','e'];
 const ready=slot=>{
  const h=actor.kit?.[slot];
  return !!h?.forma&&!h.pendiente&&!h.torre2Unavailable&&
   Number.isFinite(actor.cd?.[slot])&&actor.cd[slot]<=0&&
   Number.isFinite(actor.energia)&&
   actor.energia>=Number(h.coste??0)&&
   (!h.ulti||Number(actor.ulti??0)>=100);
 };
 const last=actor.__torre2WobbuffetLastHit;
 const hitRecent=last&&Number(actor.t)-last.at>=0&&
  Number(actor.t)-last.at<=1.2;
 // The native engine may expose physical/special with categoria or by Gen III type.
 const physicalTypes=new Set(['NORMAL','FIGHTING','FLYING','POISON','GROUND',
  'ROCK','BUG','GHOST','STEEL']);
 const enemyMoves=['lmb','rmb','q','e'].map(k=>foe.kit?.[k])
  .filter(m=>m?.forma&&Number(m.dano)>0);
 const physicalThreat=enemyMoves.some(m=>physicalTypes.has(m.tipo));
 const specialThreat=enemyMoves.some(m=>!physicalTypes.has(m.tipo));
 let slot=null;
 if(actor.hp/Math.max(1,actor.hpMax)<.22&&ready('e'))slot='e';
 else if(hitRecent&&last.category==='SPECIAL'&&ready('rmb'))slot='rmb';
 else if(hitRecent&&last.category==='PHYSICAL'&&ready('lmb'))slot='lmb';
 else if(physicalThreat&&ready('lmb'))slot='lmb';
 else if(specialThreat&&ready('rmb'))slot='rmb';
 else if(ready('q')&&!actor.est?.torre2WobbuffetSafeguard)slot='q';
 else if(ready('lmb'))slot='lmb';
 else if(ready('rmb'))slot='rmb';
 if(!slot)return input;
 return {...input,lmb:slot==='lmb',rmb:slot==='rmb',
  q:slot==='q',e:slot==='e',ax:foe.x,ay:foe.y};
}
// Owner 2026-12-22: AUTO also swaps Pokémon. It uses the SAME request as the
// player's swap key (Equipo.pedir): 25 s recharge, next living member, normal
// recall animation. Native CPU rules plus a type matchup the CPU ignores.
const memberTypes=m=>(m?.etapa>0?m.def?.evoluciones?.[m.etapa-1]?.tipos:null)||m?.def?.tipos||[];
const bestHit=(from,to)=>!from.length||!to.length?1:Math.max(...from.map(t=>gen3Effectiveness(t,to)));
export const matchupEdge=(mine,foe)=>Math.max(.25,bestHit(mine,foe))/Math.max(.25,bestHit(foe,mine));
export function autoSwapReason(scene,actor,ai=null){
 const team=scene?.equipo,side=actor?.lado;
 if(!isEvolvingAutoBattle(scene)||scene.fase!=='lucha'||scene.pausado||
    typeof team?.puedeCambiar!=='function'||!team.puedeCambiar(side)||
    !(Number(actor.hp)>0)||!(Number(actor.hpMax)>0))return null;
 const next=team.miembros?.[side]?.[team.siguiente(side)];
 if(!next||next.ko)return null;
 const hp=actor.hp/actor.hpMax,nextHp=next.hp==null?1:next.hp/next.hpMax;
 // Leave the field just before an incoming ULT lands, like the native CPU.
 if(hp<.75&&nextHp>=.3&&ai?.ultiEncima?.())return 'ulti';
 if(actor.accion||actor.dash)return null;
 const foe=actor.rival;
 if(!foe||foe.ko||!(Number(foe.hp)>0))return null;
 const foeHp=foe.hp/foe.hpMax;
 if(foeHp<.2&&foeHp<hp)return null; // finish it instead
 if(hp<.3&&nextHp>hp+.3)return 'rescate';
 if(!scene.prorroga&&hp<.2&&nextHp>.41)return 'descanso';
 // Type swap only when it clearly pays: never give up a Mega, a ready ULT or
 // evolution, nor bring in somebody hurt or less evolved.
 if(actor.mega||actor.puedeMega||actor.puedeEvolucionar||actor.ultiLista||
    nextHp<.6||(next.etapa??0)<(actor.etapa??0))return null;
 const types=foe.tipos||[];
 return matchupEdge(memberTypes(next),types)>=matchupEdge(actor.tipos||[],types)*2&&
  matchupEdge(actor.tipos||[],types)<1?'tipo':null;
}
export function improveLeagueAutoInput(scene,actor,input){
 if(!isEvolvingAutoBattle(scene)||scene?.fase!=='lucha'||scene.pausado||
    scene.__torre2Changing||!actor||!input||typeof input!=='object'||
    actor.ko||!(Number(actor.hp)>0)||actor.accion?.bloquea||actor.dash||
    actor.est?.aturdido||actor.est?.dormido||actor.est?.congelado||
    actor.est?.recarga)return input;
 // The old AUTO unconditionally erased 'mega'. Pass the native IA request,
 // and make evolution an actual priority once the native readiness getter
 // approves it. Do not create forms or bypass the evolution meter.
 if(input.mega)return input;
 // When evolution is ready, choose it before any offensive ability.
 // Keep the native dodge untouched; its evasive timing is safety critical.
 if(!input.esp&&(actor.puedeEvolucionar===true||actor.puedeMega===true))
  return {...input,lmb:false,rmb:false,q:false,e:false,mega:true};
 if(!isDuel(scene)||input.esp||input.rmb||input.q||input.e)return input;
 const foe=livingCampaignOpponent(scene,actor);
 if(!foe||!Number.isFinite(actor.x)||!Number.isFinite(actor.y)||
    !Number.isFinite(foe.x)||!Number.isFinite(foe.y)||
    foe.est?.contra||foe.est?.disfraz||
    (foe.est?.invul?.hasta??0)>(actor.t??0)||
    (foe.est?.vuelo?.hasta??0)>(actor.t??0))return input;
 const dx=foe.x-actor.x,dy=foe.y-actor.y,d=Math.hypot(dx,dy);
 if(d<1||d>950)return input;
 const hpRatio=Number(actor.hpMax)>0?actor.hp/actor.hpMax:1;
 let out=input;
 const basic=actor.kit?.lmb;
 const reach=Number(basic?.alcance??basic?.largo??0);
 const approachAt=Math.max(75,Math.min(155,reach>0?reach*.76:90));
 const danger=Array.isArray(scene.efectos)&&scene.efectos.some(f=>
  f?.vivo&&f.dueno&&f.dueno!==actor&&Number.isFinite(f.x)&&
  Number.isFinite(f.y)&&Math.hypot(f.x-actor.x,f.y-actor.y)<100);
 // Avoid the common sideways standoff, but keep all native retreats, dodges
 // and defensive decisions when hurt or under projectile pressure.
 if(hpRatio>=.48&&!danger&&d>approachAt*1.15){
  const mx=Number(input.mx)||0,my=Number(input.my)||0,mag=Math.hypot(mx,my);
  const ux=dx/d,uy=dy/d,forward=mag>.12?(mx*ux+my*uy)/mag:0;
  if(mag<.12)out={...out,mx:ux,my:uy};
  else if(forward>=-.05&&forward<.55){
   const x=.74*ux+.26*mx/mag,y=.74*uy+.26*my/mag,n=Math.hypot(x,y)||1;
   out={...out,mx:x/n,my:y/n};
  }
 }
 if(input.lmb&&reach>0&&d<=reach*.84)return out;
 if(hpRatio<.28||!Number.isFinite(actor.energia)||
    Number(actor.calor??0)>=80)return out;
 const score=move=>{
  const effect=Array.isArray(foe.tipos)&&foe.tipos.length?
    gen3Effectiveness(move.tipo,foe.tipos):1;
  const stab=Array.isArray(actor.tipos)?gen3Stab(move.tipo,actor.tipos):1;
  return Number(move.dano)*effect*stab;
 };
 const options=['rmb','q'].map(slot=>({slot,move:actor.kit?.[slot]}))
  .filter(({slot,move})=>{
   if(!move?.forma||move.pendiente||move.torre2Unavailable||
      move.ulti||!(Number(move.dano)>0)||!(Number(move.alcance??move.largo??0)>0)||
      d>Number(move.alcance??move.largo)*.84||
      !Number.isFinite(actor.cd?.[slot])||actor.cd[slot]>0)return false;
   const cost=Number(move.coste??0);
   return Number.isFinite(cost)&&cost>=0&&actor.energia>=cost;
  }).map(item=>({...item,score:score(item.move)}))
  .filter(item=>Number.isFinite(item.score)&&item.score>0)
  .sort((a,b)=>b.score-a.score);
 if(!options.length)return out;
 // Do not replace a currently useful native basic with a weaker skill.
 const basicScore=basic&&d<=reach*.84?score(basic):0;
 if(input.lmb&&options[0].score<=basicScore*1.15)return out;
 const chosen=options[0].slot;
 return {...out,lmb:false,rmb:chosen==='rmb',q:chosen==='q',
  ax:foe.x,ay:foe.y};
}

const OFFLINE_MODES=new Set(['cpu','entreno','arena','liga','league']);
const HUMAN_TYPES=new Set(['kbm','tactil','teclado2']);
const isHuman=c=>HUMAN_TYPES.has(c?.tipo)||/^pad[0-9]+$/.test(c?.tipo||'');
export function autoBattleAllowed(scene){
 const d=scene?.datos;
 if(!d||scene.sim||scene.enLinea||scene.red||d.online||d.ranked||d.registro||
    ['online','versus','demo','replay'].includes(d.modo))return false;
 return OFFLINE_MODES.has(d.modo)||isLeagueAutoBattle(scene)||Boolean(d.torre2);
}
export function manualFighterControl(scene){
 if(!Array.isArray(scene?.controles))return null;
 return scene.controles.find(c=>isHuman(c)&&c.l&&!c.l.remoto&&typeof c.leer==='function')||null;
}
export function installAutoBattle(scene,makeNativeAI){
 if(!autoBattleAllowed(scene)||scene.__torre2AutoMode||
    typeof makeNativeAI!=='function')return null;
 // AUTO is strictly single-player. Never commandeer a local multiplayer
 // participant or let one human's toggle affect another human's fighter.
 if((scene.controles||[]).filter(isHuman).length!==1)return null;
 const original=manualFighterControl(scene);
 if(!original)return null;
 // Original Arena stores an evolution FAMILY in def.id and the evolved form
 // in etapa. Both must be part of the key (e.g. Squirtle -> Wartortle).
 const fighterSpecies=actor=>String(actor?.def?.id||actor?.dex||'')+':'+String(actor?.etapa??0);
 const state={enabled:autoStartsOn(scene),control:original,read:original.leer,
  ai:tuneLeagueAutoBrain(scene,tuneCampaignAutoBrain(scene,makeNativeAI(original.l))),
  autoActor:original.l,autoSpecies:fighterSpecies(original.l),
  autoOpponent:livingCampaignOpponent(scene,original.l),
  autoOpponentSpecies:fighterSpecies(livingCampaignOpponent(scene,original.l)),
  diagnostics:{reads:0,playerRebinds:0,foeRebinds:0,
   swaps:{},nativeNoInput:0,assistedBasicFrames:0,assistedChaseFrames:0,
   assistedSkillFrames:0,suppressedWeatherFrames:0},
  button:null, label:null, zone:null,cleaned:false};
 if(typeof state.ai?.leer!=='function')throw Error('Native Poké Arena IA missing');
 const safeRead=function(dt,...args){
  if(!state.enabled||state.cleaned||scene.pausado||scene.fase!=='lucha')
   return state.read.call(this,dt,...args);
  // The Kanto party uses reiniciar() on the SAME Luchador after each KO/switch.
  // Its native IA may retain decision state from the previous species even
  // though the actor reference is unchanged. Recreate the original native IA
  // only at a genuine new species/actor boundary, preserving normal inputs,
  // cooldowns, damage, energy and every approved move/VFX.
  const fighter=original.l;
  const foe=livingCampaignOpponent(scene,fighter);
  if(scene.datos?.torre2||isLeagueAutoBattle(scene)||scene.equipo){
   const species=fighterSpecies(fighter),foeSpecies=fighterSpecies(foe);
   const playerChanged=fighter!==state.autoActor||species!==state.autoSpecies;
   const foeChanged=isDuel(scene)&&
    (foe!==state.autoOpponent||foeSpecies!==state.autoOpponentSpecies);
   // Reset tactical memory after either *side* is recalled. Native fighters
   // may be reused in place; resetting only for player switches leaves stale
   // target/attack decisions after Brock sends out Onix or a rival switches.
   if(fighter&&(playerChanged||foeChanged)){
    const ai=makeNativeAI(fighter);
    if(typeof ai?.leer!=='function')throw Error('Native Poké Arena IA missing after party switch');
    state.ai=tuneLeagueAutoBrain(scene,tuneCampaignAutoBrain(scene,ai));
    state.autoActor=fighter;state.autoSpecies=species;
    state.autoOpponent=foe;state.autoOpponentSpecies=foeSpecies;
    if(playerChanged)state.diagnostics.playerRebinds++;
    if(foeChanged)state.diagnostics.foeRebinds++;
   }
  }
  // Keep a bounded in-memory diagnostic for real browser failures. Frame
  // counts are NOT hit counts or proof of damage. No console spam/log arrays.
  const stats=state.diagnostics;stats.reads++;
  const swap=autoSwapReason(scene,fighter,state.ai);
  if(swap&&scene.equipo.pedir(fighter.lado))stats.swaps[swap]=(stats.swaps[swap]||0)+1;
  const step=Number(dt);
  const it=state.ai.leer(Number.isFinite(step)&&step>0?Math.max(.001,Math.min(.10,step)):1/60);
  if(!it||typeof it!=='object'){
   // Preserve the approved original Arena AUTO: native AI null falls back
   // to the human reader there. Only campaign AUTO neutralizes stale touch.
   if(!scene.datos?.torre2&&!isLeagueAutoBattle(scene))return state.read.call(this,dt,...args);
   stats.nativeNoInput++;
   return {mx:0,my:0,ax:foe?.x??fighter?.x??0,
    ay:foe?.y??fighter?.y??0,lmb:false,rmb:false,q:false,
    e:false,esp:false,mega:false};
  }
  const leagueAware=improveLeagueAutoInput(scene,fighter,it);
  const reactive=wobbuffetAutoInput(scene,fighter,leagueAware);
  const weatherAware=chooseCampaignAutoWeatherInput(scene,fighter,reactive);
  const skilled=pressureCampaignAutoSkillInput(scene,fighter,weatherAware,state.ai);
  const pressured=pressureCampaignAutoInput(scene,fighter,skilled,state.ai);
  if(!it.lmb&&pressured.lmb)stats.assistedBasicFrames++;
  if(pressured.mx!==it.mx||pressured.my!==it.my)stats.assistedChaseFrames++;
  if((!it.q&&pressured.q)||(!it.rmb&&pressured.rmb))stats.assistedSkillFrames++;
  if(['rmb','q','e'].some(slot=>it[slot]&&
    WEATHER_MOVES[fighter.kit?.[slot]?.nombre]&&!pressured[slot]))
   stats.suppressedWeatherFrames++;
  return {...pressured,mega:isEvolvingAutoBattle(scene)?Boolean(pressured.mega):false};
 };
 original.leer=safeRead;
 scene.__torre2AutoMode=state;
 const bg=scene.add.rectangle(579,146,56,22,0x161f2d,.92)
  .setStrokeStyle(1,0x9eacbe,.95).setDepth(9850);
 const text=scene.add.text(579,146,'AUTO',{fontFamily:'monospace',fontSize:'10px',
  fontStyle:'bold',color:'#dce5ef',stroke:'#111827',strokeThickness:2})
  .setOrigin(.5).setDepth(9852);
 const hot=scene.add.zone(579,146,66,36).setDepth(9853).setInteractive({useHandCursor:true});
 state.button=bg;state.label=text;state.zone=hot;
 function refresh(){
  bg.setFillStyle(state.enabled?0x164b35:0x161f2d,.94);
  bg.setStrokeStyle(1,state.enabled?0x5af4a0:0x9eacbe,.95);
  text.setText(state.enabled?'AUTO ✓':'AUTO').setColor(state.enabled?'#baffd2':'#dce5ef');
 }
 refresh(); // Kanto starts ON; other offline modes remain manual by default.
 hot.on('pointerdown',(_p,_x,_y,event)=>{
  event?.stopPropagation?.();
  if(state.cleaned||scene.fase==='fin'||scene.sim)return;
  state.enabled=!state.enabled;
  refresh();
 });
 const keyboard=scene.input?.keyboard;
 const hotkey=event=>{
  if(event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
  if(scene.fase==='fin'||state.cleaned)return;
  state.enabled=!state.enabled;
  refresh();
 };
 keyboard?.on('keydown-KeyB',hotkey);
 const sync=()=>{
  if(state.cleaned)return;
  const visible=scene.fase!=='fin';
  bg.setVisible(visible);text.setVisible(visible);hot.setActive(visible);
  if(!visible)state.enabled=false;
  // UI objects use the 640×360 battle's LOGICAL coordinates.
  // Previous camera-based viewport shift could place the button outside
  // the scene (x=699 on 760px canvas), especially on wide/mobile screens.
  // ScaleManager/Chrome scales this logical anchor automatically.
  // Y=146 keeps the touch target clear of the battle Bag's upper-right
  // x=565/y=92 activation zone; the controls must never steal each tap.
  const px=579;
  bg.setX(px);text.setX(px);hot.setX(px);
 };
 scene.events?.on('postupdate',sync);
 const destroy=()=>{
  if(state.cleaned)return;
  state.cleaned=true;state.enabled=false;
  if(original.leer===safeRead)original.leer=state.read;
  keyboard?.off('keydown-KeyB',hotkey);
  scene.events?.off('postupdate',sync);
  scene.events?.off('shutdown',destroy);
  scene.events?.off('destroy',destroy);
  hot.removeAllListeners?.();
  hot.destroy();text.destroy();bg.destroy();
  if(scene.__torre2AutoMode===state)scene.__torre2AutoMode=null;
 };
 scene.events?.once('shutdown',destroy);
 scene.events?.once('destroy',destroy);
 sync();
 return state;
}
// CPU fighters are driven directly by native controller.leer(), not the
// player's AUTO wrapper. Install the same safe reactive chooser only on
// Wobbuffet's offline IA controller. Manual controls are never patched.
export function bindWobbuffetCpuAI(scene){
 const d=scene?.datos||{},mode=String(d.modo||'').toLowerCase();
 if(scene.enLinea||scene.red||scene.sim||d.online||d.ranked||
    d.torre2||['versus','online','replay'].includes(mode))return 0;
 let patched=0;
 for(const c of scene.controles||[]){
  if(!c||c.tipo!=='ia'||typeof c.leer!=='function'||c.__torre2WobbuffetPatched)continue;
  const original=c.leer;
  c.leer=function(dt,...args){
   const next=original.call(this,dt,...args);
   return wobbuffetAutoInput(scene,this.l,next);
  };
  c.__torre2WobbuffetPatched=true;patched++;
 }
 return patched;
}
export function bindAutoBattleToScene(Scene,IA){
 if(typeof Scene?.prototype?.create!=='function'||typeof IA!=='function')
  throw Error('Original Phaser scene and Poké Arena IA required');
 if(Object.hasOwn(Scene.prototype,'__torre2AutoPatched'))return;
 const original=Scene.prototype.create;
 Scene.prototype.create=function(...args){
  const result=original.apply(this,args);
  bindWobbuffetCpuAI(this);
  // Campaign AUTO: stronger-than-Hard tactical parameters ONLY for the
  // player AUTO brain. No bonus damage, speed, energy, cooldown or VFX changes.
  // Manual control and the original Arena AUTO still use their old settings.
  const tactic=isEvolvingAutoBattle(this)?LEAGUE_AUTO_TACTICAL:campaignAutoProfile(this);
  const install=()=>installAutoBattle(this,fighter=>new IA(fighter,tactic));
  if(!install()&&autoBattleAllowed(this)&&!this.__torre2AutoRetry){
   // Campaign/Phaser may create the player controller AFTER create().
   // Try again on later native game frames without replacing controllers,
   // bypassing move cooldowns or installing duplicate hit areas.
   const scene=this;let tries=0,active=true;
   const stop=()=>{
    if(!active)return;
    active=false;scene.game?.events?.off('step',retry);
    if(scene.__torre2AutoRetry===stop)scene.__torre2AutoRetry=null;
   };
   const retry=()=>{
    if(!active)return;
    if(++tries>120||!autoBattleAllowed(scene)||
       (scene.scene?.isActive&& !scene.scene.isActive()))return stop();
    if(install())stop();
   };
   if(scene.game?.events?.on){
    scene.__torre2AutoRetry=stop;
    scene.game.events.on('step',retry);
    scene.events?.once('shutdown',stop);
    scene.events?.once('destroy',stop);
   }
  }
  return result;
 };
 Object.defineProperty(Scene.prototype,'__torre2AutoPatched',{value:true,configurable:false});
}
