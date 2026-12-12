/* Pokémon Torre 2 — per-Pokémon move list and battle loadout.
 * The test Mewtwo (level 50) can choose every available move in the captured
 * Poké Arena client, plus all four brand-new signature VFX in this project.
 */
import {BATCH24_MOVES} from './batch24/catalog.js';
import {SURGE3_MOVES} from './surge3/catalog.js';
import {FINALE_13_MOVES,POISON_PUNCH_MOVES} from './torre2-finale13-catalog.js';
import {ROSTER,buscar,etapaDe} from '../datos.js';
import {buildCampaignDodgeTemplates,campaignNativeDodge} from './campaign-native-dodges.js';
import {EARLY_KANTO_LEARNSETS,earlyKantoSlotPlan,nativeKantoEvolutionPlan,isKantoEvolvedForm} from './early-kanto-species.js';
import {KANTO_151,kanto151SlotPlan} from './all-kanto-species.js';
import {resolveKantoIntro,KANTO_INTRO} from './kanto-intro-moves.js';
import {GEN7_LETSGO_LEVEL_UP,gen7LetsGoUnlockLevel} from './gen7-letsgo-learnsets.js';
import {GEN5_KANTO_LEVEL_UP,gen5KantoUnlockLevel} from './gen5-existing-levels.js';
import {GEN4_HGSS_KANTO_LEVEL_UP,GEN5_B2W2_KANTO_LEVEL_UP,gen45KantoUnlockLevel}
 from './gen45-kanto-learnsets.js';
import {KANTO_STAB_TM_MASTERY_LEVELS,kantoStabTmMasteryLevel}
 from './stab-tm-mastery.js';
import {FRLG_LEVEL_UP,KANTO_LEVEL_EVOLUTIONS,frlgKnownMoves,frlgUnlockLevel,frlgEvolutionLevel,frlgMachineCompatible}
 from './frlg-learnsets.js';
import {isKantoNormalAbilityName} from './kanto-ultimate-policy.js';

const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const SLOTS=['lmb','rmb','q','e'];
// Campaign balance: real FRLG moves keep their original metadata, but
// all level-up attacks above 50 become obtainable BY level 50 in the Torre
// campaign. TMs remain teach-only, evolution boundaries stay intact.
export const KANTO_CAMPAIGN_MOVE_CAP=50;
const campaignLevel=at=>Math.min(KANTO_CAMPAIGN_MOVE_CAP,at);
// T07 user-approved level-only adaptation of TM38: a strong fire attack
// learned late in OUR campaign rather than free at the start. Every species
// is actually Fire-type Kanto and legally learns TM38 in FireRed/LeafGreen.
// Other non-Fire species retain the existing real TM teaching system.
// No renderer, original client kit, attack power, CD or save data is changed.
// Rain Dance: WATER-family weather technique in the Torre 2 campaign.
// FireRed TM18 compatibility is broader, but the campaign's curated
// no-cost level unlock and the equipable roster now belong to Water only.
// Keep existing approved VFX and never silently modify legacy saved moves.
export const KANTO_RAIN_DANCE_SPECIES=Object.freeze([
 'squirtle', 'wartortle', 'blastoise', 'lapras', 'vaporeon',
 'gyarados', 'starmie', 'slowbro', 'poliwag', 'poliwhirl',
 'poliwrath', 'psyduck', 'golduck', 'staryu', 'slowpoke',
 'seel', 'dewgong', 'shellder', 'cloyster', 'tentacool',
 'tentacruel', 'horsea', 'seadra', 'krabby', 'kingler',
 'goldeen', 'seaking', 'omanyte', 'omastar', 'kabuto',
 'kabutops'
]);
export const KANTO_RAIN_DANCE_LEVEL=25;
// Explicit legacy late-generation mastery gates from the Script Mestre.
// Do not auto-grant these two status moves at Lv25.
export const KANTO_RAIN_DANCE_LATE_LEVELS=Object.freeze({slowpoke:49});
// Only the Kanto campaign's native Fire Blast projectile disables repeated
// decorative explosion echoes. The main fireblast/fireblast-boom sprites,
 // hit radius, lingering burn duration, damage, timing and cooldown remain
 // byte-for-byte equivalent to the approved original move. The other modes
 // continue to use the untouched source ROSTER kit.
export function optimizeCampaignFireBlastVfx(move){
 if(!move||canonicalMoveKey(move.nombre)!=='fire-blast'||
    move.forma!=='proyectil'||move.explosion?.hoja!=='fireblast-boom'||
    move.explosion.ecos!==true)return move;
 return {...move,explosion:{...move.explosion,ecos:false}};
}
export const KANTO_FIRE_BLAST_LEVEL=50;
export const KANTO_FIRE_BLAST_SPECIES=Object.freeze([
 'charmander','charmeleon','charizard','vulpix','ninetales',
 'growlithe','arcanine','ponyta','rapidash','magmar','flareon','moltres'
]);
const fireBlastAtLevel=id=>
 KANTO_FIRE_BLAST_SPECIES.includes(id)&&frlgMachineCompatible(id,'fire-blast')?
 KANTO_FIRE_BLAST_LEVEL:null;
// Approved, species-specific preview finishers; full-power moves keep their
// existing FRLG/campaign unlock gates. No Arena/VS kit or VFX is changed.
const PREFERRED_KANTO_ULT_PREVIEWS=Object.freeze({
 vulpix:'fire-blast',ivysaur:'solar-beam'
});
const thematicPreview=id=>
 id==='vulpix'&&fireBlastAtLevel(id)===null?null:
 PREFERRED_KANTO_ULT_PREVIEWS[id]||null;
/* One Pokémon move, one catalog entry — whether the original captured client
 * or the original game calls it by Portuguese, English or an alias.
 * Never make a second VFX of an existing Poké Arena 2D move. The native
 * entry takes priority; custom entries only fill truly missing moves.
 * Do NOT alter any approved original animation, metadata or menu.
 */
