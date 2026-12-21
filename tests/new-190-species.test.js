import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NEW_190_ROWS} from '../tools/pokearena/torre2-new-190-data.js';
// Source files use torre2-* names; the build rewrites them. Remap only the specifiers.
const folder=new URL('../tools/pokearena/',import.meta.url);
const johtoSrc=readFileSync(new URL('torre2-johto-100-species.js',folder),'utf8')
 .replace('import {attachMagmortarEvolution} from "./magmar-family.js";','const attachMagmortarEvolution=()=>false;');
const remap=(src,pairs)=>{for(const [from,to] of pairs){const n='from "./'+from+'"';assert.ok(src.includes(n),from);src=src.replace(n,'from '+JSON.stringify(new URL(to,folder).href))}return src};
const dataUrl=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const johtoUrl=dataUrl(remap(johtoSrc,[['johto-100-data.js','torre2-johto-100-data.js'],['early-kanto-species.js','torre2-early-kanto-species.js'],
 ['johto-lab-catalog.js','torre2-johto-lab-catalog.js'],['batch24/catalog.js','batch24/catalog.js'],['wobbuffet-native.js','torre2-wobbuffet-native.js'],
 ['gen45-johto-learnsets.js','torre2-gen45-johto-learnsets.js']]));
const newSrc=readFileSync(new URL('torre2-new-190-species.js',folder),'utf8')
 .replace('from "./new-190-data.js"','from '+JSON.stringify(new URL('torre2-new-190-data.js',folder).href))
 .replace('from "./johto-100-species.js"','from '+JSON.stringify(johtoUrl));
const {addNew190Species,dexKey}=await import(dataUrl(newSrc));

test('data: 22 rows with sane stats, unique ids and evolution parents',()=>{
 assert.equal(NEW_190_ROWS.length,22);
 assert.equal(new Set(NEW_190_ROWS.map(r=>r[1])).size,22);
 for(const r of NEW_190_ROWS){
  assert.ok(r[2].length>=1&&r[2].length<=2,r[1]);
  for(const n of r.slice(3,9))assert.ok(n>=1&&n<=255,r[1]);
  assert.ok(r[10].length>=1,r[1]);
 }
 assert.equal(dexKey(NEW_190_ROWS.find(r=>r[1]==='meowth-galar')),'0052-0002');
});

test('additive: native species are skipped, roots hold their stages, no invented moves',()=>{
 const native=[{id:'zubat',dex:'0041',nombre:'ZUBAT',kit:{},evoluciones:[]},
  {id:'mankey',dex:'0056',nombre:'MANKEY',torre2ArenaAdded:true,kit:{},evoluciones:[{dex:'0057',nombre:'PRIMEAPE'}]},
  {id:'kecleon',dex:'0352',nombre:'KECLEON',kit:{lmb:{nombre:'Native',forma:'x',dano:5}},evoluciones:[]}];
 const before=JSON.stringify(native);
 const added=addNew190Species(native);
 const ids=added.map(p=>p.id);
 assert.ok(!ids.includes('kecleon'),'native Kecleon must not be re-kitted');
 for(const id of ['swinub','sandile','litwick','grubbin','mimikyu','castform','jirachi','tinkatink','meowth-galar'])assert.ok(ids.includes(id),id);
 const swinub=added.find(p=>p.id==='swinub');
 assert.deepEqual(swinub.evoluciones.map(e=>e.nombre),['PILOSWINE','MAMOSWINE']);
 const galar=added.find(p=>p.id==='meowth-galar');
 assert.equal(galar.dex,'0052-0002');assert.deepEqual(galar.evoluciones.map(e=>e.nombre),['PERRSERKER']);
 // Annihilape bridges onto the Torre 2 Mankey copy only.
 const mankey=native.find(p=>p.id==='mankey');
 assert.ok(mankey.evoluciones.some(e=>e.dex==='0979'));
 assert.equal(JSON.stringify(native.filter(p=>p.id!=='mankey')),JSON.stringify(JSON.parse(before).filter(p=>p.id!=='mankey')));
 // kits may only hold executable, non-forbidden moves; slots without a legal move stay empty.
 for(const p of added)for(const slot of ['lmb','rmb','q','e']){
  const m=p.kit[slot];if(!m)continue;
  assert.ok(m.nombre&&m.forma,p.id+' '+slot);
  assert.ok(!/hyper beam/i.test(m.nombre),p.id+' hyper beam fallback');
  assert.ok(!m.pendiente&&!m.torre2Unavailable&&!m.torre2RequiresTM,p.id+' '+slot);
  if(/solar beam/i.test(m.nombre))assert.ok(added.find(a=>a.id===p.id).tipos.includes('GRASS'));
 }
});
