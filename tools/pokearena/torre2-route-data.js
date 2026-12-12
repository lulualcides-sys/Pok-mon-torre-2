import {FRLG_MACHINES} from './frlg-learnsets.js';
/* Route-like Kanto campaign map. FireRed-inspired locations and encounter
 * species, with FireRed/LeafGreen version differences shown as references.
 * The caller MUST filter by actually integrated battle species.
 */
export const KANTO_ROUTES=Object.freeze([
 {area:'Route 1 · Route 2 · Viridian Forest · Route 22',label:'ROUTE 1 / VIRIDIAN FOREST',
  wild:['pidgey','rattata','caterpie','weedle','pikachu','metapod','kakuna',
   'spearow','mankey','nidoran-f','nidoran-m','geodude',
   // Owner 2026-11-24: fishing at Route 22 (Old Rod).
   'magikarp']},
 {area:'Route 3 · Mt. Moon · Route 4 · Cerulean',label:'MT. MOON / CERULEAN',
  wild:['zubat','geodude','paras','clefairy','sandshrew','ekans',
   'staryu','psyduck','poliwag','jigglypuff','clefairy','parasect','zubat',
   // Cerulean / Route 4 water (Good Rod).
   'goldeen','krabby']},
 {area:'Route 24/25 · Route 5/6 · S.S. Anne · Diglett Cave',
  label:'CERULEAN / VERMILION ROUTES',
  wild:['meowth','pidgey','oddish','bellsprout','diglett','dugtrio',
   'magnemite','voltorb','drowzee','farfetchd','eevee','ponyta',
   // Route 24/25 grass, Vermilion sea and S.S. Anne harbour.
   'weepinbell','tentacool','horsea','slowpoke']},
 {area:'Route 7 · Route 8',label:'CELADON ROUTES',
  wild:['growlithe','vulpix','pidgeotto','rattata','meowth','ekans',
   'abra','kadabra','venonat','oddish','gloom','bellsprout','exeggcute',
   // Rock Tunnel and the Celadon Game Corner prize.
   'graveler','porygon']},
 {area:'Safari Zone · Fuchsia',label:'SAFARI ZONE',
  wild:['exeggcute','nidoran-f','nidoran-m','rhyhorn','paras','doduo','venonat',
   'kangaskhan','chansey','scyther','pinsir','tauros','ditto','nidorina','nidorino',
   // Safari lakes; rare: Lickitung and the three Kanto starters (so the
   // 151-species Pokédex can be completed).
   'seaking','lickitung','bulbasaur','charmander','squirtle']},
 {area:'Route 5 · Route 8',label:'SAFFRON ROUTES',
  wild:['pidgey','meowth','growlithe','vulpix','oddish','bellsprout',
   'drowzee','hypno','gastly','haunter','venomoth','mr-mime','kadabra',
   // Power Plant, Fighting Dojo and the sleeping Snorlax of Route 12/16.
   'electrode','magneton','hitmonlee','hitmonchan','snorlax']},
 {area:'Pokémon Mansion · Cinnabar',label:'POKÉMON MANSION',
  wild:['koffing','grimer','raticate','vulpix','growlithe','ditto',
   'weezing','muk','ponyta','rapidash','magmar','electabuzz','seel','shellder',
   // Seafoam Islands and Routes 19-21.
   'tentacruel','tangela','golduck','slowbro','jynx','kingler']},
 {area:'Route 22 · Victory Road',label:'VIRIDIAN / VICTORY',
  wild:['mankey','spearow','rattata','nidoran-m','nidoran-f','onix','machop',
   'cubone','marowak','rhyhorn','rhydon','dugtrio','sandshrew','sandslash',
   // Route 23 grass and water (Super Rod).
   'fearow','arbok','primeape','poliwhirl','gyarados']},
 {area:'Route 23 · Victory Road',label:'VICTORY ROAD / LIGA',
  wild:['onix','machop','machoke','geodude','golbat','zubat','rhyhorn',
   'dragonair','dratini','seadra','dewgong','lapras','omanyte','kabuto',
   // Old Amber fossil.
   'aerodactyl']},
]);
export const ROUTE_STOP_TYPES=Object.freeze(['grass','center','mart']);
export function routeEncounterTable(stage){
 return KANTO_ROUTES[Math.min(KANTO_ROUTES.length-1,Math.max(0,stage))]||KANTO_ROUTES[0];
}
export function routeNode(stage,index,max){
 if(index>=max)return {type:'leader',name:'GINÁSIO',index};
 // Keep the historical number of Rival/Rocket battles, but never render
 // those characters among the final three/four gym intermediates (#463).
 // Relocate only the conflicts into the nearest ordinary ROUTE checkpoints.
 // Indices and the campaign save schema stay exactly the same.
 const rivals=[0,1,2,4,5,8].includes(stage);
 const rockets=[1,3,5,7].includes(stage);
 const historical=i=>i>0&&i%9===3&&rivals?'rival':
  i>0&&i%7===5&&rockets?'rocket':'trainer';
 let type=historical(index);
 if(stage>=0&&stage<8){
  const gymStart=max-(stage===0?3:4),displaced=[];
  for(let i=gymStart;i<max;i++){
   const prior=historical(i);
   if(prior!=='trainer')displaced.push(prior);
  }
  if(index>=gymStart)type='trainer';
  else if(type==='trainer'&&displaced.length){
   const free=[];
   for(let i=gymStart-1;i>=0&&free.length<displaced.length;i--){
    if(historical(i)==='trainer')free.push(i);
   }
   const offset=free.indexOf(index);
   if(offset!==-1)type=displaced[offset];
  }
 }
 return {type,name:type==='rival'?'RIVAL':type==='rocket'?'ROCKET':'TREINADOR',index};
}
// Gym rewards only refer to installed moves. Toxic awaits its own implementation.
export const GYM_TM_REWARDS=Object.freeze(['tm-rock-tomb','tm-water-pulse',
 'tm-shock-wave','tm-giga-drain',null,'tm-calm-mind','tm-fire-blast','tm-earthquake']);