const MOVE_ALIASES=Object.freeze({
 'absorver':'absorb','tapa-de-lama':'mud-slap',
 'bomba-de-sementes':'seed-bomb','bomba-semente':'seed-bomb',
 'super-presa':'super-fang','hiper-presa':'hyper-fang',
 'bola-sombria':'shadow-ball','lanca-chamas':'flamethrower',
 'pistola-dagua':'water-gun','pistola-de-agua':'water-gun',
 'chicote-de-vinha':'vine-whip','folha-navalha':'razor-leaf',
 'bolhas':'bubble','metronomo':'metronome',
 'raio-confuso':'confuse-ray','raio-de-gelo':'ice-beam',
 'semente-sanguessuga':'leech-seed','po-sonifero':'sleep-powder'
});
export const canonicalMoveKey=name=>MOVE_ALIASES[norm(name)]||norm(name);
export const SIGNATURE_MOVES=Object.freeze([
 ...BATCH24_MOVES,
 ...SURGE3_MOVES,
 ...FINALE_13_MOVES,
 ...POISON_PUNCH_MOVES,
 {id:'bonemerang',approved:true,nombre:'Bonemerang',forma:'torre2_bonemerang',tipo:'GROUND',dano:10.5,alcance:245,coste:24,cd:5.7,anim:'Shoot',lanzar:.16,description:'Bone boomerang / two synchronized hits'},
 {id:'bone-club',approved:true,nombre:'Bone Club',forma:'torre2_boneclub',tipo:'GROUND',dano:12,alcance:64,coste:20,cd:4.7,anim:'Swing',lanzar:.13,description:'Physical contact, pixel bone club'},
 {id:'tri-attack',approved:true,nombre:'Tri Attack',forma:'torre2_triattack',tipo:'NORMAL',dano:13,alcance:240,coste:30,cd:6.2,anim:'Charge',lanzar:.2,description:'Fire / ice / electric three-point projectile'},
 {id:'pay-day',approved:true,nombre:'Pay Day',forma:'torre2_payday',tipo:'NORMAL',dano:10,alcance:235,coste:23,cd:5.4,anim:'Shoot',lanzar:.15,description:'Nine scattered coins, each with independent impact'},
 {id:'swift',approved:true,nombre:'Swift',forma:'torre2_swift',tipo:'NORMAL',dano:10,alcance:250,coste:21,cd:5.2,anim:'Shoot',lanzar:.15,description:'Seven fan-scattered stars, staggered Pay Day-style impacts, individual contact and misses'},
 {id:'shadow-ball',approved:true,nombre:'Shadow Ball',forma:'torre2_shadowball',tipo:'GHOST',dano:14,alcance:245,coste:31,cd:6.5,anim:'Charge',lanzar:.18,description:'Dark ghost orb and expanding impact ring'},
 {id:'lovely-kiss',approved:true,nombre:'Lovely Kiss',forma:'torre2_lovelykiss',tipo:'NORMAL',dano:0,alcance:225,coste:25,cd:9.8,anim:'Shoot',lanzar:.13,description:'Larger aimed kiss: must physically hit; 75% sleep accuracy after contact, no damage'},
 {id:'ice-beam',approved:true,nombre:'Ice Beam',forma:'chorro',paleta:'hieloTorre2',haz:true,desdeBoca:true,ancho:17,largo:260,carga:.16,dur:.76,velTrozos:440,pulsos:4,giro:3.5,giroCarga:3.5,empuje:12,empujePulso:3,tipo:'ICE',dano:13,alcance:260,coste:28,cd:6.8,anim:'Charge',lanzar:.15,description:'Authentic Poké Arena Hyper Beam/Aura Storm Chorro, cold recolor and subtle ice crystals'},
 {id:'rock-blast',approved:true,nombre:'Rock Blast',forma:'torre2_rockblast',tipo:'ROCK',dano:12,alcance:250,coste:27,cd:6.8,anim:'Throw',lanzar:.15,description:'Six or seven different polygonal stones, sequential independent contact or miss'},
 {id:'confuse-ray',approved:true,nombre:'Confuse Ray',forma:'torre2_confuseray',tipo:'GHOST',dano:0,alcance:230,coste:24,cd:9.1,anim:'Charge',lanzar:.16,description:'First original three swirling spectral lights, yellow palette, 85% status on hit'},
 {id:'sing',approved:true,nombre:'Sing',forma:'torre2_sing',tipo:'NORMAL',dano:0,alcance:220,coste:24,cd:8,anim:'Charge',lanzar:.14,description:'Jigglypuff song: staggered pixel notes, 55% sleep only after contact'},
 {id:'crabhammer',approved:true,nombre:'Crabhammer',forma:'torre2_crabhammer',tipo:'WATER',dano:15,alcance:80,coste:26,cd:6.5,anim:'Swing',lanzar:.12,description:'Kingler pixel-claw hammer, contact only, blue impact splash'},
 {id:'smog',approved:true,nombre:'Smog',forma:'torre2_smog',tipo:'POISON',dano:7,alcance:190,coste:23,cd:6.7,anim:'Shoot',lanzar:.13,description:'17 staggered drifting toxic bubbles with independent collision and small impact damage; 40% poison on first confirmed bubble'},
 {id:'hyper-fang',approved:true,nombre:'Hyper Fang',forma:'torre2_hyperfang',tipo:'NORMAL',dano:20,alcance:87,coste:24,cd:6.3,anim:'Swing',lanzar:.11,description:'Raticate pixel fangs: single real bite, 90% accuracy and 10% flinch'},
 {id:'guillotine',approved:true,nombre:'Guillotine',forma:'torre2_guillotine',tipo:'NORMAL',dano:19,alcance:85,coste:45,cd:15,anim:'Swing',lanzar:.18,description:'Pinsir steel pincers, 30% physical-contact OHKO chance, level-gated'},
 {id:'petal-dance',approved:true,nombre:'Petal Dance',forma:'torre2_petaldance',tipo:'GRASS',dano:13,alcance:220,coste:33,cd:10,anim:'Charge',lanzar:.19,description:'Vileplume pixel rose petal spiral, up to three actual contacts and self-confusion'},
 {id:'metronome',approved:true,nombre:'Metronome',forma:'torre2_metronome',tipo:'NORMAL',dano:0,alcance:0,coste:24,cd:12,anim:'Charge',lanzar:.15,description:'Finger-wag pixel art; calls one genuinely random installed move, never itself'},
 {id:'absorb',approved:true,nombre:'Absorb',forma:'torre2_absorb',tipo:'GRASS',dano:7,alcance:225,coste:15,cd:5.3,anim:'Shoot',lanzar:.14,description:'Aimed green sprout strikes once and returns half inflicted damage as health'},
 {id:'x-scissor',approved:true,nombre:'X-Scissor',forma:'torre2_xscissor',tipo:'BUG',dano:19,alcance:78,coste:20,cd:5,anim:'Swing',lanzar:.12,description:'Two crossing pixel blades, one physical aimed melee strike'},

 {id:'mud-slap',approved:true,nombre:'Mud-Slap',forma:'torre2_mudslap',tipo:'GROUND',poder:20,precisao:100,pp:10,categoria:'SPECIAL',fazContato:false,dano:4,alcance:205,coste:17,cd:4.6,anim:'Throw',lanzar:.13,description:'Compact brown mud projectile, small pixel splatter on physical contact; ground attack'},
 {id:'seed-bomb',approved:true,nombre:'Seed Bomb',forma:'torre2_seedbomb',tipo:'GRASS',poder:80,precisao:100,pp:15,categoria:'PHYSICAL',fazContato:false,dano:16,alcance:225,coste:24,cd:5.8,anim:'Throw',lanzar:.16,description:'Single big inked green seed, shell fractures into six shards only on contact'},
 {id:'super-fang',approved:true,nombre:'Super Fang',forma:'torre2_superfang',tipo:'NORMAL',poder:null,precisao:90,pp:10,categoria:'PHYSICAL',fazContato:true,dano:0,alcance:82,coste:28,cd:7.8,anim:'Swing',lanzar:.13,description:'Physical twin-incisor bite; halves the foe current HP upon true contact'},
 {id:'gust',approved:true,nombre:'Gust',forma:'torre2_gust',tipo:'FLYING',poder:40,precisao:100,pp:35,categoria:'SPECIAL',fazContato:false,dano:8,alcance:235,coste:16,cd:4.2,anim:'Shoot',lanzar:.13,description:'12-frame curling hand-pixeled gust, one real hit; Fly/Bounce double power'},
 {id:'poison-sting',approved:true,nombre:'Poison Sting',forma:'torre2_poisonsting',tipo:'POISON',poder:15,precisao:100,pp:35,categoria:'PHYSICAL',fazContato:false,dano:3,alcance:235,coste:12,cd:3.5,anim:'Shoot',lanzar:.12,description:'Needle-shaped barb, physical contact 30 percent poison on true hit'},
 {id:'flash-cannon',approved:true,nombre:'Flash Cannon',forma:'torre2_flashcannon',tipo:'STEEL',poder:80,precisao:100,pp:10,categoria:'SPECIAL',fazContato:false,dano:16,alcance:265,coste:29,cd:6.3,anim:'Charge',lanzar:.25,description:'Uses the former Steel Beam sustained metal ray art, now a Flash Cannon with NO self recoil, 10% Sp. Def drop'},
 {id:'steel-beam',approved:true,nombre:'Steel Beam',forma:'torre2_steelbeam',tipo:'STEEL',poder:140,precisao:95,pp:5,categoria:'SPECIAL',fazContato:false,dano:28,alcance:320,coste:48,cd:13,anim:'Charge',lanzar:.38,paleta:'metalTorre2',haz:true,desdeBoca:true,ancho:24,anchoVisual:42,largo:320,carga:.38,dur:.82,velTrozos:700,pulsos:5,giro:2.4,giroCarga:2.4,empuje:18,empujePulso:3,description:'Original Poké Arena 2D Aura Storm / Chorro beam tinted brilliant silver, with native hit timing and 50% maximum HP user recoil'},
 {id:'mirror-shot',approved:true,nombre:'Mirror Shot',forma:'torre2_mirrorshot',tipo:'STEEL',poder:65,precisao:85,pp:10,categoria:'SPECIAL',fazContato:false,dano:13,alcance:250,coste:25,cd:5.7,anim:'Shoot',lanzar:.12,description:'Polished-body reflecting light flash, not metal plates; 30% chance to lower Accuracy after physical hit'},
 {id:'metal-claw',approved:true,nombre:'Metal Claw',forma:'torre2_metalclaw',tipo:'STEEL',poder:50,precisao:95,pp:35,categoria:'PHYSICAL',fazContato:true,dano:10,alcance:76,coste:19,cd:5.3,anim:'Swing',lanzar:.13,description:'Silvery pixel claw, melee collision, 10% Attack buff'},
 {id:'bind',approved:true,nombre:'Bind',forma:'torre2_bind',tipo:'NORMAL',poder:15,precisao:85,pp:20,categoria:'PHYSICAL',fazContato:true,dano:3,alcance:76,coste:22,cd:6.6,anim:'Swing',lanzar:.13,description:'Physical wrap contact then three restrained damage pulses'},
 {id:'rock-tomb',approved:true,nombre:'Rock Tomb',forma:'torre2_rocktomb',tipo:'ROCK',poder:60,precisao:95,pp:15,categoria:'PHYSICAL',fazContato:false,dano:12,alcance:235,coste:24,cd:6.4,anim:'Throw',lanzar:.16,description:'Nine staggered pixel stones with gentle target follow, independent hit/miss; slow after contact'},
 {id:'horn-attack',approved:true,nombre:'Horn Attack',forma:'torre2_hornattack',tipo:'NORMAL',poder:65,precisao:100,pp:25,categoria:'PHYSICAL',fazContato:true,dano:13,alcance:76,coste:18,cd:4.8,anim:'Swing',lanzar:.11,description:'Small black-outlined horn physically attached during lunge, impact, retreat'},
 {id:'double-kick',approved:true,nombre:'Double Kick',forma:'torre2_doublekick',tipo:'FIGHTING',poder:30,precisao:100,pp:30,categoria:'PHYSICAL',fazContato:true,dano:6,alcance:76,coste:21,cd:5.3,anim:'Kick',lanzar:.12,description:'Two physical kicks, two separately timed hit checks and fighter retreat'},
 {id:'fury-attack',approved:true,nombre:'Fury Attack',forma:'torre2_furyattack',tipo:'NORMAL',poder:15,precisao:85,pp:20,categoria:'PHYSICAL',fazContato:true,dano:3,alcance:76,coste:22,cd:6.0,anim:'Jab',lanzar:.12,description:'Two to five real physical spear/beak hits depending on accuracy and contact'},
 {id:'peck',approved:true,nombre:'Peck',forma:'torre2_peck',tipo:'FLYING',poder:35,precisao:100,pp:35,categoria:'PHYSICAL',fazContato:true,dano:7,alcance:76,coste:14,cd:3.8,anim:'Swing',lanzar:.11,description:'Small pixel beak, manual aim, contact and retreat'},
 {id:'bug-bite',approved:true,nombre:'Bug Bite',forma:'torre2_bugbite',tipo:'BUG',poder:60,precisao:100,pp:20,categoria:'PHYSICAL',fazContato:true,dano:12,alcance:74,coste:19,cd:4.7,anim:'Swing',lanzar:.11,description:'Small green chitin jaws, contact and retreat'},
 {id:'bite',approved:true,nombre:'Bite',forma:'torre2_bite',tipo:'DARK',poder:60,precisao:100,pp:25,categoria:'PHYSICAL',fazContato:true,dano:12,alcance:76,coste:21,cd:5.0,anim:'Swing',lanzar:.12,description:'One 8-pose original pixel-art bite, real aimed contact, 30% flinch'},
 {id:'soft-boiled',approved:true,nombre:'Soft-Boiled',forma:'torre2_softboiled',tipo:'NORMAL',dano:0,alcance:0,coste:30,cd:11,anim:'Charge',lanzar:.15,description:'Rising glowing egg, dissolving shell and animated healing aura; 30% max HP'}
]);
function collect(def){
 // Use every actual move slot and carry inherited base/evolution properties
 // forward. In the original client, some evolution kits override only damage
 // or name; the previous reader lost moves from ESP, Megas and mid-evolutions.
 const slots=['lmb','rmb','esp','q','e'];
 const merge=(a,b)=>Object.fromEntries(
  [...new Set([...Object.keys(a||{}),...Object.keys(b||{})])]
   .map(key=>[key,{...(a?.[key]||{}),...(b?.[key]||{})}]));
 const moves=[];
 const read=(kit,origin)=>{
  for(const slot of slots){
   const h=kit?.[slot];
   if(!h?.nombre||!h.forma)continue;
   if(slot==='esp'&&earlyKantoSlotPlan(def.id))continue; // Native DODGE is fixed, never another equipped attack.
   moves.push({...h,cd:typeof h.cd==='number'?h.cd:5,
    learnedFrom:origin,originalSlot:slot});
  }
 };
 let accumulated=def.kit||{};
 read(accumulated,def.nombre||def.id);
 for(const evo of def.evoluciones||[]){
  accumulated=merge(accumulated,evo.kit||{});
  read(accumulated,evo.nombre||evo.dex||'evolution');
  if(evo.mega?.kit)read(merge(accumulated,evo.mega.kit),
   evo.mega.nombre||'Mega');
 }
 return moves;
}
// Global effect precedence (user directive, 2026-11-06):
// EVERY move present in the authentic Poké Arena 2D ROSTER uses the original
// resolved native renderer and parameters, including Peck, Double Kick, Crunch,
// Shadow Ball, Psychic, Ice Shard, X-Scissor, etc. The older Torre 2 VFX stays
// installed only for techniques ABSENT from the original client. Never patch
// original P2 skill slots or silently swap the approved original VFX.
// Kept as an empty compatibility export for older tests/integrations.
export const APPROVED_KANTO_NATIVE_OVERLAPS=Object.freeze([]);
// Two native Poke Arena moves existed in the user-approved 227-effect baseline
// (published src-8faafad601, datos.js: Suicune/Raikou), but later upstream
// roster edits removed their LAST users. Keep their exact original move data
// ONLY in the Torre 2 campaign pool; never alter current native Arena kits.
// The existing 'chorro' and 'potenciar' Phaser renderers are reused as-is.
// Appending after ROSTER ensures upstream reinstatement always takes priority.
const approvedNativeBaselineFallbacks=[
 {nombre:'Aurora Beam',forma:'chorro',tipo:'ICE',dano:15,largo:240,ancho:16,anchoVisual:26,carga:.25,dur:.8,empuje:50,giro:2.2,paleta:'aurora',ralentiza:.3,ralentizaDur:1.8,congela:true,coste:35,cd:7,anim:'Charge',trozos:['solar-a-hielo','solar-b-hielo','solar-c-hielo'],velTrozos:700,aditivo:true,hojaBoca:'solar-boca-hielo'},
 {nombre:'Calm Mind',forma:'potenciar',tipo:'PSYCHIC',dur:5,mult:1.25,reduce:.15,texto:'CALM MIND',coste:30,cd:14,anim:'Charge'}
];
// The compiled ROSTER includes the Torre 2-added Kanto/Johto species.
// They are NEVER original P2. Keeping them here used to relabel approved
// exclusive Torre 2 VFX as native when species kits borrowed those moves.
const nativeMoves=ROSTER.filter(p=>!p.torre2ArenaAdded&&
 !p.torre2Kanto151&&!p.torre2Johto100).flatMap(collect);
