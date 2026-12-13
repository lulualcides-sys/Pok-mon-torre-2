/* Pokémon Torre 2 — Base Defense (owner list 2, item 4). Pure simulation, no
 * Phaser/DOM: Pokémon are placed on a 9x5 field and shoot along their lane at
 * waves that walk toward the base. Offline, touches no save or campaign data.
 * Type effectiveness is injected, so the scene passes the game's own table.
 */
export const COLS=9,ROWS=5;
export const START_ENERGY=160,START_LIVES=8,INCOME_PER_SEC=5,BREAK_SECONDS=6,SELL_RATE=.5;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Tower stats from a species definition (hp, atk, def, vel, tipos, rol) as the base roster stores them.
export function towerSpec(def,stage=0){
 const s={hp:70,atk:1,def:1,vel:110,...def};
 const hp=Math.round(clamp(s.hp,20,300)*1.6);
 const dmg=Math.round(9*clamp(s.atk,.3,3)*(1+stage*.35));
 const every=Math.round(clamp(1.7*110/clamp(s.vel,40,260),.55,3)*100)/100;
 const ranged=String(s.rol||'').toUpperCase().includes('DISTANCIA');
 const range=ranged?COLS:4;
 const cost=Math.max(50,Math.round((dmg/every*7+hp/3)/5)*5);
 return {id:s.id||s.nombre||'?',types:[...(s.tipos||['NORMAL'])],hp,hpMax:hp,dmg,every,range,cost,ranged,armor:clamp(s.def,.5,2)};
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
  this.towers=[];this.enemies=[];this.shots=[];this.queue=[];this.spawnT=0;this.breakT=3;this.nextId=1;this.events=[];
 }
 towerAt(row,col){return this.towers.find(t=>t.row===row&&t.col===col)||null}
 canPlace(row,col,spec){
  if(!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=ROWS||col<0||col>=COLS-1)return 'fora do campo';
  if(this.towerAt(row,col))return 'ocupado';
  if(!spec)return 'sem Pokémon';
  if(this.energy<spec.cost)return 'energia insuficiente';
  return null;
 }
 place(row,col,spec){
  const why=this.canPlace(row,col,spec);if(why)return {ok:false,reason:why};
  this.energy-=spec.cost;
  const t={...spec,uid:this.nextId++,row,col,hp:spec.hpMax,cd:spec.every*.4};
  this.towers.push(t);return {ok:true,tower:t};
 }
 sell(row,col){
  const t=this.towerAt(row,col);if(!t)return {ok:false,reason:'vazio'};
  this.towers=this.towers.filter(x=>x!==t);
  const gain=Math.round(t.cost*SELL_RATE*(t.hp/t.hpMax)+t.cost*SELL_RATE*.0);
  this.energy+=gain;return {ok:true,gain};
 }
 startWave(){
  this.wave++;const w=waveSpec(this.wave);this.cur=w;
  const q=[];
  for(let i=0;i<w.count;i++){const sp=this.pool[Math.floor(this.rnd()*this.pool.length)%this.pool.length];
   q.push({sp,row:Math.floor(this.rnd()*ROWS),boss:false});}
  if(w.boss){const sp=this.pool[Math.floor(this.rnd()*this.pool.length)%this.pool.length];q.push({sp,row:Math.floor(this.rnd()*ROWS),boss:true})}
  this.queue=q;this.spawnT=0;this.events.push({type:'wave',n:this.wave,boss:w.boss});
 }
 spawn(entry){
  const w=this.cur,mult=entry.boss?7:1;
  this.enemies.push({uid:this.nextId++,sp:entry.sp,types:[...(entry.sp.types||['NORMAL'])],row:entry.row,x:COLS-.2,
   hp:w.hp*mult,hpMax:w.hp*mult,speed:w.speed*(entry.boss?.7:1),boss:entry.boss,biteDps:w.biteDps*(entry.boss?2:1),biting:null});
 }
 step(dt){
  if(this.over)return;
  dt=clamp(Number(dt)||0,0,.25);this.time+=dt;
  this.energy+=INCOME_PER_SEC*dt;
  // Wave flow: spawn the queue, then a break, then the next wave.
  if(this.queue.length){
   this.spawnT-=dt;
   if(this.spawnT<=0){this.spawn(this.queue.shift());this.spawnT=Math.max(.6,2.4-this.wave*.08)}
  }else if(!this.enemies.length){
   this.breakT-=dt;
   if(this.breakT<=0){this.breakT=BREAK_SECONDS;this.startWave()}
  }
  // Towers shoot the nearest enemy ahead in their lane.
  for(const t of this.towers){
   t.cd-=dt;if(t.cd>0)continue;
   const target=this.enemies.filter(e=>e.row===t.row&&e.x>t.col&&e.x-t.col<=t.range+.5).sort((a,b)=>a.x-b.x)[0];
   if(!target)continue;
   t.cd=t.every;
   this.shots.push({row:t.row,x:t.col+.6,dmg:t.dmg,type:t.types[0],speed:7,from:t.uid});
  }
  // Shots fly right and hit the first enemy they reach.
  for(const s of this.shots){
   s.x+=s.speed*dt;
   const hit=this.enemies.find(e=>e.row===s.row&&Math.abs(e.x-s.x)<.45);
   if(hit){
    const m=this.eff(s.type,hit.types);
    hit.hp-=Math.max(1,Math.round(s.dmg*m));s.dead=true;
    this.events.push({type:'hit',row:s.row,x:s.x,mult:m});
   }else if(s.x>COLS+1)s.dead=true;
  }
  this.shots=this.shots.filter(s=>!s.dead);
  // Enemies walk left; a tower in the way gets bitten, the base loses a life.
  for(const e of this.enemies){
   const blocker=this.towers.filter(t=>t.row===e.row&&t.col+.7>=e.x-.35&&t.col<e.x).sort((a,b)=>b.col-a.col)[0];
   if(blocker){e.biting=blocker.uid;blocker.hp-=e.biteDps/blocker.armor*dt}
   else{e.biting=null;e.x-=e.speed*dt}
   if(e.x<=0){e.escaped=true;this.lives--;this.events.push({type:'life',lives:this.lives})}
  }
  for(const t of this.towers)if(t.hp<=0){t.dead=true;this.events.push({type:'tower-down',row:t.row,col:t.col})}
  this.towers=this.towers.filter(t=>!t.dead);
  for(const e of this.enemies)if(e.hp<=0&&!e.escaped){
   this.kills++;this.energy+=e.boss?60:6+Math.floor(this.wave/2);this.events.push({type:'kill',row:e.row,x:e.x,boss:e.boss});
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
