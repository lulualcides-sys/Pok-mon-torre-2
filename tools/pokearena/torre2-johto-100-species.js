/* Johto 0152–0251. Offline/solo modes only; no Kanto campaign save or
 * evolutions changed. Real FRLG learned moves only, each one intersected with
 * an ALREADY INSTALLED P2/approved Torre2 ability and real cast renderer.
 * ATK=LMB, HAB2=RMB, HAB3=Q, ULT=E, ESP remains native simple dash.
 */
import {JOHTO_100_ROWS} from "./johto-100-data.js";
import {nativeAttacks} from "./early-kanto-species.js";
import {JOHTO_18} from "./johto-lab-catalog.js";
import {BATCH24_MOVES} from "./batch24/catalog.js";
import {TORRE2_WOBBUFFET_MOVES} from "./wobbuffet-native.js";
import {attachMagmortarEvolution} from "./magmar-family.js";
import {GEN4_HGSS_JOHTO_LEVEL_UP,GEN5_B2W2_JOHTO_LEVEL_UP,
 GEN4_HGSS_JOHTO_TM,GEN5_B2W2_JOHTO_TM} from "./gen45-johto-learnsets.js";
const canon=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
 .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const byNumber=new Map(JOHTO_100_ROWS.map(p=>[p[0],p]));
const descendants=new Map();
for(const p of JOHTO_100_ROWS){
 const parent=p[9];
 if(!parent||!byNumber.has(parent))continue;
 if(!descendants.has(parent))descendants.set(parent,[]);
 descendants.get(parent).push(p[0]);
}
function lineage(number,seen=new Set()){
 if(seen.has(number))return[];
 seen.add(number);
 return (descendants.get(number)||[]).flatMap(num=>[byNumber.get(num),...lineage(num,seen)]);
}
const num=n=>String(n).padStart(4,"0");
const simpleDash=Object.freeze({
 nombre:"Dodge",forma:"dash",tipo:"NORMAL",dano:0,dist:95,
 dur:.20,cd:4.2,anim:"Walk"
});
const actualStats=p=>({
 hp:Math.round(40+p[3]*.63),
 vel:Math.round(58+p[8]*.66),
 atk:Math.round((p[4]+p[6])/2)/85,
 def:Math.round((p[5]+p[7])/2)/82,
 regen:4
});
const magnitude=m=>Number.isFinite(m.dano)?m.dano:0;
/* Signature choices only for Torre2-added Johto species. The original P2
 * battle roster, all original moves and approved VFX are never rewritten.
 * A final evolution must not inherit a baby Pokémon's entire four-move kit.
 */
export const JOHTO_EVOLUTION_KIT_PLAN=Object.freeze({
 cyndaquil:{core:['tackle','ember','smokescreen'],ult:'flame-wheel',
  exclude:['overheat','fire-blast','flamethrower','eruption','lava-plume']},
 quilava:{core:['quick-attack','ember','flame-wheel'],ult:'flamethrower',
  exclude:['overheat','fire-blast','eruption']},
 typhlosion:{core:['flame-wheel','flamethrower','lava-plume'],ult:'overheat'},
 // Only for NEW Umbreon, never replace a native P2 fighter.
 // Gen IV HGSS TM79 Dark Pulse has an already-approved executable VFX.
 umbreon:{core:['quick-attack','shadow-ball','dig'],ult:'dark-pulse',
  exclude:['hyper-beam','solar-beam']},
 larvitar:{core:['bite','sandstorm','rock-slide'],ult:'thrash',
  exclude:['earthquake','stone-edge','crunch','fire-blast']},
 pupitar:{core:['bite','rock-slide','crunch'],ult:'earthquake',
  exclude:['stone-edge','fire-blast']},
 tyranitar:{core:['fire-fang','crunch','earthquake'],ult:'stone-edge'},
 magby:{core:['ember','smog','fire-spin'],ult:'fire-punch',
  exclude:['overheat','fire-blast','flamethrower','lava-plume']},
 // Togepi's first four legal FRLG moves are largely non-damaging. Give its
 // playable Arena kit real installed attacks before utility skills.
 // Metronome is retained only if the existing executable renderer is present.
 togepi:{core:['hidden-power','double-edge','metronome'],ult:'psychic'},
 togetic:{core:['aerial-ace','fly','hidden-power'],ult:'psychic'},
 // Evolution-final exclusive signatures cannot land on an intermediate ULT.
 feraligatr:{core:['water-gun','aqua-tail','waterfall'],ult:'hydro-pump'}
});
// Authoritative skill source: a move is eligible ONLY when it is already
// installed and executable. No new visual effects, names or placeholders.
const executable=m=>Boolean(m?.nombre&&m?.forma&&
 !m.pendiente&&!m.torre2Unavailable&&!m.torre2RequiresTM&&
 !["dash","evolucionar","megaevolucionar","renacer"].includes(m.forma));
