/* Pokémon Torre 2 — Base Defense (owner list 2, item 4). Pure simulation, no
 * Phaser/DOM: Pokémon are placed on a 9x5 field and shoot along their lane at
 * waves that walk toward the base. Offline, touches no save or campaign data.
 * Type effectiveness is injected, so the scene passes the game's own table.
 */
export const COLS=9,ROWS=5;
export const START_ENERGY=175,START_LIVES=6,INCOME_PER_SEC=2,BREAK_SECONDS=7,SELL_RATE=.5;
export const MAX_LEVEL=3,ORB_VALUE=25,ORB_LIFE=9,BLAST_NEEDED=100;
// Enemy kinds (Plants vs Zombies style variety): hp/speed multipliers; flyers
// glide over towers and only ranged Pokémon can hit them.
export const ENEMY_KINDS=Object.freeze({
 normal:{hp:1,speed:1,from:1,w:1},
 fast:{hp:.6,speed:1.75,from:2,w:.45},
 tank:{hp:2.4,speed:.55,from:3,w:.35},
 flyer:{hp:.75,speed:1.05,from:4,w:.3,flying:true}
});
export const KIND_LABEL=Object.freeze({normal:'comum',fast:'rápidos',tank:'tanques',flyer:'voadores'});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Tower stats from a species definition (hp, atk, def, vel, tipos, rol) as the base roster stores them.
export function towerSpec(def,stage=0){
 const s={hp:70,atk:1,def:1,vel:110,...def};
 const hp=Math.round(clamp(s.hp,20,300)*1.6);
 const lm=s.kit?.lmb;
 // With a native kit the tower fires the Pokémon's REAL basic attack (name,
 // type, rate, range and projectile sheet); otherwise the stat-based fallback.
 const dmg=lm?Math.round(clamp(Number(lm.dano)||4,1,40)*2.2*clamp(s.atk,.3,3)*(1+stage*.35)):Math.round(9*clamp(s.atk,.3,3)*(1+stage*.35));
 const every=lm?Math.round(clamp((Number(lm.cd)||.5)*1.7,.6,3)*100)/100:Math.round(clamp(1.7*110/clamp(s.vel,40,260),.55,3)*100)/100;
 const ranged=lm?((Number(lm.alcance)||0)>=120||String(s.rol||'').toUpperCase().includes('DISTANCIA')):String(s.rol||'').toUpperCase().includes('DISTANCIA');
 const range=ranged?COLS:4;
 let cost=Math.max(50,Math.round((dmg/every*7+hp/3)/5)*5);
 // Roles: sturdy walls, energy-making supports and regular shooters.
 const role=s.hp>=110&&s.def>=1.1?'tank':s.atk<=.8?'support':'attacker';
 let hp2=hp,dmg2=dmg,gen=null;
 if(role==='tank'){hp2=Math.round(hp*1.5);dmg2=Math.round(dmg*.6)}
 if(role==='support'){dmg2=Math.round(dmg*.5);gen={amount:20,every:8};cost=Math.max(50,Math.round(cost*.8/5)*5)}
 // Second native move (HAB 3 / ULT / HAB 2) becomes a periodic lane-wide special.
 const sm=[s.kit?.q,s.kit?.e,s.kit?.rmb].find(m=>m&&m.nombre&&Number(m.dano)>0&&m.forma!=='dash');
 const special=sm?{name:sm.nombre,type:sm.tipo,dmg:Math.round(clamp(sm.dano,1,60)*4*clamp(s.atk,.3,3)*(1+stage*.35)),
  every:Math.round(clamp((Number(sm.cd)||6)*1.6,7,16)),hoja:sm.hoja||null,vars:sm.variantes||null,fin:sm.hojaFin||null,cd:0}:null;
 return {id:s.id||s.nombre||'?',types:[...(s.tipos||['NORMAL'])],hp:hp2,hpMax:hp2,dmg:dmg2,every,range,cost,baseCost:cost,ranged,armor:clamp(s.def,.5,2),role,gen,lvl:1,
  move:lm?.nombre||null,moveType:lm?.tipo||null,hoja:lm?.hoja||null,variantes:lm?.variantes||null,fin:lm?.hojaFin||null,nace:lm?.hojaNace||null,vis:moveVisual(lm),anim:lm?.anim||'Attack',special};
}

