// Owner list 2026-11-20, item 14: Torre de desafios.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {towerStatus,towerFloor,towerReward,startTowerRun,towerCheckHeal,resolveTowerFloor,towerToken,endTowerRun,teamHpMark,TOWER_REWARD_EVERY,TOWER_SET,isTycoon,bpForFloor,buyTowerItem,towerBP,roomOf,posInRoom}
 from '../tools/pokearena/torre2-challenge-tower.js';

const pool=['pidgey','rattata','geodude','onix','psyduck','pikachu','mewtwo','lugia'];
const base=(o={})=>({badges:['b1'],champion:false,money:100,inventory:{greatball:0,ultraball:0},team:[{id:'a',hp:80},{id:'b',hp:50}],...o});

test('unlock after the 1st badge (or champion)',()=>{
 assert.equal(towerStatus({badges:[]}).state,'locked');
 assert.equal(towerStatus(base()).state,'open');
 assert.equal(towerStatus({badges:[],champion:true}).state,'open');
});
test('floors: deterministic, no legendaries, bigger teams and levels going up',()=>{
 assert.deepEqual(towerFloor(42,3,pool,30),towerFloor(42,3,pool,30));
 for(let f=1;f<=30;f++){const fl=towerFloor(42,f,pool,30);
  assert.ok(fl.team.every(m=>!['mewtwo','lugia'].includes(m.id)));
  assert.equal(new Set(fl.team.map(m=>m.id)).size,fl.team.length);
  assert.ok(fl.team.every(m=>m.level>=5&&m.level<=35));
  assert.equal(fl.boss,f%TOWER_REWARD_EVERY===0)}
 assert.equal(towerFloor(1,1,pool,30).team.length,1);
 assert.equal(towerFloor(1,12,pool,30).team.length,3);
 assert.ok(towerFloor(1,20,pool,30).team[0].level>towerFloor(1,1,pool,30).team[0].level);
});
test('rewards only at the end of each 7-floor room, growing each cycle',()=>{
 assert.equal(towerReward(6),null);
 assert.deepEqual(towerReward(7),{money:1500,items:{greatball:3}});
 assert.ok(towerReward(42).money>towerReward(7).money);
});
test('run: rest between floors, room clear restores, heal outside ends the run, loss keeps best',()=>{
 let s=startTowerRun(base(),7).state;
 assert.equal(s.tower.floor,1);assert.equal(s.tower.hpMark,teamHpMark(s));
 const r1=resolveTowerFloor(s,towerToken(s),true);assert.ok(r1.ok);s=r1.state;
 assert.deepEqual(s.team.map(m=>m.hp),[100,75]); // +25% rest
 assert.equal(s.tower.hpMark,teamHpMark(s));
 for(let f=2;f<=7;f++){const r=resolveTowerFloor(s,towerToken(s),true);assert.ok(r.ok);s=r.state}
 assert.equal(s.tower.floor,8);assert.equal(s.tower.best,7);
 assert.equal(s.money,1600);assert.equal(s.inventory.greatball,3);
 assert.deepEqual(s.team.map(m=>m.hp),[100,100]);
 assert.equal(towerBP(s),7+3); // 1 per floor + 3 for the room
 assert.equal(resolveTowerFloor(s,'tower-7-1',true).ok,false);
 assert.ok(towerCheckHeal({...s,team:[{id:'a',hp:10},{id:'b',hp:50}]}).ok);
 const healed=towerCheckHeal({...s,tower:{...s.tower,hpMark:60},team:[{id:'a',hp:100},{id:'b',hp:100}]});
 assert.equal(healed.ok,false);assert.equal(healed.state.tower.active,false);assert.equal(healed.state.tower.best,7);
 assert.equal(towerBP(healed.state),10,'BP survive the run ending');
 const lost=resolveTowerFloor(s,towerToken(s),false).state;
 assert.equal(lost.tower.active,false);assert.equal(lost.tower.best,7);assert.equal(towerBP(lost),10);
 assert.equal(endTowerRun(s).tower.best,7);
});
test('fainted members stay fainted until the room is cleared',()=>{
 let s=startTowerRun(base({team:[{id:'a',hp:0},{id:'b',hp:40}]}),3).state;
 s=resolveTowerFloor(s,towerToken(s),true).state;
 assert.deepEqual(s.team.map(m=>m.hp),[0,65]);
});
test('rooms of 7, Tower Tycoon every 21, BP and the shop',()=>{
 assert.equal(TOWER_SET,7);assert.equal(roomOf(8),2);assert.equal(posInRoom(8),1);assert.equal(posInRoom(14),7);
 assert.ok(isTycoon(21)&&isTycoon(42)&&!isTycoon(14));
 assert.equal(bpForFloor(3),1);assert.equal(bpForFloor(7),4);assert.equal(bpForFloor(21),16);
 const f=towerFloor(5,21,pool,30);assert.ok(f.tycoon&&f.boss&&f.team.length===3);
 assert.ok(towerFloor(5,21,pool,30).team[0].level>=towerFloor(5,20,pool,30).team[0].level);
 const s={inventory:{},tower:{bp:10}};
 assert.equal(buyTowerItem(s,'bigpearl').ok,false);
 const r=buyTowerItem(s,'ultraball');assert.ok(r.ok);assert.equal(r.state.inventory.ultraball,5);assert.equal(towerBP(r.state),2);
 assert.equal(buyTowerItem(s,'nope').ok,false);
});
test('campaign wiring: separate battle, ladder untouched',()=>{
 const core=fs.readFileSync(new URL('../tools/pokearena/torre2-campaign-core.js',import.meta.url),'utf8');
 const fn=core.slice(core.indexOf('export function resolveTowerBattle'),core.indexOf('export function startWildBattle'));
 assert.ok(!/next\.trainer\s*[+=]/.test(fn)&&!/next\.stage\s*[+=]/.test(fn),'tower must not move stage/trainer');
 const scene=fs.readFileSync(new URL('../tools/pokearena/torre2-campaign-scene.js',import.meta.url),'utf8');
 assert.match(scene,/marker\.kind==='tower'/);assert.match(scene,/kind:'tower',token:r\.token/);
 const cards=fs.readFileSync(new URL('../tools/pokearena/torre2-trainer-cards.js',import.meta.url),'utf8');
 assert.match(cards,/\['DESAFIOS',handlers\.tower,'badges'\]/);
});
