/* Pokémon Torre 2 — entrada cinematográfica de líderes, Elite 4 e Campeão
 * (lista 2, item 18). Somente apresentação: o payload da luta, o save e os
 * níveis não são tocados. Usa sprites FireRed reais do líder e do jogador e o
 * sprite PMD animado do Pokémon principal do líder.
 */
import {addRedPlayer,addFireRedNPC} from './frlg-npc.js';

export const BOSS_ENTRANCE_MS=4300;
const font=(size,color='#f8f3db',extra={})=>({
 fontFamily:'Pixelify Sans,monospace',fontSize:size+'px',fontStyle:'bold',
 color,stroke:'#060b1b',strokeThickness:3,...extra});
const ACCENT={
 brock:0xb8a038,misty:0x4aa8e8,surge:0xe8c030,erika:0x58c060,koga:0xa850c8,
 sabrina:0xd868b8,blaine:0xf08030,giovanni:0xb08050,lorelei:0x80d8f0,bruno:0xc87040,
 agatha:0x8860b8,lance:0xf06850,rival:0x6aa0f0
};

export function isBossEntrance(versus){
 return !!versus&&versus.title!=='REVANCHE'&&
  ['LÍDER DE GINÁSIO','ELITE FOUR','CAMPEÃO'].includes(versus.title)&&
  versus.kind!=='rival';
}

