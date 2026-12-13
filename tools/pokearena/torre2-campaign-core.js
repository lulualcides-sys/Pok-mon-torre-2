import {rematchState,rechargeRematches,reserveRematch,consumeRematchResult,validRematchResult} from './rematch-policy.js';
export {validRematchResult};
/* Pokémon Torre 2 — campanha solo Kanto, sem conta, servidor ou multiplayer.
 * Reutiliza o combate original Phaser capturado com autorização de pokearena2d.com.
 * Dados em localStorage. Evolução EXCLUSIVAMENTE por nível, APÓS a batalha.
 */
import {createPokemonProgression,totalExperienceForLevel,awardBattleExperience,resolveEvolutionAfterBattle,levelEvolutionChoices} from './progression.js';
import {ROSTER} from '../datos.js';
import {KANTO_ROUTES,routeNode,routeEncounterTable,MART_ITEMS,GYM_TM_REWARDS,martItemUnlocked} from './route-data.js';
import {captureChance,rollCapture} from './capture-mechanics.js';
import {marketPrice,dealOfDay,planSale} from './economy.js';
import {dayKey as marketDayKey} from './daily-missions.js';
import {equipMove} from './move-pool.js';
import {currentLevelCap,trainerLevelFor,wildLevelFor,xpRewardFor,awardCampaignExperience,enforceCampaignCap} from './kanto-levels.js';
import {KANTO_LEVEL_EVOLUTIONS} from './frlg-learnsets.js';
import {regionalTrainer,regionalRocket} from './torre2-trainer-rosters.js';
import {legendaryEncounter,markLegendaryDefeated,SILPH_GIOVANNI,silphStatus,silphTeam} from './legendaries.js';
import {encodeTradeCode,decodeTradeCode,canSend} from './trade-code.js';
import {KANTO_151_IDS,KANTO_151} from './all-kanto-species.js';
import {weatherWeight,pickWeighted,ROUTE_WEATHERS} from './route-weather.js';
import {towerRun,towerFloor,towerToken,towerCheckHeal,resolveTowerFloor} from './challenge-tower.js';
import {EVENTS_3X3,ALL_EVENTS,eventStatus,eventTeam,playerTrio,eventToken,resolveEventResult,eventPokemonRoll} from './battle-events.js';
import {timeOfDay,filterByTime} from './world.js';
import {cleanRules,eligibleIndices,playerLevelFor,buildOpponents,customState,customToken,resolveCustomResult} from './custom-battles.js';
import {HELD_ITEMS,LEADER_ITEMS,EVENT_ITEMS,giveHeldOnce,giveItem,expFactor,blocksEvolution,moneyFactor,wildLevelShift,escapesWildLoss,machoBraceGrowth} from './individuality.js';

// Persistent normal Kanto campaign. No temporary preview slots or save switches.
export const SAVE_KEY='pokemon-torre-2-kanto-campaign-v1';
export const SAVE_BACKUP_KEY=SAVE_KEY+'-backup';
export const GYMS=Object.freeze([
 {city:'Pewter',leader:'Brock',badge:'Rocha',arena:'crater',type:'ROCK',
  enemy:['pidgey','rattata','caterpie','weedle','pikachu','spearow','mankey','nidoran-f','nidoran-m','geodude'],
  boss:'onix',leaderTeam:['geodude','onix'],leaderLevels:[12,14]},
 {city:'Cerulean',leader:'Misty',badge:'Cascata',arena:'estadio',type:'WATER',
  enemy:['zubat','geodude','paras','clefairy','sandshrew','ekans','poliwag',
   'psyduck','staryu','magikarp'],boss:'starmie',
  leaderTeam:['staryu','starmie'],leaderLevels:[18,21]},
 {city:'Vermilion',leader:'Lt. Surge',badge:'Trovao',arena:'neon',type:'ELECTRIC',
  enemy:['oddish','bellsprout','meowth','diglett','magnemite','voltorb',
   'pikachu','raichu','machop'],boss:'raichu',
  leaderTeam:['voltorb','pikachu','raichu'],leaderLevels:[21,18,24]},
 // Official FireRed/LeafGreen first-clear lineups. The last species is the
 // ace. Every member has a real PMD atlas and four working battle slots.
 {city:'Celadon',leader:'Erika',badge:'Arco-Iris',arena:'ruinas',type:'GRASS',
  enemy:['oddish','gloom','bellsprout','weepinbell','tangela'],
  boss:'vileplume',leaderTeam:['victreebel','tangela','vileplume'],leaderLevels:[29,24,29]},
 {city:'Fuchsia',leader:'Koga',badge:'Alma',arena:'ruinas',type:'POISON',
  enemy:['venonat','venomoth','ekans','arbok','grimer','koffing'],
  boss:'weezing',leaderTeam:['koffing','muk','koffing','weezing'],
  leaderLevels:[37,39,37,43]},
 {city:'Saffron',leader:'Sabrina',badge:'Pantano',arena:'neon',type:'PSYCHIC',
  enemy:['abra','kadabra','mr-mime','venomoth','exeggcute'],
  boss:'alakazam',leaderTeam:['kadabra','mr-mime','venomoth','alakazam'],
  leaderLevels:[38,37,38,43]},
 {city:'Cinnabar',leader:'Blaine',badge:'Vulcao',arena:'crater',type:'FIRE',
  enemy:['growlithe','ponyta','rapidash','charmander'],
  boss:'arcanine',leaderTeam:['growlithe','ponyta','rapidash','arcanine'],
  leaderLevels:[42,40,42,47]},
 {city:'Viridian',leader:'Giovanni',badge:'Terra',arena:'crater',type:'GROUND',
  enemy:['rhyhorn','diglett','dugtrio','nidorino','geodude'],
  boss:'rhyhorn',leaderTeam:['rhyhorn','dugtrio','nidoqueen','nidoking','rhyhorn'],
  leaderLevels:[45,42,44,45,50]}
]);
// FireRed/LeafGreen first-clear Indigo League: authentic lineups and levels.
// Existing stage indexes 8–12 remain unchanged for old saves.
export const ELITE=Object.freeze([
 {city:'Indigo Plateau',leader:'Lorelei',badge:'Elite 1',arena:'estadio',type:'ICE',
  enemy:['seel','dewgong','shellder','cloyster','lapras','jynx','slowpoke'],
  boss:'lapras',leaderTeam:['dewgong','cloyster','slowbro','jynx','lapras'],
  leaderLevels:[52,51,52,54,54]},
 {city:'Indigo Plateau',leader:'Bruno',badge:'Elite 2',arena:'crater',type:'FIGHTING',
  enemy:['onix','machop','machoke','hitmonlee','hitmonchan'],
  boss:'machamp',leaderTeam:['onix','hitmonchan','hitmonlee','onix','machamp'],
  leaderLevels:[51,53,53,54,56]},
 {city:'Indigo Plateau',leader:'Agatha',badge:'Elite 3',arena:'ruinas',type:'GHOST',
  enemy:['gastly','haunter','gengar','golbat','arbok','cubone'],
  boss:'gengar',leaderTeam:['gengar','golbat','haunter','arbok','gengar'],
  leaderLevels:[54,54,53,56,58]},
 {city:'Indigo Plateau',leader:'Lance',badge:'Elite 4',arena:'estadio',type:'DRAGON',
  enemy:['dratini','dragonair','gyarados','aerodactyl'],
  boss:'dragonite',leaderTeam:['gyarados','dragonair','dragonair','aerodactyl','dragonite'],
  leaderLevels:[56,54,54,58,60]},
 {city:'Indigo Plateau',leader:'Campeão',badge:'Campeão',arena:'estadio',type:'MIXED',
  enemy:['pidgeot','rhydon','alakazam','exeggutor','gyarados','arcanine'],
  boss:'charizard',leaderTeam:['pidgeot','alakazam','rhydon','exeggutor','gyarados','charizard'],
  leaderLevels:[59,57,59,59,61,63]}
]);
// Rival team varies with the player's ORIGINAL starter, not party order,
// evolutions or Pokémon swaps. FireRed Lv59/57/59/59/61/63.
export function rivalChampionTeam(starter){
 if(starter==='charmander')
  return ['pidgeot','alakazam','rhydon','arcanine','exeggutor','blastoise'];
 if(starter==='squirtle')
  return ['pidgeot','alakazam','rhydon','gyarados','arcanine','venusaur'];
 return ['pidgeot','alakazam','rhydon','exeggutor','gyarados','charizard'];
}
export function campaignStarter(s){
 if(STARTERS.includes(s?.starter))return s.starter;
 const known=[...(s?.dexCaught||[]),...(s?.dexSeen||[])];
 const base={bulbasaur:'bulbasaur',ivysaur:'bulbasaur',venusaur:'bulbasaur',
  charmander:'charmander',charmeleon:'charmander',charizard:'charmander',
  squirtle:'squirtle',wartortle:'squirtle',blastoise:'squirtle'};
 for(const id of known)if(base[id])return base[id];
 for(const m of s?.team||[])if(base[m.id])return base[m.id];
 return 'bulbasaur';
}
export const STAGES=Object.freeze([...GYMS,...ELITE]);
export const STARTERS=Object.freeze(['bulbasaur','charmander','squirtle']);
export const KANTO_DEX=Object.freeze('Bulbasaur,Ivysaur,Venusaur,Charmander,Charmeleon,Charizard,Squirtle,Wartortle,Blastoise,Caterpie,Metapod,Butterfree,Weedle,Kakuna,Beedrill,Pidgey,Pidgeotto,Pidgeot,Rattata,Raticate,Spearow,Fearow,Ekans,Arbok,Pikachu,Raichu,Sandshrew,Sandslash,Nidoran♀,Nidorina,Nidoqueen,Nidoran♂,Nidorino,Nidoking,Clefairy,Clefable,Vulpix,Ninetales,Jigglypuff,Wigglytuff,Zubat,Golbat,Oddish,Gloom,Vileplume,Paras,Parasect,Venonat,Venomoth,Diglett,Dugtrio,Meowth,Persian,Psyduck,Golduck,Mankey,Primeape,Growlithe,Arcanine,Poliwag,Poliwhirl,Poliwrath,Abra,Kadabra,Alakazam,Machop,Machoke,Machamp,Bellsprout,Weepinbell,Victreebel,Tentacool,Tentacruel,Geodude,Graveler,Golem,Ponyta,Rapidash,Slowpoke,Slowbro,Magnemite,Magneton,Farfetchd,Doduo,Dodrio,Seel,Dewgong,Grimer,Muk,Shellder,Cloyster,Gastly,Haunter,Gengar,Onix,Drowzee,Hypno,Krabby,Kingler,Voltorb,Electrode,Exeggcute,Exeggutor,Cubone,Marowak,Hitmonlee,Hitmonchan,Lickitung,Koffing,Weezing,Rhyhorn,Rhydon,Chansey,Tangela,Kangaskhan,Horsea,Seadra,Goldeen,Seaking,Staryu,Starmie,MrMime,Scyther,Jynx,Electabuzz,Magmar,Pinsir,Tauros,Magikarp,Gyarados,Lapras,Ditto,Eevee,Vaporeon,Jolteon,Flareon,Porygon,Omanyte,Omastar,Kabuto,Kabutops,Aerodactyl,Snorlax,Articuno,Zapdos,Moltres,Dratini,Dragonair,Dragonite,Mewtwo,Mew'.split(','));
// Stage indexes stay stable for existing saves. 13 early route trainers,
// gradually more towards Giovanni, a real Victory Road, then direct Elite
// Four and Champion battles rather than dozens of identical boss rematches.
// Stage 8: 17 Victory Road trainers BEFORE the League; the League itself
// (owner 2026-11-30) is only Lorelei, Bruno, Agatha, Lance and the Champion.
export const TRAINERS_PER_GYM=stage=>stage<8?13+stage*2:stage===8?17:0;

