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
test('the worker stores a copy before the page reads the body and keeps files between releases',async()=>{
 const {serviceWorker}=await import('../tools/pokearena/torre2-pwa.mjs');
 const on={},stores={};
 const caches={open:async n=>{const m=stores[n]??=new Map;return{put:async(k,r)=>{m.set(String(k.url??k),await r.text())},add:async()=>{},match:async k=>m.get(String(k.url??k))}},
  keys:async()=>Object.keys(stores),delete:async n=>delete stores[n],
  match:async k=>{for(const m of Object.values(stores))if(m.has(k))return new Response(m.get(k))}};
 let online=true;
 const self={location:{origin:'https://x.test'},addEventListener:(n,f)=>on[n]=f,skipWaiting(){},clients:{claim(){}}};
 new Function('self','caches','fetch','Response','URL',serviceWorker('src-0123456789'))(self,caches,async()=>{if(!online)throw Error('off');return new Response('v1')},Response,URL);
 const ask=async url=>{let r;const w=[];on.fetch({request:{method:'GET',url},respondWith:p=>r=p,waitUntil:p=>w.push(p)});const t=await(await r).text();await Promise.all(w);return t};
 await ask('https://x.test/arena2d/version.json?t=1');
 stores['torre2-src-old']=new Map;let done;on.activate({waitUntil:p=>done=p});await done;
 assert.ok(!stores['torre2-src-old']);
 online=false;
 assert.equal(await ask('https://x.test/arena2d/version.json?t=2'),'v1');
});
