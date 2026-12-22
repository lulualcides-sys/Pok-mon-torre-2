// Challenge boss scripts (League > Challenges). The base client reads each boss
// from jefes/<id>.json; those files never came with our snapshot and the
// original site refuses downloads, so every boss answered "COULD NOT LOAD".
// These scripts are Torre 2's own. They only drive the native boss engine
// (jefes.js / jefes/trio.js): native steps, meteor themes, sprites and
// projectiles. No kit is touched and Hyper Beam steps are never used.
import fs from 'node:fs/promises';
import path from 'node:path';
const go=(a,vel=1.2)=>({tipo:'ir',a,vel,max:2});
const warp=(a='aleatorio')=>({tipo:'tp',a});
const rest=(s=.8)=>({tipo:'esperar',s});
const weak=(s=3.2)=>({tipo:'ventana',s,mult:1.8,anim:'Hurt'});
const ring=(estilo,o={})=>({tipo:'disparar',patron:'anillo',n:12,rondas:3,cada:.7,giro:12,vel:95,dano:9,anim:'Charge',estilo,...o});
const spiral=(estilo,o={})=>({tipo:'disparar',patron:'espiral',brazos:3,rondas:26,cada:.12,giro:13,vel:95,dano:8,anim:'Charge',estilo,...o});
const fan=(estilo,o={})=>({tipo:'disparar',patron:'abanico',n:5,apertura:50,rondas:4,cada:.55,vel:135,dano:9,anim:'Attack',estilo,...o});
const rain=(estilo,o={})=>({tipo:'disparar',patron:'lluvia',n:5,rondas:9,cada:.35,vel:105,dano:8,anim:'Charge',estilo,...o});
const wall=(estilo,desde,o={})=>({tipo:'disparar',patron:'muro',desde,rondas:3,cada:1.3,vel:85,dano:10,hueco:84,paso:24,anim:'Charge',estilo,...o});
const meteors=(tema,patron,o={})=>({tipo:'meteoros',tema,patron,oleadas:4,cada:.9,aviso:1,n:7,radio:24,dano:12,anim:'Charge',...o});
const rush=(o={})=>({tipo:'embestir',dist:170,s:.45,dano:15,empuje:90,anim:'Attack',...o});
const sweep=(color,tipoGolpe,o={})=>({tipo:'barridos',n:4,cada:.35,aviso:.8,vel:900,ancho:28,dano:15,color,tipoGolpe,...o});
const phase=(hasta,nombre,color,pasos)=>({hasta,nombre,color,limpiaBalas:true,pasos});
const boss=o=>({campo:'normal',arena:'estadio',inicio:'arriba',estrellaFase:2,...o});

