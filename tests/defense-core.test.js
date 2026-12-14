import test from 'node:test';
import assert from 'node:assert/strict';
import {moveVisual,Defense,towerSpec,waveSpec,COLS,ROWS,loadBest,saveBest,START_ENERGY,MAX_LEVEL,BLAST_NEEDED,ENEMY_KINDS} from '../tools/pokearena/torre2-defense-core.js';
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
 for(let r=0;r<ROWS;r++){g.place(r,1,s);g.cooldowns={};g.place(r,2,s);g.cooldowns={}}
 run(g,150);
 assert.equal(g.over,false);assert.ok(g.wave>=3,'reached wave '+g.wave);assert.ok(g.kills>=10);assert.equal(g.lives,6);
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

const foe=(o={})=>({uid:900+Math.floor(Math.random()*1e6),sp:pool[0],types:['NORMAL'],row:2,x:6,hp:100,hpMax:100,speed:0,biteDps:0,boss:false,biting:null,kind:'normal',...o});
test('roles: sturdy species are walls, weak attackers make energy',()=>{
 assert.equal(towerSpec({...mon,hp:150,def:1.3}).role,'tank');
 const sup=towerSpec({...mon,atk:.7});assert.equal(sup.role,'support');assert.ok(sup.gen.amount>0);
 assert.ok(towerSpec({...mon,hp:150,def:1.3}).hp>towerSpec(mon).hp);
 const g=new Defense({enemyPool:pool,rnd:seeded(4),energy:900});g.place(0,0,sup);g.breakT=99;
 const e0=g.energy;run(g,30);assert.ok(g.energy-e0>sup.gen.amount*2+30*2-5,'support generates energy over time');
});
test('placing starts a recharge on that species, upgrades cost energy and cap at level 3',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(6),energy:5000}),s=towerSpec(mon);
 g.place(0,0,s);assert.equal(g.place(1,0,s).reason,'recarregando');
 run(g,20);assert.equal(g.place(1,0,s).ok,true);
 const t=g.towerAt(0,0),dmg=t.dmg,hp=t.hpMax,before=g.energy,cost=g.upgradeCost(t);
 assert.ok(g.upgrade(0,0).ok);assert.equal(g.energy,before-cost);assert.ok(t.dmg>dmg&&t.hpMax>hp&&t.lvl===2);
 assert.ok(g.upgrade(0,0).ok);assert.equal(g.upgrade(0,0).reason,'nível máximo');assert.equal(t.lvl,MAX_LEVEL);
 assert.equal(g.sell(0,0).gain,Math.round(t.invested*.5));
});
test('each lane has one mower that sweeps the row; then lives are lost',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(8),lives:2});g.breakT=999;
 g.enemies.push(foe({x:.2,hp:50}),foe({x:3,hp:50}),foe({x:3,row:1,hp:50}));
 g.step(.05);assert.equal(g.mowers[2],false);assert.equal(g.lives,2);assert.equal(g.enemies.length,1,'only the other lane survives');
 g.enemies.push(foe({x:.2}));g.step(.05);assert.equal(g.lives,1);
});
test('orbs can be collected for energy and expire',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(9)});g.orbT=0;g.step(.05);assert.equal(g.orbs.length,1);
 const e0=g.energy;assert.ok(g.collectOrb(g.orbs[0].uid));assert.ok(g.energy>=e0+25);assert.equal(g.orbs.length,0);
 g.orbT=0;g.step(.05);run(g,12);assert.ok(g.orbs.every(o=>o.life>0));
});
test('flyers pass over towers and only ranged Pokémon can hit them',()=>{
 const melee={...towerSpec({...mon,rol:'CUERPO'}),dmg:50,every:.3},ranged={...towerSpec(mon),dmg:50,every:.3};
 const play=spec=>{const g=new Defense({enemyPool:pool,rnd:seeded(1),energy:999,eff:()=>1});g.breakT=999;g.place(2,1,spec);
  g.enemies.push(foe({x:3.5,flying:true,kind:'flyer',speed:.2,hp:200,hpMax:200}));run(g,3);return g};
 const a=play(melee),b=play(ranged);
 assert.ok(a.enemies[0]&&a.enemies[0].hp===200,'melee cannot hit it');assert.ok(!b.enemies[0]||b.enemies[0].hp<200);
 assert.equal(a.towers.length,1,'flyer does not stop to bite');
});
test('moves carry no status effects: only damage and visuals',()=>{
  const g=new Defense({enemyPool:pool,rnd:seeded(1)});const e=foe();g.applyStatus(e,'ELECTRIC',10);g.applyStatus(e,'FIRE',10);g.applyStatus(e,'WATER',10);
  assert.ok(!e.stun&&!e.burn&&!e.slow);
});
test('kills charge the ultimate, blast hurts everyone and resets; calling a wave early pays',()=>{
 const g=new Defense({enemyPool:pool,rnd:seeded(2)});g.cur={hp:100};g.breakT=99;
 assert.equal(g.blast().ok,false);g.charge=BLAST_NEEDED;
 g.enemies.push(foe({hp:300,hpMax:300}),foe({hp:300,hpMax:300,row:3}));
 assert.ok(g.blast().ok);assert.ok(g.enemies.every(e=>e.hp<300));assert.equal(g.charge,0);
 const g2=new Defense({enemyPool:pool,rnd:seeded(3)});const e0=g2.energy;const r=g2.callWave();
 assert.ok(r.ok&&g2.energy>e0);g2.step(.05);assert.equal(g2.wave,1);
});
test('enemy kinds unlock with the wave number',()=>{
 const g=new Defense({enemyPool:pool});
 assert.deepEqual(g.kindsFor(1),['normal']);assert.ok(g.kindsFor(2).includes('fast'));assert.ok(g.kindsFor(4).includes('flyer'));
 assert.ok(ENEMY_KINDS.tank.hp>1&&ENEMY_KINDS.fast.speed>1);assert.equal(g.nextWaveInfo().n,1);
});
test('a tower with a native kit fires the Pokémon real basic attack and has a native special',()=>{
 const kit={lmb:{nombre:'Thunder Shock',forma:'proyectil',tipo:'ELECTRIC',dano:4.5,alcance:200,cd:.45,anim:'Shoot',hoja:'electro-?-s',variantes:['a','b'],hojaFin:'chispazo'},
  q:{nombre:'Swift',forma:'burbujas',tipo:'NORMAL',dano:17,cd:6},e:{nombre:'Thunderbolt',forma:'rayo',tipo:'ELECTRIC',dano:13,cd:5},rmb:{nombre:'Quick Attack',forma:'dash',dano:0}};
 const sp=towerSpec({...mon,kit});
 assert.equal(sp.move,'Thunder Shock');assert.equal(sp.moveType,'ELECTRIC');assert.equal(sp.anim,'Shoot');assert.equal(sp.fin,'chispazo');
 assert.equal(sp.special.name,'Swift');assert.ok(sp.special.dmg>0);
 const g=new Defense({enemyPool:pool,rnd:seeded(3),energy:900,eff:(t)=>t==='ELECTRIC'?2:1});g.breakT=999;g.place(2,0,sp);
 g.enemies.push(foe({x:5,hp:900,hpMax:900,row:2}));
 let shot=null,spec=null;for(let i=0;i<400;i++){g.step(.05);for(const e of g.drain()){if(e.type==='shoot')shot=e;if(e.type==='special')spec=e}}
 assert.ok(shot&&shot.move==='Thunder Shock');assert.ok(spec&&spec.name==='Swift');
 assert.ok(g.enemies[0].hp<900);
 g.shots.length||g.towers[0].cd>0;
});
test('every move resolves to a native visual, never a generic dot',()=>{
 const m=moveVisual({forma:'tajo',estilo:'fuego',tipo:'FIRE',dano:5});
 assert.equal(m.mode,'melee');assert.equal(m.hit,'arco-fuego');
 const p=moveVisual({forma:'proyectil',tipo:'WATER',hoja:'gota-?-s',variantes:['a'],hojaFin:'salpicadura'});
 assert.equal(p.mode,'proj');assert.equal(p.hit,'salpicadura');
 assert.ok(moveVisual({forma:'proyectil',estilo:'sonido',tipo:'FLYING'}).proj);
 assert.ok(moveVisual(null).proj);
});