const rawLibrary=[...nativeMoves,...SIGNATURE_MOVES,...approvedNativeBaselineFallbacks];
const ids=new Map(),seenNames=new Set(),signatureEntries=new Set(SIGNATURE_MOVES);
const signatureByName=new Map(SIGNATURE_MOVES.map(m=>[canonicalMoveKey(m.nombre),m]));
// Only when equipping a Torre 2-added Pokémon, preserve the PREVIOUS
// campaign balance of an identical named move. The original P2 VFX object
// stays the source of 'forma', sprite/texture, style, movement, hit animation,
// projectile geometry, and original visual parameters. NEVER edit ROSTER or
// native P2 Pokémon kits. Native Arena/VS remains exactly as captured.
const CAMPAIGN_BALANCE_KEYS=Object.freeze([
 'dano','poder','precisao','pp','categoria','fazContato','cd','coste'
]);
for(const h of rawLibrary){
 const id=h.id||norm(h.nombre),sameMove=canonicalMoveKey(h.nombre);
 if(!sameMove||ids.has(id)||seenNames.has(sameMove))continue;
 const native=!signatureEntries.has(h),previous=native?signatureByName.get(sameMove):null;
 const balance=previous?Object.fromEntries(CAMPAIGN_BALANCE_KEYS
  .filter(key=>previous[key]!==undefined).map(key=>[key,previous[key]])):{};
 // The original P2 animation always wins for overlapping canonical names.
 // Only the independent Torre 2 campaign's balance fields are carried over;
 // native species themselves are never changed.
 ids.set(id,{...h,...balance,id,
  ...(previous&&Object.keys(balance).length?{torre2CampaignBalance:true}:{}),
  source:native?'arena2d-original':'new-phaser-fx'});
 seenNames.add(sameMove);
}
export const TEST_LIBRARY=[...ids.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre));
// Immutable references to approved native P2 ESP templates; never save these.
const CAMPAIGN_NATIVE_DODGES=buildCampaignDodgeTemplates(ROSTER,TEST_LIBRARY);
// Gen VII tables can select ONLY installed native/approved renderer entries.
// This index is deduplicated; it cannot introduce new VFX or move metadata.
const gen7MoveKey=name=>canonicalMoveKey(name).replace(/[^a-z0-9]/g,'');
const GEN7_INSTALLED=new Map(TEST_LIBRARY.filter(m=>m.forma&&
 (m.source!=='new-phaser-fx'||m.approved===true))
 .map(m=>[gen7MoveKey(m.nombre),m]));
// NEW is a review queue, not a type or a replacement for existing attacks.
// Original Poké Arena 2D attacks are implicitly approved and NEVER enter NEW.
export const isPendingApprovalMove=move=>Boolean(
 move&&move.source==='new-phaser-fx'&&move.approved!==true);
