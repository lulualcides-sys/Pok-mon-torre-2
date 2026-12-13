import test from 'node:test';
import assert from 'node:assert/strict';
import {ARC_QUESTS,ARCS,ALL_QUESTS,questState,acceptQuest,claimQuest,arcSummary,questUnlocked,rewardText} from '../tools/pokearena/torre2-npc-quests.js';
const base=(extra={})=>({stage:8,wins:0,badges:[],dexCaught:[],dexSeen:[],team:[],box:[],money:100,inventory:{tms:[]},npcQuests:{accepted:{},done:[]},...extra});
test('five story arcs of four chapters, unique ids, each chapter requires the previous one',()=>{
 assert.equal(ARCS.length,5);assert.equal(ARC_QUESTS.length,20);
 assert.equal(new Set(ALL_QUESTS.map(q=>q.id)).size,ALL_QUESTS.length,'ids unique across all missions');
 for(const a of ARCS){
  const ch=ARC_QUESTS.filter(q=>q.arc===a.id);assert.equal(ch.length,4);
  ch.forEach((q,i)=>{assert.equal(q.chapter,i+1);assert.equal(q.requires,i?a.id+'-'+i:null);assert.ok(q.line.length>10&&q.after.length>10);assert.ok(q.reward);});
  assert.deepEqual(ch.map(q=>q.stage),[...ch.map(q=>q.stage)].sort((x,y)=>x-y),a.id+' stages never go backwards');
 }
});
test('later chapters stay locked until the previous one is delivered',()=>{
 let s=base({dexSeen:Array.from({length:30},(_,i)=>'s'+i)});
 const [c1,c2]=ARC_QUESTS.filter(q=>q.arc==='bill');
 assert.equal(questState(s,c1,{}),'available');assert.equal(questState(s,c2,{}),'locked');
 s=acceptQuest(s,c1.id);assert.equal(questState(s,c1,{}),'ready');
 const after=claimQuest(s,c1.id,{});assert.ok(after);
 assert.equal(questState(after,c1,{}),'done');assert.equal(questState(after,c2,{}),'available');
 assert.equal(after.money,100+c1.reward.money);
});
test('chapters respect the campaign stage and arc summary counts deliveries',()=>{
 const early=base({stage:0});
 assert.equal(questUnlocked(early,ARC_QUESTS.find(q=>q.id==='bill-1')),false);
 assert.equal(questUnlocked(early,ARC_QUESTS.find(q=>q.id==='oak-1')),true);
 const s=base({npcQuests:{accepted:{},done:['oak-1','oak-2']}});
 const oak=arcSummary(s).find(a=>a.id==='oak');
 assert.equal(oak.delivered,2);assert.equal(oak.complete,false);assert.equal(oak.current.id,'oak-3');
 const all=base({npcQuests:{accepted:{},done:ARC_QUESTS.filter(q=>q.arc==='joy').map(q=>q.id)}});
 assert.equal(arcSummary(all).find(a=>a.id==='joy').complete,true);
});
test('arc rewards use readable names, rare loot included',()=>{
 const t=rewardText({money:5,items:{pearl:3,stardust:1,fullheal:2}});
 assert.match(t,/Pérola/);assert.match(t,/Pó Estelar/);assert.match(t,/Cura Total/);
});
