/* Torre 2 — Base Defense scene (owner list 2, item 4). Offline mode: no save,
 * campaign or ranking is touched; only the best wave is kept on this device.
 * Rules live in defense-core.js; this file only draws and reads input.
 */
import {ROSTER,buscar,efectividad,TIPOS} from "../datos.js";
import * as vfx from "../vfx.js";
import {ANCHO,ALTO} from "../config.js";
import {requestCardPortrait} from "./card-portrait-cache.js";
import {Defense,towerSpec,COLS,ROWS,loadBest,saveBest,MAX_LEVEL,BLAST_NEEDED,KIND_LABEL} from "./defense-core.js";

const COR={fundo:0x0b1426,painel:0x15243f,borda:0x3b5b8c,ouro:0xf5c542,texto:"#e8eefc",tenue:"#8aa0c8",bom:"#86efac",mau:"#fca5a5"};
const FONTE={fontFamily:"'Pixelify Sans',monospace"};
const ARENAS=["assets/arenas/ovaladas/estadio-amplia.jpg","assets/arenas/ovaladas/neon-amplia.jpg","assets/arenas/ovaladas/ruinas-amplia.jpg","assets/arenas/ovaladas/crater-amplia.jpg",
 "assets/arenas/gimnasios/celadon-amplia.jpg","assets/arenas/gimnasios/cerulean-amplia.jpg","assets/arenas/gimnasios/vermilion-amplia.jpg","assets/arenas/gimnasios/saffron-amplia.jpg","assets/arenas/gimnasios/blackthorn-amplia.jpg","assets/arenas/gimnasios/fuchsia-amplia.jpg"];