export const JOHTO_ATTACK_SLOTS=Object.freeze([
 ["lmb","ATK"],["rmb","HAB 2"],["q","HAB 3"],["e","ULT"]
]);
export const JOHTO_100=Object.freeze(JOHTO_100_ROWS.map(p=>Object.freeze({
 dex:num(p[0]),num:p[0],id:p[1],tipos:Object.freeze([...p[2]]),
 hp:p[3],atk:p[4],def:p[5],spa:p[6],spd:p[7],speed:p[8],
 parent:p[9],legalCount:p[10].length
})));
export function johtoMoveLibrary(original){
 const m=nativeAttacks(original),out=new Map();
 for(const [name,move] of m){
  const key=canon(name);
  if(key&&executable(move)&&!out.has(key))out.set(key,move);
 }
 // Original P2 kit moves take precedence when available.
 // Add this existing Torre 2 VFX to the legal Johto MOVE LIBRARY only,
 // not to any native fighter. The Gen IV HGSS compatibility filter below
 // decides whether a newly added species may equip it.
 const approvedDarkPulse=BATCH24_MOVES.find(m=>m.id==="dark-pulse"&&m.approved===true);
 if(executable(approvedDarkPulse)&&!out.has("dark-pulse"))
  out.set("dark-pulse",approvedDarkPulse);
 // Hidden Power (#201 Unown) already has an approved Johto renderer.
 // Expose it to newly added Johto kits only; never change native P2 kits.
 const hidden=JOHTO_18.find(m=>m.id==="hidden-power");
 if(executable(hidden)&&!out.has("hidden-power"))out.set("hidden-power",hidden);
 // Three new, real executable forms, restricted to newly added Wobbuffet.
 // Preserve all native Poké Arena 2D species and their original abilities.
 for(const move of TORRE2_WOBBUFFET_MOVES)out.set(move.id,move);
 return out;
}
export function selectJohto100Moves(p,library){
 if(p[1]==="wobbuffet"){
  // All four HGSS level-1 skills, with no invented offensive substitutes.
  return ["counter","mirror-coat","safeguard","destiny-bond"]
   .map(id=>({id,level:1,source:"GEN4-HGSS-LEVEL",move:library.get(id)}))
   .filter(x=>executable(x.move));
 }
 // In FRLG Smeargle learns only Sketch. A Sketch-derived move may be any
 // legal target ability. In the offline Arena this is an explicit DEMO kit,
 // not fake level-up data, and it is never applied to native P2 species.
 if(p[1]==="smeargle"){
  // Copy only installed battle moves (Sketch may copy Revenge/Mirror Coat).
  return ["tackle","counter","revenge","mirror-coat",
   "quick-attack","swift","body-slam","bite","ember","water-gun"]
   .map(id=>({id,level:-2,move:library.get(id),sketched:true}))
   .filter(x=>executable(x.move)&&!x.move.torre2WobbuffetOnly);
 }
 // FRLG natural/TM plus independently verified Gen IV HGSS and
 // Gen V B2W2 species-legal attacks, intersected with actual P2 library.
 const learned=new Map();
 const addLegal=(id,level,source)=>{
  const key=canon(id),prior=learned.get(key),move=library.get(key);
  if(!key||!executable(move)||move.torre2WobbuffetOnly)return;
  const x={id:key,level,move,source};
  if(!prior||(prior.level<0&&level>=0))learned.set(key,x);
 };
 for(const [id,level] of p[10])
  addLegal(id,level,level>=0?"FRLG-LEVEL":"FRLG-TM");
 for(const [id,level] of Object.entries(GEN4_HGSS_JOHTO_LEVEL_UP[p[1]]||{}))
  addLegal(id,level,"GEN4-HGSS-LEVEL");
 for(const [id,level] of Object.entries(GEN5_B2W2_JOHTO_LEVEL_UP[p[1]]||{}))
  addLegal(id,level,"GEN5-B2W2-LEVEL");
 for(const id of Object.keys(GEN4_HGSS_JOHTO_TM[p[1]]||{}))
  addLegal(id,-1,"GEN4-HGSS-TM");
 for(const id of Object.keys(GEN5_B2W2_JOHTO_TM[p[1]]||{}))
  addLegal(id,-1,"GEN5-B2W2-TM");
 const legal=[...learned.values()].filter(x=>executable(x.move)&&
  !["snore","hyper-beam"].includes(canon(x.id))&&
  !(canon(x.id)==="solar-beam"&&!p[2].includes("GRASS")));
 const distinct=[...new Map(legal.map(x=>[canon(x.id),x])).values()];
 const plan=JOHTO_EVOLUTION_KIT_PLAN[p[1]];
 const blocked=new Set(plan?.exclude||[]);
 const choices=distinct.filter(x=>!blocked.has(canon(x.id)));
 const preferredUltimate=choices.find(x=>canon(x.id)===plan?.ult&&magnitude(x.move)>0);
 const damage=x=>magnitude(x.move);
 const offensive=choices.filter(x=>damage(x)>0);
 const isTyped=x=>p[2].includes(x.move.tipo);
 const isNatural=x=>x.level>=0;
 const byEarly=(a,b)=>a.level-b.level||damage(a)-damage(b);
 const byStrong=(a,b)=>
  Number(isTyped(b))-Number(isTyped(a))||
  damage(b)-damage(a)||
  Number(isNatural(b))-Number(isNatural(a));
 const moves=[],used=new Set();
 const add=x=>{
  const key=canon(x?.id);
  if(!key||used.has(key))return false;
  moves.push(x);used.add(key);return true;
 };
 // Reserve the strongest compatible type/signature attack for ULT
 // BEFORE allocating HAB 2/3; do not let a generic TM win by raw damage.
 // Pokémon with one attack (e.g. Unown) keep their actual ATK.
 const ultimate=preferredUltimate||(offensive.length>=2?[...offensive].sort(byStrong)[0]:null);
 const others=choices.filter(x=>x!==ultimate);
 const lowerOffense=others.filter(x=>damage(x)>0);
 const natural=lowerOffense.filter(isNatural);
 const first=[...natural].sort(byEarly)[0]||
  [...lowerOffense].sort((a,b)=>damage(a)-damage(b))[0]||others[0];
 for(const desired of plan?.core||[]){
  const m=others.find(x=>canon(x.id)===desired);
  if(m&&moves.length<3)add(m);
 }
 if(!moves.length)add(first);
 const byProgress=[...natural].sort(byEarly);
 const typeAttacks=[...lowerOffense].filter(isTyped).sort(byEarly);
 const otherAttacks=[...lowerOffense].sort((a,b)=>damage(a)-damage(b));
 for(const choice of [...byProgress.filter(isTyped),...byProgress,
  ...typeAttacks,...otherAttacks,...others.filter(isTyped),...others])
  if(moves.length<3)add(choice);
 if(ultimate)add(ultimate);

 return moves.slice(0,4);
}
export function johto100Kit(p,library){
 const moves=selectJohto100Moves(p,library);
 const kit={esp:{...simpleDash}},slots=["lmb","rmb","q","e"];
 moves.forEach((m,i)=>{
  // The sole provider is the already installed, executable move library.
  // Missing skill? Leave the slot empty rather than create a fake fallback.
  if(!executable(m.move)||library.get(canon(m.id))!==m.move)return;
  kit[slots[i]]={...m.move,pendiente:false,
  torre2JohtoLegal:m.sketched?"GEN5-SKETCH-DEMO":m.source,
  torre2JohtoMoveLevel:m.level,
  ...(p[1]==="unown"&&m.id==="hidden-power"?
    {torre2JohtoSpecialUnown:true}:{}),
  ...(i===3?{ulti:true}:{})};
 });
 return kit;
}
// The Kanto Scyther #0123 is an ADDITIVE Torre 2 species; original Poké
// Arena fighters are never modified. Scizor #0212 already owns its approved
// Johto/Gen-II battle kit and licensed PMD artwork. Reuse that exact stage.
export function bridgeAddedScytherToScizor(original,added){
 const parent=original.find(p=>p.id==='scyther'&&
  p.torre2Kanto151===true&&p.torre2ArenaAdded===true&&Number(p.dex)===123);
 const child=added.find(p=>p.id==='scizor'&&
  p.torre2Johto100===true&&p.torre2ArenaAdded===true&&Number(p.dex)===212);
 if(!parent||!child)return false;
 const stages=parent.evoluciones||[];
 if(stages.some(e=>Number(e.dex)===212))return false;
 // A changed upstream Scyther evolution tree must be inspected explicitly.
 if(stages.length!==0)return false;
 if(!child.kit?.lmb?.forma||!child.kit?.e?.forma||
    !child.hp||!child.vel||!child.atk||!child.def)return false;
 parent.evoluciones=[...stages,{
  dex:child.dex,nombre:child.nombre,tipos:[...child.tipos],
  hp:child.hp,vel:child.vel,atk:child.atk,def:child.def,regen:child.regen,
  kit:structuredClone(child.kit)
 }];
 return true;
}