// ---- Native move → visual mapping --------------------------------------------
// Every Pokémon move is drawn with the arena's own VFX sheets (names of the
// `vfx-*` animations). Moves that carry a native `hoja` keep it; the rest are
// resolved by form/style/type, so there is never a generic dot.
const PROJ_TIPO={FIRE:'ember-m',WATER:'gota-a-s',ELECTRIC:'electro-a-s',GRASS:'hoja-a-s',PSYCHIC:'psico-a-s',GHOST:'fatuo-a-s',POISON:'burbuja-veneno',
 ICE:'espuma',ROCK:'guijarro',GROUND:'lodo',NORMAL:'astonish-a-s',FLYING:'aero-a',BUG:'hilo',DRAGON:'aurasphere',DARK:'nightshade',STEEL:'cuchilla',FIGHTING:'shuriken'};
const HIT_TIPO={FIRE:'arco-fuego',WATER:'salpicon',ELECTRIC:'thunderbolt-golpe',GRASS:'hoja-corte',PSYCHIC:'psihazimpacto',GHOST:'garra-sombra',ICE:'punohielo',
 POISON:'mordisco',ROCK:'meteoro-fin',GROUND:'sismo',FLYING:'aletazo',BUG:'xtijera-tajo',DRAGON:'garra-fuerte',DARK:'mordisco-sombra',STEEL:'corte-fuerte',FIGHTING:'impactopuno',NORMAL:'impactopuno'};
const HIT_ESTILO={golpe:'impactopuno',fuego:'arco-fuego',rayo:'thunderbolt-golpe',hielo:'punohielo',acero:'corte-fuerte',veneno:'mordisco',sombra:'garra-sombra',viento:'aletazo',psiquico:'psihazimpacto'};
const LANE_FORMA={pulso:'onda',cono:'aero-boca',lluvia:'meteoro-cae',burbujas:'burbuja',clones:'pulsoagua',bolaSombra:'nightshade',tormentaHojas:'hojatormenta-a',
 embestidas:'acometida',rafaga:'impactopuno',viento:'viento',golpe:'hiperimpacto',rayo:'thunderbolt-golpe',chorro:'chorro-a'};
const LANE_TIPO={FIRE:'incinerate',WATER:'chorro-a',ELECTRIC:'thunderbolt-golpe',GRASS:'hojatormenta-a',PSYCHIC:'psirayo',GHOST:'nightshade',ICE:'punohielo',POISON:'burbuja-veneno',
 ROCK:'meteoro-cae',GROUND:'sismo',FLYING:'viento',BUG:'xtijera-tajo',DRAGON:'hiperbrasa',DARK:'nightshade',STEEL:'corte-fuerte',FIGHTING:'impactopuno',NORMAL:'hiperimpacto'};
