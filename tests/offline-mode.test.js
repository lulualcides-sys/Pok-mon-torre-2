import test from 'node:test';
import assert from 'node:assert/strict';
import {OFFLINE_PATCHES,patchOffline} from '../tools/pokearena/offline-mode.mjs';

test('the server is cut at its single entry and a room by code still connects',async()=>{
 const src=OFFLINE_PATCHES['red.js'].map(p=>p.from).join('}');
 const out=patchOffline('red.js',src);
 assert.ok(!out.includes('localStorage.getItem(CLAVE_FICHA)'));
 const conectar=new Function(OFFLINE_PATCHES['red.js'][1].to);
 await assert.rejects(conectar.call({conectado:false}),/OFFLINE/);
 await conectar.call({conectado:true});
});
test('every patch replaces all its anchors and refuses a drifted client',()=>{
 for(const [file,list] of Object.entries(OFFLINE_PATCHES)){
  const src=list.map(p=>Array(p.times).fill(p.from).join('\n')).join('\n');
  const out=patchOffline(file,src);
  for(const p of list)if(!p.to.includes(p.from))assert.ok(!out.includes(p.from),p.label);
  assert.throws(()=>patchOffline(file,'x'),/drifted/);
 }
});
test('no offline screen asks for an account or a connection',()=>{
 for(const list of Object.values(OFFLINE_PATCHES))for(const p of list)
  assert.doesNotMatch(p.to,/LOG IN|NO CONNECTION|ONLINE ONLY|YOUR ACCOUNT/);
});