// NPC species follow the same Kanto level thresholds as player evolutions.
// Never choose an arbitrary branch (Eevee), and never evolve a fighter mid-battle.
const trainerEvolutionSteps=new Map();
for(const [to,[from,atLevel]] of Object.entries(KANTO_LEVEL_EVOLUTIONS)){
 const options=trainerEvolutionSteps.get(from)||[];
 options.push({to,atLevel});
 trainerEvolutionSteps.set(from,options);
}
export function trainerSpeciesForLevel(species,level){
 let current=String(species||'').toLowerCase();
 if(!Number.isInteger(level)||level<1)return current;
 for(let i=0;i<4;i++){
  const options=trainerEvolutionSteps.get(current)||[];
  if(options.length!==1||level<options[0].atLevel)break;
  current=options[0].to;
 }
 return current;
}


function newMember(species,level=5){
 const exp=createPokemonProgression(species,level);
 return {id:species,progression:exp,uid:species+'-'+Math.random().toString(36).slice(2,9),hp:100};
}
export function createCampaign(starter){
 if(!STARTERS.includes(starter))throw new Error('Choose an original Kanto starter');
 return {version:1,starter,stage:0,trainer:0,team:[newMember(starter),newMember('mewtwo',50)],box:[],dexSeen:[starter],dexCaught:[starter],dexShinySeen:[],dexShinyCaught:[],
  active:0,wins:0,losses:0,capturesInStage:0,pendingCapture:null,
  money:1400,inventory:{pokeball:5,greatball:0,ultraball:0,potion:3,superpotion:0,tms:[]},
  wildEncountersStage:0,pendingWild:null,
  badges:[],leagueHonors:[],gymTMClaims:[],lastMessage:'Campanha iniciada. Treine e enfrente os 13 treinadores antes de Brock.',champion:false};
}
// Production-only new game. The original createCampaign factory deliberately
// retains its historical Mewtwo fixture for test/replay compatibility; do not
// let that level-50 debug fighter enter a NEW player's Kanto journey.
// Legacy saves are never rewritten or stripped of Pokémon by this function.
export function createPlayerCampaign(starter){
 const state=createCampaign(starter);
 state.team=state.team.filter(member=>member.id!=='mewtwo');
 if(state.team.length!==1||state.team[0].id!==starter)
  throw Error('Fresh Kanto campaign must contain exactly its chosen starter');
 return state;
}
// A string can be valid JSON while no longer being a usable campaign.
// Do not overwrite the last good backup with such a structurally broken save.
function usableCampaignSnapshot(s){
 return s?.version===1&&Array.isArray(s.team)&&s.team.length>0&&
  s.team.every(m=>m&&typeof m==='object'&&typeof m.id==='string'&&m.id.length>0)&&
  (!('box'in s)||Array.isArray(s.box)&&s.box.every(m=>
   m&&typeof m==='object'&&typeof m.id==='string'&&m.id.length>0))&&
  Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=STAGES.length&&
  Number.isInteger(s.trainer)&&s.trainer>=0;
}
// Economic corruption is distinct from legacy optional-field migration.
// A broken primary must never replace a clean backup or silently reset
// earned money/items when a clean checkpoint is still available.
function economySnapshotSafe(s){
 const inv=s?.inventory;
 return Number.isFinite(s?.money)&&s.money>=0&&
  inv&&typeof inv==='object'&&!Array.isArray(inv)&&Array.isArray(inv.tms)&&
  ['pokeball','greatball','ultraball','potion','superpotion']
   .every(key=>Number.isInteger(inv[key])&&inv[key]>=0)&&
  MART_ITEMS.filter(item=>item.kind==='status').every(item=>
   inv[item.id]===undefined||(Number.isInteger(inv[item.id])&&inv[item.id]>=0));
}
// Duplicate non-empty identities across the team and PC are structural save
// corruption. Older saves without UIDs remain readable and are not discarded.
function hasRepeatedMemberUid(s){
 const seen=new Set();
 for(const member of [...s.team,...(Array.isArray(s.box)?s.box:[])]){
  const uid=member?.uid;
  if(typeof uid!=='string'||!uid)continue;
  if(seen.has(uid))return true;
  seen.add(uid);
 }
 return false;
}
// Preserve every team/PC member in its original slot. When no clean
// checkpoint exists, retain the first UID and give later collisions stable,
// collision-free identities; never remove or create a Pokemon entry.
function repairRepeatedMemberUids(s){
 const members=[...s.team,...(Array.isArray(s.box)?s.box:[])];
 const reserved=new Set(members.map(m=>m?.uid).filter(uid=>typeof uid==='string'&&uid));
 const seen=new Set();
 let repaired=false;
 for(const member of members){
  const uid=member?.uid;
  if(typeof uid!=='string'||!uid)continue; // Legacy saves stay readable.
  if(!seen.has(uid)){seen.add(uid);continue;}
  let suffix=1,unique;
  do{unique=uid+'-recovered-'+suffix++;}while(reserved.has(unique));
  member.uid=unique;
  reserved.add(unique);
  seen.add(unique);
  repaired=true;
 }
 return repaired;
}
function parseUsableCampaign(raw){
 if(!raw)return null;
 try{
  const data=JSON.parse(raw);
  return usableCampaignSnapshot(data)?data:null;
 }catch{return null}
}
export function readCampaign(storage=localStorage){
 try{
  // Browsers and storage adapters can deny access to one key while the
  // other remains readable. A failed backup read must not hide a valid
  // primary save (nor should a failed primary read hide a valid backup).
  let raw=null,backup=null;
  try{raw=storage.getItem(SAVE_KEY)}catch{/* primary key inaccessible */}
  try{backup=storage.getItem(SAVE_BACKUP_KEY)}catch{/* backup key inaccessible */}
  const primary=parseUsableCampaign(raw);
  const fallback=parseUsableCampaign(backup);
  // Prefer a clean backup. Otherwise preserve every stored member and
  // repair only colliding identities, archiving original bytes before save.
  // A backup with broken money/inventory is not a safe replacement for a
  // duplicate-UID primary with intact economy. Repair the UIDs in place
  // instead of silently resetting earned funds or items from that backup.
  const recoverUid=!!(primary&&fallback&&hasRepeatedMemberUid(primary)&&
   !hasRepeatedMemberUid(fallback)&&economySnapshotSafe(fallback));
  const recoverEconomy=!!(primary&&fallback&&!economySnapshotSafe(primary)&&economySnapshotSafe(fallback));
  const recoverCheckpoint=recoverUid||recoverEconomy;
  const s=recoverCheckpoint?fallback:(primary||fallback);
  if(!s)return null;
  const repairedUid=hasRepeatedMemberUid(s)&&repairRepeatedMemberUids(s);
  // Recover from truncation, JSON-valid corruption and duplicated identities.
  if((!primary||recoverCheckpoint)&&backup){
   // A full/read-only storage must not turn a valid backup into a blank game.
   // Keep the original backup intact so the next read can recover again.
   try{storage.setItem(SAVE_KEY,backup)}catch{/* read-only or quota-exceeded storage */}
  }
  // Additive v1 migration. Do not reset saves or lose stored Pokémon.
  let migrated=!!repairedUid;
  // Old saves stored Elite victories alongside gym badges. Preserve them in
  // a separate field so the badge case contains only the eight Kanto awards.
  const legacyHonors=new Set(ELITE.map(stage=>stage.badge));
  const oldBadges=Array.isArray(s.badges)?s.badges:[];
  const badges=[...new Set(oldBadges.filter(b=>!legacyHonors.has(b)))];
  const leagueHonors=[...new Set([...(Array.isArray(s.leagueHonors)?s.leagueHonors:[]),...oldBadges.filter(b=>legacyHonors.has(b))])];
  if(JSON.stringify(s.badges)!==JSON.stringify(badges)||JSON.stringify(s.leagueHonors)!==JSON.stringify(leagueHonors)){
   s.badges=badges;s.leagueHonors=leagueHonors;migrated=true;
  }
  if(!STARTERS.includes(s.starter)){s.starter=campaignStarter(s);migrated=true;}
  if(!Array.isArray(s.box)){s.box=[];migrated=true}
  if(s.team.length>6){s.box.unshift(...s.team.splice(6));migrated=true}
  if(!Number.isInteger(s.active)||s.active<0||s.active>=s.team.length){
   s.active=0;migrated=true;
  }
  if(!Number.isInteger(s.capturesInStage)||s.capturesInStage<0){
   s.capturesInStage=0;migrated=true;
  }
  if(!Array.isArray(s.dexCaught)){
   s.dexCaught=[...new Set([...s.team,...s.box].map(p=>p.id).filter(id=>id!=='mewtwo'))];
   migrated=true;
  }
  if(!Array.isArray(s.dexSeen)){s.dexSeen=[...s.dexCaught];migrated=true}
  // Additive migration for already-owned Shiny individuals. Never reroll
  // their chance on load or drop Pokémon stored by an older build.
  if(!Array.isArray(s.dexShinySeen)){s.dexShinySeen=[];migrated=true}
  if(!Array.isArray(s.dexShinyCaught)){s.dexShinyCaught=[];migrated=true}
  for(const member of [...s.team,...s.box]){
   if(member?.shiny!==true)continue;
   if(!s.dexShinyCaught.includes(member.id)){s.dexShinyCaught.push(member.id);migrated=true}
   if(!s.dexShinySeen.includes(member.id)){s.dexShinySeen.push(member.id);migrated=true}
  }
  if(!Number.isFinite(s.money)||s.money<0){s.money=1400;migrated=true}
  if(!s.inventory||typeof s.inventory!=='object'){
   s.inventory={pokeball:5,greatball:0,ultraball:0,potion:3,superpotion:0,tms:[]};migrated=true;
  }
  for(const [item,n] of Object.entries({pokeball:5,greatball:0,ultraball:0,potion:3,superpotion:0})){
   if(!Number.isInteger(s.inventory[item])||s.inventory[item]<0){s.inventory[item]=n;migrated=true}
  }
  for(const item of MART_ITEMS.filter(i=>i.kind==='status')){
   if(!Number.isInteger(s.inventory[item.id])||s.inventory[item.id]<0){s.inventory[item.id]=0;migrated=true;}
  }
  if(!Array.isArray(s.inventory.tms)){s.inventory.tms=[];migrated=true}
  if(!Array.isArray(s.gymTMClaims)){
   // Brock was already awarded by older builds, including consumed TMs.
   s.gymTMClaims=s.stage>0?['tm-rock-tomb']:[];migrated=true;
  }
  // Add missing rewards to existing completed gyms once; never recreate a
  // consumed reward or infer a victory from a malformed badge alone.
  for(let i=0;i<Math.min(s.stage,GYMS.length);i++){
   if(s.badges.includes(GYMS[i].badge)&&grantGymTM(s,i,{migration:true}).claimed)migrated=true;
  }
  if(!Number.isInteger(s.wildEncountersStage)||s.wildEncountersStage<0){s.wildEncountersStage=0;migrated=true}
  if(s.pendingCapture){s.pendingCapture=null;migrated=true}
  if(!('pendingWild'in s)){s.pendingWild=null;migrated=true}
  if(s.pendingWild&&(!Number.isFinite(s.pendingWild.hpPercent)||s.pendingWild.hpPercent<1)){
   s.pendingWild.hpPercent=100;migrated=true;
  }
  // Never silently add a level-50 tester to a genuine player's save.
  // Previous saves containing Mewtwo remain unchanged: the migration only
  // fills missing metadata and never deletes existing Pokémon or PC data.
  // Invalid stale wild markers from a previous stage must never be replayed.
  if(s.pendingWild&&s.pendingWild.stage!==s.stage){s.pendingWild=null;migrated=true}
  for(const member of [...s.team,...s.box])if(enforceCampaignCap(member,s.stage))migrated=true;
  if(migrated){
   // Migrations are additive. If storage cannot be written, the recovered
   // campaign remains playable in memory; no Pokémon/progress is discarded.
   try{saveCampaign(s,storage)}catch{/* migration can be retried on next load */}
  }
  return s;
 }catch{return null}
}
export function saveCampaign(state,storage=localStorage){
 // Reject broken snapshots BEFORE touching either storage key. A valid
 // checkpoint must never be replaced by an empty party, invalid stage or
 // duplicate member identity (including collisions between party and PC).
 // Legacy members without UIDs remain supported by the read migration.
 if(!usableCampaignSnapshot(state)||hasRepeatedMemberUid(state)||!economySnapshotSafe(state))
  throw new TypeError('Refusing to persist an invalid or duplicate-UID campaign');
 const serialized=JSON.stringify(state);
 const previous=storage.getItem(SAVE_KEY);
 let rotatedBackup=false,originalBackup=null;
 if(previous&&previous!==serialized){
  const candidate=parseUsableCampaign(previous);
  // Rotate clean checkpoints normally. If this is the only surviving
  // duplicate-UID primary, archive its exact bytes before replacement.
  // A denied archive write must abort the primary write, not lose evidence.
  if(candidate){
   originalBackup=storage.getItem(SAVE_BACKUP_KEY);
   if((!hasRepeatedMemberUid(candidate)&&economySnapshotSafe(candidate))||
      !originalBackup){
    storage.setItem(SAVE_BACKUP_KEY,previous);
    rotatedBackup=true;
   }
  }
 }
 try{
  storage.setItem(SAVE_KEY,serialized);
 }catch(error){
  // localStorage updates one key atomically, but not BOTH keys as a
  // transaction. If the primary write was denied AFTER backup rotation,
  // restore the exact prior backup (or remove the newly created backup).
  // Even when rollback is denied, never mask the original primary failure:
  // the previously committed primary checkpoint stays recoverable.
  if(rotatedBackup){
   try{
    if(originalBackup===null)storage.removeItem(SAVE_BACKUP_KEY);
    else storage.setItem(SAVE_BACKUP_KEY,originalBackup);
   }catch{/* Storage may also deny rollback; preserve primary and error */}
  }
  throw error;
 }
 return state;
}
// Reset must remove the backup FIRST. If backup removal is denied, keep the
// primary untouched; otherwise a later read could resurrect an old checkpoint.
// If the PRIMARY deletion is denied after the backup was cleared, restore
// the exact previous backup bytes so a failed reset cannot silently lose a
// recovery point. localStorage is not a multi-key transaction; if the browser
// also forbids rollback, preserve the primary and propagate the original error.
export function resetCampaign(storage=localStorage){
 // Native localStorage has getItem; injected legacy/test storage adapters
 // may only expose removeItem. Keep the previous reset contract for those
 // adapters while recovering backup bytes whenever reading is supported.
 const previousBackup=typeof storage.getItem==='function'?
  storage.getItem(SAVE_BACKUP_KEY):null;
 storage.removeItem(SAVE_BACKUP_KEY);
 try{storage.removeItem(SAVE_KEY);}
 catch(error){
  if(previousBackup!==null){
   try{storage.setItem(SAVE_BACKUP_KEY,previousBackup);}
   catch{/* Primary remains; never mask the original reset failure */}
  }
  throw error;
 }
}
// Pokédex data describes encounters/captures, not which sprites are playable.
export function recordSeen(s,id){
 // Keep distinct male/female Nidoran IDs while displaying native Dex symbols.
 const dexId=id==='nidoran-f'?'nidoran♀':id==='nidoran-m'?'nidoran♂':
  id==='mr-mime'?'mrmime':String(id||'').toLowerCase();
 if(!id||!KANTO_DEX.some(name=>name.toLowerCase()===dexId))return false;
 s.dexSeen??=[];if(s.dexSeen.includes(id))return false;
 s.dexSeen.push(id);return true;
}
export function recordCaught(s,id){
 const added=recordSeen(s,id);s.dexCaught??=[];
 if(!s.dexCaught.includes(id)){s.dexCaught.push(id);return true}
 return added;
}
// Species-level Pokédex markers do not change the Shiny flag of an individual.
function recordShiny(s,id,caught=false){
 s.dexShinySeen??=[];
 if(!s.dexShinySeen.includes(id))s.dexShinySeen.push(id);
 if(caught){
  s.dexShinyCaught??=[];
  if(!s.dexShinyCaught.includes(id))s.dexShinyCaught.push(id);
 }
}
// PC transfers must not change the live party until the new checkpoint is
// persisted. A denied localStorage write (quota/private mode) otherwise leaves
// the UI with a party/PC different from the last recoverable save.
function persistPartyTransfer(s,changes){
 const next={...s,...changes};
 saveCampaign(next);
 Object.assign(s,changes);
 return true;
}
export function storePokemon(s,index){
 if(!Number.isInteger(index)||index<0||index>=s.team.length||s.team.length<=1)return false;
 const team=s.team.slice(),box=Array.isArray(s.box)?s.box.slice():[];
 const [member]=team.splice(index,1);
 box.push(member);
 let active=s.active;
 if(active===index)active=0;
 else if(index<active)active--;
 return persistPartyTransfer(s,{team,box,active,
  lastMessage:member.id+' enviado para o PC.'});
}
export function withdrawPokemon(s,index){
 if(!Number.isInteger(index)||index<0||index>=s.box.length||s.team.length>=6)return false;
 const team=s.team.slice(),box=s.box.slice();
 const [member]=box.splice(index,1);
 team.push(member);
 return persistPartyTransfer(s,{team,box,
  lastMessage:member.id+' entrou na equipe.'});
}
export function swapPokemon(s,teamIndex,boxIndex){
 if(!Number.isInteger(teamIndex)||teamIndex<0||teamIndex>=s.team.length||
    !Number.isInteger(boxIndex)||boxIndex<0||boxIndex>=s.box.length)return false;
 const team=s.team.slice(),box=s.box.slice();
 const old=team[teamIndex];
 team[teamIndex]=box[boxIndex];box[boxIndex]=old;
 return persistPartyTransfer(s,{team,box,
  lastMessage:team[teamIndex].id+' trocado com '+old.id+'.'});
}
// In the real regional party battles, regular checkpoint AI must climb
// gradually from easy to master without modifying any original enemy kit.
// Leader battles use the gym arena of the 0.77.3 base client
// (ARENAS_GIMNASIO ids, art in alpha0773-arenas/). Lance fights in the
// Blackthorn dragon temple. Viridian and the other Elite Four keep their
// arena. Unknown ids fall back to the native default arena (arenaDe).
export const LEADER_ARENAS=Object.freeze({0:'pewter',1:'cerulean',2:'vermilion',3:'celadon',
 4:'fuchsia',5:'saffron',6:'cinnabar',7:'t2-viridian',8:'t2-lorelei',9:'t2-bruno',10:'t2-agatha',11:'t2-lance',12:'t2-champion'});
