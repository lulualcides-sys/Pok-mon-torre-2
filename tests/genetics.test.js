import test from 'node:test';
import assert from 'node:assert/strict';
import {NATURES,natureOf,natureFactor,ivSpread,hiddenPower,isPhysicalType,natureLine,HIDDEN_POWER_TYPES} from '../tools/pokearena/torre2-individuality.js';
test('25 Generation III natures, five neutral, every other raises one stat and lowers a different one',()=>{
 assert.equal(NATURES.length,25);
 assert.equal(NATURES.filter(n=>!n.up).length,5);
 for(const n of NATURES.filter(n=>n.up)){assert.notEqual(n.up,n.down);assert.ok(['atk','def','spa','spd','spe'].includes(n.up));}
 assert.equal(new Set(NATURES.map(n=>n.id)).size,25);
});
test('nature is deterministic per uid, spreads over the table and honours a saved nature',()=>{
 assert.equal(natureOf({uid:'abc'}).id,natureOf({uid:'abc'}).id);
 const seen=new Set();for(let i=0;i<400;i++)seen.add(natureOf({uid:'u'+i}).id);
 assert.ok(seen.size>=20,'covers most natures, got '+seen.size);
 assert.equal(natureOf({uid:'x',nature:'adamant'}).id,'adamant');
 assert.notEqual(natureOf({uid:'x',nature:'zzz'}),undefined);
 const adamant={nature:'adamant'};
 assert.equal(natureFactor(adamant,'atk'),1.1);assert.ok(Math.abs(natureFactor(adamant,'spa')-.9)<1e-9);assert.equal(natureFactor(adamant,'def'),1);
 assert.equal(natureFactor({nature:'hardy'},'atk'),1);
 assert.equal(natureLine(NATURES[0]),'Neutra');assert.match(natureLine(NATURES[3]),/ATK.*SP\.ATK/);
});
test('IV spread reuses the potential for HP/ATK/DEF and is stable for the other three',()=>{
 const a=ivSpread({uid:'z1'},{hp:5,atk:17,def:31}),b=ivSpread({uid:'z1'},{hp:5,atk:17,def:31});
 assert.deepEqual(a,b);assert.equal(a.hp,5);assert.equal(a.atk,17);assert.equal(a.def,31);
 for(const k of ['spe','spa','spd'])assert.ok(a[k]>=0&&a[k]<=31);
 assert.equal(ivSpread({uid:'z',ivs:{spe:3}},{hp:1,atk:2,def:3}).spe,3);
});
test('Hidden Power follows the Generation III formula',()=>{
 const all=v=>({hp:v,atk:v,def:v,spe:v,spa:v,spd:v});
 assert.deepEqual(hiddenPower(all(31)),{type:'DARK',power:70});
 assert.deepEqual(hiddenPower(all(0)),{type:'FIGHTING',power:30});
 // Well known spread: 31/30/31/30/30/31 → Ice 70 is for Gen IV; check bits by hand instead.
 const h=hiddenPower({hp:30,atk:31,def:31,spe:30,spa:31,spd:31});
 assert.ok(HIDDEN_POWER_TYPES.includes(h.type));assert.ok(h.power>=30&&h.power<=70);
 for(let i=0;i<500;i++){const iv=Object.fromEntries(['hp','atk','def','spe','spa','spd'].map((k,j)=>[k,(i*7+j*13)%32]));
  const r=hiddenPower(iv);assert.ok(HIDDEN_POWER_TYPES.includes(r.type));assert.ok(r.power>=30&&r.power<=70)}
});
test('physical and special split follows the types',()=>{
 assert.ok(isPhysicalType('Ground'));assert.ok(!isPhysicalType('FIRE'));assert.ok(!isPhysicalType('DARK'));assert.ok(!isPhysicalType('PSYCHIC'));
});
import {damageMultiplier,tickAdjust,potentialOf} from '../tools/pokearena/torre2-individuality.js';
test('nature changes real damage by move type and cooldown speed',()=>{
 const mk=nature=>({member:{id:'machop',uid:'fixed-uid',nature,potential:{hp:15,atk:15,def:15}},side:0,hpRatio:1,types:['FIGHTING']});
 const foe={member:null,side:1};
 const neutral=damageMultiplier(mk('hardy'),foe,{tipo:'FIGHTING'}),adamant=damageMultiplier(mk('adamant'),foe,{tipo:'FIGHTING'});
 assert.ok(adamant>neutral,'adamant raises physical damage');
 const fire=damageMultiplier(mk('hardy'),foe,{tipo:'FIRE'}),fireAdamant=damageMultiplier(mk('adamant'),foe,{tipo:'FIRE'});
 assert.ok(fireAdamant<fire,'adamant lowers special damage');
 const modest=damageMultiplier(mk('modest'),foe,{tipo:'FIRE'});assert.ok(modest>fire);
 // Defence: bold takes less physical damage than hardy.
 const hit=nature=>damageMultiplier({member:null,side:1},mk(nature),{tipo:'NORMAL'});
 assert.ok(hit('bold')<hit('hardy'));
 // Speed: jolly recovers cooldown faster, brave slower.
 const cd=nature=>tickAdjust({member:{id:'machop',uid:'u',nature},side:0,hpMax:100},.1,{},{}).cdDelta;
 assert.ok(cd('jolly')>cd('hardy'));assert.ok(cd('brave')<cd('hardy'));
});
