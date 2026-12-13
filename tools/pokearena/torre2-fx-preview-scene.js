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
  this.input.keyboard?.on("keydown-B",()=>this.bossIntro("BROCK","ROCK GYM LEADER","onix"));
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
 // --- Status effects (item 15) -------------------------------------------------
 showStatus(kind,id="bulbasaur",x=ANCHO/2,y=ALTO/2+10){
  this.clear();
  this.title.setText(NOME[kind]);this.sub.setText("pré-visualização · só efeito visual, sem mudar a mecânica");
  const size=128,p=this.portrait(id,x,y,size);this.mark(this.add.rectangle(x,y,size+8,size+8,0x15243f).setStrokeStyle(2,0x3a5a8c).setDepth(5));
  this.time.delayedCall(60,()=>p.img?.setTint(TINT[kind]));
  const g=this.mark(this.add.graphics().setDepth(8));
  const t0=this.time.now;
  const parts=[];
  const emit=()=>{
   const t=(this.time.now-t0)/1000;
   if(kind==="veneno")parts.push({x:x+Phaser.Math.Between(-56,56),y:y+50,vy:-26-Math.random()*16,r:3+Math.random()*5,life:1.4,c:Math.random()<.5?0xb64cff:0x7d2fd0,k:"bolha"});
   if(kind==="queimadura")parts.push({x:x+Phaser.Math.Between(-52,52),y:y+54,vy:-40-Math.random()*30,r:4+Math.random()*5,life:.9,c:[0xffd23c,0xff8a2a,0xe8412a][Phaser.Math.Between(0,2)],k:"chama"});
   if(kind==="sono"&&Math.random()<.4)parts.push({x:x+30,y:y-40,vy:-18,vx:10,r:8,life:2,c:0xcfe0ff,k:"z",txt:"Z"});
   if(kind==="congelado"&&Math.random()<.5)parts.push({x:x+Phaser.Math.Between(-40,40),y:y-30+Phaser.Math.Between(0,60),vy:0,r:2,life:.7,c:0xffffff,k:"brilho"});
  };
  const loop=this.time.addEvent({delay:70,loop:true,callback:emit});
  const texts=[];
  this.events.on("update",this.upd=(time,delta)=>{
   const dt=delta/1000,t=(this.time.now-t0)/1000;
   g.clear();
   for(const q of parts){q.life-=dt;q.y+=q.vy*dt;q.x+=(q.vx||0)*dt+(q.k==="bolha"?Math.sin(t*6+q.x)*.3:0);
    const a=Math.max(0,Math.min(1,q.life*1.4));
    if(q.k==="z"){if(!q.o){q.o=this.mark(this.add.text(q.x,q.y,q.txt,{...FONTE,fontSize:"16px",color:"#cfe0ff"}).setDepth(9));texts.push(q.o)}q.o.setPosition(q.x,q.y).setAlpha(a)}
    else if(q.k==="bolha"){g.lineStyle(1,q.c,a).strokeRect(Math.round(q.x),Math.round(q.y),q.r*2,q.r*2)}
    else if(q.k==="brilho"){g.fillStyle(q.c,a);g.fillRect(Math.round(q.x),Math.round(q.y),2,2);g.fillRect(Math.round(q.x)-2,Math.round(q.y)+1,6,0.5)}
    else{g.fillStyle(q.c,a);g.fillRect(Math.round(q.x),Math.round(q.y),Math.round(q.r),Math.round(q.r))}}
   for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0){parts[i].o?.destroy();parts.splice(i,1)}
   if(kind==="confusao"){for(let i=0;i<3;i++){const a=t*3+i*Math.PI*2/3,sx=x+Math.cos(a)*34,sy=y-size/2-6+Math.sin(a)*8;
    g.fillStyle(0xffe35a,1);g.fillRect(Math.round(sx)-3,Math.round(sy)-1,7,3);g.fillRect(Math.round(sx)-1,Math.round(sy)-3,3,7)}}
   if(kind==="paralisia"){const on=Math.floor(t*10)%3!==0;
    if(p.img)p.img.setPosition(x+(on?Phaser.Math.Between(-1,1):0),y);
    if(on&&Math.random()<.6){g.lineStyle(2,0xfff06a,1);g.beginPath();let px=x+Phaser.Math.Between(-40,40),py=y-size/2;g.moveTo(px,py);
     for(let k=0;k<5;k++){px+=Phaser.Math.Between(-10,10);py+=size/5;g.lineTo(px,py)}g.strokePath()}}
   if(kind==="queimadura"||kind==="veneno"){const pulse=.5+.5*Math.sin(t*5);p.img?.setAlpha(.82+pulse*.18)}
   if(kind==="sono"&&p.img)p.img.setScale(p.img.scaleX,(size/p.img.height)*(1+Math.sin(t*2)*.03));
   if(kind==="congelado"){g.lineStyle(2,0xd6f2ff,.9).strokeRect(x-size/2-2,y-size/2-2,size+4,size+4);g.fillStyle(0xbfeaff,.18).fillRect(x-size/2,y-size/2,size,size)}
  });
  this.events.once("shutdown",()=>this.events.off("update",this.upd));
  this.fxCleanup=()=>{this.events.off("update",this.upd);loop.remove();texts.forEach(o=>o.destroy())};
 }
 stopStatus(){this.fxCleanup?.();this.fxCleanup=null}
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
 // --- Boss / leader entrance (item 18) ----------------------------------------
 bossIntro(name,role,id){
  this.stopStatus();this.clear();
  const W=ANCHO,H=ALTO;
  this.title.setText("ENTRADA DO CHEFE");this.sub.setText("pré-visualização · sem alterar a batalha");
  const bg=this.mark(this.add.rectangle(W/2,H/2,W,H,0x1a0b1f).setDepth(1));
  const rays=this.mark(this.add.graphics().setDepth(2));
  const top=this.mark(this.add.rectangle(W/2,-30,W,60,0x000000).setDepth(15)),bot=this.mark(this.add.rectangle(W/2,H+30,W,60,0x000000).setDepth(15));
  this.tweens.add({targets:top,y:30,duration:400,ease:"Cubic.Out"});this.tweens.add({targets:bot,y:H-30,duration:400,ease:"Cubic.Out"});
  const boss=this.portrait(id,W+80,H/2+6,140,8);
  this.time.delayedCall(60,()=>boss.img?.setPosition(W+80,H/2+6));
  const banner=this.mark(this.add.rectangle(-W,H/2+70,W*.9,42,0x15243f).setStrokeStyle(2,0xf5c542).setDepth(10));
  const nm=this.mark(this.add.text(-W,H/2+62,name,{...FONTE,fontSize:"20px",color:"#f5c542"}).setOrigin(.5).setDepth(11));
  const rl=this.mark(this.add.text(-W,H/2+82,role,{...FONTE,fontSize:"10px",color:"#e8eefc"}).setOrigin(.5).setDepth(11));
  this.time.delayedCall(450,()=>{
   const tick=()=>{if(boss.img)this.tweens.add({targets:boss.img,x:W*.7,duration:500,ease:"Back.Out"})};tick();
   this.tweens.add({targets:[banner,nm,rl],x:W/2,duration:520,ease:"Cubic.Out",delay:150});
   this.time.delayedCall(560,()=>this.cameras.main.shake(260,.006));
  });
  const t0=this.time.now;
  this.events.on("update",this.upd=()=>{const t=(this.time.now-t0)/1000;rays.clear();
   for(let i=0;i<9;i++){const a=t*.5+i*Math.PI*2/9;rays.fillStyle(0xf5c542,.07);rays.fillTriangle(W*.7,H/2,W*.7+Math.cos(a)*400,H/2+Math.sin(a)*400,W*.7+Math.cos(a+.12)*400,H/2+Math.sin(a+.12)*400)}});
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
