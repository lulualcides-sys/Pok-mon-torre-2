/* Pokémon Torre 2 — expanded Pokédex and museum (owner list 2, item 14).
 * Pure rules, no Phaser/DOM: habitat filter, move sheet and completion goals
 * per campaign region. Read-only: it never changes saves, kits or moves.
 */
const list=v=>Array.isArray(v)?v:[];
// Habitats are an estimate from the species' types (the game has no habitat
// table): the filter groups look-alike places, it does not claim an official value.
export const HABITATS=Object.freeze(['campo','floresta','agua','montanha','ceu','vulcao','gelo','pantano','cidade','mistico']);
export const HABITAT_LABEL=Object.freeze({campo:'Campo',floresta:'Floresta',agua:'Água',montanha:'Montanha',
 ceu:'Céu',vulcao:'Vulcão',gelo:'Gelo',pantano:'Pântano',cidade:'Usinas',mistico:'Místico'});
const BY_TYPE=Object.freeze({NORMAL:'campo',GRASS:'floresta',BUG:'floresta',WATER:'agua',ROCK:'montanha',GROUND:'montanha',
 STEEL:'montanha',FIGHTING:'montanha',FLYING:'ceu',FIRE:'vulcao',ICE:'gelo',POISON:'pantano',ELECTRIC:'cidade',
 GHOST:'mistico',PSYCHIC:'mistico',DRAGON:'mistico',FAIRY:'mistico'});
export function habitatOf(types){
 const t=list(types).map(x=>String(x).toUpperCase());
 if(!t.length)return null;
 if(t[0]==='NORMAL'&&t[1]==='FLYING')return 'ceu';
 return BY_TYPE[t[0]]||BY_TYPE[t[1]]||null;
}
export function filterByHabitat(rows,habitat,typesOf){
 const all=list(rows);
 return habitat?all.filter(r=>habitatOf(typesOf(r.id))===habitat):all;
}
// Move sheet: level-up moves (with the level they unlock) and machine moves.
// A level move counts as learned when the best owned Pokémon reached its level;
// a machine move when that Pokémon already holds it.
export function moveSheetRows({levelMoves=[],machines=[],bestLevel=0,taught=[]}){
 const got=new Set(list(taught));
 const lv=list(levelMoves).map(({name,level})=>({name,level,source:'level',learned:bestLevel>0&&bestLevel>=level}))
  .sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
 const tm=list(machines).map(name=>({name,level:null,source:'machine',learned:got.has(name)}))
  .sort((a,b)=>a.name.localeCompare(b.name));
 return [...lv,...tm];
}
export const niceMove=name=>String(name||'').replace(/-/g,' ').replace(/(^|\s)\S/g,c=>c.toUpperCase());
// Completion goals per region (campaign city): species found in its tall grass.
export function regionGoals(speciesByStage,caught,cityOf=s=>'Região '+s){
 const have=new Set(list([...caught]));
 return Object.keys(speciesByStage).map(Number).sort((a,b)=>a-b).map(stage=>{
  const ids=[...new Set(list(speciesByStage[stage]))];
  const done=ids.filter(id=>have.has(id)).length;
  return {stage,city:cityOf(stage),total:ids.length,caught:done,complete:ids.length>0&&done===ids.length};
 });
}
export const DEX_TIERS=Object.freeze([[50,'BRONZE'],[100,'PRATA'],[151,'OURO']]);
export function dexTier(count){
 let t=null;for(const [n,name] of DEX_TIERS)if(count>=n)t=name;
 return t;
}
export function nextDexTier(count){
 const n=DEX_TIERS.find(([n])=>count<n);return n?{need:n[0]-count,name:n[1]}:null;
}
