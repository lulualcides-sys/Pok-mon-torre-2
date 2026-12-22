import test from 'node:test';
import assert from 'node:assert/strict';
import {cryFiles,patchCryLoader,FORM_CRIES,isAudio,patchCryVolume} from '../tools/pokearena/install-cries.mjs';
test('one cry per species plus the forms with their own',()=>{
 const f=Object.fromEntries(cryFiles(['0006','0006-0001','0006-shinyt2','0979','0052-0002']));
 assert.equal(f['0006'],6);assert.equal(f['0979'],979);assert.equal(f['0052-0002'],10161);
 assert.equal(f['0006-shinyt2'],undefined);
});
test('loader requests the species file for skins and keeps real form cries',async()=>{
 const src='const gritosPedidos=new Set,out=[];function prepararGritos(dexes){for(const d of dexes){if(!d||gritosPedidos.has(d))continue;gritosPedidos.add(d);out.push(d)}}';
 const run=new Function(patchCryLoader(src)+';return a=>{prepararGritos(a);return out}')();
 assert.deepEqual(run(['0006-shinyt2','0006',undefined,'0006-0001','0386-0002']),['0006','0006-0001','0386']);
 assert.throws(()=>patchCryLoader('x'));
 assert.equal(Object.keys(FORM_CRIES).length,14);
});
test('accepts Ogg and MP3, refuses error pages',()=>{
 const f=h=>Buffer.concat([Buffer.from(h),Buffer.alloc(2000)]);
 assert.ok(isAudio(f('OggS')));assert.ok(isAudio(f([0xff,0xfb,0x94])));assert.ok(isAudio(f('ID3')));
 assert.ok(!isAudio(f('<!DOCTYPE html>')));assert.ok(!isAudio(Buffer.from('OggS')));
});
test('cries play at a quarter of the volume the client asks for',()=>{
 const src='function grito(n,x,opciones={}){sfx(n,{pan:Math.max(-1,Math.min(1,(x-320)/400)),...opciones});return true}';
 const vols=[];const grito=new Function('sfx',patchCryVolume(src)+';return grito')((n,o)=>vols.push(o.vol));
 grito('a',320,{vol:.9});grito('a',320,{vol:.8});grito('a',320);
 assert.deepEqual(vols,[.225,.2,.25]);assert.throws(()=>patchCryVolume('x'));
});
