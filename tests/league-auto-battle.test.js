import test from 'node:test';
import assert from 'node:assert/strict';
import {
 autoSwapReason,isLeagueAutoBattle,isEvolvingAutoBattle,autoBattleAllowed,LEAGUE_AUTO_TACTICAL,
 tuneLeagueAutoBrain,improveLeagueAutoInput,wobbuffetAutoInput,bindWobbuffetCpuAI,installAutoBattle
} from '../tools/pokearena/torre2-auto-battle.js';

const ui=()=>{
 const handlers=new Map();
 const x={handlers,destroyed:false};
 for(const name of ['setStrokeStyle','setDepth','setOrigin','setFillStyle','setX',
  'setInteractive','setText','setColor','setVisible','setActive'])
  x[name]=function(...args){if(name==='setText')this.text=args[0];return this;};
 x.on=(name,cb)=>{handlers.set(name,cb);return x;};
 x.removeAllListeners=()=>handlers.clear();
 x.destroy=()=>{x.destroyed=true;};
 return x;
};
const fighter=(id='squirtle',etapa=0)=>({
 def:{id},etapa,x:100,y:100,hp:90,hpMax:100,energia:80,calor:0,
 cd:{lmb:0,rmb:0,q:0,e:0},
 tipos:['WATER'],t:10,
 kit:{
  lmb:{nombre:'Water Gun',forma:'proyectil',tipo:'WATER',dano:9,alcance:100,coste:5},
  rmb:{nombre:'Hydro Pump',forma:'proyectil',tipo:'WATER',dano:31,alcance:230,coste:20},
  q:{nombre:'Ice Beam',forma:'proyectil',tipo:'ICE',dano:20,alcance:175,coste:15}
 }
});
const fixture=(options={})=>{
 const handlers=new Map(),p=fighter(),foe=fighter('geodude');
 foe.x=275;foe.y=100;foe.tipos=['ROCK','GROUND'];foe.lado=1;p.lado=0;
 p.rival=foe;foe.rival=p;
 const human={tipo:'tactil',l:p,leer:()=>({mx:0,my:0,lmb:false,mega:false})};
 const enemy={tipo:'ia',l:foe,leer:()=>({})};
 return {datos:{modo:'liga',...options},controles:[human,enemy],
  luchadores:[p,foe],fase:'lucha',sim:false,red:null,enLinea:false,
  pausado:false,
  add:{rectangle:()=>ui(),text:()=>ui(),zone:()=>ui()},
  input:{keyboard:{on(){},off(){}}},
  events:{on:(name,cb)=>handlers.set(name,cb),
   off:(name,cb)=>{if(handlers.get(name)===cb)handlers.delete(name);},
   once:(name,cb)=>handlers.set(name,cb)},
  handlers};
};

test('League is allowed only offline and never expands to PvP or Kanto',()=>{
 for(const m of ['liga','league']){
  const s=fixture({modo:m});
  assert.equal(isLeagueAutoBattle(s),true);
  assert.equal(autoBattleAllowed(s),true);
 }
 assert.equal(isLeagueAutoBattle(fixture({modo:'cpu'})),false);
 assert.equal(isLeagueAutoBattle(fixture({modo:'cpu',torre2:{kind:'campaign'}})),false);
 const marked=fixture({modo:'cpu',liga:{round:2}});
 assert.equal(isLeagueAutoBattle(marked),true);
 for(const key of ['sim','enLinea','red']){
  const s=fixture();s[key]=key==='red'?{}:true;
  assert.equal(autoBattleAllowed(s),false,key);
 }
 for(const modo of ['online','versus','demo','replay']){
  const s=fixture({modo});
  assert.equal(autoBattleAllowed(s),false,modo);
 }
});

test('League native brain is tactical without damage/stat bonuses or mutation of defaults',()=>{
 const brain={c:{pBasico:.6,pConGanas:.5,pSinGanas:.6,pAhorro:.8,reservaEnergia:80,
  pPlantarse:.8,rangoBanda:34,foo:77}};
 tuneLeagueAutoBrain(fixture(),brain);
 assert.equal(brain.c.foo,77);
 assert.equal(brain.c.pBasico,.17);
 assert.equal(brain.c.reservaEnergia,35);
 assert.equal(brain.c.pAhorro,.14);
 assert.ok(LEAGUE_AUTO_TACTICAL.reaccion<.05);
 assert.equal(LEAGUE_AUTO_TACTICAL.error,0);
 assert.equal('dano' in LEAGUE_AUTO_TACTICAL,false);
 const untouched={c:{pBasico:.6}};
 tuneLeagueAutoBrain(fixture({modo:'cpu',torre2:{kind:'campaign'}}),untouched);
 assert.equal(untouched.c.pBasico,.6);
});

