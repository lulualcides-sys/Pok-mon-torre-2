import test from 'node:test';
import assert from 'node:assert/strict';
import {Mqtt} from '../tools/pokearena/multiplayer/torre2-mqtt.js';

// Fake WebSocket that behaves like a tiny MQTT 3.1.1 broker (QoS 0): checks
// that our client encodes CONNECT/SUBSCRIBE/PUBLISH and decodes PUBLISH.
const subs=new Map();
function reset(){subs.clear()}
const enc=new TextEncoder(),dec=new TextDecoder();
const rl=n=>{const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d)}while(n>0);return o};
class FakeWS{
 constructor(url,proto){this.url=url;this.proto=proto;this.readyState=0;this.dead=/dead/.test(url);
  queueMicrotask(()=>{if(this.dead){this.onerror?.();this.onclose?.();return}this.readyState=1;this.onopen?.()})}
 addEventListener(){}
 close(){this.readyState=3;for(const set of subs.values())set.delete(this)}
 send(buf){const p=new Uint8Array(buf);const type=p[0]>>4;let i=1,len=0,mul=1,d;do{d=p[i++];len+=(d&127)*mul;mul*=128}while(d&128);const body=p.slice(i,i+len);
  if(type===1){assert.equal(dec.decode(body.slice(2,6)),'MQTT');assert.equal(body[6],4);this.reply(new Uint8Array([0x20,2,0,0]))}
  if(type===8){const tl=(body[2]<<8)|body[3];const t=dec.decode(body.slice(4,4+tl));(subs.get(t)||subs.set(t,new Set()).get(t)).add(this);this.reply(new Uint8Array([0x90,3,body[0],body[1],0]))}
  if(type===3){const tl=(body[0]<<8)|body[1];const t=dec.decode(body.slice(2,2+tl));const pay=body.slice(2+tl);
   for(const c of subs.get(t)||[]){const b=[body[0],body[1],...body.slice(2,2+tl),...pay];c.reply(new Uint8Array([0x30,...rl(b.length),...b]))}}}
 reply(u8){queueMicrotask(()=>this.onmessage?.({data:u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength)}))}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('cliente MQTT: conecta, assina e entrega mensagem entre dois clientes (broker simulado)',async()=>{
 reset();globalThis.WebSocket=FakeWS;
 const got=[];const a=new Mqtt(['wss://ok.example/mqtt'],(t,m)=>got.push([t,m])),b=new Mqtt(['wss://ok.example/mqtt'],()=>{});
 a.sub('torre2-sala-v1-abcd');await a.connect();await b.connect();
 assert.ok(b.publish('torre2-sala-v1-abcd','{"t":"hello"}'));await wait(10);
 assert.deepEqual(got,[['torre2-sala-v1-abcd','{"t":"hello"}']]);
 a.close();b.close();
});
test('cliente MQTT: broker morto não impede o outro; sem broker, rejeita',async()=>{
 reset();globalThis.WebSocket=FakeWS;
 const dead=new Mqtt(['wss://dead.example/mqtt'],()=>{});
 await assert.rejects(dead.connect(),/nenhum servidor/);dead.close();
 const mixed=new Mqtt(['wss://dead.example/mqtt','wss://ok.example/mqtt'],()=>{});
 await mixed.connect();assert.equal(mixed.ready,true);mixed.close();
});