const bird=(articuno,zapdos,moltres)=>({articuno,zapdos,moltres});
const both=id=>({tipo:'sync',id});
export const BOSS_SCRIPTS=Object.freeze({
 arceus:boss({id:'arceus',nombre:'ARCEUS',dex:'0493',tipos:['NORMAL'],vida:1150,vel:75,
  prologo:{pokemon:'arceus',nivel:'dificil',vida:1.1,dano:.95,sinMega:true,grito:'JUDGMENT BEGINS!',colorGrito:'#fde047'},
  caida:'THE ORIGINAL ONE HAS FALLEN',
  fases:[
   phase(66,'CREATION','#fde047',[go('arriba'),ring('estrella'),fan('aura'),meteors('juicio','jugador',{n:3}),weak()]),
   phase(33,'JUDGMENT','#facc15',[go('centro'),meteors('juicio','anillo',{n:8,area:75}),spiral('estrella'),go('cerca'),rush(),weak()]),
   phase(0,'GENESIS','#ffffff',[go('centro'),meteors('juicio','gajos',{oleadas:5,cada:1.1,dano:11}),ring('estrella',{n:16,rondas:4}),wall('aura','izq'),rush(),weak(3.6)])]}),
 rayquaza:boss({id:'rayquaza',nombre:'RAYQUAZA',dex:'0384',tipos:['DRAGON'],vida:1150,vel:95,
  prologo:{pokemon:'rayquaza',nivel:'dificil',vida:1.1,dano:.95,sinMega:true,sinVuelo:true,grito:'THE SKY ROARS!',colorGrito:'#4ade80'},
  caida:'THE SKY IS CALM AGAIN',
  fases:[
   phase(66,'SKY PATROL','#4ade80',[go('arriba',1.5),fan('hoja'),sweep(5164404,'FLYING',{n:3}),rain('meteoro'),weak()]),
   phase(33,'DRACO STORM','#34d399',[go('centro',1.5),meteors('giratina','rastro',{n:4,oleadas:6,cada:.65}),spiral('aura'),sweep(5164404,'DRAGON'),weak()]),
   phase(0,'ASCENT','#fde047',[go('arriba',1.6),sweep(16638023,'FLYING',{n:5,vel:1050}),meteors('giratina','aleatorio',{n:9,oleadas:5}),ring('meteoro',{n:16}),rush({dist:210}),weak(3.6)])]}),
 hoopa:boss({id:'hoopa',nombre:'HOOPA',dex:'0720',tipos:['PSYCHIC','GHOST'],vida:1150,vel:85,
  prologo:{pokemon:'hoopa',nivel:'dificil',vida:1.1,dano:.95,sinMega:true,grito:'THE RINGS OPEN!',colorGrito:'#f0abfc'},
  caida:'THE RINGS ARE CLOSED',
  fases:[
   phase(66,'MISCHIEF','#f0abfc',[warp(),ring('psiquico',{n:10}),warp(),fan('psiquico'),weak()]),
   phase(33,'HYPERSPACE','#c084fc',[warp('arriba'),meteors('distorsion','jugador',{n:4,oleadas:5}),warp(),spiral('sombra'),warp('cerca'),ring('psiquico',{n:14,rondas:2}),weak()]),
   phase(0,'UNBOUND','#e879f9',[warp('centro'),meteors('distorsion','ondas',{oleadas:5,cada:1.1,dano:11}),warp(),fan('fantasma',{n:7,apertura:70}),warp('cerca'),ring('psiquico',{n:16}),wall('sombra','arriba'),weak(3.6)])]}),
 giratina:boss({id:'giratina',nombre:'GIRATINA',dex:'0487',tipos:['GHOST','DRAGON'],vida:1150,vel:75,
  prologo:{pokemon:'giratina',nivel:'dificil',vida:1.1,dano:.95,sinMega:true,grito:'THE WORLD DISTORTS!',colorGrito:'#a78bfa'},
  caida:'THE DISTORTION FADES',
  fases:[
   phase(66,'SHADOW','#a78bfa',[go('arriba'),fan('fantasma'),meteors('distorsion','jugador',{n:4}),ring('sombra'),weak()]),
   phase(33,'DISTORTION','#8b5cf6',[warp('cerca'),rush({dist:190}),meteors('giratina','espiral',{n:18,oleadas:2,cada:1.8}),spiral('fantasma'),weak()]),
   phase(0,'ORIGIN','#ef4444',[warp('centro'),meteors('distorsion','ajedrez',{oleadas:4,cada:1.2,dano:11}),warp('cerca'),rush({dist:210}),ring('sombra',{n:16}),rain('fantasma',{n:6}),weak(3.6)])]}),
 // Native trio: relay, together (shared HP), stronger together, each on its own.
 pajaros:{id:'pajaros',nombre:'LEGENDARY BIRDS',dex:'0146',arena:'estadio',tipos:['FLYING'],vidaPorJugador:.6,
  caida:'THE THREE BIRDS HAVE FALLEN',
  trio:[{pokemon:'articuno'},{pokemon:'zapdos'},{pokemon:'moltres'}],formacion:['izq','arriba','der'],
  etapas:[
   {tipo:'relevos',nivel:'dificil',vida:300,dano:.7,def:1},
   {tipo:'juntos',vida:430,grito:'THE BIRDS UNITE!',color:'#fde047',fases:[
    {hasta:50,nombre:'THREE WINGS',color:'#fde047',orbita:{rx:.34,ry:.3},aves:bird(
      [fan('copo',{n:3,rondas:3}),rest(3.5)],[rest(2),fan('rayo',{n:3,rondas:3}),rest(1.5)],[rest(3.6),fan('brasa',{n:3,rondas:3}),weak(2.4)])},
    {hasta:0,nombre:'STORM FRONT',color:'#f97316',orbita:{rx:.34,ry:.3},aves:bird(
      [meteors('hielo','aleatorio',{n:5,oleadas:3,dano:9}),both('a'),rest(2)],[ring('rayo',{n:9,rondas:2}),both('a'),weak(2.4)],[rest(1.5),fan('brasa',{n:5}),both('a'),rest(2)])}]},
   {tipo:'juntos',vida:430,grito:'THE STORM RAGES!',color:'#f97316',fases:[
    {hasta:0,nombre:'ELEMENTAL RAGE',color:'#ef4444',orbita:{rx:.36,ry:.32},aves:bird(
      [meteors('hielo','jugador',{n:3,dano:9}),both('b'),weak(2.4)],[meteors('trueno','rastro',{n:3,dano:9}),both('b'),rest(2)],[fan('fuego',{n:5,rondas:3}),both('b'),ring('brasa',{n:9,rondas:2})])}]},
   {tipo:'individual',vida:190,grito:'LAST FLIGHT!',color:'#ffffff',fases:[
    {hasta:66,nombre:'LAST FLIGHT',color:'#ffffff',orbita:{rx:.34,ry:.3},aves:bird(
      [fan('copo',{n:3,rondas:2}),rest(3)],[rest(1.4),fan('rayo',{n:3,rondas:2}),rest(1.6)],[rest(2.8),fan('brasa',{n:3,rondas:2})])},
    {hasta:33,nombre:'TWO REMAIN',color:'#ffffff',orbita:{rx:.3,ry:.26},aves:bird(
      [ring('copo',{n:10,rondas:2}),weak(2.4)],[ring('rayo',{n:10,rondas:2}),weak(2.4)],[ring('brasa',{n:10,rondas:2}),weak(2.4)])},
    {hasta:0,nombre:'THE LAST BIRD',color:'#ef4444',aves:bird(
      [go('centro'),spiral('copo'),rush(),weak()],[go('centro'),spiral('rayo'),rush(),weak()],[go('centro'),spiral('brasa'),rush(),weak()])}]}]}
});
export async function installBossScripts(root){
 const dir=path.join(root,'jefes');await fs.mkdir(dir,{recursive:true});
 for(const [id,script] of Object.entries(BOSS_SCRIPTS))
  await fs.writeFile(path.join(dir,id+'.json'),JSON.stringify(script)+'\n');
 return Object.keys(BOSS_SCRIPTS).length;
}