test('League AUTO is on at battle start and keeps native evolution input',()=>{
 const s=fixture(),control=s.controles[0];let calls=0;
 const state=installAutoBattle(s,actor=>{
  assert.strictEqual(actor,s.controles[0].l);calls++;
  return {c:{pBasico:.9},leer:()=>({mx:0,my:0,mega:true,lmb:false})};
 });
 assert.ok(state);assert.equal(state.enabled,true);
 assert.equal(state.ai.c.pBasico,.17);
 assert.equal(control.leer(.016).mega,true);
 assert.equal(calls,1);
 state.zone.handlers.get('pointerdown')(null,null,null,{stopPropagation(){}});
 assert.equal(state.enabled,false);
 assert.equal(control.leer(.016).mega,false,'Manual reader restored when AUTO is off');
 s.handlers.get('shutdown')();
 assert.equal(s.__torre2AutoMode,null);
});

test('AUTO evolves native League forms when engine says ready, without changing moves',()=>{
 const s=fixture(),p=s.controles[0].l;
 p.puedeEvolucionar=true;
 const originalKit=p.kit;
 const state=installAutoBattle(s,()=>({
  leer:()=>({mx:0,my:0,lmb:true,mega:false})}));
 const cmd=s.controles[0].leer(.016);
 assert.equal(cmd.mega,true);
 assert.equal(cmd.lmb,false,'Evolution has priority over a basic');
 const forced=improveLeagueAutoInput(s,p,{mx:0,my:0,lmb:false,q:true,mega:false});
 assert.equal(forced.mega,true,'Evolution outranks offensive skill when native getter is ready');
 assert.equal(forced.q,false,'Evolution input never overlaps an attacking cast');
 assert.strictEqual(p.kit,originalKit);
 p.puedeEvolucionar=false;p.puedeMega=true;
 assert.equal(s.controles[0].leer(.016).mega,true,'Native Mega allowed');
 p.puedeMega=false;
 assert.equal(s.controles[0].leer(.016).mega,false);
 s.handlers.get('shutdown')();
});

test('Evolution rebinds the original IA exactly once after the stage changes',()=>{
 const s=fixture(),p=s.controles[0].l;let constructions=0;
 const state=installAutoBattle(s,actor=>{
  constructions++;
  const stage=actor.etapa;
  return {leer:()=>({mx:stage,my:0,lmb:false,fromStage:stage})};
 });
 assert.equal(constructions,1);
 assert.equal(s.controles[0].leer(.016).fromStage,0);
 p.etapa=1;
 assert.equal(s.controles[0].leer(.016).fromStage,1);
 assert.equal(constructions,2);
 s.controles[0].leer(.016);
 assert.equal(constructions,2);
 assert.equal(state.autoSpecies,'squirtle:1');
 s.handlers.get('shutdown')();
});

test('League tactics respect cooldown, energy, native dodge, attack and immunity',()=>{
 const s=fixture(),p=s.controles[0].l,foe=s.luchadores[1];
 let i={mx:0,my:0,lmb:false,mega:false};
 let result=improveLeagueAutoInput(s,p,i);
 assert.equal(result.rmb,true,'Ready ranged water skill should beat idle');
 assert.equal(result.ax,foe.x);
 assert.ok(result.mx>0,'Healthy League AI closes distance');
 p.cd.rmb=2;p.energia=5;
 result=improveLeagueAutoInput(s,p,i);
 assert.equal(result.rmb,undefined,'Do not bypass cooldown');
 assert.equal(result.q,undefined,'Do not bypass energy');
 p.cd.rmb=0;p.energia=60;
 assert.deepEqual(improveLeagueAutoInput(s,p,{...i,esp:true}),{...i,esp:true});
 assert.deepEqual(improveLeagueAutoInput(s,p,{...i,q:true}),{...i,q:true});
 p.accion={bloquea:true};
 assert.strictEqual(improveLeagueAutoInput(s,p,i),i);
 p.accion=null;
 p.hp=20;
 result=improveLeagueAutoInput(s,p,i);
 assert.equal(result.mx,0,'Do not chase recklessly while low HP');
 foe.tipos=['WATER'];
 p.kit.rmb.tipo='ELECTRIC';p.kit.q.tipo='ELECTRIC';
 // Neutral opponent cannot be damaged by the Ground-immune electric move.
 foe.tipos=['GROUND'];
 result=improveLeagueAutoInput(s,p,i);
 assert.equal(result.rmb,undefined);
 assert.equal(result.q,undefined);
});