const up=t=>String(t||'NORMAL').toUpperCase();
export function moveVisual(m,{special=false}={}){
  if(!m)return {mode:'proj',proj:'astonish-a-s',hit:'impactopuno',lane:'hiperimpacto'};
  const t=up(m.tipo||m.type),f=m.forma,es=m.estilo;
  const melee=f==='tajo'||f==='golpe';
  const hit=m.hojaFin||(melee?(HIT_ESTILO[es]||HIT_TIPO[t]):HIT_TIPO[t])||'impactopuno';
  const lane=(m.hoja&&!m.hoja.includes('?')?m.hoja:null)||LANE_FORMA[f]&&(f==='chorro'||f==='rayo'?LANE_TIPO[t]||LANE_FORMA[f]:LANE_FORMA[f])||LANE_TIPO[t]||'hiperimpacto';
  return {mode:melee&&!special?'melee':'proj',proj:m.hoja||PROJ_TIPO[t]||'astonish-a-s',nace:m.hojaNace||null,vars:m.variantes||null,hit,lane,laneVars:m.variantes||null};
}
// Wave n: how many enemies, how tough, how fast. Every 5th wave has a boss.
export function waveSpec(n){
 const boss=n%5===0;
 const count=Math.min(40,3+Math.floor(n*1.5));
 const hp=Math.round(34+n*16+n*n*.9);
 const speed=Math.min(.62,.17+n*.016);
 return {n,count,hp,speed,boss,biteDps:5+n*1.4};
}
export class Defense{
 constructor({eff=()=>1,rnd=Math.random,enemyPool=[{id:'rattata',types:['NORMAL']}],energy=START_ENERGY,lives=START_LIVES}={}){
  this.eff=eff;this.rnd=rnd;this.pool=enemyPool;
  this.energy=energy;this.lives=lives;this.time=0;this.wave=0;this.kills=0;this.over=false;
  this.towers=[];this.enemies=[];this.shots=[];this.queue=[];this.spawnT=0;this.breakT=4;this.nextId=1;this.events=[];
  this.orbs=[];this.orbT=4;this.cooldowns={};this.mowers=Array(ROWS).fill(true);this.charge=0;
 }
 towerAt(row,col){return this.towers.find(t=>t.row===row&&t.col===col)||null}
 canPlace(row,col,spec){
  if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=ROWS||col<0||col>=COLS-1)return 'fora do campo';
  if(this.towerAt(row,col))return 'ocupado';
  if(!spec)return 'sem Pokémon';
  if(this.energy<spec.cost)return 'energia insuficiente';
  if((this.cooldowns[spec.id]||0)>0)return 'recarregando';
  return null;
 }
 // Seed-packet style recharge after planting a Pokémon.
 cooldownFor(spec){return Math.max(3,Math.round(spec.cost/25))}
 place(row,col,spec){
  const why=this.canPlace(row,col,spec);if(why)return {ok:false,reason:why};
  this.energy-=spec.cost;this.cooldowns[spec.id]=this.cooldownFor(spec);
  const t={...spec,uid:this.nextId++,row,col,hp:spec.hpMax,cd:spec.every*.4,invested:spec.cost,genT:spec.gen?spec.gen.every*.6:0,special:spec.special?{...spec.special,cd:spec.special.every*.6}:null};
  this.towers.push(t);return {ok:true,tower:t};
 }
 upgradeCost(t){return t&&t.lvl<MAX_LEVEL?Math.round(t.baseCost*.7*t.lvl/5)*5:null}
 upgrade(row,col){
  const t=this.towerAt(row,col);if(!t)return {ok:false,reason:'vazio'};
  const cost=this.upgradeCost(t);if(cost===null)return {ok:false,reason:'nível máximo'};
  if(this.energy<cost)return {ok:false,reason:'energia insuficiente'};
  this.energy-=cost;t.invested+=cost;t.lvl++;
  t.dmg=Math.round(t.dmg*1.4);t.hpMax=Math.round(t.hpMax*1.3);t.hp=t.hpMax;t.every=Math.round(t.every*.9*100)/100;
  if(t.gen)t.gen={...t.gen,amount:Math.round(t.gen.amount*1.4)};
  if(t.special)t.special={...t.special,dmg:Math.round(t.special.dmg*1.4)};
  this.events.push({type:'upgrade',row,col,lvl:t.lvl});return {ok:true,tower:t,cost};
 }
 sell(row,col){
  const t=this.towerAt(row,col);if(!t)return {ok:false,reason:'vazio'};
  this.towers=this.towers.filter(x=>x!==t);
  const gain=Math.round((t.invested||t.cost)*SELL_RATE*(t.hp/t.hpMax));
  this.energy+=gain;return {ok:true,gain};
 }
 // Kinds unlocked by the wave number (preview for the HUD).
 kindsFor(n){return Object.entries(ENEMY_KINDS).filter(([,k])=>n>=k.from).map(([id])=>id)}
 nextWaveInfo(){const n=this.wave+1,w=waveSpec(n);return {n,count:w.count,boss:w.boss,kinds:this.kindsFor(n)}}
 pickKind(n){
  const ks=this.kindsFor(n),tot=ks.reduce((a,k)=>a+ENEMY_KINDS[k].w,0);let r=this.rnd()*tot;
  for(const k of ks){r-=ENEMY_KINDS[k].w;if(r<=0)return k}return 'normal';
 }
 // Skip the rest of the break between waves for a small energy bonus.
 callWave(){
  if(this.over||this.queue.length||this.enemies.length||this.breakT<=0)return {ok:false};
  const bonus=Math.ceil(this.breakT*4);this.energy+=bonus;this.breakT=0;return {ok:true,bonus};
 }
 // Ultimate: shock every enemy once the charge is full (kills charge it).
 blast(){
  if(this.charge<BLAST_NEEDED||this.over)return {ok:false};
  const dmg=Math.round((this.cur?.hp||50)*.45);
  for(const e of this.enemies){e.hp-=dmg}
  this.charge=0;this.events.push({type:'blast'});return {ok:true,dmg};
 }
 collectOrb(uid){
  const o=this.orbs.find(x=>x.uid===uid);if(!o)return false;
  this.orbs=this.orbs.filter(x=>x!==o);this.energy+=o.val;this.events.push({type:'orb-pick',val:o.val});return true;
 }
 startWave(){
  this.wave++;const w=waveSpec(this.wave);this.cur=w;
  const q=[];
  for(let i=0;i<w.count;i++){const sp=this.pool[Math.floor(this.rnd()*this.pool.length)%this.pool.length];
   q.push({sp,row:Math.floor(this.rnd()*ROWS),boss:false,kind:this.pickKind(this.wave)});}
  if(w.boss){const sp=this.pool[Math.floor(this.rnd()*this.pool.length)%this.pool.length];q.push({sp,row:Math.floor(this.rnd()*ROWS),boss:true,kind:'normal'})}
  this.queue=q;this.spawnT=0;this.events.push({type:'wave',n:this.wave,boss:w.boss,kinds:this.kindsFor(this.wave)});
 }
 spawn(entry){
  const w=this.cur,mult=entry.boss?7:1,k=ENEMY_KINDS[entry.kind||'normal']||ENEMY_KINDS.normal;
  const hp=Math.round(w.hp*mult*k.hp);
  this.enemies.push({uid:this.nextId++,sp:entry.sp,types:[...(entry.sp.types||['NORMAL'])],row:entry.row,x:COLS-.2,
   kind:entry.kind||'normal',flying:!!k.flying,
   hp,hpMax:hp,speed:w.speed*k.speed*(entry.boss?.7:1),boss:entry.boss,biteDps:w.biteDps*(entry.boss?2:1),biting:null});
 }
 // Type effects of a hit: water/ice slow, electric may stun, fire/poison burn.
 applyStatus(){ /* sem status: o foco são os efeitos visuais dos golpes */
 }
 step(dt){
  if(this.over)return;
  dt=clamp(Number(dt)||0,0,.25);this.time+=dt;
  this.energy+=INCOME_PER_SEC*dt;
  for(const k of Object.keys(this.cooldowns))this.cooldowns[k]=Math.max(0,this.cooldowns[k]-dt);
  // Falling energy orbs: tap to collect (the active part of the economy).
  this.orbT-=dt;
  if(this.orbT<=0){this.orbT=6+this.rnd()*5;
   this.orbs.push({uid:this.nextId++,row:Math.floor(this.rnd()*ROWS),col:Math.floor(this.rnd()*(COLS-1)),val:ORB_VALUE,life:ORB_LIFE})}
  for(const o of this.orbs)o.life-=dt;
  this.orbs=this.orbs.filter(o=>o.life>0);
  // Wave flow: spawn the queue, then a break, then the next wave.
  if(this.queue.length){
   this.spawnT-=dt;
   if(this.spawnT<=0){this.spawn(this.queue.shift());this.spawnT=Math.max(.6,2.4-this.wave*.08)}
  }else if(!this.enemies.length){
   this.breakT-=dt;
   if(this.breakT<=0){this.breakT=BREAK_SECONDS;this.startWave()}
  }
  // Support Pokémon make energy.
  for(const t of this.towers)if(t.gen){t.genT-=dt;if(t.genT<=0){t.genT=t.gen.every;this.energy+=t.gen.amount;this.events.push({type:'gen',row:t.row,col:t.col,amount:t.gen.amount})}}
  // Towers shoot the nearest enemy ahead in their lane (melee can't hit flyers).
  for(const t of this.towers){
   t.cd-=dt;if(t.cd>0)continue;
   const target=this.enemies.filter(e=>e.row===t.row&&e.x>t.col&&e.x-t.col<=t.range+.5&&(!e.flying||t.ranged)).sort((a,b)=>a.x-b.x)[0];
   if(!target)continue;
   t.cd=t.every;
   const vi=t.variantes?.length?t.variantes[Math.floor(this.rnd()*t.variantes.length)%t.variantes.length]:null;const hoja=t.hoja&&vi?t.hoja.replace('?',vi):t.hoja;const nace=t.nace&&vi?t.nace.replace('?',vi):t.nace;
   const sid=this.nextId++;
   this.shots.push({id:sid,row:t.row,x:t.col+.6,dmg:t.dmg,type:t.moveType||t.types[0],speed:7,from:t.uid,air:t.ranged,hoja,nace,fin:t.fin,vis:t.vis});
   this.events.push({type:'shoot',uid:t.uid,row:t.row,col:t.col,move:t.move,melee:t.vis?.mode==='melee'});
  }
  // Native second move: a lane-wide special every few seconds.
  for(const t of this.towers){
   const sp=t.special;if(!sp)continue;
   sp.cd-=dt;if(sp.cd>0)continue;
   const targets=this.enemies.filter(e=>e.row===t.row&&e.x>t.col&&(!e.flying||t.ranged));
   if(!targets.length){sp.cd=0;continue}
   sp.cd=sp.every;
   for(const e of targets){const m=this.eff(sp.type||t.types[0],e.types);e.hp-=Math.max(1,Math.round(sp.dmg*m));this.applyStatus(e,sp.type,sp.dmg)}
   this.events.push({type:'special',uid:t.uid,row:t.row,col:t.col,name:sp.name,tipo:sp.type,hoja:sp.hoja,vars:sp.vars,fin:sp.fin,xs:targets.map(e=>e.x)});
  }
  // Shots fly right and hit the first enemy they reach.
  for(const s of this.shots){
   s.x+=s.speed*dt;
   const hit=this.enemies.find(e=>e.row===s.row&&Math.abs(e.x-s.x)<.45&&(!e.flying||s.air));
   if(hit){
    const m=this.eff(s.type,hit.types),d=Math.max(1,Math.round(s.dmg*m));
    hit.hp-=d;s.dead=true;this.applyStatus(hit,s.type,d);
    this.events.push({type:'hit',row:s.row,x:s.x,mult:m,fin:s.fin,vis:s.vis});
   }else if(s.x>COLS+1)s.dead=true;
  }
  this.shots=this.shots.filter(s=>!s.dead);
  // Enemies walk left; a tower in the way gets bitten (flyers glide over).
  for(const e of this.enemies){
   if(e.burn){e.hp-=e.burn.dps*dt;e.burn.t-=dt;if(e.burn.t<=0)e.burn=null}
   if(e.slow>0)e.slow-=dt;
   if(e.stun>0){e.stun-=dt;continue}
   const blocker=e.flying?null:this.towers.filter(t=>t.row===e.row&&t.col+.7>=e.x-.35&&t.col<e.x).sort((a,b)=>b.col-a.col)[0];
   if(blocker){e.biting=blocker.uid;blocker.hp-=e.biteDps/blocker.armor*dt}
   else{e.biting=null;e.x-=e.speed*(e.slow>0?.55:1)*dt}
   if(e.x<=.25&&!e.escaped){
    // Last line of defense: one Voltorb-style mower per lane sweeps the row.
    if(this.mowers[e.row]){this.mowers[e.row]=false;this.events.push({type:'mower',row:e.row});
     for(const o of this.enemies)if(o.row===e.row){o.hp=0;o.mowed=true}}
    else{e.escaped=true;this.lives--;this.events.push({type:'life',lives:this.lives})}
   }
  }
  for(const t of this.towers)if(t.hp<=0){t.dead=true;this.events.push({type:'tower-down',row:t.row,col:t.col})}
  this.towers=this.towers.filter(t=>!t.dead);
  for(const e of this.enemies)if(e.hp<=0&&!e.escaped){
   this.kills++;if(!e.mowed){this.energy+=e.boss?60:6+Math.floor(this.wave/2);this.charge=Math.min(BLAST_NEEDED,this.charge+(e.boss?25:3))}
   this.events.push({type:'kill',row:e.row,x:e.x,boss:e.boss});
  }
  this.enemies=this.enemies.filter(e=>e.hp>0&&!e.escaped);
  if(this.lives<=0){this.over=true;this.events.push({type:'over',wave:this.wave})}
 }
 drain(){const e=this.events;this.events=[];return e}
}
export const BEST_KEY='torre2-defesa';
export function loadBest(storage=globalThis.localStorage){
 try{const o=JSON.parse(storage?.getItem(BEST_KEY)||'{}');return {wave:Number(o.wave)||0,runs:Number(o.runs)||0,kills:Number(o.kills)||0}}catch{return {wave:0,runs:0,kills:0}}
}
export function saveBest(result,storage=globalThis.localStorage){
 const b=loadBest(storage),next={wave:Math.max(b.wave,result.wave|0),runs:b.runs+1,kills:b.kills+(result.kills|0)};
 try{storage?.setItem(BEST_KEY,JSON.stringify(next))}catch{}
 return next;
}
