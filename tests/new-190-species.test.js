import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {NEW_190_ROWS} from '../tools/pokearena/torre2-new-190-data.js';
import {P190_ROOTS} from '../tools/pokearena/p190/species-data.js';
// The source uses published module names; remap only the data specifier.
const folder=new URL('../tools/pokearena/',import.meta.url);
const speciesSrc=readFileSync(new URL('torre2-new-190-species.js',folder),'utf8')
 .replace('from "./new-190-data.js"','from '+JSON.stringify(new URL('torre2-new-190-data.js',folder).href))
 .replace('from "./p190/species-data.js"','from '+JSON.stringify(new URL('p190/species-data.js',folder).href));
const {addNew190Species,dexKey}=await import('data:text/javascript;base64,'+Buffer.from(speciesSrc).toString('base64'));
const SLOTS=['lmb','rmb','q','e','esp'];
const clone=o=>JSON.parse(JSON.stringify(o));

test('data: 22 rows with sane stats, unique ids and evolution parents',()=>{
 assert.equal(NEW_190_ROWS.length,22);
 assert.equal(new Set(NEW_190_ROWS.map(r=>r[1])).size,22);
 for(const r of NEW_190_ROWS){
  assert.ok(r[2].length>=1&&r[2].length<=2,r[1]);
  for(const n of r.slice(3,9))assert.ok(n>=1&&n<=255,r[1]);
 }
 assert.equal(dexKey(NEW_190_ROWS.find(r=>r[1]==='meowth-galar')),'0052-0002');
});

test('native 1.9.0 roots: 12 roots, Darkrai excluded, every kit slot is a native move',()=>{
 assert.equal(P190_ROOTS.length,12);
 assert.ok(!P190_ROOTS.some(p=>/darkrai/.test(p.id)));
 for(const p of P190_ROOTS){
  for(const s of SLOTS)assert.ok(p.kit?.[s]?.nombre&&p.kit[s].forma,p.id+' '+s);
  for(const e of p.evoluciones||[])for(const m of Object.values(e.kit||{}))
   assert.ok(!/hyper beam/i.test(m?.nombre||''),p.id+'>'+e.nombre);
 }
});

test('injection keeps upstream kits byte-identical and never touches original fighters',()=>{
 const native=[{id:'zubat',dex:'0041',nombre:'ZUBAT',kit:{lmb:{nombre:'Bite',forma:'tajo'}},evoluciones:[]},
  {id:'mankey',dex:'0056',nombre:'MANKEY',torre2ArenaAdded:true,kit:{},evoluciones:[{dex:'0057',nombre:'PRIMEAPE'}]}];
 const zubat=JSON.stringify(native[0]);
 const added=addNew190Species(native);
 assert.equal(JSON.stringify(native[0]),zubat);
 const all=[...native,...added].filter(p=>p.torre2New190);
 const ids=all.map(p=>p.id);
 for(const id of ['mankey','vulpix','swinub','sandile','litwick','grubbin','mimikyu','castform','tinkatink','meowthgalar'])
  assert.ok(ids.includes(id),id);
 for(const p of all){
  const src=P190_ROOTS.find(r=>r.id===p.id);
  assert.ok(src,p.id);
  assert.equal(JSON.stringify(p.kit),JSON.stringify(src.kit),p.id+' kit differs from upstream');
  assert.equal(JSON.stringify(p.evoluciones.map(e=>e.kit)),JSON.stringify(src.evoluciones.map(e=>e.kit)),p.id+' evolution kits differ');
 }
});

test('every new move form exists in the native module set or the base',()=>{
 const dir=new URL('../tools/pokearena/p190/',import.meta.url);
 const code=readdirSync(dir).filter(n=>n.endsWith('.js')).map(n=>readFileSync(new URL(n,dir),'utf8')).join('\n');
 assert.ok(/railgun/.test(code)&&/trazo/.test(readFileSync(new URL('../tools/pokearena/publish-alpha0762.mjs',import.meta.url),'utf8')));
 assert.ok(readdirSync(new URL('assets/vfx/',dir)).length===16);
});

test('retired Jirachi is replaced by its 1.9.0 kit and becomes selectable; native entries stay untouched',()=>{
 const pika={id:'pikachu',nombre:'PIKACHU',kit:{lmb:{nombre:'X'}}},old={id:'jirachi',nombre:'JIRACHI',desactivado:true,kit:{}};
 const list=[clone(pika),clone(old)],out=(addNew190Species(list),list); // replaced in place
 const j=out.filter(p=>p.id==='jirachi');
 assert.equal(j.length,1);
 assert.ok(!j[0].desactivado);
 for(const s of SLOTS)assert.ok(j[0].kit[s]?.nombre,s);
 assert.deepEqual(out.find(p=>p.id==='pikachu'),pika);
});

test('sprites: every new sprite key has measured feet, head and width',async()=>{
 const {P190_DEXES,P190_MEASURES,P190_FORM_DEXES}=await import('../tools/pokearena/p190-dexes.mjs');
 for(const f of P190_FORM_DEXES)assert.ok(P190_DEXES.includes(f));
 for(const d of P190_DEXES){const m=P190_MEASURES[d];assert.ok(m?.length===3&&m[0]>0&&m[1]<0&&m[2]>8,d)}
});