test('Every offline mode evolves in AUTO but starts manual; Kanto never evolves',()=>{
 for(const modo of ['arena','cpu','entreno']){
  const s=fixture({modo}),p=s.controles[0].l;
  p.puedeEvolucionar=true;
  const state=installAutoBattle(s,()=>({leer:()=>({mega:true,lmb:true})}));
  assert.equal(state.enabled,false,modo);
  state.zone.handlers.get('pointerdown')(null,null,null,{stopPropagation(){}});
  assert.equal(s.controles[0].leer(.016).mega,true,modo);
  s.handlers.get('shutdown')();
 }
 const k=fixture({modo:'cpu',torre2:{kind:'campaign'}});
 k.controles[0].l.puedeEvolucionar=true;
 installAutoBattle(k,()=>({leer:()=>({mega:true,lmb:true})}));
 assert.equal(k.controles[0].leer(.016).mega,false);
});

test('Wobbuffet League and CPU automatic battle can cast reactive actual moves',()=>{
 const setup=(mode='liga')=>{
  const s=fixture({modo:mode}),p=s.controles[0].l,foe=s.luchadores[1];
  p.def={id:'wobbuffet'};p.tipos=['PSYCHIC'];p.energia=100;p.ulti=100;
  p.kit={
   lmb:{nombre:'Counter',forma:'torre2_wobbuffet_counter',dano:0,alcance:0,coste:0,cd:3.4},
   rmb:{nombre:'Mirror Coat',forma:'rayo',dano:0,alcance:0,coste:0,cd:4.5},
   q:{nombre:'Safeguard',forma:'torre2_wobbuffet_safeguard',dano:0,alcance:0,coste:22,cd:13},
   e:{nombre:'Destiny Bond',forma:'torre2_wobbuffet_destinybond',dano:0,alcance:0,coste:35,cd:17,ulti:true}
  };
  foe.kit={lmb:{nombre:'Tackle',forma:'impacto',dano:8,tipo:'NORMAL'}};
  return {s,p,foe};
 };
 const command={mx:0,my:0,lmb:false,rmb:false,q:false,e:false,mega:false};
 for(const mode of ['liga','league','cpu','arena']){
  const {s,p,foe}=setup(mode);
  const first=wobbuffetAutoInput(s,p,command);
  assert.equal(first.lmb,true,mode+' auto should ARM Counter, not remain idle');
  assert.equal(first.ax,foe.x);
  p.cd.lmb=2;
  assert.notEqual(wobbuffetAutoInput(s,p,command).lmb,true,
   'Never bypass Counter cooldown');
  foe.kit={lmb:{nombre:'Water Gun',forma:'proyectil',dano:8,tipo:'WATER'}};
  const special=wobbuffetAutoInput(s,p,command);
  assert.equal(special.rmb,true,'Special attacker should trigger Mirror Coat');
  p.hp=12;
  const last=wobbuffetAutoInput(s,p,command);
  assert.equal(last.e,true,'Near KO, use genuine Destiny Bond if ULT ready');
  p.energia=0;
  assert.notEqual(wobbuffetAutoInput(s,p,command).e,true,
   'No Destiny Bond when energy is unavailable');
  assert.strictEqual(wobbuffetAutoInput(s,p,{...command,esp:true}).esp,true,
   'Never override a native dodge');
  assert.strictEqual(wobbuffetAutoInput({...s,datos:{modo:'online'}},p,command),command,
   'Never activate Wobbuffet auto in online mode');
 }
});
test('enemy native IA chooses Wobbuffet counters only offline; manual control untouched',()=>{
 const s=fixture({modo:'cpu'}),enemy=s.controles[1];
 const w=enemy.l;w.def={id:'wobbuffet'};w.energia=100;
 w.kit={lmb:{nombre:'Counter',forma:'torre2_wobbuffet_counter',dano:0,coste:0}};
 const before=s.controles[0].leer;
 assert.equal(bindWobbuffetCpuAI(s),1);
 assert.equal(bindWobbuffetCpuAI(s),0,'No duplicate controller wrappers');
 assert.equal(enemy.leer(.016).lmb,true,'Native enemy should arm Counter');
 assert.strictEqual(s.controles[0].leer,before,'Player controls not modified');
 const online=fixture({modo:'online'});
 assert.equal(bindWobbuffetCpuAI(online),0);
});