export function filterMoveLibrary(moves,type='ALL',search=''){
 const selected=type||'ALL',query=String(search||'').trim().toLowerCase();
 return moves.filter(move=>
  (selected==='ALL'||selected==='NEW'?selected==='ALL'||isPendingApprovalMove(move):
   move.tipo===selected)&&
  (!query||move.nombre.toLowerCase().includes(query)));
}
// Characteristic attack defaults use the ALREADY APPROVED VFX, like Persian's
// Pay Day. This is campaign-only equipment preference, not a new animation.
// ATK and ULT keep their original roles; HAB 2/3 remain editable afterwards.
export const CHARACTERISTIC_KANTO_ROLES=Object.freeze({
 meowth:[[2,'pay-day']],persian:[[2,'pay-day']],
 cubone:[[1,'bone-club'],[2,'bonemerang']],
 marowak:[[1,'bone-club'],[2,'bonemerang']],
 porygon:[[2,'tri-attack']],dugtrio:[[2,'tri-attack']],
 jigglypuff:[[1,'sing']],wigglytuff:[[1,'sing']],
 krabby:[[2,'crabhammer']],kingler:[[2,'crabhammer']],
 koffing:[[2,'smog']],weezing:[[2,'smog']],
 raticate:[[2,'hyper-fang']],pinsir:[[2,'guillotine']],
 oddish:[[1,'absorb'],[2,'petal-dance']],gloom:[[1,'absorb'],[2,'petal-dance']],
 vileplume:[[1,'absorb'],[2,'petal-dance']],tangela:[[1,'absorb']],
 clefairy:[[2,'metronome']],clefable:[[2,'metronome']],
 jynx:[[1,'lovely-kiss']],chansey:[[2,'soft-boiled']],
 scyther:[[2,'x-scissor']],beedrill:[[2,'x-scissor']],
 parasect:[[2,'x-scissor']],
 sandshrew:[[2,'swift']],sandslash:[[2,'swift']],
 gastly:[[1,'confuse-ray'],[2,'shadow-ball']],
 haunter:[[1,'confuse-ray'],[2,'shadow-ball']],
 gengar:[[1,'confuse-ray'],[2,'shadow-ball']],
 vulpix:[[2,'confuse-ray']],ninetales:[[2,'confuse-ray']],
 magnemite:[[2,'sonic-boom']],magneton:[[2,'sonic-boom']],
 geodude:[[2,'rock-blast']],graveler:[[2,'rock-blast']],
 golem:[[2,'rock-blast']],onix:[[2,'rock-blast']],
 lapras:[[2,'ice-beam']],
 machop:[[2,'cross-chop']],machoke:[[2,'cross-chop']],
 machamp:[[2,'cross-chop']],primeape:[[2,'cross-chop']],
 growlithe:[[2,'flame-wheel']],arcanine:[[2,'flame-wheel']],
 grimer:[[2,'poison-punch']],muk:[[2,'poison-punch']],
 // Signature moves from Gen V are preferred ONLY if the original base
 // already provides an approved renderer; no fake fire projectile is added.
 ponyta:[[1,'flame-charge'],[2,'flare-blitz']],
 rapidash:[[1,'flame-charge'],[2,'flare-blitz']]
});
// X-Scissor postdates FireRed: explicit Torre 2 custom campaign learn levels,
// never falsely described as official FRLG. TM-only moves stay TM-locked.
const CHARACTERISTIC_BONUS_LEVELS=Object.freeze({
 scyther:{'x-scissor':28},beedrill:{'x-scissor':30},
 parasect:{'x-scissor':30},pinsir:{'x-scissor':28}
});
// Shared by the battle, move editor and Pokédex: these use ONLY native or
// previously approved Phaser VFX. Training abilities have their own IDs so
// an Ember *practice* never counts as FireRed's authentic Lv14 Ember.
// Weak starter options stay selectable as a low-power fallback after Lv13.
// No new Pokémon/effects, TMs, or save format are introduced.
function campaignIntroOptions(member){
 if(!member?.id||member.id==='mewtwo')return [];
 const id=member.id;
 const m={id,progression:{species:id,level:8}};
 const preview=resolveKantoIntro(m,{},{
  library:TEST_LIBRARY,canonical:canonicalMoveKey,
  earlyLevels:EARLY_KANTO_LEARNSETS[id]||{},
  levelUp:FRLG_LEVEL_UP[id]||{},unlockLevel:frlgUnlockLevel,
  verifiedTables:[FRLG_LEVEL_UP,GEN4_HGSS_KANTO_LEVEL_UP,
   GEN5_B2W2_KANTO_LEVEL_UP,GEN7_LETSGO_LEVEL_UP,
   EARLY_KANTO_LEARNSETS,GEN5_KANTO_LEVEL_UP],
  verifiedParents:KANTO_LEVEL_EVOLUTIONS,
  speciesTypes:KANTO_TYPES.get(id)||[],preferredSignature:thematicPreview(id)
 });
 return SLOTS.flatMap((slot,index)=>{
  const base=preview[slot];
  if(!base?.forma)return [];
  const source=canonicalMoveKey(base.torre2IntroSource||base.nombre);
  // Genuine installed move names stay visible. Early power caps are internal
  // campaign balance metadata, not additional named attacks in the menu.
  const name=String(base.nombre).replace(/ · Treino$/,'').replace(/^ULT · /,'');
  return [{
   ...base,
   id:'torre2-intro-'+slot+'-'+source,
   nombre:name,
   torre2IntroPractice:true,
   torre2IntroSlot:slot,
   torre2IntroUnlockLevel:index===3?8:5,
   pendiente:false,
   ...(index===3?{ulti:true}:{ulti:false})
  }];
 });
}
export function availableMoves(member){
 if(member.id==='mewtwo')return TEST_LIBRARY;
 const {def}=buscar(member.id);
 const names=new Set([...collect(def).map(x=>norm(x.nombre)),...(member.tmMoves||[]).map(norm)]);
 // A Pokémon that has JUST EVOLVED receives its own four real attacks.
 // They can already exist in its new evolution kit even if a lower-level
 // move filter was written for the PREVIOUS form. Include the 4 real names
 // explicitly, not made-up moves or effects from other Pokémon.
 if(isKantoEvolvedForm(member.id)||kanto151SlotPlan(member.id)){
  for(const name of earlyKantoSlotPlan(member.id)||kanto151SlotPlan(member.id)||[])
   names.add(canonicalMoveKey(name));
 }
 // FireRed/LeafGreen level-up data for EVERY Kanto species (151).
 // Only real installed renderers can enter the list; TMs require teaching.
 for(const name of frlgKnownMoves(member.id))names.add(canonicalMoveKey(name));
 // Gen VII Let's Go adds legitimate species level-up options ONLY when
 // an already approved/native Phaser renderer is present in this build.
 for(const gen7Name of Object.keys(GEN7_LETSGO_LEVEL_UP[member.id]||{})){
  const installed=GEN7_INSTALLED.get(gen7Name);
  if(installed)names.add(canonicalMoveKey(installed.nombre));
 }
 for(const gen5Name of Object.keys(GEN5_KANTO_LEVEL_UP[member.id]||{})){
  const installed=GEN7_INSTALLED.get(gen7MoveKey(gen5Name));
  if(installed)names.add(canonicalMoveKey(installed.nombre));
 }
 // HGSS and B2W2 verified legal level-up moves for every Kanto species.
 // Search its ancestors only; never borrow a different family or VFX.
 for(const generation of [GEN4_HGSS_KANTO_LEVEL_UP,GEN5_B2W2_KANTO_LEVEL_UP]){
  let ancestor=member.id,steps=0;
  while(generation[ancestor]&&steps++<5){
   for(const name of Object.keys(generation[ancestor])){
    const installed=GEN7_INSTALLED.get(gen7MoveKey(name));
    if(installed)names.add(canonicalMoveKey(installed.nombre));
   }
   ancestor=KANTO_LEVEL_EVOLUTIONS[ancestor]?.[0];
   if(!ancestor)break;
  }
 }
 // Only a legally TM38-compatible Fire species gets this user-requested
 // late campaign level unlock, and only using the installed native attack.
 if(fireBlastAtLevel(member.id)!==null&&GEN7_INSTALLED.has('fireblast'))
  names.add('fire-blast');
 // High-tier same-type attacks already present in the approved/native
 // 227-move library are learned late in THIS campaign when FRLG confirms
 // species TM compatibility. Do not auto-grant off-type TM coverage.
 for(const name of Object.keys(KANTO_STAB_TM_MASTERY_LEVELS)){
  const installed=GEN7_INSTALLED.get(gen7MoveKey(name));
  if(installed&&kantoStabTmMasteryLevel(member.id,name,installed.tipo)!==null)
   names.add(canonicalMoveKey(installed.nombre));
 }
 if(['pikachu','raichu','voltorb','electrode','magnemite','magneton'].includes(member.id))names.add('thunder-wave');
 if(['voltorb','electrode','magnemite','magneton'].includes(member.id))names.add('sonic-boom');
 if(['voltorb','electrode'].includes(member.id))names.add('screech');
 if(['cubone','marowak'].includes(member.id)){names.add('bonemerang');names.add('bone-club')}
 if(['meowth','persian'].includes(member.id))names.add('pay-day');
 if(['porygon'].includes(member.id))names.add('tri-attack');
 if(['jynx'].includes(member.id))names.add('lovely-kiss');
 if(['jigglypuff','wigglytuff'].includes(member.id))names.add('sing');
 if(['krabby','kingler'].includes(member.id))names.add('crabhammer');
 if(['koffing','weezing'].includes(member.id))names.add('smog');
 if(['rattata','raticate'].includes(member.id))names.add('hyper-fang');
 if(['rattata','raticate'].includes(member.id))names.add('super-fang');
 if(['sandshrew','sandslash','diglett','dugtrio','geodude','graveler','golem','onix','cubone','marowak','rhyhorn','rhydon','nidoking','nidoqueen'].includes(member.id))names.add('mud-slap');
 if(['bulbasaur','ivysaur','venusaur','oddish','gloom','vileplume','bellsprout','weepinbell','victreebel','exeggcute','exeggutor','tangela','paras','parasect'].includes(member.id))names.add('seed-bomb');
 if(member.id==='pinsir')names.add('guillotine');
 if(['clefairy','clefable','mew','chansey'].includes(member.id))names.add('metronome');
 if(['oddish','gloom','vileplume','bellsprout','weepinbell','victreebel','paras','parasect','tangela','omanyte','omastar'].includes(member.id))names.add('absorb');
 if(['scyther','pinsir','parasect','beedrill'].includes(member.id))names.add('x-scissor');
 if(['oddish','gloom','vileplume','bellsprout','weepinbell','victreebel'].includes(member.id))
  names.add('petal-dance');
 // New exclusive VFX are only assigned to compatible Kanto species.
 if(['blastoise','wartortle','lapras','dewgong','cloyster','starmie','slowbro','golduck','vaporeon','articuno'].includes(member.id))names.add('ice-beam');
 if(['onix','geodude','graveler','golem','rhyhorn','rhydon','omastar','kabutops','aerodactyl'].includes(member.id))names.add('rock-blast');
 if(['gastly','haunter','gengar','zubat','golbat','vulpix','ninetales','starmie'].includes(member.id))names.add('confuse-ray');
 if(['pidgey','pidgeotto','pidgeot','spearow','fearow','butterfree','zubat','golbat','crobat'].includes(member.id))names.add('gust');
 if(['weedle','kakuna','beedrill','nidoran-f','nidorina','nidoqueen','nidoran-m','nidorino','nidoking','ekans','arbok','spinarak','ariados'].includes(member.id))names.add('poison-sting');
 if(['rattata','raticate','ekans','arbok','zubat','golbat','crobat','growlithe','arcanine','eevee','vulpix','ninetales'].includes(member.id))names.add('bite');
  if(['raticate','arbok','golbat','crobat','arcanine','ninetales','gyarados','aerodactyl'].includes(member.id))names.add('crunch');
 if(['spearow','fearow','beedrill','nidoran-m','nidorino','nidoking','doduo','dodrio','farfetchd'].includes(member.id))names.add('peck');
 if(['caterpie','weedle','metapod','kakuna','butterfree','beedrill','paras','parasect','venonat','venomoth'].includes(member.id))names.add('bug-bite');
 if(['charmander','charmeleon','charizard'].includes(member.id))names.add('metal-claw');
 if(['onix','ekans','arbok','tangela'].includes(member.id))names.add('bind');
 if(['geodude','graveler','golem','onix','rhyhorn','rhydon','sandshrew','sandslash'].includes(member.id))names.add('rock-tomb');
 if(['nidoran-m','nidorino','nidoking','nidoran-f','nidorina','nidoqueen','rhyhorn','rhydon'].includes(member.id))names.add('horn-attack');
 if(['nidoran-m','nidorino','nidoking','nidoran-f','nidorina','nidoqueen'].includes(member.id))names.add('double-kick');
 if(['spearow','fearow','doduo','dodrio','nidoran-m','nidorino','beedrill'].includes(member.id))names.add('fury-attack');
 if(member.id==='chansey')names.add('soft-boiled');

 // Newly created, pending-visual-review moves are available to appropriate
 // Kanto species in their move editor, never injected over approved VFX.
 const kantoFinish={
  'psychic':['abra','kadabra','alakazam','drowzee','hypno','staryu','starmie','slowpoke','slowbro','jynx','mew','mewtwo','exeggcute','exeggutor','mr-mime'],
  'sleep-powder':['butterfree','oddish','gloom','vileplume','bellsprout','weepinbell','victreebel','paras','parasect','tangela'],
  'surf':['squirtle','wartortle','blastoise','lapras','vaporeon','gyarados','staryu','starmie','golduck','slowbro','dragonite','poliwrath','seel','dewgong'],
  'ice-punch':['hitmonchan','jynx','electabuzz','magmar','alakazam','mew'],
  // Poison Punch: custom purple punch, not an official FRLG TM.
  'poison-punch':['grimer','muk','koffing','weezing','ekans','arbok',
   'nidorino','nidoking','nidorina','nidoqueen','beedrill','mew'],
  'thunder-punch':['hitmonchan','electabuzz','magmar','alakazam','mew'],
  'fire-punch':['hitmonchan','magmar','electabuzz','alakazam','mew'],
  'cross-chop':['machop','machoke','machamp','mankey','primeape'],
  'aerial-ace':['pidgeotto','pidgeot','fearow','scyther','farfetchd','dodrio','aerodactyl','charizard'],
  'flame-wheel':['growlithe','arcanine','vulpix','ninetales','ponyta','rapidash'],
  'light-screen':['abra','kadabra','alakazam','mr-mime','clefairy','clefable','starmie','magnemite','magneton'],
  'rain-dance':KANTO_RAIN_DANCE_SPECIES,
  'sand-attack':['pidgey','pidgeotto','pidgeot','sandshrew','sandslash','cubone','marowak','diglett','dugtrio','eevee']
 };
 for(const [name,species] of Object.entries(kantoFinish))
  if(species.includes(member.id))names.add(name);
 // Protect is a TM: species must actually be taught the move before use.
 // Existing tmMoves already enters names above; never auto-grant it.
 const early=EARLY_KANTO_LEARNSETS[member.id];
 if(early)for(const id of Object.keys(early))names.add(id);
 // Surf's existing visual was rejected for the Kanto campaign. Preserve
 // the catalog/renderer byte-for-byte, but never equip it through a level,
 // imported TM claim, legacy plan or editor until explicitly approved.
 const moves=TEST_LIBRARY.filter(x=>
  (names.has(x.id)||names.has(norm(x.nombre)))&&canonicalMoveKey(x.nombre)!=='surf');
 const level=member.progression?.level??5;
 const {def:memberDef,etapa}=buscar(member.id);
 const activeKit=etapa?memberDef.evoluciones[etapa-1]?.kit:memberDef.kit;
 // Never unlock Caterpie/Metapod Confusion or Weedle/Kakuna Fury Attack
 // just because the LEVEL was reached: the real final evolution is needed.
 const evoLocked=new Set(Object.values(activeKit||{})
  .filter(move=>move?.torre2UnlockEvolution)
  .map(move=>canonicalMoveKey(move.nombre)));
 const evolved=isKantoEvolvedForm(member.id);
 const evolutionSkills=new Set(
  evolved?(earlyKantoSlotPlan(member.id)||[]).map(canonicalMoveKey):[]);
 const specialSurgeUnlocks=new Set([
  ...(['pikachu','raichu','voltorb','electrode','magnemite','magneton'].includes(member.id)&&level>=14?['thunder-wave']:[]),
  ...(['voltorb','electrode','magnemite','magneton'].includes(member.id)&&level>=15?['sonic-boom']:[]),
  ...(['voltorb','electrode'].includes(member.id)&&level>=18?['screech']:[])
 ]);

 // Canonical FireRed levels take precedence over guessed strength-based
 // access. Kanto-specific approved original bonuses are the only exception.
 const ordinaryBonus={
  'poison-punch':24,'ice-punch':26,'thunder-punch':26,'fire-punch':26,
  'flame-wheel':18,'surf':30,'psychic':30,'cross-chop':35,
  'aerial-ace':25,'light-screen':25,'rain-dance':KANTO_RAIN_DANCE_LEVEL,
  'sand-attack':9,'sleep-powder':10,'protect':99
 };
 const plan=earlyKantoSlotPlan(member.id)||
  nativeKantoEvolutionPlan(member.id)||kanto151SlotPlan(member.id);
 const activeStage=frlgEvolutionLevel(member.id);
 const tms=new Set((member.tmMoves||[]).map(canonicalMoveKey));
 // Saved TM entries are claims, not proof of eligibility. Old or imported
 // saves may carry invalid tmMoves; preserve the save data but never equip
 // a move the species cannot learn in FireRed/LeafGreen.
 const taughtCompatible=key=>tms.has(key)&&frlgMachineCompatible(member.id,key);
 // NPC/native evolved-form special attacks from the original Poké Arena 2D
 // retain their existing VFX and can be earned via the actual evolution
 // level; never give a pre-evolution Pokémon its successor's attacks.
 const legacySlotLevel=(key)=>{
  const index=(plan||[]).findIndex(m=>canonicalMoveKey(m)===key);
  if(index<0)return null;
  return [activeStage,Math.max(activeStage,10),Math.max(activeStage,20),
   Math.max(activeStage,32)][index];
 };

 const filtered=moves.filter(m=>{
  const key=canonicalMoveKey(m.nombre);
  // Apply the Water-only thematic role before ANY native, TM, legacy,
  // evolved-form or supplemental unlock. Existing saves remain untouched,
  // but off-theme Rain Dance is no longer equipable or executable.
  if(key==='rain-dance'&&!KANTO_RAIN_DANCE_SPECIES.includes(member.id))return false;
  // Keep Slowpoke's approved late-generation level exception.
  // Their canonical/Pokedex timing must not regress during T16 expansion.
  if(key==='rain-dance'&&kantoFinish[key]?.includes(member.id)&&
     level<(KANTO_RAIN_DANCE_LATE_LEVELS[member.id]??KANTO_RAIN_DANCE_LEVEL))
   return false;
  // Some original Poké Arena Raichu evolutions still carry an older
  // evolution-only lock. Explicitly unlock these three NEW status moves on
  // their own species/level, without lifting locks on any approved attacks.
  if(specialSurgeUnlocks.has(key))return true;
  const bonus=CHARACTERISTIC_BONUS_LEVELS[member.id]?.[key];
  if(Number.isInteger(bonus)&&level>=bonus)return true;
  // Only these 13 new Kanto moves bypass the historical early-Kanto
  // learnset filter when explicitly assigned to their real species above.
  // All PRE-EXISTING moves retain their original evolution/level locks.
  const newMoveRequiredLevel={
   'sand-attack':9,'sleep-powder':10,'aerial-ace':25,
   'psychic':30,'cross-chop':35,'light-screen':25,'rain-dance':KANTO_RAIN_DANCE_LEVEL
  };
  // Protect is both TM17 and a native FRLG level-up move for nine
  // Kanto species. Never suppress legal natural learning because of TM17.
  if(key==='protect'){
   const natural=frlgUnlockLevel(member.id,key);
   return (natural!==null&&level>=campaignLevel(natural)&&
    !evoLocked.has(key))||taughtCompatible(key);
  }
  // Fire Blast is neither a Lv5 starter move nor a free compatible TM:
  // the existing native Fire Blast must wait until our campaign Lv50.
  // For Ponyta/Rapidash/Magmar this also respects the official late learn
  // while deliberately using the campaign's existing Lv50 ceiling.
  if(key==='fire-blast'&&fireBlastAtLevel(member.id)!==null)
   return level>=KANTO_FIRE_BLAST_LEVEL&&!evoLocked.has(key)&&
    !isPendingApprovalMove(m)&&Boolean(m.forma);
  // A native rain effect is the only weather move approved for equipment;
  // never grant it to a species missing FireRed TM18 compatibility.
  if(key==='rain-dance'&&kantoFinish[key]?.includes(member.id)&&
     !frlgMachineCompatible(member.id,key))return false;
  // Strict FireRed unlock for all official level-up moves (inherits prior
  // evolution learnsets). An unlearned TM is NEVER auto-granted.
  const official=frlgUnlockLevel(member.id,key);
  // The first gyms and their real evolutionary forms already have vetted
  // per-species levels. Respect those authorial thresholds over the newly
  // imported Gen3 table (which lacks our user-approved bonus moves).
  if(early&&early[key]!==undefined)
   return level>=campaignLevel(early[key])&&!evoLocked.has(key);
  if(early&&newMoveRequiredLevel[key]!==undefined&&level<newMoveRequiredLevel[key])
   return false;
  if(early&&kantoFinish[key]?.includes(member.id)&&level>=(newMoveRequiredLevel[key]??ordinaryBonus[key]??10))
   return true;
  if(taughtCompatible(key))return true;
  // A move could be a FireRed TM AND a real level-up in HGSS/B2W2/Let's
  // Go. The previous blanket !frlgMachineCompatible check silently hid
  // those verified moves even after their natural level. Do not mislabel
  // their supplementary learning as a free FRLG TM.
  // Keep TM17 Protect's approved FireRed-only gate; Surf's renderer
  // remains rejected and cannot auto-equip by this supplementary path.
  if(official===null&&frlgMachineCompatible(member.id,key)&&
     !['surf','protect','scratch'].includes(key)&&!evoLocked.has(key)&&
     !isPendingApprovalMove(m)&&Boolean(m.forma)){
    const later=[gen5KantoUnlockLevel(member.id,key),
      gen7LetsGoUnlockLevel(member.id,key),
      gen45KantoUnlockLevel(member.id,key)].filter(Number.isInteger);
    if(later.length){
      const required=campaignLevel(Math.max(13,activeStage,
        Math.min(...later)));
      if(level>=required)return true;
    }
  }
  // Level-only mastery for an INSTALLED same-type TM attack (never Lv5).
  const mastery=official===null?kantoStabTmMasteryLevel(member.id,key,m.tipo):null;
  if(mastery!==null&&level>=mastery&&!evoLocked.has(key)&&
     !isPendingApprovalMove(m)&&Boolean(m.forma))return true;
  // FRLG retains priority for level-up/TM; later generations only fill
  // legal moves absent from Gen III. No auto-learned Gen VII TM, event,
  // tutor, pending VFX or evolution-only attack before its evolved form.
  if(official===null&&!frlgMachineCompatible(member.id,key)&&
     !evoLocked.has(key)&&!isPendingApprovalMove(m)){
   const gen5=gen5KantoUnlockLevel(member.id,key);
   const gen7=gen7LetsGoUnlockLevel(member.id,key);
   const gen45=gen45KantoUnlockLevel(member.id,key);
   // Existing Gen5 signatures and Gen7 unlocks keep priority; HGSS/B2W2
   // only fill absent options, not overwrite previously approved levels.
   // Prefer the earliest verified legal level-up across supplementary generations.
  // FRLG, evolution and power floors remain enforced independently.
  // Preserve the explicitly approved Ponyta/Rapidash Gen V signature levels.
  // Otherwise use the earliest verified legal level from Gen IV/V/VII.
  const levels=[gen7,gen45].filter(Number.isInteger);
  const recent=gen5??(levels.length?Math.min(...levels):null);
   if(recent!==null){
    const power=Number(m.poder)||0;
    const laterPowerFloor=gen5===null&&gen7===null?
     (power>=120?45:power>=100?38:power>=80?28:power>=60?20:13):13;
    if(level>=campaignLevel(Math.max(13,activeStage,recent,laterPowerFloor)))
     return true;
   }
  }
  if(!early){
   if(official!==null&&level>=campaignLevel(official))return true;
   if(kantoFinish[key]?.includes(member.id)&&level>=(ordinaryBonus[key]??25))
    return true;
   // Only existing fixed Arena/Kanto roles may allow custom effects not
   // present in FRLG. They stay level-gated; never borrow another species'.
   if(official===null&&!frlgMachineCompatible(member.id,key)){
    const tier=legacySlotLevel(key);
    if(tier!==null&&level>=campaignLevel(tier))return true;
   }
   return false;
  }
  // The curated first two gym/early-route learnsets were already approved.
  // Keep their known special evolution locks and custom slot thresholds.
  if(official!==null&&!evoLocked.has(key)&&
     level>=Math.max(campaignLevel(official),newMoveRequiredLevel[key]??1))return true;
  // Allow skills of the ACTUAL evolved form immediately after evolution,
  // even at Lv 7 (Metapod), 10 (Butterfree), 18 (Pidgeotto) etc.
  // Other moves remain level-gated, and previous forms cannot borrow the
  // abilities of an evolution they have not reached.
  if(evoLocked.has(key))return false;
  return evolutionSkills.has(key)||
   (early[m.id]!==undefined&&level>=campaignLevel(early[m.id]));
 });
 // A native Raichu entry can resolve through the Pichu line instead of
 // our additive Kanto line. Pull genuinely unlocked Surge moves from the
 // unique canonical library, never from an evolution-only native kit.
 for(const id of specialSurgeUnlocks){
  if(filtered.some(move=>move.id===id))continue;
  const move=TEST_LIBRARY.find(candidate=>candidate.id===id);
  if(move)filtered.push(move);
 }
 // Training controls are genuine, selectable campaign moves with weak caps;
 // the underlying official ability still unlocks at its correct later level.
 for(const move of campaignIntroOptions(member))
  if(level>=move.torre2IntroUnlockLevel)filtered.push(move);
 return filtered;
}
// New Kanto species keep the exact Arena 2D four attack slots even when
// an ability is still locked. ESP is the original fifth control and NEVER
// belongs in the editor: it remains the non-damaging defensive dodge.
/** Learn level shown in Pokédex. Null means TM-only or not in the
 * original species learnset. A separate user-approved campaign skill has
 * an explicit, species-limited level instead of copying another Pokémon.
 */