// Owner 2026-12-12: Poliwhirl can become Politoed (#0186) in the Arena/League.
// Uses the NATIVE branch mechanism (`ramas`): the branch is chosen by where the
// fighter dealt its damage while still a Poliwag (far = first branch, close =
// second). Poliwag -> Poliwhirl -> Politoed (ranged) / Poliwrath (melee).
// Only the Torre 2 copy of Poliwag is changed; original P2 forms stay read-only.
export function bridgeAddedPoliwagToPolitoed(original,added){
 const root=original.find(p=>p.id==='poliwag'&&
  p.torre2ArenaAdded===true&&Number(p.dex)===60);
 const child=added.find(p=>p.id==='politoed'&&
  p.torre2Johto100===true&&p.torre2ArenaAdded===true&&Number(p.dex)===186);
 if(!root||!child)return false;
 const stages=root.evoluciones||[];
 if(root.ramas||stages.length!==2||Number(stages[0]?.dex)!==61||Number(stages[1]?.dex)!==62)return false;
 if(!child.kit?.lmb?.forma||!child.hp||!child.vel||!child.atk||!child.def)return false;
 const politoed={dex:child.dex,nombre:child.nombre,tipos:[...child.tipos],
  hp:child.hp,vel:child.vel,atk:child.atk,def:child.def,regen:child.regen,
  kit:structuredClone(child.kit)};
 root.evoluciones=[structuredClone(stages[0]),politoed,structuredClone(stages[0]),stages[1]];
 root.ramas=[[0,1],[2,3]];
 return true;
}

