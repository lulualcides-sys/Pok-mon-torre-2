import test from "node:test";
import assert from "node:assert/strict";
import {GEN3_LOTE5,JOHTO_LAB_VISIBLE,JOHTO_LAB_ALL,makeJohtoTrainingKit}
 from "../tools/pokearena/torre2-johto-lab-catalog.js";
import {GEN3_LOTE5_IDS,GEN3_LOTE5_SPEC,GEN3_LOTE5_PALETTES,makeGen3Lote5,
 gen3Lote5Facade,castGen3Lote5} from "../tools/pokearena/torre2-gen3-lote5-native.js";

const NATIVE=["vfx-chop","vfx-contragolpe","vfx-impactopuno","vfx-pedrusco",
 "vfx-potenciar","vfx-acometida","vfx-hiper_impacto","vfx-aterriza",
 "vfx-shockwave","vfx-puf","vfx-estela"];
function fakeScene(extra=[]){
 const names=new Set([...NATIVE,...extra]),made=[];
 globalThis.Phaser={BlendModes:{NORMAL:0},Textures:{FilterMode:{NEAREST:1}}};
 return {made,textures:{exists:id=>names.has(id),get:()=>({setFilter(){}})},
  add:{image(x,y,key){const o={key,active:true,frame:-1,alpha:0,visible:true,
   setDepth(){return o},setAlpha(a){o.alpha=a;return o},setTint(){return o},
   setVisible(v){o.visible=v;return o},setPosition(px,py){o.x=px;o.y=py;return o},
   setDisplaySize(w,h){o.w=w;o.h=h;return o},setAngle(){return o},setFlipX(){return o},
   setFrame(f){o.frame=f;return o},destroy(){o.active=false}};made.push(o);return o}}};
}

test("lote 5 lists exactly the four Gen III moves, unapproved and with 1s cooldown",()=>{
 assert.deepEqual(GEN3_LOTE5.map(m=>m.id),[...GEN3_LOTE5_IDS]);
 assert.deepEqual(JOHTO_LAB_VISIBLE.map(m=>m.id),[...GEN3_LOTE5_IDS]);
 for(const m of GEN3_LOTE5){
  assert.equal(m.approved,false,m.id+" awaits owner visual approval");
  assert.equal(m.cd,1);assert.equal(m.categoria,"PHYSICAL");
  assert.ok(GEN3_LOTE5_SPEC[m.id].effect.includes("Gen III"));
  assert.ok(!JOHTO_LAB_ALL.some(x=>x.id===m.id),"the 46 Johto moves stay untouched");
 }
});
test("Gen III stats match PokeAPI FRLG data",()=>{
 const by=Object.fromEntries(GEN3_LOTE5.map(m=>[m.id,m]));
 assert.deepEqual([by["brick-break"].tipo,by["brick-break"].poder,by["brick-break"].pp],["FIGHTING",75,15]);
 assert.deepEqual([by.facade.tipo,by.facade.poder,by.facade.pp],["NORMAL",70,20]);
 assert.deepEqual([by["secret-power"].poder,by["secret-power"].pp],[70,20]);
 assert.deepEqual([by["double-edge"].poder,by["double-edge"].pp],[100,15]);
 assert.equal(by["double-edge"].recoil,1/3,"native kit-slot recoil handles the 1/3 self damage");
 for(const id of ["brick-break","facade","secret-power"])assert.equal(by[id].recoil,undefined);
});
test("the equippable lab kit accepts lote 5 moves",()=>{
 const kit=makeJohtoTrainingKit([...GEN3_LOTE5_IDS]);
 assert.equal(kit.e.ulti,true);assert.equal(kit.lmb.id,"brick-break");
});
test("each effect is built only from native P2 sprite layers and never from a missing texture",()=>{
 for(const id of GEN3_LOTE5_IDS){
  const scene=fakeScene();
  const fx=makeGen3Lote5(scene,id);
  assert.ok(fx,id);assert.equal(fx.source,"pokearena2d-native-textures");
  assert.ok(fx.sprites.length>=3,id+" uses several animated layers");
  fx.update(.5,{x:100,y:100},{x:150,y:100},{dirX:1});
  fx.destroy();
  assert.ok(scene.made.every(s=>!s.active));
  assert.equal(makeGen3Lote5({textures:{exists:()=>false}},id),null,"no fallback if texture missing");
 }
 assert.equal(makeGen3Lote5(fakeScene(),"hyper-beam"),null);
});
test("recoloured variants are requested for every layer",()=>{
 for(const id of GEN3_LOTE5_IDS)
  assert.ok(GEN3_LOTE5_PALETTES[id].every(n=>/^[a-z_]+-[a-z]+$/.test(n)),id);
});
test("Facade reads the native burn, poison and paralysis states",()=>{
 assert.equal(gen3Lote5Facade({est:{}}),false);
 for(const k of ["quemado","quema","veneno","paralizado"])
  assert.equal(gen3Lote5Facade({est:{[k]:{}}}),true,k);
});
function fighter(est={}){
 const hits=[];
 const e={datos:{johtoLab:true},efectos:[],scene:{isActive:()=>true},...fakeScene()};
 const rival={x:140,y:100,alto:30,hp:100,hpMax:100,ko:false,est:{},
  recibir(l,o){hits.push(o);rival.hp-=o.dano;return "golpe"},ponerEstado(n){rival.estado=n}};
 const l={escena:e,rival,x:100,y:100,alto:30,t:0,ax:140,ay:100,est,ko:false,
  animar(){},limitar(){}};
 return {l,e,hits,rival};
}
function run(id,est,seedRandom,patch={}){
 const orig=Math.random;if(seedRandom!=null)Math.random=()=>seedRandom;
 try{
  const move={...GEN3_LOTE5.find(m=>m.id===id),...patch};
  const f=fighter(est);
  assert.equal(castGen3Lote5(f.l,move,{slot:"lmb"}),true);
  for(let i=0;i<40;i++)for(const fx of [...f.e.efectos])fx.update(.025);
  return f;
 }finally{Math.random=orig}
}
test("damage happens only on real body contact and Facade doubles with a status",()=>{
 const plain=run("facade",{},.01),boosted=run("facade",{quemado:{}},.01);
 assert.equal(plain.hits.length,1);assert.equal(boosted.hits.length,1);
 assert.equal(boosted.hits[0].dano,plain.hits[0].dano*2);
 // Target out of reach: the attacker advances but nothing is damaged.
 const far=fighter();far.rival.x=900;far.l.ax=900;
 castGen3Lote5(far.l,GEN3_LOTE5[0],{slot:"lmb"});
 for(let i=0;i<40;i++)for(const fx of [...far.e.efectos])fx.update(.025);
 assert.equal(far.hits.length,0);
});
test("a missed accuracy roll deals no damage and Secret Power's 30% effect paralyses",()=>{
 assert.equal(run("brick-break",{},.9,{precisao:50}).hits.length,0);
 assert.equal(run("secret-power",{},.01).rival.estado,"paralizado");
 assert.equal(run("secret-power",{},.5).rival.estado,undefined);
});
