import test from 'node:test';
import assert from 'node:assert/strict';
import {habitatOf,filterByHabitat,HABITATS,moveSheetRows,regionGoals,dexTier,nextDexTier,niceMove} from '../tools/pokearena/torre2-dex-extra.js';
test('habitat comes from the types and covers every type',()=>{
 assert.equal(habitatOf(['WATER']),'agua');
 assert.equal(habitatOf(['NORMAL','FLYING']),'ceu');
 assert.equal(habitatOf(['NORMAL']),'campo');
 assert.equal(habitatOf(['GRASS','POISON']),'floresta');
 assert.equal(habitatOf([]),null);
 for(const t of ['NORMAL','FIRE','WATER','GRASS','ELECTRIC','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','STEEL','FAIRY'])
  assert.ok(HABITATS.includes(habitatOf([t])),t);
 const rows=[{id:'a'},{id:'b'}];
 assert.deepEqual(filterByHabitat(rows,'agua',id=>id==='a'?['WATER']:['FIRE']).map(r=>r.id),['a']);
 assert.equal(filterByHabitat(rows,null,()=>[]).length,2);
});
test('move sheet orders by level, marks learned by level or TM',()=>{
 const rows=moveSheetRows({levelMoves:[{name:'razor-leaf',level:20},{name:'tackle',level:1}],machines:['solar-beam','cut'],bestLevel:10,taught:['cut']});
 assert.deepEqual(rows.map(r=>r.name),['tackle','razor-leaf','cut','solar-beam']);
 assert.deepEqual(rows.map(r=>r.learned),[true,false,true,false]);
 assert.equal(moveSheetRows({levelMoves:[{name:'x',level:1}],bestLevel:0})[0].learned,false);
 assert.equal(niceMove('solar-beam'),'Solar Beam');
});
test('region goals count caught species per city and flag complete ones',()=>{
 const g=regionGoals({0:['a','b'],1:['b','c','c']},['a','b'],s=>'C'+s);
 assert.deepEqual(g.map(x=>[x.city,x.total,x.caught,x.complete]),[['C0',2,2,true],['C1',2,1,false]]);
 assert.equal(regionGoals({0:[]},[])[0].complete,false);
});
test('dex tiers',()=>{
 assert.equal(dexTier(10),null);assert.equal(dexTier(50),'BRONZE');assert.equal(dexTier(151),'OURO');
 assert.deepEqual(nextDexTier(60),{need:40,name:'PRATA'});assert.equal(nextDexTier(151),null);
});