// A read-only per-species index of ALL installed campaign moves and
// their first truly available level, built using the battle resolver.
// TM-only skills are listed, but not granted by experience points.
const KANTO_LEARNSET_CACHE=new Map();
export function campaignLearnset(species){
 const id=String(species||'').toLowerCase();
 if(KANTO_LEARNSET_CACHE.has(id))return KANTO_LEARNSET_CACHE.get(id);
 const member={id,progression:{species:id,level:1},tmMoves:[]};
 const list=new Map();
 for(let level=1;level<=100;level++){
  member.progression.level=level;
  for(const move of availableMoves(member))
   if(!list.has(move.id))list.set(move.id,Object.freeze({
    id:move.id,name:move.nombre,type:move.tipo,level,method:'LEVEL',
    practice:move.torre2IntroPractice===true,
    slot:move.torre2IntroSlot||null}));
 }
 // TM compatibility is metadata, not proof that an attack can render
 // or be equipped. Never advertise a missing, pending, unapproved or
 // unavailable VFX as a teachable move in the Pokédex. This does not
 // change FRLG compatibility, the TM inventory or installed renderers.
 // Surf's approved VFX is deliberately not unlocked as an HM here.
 for(const move of TEST_LIBRARY)
  if(canonicalMoveKey(move.nombre)!=='surf'&&
     move.forma&&!move.pendiente&&!move.torre2Unavailable&&
     !move.torre2RequiresHM&&!isPendingApprovalMove(move)&&
     !list.has(move.id)&&frlgMachineCompatible(id,move.id)&&
     (move.id!=='rain-dance'||KANTO_RAIN_DANCE_SPECIES.includes(id)))
   list.set(move.id,Object.freeze({
    id:move.id,name:move.nombre,type:move.tipo,level:null,method:'TM'}));
 const result=Object.freeze([...list.values()].sort((a,b)=>
  (a.level??999)-(b.level??999)||a.name.localeCompare(b.name)));
 KANTO_LEARNSET_CACHE.set(id,result);
 return result;
}


/** T08 — Next obtainable attacks in the CURRENT species' Kanto campaign.
 * Source of truth is the battle move pool, identical to the Pokédex levels.
 * Early E is only a capped, charged preview; its full native attack stays
 * locked until its own unlock level. TMs never unlock from XP alone.
 * Reading the list does not equip, mutate or save any Pokémon.
 */
export function upcomingCampaignMoves(member){
 if(!member?.id)return [];
 const level=Number(member.progression?.level??5);
 const seen=new Set();
 return campaignLearnset(member.id).filter(row=>{
  if(row.method!=='LEVEL'||!Number.isInteger(row.level)||
     row.level<=level||row.level>KANTO_CAMPAIGN_MOVE_CAP)return false;
  if(row.practice&&!(row.slot==='e'&&row.level===KANTO_INTRO.ultAt))
   return false;
  if(!row.practice){
   const installed=TEST_LIBRARY.find(move=>move.id===row.id);
   if(!installed?.forma||isPendingApprovalMove(installed))return false;
  }
  // A capped Lv8 ULT and its later full-power native move have DIFFERENT
  // availability; show both rather than falsely granting the native at Lv8.
  const key=(row.practice?'INTRO_E:':'NATIVE:')+canonicalMoveKey(row.name);
  if(seen.has(key))return false;
  seen.add(key);
  return true;
 }).map(row=>Object.freeze({
  ...row,ultimatePreview:row.practice&&row.slot==='e'
 }));
}

