/* Torre 2 — Base Defense scene (owner list 2, item 4). Offline mode: no save,
 * campaign or ranking is touched; only the best wave is kept on this device.
 * Rules live in defense-core.js; this file only draws and reads input.
 */
import {ROSTER,buscar,efectividad,TIPOS} from "../datos.js";
import {ANCHO,ALTO} from "../config.js";
import {requestCardPortrait} from "./card-portrait-cache.js";
import {Defense,towerSpec,COLS,ROWS,loadBest,saveBest} from "./defense-core.js";

const COR={fundo:0x0b1426,painel:0x15243f,borda:0x3b5b8c,ouro:0xf5c542,texto:"#e8eefc",tenue:"#8aa0c8",bom:"#86efac",mau:"#fca5a5"};
const FONTE={fontFamily:"'Pixelify Sans',monospace"};
const X0=46,Y0=40,CW=58,CH=44;
const portraitKey=dex=>"torre2-portrait-"+String(dex).padStart(4,"0");
const portraitUrl=dex=>"assets/pmd/"+String(dex).padStart(4,"0")+"/portrait.png";
function speciesInfo(id){
 const {def,etapa}=buscar(id);
 const st=etapa>0?def.evoluciones?.[etapa-1]:def;
 return {def:{...def,...st,id,tipos:st?.tipos||def.tipos},dex:(st?.dex||def.dex),name:st?.nombre||def.nombre,stage:etapa||0};
}
export class Defesa extends Phaser.Scene{
 constructor(){super("defesa")}
 init(data){this.d=data||{}}
 create(){
  const d=this.d;
  this.cameras.main.setBackgroundColor(COR.fundo);
  this.team=(d.equipo||[]).slice(0,6).map(id=>{const i=speciesInfo(id);return {id,spec:towerSpec(i.def,i.stage),dex:i.dex,name:i.name}});
  // Enemy pool: base forms of the roster, different types, never legendary-sized stats.
  const pool=ROSTER.filter(p=>p&&p.id&&p.tipos&&p.hp<=130).map(p=>({id:p.id,types:p.tipos,dex:p.dex,name:p.nombre}));
  this.game_=new Defense({enemyPool:pool.length?pool:[{id:"rattata",types:["NORMAL"],dex:"0019",name:"RATTATA"}],
   eff:(t,tipos)=>{try{return efectividad(t,tipos)}catch{return 1}}});
  this.sel=0;this.sellMode=false;this.paused=false;this.units=new Map();this.fx=[];
  this.best=loadBest();
  this.layer=this.add.graphics().setDepth(2);
  this.top=this.add.graphics().setDepth(1);
  this.drawField();
  this.buildTray();
  this.hud=this.t(ANCHO/2,12,"",12,COR.texto).setDepth(6);
  this.msg=this.t(ANCHO/2,ALTO/2,"",14,"#f5c542").setDepth(8).setAlpha(0);
  this.input.on("pointerdown",p=>this.onTap(p));
  this.input.keyboard?.on("keydown-ESC",()=>this.sair());
  this.input.keyboard?.on("keydown-P",()=>{this.paused=!this.paused});
  for(let i=1;i<=5;i++)this.input.keyboard?.on("keydown-"+i,()=>this.pick(i-1));
 }
 t(x,y,s,size=10,color=COR.texto,o=.5){return this.add.text(x,y,s,{...FONTE,fontSize:size+"px",color,align:"center"}).setOrigin(o,.5)}
 drawField(){
  const g=this.top;
  g.clear();
  g.fillStyle(0x10203a,1).fillRect(0,0,ANCHO,ALTO);
  g.fillStyle(0x24406e,1).fillRect(0,Y0,X0-4,ROWS*CH);
  g.fillStyle(0x7ab3f5,.35).fillRect(2,Y0+2,X0-10,ROWS*CH-4);
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
   g.fillStyle((r+c)%2?0x1d4a35:0x225a40,1).fillRect(X0+c*CW,Y0+r*CH,CW-1,CH-1);
  }
  g.fillStyle(0x7a2a3a,.5).fillRect(X0+(COLS-1)*CW,Y0,CW-1,ROWS*CH-1);
  this.t(X0/2-2,Y0+ROWS*CH/2,"BASE",9,"#cfe6ff").setAngle(-90);
 }
 buildTray(){
  this.cards=[];
  const y=ALTO-52,w=84,gap=4,x0=8;
  this.team.forEach((m,i)=>{
   const x=x0+i*(w+gap);
   const bg=this.add.rectangle(x+w/2,y+22,w,44,COR.painel).setStrokeStyle(2,COR.borda).setDepth(3).setInteractive({useHandCursor:true});
   bg.on("pointerdown",(p,lx,ly,ev)=>{ev?.stopPropagation?.();this.pick(i)});
   const holder={bg,img:null};
   requestCardPortrait(this,portraitKey(m.dex),portraitUrl(m.dex),()=>{
    if(!bg.active)return;holder.img=this.add.image(x+20,y+22,portraitKey(m.dex)).setDisplaySize(34,34).setDepth(4)});
   this.t(x+57,y+13,m.name.slice(0,7),8,COR.texto).setDepth(4);
   holder.cost=this.t(x+57,y+31,"⚡"+m.spec.cost,10,"#f5c542").setDepth(4);
   this.cards.push(holder);
  });
  const bx=x0+this.team.length*(w+gap)+8;
  this.sellBtn=this.button(bx+34,y+22,64,44,"VENDER",()=>{this.sellMode=!this.sellMode;this.sel=-1;this.refreshTray()});
  this.exitBtn=this.button(bx+34+70,y+22,64,44,"SAIR",()=>this.sair());
  this.refreshTray();
 }
 button(x,y,w,h,label,fn){
  const r=this.add.rectangle(x,y,w,h,COR.painel).setStrokeStyle(2,COR.ouro).setDepth(3).setInteractive({useHandCursor:true});
  const t=this.t(x,y,label,10,COR.texto).setDepth(4);
  r.on("pointerdown",(p,lx,ly,ev)=>{ev?.stopPropagation?.();fn()});
  return {r,t};
 }
 pick(i){if(i<0||i>=this.team.length)return;this.sel=i;this.sellMode=false;this.refreshTray()}
 refreshTray(){
  this.cards.forEach((c,i)=>{
   const on=i===this.sel&&!this.sellMode,afford=this.game_.energy>=this.team[i].spec.cost;
   c.bg.setStrokeStyle(2,on?COR.ouro:COR.borda).setFillStyle(on?0x24406e:COR.painel);
   c.cost.setColor(afford?"#f5c542":"#a35a5a");
  });
  this.sellBtn.r.setStrokeStyle(2,this.sellMode?0xff7a7a:COR.ouro);
  this.sellBtn.t.setText(this.sellMode?"VENDER·ON":"VENDER");
 }
 cell(p){
  const px=p.worldX??p.x,py=p.worldY??p.y,c=Math.floor((px-X0)/CW),r=Math.floor((py-Y0)/CH);
  return c>=0&&c<COLS&&r>=0&&r<ROWS?{r,c}:null;
 }
 onTap(p){
  if(this.game_.over)return;
  const cell=this.cell(p);if(!cell)return;
  const g=this.game_;
  if(this.sellMode||(!this.team[this.sel]&&g.towerAt(cell.r,cell.c))){
   const res=g.sell(cell.r,cell.c);if(res.ok)this.flash("+⚡"+res.gain);return;
  }
  const m=this.team[this.sel];if(!m)return;
  const res=g.place(cell.r,cell.c,m.spec);
  if(res.ok){const tw=res.tower;tw.dex=m.dex;tw.name=m.name}
  else this.flash(res.reason);
  this.refreshTray();
 }
 flash(text){this.msg.setText(text).setAlpha(1);this.tweens.add({targets:this.msg,alpha:0,duration:900,delay:300})}
 unit(o,kind,dex,size,tint){
  let u=this.units.get(o.uid);
  if(u)return u;
  const key=portraitKey(dex);
  u={img:null,bar:null,kind};
  u.make=()=>{if(u.img||!this.textures.exists(key))return;
   u.img=this.add.image(0,0,key).setDisplaySize(size,size).setDepth(kind==="enemy"?5:4);
   if(tint)u.img.setTint(tint)};
  requestCardPortrait(this,key,portraitUrl(dex),()=>u.make());
  u.make();
  this.units.set(o.uid,u);
  return u;
 }
 update(time,delta){
  if(!this.game_)return;
  const g=this.game_;
  if(!this.paused&&!g.over)g.step(delta/1000);
  for(const ev of g.drain()){
   if(ev.type==="wave")this.flash(ev.boss?"ONDA "+ev.n+" · CHEFE!":"ONDA "+ev.n);
   if(ev.type==="life")this.cameras.main.shake(120,.004);
   if(ev.type==="hit"&&ev.mult>1)this.fx.push({x:X0+ev.x*CW,y:Y0+ev.row*CH+CH/2,t:.25,c:0xffe08a});
   if(ev.type==="over")this.fim();
  }
  const L=this.layer;L.clear();
  const live=new Set();
  for(const t of g.towers){
   live.add(t.uid);
   const u=this.unit(t,"tower",t.dex||"0001",40,null);
   const x=X0+t.col*CW+CW/2,y=Y0+t.row*CH+CH/2;
   if(u.img)u.img.setPosition(x,y);
   L.fillStyle(0x000000,.6).fillRect(x-20,y+19,40,4).fillStyle(0x6ee7a0,1).fillRect(x-20,y+19,40*Math.max(0,t.hp/t.hpMax),4);
  }
  for(const e of g.enemies){
   live.add(e.uid);
   const size=e.boss?52:36,u=this.unit(e,"enemy",e.sp.dex||"0019",size,e.boss?0xff9a9a:0xffc9c9);
   const x=X0+e.x*CW,y=Y0+e.row*CH+CH/2;
   if(u.img)u.img.setPosition(x,y);
   const w=size;
   L.fillStyle(0x000000,.6).fillRect(x-w/2,y-size/2-5,w,4).fillStyle(0xff6b6b,1).fillRect(x-w/2,y-size/2-5,w*Math.max(0,e.hp/e.hpMax),4);
   if(e.boss)L.lineStyle(2,0xffd23f,1).strokeRect(x-w/2-1,y-size/2-1,w+2,size+2);
  }
  for(const s of g.shots){
   const col=TIPOS?.[s.type]??0xffffff;
   L.fillStyle(0x000000,.5).fillCircle(X0+s.x*CW,Y0+s.row*CH+CH/2+1,5);
   L.fillStyle(col,1).fillCircle(X0+s.x*CW,Y0+s.row*CH+CH/2,4);
  }
  for(const f of this.fx){f.t-=delta/1000;L.lineStyle(2,f.c,Math.max(0,f.t*4)).strokeCircle(f.x,f.y,10+(.25-f.t)*40)}
  this.fx=this.fx.filter(f=>f.t>0);
  for(const [id,u] of this.units)if(!live.has(id)){u.img?.destroy();this.units.delete(id)}
  this.hud.setText("ONDA "+g.wave+"   ⚡"+Math.floor(g.energy)+"   ♥ "+g.lives+"   ABATES "+g.kills+"   MELHOR "+Math.max(this.best.wave,g.wave));
  if(time%.5<delta/1000)this.refreshTray();
 }
 fim(){
  const g=this.game_;
  this.best=saveBest({wave:g.wave,kills:g.kills});
  const W=ANCHO,H=ALTO;
  this.add.rectangle(W/2,H/2,W,H,0x000000,.7).setDepth(9);
  this.t(W/2,H*.3,"BASE DESTRUÍDA",28,COR.mau).setDepth(10);
  this.t(W/2,H*.44,"Você chegou à onda "+g.wave+" com "+g.kills+" abates.",13,COR.texto).setDepth(10);
  this.t(W/2,H*.52,"Melhor onda: "+this.best.wave+" · partidas: "+this.best.runs,11,COR.tenue).setDepth(10);
  const mk=(y,label,fn)=>{const r=this.add.rectangle(W/2,y,220,34,COR.painel).setStrokeStyle(2,COR.ouro).setDepth(10).setInteractive({useHandCursor:true});
   this.t(W/2,y,label,15,COR.texto).setDepth(11);r.on("pointerup",fn)};
  mk(H*.68,"JOGAR DE NOVO",()=>this.scene.restart(this.d));
  mk(H*.82,"VOLTAR",()=>this.sair());
 }
 sair(){this.scene.start("titulo")}
}
