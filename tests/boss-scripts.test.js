import test from 'node:test';
import assert from 'node:assert/strict';
import {BOSS_SCRIPTS} from '../tools/pokearena/boss-scripts.mjs';
// Step types, bullet patterns and meteor themes the native engine understands.
const STEPS=new Set(['ir','esperar','disparar','ventana','embestir','tp','meteoros','barridos','sync']);
const SHOTS=new Set(['anillo','espiral','abanico','lluvia','muro']);
const STYLES=new Set(['aura','psiquico','sombra','fuego','rayo','hoja','estrella','fantasma','copo','meteoro','brasa']);
const THEMES=new Set(['hielo','trueno','juicio','giratina','distorsion']);
const check=(steps,where)=>{
 assert.ok(steps.length,where);
 for(const s of steps){
  assert.ok(STEPS.has(s.tipo),where+' '+s.tipo);
  if(s.tipo==='disparar')assert.ok(SHOTS.has(s.patron)&&STYLES.has(s.estilo),where);
  if(s.tipo==='meteoros')assert.ok(THEMES.has(s.tema),where);
  if(s.dano)assert.ok(s.dano<=15,where+' one hit must not decide the fight');
 }
};
test('every challenge boss shown in the League has a playable script',()=>{
 assert.deepEqual(Object.keys(BOSS_SCRIPTS).sort(),['arceus','giratina','hoopa','pajaros','rayquaza']);
 for(const [id,b] of Object.entries(BOSS_SCRIPTS)){
  assert.equal(b.id,id);
  assert.doesNotMatch(JSON.stringify(b),/hiperrayos|hyper beam/i);
 }
});
test('solo bosses end at 0% and always open a weak point',()=>{
 for(const b of Object.values(BOSS_SCRIPTS).filter(b=>!b.trio)){
  assert.deepEqual(b.fases.map(f=>f.hasta),[66,33,0]);
  assert.equal(b.estrellaFase,2);
  for(const f of b.fases){check(f.pasos,b.id+' '+f.nombre);assert.equal(f.pasos.at(-1).tipo,'ventana')}
 }
});
test('the birds use the four native stages and every bird acts in each phase',()=>{
 const b=BOSS_SCRIPTS.pajaros;
 assert.deepEqual(b.etapas.map(e=>e.tipo),['relevos','juntos','juntos','individual']);
 for(const e of b.etapas.slice(1)){assert.equal(e.fases.at(-1).hasta,0);
  for(const f of e.fases)for(const t of b.trio)check(f.aves[t.pokemon],f.nombre+' '+t.pokemon)}
});