export function addAllJohtoSpecies(original){
 const library=johtoMoveLibrary(original);
 // The native P2 roster contains both root species and evolution stages
 // nested in evoluciones (sometimes with a Mega form). Protect ALL of them,
 // not merely original[].id, and do not create duplicate re-kitted stages.
 const nativeNames=new Set(),nativeDex=new Set();
 const register=form=>{
  if(!form)return;
  for(const name of [form.id,form.nombre]){
   const key=canon(name);if(key)nativeNames.add(key);
  }
  const n=Number(form.dex);
  if(Number.isInteger(n)&&n>0)nativeDex.add(n);
 };
 for(const p of original){
  register(p);register(p.mega);
  for(const stage of p.evoluciones||[]){register(stage);register(stage.mega)}
 }
 const result=[];
 for(const p of JOHTO_100_ROWS){
  // Native P2 originals (including evolutions, megas and empty Ho-Oh) are
  // NEVER mutated, completed or re-slotted. Only genuinely new species
  // receive FRLG-compatible Torre 2 kits; Arena and Pokédex share native truth.
  if(nativeNames.has(canon(p[1]))||nativeDex.has(p[0])) continue;
  const kit=johto100Kit(p,library);
  const sub=lineage(p[0]);
  // A Gen-II baby can evolve into a native P2 Kanto Pokémon whose National
  // Dex number is outside 152–251. Clone only the stage descriptor into the
  // new baby's private evolution list; never mutate the native P2 original.
  // Magby #240 -> Magmar #126, then Magmortar #467 only when an installed
  // stage exists. Do not fabricate missing moves or visuals.
  const bridge=[];
  // Tyrogue #0236 branches to ONE of the real Hitmonchan/Hitmonlee/
  // Hitmontop forms. The Kanto originals have already been installed; copy
  // their battle descriptors into this new Johto baby's private family.
  // The existing Johto lineage adds Hitmontop #0237 below. Random selection
  // belongs to the fighter in arena-move-policy, never this shared roster.
  if(p[1]==="tyrogue"){
   for(const id of ["hitmonchan","hitmonlee"]){
    const root=original.find(q=>canon(q.id)===id||canon(q.nombre)===id);
    const nested=original.flatMap(q=>q.evoluciones||[])
     .find(q=>canon(q.nombre)===id);
    const installed=root||nested;
    // Partial roster/unit fixtures may omit Kanto families. Do not invent
    // battle move renderers; the built-client gate requires all three forms.
    if(!installed?.kit||!installed.dex)continue;
    bridge.push({dex:String(installed.dex).padStart(4,"0"),
     nombre:id.toUpperCase(),tipos:[...installed.tipos],
     hp:installed.hp,vel:installed.vel,atk:installed.atk,
     def:installed.def,regen:installed.regen,kit:installed.kit});
   }
  }
  if(p[1]==="magby"){
   const magmar=original.find(q=>canon(q.id)==="magmar"||
    canon(q.nombre)==="magmar");
   if(magmar){
    bridge.push({dex:String(magmar.dex),nombre:"MAGMAR",
     tipos:[...magmar.tipos],hp:magmar.hp,vel:magmar.vel,
     atk:magmar.atk,def:magmar.def,regen:magmar.regen,
     kit:magmar.kit});
    for(const e of magmar.evoluciones||[])
     if(Number(e.dex)===467)bridge.push({...e});
   }
  }
  result.push({
   id:p[1],dex:num(p[0]),nombre:p[1].toUpperCase(),
   torre2Johto100:true,torre2ArenaAdded:true,torre2ArenaRegion:"JOHTO",
   torre2JohtoLegalMoves:p[10].length,
   torre2JohtoFilledSlots:["lmb","rmb","q","e"].filter(slot=>kit[slot]).length,
   tipos:[...p[2]],// The original Phaser ROLES table accepts FISICO/MIXTO, not
   // CUERPO_A_CUERPO. Preserve native role matrix without modifying P2.
   rol:["FIGHTING","GROUND","ROCK"].includes(p[2][0])?
    "FISICO":"MIXTO",
   lema:"JOHTO / GEN II",...actualStats(p),ia:{rango:115},kit,
   evoluciones:[...bridge,...sub.map(q=>({
    dex:num(q[0]),nombre:q[1].toUpperCase(),
    tipos:[...q[2]],...actualStats(q),
    kit:johto100Kit(q,library)
   }))]
  });
 }
 // Bind Scyther to the already-installed Scizor, but ONLY for the added
 // Kanto copy (original P2 roots and Mega forms are read-only).
 bridgeAddedScytherToScizor(original,result);
 bridgeAddedPoliwagToPolitoed(original,result);
 // The newer native ROSTER builder skips the later explicit Magmortar hook.
 // Attach it after the complete Johto roster is built so the existing legal
 // FIRE skill providers are present. The operation is idempotent and mutates
 // only Magmar added by Torre 2; original P2 forms remain immutable.
 attachMagmortarEvolution([...original,...result]);
 // The final Magmortar stage is installed only after the move library and
 // Johto roots have been assembled. Extend Magby's private evolution chain
 // with that stage; never modify the original P2 Magmar or other species.
 const magby=result.find(p=>p.id==="magby");
 const magmar=original.find(p=>p.id==="magmar");
 const magmortar=(magmar?.evoluciones||[]).find(e=>Number(e.dex)===467);
 if(magby?.evoluciones?.some(e=>Number(e.dex)===126)&&magmortar&&
    !magby.evoluciones.some(e=>Number(e.dex)===467)){
  magby.evoluciones.push({...magmortar});
 }
 return result;
}
