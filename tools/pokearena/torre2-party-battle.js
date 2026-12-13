import {installStatusCallouts} from './status-callouts.js';
import {createTrainerStrategy,chooseTrainerSwitch,pressureGymLeaderInput} from './trainer-strategy.js';
import {improveGymLeaderLoadout} from './gym-leader-loadouts.js';
import {gen3Effectiveness} from './gen3-types.js';
import {createWeather,setWeather,tickWeather,WEATHER_NAMES} from './weather.js';
import {installWeatherPixels} from './weather-pixels.js';
import {installWeatherStatusFloat} from './weather-status-float.js';
import {installCampaignMoveLabelGuard} from './combat-visual-guard.js';
import {serializeGen3Status,restoreGen3Status,statusLabel} from './gen3-status.js';
import {trainerInventory,createTrainerItems,trainerItemStep,TRAINER_ITEM_RULES} from './trainer-items.js';
import {clearDepartingCombat} from './combat-boundary.js';
/* Pokémon Torre 2 — party battles, campaign only.
 * The original Phaser combat/VFX remain untouched. Manual switching and
 * knockouts transition to the next Pokémon without advancing trainer progress.
 * The fight ends only when one entire party is defeated.
 */
import {STAGES,campaignStarter,rivalChampionTeam,trainerSpeciesForLevel,readCampaign,recordSeen,saveCampaign} from './campaign-core.js';
import {resolveLoadout,availableMoves,campaignMoveSlotReason,TEST_LIBRARY} from './move-pool.js';
import {SURGE_LEADER_LOADOUTS} from './surge3/catalog.js';
import {buscar,etapaDe} from '../datos.js';
import {drawCaptureBall} from './capture-arena.js';
import {originalBallSprite} from './ball-sprites.js';
import {installBattleBag} from './battle-bag.js';
import {animateBallActor} from './ball-choreography.js';
import {installArenaTrainers} from './arena-trainers.js';
import {installTerrain} from './terrain.js';
import {installBattleSpeed} from './battle-speed.js';
import {timeOfDay,ARENA_SHADE} from './world.js';
import {LIENZO} from '../arena.js';
import {playerSpriteId} from './frlg-npc.js';
import {installShinyEntrance} from './shiny-fx.js';
import {regionalTrainerPartySize,regionalTrainerParty} from './torre2-trainer-rosters.js';

