/* Torre 2 — visual preview of status effects and cutscenes (owner list 2,
 * items 15 and 18). PROTOTYPE FOR APPROVAL: it is a stand-alone scene that is
 * not wired into any battle, save or menu. It only uses already approved
 * portraits and plain Phaser shapes (nearest-neighbour pixels, no new art).
 */
import {ANCHO,ALTO} from "../config.js";
import {requestCardPortrait} from "./card-portrait-cache.js";
import {buscar} from "../datos.js";

const FONTE={fontFamily:"'Pixelify Sans',monospace"};
const key=dex=>"torre2-portrait-"+String(dex).padStart(4,"0");
const url=dex=>"assets/pmd/"+String(dex).padStart(4,"0")+"/portrait.png";
export const STATUS_FX=Object.freeze(["veneno","queimadura","sono","confusao","paralisia","congelado"]);
const NOME={veneno:"VENENO",queimadura:"QUEIMADURA",sono:"SONO",confusao:"CONFUSÃO",paralisia:"PARALISIA",congelado:"CONGELADO"};
const TINT={veneno:0xd9a0ff,queimadura:0xffb08a,sono:0x9fb4ff,confusao:0xffffff,paralisia:0xfff2a0,congelado:0xbfeaff};

export class FxLab extends Phaser.Scene{
 constructor(){super("fxlab")}
 init(d){this.d=d||{}}
 create(){
  const W=ANCHO,H=ALTO;
  this.cameras.main.setBackgroundColor(0x0b1426);
  this.layer=this.add.container(0,0).setDepth(5);
  this.title=this.add.text(W/2,16,"",{...FONTE,fontSize:"16px",color:"#f5c542"}).setOrigin(.5).setDepth(20);
  this.sub=this.add.text(W/2,H-14,"",{...FONTE,fontSize:"10px",color:"#8aa0c8"}).setOrigin(.5).setDepth(20);
  this.input.keyboard?.on("keydown-ESC",()=>this.scene.start("titulo"));
  STATUS_FX.forEach((s,i)=>this.input.keyboard?.on("keydown-"+["ONE","TWO","THREE","FOUR","FIVE","SIX"][i],()=>this.showStatus(s)));
  this.input.keyboard?.on("keydown-E",()=>this.evolution("charmander","charmeleon"));
  this.input.keyboard?.on("keydown-B",()=>this.bossIntro());
  if(this.d.auto!==false)this.runDemo();
 }
 dexOf(id){const {def,etapa}=buscar(id);const st=etapa>0?def.evoluciones?.[etapa-1]:def;return st?.dex||def.dex}
 portrait(id,x,y,size,depth=6){
  const dex=this.dexOf(id),k=key(dex),holder={img:null};
  const make=()=>{if(holder.img||!this.textures.exists(k))return;holder.img=this.mark(this.add.image(x,y,k).setDisplaySize(size,size).setDepth(depth))};
  requestCardPortrait(this,k,url(dex),make);make();
  holder.ready=()=>!!holder.img;
  return holder;
 }
 clear(){this.layer.removeAll(true);this.tweens.killAll();this.time.removeAllEvents();this.children.list.filter(o=>o.getData?.("fx")).forEach(o=>o.destroy())}
 mark(o){o.setData("fx",true);return o}
 // --- Real sprites (same loaders as the campaign: PMD idle + FireRed NPC) -----
 mon(id,x,groundY,height,depth=6,cb=null){
  const {def,etapa}=buscar(id);const st=etapa>0?def.evoluciones?.[etapa-1]:def;
  const dex=String(st?.dex||def.dex).padStart(4,"0");
  const idle=this.registry.get("manifiesto")?.[dex]?.anims?.Idle;if(!idle)return null;
  const key="torre2-fxidle-"+dex,anim=key+"-a";
  const show=()=>{if(!this.textures.exists(key))return;this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
   const n=Math.max(1,idle.durations?.length||1);
   if(!this.anims.exists(anim))this.anims.create({key:anim,repeat:-1,frames:Array.from({length:n},(_,i)=>({key,frame:i,duration:Math.round((idle.durations?.[i]||8)*1000/60)}))});
   let row=idle.fh-1,top=0;try{const cv=document.createElement("canvas");cv.width=idle.fw;cv.height=idle.fh;const cx=cv.getContext("2d",{willReadFrequently:true});
    cx.drawImage(this.textures.get(key).getSourceImage(),0,0,idle.fw,idle.fh,0,0,idle.fw,idle.fh);const px=cx.getImageData(0,0,idle.fw,idle.fh).data;
    let y0=idle.fh;for(let r=0;r<idle.fh;r++)for(let c=0;c<idle.fw;c++)if(px[(r*idle.fw+c)*4+3]>40){if(r<y0)y0=r;row=r}top=y0}catch{}
   const vis=Math.max(1,row-top+1),sc=Math.max(1,Math.round(height/vis*2)/2);
   const spr=this.mark(this.add.sprite(x,groundY,key,0).setOrigin(.5,(row+1)/idle.fh).setScale(sc).setDepth(depth).play(anim));
   spr.fxHeight=vis*sc;cb?.(spr)};
  if(this.textures.exists(key))show();
  else{this.load.once("filecomplete-spritesheet-"+key,show);this.load.spritesheet(key,"assets/pmd/"+idle.file,{frameWidth:idle.fw,frameHeight:idle.fh});if(!this.load.isLoading())this.load.start()}
  return true;
 }
 npc(id,x,groundY,scale,depth=6,cb=null){
  const key="frlg-npc-"+id;
  const show=()=>{if(!this.textures.exists(key))return;const t=this.textures.get(key);t.setFilter(Phaser.Textures.FilterMode.NEAREST);
   if(!t.has("front"))t.add("front",0,0,0,16,32);
   const im=this.mark(this.add.image(x,groundY,key,"front").setOrigin(.5,1).setScale(scale).setDepth(depth));cb?.(im)};
  if(this.textures.exists(key))show();else{this.load.once("filecomplete-image-"+key,show);this.load.image(key,"assets/ui/frlg/npc/"+id+".png");if(!this.load.isLoading())this.load.start()}
 }
 arena(){
  const W=ANCHO,H=ALTO,g=this.mark(this.add.graphics().setDepth(1));
  for(let i=0;i<12;i++){g.fillStyle(0x16294a+i*0x010203,1).fillRect(0,i*17,W,17)}
  g.fillStyle(0x24406e,1).fillRect(0,196,W,H-196);
  for(let y=196,r=0;y<H;y+=14,r++)for(let x=-(r%2)*20;x<W;x+=40)g.fillStyle((x/40+r)%2?0x2b4a7c:0x264373,1).fillRect(x,y,40,14);
  g.fillStyle(0x0b1426,.5).fillRect(0,196,W,2);return g;
 }
 // --- Status effects (item 15) -------------------------------------------------
 // Each effect is pixel-art particles drawn over the REAL animated sprite, with
 // an apply burst, a steady loop and a cure burst (6s cycle). Visual only.
 showStatus(kind,id="bulbasaur"){
  this.stopStatus();this.clear();this.arena();
  const W=ANCHO,H=ALTO,cx=W/2,gy=262,hgt=124,CYC=6;
  this.title.setText(NOME[kind]);this.sub.setText("pré-visualização · só efeito visual, sem mudar a mecânica · sprite real da batalha");
  const back=this.mark(this.add.graphics().setDepth(4)),front=this.mark(this.add.graphics().setDepth(9));
  const shadow=this.mark(this.add.graphics().setDepth(3));
  const px=(g,x,y,w,h,c,a=1)=>g.fillStyle(c,a).fillRect(Math.round(x),Math.round(y),w,h);
  // battle-style HUD plate
  const hud=this.mark(this.add.graphics().setDepth(12));
  hud.fillStyle(0x0b1426,.92).fillRoundedRect(30,40,200,44,6).lineStyle(2,0x3a5a8c,1).strokeRoundedRect(30,40,200,44,6);
  this.mark(this.add.text(40,45,id.toUpperCase(),{...FONTE,fontSize:"12px",color:"#e8eefc"}).setDepth(13));
  hud.fillStyle(0x1b2c4a,1).fillRect(40,66,120,8).fillStyle(0x4ade80,1).fillRect(41,67,96,6);
  const BAD={veneno:["PSN",0xa040d8],queimadura:["BRN",0xe8602a],sono:["SLP",0x6b7fb8],confusao:["CNF",0xe8c030],paralisia:["PAR",0xd8b820],congelado:["FRZ",0x6cc8e8]}[kind];
  const badge=this.mark(this.add.graphics().setDepth(13)),badgeT=this.mark(this.add.text(176,68,BAD[0],{...FONTE,fontSize:"11px",color:"#fff"}).setOrigin(.5).setDepth(14));
  let spr=null;this.mon(id,cx,gy,hgt,6,s=>{spr=s});
  const parts=[],pops=[];
  const pop=(txt,col)=>{const t=this.mark(this.add.text(cx,gy-hgt-14,txt,{...FONTE,fontSize:"16px",color:col,stroke:"#000",strokeThickness:3}).setOrigin(.5).setDepth(15));
   this.tweens.add({targets:t,y:t.y-26,alpha:0,duration:1100,ease:"Cubic.Out",onComplete:()=>t.destroy()})};
  const R=Math.random,rr=(a,b)=>a+R()*(b-a);
  const add=o=>parts.push({life:1,max:1,vx:0,vy:0,...o,max:o.life});
  const burst=(n,col,spread=60,up=40)=>{for(let i=0;i<n;i++){const a=R()*Math.PI*2;add({k:"sq",x:cx,y:gy-hgt/2,vx:Math.cos(a)*rr(30,spread),vy:Math.sin(a)*rr(30,spread)-up*.3,life:rr(.5,.9),c:col,s:3})}};
  const t0=this.time.now;let lastC=-1,acc=0;
  const flame=(g,x,y,w,h,t,a)=>{const cols=[0xe8412a,0xff8a2a,0xffe36a];
   cols.forEach((c,ci)=>{const ww=w*(1-ci*.32),hh=h*(1-ci*.28);const n=Math.max(3,Math.round(hh/2));
    for(let i=0;i<n;i++){const r=i/n,wi=ww*Math.pow(1-r,.8)*(.55+.45*Math.min(1,r*4)),sw=Math.sin(t*9+r*3+x)*r*3;
     g.fillStyle(c,a).fillRect(Math.round(x-wi/2+sw),Math.round(y-i*2),Math.max(2,Math.round(wi)),2)}})};
  const star=(g,x,y,s,c)=>{g.fillStyle(c,1).fillRect(Math.round(x-s),Math.round(y-1),s*2+1,3).fillRect(Math.round(x-1),Math.round(y-s),3,s*2+1)};
  const glyph=(g,x,y,s,c,a)=>{ // pixel "Z"
   g.fillStyle(c,a);g.fillRect(x,y,s*4,s);g.fillRect(x+s*3,y+s,s,s);g.fillRect(x+s*2,y+s*2,s,s);g.fillRect(x+s,y+s*3,s,s);g.fillRect(x,y+s*4,s*4,s)};
  this.events.on("update",this.upd=(time,delta)=>{
   if(!spr||!spr.active)return;
   const dt=Math.min(.05,delta/1000),el=(this.time.now-t0)/1000,t=el%CYC,cyc=Math.floor(el/CYC);
   back.clear();front.clear();shadow.clear();
   badge.clear();const showBadge=t>.5&&t<CYC-.6;if(showBadge)badge.fillStyle(BAD[1],1).fillRoundedRect(158,62,36,16,3);badgeT.setVisible(showBadge);
   shadow.fillStyle(0x000000,.35).fillEllipse(cx,gy+1,hgt*.9,hgt*.16);
   const act=t>.5&&t<CYC-.7;
   if(cyc!==lastC||t<.02){}
   if(Math.floor((el-dt)/CYC)!==cyc||el<dt){} 
   // events at cycle boundaries
   if(this._ph!==cyc*10+(t<.5?0:t<CYC-.7?1:2)){const ph=t<.5?0:t<CYC-.7?1:2;this._ph=cyc*10+ph;
    if(ph===0){pop({veneno:"ENVENENADO!",queimadura:"QUEIMADO!",sono:"ADORMECEU!",confusao:"CONFUSO!",paralisia:"PARALISADO!",congelado:"CONGELADO!"}[kind],"#ffe27a");burst(18,BAD[1],90)}
    if(ph===2){pop("RECUPEROU!","#9dffb0");burst(24,0xffffff,110,80);if(kind==="congelado")for(let i=0;i<14;i++)add({k:"shard",x:cx+rr(-30,30),y:gy-hgt/2+rr(-40,40),vx:rr(-120,120),vy:rr(-140,-20),g:300,life:rr(.7,1.1),c:0xbfeaff,s:rr(3,6)})}}
   spr.clearTint();spr.setAngle(0);spr.setAlpha(1);spr.x=cx;
   if(kind!=="congelado"&&spr.anims.isPaused)spr.anims.resume();
   const A=act?1:0,ramp=Math.min(1,Math.max(0,t<.5?t/.5:(CYC-.7-t<.4?(CYC-.7-t)/.4:1)));
   const mix=(c1,c2,k)=>{const r=((c1>>16&255)*(1-k)+(c2>>16&255)*k)|0,g2=((c1>>8&255)*(1-k)+(c2>>8&255)*k)|0,b=((c1&255)*(1-k)+(c2&255)*k)|0;return r<<16|g2<<8|b};
   const pulse=.5+.5*Math.sin(el*5);
   if(kind==="veneno"){
    spr.setTint(mix(0xffffff,0xc070f0,ramp*(.45+.2*pulse)));
    shadow.fillStyle(0x8a2be2,.35*ramp).fillEllipse(cx,gy+1,hgt*(.9+.15*pulse),hgt*.2);
    acc+=dt;while(acc>.12&&ramp>.2){acc-=.12;add({k:"bub",x:cx+rr(-30,30),y:gy-rr(0,hgt*.7),vy:-rr(22,44),life:rr(1.2,2),c:R()<.5?0xb64cff:0x7ee05a,s:rr(3,6),ph:R()*6})}
    if(ramp>.2&&R()<.2)add({k:"drop",x:cx+rr(-26,26),y:gy-hgt*.7,vy:20,g:160,life:.7,c:0x9c3fd8,s:3});
   }
   if(kind==="queimadura"){
    spr.setTint(mix(0xffffff,0xff6a3a,ramp*(.35+.25*pulse)));spr.setScale(spr.scaleX,spr.scaleY);
    acc+=dt;while(acc>.05&&ramp>.2){acc-=.05;add({k:"flame",x:cx+rr(-34,34),y:gy-rr(0,hgt*.55),vy:-rr(30,60),life:rr(.5,.9),w:rr(8,15),h:rr(14,26)});if(R()<.5)add({k:"sq",x:cx+rr(-30,30),y:gy-rr(10,hgt),vx:rr(-10,10),vy:-rr(40,90),life:rr(.6,1.2),c:R()<.5?0xffd23c:0xff7a2a,s:2})}
   }
   if(kind==="sono"){
    spr.setTint(mix(0xffffff,0x6070c0,ramp*.55));spr.y=gy+Math.sin(el*1.6)*1.5*ramp;spr.setAngle(Math.sin(el*1.1)*3*ramp);
    front.fillStyle(0x0a1230,.22*ramp).fillRect(0,0,W,H);
    acc+=dt;while(acc>1.1&&ramp>.2){acc-=1.1;add({k:"z",x:cx+hgt*.22,y:gy-hgt*.85,vx:14,vy:-16,life:2.4,s:2,c:0xdfe8ff})}
   }
   if(kind==="confusao"){
    spr.setAngle(Math.sin(el*4)*7*ramp);spr.x=cx+Math.sin(el*3.2)*5*ramp;
    const n=4;for(let i=0;i<n;i++){const a=el*3.4+i*Math.PI*2/n,ex=cx+Math.cos(a)*30,ey=gy-hgt-6+Math.sin(a)*8;
     (Math.sin(a)>0?front:back).fillStyle(0,0);star(Math.sin(a)>0?front:back,ex,ey,Math.sin(a)>0?4:3,[0xffe35a,0xff9ad0,0x7ae0ff,0xb8ff7a][i])}
    if(ramp>.2&&Math.floor(el*1.4)!==Math.floor((el-dt)*1.4))add({k:"q",x:cx+rr(-20,20),y:gy-hgt-18,vy:-14,life:1.2,c:0xffffff});
   }
   if(kind==="paralisia"){
    const k=(Math.floor(el*12)%5===0)&&ramp>.2;
    spr.setTint(k?0xffffa0:mix(0xffffff,0xfff070,ramp*.25));if(k)spr.x=cx+(R()<.5?-2:2);
    if(ramp>.2&&Math.floor(el*7)!==Math.floor((el-dt)*7)){const sx=cx+rr(-44,44),sy=gy-rr(10,hgt);let ax=sx,ay=sy;const pts=[[ax,ay]];for(let i=0;i<5;i++){ax+=rr(-12,12);ay+=rr(-10,12);pts.push([ax,ay])}add({k:"arc",pts,life:.16,c:0xffe84a})}
    if(ramp>.2&&R()<.25)add({k:"sq",x:cx+rr(-40,40),y:gy-rr(10,hgt),vx:rr(-40,40),vy:rr(-60,0),life:.4,c:0xfff6a0,s:2});
   }
   if(kind==="congelado"){
    spr.setTint(mix(0xffffff,0x8fd8ff,ramp*.6));if(ramp>.5)spr.anims.pause();else if(spr.anims.isPaused)spr.anims.resume();
    const bw=hgt*.95,bh=hgt+10,bx=cx-bw/2,by=gy-bh+4;
    if(ramp>.05){const a=Math.min(1,ramp);
     front.fillStyle(0xbfeaff,.30*a).fillRect(bx,by,bw,bh);front.fillStyle(0xe8f8ff,.45*a).fillRect(bx,by,bw,4).fillRect(bx,by,4,bh);
     front.fillStyle(0x6cb4d8,.55*a).fillRect(bx,by+bh-4,bw,4).fillRect(bx+bw-4,by,4,bh);
     for(let i=0;i<3;i++){front.fillStyle(0xffffff,.35*a).fillRect(bx+10+i*20,by+8+i*4,6,bh*.45-i*8)}
     if(Math.sin(el*6)>.4)star(front,bx+bw*.75,by+bh*.25,3,0xffffff);if(Math.sin(el*5+2)>.5)star(front,bx+bw*.2,by+bh*.6,2,0xffffff)}
    acc+=dt;while(acc>.18&&ramp>.2){acc-=.18;add({k:"mist",x:cx+rr(-40,40),y:gy-2,vy:-rr(6,14),vx:rr(-8,8),life:rr(1,1.6),s:rr(6,12)})}
   }
   // particle update/draw
   for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life-=dt;if(q.life<=0){parts.splice(i,1);continue}
    q.x+=q.vx*dt+(q.k==="bub"?Math.sin(el*5+q.ph)*.4:0);q.vy+=(q.g||0)*dt;q.y+=q.vy*dt;const a=Math.min(1,q.life/q.max*2.2);
    if(q.k==="sq")px(front,q.x,q.y,q.s,q.s,q.c,a);
    else if(q.k==="bub"){const s=Math.round(q.s);front.lineStyle(1,q.c,a).strokeRect(Math.round(q.x),Math.round(q.y),s*2,s*2);px(front,q.x+1,q.y+1,2,2,0xffffff,a*.7)}
    else if(q.k==="drop"){px(front,q.x,q.y,3,5,q.c,a)}
    else if(q.k==="flame"){flame(front,q.x,q.y,q.w*a,q.h*a,el+q.x,Math.min(1,a*1.2))}
    else if(q.k==="z"){const sc=2+Math.round((1-q.life/q.max)*2);glyph(front,Math.round(q.x+Math.sin(el*2+q.y)*3),Math.round(q.y),sc,q.c,a)}
    else if(q.k==="q"){q.t=this.mark(q.t||this.add.text(q.x,q.y,"?",{...FONTE,fontSize:"20px",color:"#fff",stroke:"#000",strokeThickness:3}).setDepth(15));q.t.setPosition(q.x,q.y).setAlpha(a);if(q.life-dt<=0)q.t.destroy()}
    else if(q.k==="arc"){front.lineStyle(4,0xfff6a0,.55).beginPath();q.pts.forEach((p,j)=>j?front.lineTo(p[0],p[1]):front.moveTo(p[0],p[1]));front.strokePath();
     front.lineStyle(2,0xffe84a,1).beginPath();q.pts.forEach((p,j)=>j?front.lineTo(p[0],p[1]):front.moveTo(p[0],p[1]));front.strokePath()}
    else if(q.k==="shard"){front.fillStyle(q.c,a).fillTriangle(q.x,q.y,q.x+q.s,q.y+q.s*.4,q.x+q.s*.3,q.y+q.s)}
    else if(q.k==="mist"){back.fillStyle(0xdff4ff,.22*a).fillRect(Math.round(q.x),Math.round(q.y),Math.round(q.s*1.6),Math.round(q.s*.7))}}
  });
  this.fxCleanup=()=>{this.events.off("update",this.upd);parts.forEach(q=>q.t?.destroy())};
 }
 stopStatus(){this.fxCleanup?.();this.fxCleanup=null;this._ph=null}
 // --- Evolution cutscene (item 18) --------------------------------------------
 evolution(from,to){
  this.stopStatus();this.clear();
  const x=ANCHO/2,y=ALTO/2+6,size=128;this.mark(this.add.rectangle(x,y,size+8,size+8,0x15243f).setStrokeStyle(2,0x3a5a8c).setDepth(5));
  this.title.setText("EVOLUÇÃO");this.sub.setText("pré-visualização · sprites já aprovados, sem mudar nenhuma regra");
  const a=this.portrait(from,x,y,size,6),b=this.portrait(to,x,y,size,6);
  const glow=this.mark(this.add.rectangle(x,y,size,size,0xffffff,0).setDepth(7));const white=this.mark(this.add.rectangle(x,y,size,size,0xffffff,0).setDepth(8));
  const msg=this.mark(this.add.text(x,ALTO-44,"O que? "+from.toUpperCase()+" está evoluindo!",{...FONTE,fontSize:"13px",color:"#e8eefc"}).setOrigin(.5).setDepth(12));
  const rings=this.mark(this.add.graphics().setDepth(5));
  this.time.delayedCall(80,()=>b.img?.setVisible(false));
  let phase=0;const t0=this.time.now;
  this.events.on("update",this.upd=()=>{
   const t=(this.time.now-t0)/1000;rings.clear();
   if(t<3.2){const f=Math.min(1,t/3.2);const flick=Math.sin(t*(6+f*26))>0;
    if(a.img){a.img.setVisible(true);b.img?.setVisible(flick&&f>.4);if(b.img&&flick)b.img.setAlpha(.55)}
    white.setAlpha(flick?f*.75:0);glow.setAlpha(f*.25);
    for(let i=0;i<3;i++){const r=((t*60+i*40)%120);rings.lineStyle(2,0xcfe8ff,Math.max(0,1-r/120)*f).strokeCircle(x,y,20+r)}}
   else if(t<3.8){if(!phase){phase=1;a.img?.setVisible(false);b.img?.setVisible(true).setAlpha(1);white.setAlpha(1);this.tweens.add({targets:white,alpha:0,duration:500});this.cameras.main.flash(260,255,255,255);msg.setText(from.toUpperCase()+" evoluiu para "+to.toUpperCase()+"!");
     for(let i=0;i<22;i++){const ang=Math.random()*Math.PI*2,sp=60+Math.random()*90,px=this.mark(this.add.rectangle(x,y,4,4,0xfff2a0).setDepth(9));
      this.tweens.add({targets:px,x:x+Math.cos(ang)*sp,y:y+Math.sin(ang)*sp,alpha:0,duration:700,onComplete:()=>px.destroy()})}}}
   else{if(phase===1){phase=2;glow.setAlpha(0);this.tweens.add({targets:b.img,scale:b.img.scale*1.08,yoyo:true,duration:260})}}
  });
  this.fxCleanup=()=>this.events.off("update",this.upd);
 }
 // --- Boss / leader entrance (item 18) — real FireRed leader + real PMD Pokémon
 bossIntro(name="BROCK",role="LÍDER DO GINÁSIO DE PEWTER",id="onix",npcId="brock",typeTxt="TIPO PEDRA",accent=0xb8a038){
  this.stopStatus();this.clear();
  const W=ANCHO,H=ALTO,gy=262;
  this.title.setText("");this.sub.setText("pré-visualização · líder e Pokémon com os sprites reais do jogo");
  const bg=this.mark(this.add.graphics().setDepth(1));
  for(let i=0;i<12;i++)bg.fillStyle(0x1a1226+i*0x010101,1).fillRect(0,i*18,W,18);
  for(let y=200,r=0;y<H;y+=16,r++)for(let x=-(r%2)*24;x<W;x+=48)bg.fillStyle((x/48+r)%2?0x3a2c24:0x30241e,1).fillRect(x,y,48,16);
  bg.fillStyle(0x000000,.4).fillRect(0,200,W,2);
  const rays=this.mark(this.add.graphics().setDepth(2));
  const dark=this.mark(this.add.rectangle(W/2,H/2,W,H,0x000000,1).setDepth(30));this.tweens.add({targets:dark,alpha:0,duration:350});
  const top=this.mark(this.add.rectangle(W/2,-24,W,48,0).setDepth(25)),bot=this.mark(this.add.rectangle(W/2,H+24,W,48,0).setDepth(25));
  this.tweens.add({targets:top,y:24,duration:380,ease:"Cubic.Out"});this.tweens.add({targets:bot,y:H-24,duration:380,ease:"Cubic.Out"});
  const g=this.mark(this.add.graphics().setDepth(7));
  const lines=this.mark(this.add.graphics().setDepth(20));
  // shadows
  const sh=this.mark(this.add.graphics().setDepth(4));
  const ents={};
  // player (left), leader (right, slides in), Pokémon (centre-right, drops/slides in)
  this.npc("red_normal",120,gy,4,6,im=>{ents.me=im;im.x=-60;this.tweens.add({targets:im,x:120,duration:520,delay:200,ease:"Cubic.Out"})});
  this.npc(npcId,W+80,gy,5.5,6,im=>{ents.boss=im;this.tweens.add({targets:im,x:470,duration:560,delay:650,ease:"Back.Out",onComplete:()=>{this.cameras.main.shake(180,.004);for(let i=0;i<10;i++)dust.push({x:440+i*6,y:gy-2,vx:(i-5)*14,vy:-rr(10,30),life:.6})}})});
  const rr=(a,b)=>a+Math.random()*(b-a),dust=[];
  this.time.delayedCall(1500,()=>this.mon(id,350,gy,150,7,s=>{ents.mon=s;s.y=gy-160;s.setAlpha(0);this.tweens.add({targets:s,y:gy,alpha:1,duration:300,ease:"Bounce.Out",onComplete:()=>{this.cameras.main.shake(260,.007);for(let i=0;i<14;i++)dust.push({x:360+(i-7)*10,y:gy-2,vx:(i-7)*16,vy:-rr(10,40),life:.7})}})}));
  // banner
  const bn=this.mark(this.add.graphics().setDepth(21));const nm=this.mark(this.add.text(-300,72,name,{...FONTE,fontSize:"28px",color:"#fff4c8",stroke:"#000",strokeThickness:4}).setOrigin(0,.5).setDepth(23));
  const rl=this.mark(this.add.text(-300,98,role,{...FONTE,fontSize:"11px",color:"#e8eefc",stroke:"#000",strokeThickness:3}).setOrigin(0,.5).setDepth(23));
  const ty=this.mark(this.add.text(-300,116,typeTxt,{...FONTE,fontSize:"10px",color:"#"+accent.toString(16).padStart(6,"0")}).setOrigin(0,.5).setDepth(23));
  const bx={v:-380};this.time.delayedCall(1900,()=>{this.tweens.add({targets:bx,v:0,duration:420,ease:"Cubic.Out"});[nm,rl,ty].forEach((o,i)=>this.tweens.add({targets:o,x:40,duration:420+i*60,delay:60,ease:"Cubic.Out"}))});
  const vs=this.mark(this.add.text(W/2,H/2-40,"VS",{...FONTE,fontSize:"64px",color:"#ffd84a",stroke:"#7a1010",strokeThickness:8}).setOrigin(.5).setDepth(24).setScale(0).setAngle(-8));
  this.time.delayedCall(2500,()=>{this.cameras.main.flash(180,255,255,255);this.tweens.add({targets:vs,scale:1,duration:260,ease:"Back.Out"});this.tweens.add({targets:vs,alpha:0,duration:350,delay:1100})});
  const t0=this.time.now;
  this.events.on("update",this.upd=(time,delta)=>{const t=(this.time.now-t0)/1000,dt=delta/1000;
   rays.clear();for(let i=0;i<10;i++){const a=t*.4+i*Math.PI*2/10;rays.fillStyle(accent,.06);rays.fillTriangle(470,gy-60,470+Math.cos(a)*520,gy-60+Math.sin(a)*520,470+Math.cos(a+.1)*520,gy-60+Math.sin(a+.1)*520)}
   sh.clear();[[ents.me,34],[ents.boss,38],[ents.mon,54]].forEach(([e,w])=>{if(e?.active)sh.fillStyle(0,.4).fillEllipse(e.x,gy+1,w*1.6,w*.28)});
   // speed lines (first 1.2s)
   lines.clear();if(t<1.5){for(let i=0;i<14;i++){const y=50+((i*47)%260),x=W-((t*1400+i*90)%(W+200));lines.fillStyle(0xffffff,.18*(1-t/1.5)).fillRect(x,y,120,2)}}
   bn.clear();if(bx.v>-379){bn.fillStyle(0x0b1426,.9).fillRect(bx.v,56,W*.62,72).fillStyle(accent,1).fillRect(bx.v,56,6,72).fillRect(bx.v,56,W*.62,3);bn.fillTriangle(bx.v+W*.62,56,bx.v+W*.62+26,56,bx.v+W*.62,128)}
   g.clear();for(let i=dust.length-1;i>=0;i--){const d=dust[i];d.life-=dt;if(d.life<=0){dust.splice(i,1);continue}d.x+=d.vx*dt;d.y+=d.vy*dt;g.fillStyle(0xcfc2a8,d.life*1.4).fillRect(Math.round(d.x),Math.round(d.y),4,4)}
   if(ents.boss?.active&&t>1.3)ents.boss.y=gy+Math.sin(t*3)*1;
  });
  this.fxCleanup=()=>this.events.off("update",this.upd);
 }
 runDemo(){
  const seq=[];
  STATUS_FX.forEach(s=>seq.push([3000,()=>{this.stopStatus();this.showStatus(s)}]));
  seq.push([6200,()=>this.evolution("charmander","charmeleon")]);
  seq.push([4200,()=>this.bossIntro("BROCK","PEWTER GYM LEADER","onix")]);
  seq.push([3500,()=>{this.stopStatus();this.clear();this.title.setText("FIM");this.sub.setText("")}]);
  let i=0;const next=()=>{const s=seq[i++];if(!s)return;s[1]();this.time.delayedCall(s[0],next)};
  this.time.delayedCall(800,next);
 }
}