// A shop TM is available only after defeating the relevant Kanto leader.
// Gym rewards stay in their existing one-time award logic. Badge checks are
// independent of the current city index, protecting old/imported saves.
export const SHOP_TM_BADGE_STAGE=Object.freeze({
 'tm-rock-tomb':0,'tm-water-pulse':1,
 'tm-thunderbolt':2,'tm-shock-wave':2,
 'tm-giga-drain':3,'tm-ice-beam':4,
 'tm-calm-mind':5,'tm-flamethrower':6,'tm-fire-blast':6,
 'tm-earthquake':7
});
export function martItemUnlocked(state,item){
 if(!item||!Number.isInteger(state?.stage))return false;
 if(state.stage<(item.minStage??0))return false;
 if(item.kind!=='tm')return true;
 const gym=SHOP_TM_BADGE_STAGE[item.id];
 return Number.isInteger(gym)&&
  state.stage>gym&&Array.isArray(state.badges)&&
  state.badges.includes(['Rocha','Cascata','Trovao','Arco-Iris',
   'Alma','Pantano','Vulcao','Terra'][gym]);
}
export const MART_ITEMS=Object.freeze([
 {id:'antidote',name:'ANTÍDOTO',price:100,kind:'status',cures:['veneno']},
 {id:'paralyzeheal',name:'ANTI-PARALISIA',price:200,kind:'status',cures:['paralizado']},
 {id:'awakening',name:'DESPERTAR',price:250,kind:'status',cures:['dormido']},
 {id:'burnheal',name:'ANTI-QUEIMADURA',price:250,kind:'status',cures:['quemado']},
 {id:'iceheal',name:'ANTICONGELANTE',price:250,kind:'status',cures:['congelado'],minStage:2},
 {id:'fullheal',name:'CURA TOTAL',price:600,kind:'status',cures:['veneno','paralizado','dormido','quemado','congelado'],cureConfusion:true,minStage:4},
 {id:'tm-rock-tomb',name:'TM39 ROCK TOMB',price:1200,kind:'tm',move:'Rock Tomb',minStage:1},
 {id:'pokeball',name:'POKÉ BALL',price:200,kind:'ball'},
 {id:'greatball',name:'GREAT BALL',price:600,kind:'ball',minStage:2},
 {id:'ultraball',name:'ULTRA BALL',price:1200,kind:'ball',minStage:4},
 {id:'potion',name:'POÇÃO',price:300,kind:'heal',heal:25},
 {id:'superpotion',name:'SUPER POÇÃO',price:700,kind:'heal',heal:60,minStage:2},
 {id:'tm-thunderbolt',name:'TM24 THUNDERBOLT',price:1800,kind:'tm',move:'Thunderbolt',minStage:3},
 {id:'tm-water-pulse',name:'TM03 WATER PULSE',price:1500,kind:'tm',move:'Water Pulse',minStage:2},
 {id:'tm-flamethrower',name:'TM35 FLAMETHROWER',price:2200,kind:'tm',move:'Flamethrower',minStage:7},
 {id:'tm-ice-beam',name:'TM13 ICE BEAM',price:2400,kind:'tm',move:'Ice Beam',minStage:5},
 {id:'tm-shock-wave',name:'TM34 SHOCK WAVE',price:1800,kind:'tm',move:'Shock Wave',minStage:3},
 {id:'tm-giga-drain',name:'TM19 GIGA DRAIN',price:2200,kind:'tm',move:'Giga Drain',minStage:4},
 {id:'tm-calm-mind',name:'TM04 CALM MIND',price:2600,kind:'tm',move:'Calm Mind',minStage:6},
 {id:'tm-fire-blast',name:'TM38 FIRE BLAST',price:3000,kind:'tm',move:'Fire Blast',minStage:7},
 {id:'tm-earthquake',name:'TM26 EARTHQUAKE',price:4000,kind:'tm',move:'Earthquake',minStage:8},
 // Owner request 2026-12-12: more shop TMs (no evolution items). Every move
 // already has an approved executable renderer; species compatibility is the
 // FireRed machine table, so nothing is granted to a species that cannot learn it.
 {id:'tm-sludge-bomb',name:'TM36 SLUDGE BOMB',price:2400,kind:'tm',move:'Sludge Bomb',minStage:4},
 {id:'tm-shadow-ball',name:'TM30 SHADOW BALL',price:2800,kind:'tm',move:'Shadow Ball',minStage:5},
 {id:'tm-solar-beam',name:'TM22 SOLAR BEAM',price:3200,kind:'tm',move:'Solar Beam',minStage:6},
 {id:'tm-psychic',name:'TM29 PSYCHIC',price:3200,kind:'tm',move:'Psychic',minStage:6},
 {id:'tm-thunder',name:'TM25 THUNDER',price:3400,kind:'tm',move:'Thunder',minStage:7},
 {id:'tm-blizzard',name:'TM14 BLIZZARD',price:3400,kind:'tm',move:'Blizzard',minStage:7},
].map(item=>item.kind==='tm'?Object.freeze({...item,
 compatible:Object.freeze(Object.entries(FRLG_MACHINES).filter(([,moves])=>
  moves.includes(item.id.slice(3))).map(([id])=>id))}):Object.freeze(item)));