export function playBossEntrance(scene,match,onComplete,{quote=null,scheduler}={}){
 const versus=match?.torre2?.versus;
 if(!isBossEntrance(versus))return false;
 if(!scene?.add?.container||!scene.tweens?.add||typeof onComplete!=='function')return false;
 const W=640,H=360,GY=262,accent=ACCENT[versus.kind]||0xf5c542;
 const overlay=scene.add.container(0,0).setDepth(6500).setAlpha(0);
 overlay.setData('torre2-versus-intro',true).setData('torre2-boss-entrance',true);
 const g=scene.add.graphics();overlay.add(g);
 for(let i=0;i<12;i++){g.fillStyle(0x1a1226+i*0x010101,1).fillRect(0,i*18,W,18)}
 for(let y=200,r=0;y<H;y+=16,r++)for(let x=-(r%2)*24;x<W;x+=48)
  g.fillStyle((x/48+r)%2?0x3a2c24:0x30241e,1).fillRect(x,y,48,16);
 g.fillStyle(0x000000,.4).fillRect(0,200,W,2);
 const rays=scene.add.graphics();overlay.add(rays);
 const shadows=scene.add.graphics();overlay.add(shadows);
 const lines=scene.add.graphics();
 const bars=scene.add.graphics();
 const T=(x,y,s,size,color,extra)=>{const t=scene.add.text(x,y,s,font(size,color,extra)).setOrigin(.5);overlay.add(t);return t};
 // banner (top) — slides in once the Pokémon has landed
 const bn=scene.add.graphics();overlay.add(bn);
 const nameT=T(-300,72,versus.name,24,'#fff4c8',{strokeThickness:4}).setOrigin(0,.5);
 const roleT=T(-300,98,versus.title,10,'#e8eefc').setOrigin(0,.5);
 const cityT=T(-300,116,versus.city,9,'#'+accent.toString(16).padStart(6,'0')).setOrigin(0,.5);
 const bx={v:-400};
 // actors
 const me=addRedPlayer(scene,-70,GY,{scale:4,depth:0});
 const boss=addFireRedNPC(scene,versus.kind,W+90,GY,{scale:5,depth:0});
 if(me)overlay.add(me);
 if(boss){overlay.add(boss);boss.setFlipX(true)}
 const dust=[];
 const puff=(x,n,sp)=>{for(let i=0;i<n;i++)dust.push({x:x+(i-n/2)*8,y:GY-2,vx:(i-n/2)*sp,vy:-6-Math.random()*26,life:.6})};
 const shake=(ms,k)=>{try{scene.cameras.main.shake(ms,k)}catch{}};
 // the leader's main Pokémon (real animated PMD sprite, owned by an offscreen zone)
 const aceId=match?.torre2?.party?.foes?.at?.(-1)?.id||match?.party?.foes?.at?.(-1)?.id||null;
 let ace=null,aceOwner=null;
 const vs=T(W/2,H/2,'VS',64,'#ffd84a',{stroke:'#7a1010',strokeThickness:8}).setScale(0).setAngle(-8);
 const flash=scene.add.rectangle(W/2,H/2,W,H,0xfff1ce,0);overlay.add(flash);
 const shield=scene.add.zone(W/2,H/2,W,H).setInteractive();overlay.add(shield);
 let done=false,transition=null,rayT=0;
 const timers=[];
 const after=(ms,fn)=>{const t=scene.time.delayedCall(ms,()=>{if(!done)fn()});timers.push(t)};
 const cleanup=()=>{
  if(done)return false;done=true;
  transition?.cancel();timers.forEach(t=>t.remove?.(false));
  scene.events.off('shutdown',cleanup);scene.events.off('update',tick);
  aceOwner?.destroy?.();lines.destroy();bars.destroy();
  if(overlay.active)overlay.destroy(true);return true};
 const finish=()=>{if(!cleanup())return;onComplete()};
 const tick=(time,delta)=>{
  if(done)return;const dt=delta/1000;rayT+=dt;
  rays.clear();for(let i=0;i<10;i++){const a=rayT*.4+i*Math.PI*2/10;
   rays.fillStyle(accent,.06).fillTriangle(480,GY-60,480+Math.cos(a)*520,GY-60+Math.sin(a)*520,480+Math.cos(a+.1)*520,GY-60+Math.sin(a+.1)*520)}
  shadows.clear();[[me,34],[boss,38],[ace,54]].forEach(([e,w])=>{if(e?.active)shadows.fillStyle(0,.4).fillEllipse(e.x,GY+1,w*1.6,w*.28)});
  lines.clear();if(rayT<1.3)for(let i=0;i<14;i++){const y=50+((i*47)%260),x=W-((rayT*1400+i*90)%(W+200));lines.fillStyle(0xffffff,.18*(1-rayT/1.3)).fillRect(x,y,120,2)}
  bn.clear();if(bx.v>-399)bn.fillStyle(0x0b1426,.9).fillRect(bx.v,56,W*.62,72).fillStyle(accent,1).fillRect(bx.v,56,6,72).fillRect(bx.v,56,W*.62,3).fillTriangle(bx.v+W*.62,56,bx.v+W*.62+26,56,bx.v+W*.62,128);
  for(let i=dust.length-1;i>=0;i--){const d=dust[i];d.life-=dt;if(d.life<=0){dust.splice(i,1);continue}d.x+=d.vx*dt;d.y+=d.vy*dt;shadows.fillStyle(0xcfc2a8,Math.min(1,d.life*1.6)).fillRect(Math.round(d.x),Math.round(d.y),4,4)}
  bars.clear().fillStyle(0,1).fillRect(0,0,W,barH.v).fillRect(0,H-barH.v,W,barH.v);
 };
 const barH={v:0};
 bars.setDepth(6502);lines.setDepth(6501);
 scene.events.on('update',tick);
 scene.events.once('shutdown',cleanup);
 // timeline
 scene.tweens.add({targets:overlay,alpha:1,duration:140});
 scene.tweens.add({targets:barH,v:30,duration:380,ease:'Cubic.Out'});
 if(me)scene.tweens.add({targets:me,x:120,duration:520,delay:200,ease:'Cubic.Out'});
 if(boss)scene.tweens.add({targets:boss,x:540,duration:560,delay:650,ease:'Back.Out',onComplete:()=>{shake(180,.004);puff(520,10,14)}});
 after(1500,()=>{
  if(!aceId||typeof scene.pokemonIdleSprite!=='function')return;
  aceOwner=scene.pokemonIdleSprite(aceId,445,GY,150,6502,s=>{
   if(done){s.destroy();return}
   ace=s;s.y=GY-160;s.setAlpha(0);
   scene.tweens.add({targets:s,y:GY,alpha:1,duration:300,ease:'Bounce.Out',onComplete:()=>{shake(260,.007);puff(445,14,16)}});
  },'height');
 });
 after(1900,()=>{
  scene.tweens.add({targets:bx,v:0,duration:420,ease:'Cubic.Out'});
  [nameT,roleT,cityT].forEach((o,i)=>scene.tweens.add({targets:o,x:40,duration:420+i*60,delay:60,ease:'Cubic.Out'}));
 });
 after(2500,()=>{
  scene.tweens.add({targets:vs,scale:1,duration:260,ease:'Back.Out'});
  scene.tweens.add({targets:flash,alpha:{from:0,to:.4},duration:65,yoyo:true});
  scene.tweens.add({targets:vs,alpha:0,duration:350,delay:1000});
 });
 if(quote){
  const words=quote.split(' '),ls=['',''];
  for(const w of words){const k=ls[0].length+w.length<51?0:1;ls[k]+=(ls[k]?' ':'')+w}
  after(2900,()=>{
   const a=T(W/2,316,versus.name+': '+ls[0],11,'#fff0cd').setAlpha(0),b=T(W/2,334,ls[1]||'VAMOS BATALHAR!',11,'#cfe9ff').setAlpha(0);
   scene.tweens.add({targets:[a,b],alpha:1,duration:200});
  });
 }
 scene.tweens.add({targets:overlay,alpha:0,duration:200,delay:BOSS_ENTRANCE_MS-220});
 // tap to skip once the entrance is readable
 after(900,()=>shield.once('pointerdown',finish));
 transition=scheduler?scheduler(scene,finish,BOSS_ENTRANCE_MS):null;
 if(!transition){const t=scene.time.delayedCall(BOSS_ENTRANCE_MS,finish);transition={cancel:()=>t.remove(false)}}
 return true;
}