export function moveUnlockLevel(member,moveName){
 const key=canonicalMoveKey(moveName),species=member?.id;
 if(!species)return null;
 if(species==='mewtwo')return 1; // unrestricted Lv50 test Pokémon
 // The battle resolver is the source of truth for Kanto, not an approximate
 // second learnset calculation. This prevents the Pokédex from showing a
 // later level (or null) for an attack that the editor already unlocks.
 // campaignLearnset uses availableMoves, not moveUnlockLevel: no recursion.
 if(FRLG_LEVEL_UP[species]){
  if(key.startsWith('torre2-intro-'))
   return key.startsWith('torre2-intro-e-')?8:5;
  const learned=campaignLearnset(species).find(row=>
   row.method==='LEVEL'&&!row.practice&&
   (canonicalMoveKey(row.id)===key||canonicalMoveKey(row.name)===key));
  return learned?.level??null;
 }
 if(key==='fire-blast'&&fireBlastAtLevel(species)!==null)
  return GEN7_INSTALLED.has('fireblast')?KANTO_FIRE_BLAST_LEVEL:null;
 if(key.startsWith('torre2-intro-'))
  return key.startsWith('torre2-intro-e-')?8:5;
 const local=EARLY_KANTO_LEARNSETS[species];
 if(local?.[key]!==undefined)return campaignLevel(local[key]);
 const official=frlgUnlockLevel(species,key);
 if(official!==null)return campaignLevel(official);
 const native=GEN7_INSTALLED.get(gen7MoveKey(key));
 const mastery=native?kantoStabTmMasteryLevel(species,key,native.tipo):null;
 if(mastery!==null)return mastery;
 // Match the Pokédex gate to actual available moves: no invisible or
 // review-pending animation receives a later-generation unlock.
 if(!frlgMachineCompatible(species,key)){
  const installed=GEN7_INSTALLED.get(gen7MoveKey(key));
  const gen5=installed?gen5KantoUnlockLevel(species,key):null;
  const gen7=installed?gen7LetsGoUnlockLevel(species,key):null;
  const gen45=installed?gen45KantoUnlockLevel(species,key):null;
  // The Pokédex must use the same earliest verified supplementary level
  // as the battle move pool (subject to FRLG and evolution thresholds).
  // Preserve the explicitly approved Ponyta/Rapidash Gen V signature levels.
  // Otherwise use the earliest verified legal level from Gen IV/V/VII.
  const levels=[gen7,gen45].filter(Number.isInteger);
  const recent=gen5??(levels.length?Math.min(...levels):null);
  if(recent!==null){
   const power=Number(installed.poder)||0;
   const laterPowerFloor=gen5===null&&gen7===null?
    (power>=120?45:power>=100?38:power>=80?28:power>=60?20:13):13;
   return campaignLevel(Math.max(13,frlgEvolutionLevel(species),recent,laterPowerFloor));
  }
 }
 const bonus=CHARACTERISTIC_BONUS_LEVELS[species]?.[key];
 if(Number.isInteger(bonus))return campaignLevel(bonus);
 const plan=earlyKantoSlotPlan(species)||nativeKantoEvolutionPlan(species)||kanto151SlotPlan(species);
 const index=(plan||[]).findIndex(n=>canonicalMoveKey(n)===key);
 if(index<0)return null;
 const stage=frlgEvolutionLevel(species);
 return campaignLevel([stage,Math.max(10,stage),Math.max(20,stage),Math.max(32,stage)][index]);
}
// Some native P2 plans equip the exact same move in two different HAB slots.
// Keep the original ULT and characteristic slots, filling only duplicates
// with species-legal moves from the installed catalogue. Never add a VFX.
// Campaign-only native Poké Arena roles: LMB weak basic, RMB/Q normal
// skills, E the full-meter finisher. Never change original Arena/VS kits.
export function isCampaignUltimateOnlyMove(move){
 if(!move)return false;
 // Thunder is always a charged ULT, even when source metadata lacks power.
 // Thunderbolt, Gust, Punch and Flamethrower always belong in HAB2/3.
 const key=canonicalMoveKey(move.torre2IntroSource||move.nombre);
 if(key==='thunder')return true;
 if(isKantoNormalAbilityName(key))return false;
 if(move.torre2IntroSlot==='e')return true;
 if(move.torre2IntroPractice)return false;
 // Some original Poké Arena abilities omit Gen3 power metadata even though
 // the move is a high-tier finisher (Flare Blitz is multi-contact/charged).
 // Keep the authentic renderer and name, but gate this move behind E.
 // The authentic P2 Shadow Ball has dano=12 per cast and omits Gen III's
 // canonical base power 80; its former Torre 2 duplicate had dano=14.
 // Restore the charged-E role WITHOUT touching the original P2 damage,
 // sprite, cooldown or any source-Pokémon kit.
 if(['flare-blitz','earthquake','shadow-ball'].includes(key))return true;
 // Original P2 marks some harmless defensive/status actions as `ulti`
 // because they occupied its E slot. In the campaign they remain legal
 // normal HAB actions (e.g. earned FRLG Protect); only a genuinely
 // damaging finisher or an explicit Lv8 preview is meter-gated.
 if((Number(move.dano)||0)===0&&(Number(move.poder)||0)===0)return false;
 return move.ulti===true||Number(move.dano)>=13||Number(move.poder)>=80;
}
export function campaignMoveSlotReason(member,slot,move){
 if(!Number.isInteger(slot)||slot<0||slot>=4)return 'SLOT INVÁLIDO';
 if(!move?.forma)return 'SEM EFEITO';
 // Hard role boundaries apply even to native E flags and legacy saves.
 const moveKey=canonicalMoveKey(move.torre2IntroSource||move.nombre);
 if(slot===3&&isKantoNormalAbilityName(moveKey))
  return 'GOLPE NORMAL: HAB 2 OU HAB 3';
 if(moveKey==='thunder'&&slot!==3)return 'THUNDER: SÓ ULT (E)';
 if(member?.id==='mewtwo')return null; // otherwise unrestricted debug lab
 if(slot===0&&['thunderbolt','gust'].includes(moveKey))
  return 'SÓ HAB 2 OU HAB 3';
 if(isPendingApprovalMove(move))return 'EFEITO EM REVISÃO';
 const level=member?.progression?.level??5;
 if(slot===3&&level<KANTO_INTRO.ultAt)return 'ULT NO NV. 8';
 if(move.torre2IntroSlot&&move.torre2IntroSlot!==SLOTS[slot]){
  // Few-move species (Magikarp/Ditto) may share the existing neutral
  // Struggle practice across HAB slots at Lv13+. This NEVER carries the
  // E-only ULT or a strong/elemental move into a normal skill button.
  const neutralFallback=slot>0&&slot<3&&level>=KANTO_INTRO.tutorialUntil&&
   move.torre2IntroPractice&&move.torre2IntroSlot!=='e'&&
   canonicalMoveKey(move.torre2IntroSource||move.nombre).startsWith('struggle');
  if(!neutralFallback)
   return move.torre2IntroSlot==='e'?'SÓ ULT (E)':'PREVIA DE OUTRO SLOT';
 }
 if(level<=8&&!move.torre2IntroPractice)return 'GOLPE NATIVO BLOQUEADO';
 if(slot===3&&level<KANTO_INTRO.tutorialUntil&&!move.torre2IntroPractice)
  return 'ULT FORTE APÓS NV. 12';
 if(slot===0){
  if(isCampaignUltimateOnlyMove(move)||Number(move.dano)>9)
   return 'GOLPE FORTE: SÓ ULT';
 }
 if((slot===1||slot===2)&&isCampaignUltimateOnlyMove(move))
  return 'GOLPE FORTE: SÓ ULT';
 if(slot===3&&!move.torre2IntroPractice&&!isCampaignUltimateOnlyMove(move))
  return 'ULT EXIGE GOLPE OFENSIVO FORTE';
 return null;
}
/** Suggest a legal editor slot; never equip or mutate a saved Pokémon.
 * A compatible learned move can be rejected only because the player
 * tapped an incompatible button. Open the right role instead of leaving
 * the user at an apparently broken library entry.
 */
export function suggestedCampaignMoveSlot(member,activeSlot,move){
 if(!Number.isInteger(activeSlot)||activeSlot<0||activeSlot>3||!move)
  return null;
 if(!campaignMoveSlotReason(member,activeSlot,move))return activeSlot;
 const legal=[0,1,2,3].filter(i=>!campaignMoveSlotReason(member,i,move));
 if(!legal.length)return null;
 // Preserve the approved charged ULT boundary even if a native attack
 // renderer or a saved legacy kit suggests another position.
 if(isCampaignUltimateOnlyMove(move))return legal.includes(3)?3:null;
 const preferred=['lmb','rmb','q','e'].indexOf(move.torre2IntroSlot);
 if(legal.includes(preferred))return preferred;
 // Ordinary attacks and defensive moves should remain in HAB2/HAB3
 // whenever possible, rather than unnecessarily consuming the ULT slot.
 return legal.find(i=>i===1||i===2)??legal.find(i=>i===0)??legal[0];
}
function uniqueCampaignSlots(ids,available,member){
 const result=[...ids].slice(0,4),byId=new Map(available.map(m=>[m.id,m]));
 const keyOf=id=>{
  const m=byId.get(id);
  return canonicalMoveKey(m?.torre2IntroSource||m?.nombre||id);
 };
 const usedIds=new Set(),usedNames=new Set(),missing=[];
 // A Lv8 weak introductory ULT is a separate energy-gated action, even
 // when it reuses the normal move's renderer; all native IDs stay unique.
 for(const slot of [3,0,2,1]){
  const id=result[slot];if(!id)continue;
  const m=byId.get(id),name=keyOf(id);
  const introUlt=slot===3&&m?.torre2IntroPractice;
  // The capped Lv8 ULT preview is a separate action for onboarding, but
  // at Lv13+ its underlying move name must not be duplicated in a normal
  // HAB slot (Cubone/Marowak Bonemerang was both Q and ULT).
  // Prefer keeping the exclusive charged ULT and finding another already
  // unlocked, species-legal skill for the normal slot; never grant a TM.
  const reserveUltimateName=introUlt&&(member.progression?.level??5)>=13;
  if(!m||campaignMoveSlotReason(member,slot,m)||usedIds.has(id)||
     (!introUlt&&usedNames.has(name))){
   result[slot]=null;missing.push({slot,original:id});
  }else{
   usedIds.add(id);
   if(!introUlt||reserveUltimateName)usedNames.add(name);
  }
 }
 const candidates=available.filter(m=>m?.id&&m.forma&&
  !isPendingApprovalMove(m)&&!['surf','scratch'].includes(m.id))
  .sort((a,b)=>Number(Boolean(a.torre2IntroPractice))-
   Number(Boolean(b.torre2IntroPractice))||Number(b.dano||0)-Number(a.dano||0));
 for(const {slot,original} of missing.sort((a,b)=>a.slot-b.slot)){
  const free=m=>!usedIds.has(m.id)&&
   (slot===3&&m.torre2IntroPractice||!usedNames.has(keyOf(m.id)))&&
   !campaignMoveSlotReason(member,slot,m);
  const candidate=candidates.find(m=>free(m)&&Number(m.dano)>0)||
   candidates.find(free);
  // A forbidden original cannot reappear as a fallback.
  const id=candidate?.id||null;
  result[slot]=id;
  if(id){usedIds.add(id);if(!(slot===3&&candidate?.torre2IntroPractice))
   usedNames.add(keyOf(id));}
 }
 return result;
}
// Preserve the player's own equipped E slot. This runs ONLY when building
// an automatic kit. Native P2 presets that leave Harden/String Shot/Pound or
// other basic skills as ULT are replaced by a real unlocked species move,
// or its separate power-capped energy-only Lv8 signature preview.
const KANTO_TYPES=new Map(KANTO_151.map(({id,tipos})=>[id,tipos]));
function meaningfulDefaultUltimate(member,chosen,available){
 const result=[...chosen];
 if(member.id==='mewtwo'||(member.progression?.level??5)<13)return result;
 const used=new Set(result.slice(0,3).filter(Boolean));
 const types=KANTO_TYPES.get(member.id)||[];
 const ranked=available.filter(m=>m?.id&&m.forma&&
  !used.has(m.id)&&Number(m.dano)>0&&!isPendingApprovalMove(m)&&
  !['surf','scratch'].includes(m.id)&&
  (!m.torre2IntroSlot||m.torre2IntroSlot==='e')&&
  !campaignMoveSlotReason(member,3,m));
 const score=m=>Number(m?.dano||0)+
  (Number(m?.dano)>=7&&types.includes(m?.tipo)?30:0)-
  Number(Boolean(m?.torre2IntroPractice))*3;
 ranked.sort((a,b)=>score(b)-score(a)||a.nombre.localeCompare(b.nombre));
 const current=available.find(m=>m.id===result[3]);
 // A species-specific approved signature is intentional, not a weak
 // fallback. Do not silently replace its E role with generic Hyper Beam
 // merely because the latter scores a few points higher.
 const signatureUlt=(CHARACTERISTIC_KANTO_ROLES[member.id]||[]).some(([,id])=>
  id===result[3]&&current&&isCampaignUltimateOnlyMove(current));
 if(signatureUlt)return result;
 const proposed=ranked[0];
 // Never replace a stronger, distinctive ULT only because another skill
 // exists. Every replacement must improve the score from ALREADY earned moves.
 if(proposed&&(!current||!current.forma||score(proposed)>score(current)+4))
  result[3]=proposed.id;
 return result;
}
const isStruggleMove=move=>/(^|-)struggle($|-)/.test(canonicalMoveKey(
 typeof move==='string'?move:(move?.torre2IntroSource||move?.nombre||move?.id)));
