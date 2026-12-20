/* Pokémon Torre 2 — minimal MQTT 3.1.1 client over WebSocket (QoS 0).
 * Used only for the room-code handshake (hello/offer/answer). Public brokers
 * are tried in order; the match itself stays a direct WebRTC link. */
const enc=new TextEncoder(),dec=new TextDecoder();
const str=s=>{const b=enc.encode(s);return [b.length>>8,b.length&255,...b]};
const rem=n=>{const o=[];do{let d=n%128;n=Math.floor(n/128);if(n>0)d|=128;o.push(d)}while(n>0);return o};
const pkt=(type,body)=>new Uint8Array([type,...rem(body.length),...body]);
export class Mqtt{
 constructor(urls,onMessage,onLink=()=>{}){this.urls=urls;this.onMessage=onMessage;this.onLink=onLink;this.ws=null;this.topics=new Set();this.closed=false;this.idx=0;this.tries=0;this.buf=new Uint8Array(0);this.id=1;this.ready=false;this.last=''}
 // Resolves when one broker accepts us; rejects if all fail.
 connect(){return new Promise((ok,fail)=>{this.first={ok,fail};this.attempt(0)})}
 attempt(n){
  if(this.closed)return;
  if(n>=this.urls.length){this.first?.fail(Error('nenhum servidor respondeu'));this.first=null;this.retry=setTimeout(()=>this.attempt(0),Math.min(8000,1500*(++this.tries)));return}
  const url=this.urls[(this.idx+n)%this.urls.length];let done=false;
  const next=why=>{if(done)return;done=true;this.last=url.replace(/^wss:\/\//,'').replace(/[:/].*$/,'')+': '+why;this.ready=false;this.onLink(false);try{ws.close()}catch{}
   if(this.first)this.attempt(n+1);else if(!this.closed)this.retry=setTimeout(()=>this.attempt(0),Math.min(8000,1500*(++this.tries)))};
  let ws;try{ws=this.ws=new WebSocket(url,'mqtt')}catch(e){return next(String(e?.message||e))}
  ws.binaryType='arraybuffer';this.buf=new Uint8Array(0);
  const t=setTimeout(()=>next('sem resposta'),6000);
  ws.onopen=()=>{ws.send(pkt(0x10,[...str('MQTT'),4,2,0,60,...str('t2'+Math.random().toString(36).slice(2,12))]))};
  ws.onerror=()=>next('erro de conexão');ws.onclose=()=>next('desconectou');
  ws.onmessage=e=>{const a=new Uint8Array(e.data);const b=new Uint8Array(this.buf.length+a.length);b.set(this.buf);b.set(a,this.buf.length);this.buf=b;
   for(;;){const p=this.buf;if(p.length<2)break;let len=0,mul=1,i=1,d;do{if(i>=p.length)return;d=p[i++];len+=(d&127)*mul;mul*=128}while(d&128);
    if(p.length<i+len)break;const type=p[0]>>4,body=p.slice(i,i+len);this.buf=p.slice(i+len);
    if(type===2){if(body[1]!==0)return next('recusou ('+body[1]+')');clearTimeout(t);this.ready=true;this.tries=0;this.idx=this.urls.indexOf(url)<0?0:this.urls.indexOf(url);
     this.ping=setInterval(()=>{try{ws.send(new Uint8Array([0xC0,0]))}catch{}},30000);ws.addEventListener('close',()=>clearInterval(this.ping));
     for(const tp of this.topics)this.sub(tp);this.onLink(true);this.first?.ok();this.first=null}
    else if(type===3){const tl=(body[0]<<8)|body[1];const topic=dec.decode(body.slice(2,2+tl));this.onMessage(topic,dec.decode(body.slice(2+tl)))}}};
 }
 sub(topic){this.topics.add(topic);if(this.ready){const id=this.id++;this.ws.send(pkt(0x82,[id>>8,id&255,...str(topic),0]))}}
 publish(topic,text){if(!this.ready)return false;try{this.ws.send(pkt(0x30,[...str(topic),...enc.encode(text)]));return true}catch{return false}}
 close(){this.closed=true;clearTimeout(this.retry);clearInterval(this.ping);try{this.ws?.close()}catch{}}
}