export function campaignDifficultyTier(stage,leader=false,role='trainer'){
 const level=Math.max(0,Math.trunc(Number(stage)||0));
 if(leader)return level>=8?'maestro':level>=4?'dificil':'normal';
 if(level>=8)return 'maestro';
 if(level>=6)return 'dificil';
 if(level>=3||role==='rival')return 'normal';
 return 'facil';
}
export function currentOpponent(s){
 if(s.champion||s.stage>=STAGES.length)return null;
 const gym=STAGES[s.stage];
 const leader=s.trainer>=TRAINERS_PER_GYM(s.stage);
 const list=gym.enemy;
 const encounter=regionalTrainer(s.stage,s.trainer);
 const node=routeNode(s.stage,s.trainer,TRAINERS_PER_GYM(s.stage));
 const role=leader?'leader':node.type;
 const originalStarter=campaignStarter(s);
 const rivalId=originalStarter==='charmander'?'squirtle':
  originalStarter==='squirtle'?'bulbasaur':'charmander';
 const championId=rivalChampionTeam(originalStarter).at(-1);
 const level=trainerLevelFor(s.stage,s.trainer,TRAINERS_PER_GYM(s.stage),leader);
 const baseSpecies=leader?(s.stage===STAGES.length-1?championId:gym.boss):role==='rival'?rivalId:
  role==='rocket'?regionalRocket(s.stage,s.trainer):
  (encounter?.id||list[s.trainer%list.length]);
 // Fixed gym/League rosters remain untouched; rival and regular NPCs evolve
 // as their levels rise, with the actual evolved sprite and attacks.
 const species=leader?baseSpecies:trainerSpeciesForLevel(baseSpecies,level);
 return {id:species,leader,kind:role,
  spriteKind:leader?null:role==='rival'?'rival':role==='rocket'?'rocket':
   (encounter?.spriteKind||'youngster'),
  name:leader?gym.leader:role==='rival'?'Rival':role==='rocket'?'Equipe Rocket':
   (encounter?.name||'Treinador '+(s.trainer+1)),
  level,arena:leader&&LEADER_ARENAS[s.stage]||gym.arena,city:gym.city};
}
// Route selection must never create a full-HP battle actor from a fainted save.
// Resume with an already-conscious reserve, or let the player use the Center.
export function ensureConsciousActive(s){
 if(s?.team?.[s.active]?.hp>0)return true;
 const reserve=s?.team?.findIndex(m=>m?.hp>0)??-1;
 if(reserve<0)return false;
 // Persist first: failed storage must not select a different live battler.
 saveCampaign({...s,active:reserve});
 s.active=reserve;
 return true;
}
export function startBattle(s){
 if(!ensureConsciousActive(s))
  throw new Error('Equipe desmaiada: visite o Centro Pokémon antes de batalhar.');
 const opponent=currentOpponent(s);
 if(!opponent)throw new Error('Kanto campaign completed');
 // Scale the ORIGINAL Poké Arena tactical bot as Kanto progresses:
 // its native difficulty adjusts reactions, evasions and attack judgment.
 // The opponent descriptor names the ACE, but real gym/League battles
 // always send their first roster member initially. Never mark an unseen
 // ace in the Pokédex before the player has actually faced that species.
 const firstSeen=opponent.leader?
  STAGES[s.stage]?.leaderTeam?.[0]||opponent.id:opponent.id;
 // The first seen species belongs to the battle checkpoint. A denied
 // write must not register a Pokémon in RAM that the save never recorded.
 const nextDexSeen=[...(s.dexSeen||[])];
 const next={...s,dexSeen:nextDexSeen};
 recordSeen(next,firstSeen);
 saveCampaign(next);
 s.dexSeen=nextDexSeen;
 const tier=campaignDifficultyTier(s.stage,opponent.leader,opponent.kind);
 return {p1:s.team[s.active].id,p2:opponent.id,modo:'cpu',nivel:tier,
  arena:opponent.arena,mandos:['kbm','cpu'],torre2:{stage:s.stage,trainer:s.trainer,kind:'trainer',
   playerLevel:s.team[s.active].progression?.level??5,
   enemyLevel:opponent.level,hardCap:currentLevelCap(s.stage)}};
}
// Kanto-only whole-party Exp Share. Award FULL reward to every owned
// party member (never split one reward six ways), with level caps enforced.
// The special level-50 Mewtwo is a fixed tester and deliberately gains no EXP.
// Evolution remains AFTER the battle; no approved combat sprite is modified.
export function awardSharedTeamExperience(state,reward,{kind='trainer'}={}){
 const gains=[],evolutions=[];
 for(let index=0;index<state.team.length;index++){
  const member=state.team[index],progress=member?.progression;
  if(!progress)continue;
  // Held items (individuality.js): Lucky Egg / Exp. Share / Soothe Bell.
  const growth=awardCampaignExperience(progress,Math.round(reward*expFactor(member)),state.stage,{
   tester:member.id==='mewtwo'});
  machoBraceGrowth(member);
  // FireRed route families with branching later-generation evolutions:
  // complete the Kanto lineage during the campaign without stalling on a
  // choice dialog which this one-click map does not implement.
  // Everstone: no evolution while it is held (it evolves later without it).
  const evolved=blocksEvolution(member)?{evolutions:[]}:resolveEvolutionAfterBattle(progress,'victory',({species,choices})=>{
   const kanto={gloom:'vileplume',poliwhirl:'poliwrath',slowpoke:'slowbro'};
   return choices.includes(kanto[species])?kanto[species]:null;
  });
  const before=member.id;
  member.id=progress.species;
  if(before!==member.id){
   // A newly evolved form MUST recalculate LMB/RMB/Q/E from its own kit.
   // Preserve collected TMs, party position, HP, XP and nickname; only the
   // stale four-slot selection from the pre-evolution form is invalidated.
   member.moves=[];
   delete member.movePlanSpecies;
  }
  gains.push({index,uid:member.uid,id:member.id,before,reward:growth.experienceGained,
   fromLevel:growth.fromLevel,toLevel:growth.toLevel,
   levelsGained:growth.levelsGained,tester:!!growth.tester,kind});
  for(const event of evolved.evolutions||[]){
   // A Pokémon obtained through evolution counts as caught in the Gen III
   // Pokédex, including intermediate forms gained in one post-battle award.
   // Use the existing idempotent recorder (also registers the form as seen).
   recordCaught(state,event.to);
   if(member.shiny===true)recordShiny(state,event.to,true);
   evolutions.push({index,uid:member.uid,...event});
  }
 }
 return {gains,evolutions,totalRecipients:gains.filter(x=>!x.tester).length};
}
// Eevee's three Kanto options have the SAME level-only requirement.
// After its XP is awarded, the choice remains pending in the normal save
// until the trainer picks one; no random branch, extra item or battle flag.
export const EEVEE_KANTO_CHOICES=Object.freeze(['vaporeon','jolteon','flareon']);
// Legacy v1 team/PC entries can lack a UID. Expose a stable, collision-free
// selector without mutating the live save; assign it only after a successful
// evolution checkpoint. Other team members and all modern UIDs stay intact.
function eeveeEntries(state){
 const team=Array.isArray(state?.team)?state.team:[];
 const box=Array.isArray(state?.box)?state.box:[];
 const reserved=new Set([...team,...box].map(m=>m?.uid)
  .filter(uid=>typeof uid==='string'&&uid.length>0));
 const entries=[];
 for(const [location,group] of [['team',team],['box',box]]){
  group.forEach((member,index)=>{
   const hasUid=typeof member?.uid==='string'&&member.uid.length>0;
   let uid=hasUid?member.uid:'legacy-eevee:'+location+':'+index;
   if(!hasUid){
    while(reserved.has(uid))uid+=':recovered';
    reserved.add(uid);
   }
   entries.push({member,uid,location,index});
  });
 }
 return entries;
}
export function pendingEeveeEvolution(state){
 for(const {member,uid} of eeveeEntries(state)){
  if(member?.id==='eevee'&&member.progression?.species==='eevee'&&
     levelEvolutionChoices(member.progression).some(id=>EEVEE_KANTO_CHOICES.includes(id)))
   return {uid,level:member.progression.level,choices:EEVEE_KANTO_CHOICES.slice()};
 }
 return null;
}
export function chooseEeveeEvolution(state,uid,choice,random=Math.random){
 // Do not trust UI state or a manually edited save. Resolve only a named
 // Eevee that has REALLY met Lv30; do not mutate on invalid requests.
 if(typeof uid!=='string'||!(choice==='random'||EEVEE_KANTO_CHOICES.includes(choice)))
  return {ok:false,reason:'Evolução inválida.'};
 const selected=eeveeEntries(state).find(entry=>entry.uid===uid);
 const member=selected?.member;
 if(!member||member.id!=='eevee'||member.progression?.species!=='eevee'||
   !(choice==='random'?EEVEE_KANTO_CHOICES.some(id=>levelEvolutionChoices(member.progression).includes(id)):
     levelEvolutionChoices(member.progression).includes(choice)))
  return {ok:false,reason:'Eevee ainda não está pronto para evoluir.'};
 if(choice==='random'){
  const available=EEVEE_KANTO_CHOICES.filter(id=>levelEvolutionChoices(member.progression).includes(id));
  const roll=Number(random());
  const sample=Number.isFinite(roll)?Math.max(0,Math.min(.999999999,roll)):0;
  choice=available[Math.floor(sample*available.length)];
 }
 // Stage the entire evolution, Pokédex registration and message before
 // touching the live party/PC. A denied primary or backup write must leave
 // Eevee pending at Lv30 so the trainer can retry the same choice.
 const nextProgress=JSON.parse(JSON.stringify(member.progression));
 const result=resolveEvolutionAfterBattle(nextProgress,'finished',choice);
 if(!result.ok||result.evolutions.length!==1||result.evolutions[0].to!==choice)
  return {ok:false,reason:'Evolução não concluída.'};
 const evolved={...member,uid,id:nextProgress.species,progression:nextProgress,moves:[]};
 delete evolved.movePlanSpecies;
 const next={...state,
  team:state.team.map((p,i)=>selected.location==='team'&&i===selected.index?evolved:p),
  box:(state.box||[]).map((p,i)=>selected.location==='box'&&i===selected.index?evolved:p),
  dexSeen:[...(state.dexSeen||[])],dexCaught:[...(state.dexCaught||[])],
  dexShinySeen:[...(state.dexShinySeen||[])],
  dexShinyCaught:[...(state.dexShinyCaught||[])],
  lastMessage:'Eevee evoluiu para '+choice.toUpperCase()+' após atingir o nível 30!'};
 recordCaught(next,choice);
 if(member.shiny===true)recordShiny(next,choice,true);
 saveCampaign(next);
 // Preserve the original Pokémon/progression references used by UI callers.
 // Only a committed save can assign a missing legacy UID, remove the
 // pending choice or refresh the old move kit.
 member.uid=uid;
 Object.assign(member.progression,nextProgress);
 member.id=evolved.id;
 member.moves=[];
 delete member.movePlanSpecies;
 state.dexSeen=next.dexSeen;
 state.dexCaught=next.dexCaught;
 state.dexShinySeen=next.dexShinySeen;
 state.dexShinyCaught=next.dexShinyCaught;
 state.lastMessage=next.lastMessage;
 return {ok:true,uid,from:'eevee',to:choice,level:member.progression.level};
}
export function grantGymTM(s,stage,{migration=false}={}){
 const id=GYM_TM_REWARDS[stage];
 if(!id)return {claimed:false};
 s.gymTMClaims??=[];
 if(s.gymTMClaims.includes(id))return {claimed:false};
 const item=MART_ITEMS.find(x=>x.id===id);
 if(!item)return {claimed:false};
 const already=migration&&(s.inventory.tms.includes(id)||[...s.team,...(s.box||[])].some(m=>m.tmMoves?.includes(item.move)));
 if(!already)s.inventory.tms.push(id);
 s.gymTMClaims.push(id);
 return {claimed:true,item,added:!already};
}
// Stage combat rewards off the live save. A failed primary/backup write must
// not grant XP, money, badges, TMs, a level/evolution or a rematch win in RAM.
function commitBattleOutcome(state,produce){
 const next=JSON.parse(JSON.stringify(state));
 const outcome=produce(next);
 if(outcome?.ok===false)return outcome;
 saveCampaign(next);
 Object.assign(state,next);
 return outcome;
}
// Owner 2026-11-30: the Elite Four works like FireRed. The League run starts
// with Lorelei (stage 8 leader) and goes to the Champion; inside it there is
// no Pokémon Center, Mart, tall grass or side battles — only bag medicine —,
// wins do not heal, and ANY loss sends the player back to Lorelei.
export const LEAGUE_STAGE=8;
export function isLeagueFight(s){const st=Number(s?.stage);return !s?.champion&&(st>LEAGUE_STAGE||(st===LEAGUE_STAGE&&Number(s?.trainer)>=TRAINERS_PER_GYM(LEAGUE_STAGE)))}
export function inLeague(s){return s?.leagueRun===true&&!s?.champion}
export const LEAGUE_LOCKED='Dentro da Liga não há Centro Pokémon, loja nem grama alta: use as poções da bolsa.';
export function resolveBattle(s,won,random=Math.random){
 const opponent=currentOpponent(s);
 if(!opponent)throw new Error('No battle pending');
 return commitBattleOutcome(s,next=>{
  const league=isLeagueFight(next);
  if(!won){
   next.losses++;next.team[next.active].hp=Math.min(next.team[next.active].hp??100,35);
   next.pendingCapture=null;
   if(league){
    // Whiteout: back to the start of the League, team healed (FireRed).
    next.stage=LEAGUE_STAGE;next.trainer=TRAINERS_PER_GYM(LEAGUE_STAGE);next.leagueRun=false;
    next.team=next.team.map(m=>({...m,hp:100,status:null,confusion:null}));
    next.leagueResets=(Number(next.leagueResets)||0)+1;
    next.lastMessage='Derrota contra '+opponent.name+' na Liga! Você volta para o começo da Liga (Lorelei). A equipe foi curada.';
    return {won:false,message:next.lastMessage,evolutions:[],leagueReset:true};
   }
   next.lastMessage='Derrota contra '+opponent.name+'. Cure a equipe e tente novamente.';
   return {won:false,message:next.lastMessage,evolutions:[]};
  }
  recordSeen(next,opponent.id);
  const member=next.team[next.active];
  next.lastRewardTM=null;next.lastHeldReward=null;
  const reward=xpRewardFor(next.stage,TRAINERS_PER_GYM(next.stage),opponent.leader?'leader':'trainer');
  const shared=awardSharedTeamExperience(next,reward,{kind:'trainer'});
  const growth=shared.gains.find(g=>g.index===next.active);
  // Inside the League a win does not heal (FireRed).
  if(!league)member.hp=100;
  next.wins++;rechargeRematches(next);
  // Amulet Coin anywhere in the team doubles the prize money.
  next.money=(next.money??1400)+(opponent.leader?1200:opponent.kind==='rival'?460:opponent.kind==='rocket'?360:180+next.stage*60)*moneyFactor(next.team);
  next.pendingCapture=null;
  if(opponent.leader){
   // Secret title "Especialista": the whole team shares one type.
   if(monoTypeTeam(next.team))next.secretFlags={...(next.secretFlags||{}),monoLeader:true};
   const awards=next.stage<GYMS.length?next.badges:(next.leagueHonors??=[]);
   const freshBadge=!awards.includes(STAGES[next.stage].badge);
   if(freshBadge)awards.push(STAGES[next.stage].badge);
   // Held item of the gym's type, first win only (individuality.js).
   if(freshBadge&&LEADER_ITEMS[next.stage]){
    const g=giveHeldOnce(next,LEADER_ITEMS[next.stage]);if(g.given){next.inventory=g.state.inventory;next.heldObtained=g.state.heldObtained;next.lastHeldReward=LEADER_ITEMS[next.stage]}}
   const tm=grantGymTM(next,next.stage);
   next.lastRewardTM=tm.added?tm.item.name:null;
   next.stage++;next.trainer=0;next.capturesInStage=0;next.wildEncountersStage=0;next.pendingWild=null;
   if(next.stage>=STAGES.length){next.champion=true;next.leagueRun=false}
   else if(league)next.leagueRun=true;
  }else next.trainer++;
  next.lastMessage='Vitória! +'+reward+' EXP para toda a equipe ('+
   shared.totalRecipients+' Pokémon). '+(next.lastRewardTM?'Recebeu '+next.lastRewardTM+'. ':'')+(next.lastHeldReward?'Item de batalha: '+HELD_ITEMS[next.lastHeldReward].name+'. ':'')+(shared.evolutions.length?
   shared.evolutions.length+' evolução(ões) após a batalha!':'');
  return {won:true,message:next.lastMessage,reward,growth,sharedExp:shared.gains,
   evolutions:shared.evolutions,opponent};
 });
}
// Wild captures are requested from the live battle while the foe still has HP.
// Previously finished trainer fights keep their existing reward-capture flow.
// Secret titles (legacy.js): every team member shares at least one type.
export function monoTypeTeam(team){
 const t=(Array.isArray(team)?team:[]).map(m=>kantoTypes(m?.id));
 if(!t.length||t.some(x=>!x.length))return false;
 return t[0].some(type=>t.every(x=>x.includes(type)));
}
export function attemptCapture(s,random=Math.random,ball='pokeball',options={}){
 const inWild=options?.duringBattle===true;
 if(!inWild)return {ok:false,reason:'Pokémon de treinadores não podem ser capturados.'};
 const candidate=inWild?s.pendingWild:s.pendingCapture;
 if(!candidate)return {ok:false,reason:'Nenhum Pokémon disponível para captura.'};
 if(!['pokeball','greatball','ultraball','masterball'].includes(ball)||!(s.inventory?.[ball]>0))
  return {ok:false,reason:'Sem Pokébolas! Visite o Mart.'};
 if(inWild&&candidate.stage!==s.stage)
  return {ok:false,reason:'Encontro selvagem expirado.'};
 // Enemy HP and status are read at the instant of the throw.
 const target={...candidate,wild:inWild,
  hpPercent:inWild?Math.max(1,Math.min(100,Number(options.hpPercent??candidate.hpPercent??100))):100,
  hp:options.hp,hpMax:options.hpMax,
  status:inWild?options.status:'none'};
 const outcome=rollCapture(target,ball,typeof random==='function'?random:Math.random);
 // Prepare the entire throw as one checkpoint. A denied localStorage write
 // must not consume the ball, award a Pokémon, clear the wild encounter or
 // change the Pokédex in the live session. The same encounter can be retried.
 const next={...s,inventory:{...s.inventory,[ball]:s.inventory[ball]-1}};
 let member=null;
 if(!outcome.caught){
  next.lastMessage=candidate.id+' escapou! '+outcome.shakes+' balanços.';
 }else{
  member=newMember(candidate.id,Math.min(currentLevelCap(s.stage),candidate.level));
  member.shiny=candidate.shiny===true;
  member.hp=target.hpPercent;
  member.status=options.persistentStatus?JSON.parse(JSON.stringify(options.persistentStatus)):null;
  next.pendingWild=null;
  next.team=[...s.team];next.box=[...s.box];
  next.dexSeen=[...(s.dexSeen||[])];next.dexCaught=[...(s.dexCaught||[])];
  next.dexShinySeen=[...(s.dexShinySeen||[])];
  next.dexShinyCaught=[...(s.dexShinyCaught||[])];
  const newDex=!(s.dexCaught||[]).includes(candidate.id);
  recordCaught(next,candidate.id);
  if(member.shiny)recordShiny(next,candidate.id,true);
  const destination=next.team.length<6?'Equipe':'PC';
  if(destination==='Equipe')next.team.push(member);else next.box.push(member);
  // Capture result screen on the map (owner 2026-11-24): shown once.
  next.lastCapture={uid:member.uid,id:candidate.id,where:destination==='Equipe'?'team':'box',newDex,shiny:member.shiny===true,ball,chance:Math.round(outcome.chance*100)};
  // Secret title "Captura Perfeita": the player's Pokémon took no damage.
  if(options.playerUntouched===true)next.secretFlags={...(s.secretFlags||{}),cleanCatch:true};
  next.lastMessage=candidate.id+' capturado! '+destination+
   ' · '+Math.round(outcome.chance*100)+'% de chance.';
 }
 saveCampaign(next);
 // Commit only after both snapshot validation and the primary write succeed.
 // Preserve existing inventory, team and PC array identities for live UI refs.
 s.inventory[ball]--;
 s.lastMessage=next.lastMessage;
 if(!outcome.caught)return {ok:false,reason:s.lastMessage,...outcome};
 s.pendingWild=null;s.lastCapture=next.lastCapture;
 if(next.secretFlags)s.secretFlags=next.secretFlags;
 recordCaught(s,candidate.id);
 if(member.shiny){
  s.dexShinySeen=next.dexShinySeen;
  s.dexShinyCaught=next.dexShinyCaught;
 }
 if(s.team.length<6)s.team.push(member);else s.box.push(member);
 return {ok:true,pokemon:member,...outcome};
}
// The summary editor is a save transaction, not an in-memory preview.
// Equip on a detached member first, persist the complete team checkpoint,
// then update only the two loadout fields on the live Pokémon. A denied
// primary/backup write leaves the old slots, marker and references intact.
export function equipCampaignMove(s,memberIndex,slot,moveId,storage=localStorage){
 if(!Number.isInteger(memberIndex)||memberIndex<0||memberIndex>=s?.team?.length)
  return false;
 const member=s.team[memberIndex];
 const candidate={...member,moves:Array.isArray(member.moves)?[...member.moves]:member.moves};
 if(!equipMove(candidate,slot,moveId))return false;
 const team=s.team.slice();
 team[memberIndex]=candidate;
 saveCampaign({...s,team},storage);
 member.moves=candidate.moves;
 member.movePlanSpecies=candidate.movePlanSpecies;
 return true;
}