test('Tournament and Gym AUTO evolve like League; gyms still start in manual',()=>{
 for(const [extra,on] of [[{torneo:{ronda:0}},true],[{gimnasio:{rival:'brock-1'}},false]]){
  const s=fixture({modo:'cpu',...extra});
  assert.equal(isLeagueAutoBattle(s),true);
  const state=installAutoBattle(s,()=>({leer:()=>({mx:0,my:0,lmb:true,mega:false})}));
  assert.equal(state.enabled,on);
  state.enabled=true;
  s.luchadores[0].puedeEvolucionar=true;
  const out=s.controles[0].leer(1/60);
  assert.equal(out.mega,true);assert.equal(out.lmb,false);
 }
 assert.equal(isLeagueAutoBattle(fixture({modo:'cpu',torneo:{},torre2:{kind:'campaign'}})),false);
});

test('PvP never evolves by AUTO; multi-fighter fields keep the native input',()=>{
 for(const modo of ['online','versus','demo','replay'])
  assert.equal(isEvolvingAutoBattle(fixture({modo})),false,modo);
 const s=fixture({modo:'arena'}),p=s.luchadores[0];s.luchadores.push(fighter('onix'));
 const calm={mx:0,my:0,lmb:false};
 assert.equal(improveLeagueAutoInput(s,p,calm),calm);
 p.puedeEvolucionar=true;
 assert.equal(improveLeagueAutoInput(s,p,calm).mega,true);
});

const withTeam=(options={},next={})=>{
 const s=fixture(options);let asked=0;
 const reserve={def:{id:'x',tipos:['NORMAL']},etapa:0,hp:null,hpMax:null,ko:false,...next};
 s.equipo={miembros:[[{},reserve]],siguiente:()=>1,ready:true,
  puedeCambiar(){return this.ready},pedir(){asked++;this.ready=false;return true}};
 return {s,p:s.luchadores[0],foe:s.luchadores[1],asked:()=>asked};
};
test('AUTO swaps through the native request once, only when recharged and never in Kanto',()=>{
 const t=withTeam({modo:'cpu',torneo:{}});t.p.hp=20;t.foe.hp=90;
 const state=installAutoBattle(t.s,()=>({leer:()=>({mx:0,my:0})}));
 t.s.controles[0].leer(.016);t.s.controles[0].leer(.016);
 assert.equal(t.asked(),1);assert.deepEqual(state.diagnostics.swaps,{rescate:1});
 t.s.equipo.ready=true;state.enabled=false;t.s.controles[0].leer(.016);
 assert.equal(t.asked(),1,'Manual play never swaps by itself');
 const k=withTeam({modo:'cpu',torre2:{kind:'campaign'}});k.p.hp=20;
 assert.equal(autoSwapReason(k.s,k.p),null);
});
test('AUTO swap decisions: finish weak foes, dodge ULTs, respect types and Megas',()=>{
 const t=withTeam({modo:'liga'});
 assert.equal(autoSwapReason(t.s,t.p),null,'Healthy and advantaged: stay');
 t.p.hp=25;t.foe.hp=10;
 assert.equal(autoSwapReason(t.s,t.p),null,'Finish it');
 t.p.hp=60;t.foe.hp=90;
 assert.equal(autoSwapReason(t.s,t.p,{ultiEncima:()=>({})}),'ulti');
 const w=withTeam({modo:'liga'},{def:{id:'bulbasaur',tipos:['GRASS']}});
 w.p.tipos=['FIRE'];w.foe.tipos=['WATER'];
 assert.equal(autoSwapReason(w.s,w.p),'tipo');
 w.p.mega=true;assert.equal(autoSwapReason(w.s,w.p),null,'Never waste a Mega');
 w.p.mega=false;w.p.etapa=2;assert.equal(autoSwapReason(w.s,w.p),null,'Not for a less evolved one');
});
