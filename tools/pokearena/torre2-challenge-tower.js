/* Pokémon Torre 2 — Torre de desafios (owner list 2026-11-20, item 14;
 * reworked 2026-12-13 after the Battle Tower / Battle Frontier format).
 * Pure rules (no Phaser). Floors come in ROOMS of 7 battles. Winning a floor
 * gives a short rest (+25% HP to those still standing); clearing a room (the
 * 7th floor, a room boss) fully restores and revives the team, pays the room
 * reward and 3 extra Battle Points. Every 3rd room (floor 21, 42, ...) is the
 * TOWER TYCOON: a bigger, stronger team and a large BP prize. Battle Points
 * (BP) are kept between runs and spent in the BP shop. Healing OUTSIDE the
 * tower, losing or leaving ends the run; the best streak is kept.
 * A separate battle: it never moves the trainer ladder. Opponents fight with
 * untouched kits (same loadout rules as the campaign).
 */
export const TOWER_SET=7,TOWER_TYCOON_EVERY=21,TOWER_REST_HEAL=25;
export const TOWER_UNLOCK_BADGES=1;
export const TOWER_REWARD_EVERY=TOWER_SET;
// Rewards cycle every 25 floors (5 milestones), money grows with the cycle.
export const TOWER_REWARDS=Object.freeze([
 {money:1500,items:{greatball:3}},
 {money:2500,items:{superpotion:3}},
 {money:3500,items:{ultraball:3}},
 {money:4500,items:{fullheal:3}},
 {money:6000,items:{ultraball:5}}
]);
// Battle Points spent at the tower shop (items already in the game).
export const TOWER_SHOP=Object.freeze([
 {id:'superpotion',name:'Super Potion',qty:5,bp:4},
 {id:'fullheal',name:'Full Heal',qty:3,bp:5},
 {id:'greatball',name:'Great Ball',qty:5,bp:4},
 {id:'ultraball',name:'Ultra Ball',qty:5,bp:8},
 {id:'stardust',name:'Stardust',qty:2,bp:10},
 {id:'pearl',name:'Pearl',qty:1,bp:8},
 {id:'nugget',name:'Nugget',qty:1,bp:20},
 {id:'bigpearl',name:'Big Pearl',qty:1,bp:30},
 {id:'starpiece',name:'Star Piece',qty:1,bp:40}
]);
export const towerBP=s=>Math.max(0,Math.floor(Number(s?.tower?.bp)||0));
export const roomOf=f=>Math.floor((Math.max(1,f)-1)/TOWER_SET)+1;
export const posInRoom=f=>((Math.max(1,f)-1)%TOWER_SET)+1;
export const isTycoon=f=>f>0&&f%TOWER_TYCOON_EVERY===0;
export function bpForFloor(f){return 1+(f%TOWER_SET===0?3:0)+(isTycoon(f)?12:0)}
export function buyTowerItem(s,id){
 const it=TOWER_SHOP.find(x=>x.id===id);if(!it)return {ok:false,reason:'Item indisponível.'};
 const have=towerBP(s);if(have<it.bp)return {ok:false,reason:'BP insuficientes ('+have+'/'+it.bp+').'};
 const inventory={...(s.inventory||{})};inventory[id]=(Number(inventory[id])||0)+it.qty;
 return {ok:true,state:{...s,inventory,tower:{...(s.tower||{}),bp:have-it.bp},lastMessage:it.qty+'× '+it.name+' por '+it.bp+' BP.'}};
}
const list=v=>Array.isArray(v)?v:[];
export const TOWER_ITEM_NAMES=Object.freeze({greatball:'Great Ball',ultraball:'Ultra Ball',superpotion:'Super Potion',fullheal:'Full Heal'});
const LEGENDS=new Set(['articuno','zapdos','moltres','mewtwo','mew','lugia','hooh']);
export function towerStatus(s){
 const badges=list(s?.badges).length;
 if(!s?.champion&&badges<TOWER_UNLOCK_BADGES)return {state:'locked',reason:'Ganhe a 1ª insígnia para entrar.'};
 return {state:'open',reason:''};
}
export function towerRun(s){const t=s?.tower;return t&&t.active?t:null}
export function towerBest(s){return Math.max(0,Number(s?.tower?.best)||0)}
// Sum of the team's HP percentages: if it goes UP between floors the team was
// healed outside the tower, which ends the run.
export function teamHpMark(s){
 return list(s?.team).reduce((a,m)=>a+Math.max(0,Math.min(100,Number(m?.hp??100)||0)),0);
}
// Small deterministic RNG (per run seed and floor).
function rng(seed){let x=(seed>>>0)||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296}}
// pool: species the engine can field (campaign-core supplies it).
// cap: the campaign level cap of the current stage.
export function towerFloor(seed,floor,pool,cap){
 const f=Math.max(1,Math.floor(Number(floor)||1));
 const species=list(pool).filter(id=>!LEGENDS.has(id));
 if(!species.length)return null;
 const r=rng((Number(seed)||1)*7919+f*104729);
 const size=Math.min(3,1+Math.floor((f-1)/4)+(isTycoon(f)?1:0));
 const top=Math.max(5,Math.min(100,(Number(cap)||20)+5));
 const tycoon=isTycoon(f),boss=f%TOWER_SET===0;
 const level=Math.max(5,Math.min(top,(Number(cap)||20)-6+Math.floor(f*.7)+(boss?2:0)+(tycoon?3:0)));
 const team=[];
 while(team.length<size){const id=species[Math.floor(r()*species.length)];if(!team.some(m=>m.id===id))team.push({id,level:Math.min(top,level+team.length)})}
 const classes=['ace','blackbelt','psychic','swimmer','hiker','biker','scientist','gentleman','camper','picnicker','rocker','sailor','lass','channeler'];
 return {floor:f,team,trainer:classes[Math.floor(r()*classes.length)],boss,tycoon,room:roomOf(f),pos:posInRoom(f)};
}
export function towerReward(floor){
 const f=Math.floor(Number(floor)||0);
 if(f<=0||f%TOWER_REWARD_EVERY)return null;
 const k=f/TOWER_REWARD_EVERY-1,cycle=Math.floor(k/TOWER_REWARDS.length),base=TOWER_REWARDS[k%TOWER_REWARDS.length];
 return {money:base.money+cycle*2000,items:{...base.items}};
}
// --- run lifecycle (return new state objects; the caller saves) -------------
export function startTowerRun(s,seed=Date.now()){
 if(s?.leagueRun===true&&!s?.champion)return {ok:false,reason:'Dentro da Liga só dá para seguir para o próximo desafio.'};
 const st=towerStatus(s);if(st.state!=='open')return {ok:false,reason:st.reason};
 const t={active:true,floor:1,seed:Math.floor(Number(seed)||1)%2147483647||1,best:towerBest(s),
  hpMark:teamHpMark(s),token:null,started:Date.now(),bp:towerBP(s)};
 return {ok:true,state:{...s,tower:t}};
}
// Before each floor: a heal since the last floor ends the run.
export function towerCheckHeal(s){
 const t=towerRun(s);if(!t)return {ok:false,reason:'Nenhuma sequência ativa.'};
 if(teamHpMark(s)>t.hpMark+.001)return {ok:false,healed:true,state:endTowerRun(s,'Você curou a equipe fora da Torre: a sequência terminou.')};
 return {ok:true};
}
export function endTowerRun(s,message){
 const t=s?.tower||{};
 const reached=Math.max(0,(Number(t.floor)||1)-1);
 return {...s,tower:{active:false,best:Math.max(towerBest(s),reached),last:reached,bp:towerBP(s)},
  lastMessage:message||('Torre de desafios: você chegou ao andar '+reached+'.')};
}
export function towerToken(s){return 'tower-'+(s?.tower?.seed||0)+'-'+(s?.tower?.floor||0)}
// After a floor battle. hpMark is taken from the state AFTER the battle HP
// was applied. Returns {state, won, reward, message}.
export function resolveTowerFloor(s,token,won){
 const t=towerRun(s);
 if(!t||token!==towerToken(s))return {ok:false,reason:'Resultado antigo da Torre ignorado.'};
 if(!won){const next=endTowerRun(s,'Derrota no andar '+t.floor+'. Melhor marca: andar '+Math.max(towerBest(s),t.floor-1)+'.');
  return {ok:true,won:false,state:next,message:next.lastMessage}}
 const reward=towerReward(t.floor);
 const inventory={...(s.inventory||{})};
 if(reward)for(const [k,v] of Object.entries(reward.items))inventory[k]=(Number(inventory[k])||0)+v;
 const cleared=t.floor,roomDone=cleared%TOWER_SET===0,bp=bpForFloor(cleared);
 // Rest between floors; a cleared room restores and revives everyone.
 const team=list(s.team).map(m=>{const hp=Math.max(0,Number(m?.hp??100)||0);
  return {...m,hp:roomDone?100:hp>0?Math.min(100,hp+TOWER_REST_HEAL):0}});
 const after={...s,team};
 const next={...after,inventory,money:(Number(s.money)||0)+(reward?.money||0),
  tower:{...t,floor:cleared+1,best:Math.max(towerBest(s),cleared),hpMark:teamHpMark(after),bp:towerBP(s)+bp},
  lastMessage:(isTycoon(cleared)?'TOWER TYCOON derrotado! ':roomDone?'Sala '+roomOf(cleared)+' concluída! Equipe restaurada. ':'Andar '+cleared+' vencido! +'+TOWER_REST_HEAL+'% HP. ')+'+'+bp+' BP.'+(reward?' Prêmio: $'+reward.money+' e '+Object.entries(reward.items).map(([k,v])=>v+'× '+(TOWER_ITEM_NAMES[k]||k)).join(', ')+'.':'')};
 return {ok:true,won:true,state:next,reward,message:next.lastMessage};
}