export function defaultLoadout(member){
 const available=availableMoves(member),byId=new Map(available.map(m=>[m.id,m]));
 if(member.id==='mewtwo')return ['bonemerang','bone-club','tri-attack','pay-day'];
 const level=member.progression?.level??5;
 // Crobat must never inherit Struggle from Zubat/Golbat saves or tutorial
 // fallbacks. This species-specific rule runs BEFORE the generic Lv5 intro.
 if(norm(member.id)==='crobat'){
  const safe=available.filter(m=>!isStruggleMove(m));
  const preferred=['wing-attack','bite','air-cutter'].map(key=>
   safe.find(m=>m.id===key||canonicalMoveKey(m.nombre)===key)?.id||null);
  return uniqueCampaignSlots(preferred,safe,member);
 }
 if(level>=5&&level<KANTO_INTRO.tutorialUntil){
  // The three keys and Lv8 ULT are real editor options. They cannot be
  // accidentally replaced by the full-power attack used by their renderer.
  return SLOTS.map(slot=>available.find(m=>m.torre2IntroSlot===slot)?.id||null);
 }
 // Crobat has its own campaign preset. Never fall back to the stale
 // Golbat/Zubat "Power Struggle" entry when its evolution kit is incomplete.
 // Use only moves already present in this campaign library; native VFX remain
 // untouched and this branch is never used by Arena, League or VS.
 if(member.id==='crobat'){
  const pool=available.filter(m=>canonicalMoveKey(m.nombre)!=='power-struggle'&&
   canonicalMoveKey(m.id)!=='power-struggle');
  const preferred=['wing-attack','bite','air-cutter'].map(key=>
   pool.find(m=>m.id===key||canonicalMoveKey(m.nombre)===key)?.id||null);
  return uniqueCampaignSlots(
   meaningfulDefaultUltimate(member,preferred,pool),pool,member);
 }
 const plan=earlyKantoSlotPlan(member.id)||nativeKantoEvolutionPlan(member.id)||kanto151SlotPlan(member.id)||
  // The native client has no per-species role plan for this Gen V family.
  // Keep the approved four-slot kit and permit its EXISTING signatures to
  // be auto-equipped only after their legal level; never change other forms.
  (['ponyta','rapidash'].includes(member.id)?[null,null,null,null]:null);
 if(plan){
  const reserved=plan.map(name=>{
   const id=canonicalMoveKey(name);
   return byId.has(id)?id:null;
  });
  // Cubone/Marowak keep their approved Bonemerang in HAB3. Once a
  // legitimately learned Earthquake is available, its wide-area native
  // renderer becomes the charged finisher instead of repeating the same
  // Bonemerang under a separate tutorial ULT ID.
  if(['cubone','marowak'].includes(member.id)&&level>=13&&
     byId.has('earthquake')&&isCampaignUltimateOnlyMove(byId.get('earthquake')))
    reserved[3]='earthquake';
  // Auto-equip each matching characteristic move only once it REALLY unlocks.
  // A TM move is never granted solely by being characteristic.
  for(const [slot,id] of CHARACTERISTIC_KANTO_ROLES[member.id]||[]){
   const move=byId.get(id);
   if(!move||reserved.includes(id))continue;
   // Strong characteristic attacks belong to the native energy-gated E
   // control, never the old HAB3 preference. This is a new default only:
   // player-selected E slots in existing saves are preserved below.
   const destination=isCampaignUltimateOnlyMove(move)?3:slot;
   reserved[destination]=id;
  }
  // Prefer the ORIGINAL Poké Arena 2D per-form slot in an empty
  // campaign role, but only after the current species has legitimately
  // unlocked that exact existing renderer. Never override approved kits,
  // TM gates, manual selections, VFX, saved teams or the charged ULT rule.
  // This is a read-only suggestion from native data, not a mass grant.
  const {def:nativeDef,etapa:nativeStageIndex}=buscar(member.id);
  const nativeStage=etapaDe(nativeDef,nativeStageIndex);
  const nativeSlots=['lmb','rmb','q','e'];
  const already=new Set(reserved.filter(Boolean));
  for(let i=0;i<nativeSlots.length;i++){
   if(reserved[i])continue;
   const native=nativeStage?.kit?.[nativeSlots[i]];
   if(!native?.nombre||!native?.forma||native.pendiente||
     native.torre2Unavailable)continue;
   const key=canonicalMoveKey(native.nombre);
   const candidate=available.find(m=>canonicalMoveKey(m.nombre)===key&&
     m.forma&&!isPendingApprovalMove(m)&&!campaignMoveSlotReason(member,i,m));
   if(candidate&&!already.has(candidate.id)){
    reserved[i]=candidate.id;
    already.add(candidate.id);
   }
  }
  // A native evolution is only a preference for still-vacant slots.
  // If its official attack is unavailable, the existing species-legal
  // weak fallback stays in place instead of fabricating a fifth move.
  const used=new Set(reserved.filter(Boolean));
  const nameOf=m=>canonicalMoveKey(m?.torre2IntroSource||m?.nombre);
  // Practice previews have separate internal IDs but can reuse the SAME
  // real technique. Never auto-equip a second "Pound" in HAB3 merely
  // because a Lv16 Kadabra has both native Pound and weak Pound preview.
  const usedNames=new Set(reserved.slice(0,3).filter(Boolean)
   .map(id=>nameOf(byId.get(id))).filter(Boolean));
  const pool=available.filter(m=>m?.id&&m.torre2IntroSlot!=='e'&&
    Number.isFinite(m.dano)&&m.dano>0)
   .sort((a,b)=>Number(Boolean(a.torre2IntroPractice))-
     Number(Boolean(b.torre2IntroPractice))||Number(a.dano)-Number(b.dano));
  for(const i of [0,1,2]){
   if(reserved[i])continue;
   const unique=m=>!used.has(m.id)&&!usedNames.has(nameOf(m));
   const next=pool.find(m=>unique(m)&&(i!==0||m.dano<=12))||
    (i===0?pool.find(unique):null);
   if(next){reserved[i]=next.id;used.add(next.id);usedNames.add(nameOf(next))}
  }
  // A weak meter-gated finisher remains available even for a species that
  // learns no ordinary ULT in its official late FireRed level-up table.
  if(!reserved[3]&&level>=8)reserved[3]=
   available.find(m=>m.torre2IntroSlot==='e')?.id||null;
  // The original FRLG Mew learns Ancient Power at Lv50. Its natural
  // Lv50 skill must not be displaced from the default HAB 2 by the
  // optional Fire Punch bonus. Existing manually equipped choices
  // continue to win in selectedMoves() and no persistent save is edited.
  if(member.id==='mew'&&level>=50&&byId.has('ancient-power')&&
     !reserved.slice(0,3).includes('ancient-power')&&
     !campaignMoveSlotReason(member,1,byId.get('ancient-power')))
   reserved[1]='ancient-power';
  return uniqueCampaignSlots(meaningfulDefaultUltimate(member,reserved,available),available,member);
 }
 const {def,etapa}=buscar(member.id),activeStage=etapaDe(def,etapa);
 const slots=['lmb','rmb','q','e'];
 // Generic evolved forms (including Crobat) must seed the campaign loadout
 // from the ACTIVE evolution kit, not the base species' first-stage kit.
 // Otherwise the evolved form can inherit a single base move (e.g. Power
 // Struggle) after member.moves is intentionally cleared on evolution.
 const ids=slots.map(slot=>canonicalMoveKey(activeStage?.kit?.[slot]?.nombre));
 return uniqueCampaignSlots(meaningfulDefaultUltimate(member,
  ids.map((id,i)=>available.find(m=>m.id===id)?.id||available[i]?.id)
   .filter(Boolean).slice(0,4),available),available,member);
}
export function selectedMoves(member){
 const available=availableMoves(member),valid=new Set(available.map(x=>x.id));
 const level=member.progression?.level??5;
 // Replace the complete stale Crobat set if ANY saved slot is Struggle,
 // regardless of its translated display name or whether its ID is in pool.
 if(norm(member.id)==='crobat'){
  const safe=available.filter(m=>!isStruggleMove(m));
  const safeIds=new Set(safe.map(m=>m.id));
  const legacy=(member.moves||[]).some(id=>
   isStruggleMove(available.find(m=>m.id===id)||id));
  const validCurrent=member.moves?.length===4&&!legacy&&
   member.moves.every(id=>safeIds.has(id));
  const chosen=validCurrent?member.moves:defaultLoadout(member);
  return uniqueCampaignSlots(chosen.filter(id=>safeIds.has(id)).slice(0,4),
   safe,member).filter(Boolean);
 }
 // Old saved slots can contain an originally equipped high-power move whose
 // real unlock gate was unavailable at Lv5. Render the SAME safe 3 moves
 // shown in the campaign menu without erasing the player's saved loadout.
 // From Lv9, preserve any legitimately earned HAB moves manually equipped.
 if(member.id!=='mewtwo'&&level>=5&&level<KANTO_INTRO.tutorialUntil){
  const defaults=defaultLoadout(member);
  // After an actual evolution, old saved move IDs belong to the PREVIOUS
  // species. Do not let them override the new stage's three weak attacks.
  // Respect manual selections ONLY if made for this very evolution form.
  if(member.movePlanSpecies!==member.id)return defaults;
  return uniqueCampaignSlots(defaults.map((fallback,i)=>{
   const id=member.moves?.[i],move=available.find(m=>m.id===id);
   if(!move)return fallback;
   if(!campaignMoveSlotReason(member,i,move)&&move.torre2IntroSlot===SLOTS[i])return id;
   if(i<3&&level>KANTO_INTRO.ultAt&&!move.torre2IntroPractice&&
      !campaignMoveSlotReason(member,i,move))return id;
   return fallback;
  }),available,member);
 }
 const plan=earlyKantoSlotPlan(member.id)||nativeKantoEvolutionPlan(member.id)||kanto151SlotPlan(member.id)||
  // The native client has no per-species role plan for this Gen V family.
  // Keep the approved four-slot kit and permit its EXISTING signatures to
  // be auto-equipped only after their legal level; never change other forms.
  (['ponyta','rapidash'].includes(member.id)?[null,null,null,null]:null);
 if(plan){
  const defaults=defaultLoadout(member);
  // Legacy saves and new level-ups get characteristic skills just once.
  // After automatic unlock the player may change HAB 2/HAB 3 freely.
  const fresh=member.moves?.length!==4||member.movePlanSpecies!==member.id;
  const chosen=fresh?[...defaults]:defaults.map((id,i)=>
   member.moves[i]&&valid.has(member.moves[i])?member.moves[i]:id);
  const seen=new Set(member.torre2CharacteristicSeen||[]);
  let upgraded=false;
  for(const [slot,id] of CHARACTERISTIC_KANTO_ROLES[member.id]||[]){
   // The first three buttons are explicitly safe Lv5 training moves.
   // Real characteristic skills take over only in normal progression.
   if((member.progression?.level??5)<KANTO_INTRO.tutorialUntil)continue;
   if(!valid.has(id))continue; // not learned yet or no taught TM
   // A signature auto-upgrade must never save a charged-ULT-only attack
   // inside HAB2/HAB3. It can be offered for the E slot independently.
   if(campaignMoveSlotReason(member,slot,available.find(m=>m.id===id)))continue;
   if(chosen.includes(id)){seen.add(id);continue}
   if(fresh||!seen.has(id)){
    chosen[slot]=id;seen.add(id);upgraded=true;
   }
  }
  if(seen.size)member.torre2CharacteristicSeen=[...seen];
  // Persist even when the unlocked signature came from a fallback for an
  // invalid legacy slot, rather than from the explicit auto-upgrade branch.
  // Legacy saves can hold forbidden old role IDs; normalize the battle
  // read-only, without overwriting the persistent four saved selections.
  // Only a genuine newly unlocked characteristic move is auto-persisted.
  if(!fresh&&upgraded){
   member.moves=[...chosen];
   member.movePlanSpecies=member.id;
  }
  return uniqueCampaignSlots(chosen,available,member);
 }
 const chosen=member.moves?.length===4&&member.moves.every(id=>valid.has(id))?
  member.moves:defaultLoadout(member);
 return uniqueCampaignSlots(chosen.filter(id=>valid.has(id)).slice(0,4),available,member).filter(Boolean);
}
export function equipMove(member,slot,moveId){
 if(!Number.isInteger(slot)||slot<0||slot>=4)return false;
 // Even manual editor equips cannot activate the ULT before Lv8.
 if(slot===3&&member.id!=='mewtwo'&&(member.progression?.level??5)<KANTO_INTRO.ultAt)return false;
 const pool=availableMoves(member);
 const picked=pool.find(m=>m.id===moveId);
 if(!picked)return false;
 const level=member.progression?.level??5;
 // Early editor and combat must agree: full-power unlocked attacks become
 // selectable after Lv8, while the early ULT stays power capped through 12.
 if(member.id!=='mewtwo'&&level<=8&&!picked.torre2IntroPractice)return false;
 if(member.id!=='mewtwo'&&level<KANTO_INTRO.tutorialUntil&&
    slot===3&&!picked.torre2IntroPractice)return false;
 if(campaignMoveSlotReason(member,slot,picked))return false;
 const early=earlyKantoSlotPlan(member.id)||nativeKantoEvolutionPlan(member.id)||kanto151SlotPlan(member.id);
 // Kanto-only roles: weak ATK and dedicated energy-gated ultimate.
 // A learned native move can replace the fixed ATK from Lv9 onward.
 // The first eight levels retain the approved weak onboarding controls.
 // ATK remains a low-power basic throughout the campaign. Previously this
 // was only enforced indirectly when Wing Attack occupied another slot;
 // selecting a different ULT made the stronger attack equipable in ATK.
 if(early&&slot===0&&!picked.torre2IntroPractice&&
    (Number(picked.dano)>9||
     (canonicalMoveKey(early[3])!==canonicalMoveKey(early[0])&&
      picked.id===canonicalMoveKey(early[3]))))
  return false;
 if(early&&level<=KANTO_INTRO.ultAt&&slot===0&&
    moveId!==canonicalMoveKey(early[0])&&
    picked.torre2IntroSlot!=='lmb')return false;
 // The early ULT is power-capped until Lv12. After that the player may
 // freely choose any legally unlocked technique for the energy-gated E slot.
 if(early&&level<KANTO_INTRO.tutorialUntil&&slot===3&&
    moveId!==canonicalMoveKey(early[3])&&
    picked.torre2IntroSlot!=='e')return false;
 const chosen=selectedMoves(member);
 if(chosen.some((id,i)=>id===moveId&&i!==slot))return false;
 // A newly learned native technique may replace its weak tutorial preview
 // even when the player chooses a DIFFERENT HAB slot. The preview and native
 // entries have different IDs but are the same move: silently keeping both
 // creates two identical buttons. Rehome only the obsolete weak preview to
 // another already-unlocked, distinct move; never replace a genuine manual
 // selection or equip an unlearned move. E is a separate meter-gated action.
 if(slot<3){
  const technique=m=>canonicalMoveKey(m?.torre2IntroSource||m?.nombre);
  const key=technique(picked);
  const conflicts=chosen.slice(0,3).flatMap((id,i)=>
   i!==slot&&technique(pool.find(m=>m.id===id))===key?[i]:[]);
  if(conflicts.length){
   if(conflicts.length!==1||picked.torre2IntroPractice)return false;
   const index=conflicts[0];
   const obsolete=pool.find(m=>m.id===chosen[index]);
   if(!obsolete?.torre2IntroPractice)return false;
   const taken=new Set(chosen.slice(0,3).flatMap((id,i)=>
    i===slot||i===index?[]:[technique(pool.find(m=>m.id===id))]));
   taken.add(key);
   const alternative=pool.filter(m=>m?.forma&&m.id!==picked.id&&
    m.torre2IntroSlot!=='e'&&
    (!m.torre2IntroSlot||m.torre2IntroSlot===SLOTS[index])&&
    Number(m.dano)>0&&(index!==0||Number(m.dano)<=12)&&
    !taken.has(technique(m))&&!campaignMoveSlotReason(member,index,m))
    .sort((a,b)=>Number(Boolean(a.torre2IntroPractice))-
     Number(Boolean(b.torre2IntroPractice))||Number(a.dano)-Number(b.dano))[0];
   if(!alternative)return false;
   chosen[index]=alternative.id;
  }
 }
 if(early){chosen[slot]=moveId;member.moves=chosen;member.movePlanSpecies=member.id;return true;}
 while(chosen.length<4)chosen.push(pool[chosen.length]?.id);
 chosen[slot]=moveId;member.moves=chosen;
 // Native Kanto starters without a curated role plan still need this
 // marker: otherwise the Lv5-12 safe-loadout migration mistakes a same-
 // species manual selection for a pre-evolution legacy moveset.
 member.movePlanSpecies=member.id;
 return true;
}
// Only the campaign battle copy of Leech Seed is adjusted, never the
// original Poké Arena 2D attack, approved effect or Arena/VS modes.
// Native runtime ticks each second: before 3 × 6 × 1.5 = up to 27 HP;
// after 2 × 5 × 1 = up to 10 HP. Healing cannot exceed drained HP.
export const KANTO_CAMPAIGN_LEECH_SEED=Object.freeze({dps:2,dur:5,cura:1});
export function balanceCampaignLeechSeed(move){
 if(!move?.drenaje||canonicalMoveKey(move.torre2IntroSource||move.nombre)!=='leech-seed')
  return move;
 const drain=move.drenaje;
 return {...move,drenaje:{...drain,
  dps:Math.max(0,Math.min(KANTO_CAMPAIGN_LEECH_SEED.dps,Number(drain.dps)||0)),
  dur:Math.max(0,Math.min(KANTO_CAMPAIGN_LEECH_SEED.dur,Number(drain.dur)||0)),
  cura:Math.max(0,Math.min(KANTO_CAMPAIGN_LEECH_SEED.cura,Number(drain.cura)||0))}};
}
// Campaign-only cooldown override: only Supersonic and Hypnosis use 15s.
// All other moves keep their previous cooldown; native Arena/VS values are untouched.
export const KANTO_CAMPAIGN_QUICK_COOLDOWNS=Object.freeze({
 'charge-beam':1.5,
 sleep:15,
 'sleep-powder':15,
 supersonic:15,
 'confuse-ray':15,
 'seismic-toss':4,
 'egg-bomb':4,
 hex:6.5,
 discharge:4,
 thunderbolt:2,
 // Owner request 2026-11-21, campaign only (Arena/VS keep native values).
 gust:1.2,
 hypnosis:15,
 'cross-poison':5,
 // Owner request 2026-12-12: Surf was too fast; 5s in campaign (Arena, gyms and
 // League get the same 5s through the published native roster patch).
 surf:5,
 // Owner request 2026-12-12: Perish Song and Stone Edge 4s.
 'perish-song':4,
 'stone-edge':4
});
export function balanceCampaignQuickCooldown(move){
 // Lv8 practice ULTs keep their >=8s cooldown. Only Gust/Thunderbolt
 // normal HAB previews share their campaign cooldown with real moves.
 if(!move)return move;
 const name=canonicalMoveKey(move.torre2IntroSource||move.nombre);
 if(move.torre2IntroPractice&&
   (move.torre2IntroSlot==='e'||!['gust','thunderbolt'].includes(name)))
  return move;
 const cd=KANTO_CAMPAIGN_QUICK_COOLDOWNS[name];
 return Number.isFinite(cd)?{...move,cd}:move;
}
export function resolveLoadout(member){
 const pool=availableMoves(member),dict=new Map(pool.map(h=>[h.id,h]));
 const out={};
 selectedMoves(member).forEach((id,i)=>{
  const attack=dict.get(id);
  if(attack)out[SLOTS[i]]={...attack,pendiente:false,
   ulti:i===3};
 });
 // The early meter-gated finisher may reuse an approved weak attack's
 // renderer, but it is a distinct battle action. Keep the real move name
 // and label ONLY the E action as ULT, not as a fabricated "Treino" attack.
 // This also prevents two identical visible names in Caterpie's four slots.
 if(out.e?.torre2IntroPractice&&!String(out.e.nombre).startsWith('ULT · '))
  out.e={...out.e,nombre:'ULT · '+out.e.nombre};
 // ESP is resolved AFTER the Lv5/Lv8 overlay so it cannot duplicate an
 // equipped attack. The original Arena/VS and 4 campaign attack slots stay intact.
 // A later-stage signature preview must not impersonate the stage's
 // canonical E move while that actual move is still locked (e.g. Gloom
 // Lv21 cannot borrow its future Solar Beam as a tutorial ULT).
 const plan=earlyKantoSlotPlan(member.id)||nativeKantoEvolutionPlan(member.id)||
  kanto151SlotPlan(member.id);
 const plannedE=canonicalMoveKey(plan?.[3]);
 // Keep an explicitly equipped capped E preview in battle. An evolved
 // species with no level-up claim to its future finisher (Gloom/Solar Beam)
 // still cannot borrow that locked move as an automatic default.
 const earnedSignature=plannedE&&frlgUnlockLevel(member.id,plannedE)!==null;
 const customFireBlast=plannedE==='fire-blast'&&fireBlastAtLevel(member.id)!==null;
 const explicitE=member.movePlanSpecies===member.id&&
  member.moves?.[3]===out.e?.id;
 // TM38 Fire Blast is a Lv50 campaign unlock, not an early ULT.
 // Excluding Flamethrower from E must not expose Arcanine's (or another
 // evolved species') future Fire Blast as an unearned Lv8 practice.
 // Keep Vulpix's specifically approved Lv8 preview as the sole exception.
 const prematureFireBlast=customFireBlast&&plannedE==='fire-blast'&&
  thematicPreview(member.id)!=='fire-blast'&&!dict.has(plannedE);
 const blockedSignature=(member.progression?.level??5)>=KANTO_INTRO.tutorialUntil&&
  plannedE&&!dict.has(plannedE)&&
  ((!earnedSignature&&!customFireBlast)||prematureFireBlast)&&!explicitE?
  plannedE:null;
 const battle=resolveKantoIntro(member,out,{library:TEST_LIBRARY,canonical:canonicalMoveKey,
  earlyLevels:EARLY_KANTO_LEARNSETS[member.id],
  levelUp:FRLG_LEVEL_UP[member.id]||{},unlockLevel:frlgUnlockLevel,
  verifiedTables:[FRLG_LEVEL_UP,GEN4_HGSS_KANTO_LEVEL_UP,
   GEN5_B2W2_KANTO_LEVEL_UP,GEN7_LETSGO_LEVEL_UP,
   EARLY_KANTO_LEARNSETS,GEN5_KANTO_LEVEL_UP],
  verifiedParents:KANTO_LEVEL_EVOLUTIONS,
  speciesTypes:KANTO_TYPES.get(member.id)||[],blockedSignature,
  preferredSignature:thematicPreview(member.id)});
 // The early overlay can inject Leech Seed after selectedMoves. Balance
 // FINAL campaign battle slots including practice, evolution and saved kits.
 for(const slot of SLOTS)if(battle[slot])
  battle[slot]=optimizeCampaignFireBlastVfx(
   balanceCampaignQuickCooldown(balanceCampaignLeechSeed(battle[slot])));
 const found=buscar(member.id),native=found?.def?.torre2ArenaAdded===true?null:
  (etapaDe(found.def,found.etapa)?.kit?.esp||found?.def?.kit?.esp);
 battle.esp=campaignNativeDodge(member.id,battle,CAMPAIGN_NATIVE_DODGES,native);
 return battle;
}
export function pokemonStats(member){
 const {def,etapa}=buscar(member.id);
 const stage=etapaDe(def,etapa);
 const level=member.progression.level;
 const hp=Math.round((stage.hp??def.hp??70)*(1+level/95));
 return {name:stage.nombre||def.nombre,types:stage.tipos||def.tipos,
  role:stage.rol||def.rol,level,hp,attack:Math.round((stage.atk??def.atk??1)*100),
  defense:Math.round((stage.def??def.def??1)*100),speed:Math.round(stage.vel??def.vel??100),
  xp:member.progression.experience,stage:etapa};
}