const clamp=v=>Math.max(0,Math.min(100,Number(v)||0));
const label=(scene,x,y,value,size=10,color='#fff3cd',depth=2482)=>{
 return scene.add.text(x,y,value,{fontFamily:'Pixelify Sans,monospace',
  fontSize:size+'px',fontStyle:'bold',color,stroke:'#031628',
  strokeThickness:3}).setDepth(depth).setOrigin(.5);
};
export function createPartyMatch(state,opponent,wild=false){
 const friend=state.team.slice(0,6).map(m=>({
  id:m.id,uid:m.uid,shiny:m.shiny===true,level:m.progression?.level||5,
  hp:clamp(m.hp??100),status:m.status??null,loadout:resolveLoadout(m),
  // Individual traits (individuality.js): potential, hidden ability, item.
  heldItem:m.heldItem??null,...(m.potential?{potential:m.potential}:{}),
  ...(m.nickname?{nickname:m.nickname}:{}),
  ...(m.hiddenAbility!==undefined?{hiddenAbility:m.hiddenAbility}:{})
 }));
 const gym=STAGES[state.stage];
 const pool=gym?.enemy||[opponent.id];
 const leaderTeam=!wild&&opponent.leader&&Array.isArray(gym?.leaderTeam)?
  (state.stage===12?rivalChampionTeam(campaignStarter(state)):gym.leaderTeam):null;
 const count=wild?1:leaderTeam?leaderTeam.length:opponent.leader?
  Math.min(6,state.stage>=8?4:state.stage>=4?3:2):
  regionalTrainerPartySize(state.stage,state.trainer);
 const regionalParty=regionalTrainerParty(state.stage,state.trainer,opponent.id,count,
  opponent.kind);
 const foes=Array.from({length:count},(_,i)=>{
  const baseId=leaderTeam?leaderTeam[i]:regionalParty[i]||
   pool[(state.trainer+i)%pool.length]||opponent.id;
  // The true gym ace is the LAST enemy, not the first. Preserves 15/17
  // trainer checkpoints and saved opponent indices for existing journeys.
  const level=leaderTeam&&Array.isArray(gym.leaderLevels)?
   gym.leaderLevels[i]:leaderTeam&&i<count-1?
   Math.max(7,opponent.level-(count-i)*2):opponent.level;
  // Only trainer NPCs evolve by level before the match. Keep authored gym
  // lineups and wild species exactly as selected, with matching real VFX.
  const id=wild||leaderTeam?baseId:trainerSpeciesForLevel(baseId,level);
  const loadout=resolveLoadout({id,progression:{species:id,level}});
  if(leaderTeam&&state.stage===2&&SURGE_LEADER_LOADOUTS[id]){
   // Keep each member's distinct electric tactics and real native VFX:
   // basic attack, utility and an E-only finisher with appropriate weight.
   // This affects only Lt. Surge's trainer party, not player movesets.
   const role=['lmb','rmb','q','e'];
   SURGE_LEADER_LOADOUTS[id].forEach((name,index)=>{
    const move=TEST_LIBRARY.find(m=>m.nombre===name);
    if(!move)throw Error('Lt. Surge needs real VFX for '+name);
    loadout[role[index]]={...move,pendiente:false,
     ...(index===3?{ulti:true}:{})};
   });
  }
  const finalLoadout=leaderTeam&&state.stage<8&&state.stage!==2?
   improveGymLeaderLoadout({id,level,loadout,
    types:etapaDe(buscar(id).def,buscar(id).etapa).tipos||[],
    available:availableMoves({id,progression:{species:id,level}}),
    slotReason:campaignMoveSlotReason}):loadout;
  return {id,level,hp:100,shiny:wild&&state.pendingWild?.shiny===true,loadout:finalLoadout};
 });
 let playerIndex=Number.isInteger(state.active)?state.active:0;
 if(!(friend[playerIndex]?.hp>0))
  playerIndex=friend.findIndex(m=>m.hp>0);
 if(playerIndex<0)playerIndex=0;
 return {friend,foes,playerIndex,enemyIndex:0,changes:0,
  strategic:!wild&&opponent.leader===true,
  gymLeader:!wild&&opponent.leader===true&&state.stage<8,
  trainerItems:trainerInventory(state.stage,opponent.leader,state.trainer,wild)};
}
export function applyPartyBattleResult(state,party){
 if(!party||!Array.isArray(party.friend))return;
 // Legacy v1 saves may lack UIDs. Mapping undefined to a single combatant
 // would copy the LAST member's HP/status into every UID-less teammate.
 // Preserve roster order for ambiguous identities; unique UIDs take priority.
 const counts=new Map();
 for(const member of party.friend){
  if(typeof member?.uid==='string'&&member.uid)
   counts.set(member.uid,(counts.get(member.uid)||0)+1);
 }
 const stateCounts=new Map();
 for(const member of state.team){
  if(typeof member?.uid==='string'&&member.uid)
   stateCounts.set(member.uid,(stateCounts.get(member.uid)||0)+1);
 }
 const byUid=new Map(party.friend.filter(m=>
  typeof m?.uid==='string'&&m.uid&&counts.get(m.uid)===1
 ).map(m=>[m.uid,m]));
 for(let index=0;index<state.team.length;index++){
  const member=state.team[index];
  const uid=member?.uid;
  // An ID is authoritative only when unique on BOTH sides. An in-memory
  // duplicate can otherwise apply one fighter's damage to two teammates.
  const unique=typeof uid==='string'&&uid&&counts.get(uid)===1&&stateCounts.get(uid)===1;
  const positional=party.friend[index];
  const from=unique?byUid.get(uid):
   positional?.id===member?.id&&positional?.uid===uid?positional:null;
  // A stale UID must never copy HP/status across species after a roster
  // replacement. Evolution happens after battle, so IDs must match here.
  if(from?.id===member?.id){member.hp=clamp(from.hp);member.status=from.status??null;}
 }
 if(Number.isInteger(party.playerIndex)&&party.playerIndex>=0&&
    party.playerIndex<state.team.length)
  state.active=party.playerIndex;
}
// Small Pokéballs show owned members under each HP HUD, filled for Pokémon
// still standing and hollow for fainted ones.
// FireRed pixel item art shared with the game's own inventory.
function drawPixelBall(g,x,y,alive,active){
 x=Math.round(x);y=Math.round(y);
 if(active){
  g.fillStyle(0x10283d);g.fillRect(x-9,y-9,18,18);
  g.lineStyle(1,0xffd475);g.strokeRect(x-9,y-9,18,18);
  g.fillStyle(0xffebae);g.fillRect(x-7,y-7,3,2);
 }
 // The actual ball is a cached Phaser Image; only the highlight stays in Graphics.
 if(!alive){
  g.fillStyle(0x071827,.78);g.fillRect(x-7,y-7,14,14);
  g.fillStyle(0x7c91a0);g.fillRect(x-3,y-1,6,2);
 }
}
export function installPartyBattle(scene){
 const payload=scene.datos?.torre2;
 const party=payload?.party;
 if(!party||scene.__torre2PartyInstalled||!scene.luchadores?.[1])return;
 scene.__torre2PartyInstalled=true;
 scene.__torre2PlayerSwitches=0;
 scene.__torre2PlayerSwitchLimit=3;
 // Phaser reuses the same Scene instance on restart. Clear the switch lock
 // from the PREVIOUS Pokémon or the next KO becomes permanently frozen.
 scene.__torre2Changing=false;
 const actors=scene.luchadores;
 // Cosmetic Shiny entrance is isolated from hitboxes and attack VFX.
 // Do not render before the Poké Ball releases an invisible PMD actor.
 const shine=(side,member)=>{
  if(member?.shiny!==true||!scene.scene.isActive())return;
  installShinyEntrance(scene,actors[side],side);
 };
 const weather=scene.__torre2Weather=createWeather();
 setWeather(weather,payload.weather||'none');
 // Original pixel-weather overlay is separate from every approved attack VFX.
 installWeatherPixels(scene,weather);
 // Side-of-sprite ATK ±20% only when the actual species modifier applies.
 // The weather status overlay is cosmetic and never touches the damage path.
 installWeatherStatusFloat(scene,weather,actors,party);
 installStatusCallouts(scene);
 // Prevent oversize native move names from covering Weezing or the HP HUD.
 // This only adjusts Text display size, never the actual attacks or their VFX.
 const campaignLabelGuard=installCampaignMoveLabelGuard(scene,actors);
 scene.__torre2CampaignLabelGuard=campaignLabelGuard;
 scene.events.once('shutdown',()=>{scene.__torre2CampaignLabelGuard=null;});
 const weatherHud=label(scene,320,105,'',8,'#d9e7ed',2802);
 // Terrains (README 8): an Electric/Grass/Water/Psychic ULT changes the floor.
 const terrainHud=label(scene,320,117,'',8,'#ffe9a8',2802);
 installTerrain(scene,{hud:{label:t=>terrainHud.active&&terrainHud.text!==t&&terrainHud.setText(t),announce:t=>announce(t)}});
 scene.events.once('shutdown',()=>terrainHud.destroy());
 // Day/night (world.js): evening is warmer, night darker, under the fighters.
 {const shade=ARENA_SHADE[timeOfDay()];
  if(shade){const layer=scene.add.rectangle(LIENZO.x+LIENZO.w/2,LIENZO.y+LIENZO.h/2,LIENZO.w,LIENZO.h,shade.color,shade.alpha).setDepth(2.05).setData('torre2-time-shade',timeOfDay());
   scene.events.once('shutdown',()=>layer.destroy())}}
 // Battle speed 1x/1.5x/2x (whole combat clock, campaign only).
 installBattleSpeed(scene);
 // Nicknames (owner 2026-11-22): the player's HP panel shows the nickname.
 const hud=scene.hud;
 if(hud&&typeof hud.pintarIdentidad==='function'&&!hud.__torre2Nick){
  const paint=hud.pintarIdentidad,hudObj=hud;hud.__torre2Nick=true;
  const nick=lado=>{try{if(lado?.l?.lado!==0)return;const m=party.friend[party.playerIndex];if(!m?.nickname)return;
   const species=String(lado.l.nombre||'').toLowerCase();
   for(const o of lado.identidad||[])if(typeof o?.text==='string'&&o.text.toLowerCase()===species)o.setText(m.nickname)}catch{}};
  hud.pintarIdentidad=function(lado){const r=paint.call(this,lado);nick(lado);return r};
  (hud.lados||[]).forEach(nick);
  scene.events.once('shutdown',()=>{if(hudObj.pintarIdentidad!==paint){hudObj.pintarIdentidad=paint;hudObj.__torre2Nick=false}});
 }
 scene.events.once('shutdown',()=>{weatherHud.destroy();scene.__torre2Weather=null;scene.__torre2Rain=null;});
 const levelLabels=actors.map(()=>label(scene,0,0,'',7,'#d5e9ef',2302));
 scene.events.once('shutdown',()=>levelLabels.forEach(o=>o.destroy()));
 const trainerItems=createTrainerItems(party.trainerItems||{});
 scene.__torre2TrainerItems=trainerItems;
 const strategy=scene.__torre2TrainerStrategy=createTrainerStrategy(
  party.strategic===true,{gymLeader:party.gymLeader===true});
 const enemyControl=scene.controles?.[1],readControl=enemyControl?.leer;
 const bossPressure={nextBasicAt:2,nextSpecialAt:2,assisted:0,assistedSpecials:0};
 scene.__torre2GymPressure=party.gymLeader?bossPressure:null;
 if(readControl)enemyControl.leer=function(dt){
  if(trainerItems.pending)return null;
  const native=readControl.call(this,dt);
  if(!party.gymLeader)return native;
  const guided=pressureGymLeaderInput(scene,actors[1],actors[0],native,bossPressure);
  if(guided!==native){
   bossPressure.assisted++;
   if((guided?.rmb||guided?.q)&&!native?.rmb&&!native?.q)
    bossPressure.assistedSpecials++;
  }
  return guided;
 };
 scene.events.once('shutdown',()=>{if(readControl)enemyControl.leer=readControl;scene.__torre2TrainerItems=null;scene.__torre2GymPressure=null});
 // fase alone blocks input in P2, but its paso still advances projectiles,
 // status damage and regeneration. Suspend simulation, not the Phaser clock.
 const nativeStep=scene.paso;
 scene.paso=function(dt){
  if(this.__torre2BattleBagOpen||this.__torre2Changing||this.__torre2BallTransitions||this.__torre2CaptureBusy||['torre2-sendout','capturando','torre2-aim'].includes(this.fase)){
   this.hud?.update();return;
  }
  const result=nativeStep.call(this,dt);
  if(this.fase==='lucha'&&!this.__torre2Changing){
   const fainted=tickWeather(weather,dt,actors);
   weatherHud.setText(weather.kind==='none'?'':WEATHER_NAMES[weather.kind]+' '+Math.ceil(weather.remaining)+'s');
   for(const actor of fainted)if(!this.__torre2Changing)this.alKO(actor);
   const event=trainerItemStep(trainerItems,actors[1],party.enemyIndex,this.t);
   if(event?.kind==='started')announce('RIVAL USA '+TRAINER_ITEM_RULES[event.item].name+'!');
   if(event?.kind==='healed')announce('+'+Math.round(event.hp)+' HP');
   const next=chooseTrainerSwitch(strategy,{time:this.t,activeIndex:party.enemyIndex,
    blocked:this.__torre2Changing||this.fase!=='lucha'||!!trainerItems.pending||!!actors[1].accion||!!actors[1].dash||actors.some(a=>a.hp<=0||a.ko),
    opponentTypes:actors[0].tipos||[],weather,members:party.foes.map((m,i)=>{
     const {def,etapa}=buscar(m.id);return {...m,types:etapaDe(def,etapa).tipos||[],hp:i===party.enemyIndex?clamp(actors[1].hp/actors[1].hpMax*100):m.hp};
    })},gen3Effectiveness);
   if(next>=0){announce('RIVAL RECOLHE SEU POKÉMON!');recall(1,next);}
  }
  return result;
 };
 scene.events.once('shutdown',()=>{scene.paso=nativeStep});
 // When the round timer runs out the native client starts a NEW round
 // (empezarRonda). The 3-switch limit is per round: without this reset a
 // player who already switched 3 times could never pick a Pokémon again.
 const nativeRound=scene.empezarRonda;
 scene.empezarRonda=function(...args){
  const result=nativeRound.apply(this,args);
  this.__torre2PlayerSwitches=0;
  this.__torre2Changing=false;
  this.__torre2RoundResets=(this.__torre2RoundResets||0)+1;
  return result;
 };
 scene.events.once('shutdown',()=>{scene.empezarRonda=nativeRound});
 for(const [side,member]of [[0,party.friend[party.playerIndex]],
                            [1,party.foes[party.enemyIndex]]]){
  if(member&&member.hp>0)actors[side].hp=Math.max(1,
    Math.round(actors[side].hpMax*member.hp/100));
  restoreGen3Status(actors[side],member?.status);
 }
 // Emerald Arena inspired first sendout: Pokéballs travel in an arc,
 // burst open, and materialize the REAL PMD fighter. Wild opponents
 // already inhabit the arena, so only the player throws in wild battles.
 if(party.changes===0){
  const entryPhase=scene.fase;
  const sides=payload.kind==='wild'?[0]:[0,1];
  let remaining=sides.length;
  // Trainers walk into the arena first and throw from their hands.
  const arenaTrainers=installArenaTrainers(scene,{playerTexture:scene.textures.exists('frlg-npc-player-look')?'frlg-npc-player-look':'frlg-npc-'+playerSpriteId(),foeTexture:payload.versus?.texture});
  for(const side of sides)animateBallActor(scene,actors[side],{
   side,from:{x:side===0?52:590,y:side===0?281:126},drawBall:drawCaptureBall,delay:arenaTrainers?.trainers?.[side]?760:0,
   onComplete:()=>{shine(side,side===0?party.friend[party.playerIndex]:party.foes[party.enemyIndex]);
    if(--remaining===0)scene.fase=entryPhase==='intro'?'intro':'lucha'}
  });
  if(payload.kind==='wild')shine(1,party.foes[party.enemyIndex]);
 }
 // Keep only individual pixel Pokéballs below each original HP bar.
 // No large black scoreboard tables or top-center text swap selector.
 const graphics=scene.add.graphics().setDepth(2480);
 // 12 slots maximum: reuse identical original item sprites instead of
 // repainting fractional-pixel balls every HUD frame.
 const hudBalls=Array.from({length:12},()=>originalBallSprite(scene,0,0,'pokeball',16,2481).setVisible(false));
 const sharedBeam=scene.add.graphics().setDepth(2603);
 const sharedBall=scene.add.graphics().setDepth(2604);
 // Shiny fighters: the HUD portrait is the original shiny portrait too (the
 // native preload only fetches the portrait of the normal sheet).
 const shinyPortrait=actor=>{
  const dex=String(actor?.dex||'');if(!dex.endsWith('-shinyt2'))return;
  const key='retrato-'+dex;
  const apply=()=>{if(!scene.scene.isActive())return;for(const lado of scene.hud?.lados||[])if(lado.l===actor&&lado.retrato?.active)lado.retrato.setTexture(key)};
  if(scene.textures.exists(key))return apply();
  scene.load.image(key,'assets/pmd/'+dex+'/portrait.png');scene.load.once('filecomplete-image-'+key,apply);
  if(!scene.load.isLoading())scene.load.start();
 };
 for(const a of actors)shinyPortrait(a);
 const memberDex=m=>{
  try{
   const {def,etapa}=buscar(m.id);
   return String((etapa>0?def.evoluciones?.[etapa-1]?.dex:def.dex)||'0150').padStart(4,'0');
  }catch{return '0150'}
 };
 const sidebar=scene.add.graphics().setDepth(2500);
 const icons=[],slotZones=[];
 const tooltip=label(scene,111,125,'',10,'#fff0cc',2606).setVisible(false);
 const slotX=34,slotStart=123,slotStep=33;
 // Preloaded Pokédex portraits guarantee visible sprites for ALL reserves;
 // where an Idle PMD frame is already cached, prefer the battle body sprite.
 for(let i=0;i<6;i++){
  const member=party.friend[i],y=slotStart+i*slotStep;
  let img=null;
  if(member){
   const plain=memberDex(member),dex=member.shiny===true&&scene.textures.exists('pmd-'+plain+'-shinyt2-Idle')?plain+'-shinyt2':plain,idle='pmd-'+dex+'-Idle';
   const portrait='torre2-portrait-'+plain;
   const key=scene.textures.exists(idle)?idle:
    scene.textures.exists(portrait)?portrait:null;
   if(key){
    img=scene.add.image(slotX,y,key).setDepth(2503);
    const w=Math.max(1,img.frame?.width||32),h=Math.max(1,img.frame?.height||32);
    img.setScale(Math.min(25/w,25/h));
    img.setData('torre2-party-sprite',i);
   }
  }
  const zone=scene.add.zone(slotX,y,49,32).setDepth(2506)
   .setInteractive({useHandCursor:true}).setData('torre2-party-slot',i);
  zone.on('pointerover',()=>{
   if(!member)return;
   const hp=i===party.playerIndex&&actors[0]?.hpMax?
    clamp(actors[0].hp/actors[0].hpMax*100):clamp(member.hp);
   tooltip.setPosition(113,Math.max(116,Math.min(300,y)));
   tooltip.setText(member.id.toUpperCase()+' · '+Math.ceil(hp)+'% HP').setVisible(true);
  });
  zone.on('pointerout',()=>tooltip.setVisible(false));
  zone.on('pointerdown',()=>{
   tooltip.setVisible(false);
   if(!member||i===party.playerIndex||member.hp<=0||
      scene.__torre2Changing||scene.__torre2BallTransitions||scene.fase!=='lucha')return;
   if(scene.__torre2PlayerSwitches>=scene.__torre2PlayerSwitchLimit){
    announce('LIMITE DE 3 TROCAS POR BATALHA');return;
   }
   recall(0,i);
  });
  icons.push(img);slotZones.push(zone);
 }
 scene.__torre2SideParty={x:slotX,start:slotStart,step:slotStep,
  slots:slotZones,icons};
 function redrawPartyHud(){
  graphics.clear();sidebar.clear();hudBalls.forEach(icon=>icon.setVisible(false));
  for(const [members,idx,start,side] of [
   [party.friend,party.playerIndex,31,0],[party.foes,party.enemyIndex,477,1]]){
   members.slice(0,6).forEach((m,i)=>{
    const x=start+i*21,alive=m.hp>0;
    drawPixelBall(graphics,x,64,alive,i===idx);
    const icon=hudBalls[side*6+i];
    icon.setPosition(x,64).setVisible(true).setAlpha(alive?1:.45);
    if(alive)icon.clearTint();else icon.setTint(0x8593a2);
   });
  }
  sidebar.fillStyle(0x061726,.88);
  sidebar.fillRoundedRect(6,103,55,222,7);
  sidebar.lineStyle(1,0x64879a,.72);
  sidebar.strokeRoundedRect(6,103,55,222,7);
  sidebar.fillStyle(0xdac27d);sidebar.fillRect(12,106,43,2);
  party.friend.slice(0,6).forEach((m,i)=>{
   const y=slotStart+i*slotStep,selected=i===party.playerIndex,alive=m.hp>0;
   const hp=selected&&actors[0]?.hpMax?
    clamp(actors[0].hp/actors[0].hpMax*100):clamp(m.hp);
   sidebar.fillStyle(selected?0x304956:0x122a3b,alive?1:.65);
   sidebar.fillRoundedRect(10,y-15,48,30,4);
   sidebar.lineStyle(selected?2:1,selected?0xffd477:alive?0x628b9e:0x536273,1);
   sidebar.strokeRoundedRect(10,y-15,48,30,4);
   sidebar.fillStyle(0x101a28);sidebar.fillRect(16,y+10,36,3);
   sidebar.fillStyle(!alive?0x657080:hp<25?0xf06f67:hp<50?0xeab95b:0x5bd69c);
   sidebar.fillRect(16,y+10,Math.max(0,Math.round(36*hp/100)),3);
   if(selected){
    sidebar.fillStyle(0xffe3a5);
    sidebar.fillTriangle(7,y-4,7,y+4,12,y);
   }
   const image=icons[i];
   if(image?.active){
    image.setAlpha(alive?(selected?1:.94):.32);
    if(alive)image.clearTint();else image.setTint(0x84909d);
   }
  });
  for(let i=party.friend.length;i<6;i++){
   const y=slotStart+i*slotStep;
   sidebar.lineStyle(1,0x365265,.7);
   sidebar.strokeRoundedRect(10,y-15,48,30,4);
   sidebar.fillStyle(0x43596a,.4);sidebar.fillCircle(slotX,y,4);
  }
 }
 redrawPartyHud();
 let sidebarTicks=0;
 const refreshSidebar=()=>{
  if(scene.scene.isActive()&&++sidebarTicks%14===0)redrawPartyHud();
 };
 scene.game.events.on('step',refreshSidebar);
 const announce=(textValue)=>{
  const txt=label(scene,320,141,textValue,13,'#ffe0a9',2600);
  scene.time.delayedCall(900,()=>txt.active&&txt.destroy());
 };
 // Battle consumables use live actor HP/status and save-stock authority.
 // No install in VS CPU, Training, laboratory or other original game modes.
 scene.__torre2BattleBag=installBattleBag(scene,party,actors[0],redrawPartyHud,announce);
 scene.events.once('shutdown',()=>{scene.__torre2BattleBag=null;});
 function syncHp(){
  for(const [side,entries,idx]of [[0,party.friend,party.playerIndex],
                                   [1,party.foes,party.enemyIndex]]){
   const a=actors[side],m=entries[idx];
   if(a&&m){m.hp=clamp(a.hp/a.hpMax*100);m.status=serializeGen3Status(a);}
  }
 }
 function recall(side,next,kind='switch'){
  if(scene.__torre2Changing||!scene.scene.isActive())return;
  if(side===0&&kind==='switch'){
   if(scene.__torre2PlayerSwitches>=scene.__torre2PlayerSwitchLimit)return;
   scene.__torre2PlayerSwitches++;
  }
  scene.__torre2Changing=true;
  levelLabels.forEach(o=>o.setVisible(false));
  clearDepartingCombat(scene);
  scene.fase='ko';
  syncHp();
  // The native damage/regen logic may tick briefly during KO animation.
  // Never overwrite a confirmed faint with a tiny HP fraction.
  if(kind==='faint'){
   const members=side===0?party.friend:party.foes;
   const outgoing=side===0?party.playerIndex:party.enemyIndex;
   if(members[outgoing])members[outgoing].hp=0;
  }
  const actor=actors[side];
  // Native faint logic may hide/alpha-fade sprites before this handler runs.
  // Restore a drawable PMD silhouette so the red recall ray visibly pulls it.
  if(actor.spr?.active)actor.spr.setVisible(true).setAlpha(1);
  // Combat is paused while the Pokéball acts. Remember the other fighter's
  // exact HP: stale native hit effects must not heal/damage it during recall.
  const peer=actors[1-side];
  const peerHpRatio=peer?.hpMax>0?peer.hp/peer.hpMax:null;
  // Put the actual ball near the outgoing fighter so the red beam begins
  // on-screen and ends exactly at the visible sprite, including on faint.
  const from={
   // Fixed hand at opposite battlefield edge makes return/release visibly
   // distinct from a tiny attack hit spark, even on mobile screens.
   x:side===0?70:570,y:286
  };
  const fx=sharedBeam;
  const ball=sharedBall;
  let restarted=false;
  const enterNext=()=>{
   if(restarted||!scene.scene.isActive())return;
   restarted=true;

   if(next<0){
    fx.clear();ball.clear();
    finish(side===1);
    return;
   }
   const member=side===0?party.friend[next]:party.foes[next];
   const actor=actors[side];
   let found;
   try{found=buscar(member.id)}catch(e){
    console.error('Torre 2: espécie não carregada',member.id,e);
    scene.__torre2Changing=false;scene.fase='lucha';return;
   }
   if(!found?.def){
    scene.__torre2Changing=false;scene.fase='lucha';return;
   }
   // Crucial: mutate the same Luchador used by HUD, AI and input controls.
   // Reloading Combate recreates the whole arena and starts FIGHT countdown.
   // The native reiniciar() can replace the PMD sprite without deleting
   // previously rendered ones; retain references for orphan cleanup.
   const previousSprite=actor.spr;
   const previousDex=String(actor.dex||'');
   const oldVisuals=scene.children.list.filter(obj=>
    obj.active&&obj.texture?.key?.startsWith('pmd-'+previousDex+'-')&&
    obj.type==='Sprite');
   if(side===0){
    party.playerIndex=next;scene.datos.p1=member.id;
    scene.datos.torre2Loadout=member.loadout;
    payload.playerLevel=member.level;
   }else{
    party.enemyIndex=next;scene.datos.p2=member.id;
    scene.datos.torre2OpponentLoadout=member.loadout;
    payload.enemyLevel=member.level;
   }
   party.changes++;
   const x=actor.x,y=actor.y;
   actor.def=found.def;actor.etapa=found.etapa??0;
   // Shiny members use their original shiny PMD sheet (NNNN-shinyt2).
   actor.aspecto=member.shiny===true&&scene.manifiesto?.[memberDex(member)+'-shinyt2']?'shinyt2':null;actor.jefe=null;
   // Native reiniciar() changes stats, but the previous PMD animation can
   // remain playing (Bulbasaur visible under Mewtwo's HUD). Refresh both.
   scene.tweens.killTweensOf(actor.spr);
   actor.reiniciar(x,y);
   shinyPortrait(actor);
   const idleTexture='pmd-'+actor.dex+'-Idle';
   const idleAnimation=actor.dex+'-Idle-0';
   actor.spr.anims.stop();
   if(scene.textures.exists(idleTexture))actor.spr.setTexture(idleTexture);
   if(scene.anims.exists(idleAnimation))actor.spr.play(idleAnimation);
   actor.claveAnim=idleAnimation;
   // A stale fighter sprite may survive the native reiniciar() and continue
   // animating independently. Delete orphaned old-Pokémon visuals while
   // preserving the actual current fighter and the opponent's PMD sprite.
   let staleCleared=0;
   for(const visual of oldVisuals){
    if(visual!==actor.spr&&visual.active&&
       !actors.some(a=>a.spr===visual)){
     visual.destroy();staleCleared++;
    }
   }
   if(previousSprite&&previousSprite!==actor.spr&&previousSprite.active&&
      !actors.some(a=>a.spr===previousSprite)){
    previousSprite.destroy();staleCleared++;
   }
   scene.__torre2SwapDebug={
    previousDex,newDex:String(actor.dex||''),
    staleCleared,oldSpriteSame:previousSprite===actor.spr,
    activeTexture:actor.spr?.texture?.key,side
   };
   actor.spr.setVisible(true).setAlpha(1).setScale(actor.escala||1);
   actor.sombra?.setVisible(true);actor.anillo?.setVisible(true);
   actor.kit=actor.kitActual();
   actor.hp=Math.max(1,Math.round(actor.hpMax*member.hp/100));
   actor.ko=false;
   restoreGen3Status(actor,member.status);
   // Native HUD caches names, portraits, types and move captions. Refresh it
   // after the same fighter object has become the incoming party member.
   scene.hud?.alEvolucionar?.(actor);
   const hudSide=scene.hud?.lados?.[side];if(hudSide)hudSide.estela=actor.hp;
   fx.clear();ball.clear();
   animateBallActor(scene,actor,{side,from,drawBall:drawCaptureBall,onComplete:()=>{
    // Record new opponent only when its real PMD actor enters the arena.
    // Switching the leader's second/third species must update Seen even if
    // the player later loses; viewing the unopened roster does not.
    if(side===1&&payload.kind==='trainer'){
     const saved=readCampaign();
     if(saved&&saved.stage===payload.stage&&saved.trainer===payload.trainer&&
        recordSeen(saved,member.id))saveCampaign(saved);
    }
    if(peer&&peerHpRatio!==null&&peer.hpMax>0){
     peer.hp=Math.max(0,Math.min(peer.hpMax,peerHpRatio*peer.hpMax));
    }
    scene.__torre2Changing=false;scene.fase='lucha';
    shine(side,member);
   }});
   redrawPartyHud();
  };
  animateBallActor(scene,actor,{mode:'recall',side,from,drawBall:drawCaptureBall,onComplete:enterNext});
 }
 function finish(won){
  scene.fase='ko';
  syncHp();
  // One winner is enough for a Kanto trainer: the original client's
  // best-of-three round loop is excluded ONLY from Torre 2 party battles.
  scene.victorias=won?[1,0]:[0,1];
  announce(won?'EQUIPE RIVAL DERROTADA!':'TODOS OS POKÉMON DESMAIARAM!');
  // Native KO hitstop can suspend scene.time. A game-step fallback ensures
  // that the final knockout always reaches the campaign result screen.
  let finished=false,ticks=0;
  const resolve=()=>{
   if(finished||!scene.scene.isActive())return;
   finished=true;scene.game.events.off('step',watchResult);
   scene.resultado();
  };
  const watchResult=()=>{if(++ticks>=52)resolve();};
  scene.game.events.on('step',watchResult);
  scene.time.delayedCall(850,resolve);
  scene.events.once('shutdown',()=>scene.game.events.off('step',watchResult));
 }
 // Trigger directly on native knockout. Disabled for every other game mode.
 scene.alKO=caido=>{
  if(scene.fase!=='lucha')return;
  const side=caido.lado,arr=side===0?party.friend:party.foes;
  const pos=side===0?party.playerIndex:party.enemyIndex;
  scene.fase='ko';
  syncHp();arr[pos].hp=0;redrawPartyHud();
  const next=arr.findIndex((m,i)=>i!==pos&&m.hp>0);
  if(next<0){
   // Even the final defeated Pokémon must be drawn into its Pokéball
   // before the victory screen, rather than jumping to a white KO sprite.
   recall(side,-1,'faint');
   return;
  }
  announce(side===0?'POKÉMON DESMAIOU!':'RIVAL VAI TROCAR!');
  // KO pauses native fight ticks. Recollect through the same red beam as
  // manual switching; call synchronously so a paused scene clock cannot
  // leave the player's party stuck on a fainted Pokémon.
  recall(side,next,'faint');
 };
 // A click on the left Pokemon sprite now directly switches the party.
 // If the native engine sets 0 HP without invoking alKO (some move/status
 // paths do), the campaign still recalls the fainted fighter exactly once.
 const monitorKo=()=>{
  if(!scene.scene.isActive()||scene.__torre2Changing||
     scene.fase!=='lucha')return;
  const fainted=actors.find(a=>a&&!a.inmortal&&a.hp<=0);
  if(fainted)scene.alKO(fainted);
 };
 // Enforce species AFTER native animations update; no move/VFX textures touched.
 const syncRenderedSpecies=()=>{
  if(!scene.scene.isActive()||scene.__torre2Changing)return;
  for(const actor of actors){
   const member=actor.lado===0?party.friend[party.playerIndex]:party.foes[party.enemyIndex];
   levelLabels[actor.lado]?.setText('Nv.'+(member?.level||5)+' '+statusLabel(actor)).setPosition(actor.x,actor.y+9).setVisible(actor.spr?.visible&&!scene.__torre2BallTransitions&&!scene.__torre2CaptureBusy);
   const spr=actor?.spr;
   if(!spr?.active||!actor.dex)continue;
   const prefix='pmd-'+actor.dex+'-',current=String(spr.texture?.key||'');
   if(!current.startsWith('pmd-')||current.startsWith(prefix))continue;
   const idle=prefix+'Idle';
   if(!scene.textures.exists(idle))continue;
   spr.anims.stop();spr.setTexture(idle);actor.claveAnim=null;
   actor.__torre2RenderCorrections=(actor.__torre2RenderCorrections||0)+1;
   scene.__torre2LastSpeciesRepair={side:actor.lado,from:current,to:idle};
  }
 };
 scene.game.events.on('step',monitorKo);
 scene.game.events.on('poststep',syncRenderedSpecies);
 scene.events.once('shutdown',()=>{
  scene.game.events.off('step',monitorKo);
  scene.game.events.off('poststep',syncRenderedSpecies);
  scene.game.events.off('step',refreshSidebar);
  scene.__torre2PartyInstalled=false;
  scene.__torre2SideParty=null;
  tooltip.destroy();
  for(const zone of slotZones)zone.destroy();
  for(const img of icons)img?.destroy();
  sidebar.destroy();
  sharedBeam.destroy();sharedBall.destroy();graphics.destroy();hudBalls.forEach(icon=>icon.destroy());
 });
}