export function selectTeamMember(s,index){
 if(!Number.isInteger(index)||index<0||index>=s.team.length)return false;
 // Summary selection must not diverge from the recoverable checkpoint.
 saveCampaign({...s,active:index});
 s.active=index;
 return true;
}
// Battles against TRAINERS only (owner 2026-11-24: the Trainer Card must not
// count wild Pokémon). Wild results are kept apart since this version; older
// saves have no split yet, so they keep their previous totals.
export function trainerRecord(s){
 const w=Number(s?.wins)||0,l=Number(s?.losses)||0;
 return {wins:Math.max(0,w-(Number(s?.wildWins)||0)),losses:Math.max(0,l-(Number(s?.wildLosses)||0))};
}
export function healTeam(s){
 if(inLeague(s)){s.lastMessage=LEAGUE_LOCKED;return false}
 // A denied save must never make the team appear cured in the live session.
 // Persist the complete treatment first, preserving member references on success.
 const nextTeam=s.team.map(member=>({...member,hp:100,status:null,confusion:null}));
 const lastMessage='Equipe restaurada.';
 saveCampaign({...s,team:nextTeam,lastMessage});
 for(const member of s.team){member.hp=100;member.status=null;member.confusion=null;}
 s.lastMessage=lastMessage;
}

const supportedKanto=new Set();
for(const species of ROSTER){
 const all=[species.id,...(species.evoluciones||[]).map(x=>String(x.nombre||'').toLowerCase().replace(/[^a-z0-9]+/g,''))];
 for(const id of all){
  const name=id==='nidoran-f'?'nidoran♀':id==='nidoran-m'?'nidoran♂':id;
  if(KANTO_DEX.some(entry=>entry.toLowerCase().replace(/[^a-z0-9♀♂]+/g,'')===
    name.replace(/[^a-z0-9♀♂]+/g,'')))supportedKanto.add(id);
 }
}
export function wildAvailability(stage){
 const route=routeEncounterTable(stage);
 return {...route,available:route.wild.filter(id=>supportedKanto.has(id))};
}
// areaStage: optional completed city (0-7) chosen on the Kanto map, to hunt
// its tall grass again (its own table and levels). The encounter still
// belongs to the current stage, so battle, capture and saves are unchanged.
// Types of a Kanto species (route weather weights).
export function kantoTypes(id){
 const row=KANTO_151.find(r=>r.id===id);
 return row?row.tipos:(ROSTER.find(p=>p.id===id)?.tipos||[]);
}
// weather: optional route weather key (route-weather.js). It only changes how
// often each species of THIS route's table appears; null/clear = uniform.
export function startWildEncounter(s,random=Math.random,areaStage=null,weather=null,phase=timeOfDay()){
 if(inLeague(s))return {ok:false,reason:LEAGUE_LOCKED};
 if(s.pendingCapture)return {ok:false,reason:'Resolva a captura pendente primeiro.'};
 const revisit=Number.isInteger(areaStage)&&areaStage!==s.stage;
 if(revisit&&!(areaStage>=0&&areaStage<GYMS.length&&(areaStage<s.stage||s.champion)))
  return {ok:false,reason:'Só dá para voltar a cidades já concluídas.'};
 // Stage 8 has genuine Victory Road trainers before Lorelei. Keep those
 // encounters, but do not allow fresh wild battles after the final route
 // trainer has been defeated and the Elite Four chamber is unlocked.
 // Stages 9-12 are exclusively Elite Four / Champion chambers.
 if(!revisit&&(s.stage>GYMS.length||
    (s.stage===GYMS.length&&s.trainer>=TRAINERS_PER_GYM(s.stage))))
  return {ok:false,reason:'Sem grama alta nas câmaras da Elite Four.'};
 // Tall grass is repeatable in FireRed. A per-region five-encounter hard
 // stop stranded teams after ordinary failed catches, especially pre-Brock.
 // The existing stage level cap, Pokeball inventory and catch RNG still apply.
 // Keep wildEncountersStage as a historical statistic; never grant free items.

 const areaAt=revisit?areaStage:s.stage;
 const area=wildAvailability(areaAt);
 if(!area.available.length)return {ok:false,reason:'Pokémon desta rota ainda não integrados ao motor de batalha.'};
 const sky=weather&&weather!=='clear'&&ROUTE_WEATHERS[weather]?weather:null;
 // Day/night (world.js): night-only species and night boosts, with weather.
 const tw=filterByTime(area.available,phase);
 const id=pickWeighted(area.available,area.available.map((x,i)=>tw[i]*(sky?weatherWeight(sky,kantoTypes(x)):1)),random());
 // An independent single 1% roll belongs to this encounter, never to a
 // Poké Ball, evolution, scene restart or a loaded checkpoint.
 const shinyRoll=Number(random());
 const shiny=Number.isFinite(shinyRoll)&&shinyRoll>=0&&shinyRoll<.01;
 const wild={id,stage:s.stage,trainer:s.trainer,shiny,
  level:Math.max(2,(revisit?wildLevelFor(areaAt,TRAINERS_PER_GYM(areaAt),TRAINERS_PER_GYM(areaAt)):
   wildLevelFor(s.stage,s.trainer,TRAINERS_PER_GYM(s.stage)))-wildLevelShift(s.team?.[s.active])),area:area.area,hpPercent:100,
  ...(revisit?{areaStage:areaAt}:{}),...(sky?{weather:sky}:{})};
 // Stage the encounter, counter and Pokédex together. Storage denial
 // must leave the original route and RNG retry available without a phantom
 // encounter, incremented counter or newly seen species in memory.
 const dexSeen=[...(s.dexSeen||[])];
 const next={...s,pendingWild:wild,wildEncountersStage:(s.wildEncountersStage||0)+1,
  dexSeen,dexShinySeen:[...(s.dexShinySeen||[])]};
 recordSeen(next,id);
 if(shiny)recordShiny(next,id);
 saveCampaign(next);
 s.pendingWild=wild;
 s.wildEncountersStage=next.wildEncountersStage;
 s.dexSeen=dexSeen;
 s.dexShinySeen=next.dexShinySeen;
 return {ok:true,encounter:wild};
}
// Trade by code: sending MOVES the Pokémon out of this save into a code; the
// friend receives it once (each code has its own id). Level is capped to the
// receiver's current campaign cap, like obedience in FireRed.
export function sendTrade(s,uid,from='Treinador'){
 const ok=canSend(s,uid);if(!ok.ok)return ok;
 const next=JSON.parse(JSON.stringify(s));
 const arr=ok.where==='team'?next.team:next.box;const [member]=arr.splice(ok.index,1);
 if(ok.where==='team'){if(next.active===ok.index)next.active=0;else if(ok.index<next.active)next.active--;}
 const code=encodeTradeCode({id:member.id,level:member.progression?.level,shiny:member.shiny===true,from});
 next.lastMessage=member.id+' foi enviado para troca.';
 saveCampaign(next);Object.assign(s,next);
 return {ok:true,code,member};
}
export function previewTrade(s,code){
 const d=decodeTradeCode(code);
 if(!d)return {ok:false,reason:'Código inválido. Confira se copiou o código inteiro.'};
 if(!KANTO_151_IDS.includes(d.id))return {ok:false,reason:'Esse Pokémon não existe na campanha de Kanto.'};
 if((s.tradeIn||[]).includes(d.tradeId))return {ok:false,reason:'Esse código já foi recebido neste save.'};
 return {ok:true,...d,level:Math.min(d.level,currentLevelCap(s.stage)),originalLevel:d.level};
}
export function receiveTrade(s,code){
 const p=previewTrade(s,code);if(!p.ok)return p;
 const next=JSON.parse(JSON.stringify(s));
 const member=newMember(p.id,p.level);member.shiny=p.shiny;member.ot=p.from;member.traded=true;
 next.tradeIn=[...(next.tradeIn||[]),p.tradeId].slice(-500);
 next.dexSeen=[...(next.dexSeen||[])];next.dexCaught=[...(next.dexCaught||[])];
 next.dexShinySeen=[...(next.dexShinySeen||[])];next.dexShinyCaught=[...(next.dexShinyCaught||[])];
 recordSeen(next,p.id);recordCaught(next,p.id);if(member.shiny)recordShiny(next,p.id,true);
 const dest=next.team.length<6?'Equipe':'PC';(dest==='Equipe'?next.team:next.box).push(member);
 next.lastMessage=p.id+' chegou de '+p.from+'! Foi para: '+dest+'.';
 saveCampaign(next);Object.assign(s,next);
 return {ok:true,member,dest,from:p.from,capped:p.originalLevel>p.level?p.originalLevel:null};
}
// Legendary lair: stage its single fixed encounter as the wild battle.
export function startLegendaryEncounter(s,id,random=Math.random){
 if(s.pendingWild)return {ok:false,reason:'Termine o encontro selvagem atual primeiro.'};
 const wild=legendaryEncounter(s,id,currentLevelCap(s.stage),random);
 if(!wild)return {ok:false,reason:'Este lendário ainda não está disponível.'};
 const next={...s,pendingWild:wild,dexSeen:[...(s.dexSeen||[])],dexShinySeen:[...(s.dexShinySeen||[])]};
 recordSeen(next,id);
 if(wild.shiny)recordShiny(next,id);
 saveCampaign(next);
 s.pendingWild=wild;s.dexSeen=next.dexSeen;s.dexShinySeen=next.dexShinySeen;
 return {ok:true,encounter:wild};
}
// Silph Co.: Giovanni in the president's office. A separate battle (like a
// VS Seeker rematch): stage, trainer ladder and badges never change. Winning
// gives the journey's single Master Ball.
export function startSilphBattle(s){
 if(inLeague(s))return {ok:false,reason:'Dentro da Liga só dá para seguir para o próximo desafio.'};
 const st=silphStatus(s);
 if(st.state!=='available')return {ok:false,reason:st.reason};
 if(!ensureConsciousActive(s))return {ok:false,reason:'Sua equipe desmaiou. Recupere-a no Centro Pokémon.'};
 const token='silph-'+(s.wins||0)+'-'+(s.losses||0)+'-'+Date.now().toString(36);
 const team=silphTeam(s,currentLevelCap(s.stage));
 const next={...s,silphPending:{token,stage:s.stage},dexSeen:[...(s.dexSeen||[])]};
 recordSeen(next,team[0].id);
 saveCampaign(next);
 s.silphPending=next.silphPending;s.dexSeen=next.dexSeen;
 return {ok:true,token,team};
}
export function resolveSilphBattle(s,token,won){
 if(!s.silphPending||s.silphPending.token!==token)return {ok:false,reason:'Resultado antigo da Silph Co. ignorado.'};
 return commitBattleOutcome(s,next=>{
  next.silphPending=null;
  if(!won){
   next.losses++;
   next.lastMessage='Giovanni venceu. Cure a equipe e volte à Silph Co.';
   return {won:false,message:next.lastMessage,evolutions:[]};
  }
  const reward=Math.round(xpRewardFor(Math.min(next.stage,STAGES.length-1),TRAINERS_PER_GYM(Math.min(next.stage,STAGES.length-1)),'leader'));
  const silphShare=awardSharedTeamExperience(next,reward,{kind:'trainer'});
  next.wins++;rechargeRematches(next);
  next.money=(next.money||0)+SILPH_GIOVANNI.money;
  next.inventory={...next.inventory,masterball:(Number(next.inventory.masterball)||0)+1};
  next.masterBallGiven=true;
  next.lastRewardTM='MASTER BALL';
  next.lastMessage='Você expulsou a Equipe Rocket! O presidente da Silph Co. te deu a MASTER BALL. +'+reward+' EXP · +$'+SILPH_GIOVANNI.money+'.';
  return {won:true,message:next.lastMessage,reward,growth:silphShare.gains.find(g=>g.index===next.active),
   sharedExp:silphShare.gains,evolutions:silphShare.evolutions};
 });
}
// Torre de desafios (challenge-tower.js): species the engine can field.
export function towerSpeciesPool(){return KANTO_151_IDS.filter(id=>supportedKanto.has(id))}
export function currentTowerFloor(s){
 const t=towerRun(s);if(!t)return null;
 return towerFloor(t.seed,t.floor,towerSpeciesPool(),currentLevelCap(Math.min(s.stage,STAGES.length-1)));
}
export function startTowerBattle(s){
 const t=towerRun(s);if(!t)return {ok:false,reason:'Comece uma sequência na Torre primeiro.'};
 const heal=towerCheckHeal(s);
 if(!heal.ok){if(heal.state){saveCampaign(heal.state);Object.assign(s,heal.state)}return {ok:false,reason:heal.state?.lastMessage||heal.reason}}
 if(!ensureConsciousActive(s))return {ok:false,reason:'Sua equipe desmaiou. A sequência terminou.'};
 const floor=currentTowerFloor(s);if(!floor)return {ok:false,reason:'Torre indisponível.'};
 const next={...s,dexSeen:[...(s.dexSeen||[])]};
 floor.team.forEach(m=>recordSeen(next,m.id));
 saveCampaign(next);s.dexSeen=next.dexSeen;
 return {ok:true,token:towerToken(s),floor};
}
export function resolveTowerBattle(s,token,won){
 const t=towerRun(s);
 if(!t||token!==towerToken(s))return {ok:false,reason:'Resultado antigo da Torre ignorado.'};
 return commitBattleOutcome(s,next=>{
  let share=null,xp=0;
  if(won){
   const st=Math.min(next.stage,STAGES.length-1);
   xp=Math.round(xpRewardFor(st,TRAINERS_PER_GYM(st),'trainer'));
   share=awardSharedTeamExperience(next,xp,{kind:'trainer'});
   next.wins++;rechargeRematches(next);
  }else next.losses++;
  const r=resolveTowerFloor(next,token,!!won);
  Object.assign(next,r.state);
  const message=r.message+(won?' +'+xp+' EXP.':'');
  next.lastMessage=message;
  return {won:!!won,message,reward:xp,tower:r.reward||null,
   growth:share?.gains.find(g=>g.index===next.active),sharedExp:share?.gains||[],evolutions:share?.evolutions||[]};
 });
}
// Eventos 3x3 (battle-events.js): separate battles, the ladder never moves.
export function eventSpeciesOk(id){return supportedKanto.has(id)}
export function startEventBattle(s,id){
 if(inLeague(s))return {ok:false,reason:'Dentro da Liga só dá para seguir para o próximo desafio.'};
 const ev=ALL_EVENTS.find(e=>e.id===id);
 const st=eventStatus(s,ev);if(st.state==='locked')return {ok:false,reason:st.reason};
 if(st.state==='won')return {ok:false,reason:'Você já venceu este desafio.'};
 const trio=playerTrio(s.team);
 if(trio.length<3)return {ok:false,reason:'Você precisa de 3 Pokémon com HP na equipe. Cure-os no Centro Pokémon.'};
 const team=eventTeam(ev,currentLevelCap(Math.min(s.stage,STAGES.length-1))).filter(m=>eventSpeciesOk(m.id));
 if(team.length<3)return {ok:false,reason:'Evento indisponível nesta versão.'};
 const token=eventToken(s,id);
 const next={...s,eventPending:{token,id},dexSeen:[...(s.dexSeen||[])]};
 team.forEach(m=>recordSeen(next,m.id));
 saveCampaign(next);s.eventPending=next.eventPending;s.dexSeen=next.dexSeen;
 return {ok:true,token,team,event:ev,trio:trio.map(x=>x.i)};
}
export function resolveEventBattle(s,token,won,random=Math.random){
 if(!s.eventPending||s.eventPending.token!==token)return {ok:false,reason:'Resultado antigo do evento ignorado.'};
 const id=s.eventPending.id;
 return commitBattleOutcome(s,next=>{
  next.eventPending=null;
  let share=null,xp=0;
  if(won){
   const st=Math.min(next.stage,STAGES.length-1);
   xp=Math.round(xpRewardFor(st,TRAINERS_PER_GYM(st),'leader')*.8);
   share=awardSharedTeamExperience(next,xp,{kind:'trainer'});
   next.wins++;rechargeRematches(next);
  }else next.losses++;
  const r=resolveEventResult(next,id,!!won);
  Object.assign(next,r.state);next.eventPending=null;next.lastHeldReward=null;
  if(r.first&&EVENT_ITEMS[id]){const g=giveHeldOnce(next,EVENT_ITEMS[id]);if(g.given){next.inventory=g.state.inventory;next.heldObtained=g.state.heldObtained;next.lastHeldReward=EVENT_ITEMS[id]}}
  // 5% per win: one of the challenger's Pokémon joins (team, or PC if full).
  let gift=null;next.lastEventPokemon=null;
  const species=won?eventPokemonRoll(ALL_EVENTS.find(e=>e.id===id),random):null;
  if(species&&eventSpeciesOk(species)){
   const st=Math.min(next.stage,STAGES.length-1),lvl=Math.max(5,Math.min(currentLevelCap(st),eventTeam(ALL_EVENTS.find(e=>e.id===id),currentLevelCap(st)).find(t=>t.id===species)?.level||5));
   const m=newMember(species,lvl);next.team=[...next.team];next.box=[...(next.box||[])];
   next.dexSeen=[...(next.dexSeen||[])];next.dexCaught=[...(next.dexCaught||[])];
   recordCaught(next,species);
   gift={id:species,level:lvl,to:next.team.length<6?'Equipe':'PC'};
   if(gift.to==='Equipe')next.team.push(m);else next.box.push(m);
   next.lastEventPokemon=gift;
  }
  const message=r.message+(won?' +'+xp+' EXP.':'')+(next.lastHeldReward?' Item de batalha: '+HELD_ITEMS[next.lastHeldReward].name+'.':'')+
   (gift?' Que sorte! '+gift.id.charAt(0).toUpperCase()+gift.id.slice(1)+' quis ir com você ('+gift.to+')!':'');
  next.lastMessage=message;
  return {won:!!won,message,reward:xp,event3x3:r.reward||null,eventPokemon:gift,
   growth:share?.gains.find(g=>g.index===next.active),sharedExp:share?.gains||[],evolutions:share?.evolutions||[]};
 });
}
// Lutas personalizadas (custom-battles.js, README 6 and 11): separate,
// friendly battles; the campaign team's HP/status is never changed.
export function customSpeciesPool(){return [...supportedKanto].map(id=>({id,types:kantoTypes(id)}))}
export function startCustomBattle(s,mode='single',random=Math.random){
 if(inLeague(s))return {ok:false,reason:'Dentro da Liga só dá para seguir para o próximo desafio.'};
 const c=customState(s),run=mode==='series'?c.run:null;
 if(mode==='series'&&!run)return {ok:false,reason:'Nenhum desafio em andamento.'};
 const rules=cleanRules(run?.rules||c.rules);
 const eligible=eligibleIndices(s.team,rules,kantoTypes).filter(i=>s.team[i]?.id!=='mewtwo'&&eventSpeciesOk(s.team[i].id)&&
  !(run&&Number(run.hp?.[s.team[i].uid])===0));
 if(eligible.length<rules.size)return {ok:false,reason:'Você precisa de '+rules.size+' Pokémon que sigam as regras'+
  (rules.type?' (tipo escolhido)':'')+(run?' e ainda tenham HP no desafio':'')+'.'};
 const picks=eligible.slice(0,rules.size);
 const levels=picks.map(i=>playerLevelFor(s.team[i].progression?.level||5,rules));
 const foes=buildOpponents(rules,customSpeciesPool().filter(p=>eventSpeciesOk(p.id)),levels,random);
 if(foes.length<rules.size)return {ok:false,reason:'Não há Pokémon suficientes desse tipo para o adversário.'};
 const token=customToken(s,mode);
 const next={...s,customPending:{token,mode},dexSeen:[...(s.dexSeen||[])]};
 foes.forEach(m=>recordSeen(next,m.id));
 saveCampaign(next);s.customPending=next.customPending;s.dexSeen=next.dexSeen;
 return {ok:true,token,mode,rules,picks,levels,foes,hp:picks.map(i=>run?Number(run.hp?.[s.team[i].uid]??100):100)};
}
export function resolveCustomBattle(s,token,won,hpAfter={}){
 if(!s.customPending||s.customPending.token!==token)return {ok:false,reason:'Resultado antigo da luta personalizada ignorado.'};
 const mode=s.customPending.mode;
 return commitBattleOutcome(s,next=>{
  next.customPending=null;
  const r=resolveCustomResult(next,mode,!!won,hpAfter);
  Object.assign(next,r.state);next.customPending=null;next.lastMessage=r.message;
  return {won:!!won,message:r.message,reward:0,custom:{mode,done:r.done,reward:r.reward},sharedExp:[],evolutions:[]};
 });
}
export function startWildBattle(s){
 const wild=s.pendingWild;
 if(!wild||wild.stage!==s.stage)throw new Error('Wild encounter no longer active');
 if(!ensureConsciousActive(s))
  throw new Error('Equipe desmaiada: visite o Centro Pokémon antes de batalhar.');
 return {p1:s.team[s.active].id,p2:wild.id,modo:'cpu',nivel:'facil',
  arena:wild.arena||STAGES[s.stage]?.arena||'estadio',mandos:['kbm','cpu'],
  torre2:{kind:'wild',stage:s.stage,trainer:s.trainer,id:wild.id,
   shiny:wild.shiny===true,
   playerLevel:s.team[s.active].progression?.level??5,
   enemyLevel:wild.level,hardCap:currentLevelCap(s.stage)}};
}
export function resolveWildBattle(s,won,random=Math.random){
 if(!s.pendingWild)return {won:false,message:'Encontro selvagem expirado.'};
 return commitBattleOutcome(s,next=>{
  const wild=next.pendingWild;
  next.pendingWild=null;
  if(!won){
   next.losses++;next.wildLosses=(Number(next.wildLosses)||0)+1;
   // Smoke Ball: the player runs away unhurt.
   const smoke=escapesWildLoss(next.team[next.active]);
   if(!smoke)next.team[next.active].hp=Math.min(next.team[next.active].hp??100,50);
   next.pendingCapture=null;
   next.lastMessage=smoke?'Bola de Fumaça! Você fugiu do '+wild.id+' selvagem sem se machucar.':'O '+wild.id+' selvagem escapou após a batalha.';
   return {won:false,message:next.lastMessage};
  }
  const shared=awardSharedTeamExperience(next,
   xpRewardFor(next.stage,TRAINERS_PER_GYM(next.stage),'wild'),{kind:'wild'});
  const growth=shared.gains.find(g=>g.index===next.active);
  next.wins++;next.wildWins=(Number(next.wildWins)||0)+1;rechargeRematches(next);
  next.pendingCapture=null;
  if(wild.legendary){
   next.legendaryDefeated=markLegendaryDefeated(next,wild.id);
   next.lastMessage=wild.id+' desmaiou e foi embora. '+(next.champion?'Ele volta depois de mais algumas vitórias.':'Ele volta depois que você zerar a Liga.');
  }else
  next.lastMessage=wild.id+' selvagem foi derrotado. Para capturar, lance uma Pokébola antes do nocaute.';
  // Owner 2026-11-24: battle items come only from their one specific
  // source (leader, 3x3/Rocket challenge or city mission), never from wild
  // drops.
  next.lastHeldReward=null;
  return {won:true,message:next.lastMessage,growth,
   sharedExp:shared.gains,evolutions:shared.evolutions};
 });
}
// Daily market (owner list 2, item 10): prices move with the local date and
// one consumable is on sale. The same numbers feed the shop cards and the purchase.
export function todaysMarket(s,key=marketDayKey()){
 const deal=dealOfDay(MART_ITEMS.filter(i=>i.kind!=='tm'&&martItemUnlocked(s,i)).map(i=>i.id),key);
 return {key,deal};
}
export function priceNow(s,item){const m=todaysMarket(s);return marketPrice(item,m.key,m.deal)}
export function sellItem(s,itemId,count=1){
 if(inLeague(s))return {ok:false,reason:LEAGUE_LOCKED};
 const m=todaysMarket(s),plan=planSale(s,itemId,count,MART_ITEMS,m.key);
 if(!plan.ok)return plan;
 const changes={...plan.patch,lastMessage:plan.qty+'× vendido por $'+plan.gain+'.'};
 // Same atomic rule as purchases: persist first, then change the live state.
 saveCampaign({...s,...changes});
 Object.assign(s,changes);
 return {ok:true,qty:plan.qty,gain:plan.gain};
}
export function purchaseItem(s,itemId){
 if(inLeague(s))return {ok:false,reason:LEAGUE_LOCKED};
 const item=MART_ITEMS.find(i=>i.id===itemId&&martItemUnlocked(s,i));
 if(!item)return {ok:false,reason:'Item não está disponível nesta cidade.'};
 const price=priceNow(s,item);
 if(!Number.isFinite(s.money)||s.money<price)return {ok:false,reason:'Poké Dollars insuficientes.'};
 if(item.kind==='tm'&&s.inventory.tms.includes(itemId))
  return {ok:false,reason:'Essa TM já está na bolsa.'};
 // Persist the complete purchase before changing live money or inventory.
 // Denied primary/backup writes must leave the previous checkpoint playable.
 const inventory={...s.inventory,tms:[...s.inventory.tms]};
 if(item.kind==='tm')inventory.tms.push(itemId);
 else inventory[itemId]=(inventory[itemId]||0)+1;
 const changes={money:s.money-price,inventory,
  lastMessage:item.name+' comprado por $'+price+'.'};
 saveCampaign({...s,...changes});
 Object.assign(s,changes);
 return {ok:true,item};
}
// Commit the item, target Pokémon and message as ONE campaign checkpoint.
 // A denied primary/backup write must not consume medicine, teach a TM or
 // change live HP/status. Preserve the existing party/inventory references.
