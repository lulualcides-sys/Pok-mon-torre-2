import test from 'node:test';
import assert from 'node:assert/strict';
import {marketMultiplier,marketPrice,dealOfDay,sellValue,sellable,planSale,RARE_LOOT,DEAL_DISCOUNT} from '../tools/pokearena/torre2-economy.js';
// route-data imports published module names, so the test uses a small fixture of the same shape.
const MART_ITEMS=[{id:'potion',price:300,kind:'heal'},{id:'pokeball',price:200,kind:'ball'},{id:'antidote',price:100,kind:'status'},{id:'tm-thunder',price:1800,kind:'tm'}];
import {missionsFor,DAILY_BONUS} from '../tools/pokearena/torre2-daily-missions.js';
const potion=MART_ITEMS.find(i=>i.id==='potion');
test('market prices are deterministic per day, move between days and stay bounded',()=>{
 assert.equal(marketPrice(potion,'2026-12-13'),marketPrice(potion,'2026-12-13'));
 const prices=new Set();
 for(let d=1;d<=28;d++){
  const k='2026-12-'+String(d).padStart(2,'0'),m=marketMultiplier('potion',k);
  assert.ok(m>=.85&&m<=1.2,'multiplier '+m);
  prices.add(marketPrice(potion,k));
 }
 assert.ok(prices.size>3,'prices should vary by day');
 assert.equal(marketPrice(potion,null),potion.price);
});
test('the deal item costs a fixed discount and is stable per day',()=>{
 const ids=['potion','pokeball','antidote'];
 assert.equal(dealOfDay(ids,'2026-12-13'),dealOfDay(ids,'2026-12-13'));
 assert.ok(ids.includes(dealOfDay(ids,'2026-12-14')));
 assert.equal(dealOfDay([],'x'),null);
 assert.equal(marketPrice(potion,'k','potion'),Math.round(potion.price*DEAL_DISCOUNT/10)*10);
});
test('selling pays less than buying, TMs cannot be sold, rare loot can',()=>{
 for(const k of ['2026-12-13','2026-12-20']){
  assert.ok(sellValue('potion',MART_ITEMS,k)<marketPrice(potion,k),'sell < buy');
 }
 assert.equal(sellValue('tm-thunder',MART_ITEMS,'k'),0);
 assert.equal(sellValue('unknown',MART_ITEMS,'k'),0);
 for(const id of Object.keys(RARE_LOOT))assert.ok(sellValue(id,MART_ITEMS,'k')>0);
 const s={money:10,inventory:{potion:3,nugget:1,pokeball:0,tms:['tm-thunder']}};
 assert.deepEqual(sellable(s,MART_ITEMS).sort(),['nugget','potion']);
});
test('planSale clamps to what the player owns and never mutates the state',()=>{
 const s={money:100,inventory:{potion:3,tms:[]}},copy=structuredClone(s);
 const r=planSale(s,'potion',99,MART_ITEMS,'2026-12-13');
 assert.equal(r.ok,true);assert.equal(r.qty,3);
 assert.equal(r.patch.inventory.potion,0);
 assert.equal(r.patch.money,100+r.each*3);
 assert.deepEqual(s,copy);
 assert.equal(planSale(s,'pokeball',1,MART_ITEMS,'k').ok,false);
 assert.equal(planSale(s,'tm-thunder',1,MART_ITEMS,'k').ok,false);
});
test('daily rewards can include sellable rare loot',()=>{
 assert.ok(DAILY_BONUS.items.bigpearl>=1);
 const rewards=new Set();
 for(let d=1;d<=60;d++)for(const m of missionsFor('2026-11-'+d))Object.keys(m.reward.items||{}).forEach(k=>rewards.add(k));
 assert.ok(rewards.has('stardust')||rewards.has('pearl'),'rare rewards appear in missions');
});