const X0=46,Y0=40,CW=58,CH=44;
const portraitKey=dex=>"torre2-portrait-"+String(dex).padStart(4,"0");
const portraitUrl=dex=>"assets/pmd/"+String(dex).padStart(4,"0")+"/portrait.png";
function speciesInfo(id){
 const {def,etapa}=buscar(id);
 const st=etapa>0?def.evoluciones?.[etapa-1]:def;
 // Evolution kits only override fields of each slot: merge slot by slot over the base kit.
 const kit={...(def.kit||{})};
 if(etapa>0&&st?.kit)for(const sl of Object.keys(st.kit))kit[sl]=st.kit[sl]&&typeof st.kit[sl]==="object"?{...(def.kit?.[sl]||{}),...st.kit[sl]}:st.kit[sl];
 return {def:{...def,...st,kit,id,tipos:st?.tipos||def.tipos},dex:(st?.dex||def.dex),name:st?.nombre||def.nombre,stage:etapa||0};
}
export class Defesa extends Phaser.Scene{
 constructor(){super("defesa")}
 init(data){this.d=data||{}}
 preload(){
  try{vfx.cargarHojas(this)}catch{}
  this.arenaKey=ARENAS[Math.floor(Math.random()*ARENAS.length)];
  this.load.image("df-arena",this.arenaKey);
 }
 create(){
  try{vfx.crearAnimsHojas(this)}catch{}
  const d=this.d;
  this.cameras.main.setBackgroundColor(COR.fundo);
  this.team=(d.equipo||[]).slice(0,6).map(id=>{const i=speciesInfo(id);return {id,spec:towerSpec(i.def,i.stage),dex:i.dex,name:i.name}});
  // Enemy pool: base forms of the roster, different types, never legendary-sized stats.
  const pool=ROSTER.filter(p=>p&&p.id&&p.tipos&&p.hp<=130).map(p=>({id:p.id,types:p.tipos,dex:p.dex,name:p.nombre}));
  this.game_=new Defense({enemyPool:pool.length?pool:[{id:"rattata",types:["NORMAL"],dex:"0019",name:"RATTATA"}],
   eff:(t,tipos)=>{try{return efectividad(t,tipos)}catch{return 1}}});
  this.sel=0;this.focus=null;this.paused=false;this.speed=1;this.units=new Map();this.fx=[];this.pops=[];
  this.best=loadBest();
  this.layer=this.add.graphics().setDepth(2);
  this.top=this.add.graphics().setDepth(1);
  this.over_=this.add.graphics().setDepth(7);
  this.drawField();
  this.buildTray();
  this.buildBand();
  this.hud=this.t(ANCHO/2,12,"",11,COR.texto).setDepth(6);
  this.msg=this.t(ANCHO/2,ALTO/2-30,"",14,"#f5c542").setDepth(8).setAlpha(0);
  this.input.on("pointerdown",p=>this.onTap(p));
  this.input.keyboard?.on("keydown-ESC",()=>this.sair());
  this.input.keyboard?.on("keydown-P",()=>this.togglePause());
  for(let i=1;i<=6;i++)this.input.keyboard?.on("keydown-"+["ONE","TWO","THREE","FOUR","FIVE","SIX"][i-1],()=>this.pick(i-1));
  this.input.keyboard?.on("keydown-SPACE",()=>this.ult());
 }
 t(x,y,s,size=10,color=COR.texto,o=.5){return this.add.text(x,y,s,{...FONTE,fontSize:size+"px",color,align:"center"}).setOrigin(o,.5)}
 ball(L,x,y,r){L.fillStyle(0x000000,.4).fillEllipse(x,y+r,r*2,5);L.fillStyle(0xe83040,1).fillCircle(x,y,r);L.fillStyle(0xf4f4f4,1).slice(x,y,r,0,Math.PI,false).fillPath();L.fillStyle(0x222222,1).fillRect(x-r,y-1,r*2,2).fillCircle(x,y,3.5);L.fillStyle(0xffffff,1).fillCircle(x,y,2)}
 drawField(){
  const g=this.top;g.clear();
  (this.bgG=this.bgG||this.add.graphics().setDepth(0)).clear().fillStyle(0x070d1a,1).fillRect(0,0,ANCHO,ALTO);
  const W=COLS*CW,H=ROWS*CH;
  // Real arena art (same backgrounds as the game's arenas), covering the whole field.
  if(this.textures.exists("df-arena")){
   const src=this.textures.get("df-arena").getSourceImage(),k=Math.max((W+X0)/src.width,(H+16)/src.height);
   this.add.image(X0+W/2,Y0+H/2,"df-arena").setScale(k).setDepth(0.5);
   this.maskShape=this.make.graphics({x:0,y:0,add:false});this.maskShape.fillRect(X0-4,Y0-2,W+8,H+4);
   this.children.list.find(o=>o.texture?.key==="df-arena")?.setMask(this.maskShape.createGeometryMask());
  }
  // Lanes: soft translucent bands + thin guides, no flat checker.
  g.fillStyle(0x050b18,.28).fillRect(X0,Y0,W,H);
  for(let r=0;r<ROWS;r++){
   g.fillStyle(r%2?0x000000:0xffffff,r%2?.2:.09).fillRect(X0,Y0+r*CH,W,CH);
   g.lineStyle(1,0xffffff,.16).lineBetween(X0,Y0+r*CH,X0+W,Y0+r*CH);
  }
  g.lineStyle(1,0xffffff,.16).lineBetween(X0,Y0+H,X0+W,Y0+H);
  for(let c=1;c<COLS;c++)g.lineStyle(1,0xffffff,.07).lineBetween(X0+c*CW,Y0,X0+c*CW,Y0+H);
  // Home column (trainer side) and the enemy entrance, each glowing in its own colour.
  g.fillStyle(0x2a62c8,.28).fillRect(X0,Y0,CW,H);
  g.fillStyle(0xc22a3e,.34).fillRect(X0+(COLS-1)*CW,Y0,CW,H);
  g.lineStyle(2,0x7ab4ff,.9).strokeRect(X0-1,Y0-1,W+2,H+2);
  g.fillStyle(0x0b1730,1).fillRect(0,Y0-2,X0-4,H+4);
  g.fillStyle(0x0b1730,.92).fillRect(X0-4,2,W+8,Y0-8).lineStyle(1,0x3b5b8c,1).strokeRect(X0-4,2,W+8,Y0-8);
  for(let i=0;i<14;i++)g.fillStyle(0x000000,.05).fillRect(X0,Y0+H-i*2,W,2);
  this.t(X0+(COLS-1)*CW+CW/2,Y0+H/2,"ENTRADA",8,"#ffd0d0").setAngle(90).setDepth(0.5);
 }
 buildTray(){
  this.cards=[];
  const y=ALTO-52,w=84,gap=4,x0=8;
  this.team.forEach((m,i)=>{
   const x=x0+i*(w+gap);
   const bg=this.add.rectangle(x+w/2,y+22,w,44,COR.painel).setStrokeStyle(2,COR.borda).setDepth(3).setInteractive({useHandCursor:true});
   bg.on("pointerdown",(p,lx,ly,ev)=>{ev?.stopPropagation?.();this.pick(i)});
   const holder={bg,img:null,x,y,w};
   requestCardPortrait(this,portraitKey(m.dex),portraitUrl(m.dex),()=>{
    if(!bg.active)return;holder.img=this.add.image(x+20,y+22,portraitKey(m.dex)).setDisplaySize(34,34).setDepth(4)});
   this.t(x+57,y+11,m.name.slice(0,7),8,COR.texto).setDepth(4);
   this.t(x+57,y+22,{tank:"MURO",support:"ENERGIA",attacker:"ATAQUE"}[m.spec.role],7,COR.tenue).setDepth(4);
   holder.cost=this.t(x+57,y+34,"⚡"+m.spec.cost,10,"#f5c542").setDepth(4);
   holder.cd=this.add.rectangle(x+w/2,y+22,w,44,0x000000,.6).setDepth(5).setVisible(false);
   holder.cdT=this.t(x+w/2,y+22,"",14,"#fff").setDepth(6);
   this.cards.push(holder);
  });
  const bx=x0+this.team.length*(w+gap)+8;
  this.pauseBtn=this.button(bx+24,y+22,48,44,"PAUSA",()=>this.togglePause());
  this.exitBtn=this.button(bx+24+52,y+22,48,44,"SAIR",()=>this.sair());
  this.refreshTray();
 }
 // Band under the field: ultimate charge, call-wave, speed and the focus panel.
 buildBand(){
  const y=ALTO-80;this.bandY=y;
  this.ultBtn=this.button(580,y,96,30,"ULT",()=>this.ult());
  this.callBtn=this.button(472,y,104,30,"CHAMAR ONDA",()=>this.callWave());
  this.speedBtn=this.button(386,y,64,30,"x1",()=>{this.speed=this.speed===1?2:1;this.speedBtn.t.setText("x"+this.speed)});
  this.focusUI=[];
 }
 togglePause(){this.paused=!this.paused;this.pauseBtn.t.setText(this.paused?"VOLTAR":"PAUSA")}
 ult(){const r=this.game_.blast();if(r.ok){this.cameras.main.flash(180,255,255,255);this.cameras.main.shake(350,.012);this.flash("ULTIMATE!");
  // native Hyper Beam finale: charge-up on every tower, shockwave down every lane
  for(const t of this.game_.towers)this.sprite1("hipercarga-3",X0+t.col*CW+CW/2,Y0+t.row*CH+CH/2,{scale:1.2});
  for(let r2=0;r2<ROWS;r2++)for(let c=1;c<COLS;c+=2)this.sprite1("hiperboom",X0+c*CW+CW/2,Y0+r2*CH+CH/2,{scale:1.5,delay:c*55})}else this.flash("carregue abatendo inimigos")}
 callWave(){const r=this.game_.callWave();if(r.ok)this.flash("+⚡"+r.bonus+" onda chamada")}
 button(x,y,w,h,label,fn){
  const r=this.add.rectangle(x,y,w,h,COR.painel).setStrokeStyle(2,COR.ouro).setDepth(3).setInteractive({useHandCursor:true});
  const t=this.t(x,y,label,10,COR.texto).setDepth(4);
  r.on("pointerdown",(p,lx,ly,ev)=>{ev?.stopPropagation?.();fn()});
  return {r,t};
 }
 pick(i){if(i<0||i>=this.team.length)return;this.sel=i;this.setFocus(null);this.refreshTray()}
 refreshTray(){
  const g=this.game_;
  this.cards.forEach((c,i)=>{
   const on=i===this.sel&&!this.focus,afford=g.energy>=this.team[i].spec.cost,cd=g.cooldowns[this.team[i].spec.id]||0;
   c.bg.setStrokeStyle(2,on?COR.ouro:COR.borda).setFillStyle(on?0x24406e:COR.painel);
   c.cost.setColor(afford?"#f5c542":"#a35a5a");
   c.cd.setVisible(cd>0);c.cdT.setText(cd>0?Math.ceil(cd)+"s":"");
  });
 }
 // Focus panel for a placed tower: upgrade or sell.
 setFocus(cell){
  this.focus=cell;this.focusUI.forEach(o=>o.destroy());this.focusUI=[];
  if(!cell)return;
  const t=this.game_.towerAt(cell.r,cell.c);if(!t){this.focus=null;return}
  const y=this.bandY,up=this.game_.upgradeCost(t),gain=Math.round((t.invested||t.cost)*.5*(t.hp/t.hpMax));
  const info=this.t(8,y-12,(t.name||t.id).slice(0,9)+" Nv"+t.lvl+" · ATQ "+t.dmg+" · HP "+Math.round(t.hp)+"/"+t.hpMax,9,COR.texto,0).setDepth(6);
  const b1=this.button(70,y+6,124,22,up===null?"NÍVEL MÁXIMO":"MELHORAR ⚡"+up,()=>{
   const r=this.game_.upgrade(cell.r,cell.c);if(!r.ok)this.flash(r.reason);else this.fx.push({x:X0+cell.c*CW+CW/2,y:Y0+cell.r*CH+CH/2,t:.4,c:0x86efac});
   this.setFocus(cell)});
  const b2=this.button(198,y+6,100,22,"VENDER +⚡"+gain,()=>{const r=this.game_.sell(cell.r,cell.c);if(r.ok)this.flash("+⚡"+r.gain);this.setFocus(null)});
  this.focusUI=[info,b1.r,b1.t,b2.r,b2.t];
 }
 cell(p){
  const px=p.worldX??p.x,py=p.worldY??p.y,c=Math.floor((px-X0)/CW),r=Math.floor((py-Y0)/CH);
  return c>=0&&c<COLS&&r>=0&&r<ROWS?{r,c}:null;
 }
 onTap(p){
  if(this.game_.over||this.paused)return;
  const g=this.game_,px=p.worldX??p.x,py=p.worldY??p.y;
  // Energy orbs first (generous touch radius).
  for(const o of g.orbs){
   const ox=X0+o.col*CW+CW/2,oy=Y0+o.row*CH+CH/2-6;
   if(Math.hypot(px-ox,py-oy)<26){g.collectOrb(o.uid);this.fx.push({x:ox,y:oy,t:.3,c:0xffe08a});return}
  }
  const cell=this.cell(p);if(!cell)return;
  if(g.towerAt(cell.r,cell.c)){this.setFocus(cell);return}
  this.setFocus(null);
  const m=this.team[this.sel];if(!m)return;
  const res=g.place(cell.r,cell.c,m.spec);
  if(res.ok){const tw=res.tower;tw.dex=m.dex;tw.name=m.name}
  else this.flash(res.reason);
  this.refreshTray();
 }
 flash(text){this.msg.setText(text).setAlpha(1);this.tweens.killTweensOf(this.msg);this.tweens.add({targets:this.msg,alpha:0,duration:900,delay:500})}
 pop(x,y,text,color="#f5c542"){this.pops.push({x,y,text,color,t:1})}
 // Real PMD sprites (same sheets as the arena): Idle/Walk loop, native attack
 // animation when the tower fires. Facing: towers east (row 2), enemies west (row 6).
 sheet(dex,name,cb){
  const a=this.registry.get("manifiesto")?.[dex]?.anims?.[name];if(!a)return cb(null);
  const key="torre2-df-"+name+"-"+dex;
  const ready=()=>{
   if(!this.textures.exists(key))return cb(null);
   this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
   const cols=a.durations.length;
   for(const row of [2,6]){const k=key+"-r"+row;
    if(!this.anims.exists(k))this.anims.create({key:k,frames:Array.from({length:cols},(_,i)=>({key,frame:row*cols+i,duration:Math.round((a.durations[i]||6)*1000/60)})),repeat:-1})}
   cb({key,a});
  };
  if(this.textures.exists(key))return ready();
  (this.__pend??=new Map());
  if(this.__pend.has(key)){this.__pend.get(key).push(ready);return}
  this.__pend.set(key,[ready]);
  this.load.once("filecomplete-spritesheet-"+key,()=>{const l=this.__pend.get(key);this.__pend.delete(key);l.forEach(f=>f())});
  this.load.spritesheet(key,"assets/pmd/"+a.file,{frameWidth:a.fw,frameHeight:a.fh});
  if(!this.load.isLoading())this.load.start();
 }
 unit(o,kind,dex,size,tint,atkAnim){
  let u=this.units.get(o.uid);
  if(u)return u;
  const row=kind==="enemy"?6:2;
  u={spr:null,kind,row,size,tint,atk:null};
  this.units.set(o.uid,u);
  const idle=kind==="enemy"?"Walk":"Idle";
  this.sheet(dex,idle,r=>{
   const info=r||null;
   if(!info){ // fallback: portrait if the PMD sheet is unavailable
    const key=portraitKey(dex);requestCardPortrait(this,key,portraitUrl(dex),()=>{if(u.dead||u.spr||!this.textures.exists(key))return;
     u.spr=this.add.image(0,0,key).setDisplaySize(size,size).setDepth(kind==="enemy"?5:4);u.still=true;if(tint)u.spr.setTint(tint)});return}
   if(u.dead)return;
   // Same proportions as the arena: native scale (1) × body height from the manifest, capped to the cell.
   const mf=this.registry.get("manifiesto")?.[dex]||{},alto=Math.max(12,(mf.feet??5)-(mf.head??-16));
   const sc=Math.min(1.35,CH*(o.boss?1.5:1.15)/alto);
   u.spr=this.add.sprite(0,0,info.key,0).setOrigin(.5,.78).setScale(sc).setDepth(kind==="enemy"?5:4);
   u.spr.play(info.key+"-r"+row);u.idleKey=info.key+"-r"+row;u.scale=sc;
   if(tint)u.spr.setTint(tint);
  });
  if(kind==="tower"&&atkAnim)this.sheet(dex,atkAnim,r=>{if(r)u.atkKey=r.key+"-r"+row});
  return u;
 }
 resolve(name,vars){
  if(!name)return null;
  const names=name.includes("?")?(vars?.length?vars:["a","b","c"]).map(v=>name.replace("?",v)):[name];
  return names.find(k=>vfx.hay(this,k))||null;
 }
 shotFx(sh){
  const v=sh.vis||{};if(v.mode==="melee")return null;
  const px=X0+sh.x*CW,py=Y0+sh.row*CH+CH/2;
  const main=this.resolve(sh.hoja,v.vars)||this.resolve(v.proj,v.vars)||this.resolve("astonish-a-s");
  const nace=sh.nace&&vfx.hay(this,sh.nace)?sh.nace:null;
  const sp=vfx.spriteHoja(this,nace||main,px,py).setDepth(6).setScale(2.3);
  if(nace&&main)sp.chain("vfx-"+main);
  return sp;
 }
 sprite1(name,x,y,{vars=null,scale=1.4,delay=0,rot=0}={}){
  const go=()=>{try{
   const names=name?(name.includes("?")?(vars?.length?vars:["a","b","c"]).map(v=>name.replace("?",v)):[name]):[];
   const n=names.find(k=>vfx.hay(this,k));if(!n)return;
   vfx.efectoHoja(this,n,x,y,{prof:7,rot}).setScale(scale)}catch{}};
  if(!name)return false;
  if(delay>0)this.time.delayedCall(delay,go);else go();
  return true}
 update(time,delta){
  if(!this.game_)return;
  const g=this.game_,dt=delta/1000;
  if(!this.paused&&!g.over)g.step(dt*this.speed);
  for(const ev of g.drain()){
   if(ev.type==="wave"){const k=ev.kinds.filter(x=>x!=="normal").map(x=>KIND_LABEL[x]).join(", ");this.flash((ev.boss?"ONDA "+ev.n+" · CHEFE!":"ONDA "+ev.n)+(k?"  ·  "+k:""))}
   if(ev.type==="life")this.cameras.main.shake(120,.004);
   if(ev.type==="hit"){const hx=X0+ev.x*CW,hy=Y0+ev.row*CH+CH/2;this.sprite1(ev.fin||ev.vis?.hit,hx,hy,{scale:ev.vis?.mode==="melee"?2.2:2});
    if(ev.mult>1)this.pop(hx,hy-24,"SUPER!","#ffe08a");else if(ev.mult<1)this.pop(hx,hy-24,"fraco","#9aa8c8")}
   if(ev.type==="shoot"){const u=this.units.get(ev.uid);if(u?.spr&&ev.melee)this.tweens.add({targets:u.spr,x:u.spr.x+18,duration:90,yoyo:true});if(u?.spr&&u.atkKey&&u.spr.play){u.spr.play(u.atkKey);u.spr.once("animationcomplete",()=>{if(u.spr?.active&&u.idleKey)u.spr.play(u.idleKey)})}}
   if(ev.type==="special"){const bx=X0+ev.col*CW+CW/2,by=Y0+ev.row*CH,yy=by+CH/2,v=ev.vis||{};this.pop(bx,by-2,ev.name+"!","#ffffff");
    const lane=this.resolve(ev.hoja,ev.vars)||this.resolve(v.lane,v.laneVars)||this.resolve(v.proj,v.vars);
    // the move's own animation runs down the whole lane, then its native impact lands on every target
    for(let c=ev.col+1,i=0;c<COLS-1;c++,i++)this.sprite1(lane,X0+c*CW+CW/2,yy,{scale:2.1,delay:i*80});
    for(const x of ev.xs)this.sprite1(ev.fin||v.hit,X0+x*CW,yy,{scale:2.3,delay:180})}
   if(ev.type==="gen")this.pop(X0+ev.col*CW+CW/2,Y0+ev.row*CH+8,"+"+ev.amount);
   if(ev.type==="mower"){this.mowerFx=this.mowerFx||[];this.mowerFx.push({row:ev.row,x:0});this.cameras.main.shake(160,.006)}
   if(ev.type==="upgrade")this.pop(X0+ev.col*CW+CW/2,Y0+ev.row*CH+8,"Nv"+ev.lvl,"#86efac");
   
   if(ev.type==="over")this.fim();
  }
  const L=this.layer;L.clear();
  const live=new Set();
  // Lane mowers (last defense).
  for(let r=0;r<ROWS;r++){
   const y=Y0+r*CH+CH/2;
   if(g.mowers[r]){this.ball(L,22,y,10)}
  }
  for(const m of this.mowerFx||[]){m.x+=dt*520;const y=Y0+m.row*CH+CH/2;this.ball(L,m.x,y,11);L.lineStyle(3,0xffffff,.35).lineBetween(0,y,m.x,y)}
  this.mowerFx=(this.mowerFx||[]).filter(m=>m.x<ANCHO);
  // Focus ring
  if(this.focus&&!g.towerAt(this.focus.r,this.focus.c))this.setFocus(null);
  if(this.focus)L.lineStyle(2,0xf5c542,1).strokeRect(X0+this.focus.c*CW+1,Y0+this.focus.r*CH+1,CW-3,CH-3);
  for(const t of g.towers){
   live.add(t.uid);
   const u=this.unit(t,"tower",t.dex||"0001",40,null,t.anim||"Attack");
   const x=X0+t.col*CW+CW/2,y=Y0+t.row*CH+CH/2;
   if(u.spr)u.spr.setPosition(x,y+(u.still?0:16)).setDepth(4+t.row*.01);
   L.fillStyle(0x000000,.6).fillRect(x-20,y+19,40,4).fillStyle(0x6ee7a0,1).fillRect(x-20,y+19,40*Math.max(0,t.hp/t.hpMax),4);
   for(let i=0;i<t.lvl;i++)L.fillStyle(0xf5c542,1).fillRect(x-22+i*6,y-21,5,5);
   if(t.role==="support")L.fillStyle(0xffe08a,1).fillCircle(x+19,y-17,4);
   if(t.role==="tank")L.lineStyle(2,0x9aa8c8,1).strokeRect(x-21,y-21,42,42);
  }
  for(const e of g.enemies){
   live.add(e.uid);
   const size=(e.boss?52:e.kind==="tank"?44:e.kind==="fast"?30:36),u=this.unit(e,"enemy",e.sp.dex||"0019",size,e.boss?0xff9a9a:e.kind==="flyer"?0xbfe0ff:e.kind==="fast"?0xffe0a0:0xffc9c9);
   const x=X0+e.x*CW,y=Y0+e.row*CH+CH/2-(e.flying?10+Math.sin(time/180+e.uid)*3:0);
   if(e.flying)L.fillStyle(0x000000,.35).fillEllipse(x,Y0+e.row*CH+CH/2+14,size*.7,6);
   if(u.spr){u.spr.setPosition(x,y+(u.still?0:14)).setAlpha(e.stun>0?.6:1).setDepth(5+e.row*.01);if(u.spr.anims){if(e.stun>0||e.biting)u.spr.anims.pause();else if(u.spr.anims.isPaused)u.spr.anims.resume()}}
   const w=size;
   L.fillStyle(0x000000,.6).fillRect(x-w/2,y-size/2-5,w,4).fillStyle(0xff6b6b,1).fillRect(x-w/2,y-size/2-5,w*Math.max(0,e.hp/e.hpMax),4);
   if(e.boss)L.lineStyle(2,0xffd23f,1).strokeRect(x-w/2-1,y-size/2-1,w+2,size+2);
   if(e.kind==="tank")L.lineStyle(2,0x8892a8,1).strokeRect(x-w/2-1,y-size/2-1,w+2,size+2);
  }
  this.shotSprites=this.shotSprites||new Map();const alive=new Set();
  for(const s of g.shots){
   alive.add(s.id);
   let sp=this.shotSprites.get(s.id);
   if(sp===undefined){sp=this.shotFx(s);this.shotSprites.set(s.id,sp)}
   const sx=X0+s.x*CW,sy=Y0+s.row*CH+CH/2;
   if(sp){sp.setPosition(Math.round(sx),Math.round(sy));continue}
  }
  for(const [id,sp] of this.shotSprites)if(!alive.has(id)){sp?.destroy?.();this.shotSprites.delete(id)}
  for(const o of g.orbs){
   const ox=X0+o.col*CW+CW/2,oy=Y0+o.row*CH+CH/2-6+Math.sin(time/200+o.uid)*3,a=Math.min(1,o.life/2);
   L.fillStyle(0xffe08a,.3*a).fillCircle(ox,oy,17).fillStyle(0xf5c542,a).fillCircle(ox,oy,10).fillStyle(0xffffff,a).fillCircle(ox-3,oy-3,3);
  }
  for(const f of this.fx){f.t-=dt;if(f.beam){const yy=Y0+f.row*CH+CH/2;L.lineStyle(5,f.c,Math.max(0,f.t*2)).lineBetween(f.x,yy,X0+(COLS-1)*CW,yy);continue}L.lineStyle(2,f.c,Math.max(0,f.t*4)).strokeCircle(f.x,f.y,(f.big?40:10)+(.25-f.t)*(f.big?400:40))}
  this.fx=this.fx.filter(f=>f.t>0);
  for(const [id,u] of this.units)if(!live.has(id)){u.dead=true;u.spr?.destroy();this.units.delete(id)}
  // floating texts
  this.popT=this.popT||[];
  for(const q of this.pops.splice(0))this.popT.push({q,o:this.t(q.x,q.y,q.text,10,q.color).setDepth(9)});
  for(const e of this.popT){e.q.t-=dt;e.o.y-=dt*22;e.o.setAlpha(Math.max(0,e.q.t));if(e.q.t<=0)e.o.destroy()}
  this.popT=this.popT.filter(e=>e.q.t>0);
  // band: ult charge bar, next wave
  const O=this.over_;O.clear();
  const by=this.bandY,full=g.charge>=BLAST_NEEDED;
  O.fillStyle(0x000000,.6).fillRect(530,by+18,100,5).fillStyle(full?0xffe14a:0x7aa2ff,1).fillRect(530,by+18,100*(g.charge/BLAST_NEEDED),5);
  this.ultBtn.r.setStrokeStyle(2,full?0xffe14a:COR.borda);
  const info=g.nextWaveInfo(),k=info.kinds.filter(x=>x!=="normal").map(x=>KIND_LABEL[x]).join("+");
  const waiting=!g.queue.length&&!g.enemies.length;
  this.callBtn.r.setAlpha(waiting?1:.4);
  this.hud.setText("ONDA "+g.wave+"   ⚡"+Math.floor(g.energy)+"   ♥ "+g.lives+"   ABATES "+g.kills+"   MELHOR "+Math.max(this.best.wave,g.wave));
  if(!this.focus)this.bandInfo=(this.bandInfo||this.t(8,by-12,"",9,COR.tenue,0).setDepth(6)).setText(waiting?"Próxima: onda "+info.n+" · "+info.count+" inimigos"+(info.boss?" + CHEFE":"")+(k?" · "+k:"")+" · "+Math.max(0,Math.ceil(g.breakT))+"s":"Toque nas esferas ⚡ para coletar energia");
  else this.bandInfo?.setText("");
  if(Math.floor(time/250)!==Math.floor((time-delta)/250))this.refreshTray();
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