function commitBagUse(s,memberIndex,memberPatch,inventoryPatch,message){
 const member=s.team[memberIndex];
 const nextTeam=s.team.map((entry,i)=>i===memberIndex?{...member,...memberPatch}:entry);
 const nextInventory={...s.inventory,...inventoryPatch};
 saveCampaign({...s,team:nextTeam,inventory:nextInventory,lastMessage:message});
 Object.assign(member,memberPatch);
 Object.assign(s.inventory,inventoryPatch);
 s.lastMessage=message;
}
export function usePotion(s,itemId='potion',memberIndex=s.active){
 const item=MART_ITEMS.find(x=>x.id===itemId&&x.kind==='heal');
 if(!item||!Number.isInteger(s.inventory?.[itemId])||s.inventory[itemId]<=0)
  return {ok:false,reason:'Sem poções desse tipo.'};
 if(!Number.isInteger(memberIndex)||memberIndex<0||memberIndex>=s.team.length)
  return {ok:false,reason:'Escolha um Pokémon válido da sua equipe.'};
 const member=s.team[memberIndex];
 if(!member||!Number.isFinite(member.hp))
  return {ok:false,reason:'HP inválido: nenhuma poção foi consumida.'};
 // Gen III Potion cannot revive a fainted Pokémon; only the Center can
 // restore all Pokémon and clear major/volatile conditions for free.
 if(member.hp<=0)return {ok:false,reason:'Pokémon desmaiado: use o Centro Pokémon.'};
 if(member.hp>=100)return {ok:false,reason:'Pokémon já está saudável.'};
 const hp=Math.min(100,member.hp+item.heal);
 commitBagUse(s,memberIndex,{hp},{[itemId]:s.inventory[itemId]-1},
  member.id+' recuperou HP.');
 return {ok:true,hp};
}
// Map bag medicine: no HP change, revival or effect on another party member.
export function useStatusCure(s,itemId,memberIndex=s.active){
 const item=MART_ITEMS.find(i=>i.id===itemId&&i.kind==='status');
 if(!item||!Number.isInteger(s.inventory?.[itemId])||s.inventory[itemId]<=0)
  return {ok:false,reason:'Sem remédios desse tipo.'};
 const member=s.team[memberIndex];
 if(!member||!(member.hp>0))return {ok:false,reason:'Escolha um Pokémon que não esteja desmaiado.'};
 const cureMain=item.cures.includes(member.status?.kind);
 const cureConfusion=item.cureConfusion&&!!member.confusion;
 if(!cureMain&&!cureConfusion)return {ok:false,reason:'Esse remédio não terá efeito.'};
 const patch={};
 if(cureMain)patch.status=null;
 if(cureConfusion)patch.confusion=null;
 commitBagUse(s,memberIndex,patch,{[itemId]:s.inventory[itemId]-1},
  item.name+' curou '+member.id.toUpperCase()+'.');
 return {ok:true};
}
export function teachTM(s,itemId,memberIndex=s.active){
 const item=MART_ITEMS.find(x=>x.id===itemId&&x.kind==='tm');
 const target=s.team[memberIndex];
 if(!item||!target||!s.inventory?.tms?.includes(itemId))
  return {ok:false,reason:'TM indisponível para esse Pokémon.'};
 if(Array.isArray(item.compatible)&&
   !item.compatible.includes(target.id))
  return {ok:false,reason:target.id+' não é compatível com '+item.name+'.'};
 if(target.tmMoves?.includes(item.move))return {ok:false,reason:'Golpe já aprendido.'};
 const tms=[...s.inventory.tms];
 tms.splice(tms.indexOf(itemId),1);
 commitBagUse(s,memberIndex,{tmMoves:[...(target.tmMoves||[]),item.move]},
  {tms},target.id+' aprendeu '+item.move+'. Configure no sumário.');
 return {ok:true,move:item.move};
}

