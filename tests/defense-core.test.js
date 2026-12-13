import test from 'node:test';
import assert from 'node:assert/strict';
import {Defense,towerSpec,waveSpec,COLS,ROWS,loadBest,saveBest,START_ENERGY} from '../tools/pokearena/torre2-defense-core.js';
const seeded=(seed=7)=>()=>(seed=seed*16807%2147483647)/2147483647;
const mon={id:'pikachu',hp:70,atk:1,def:1,vel:118,tipos:['ELECTRIC'],rol:'DISTANCIA'};
const pool=[{id:'rattata',types:['NORMAL']},{id:'geodude',types:['ROCK','GROUND']}];
const run=(g,seconds)=>{for(let i=0;i<seconds*20;i++)g.step(.05)};
test('tower stats follow the species and cost grows with power',()=>{
 const a=towerSpec(mon),b=towerSpec({...mon,atk:2,hp:140},1);
 assert.ok(a.dmg>0&&a.every>.5&&a.hp>0&&a.cost>=50);
 assert.ok(b.cost>a.cost&&b.dmg>a.dmg);
 assert.equal(a.ranged,true);assert.equal(towerSpec({...mon,rol:'CUERPO'}).range<COLS,true);
});
test('wave difficulty scales, bosses come every fifth wave',()=>{
 assert.ok(waveSpec(10).hp>waveSpec(1).hp);assert.ok(waveSpec(10).count>waveSpec(1).count);
 assert.equal(waveSpec(5).boss,true);assert.equal(waveSpec(4).boss,false);assert.ok(waveSpec(30).speed<=.62);
});
test('placing costs energy, rejects occupied/out-of-field cells and selling refunds half',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded()}),s=towerSpec(mon);
 assert.equal(g.place(0,0,s).ok,true);assert.equal(g.energy,START_ENERGY-s.cost);
 assert.equal(g.place(0,0,s).reason,'ocupado');
 assert.equal(g.place(ROWS,0,s).reason,'fora do campo');assert.equal(g.place(0,COLS-1,s).reason,'fora do campo');
 g.energy=0;assert.equal(g.place(1,1,s).reason,'energia insuficiente');
 const sold=g.sell(0,0);assert.equal(sold.ok,true);assert.equal(sold.gain,Math.round(s.cost*.5));assert.equal(g.towers.length,0);
 assert.equal(g.sell(0,0).ok,false);
});
test('undefended base loses all its lives and the run ends',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(3),lives:3});
 run(g,400);assert.equal(g.over,true);assert.equal(g.lives<=0,true);assert.ok(g.wave>=1);
});
test('a full line of towers beats the first waves',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(11),energy:2000}),s=towerSpec(mon);
 for(let r=0;r<ROWS;r++){g.place(r,1,s);g.place(r,2,s)}
 run(g,150);
 assert.equal(g.over,false);assert.ok(g.wave>=3,'reached wave '+g.wave);assert.ok(g.kills>=10);assert.equal(g.lives,8);
});
test('type effectiveness multiplies the damage of every shot',()=>{
 const run1=mult=>{const g=new Defense({enemyPool:[{id:'x',types:['ROCK']}],rnd:seeded(5),energy:500,eff:()=>mult});
  g.place(0,1,{...towerSpec(mon),dmg:20});g.startWave();g.enemies.push({uid:99,sp:pool[0],types:['ROCK'],row:0,x:5,hp:1000,hpMax:1000,speed:0,biteDps:0,boss:false,biting:null});
  g.queue=[];for(let i=0;i<40;i++)g.step(.05);return 1000-g.enemies.find(e=>e.uid===99).hp};
 const neutral=run1(1),strong=run1(2),weak=run1(.5);
 assert.ok(strong>neutral*1.8&&weak<neutral*.6,[weak,neutral,strong].join(','));
});
test('enemies bite towers that block the lane and weak towers fall',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(2),energy:500});
 g.place(2,3,{...towerSpec(mon),hpMax:10,hp:10,dmg:1,every:99});
 g.startWave();g.queue=[];g.enemies.push({uid:50,sp:pool[0],types:['NORMAL'],row:2,x:4,hp:9999,hpMax:9999,speed:.5,biteDps:20,boss:false,biting:null});
 run(g,20);assert.equal(g.towers.length,0);assert.ok(g.drain().some(e=>e.type==='tower-down'));
});
test('best wave is stored locally and tolerates broken storage',()=>{
 const mem=new Map(),st={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 assert.deepEqual(loadBest(st),{wave:0,runs:0,kills:0});
 saveBest({wave:7,kills:20},st);saveBest({wave:4,kills:5},st);
 assert.deepEqual(loadBest(st),{wave:7,runs:2,kills:25});
 const bad={getItem(){throw new Error('x')},setItem(){throw new Error('x')}};
 assert.equal(loadBest(bad).wave,0);assert.doesNotThrow(()=>saveBest({wave:1,kills:1},bad));
});