export function rematchOpponent(s,index,mapStage=s.stage){
 const stage=Number(mapStage);
 if(!Number.isInteger(stage)||stage<0||stage>8||stage>s.stage||
  !Number.isInteger(index)||index<0||index>=TRAINERS_PER_GYM(stage)||
  (stage===s.stage&&index>=s.trainer))return null;
 const foe=currentOpponent({...s,stage,trainer:index,champion:false});
 if(!foe||!['trainer','rocket'].includes(foe.kind)||foe.leader)return null;
 const level=Math.min(currentLevelCap(s.stage),foe.level+Math.min(10,(s.badges?.length||0)*2));
 return {...foe,level,id:trainerSpeciesForLevel(foe.id,level),mapStage:stage};
}
export function startRematch(s,index,mapStage=s.stage){
 if(inLeague(s))return {ok:false,reason:'Dentro da Liga só dá para seguir para o próximo desafio.'};
 const opponent=rematchOpponent(s,index,mapStage);
 if(!opponent)return {ok:false,reason:'Este treinador ainda não tem revanche disponível.'};
 // Reserve the VS Seeker ticket only after the pending fight is durable.
 const next=JSON.parse(JSON.stringify(s));
 const ticket=reserveRematch(next,index,opponent.mapStage);
 if(!ticket)return {ok:false,reason:'VS Seeker: '+rematchState(next).charge+'/3 atividades. Vença outras batalhas para recarregar.'};
 saveCampaign(next);
 Object.assign(s,next);
 return {ok:true,opponent,ticket};
}
export function resolveRematch(s,ticket,won){
 if(!validRematchResult(s,ticket))return {ok:false,reason:'Resultado antigo de revanche ignorado.'};
 return commitBattleOutcome(s,next=>{
  if(!consumeRematchResult(next,ticket))return {ok:false,reason:'Resultado antigo de revanche ignorado.'};
  let money=0,xp=0,shared=null;
  if(won){
   money=Math.floor((180+ticket.stage*60)/2);
   xp=Math.max(1,Math.floor(xpRewardFor(ticket.stage,TRAINERS_PER_GYM(ticket.stage),'trainer')*.6));
   shared=awardSharedTeamExperience(next,xp,{kind:'trainer'});
   next.money=(next.money||0)+money;
   next.rematches.wins=(next.rematches.wins||0)+1;
  }
  next.lastMessage=won?'Revanche vencida! +'+xp+' EXP para a equipe · +$'+money+'.':'Revanche encerrada. Cure a equipe para tentar novamente.';
  return {ok:true,won,money,xp,shared,message:next.lastMessage};
 });
}
