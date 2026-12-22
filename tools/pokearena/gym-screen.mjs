// Owner 2026-12-22: the Gyms screen showed only the top of each head (16x32 map
// sprites cropped at 16 px), grey badges, unreadable locked cards and badge
// names over the frame. Portraits are the 64x64 FireRed battle pictures.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const GYM_PORTRAITS=Object.freeze({
 CAMPER:'camper',HIKER:'hiker',PICNICKER:'picnicker','BLACK BELT':'black_belt',
 SWIMMER:'swimmer_m',SAILOR:'sailor',BEAUTY:'beauty',FISHERMAN:'fisherman',
 GUITARIST:'rocker',ENGINEER:'engineer',GENTLEMAN:'gentleman',LASS:'lass',
 'AROMA LADY':'aroma_lady',JUGGLER:'juggler',TAMER:'tamer','NINJA BOY':'ninja_boy',
 'NINJA GIRL':'crush_girl',PSYCHIC:'psychic_m',CHANNELER:'channeler',MEDIUM:'hex_maniac',
 BURGLAR:'burglar','SUPER NERD':'super_nerd',FIREBREATHER:'kindler',SCIENTIST:'scientist',
 'DRAGON TAMER':'dragon_tamer','ACE TRAINER':'cool_trainer_m','N:LOLA':'cool_trainer_f',
 'L:BROCK':'leader_brock','L:MISTY':'leader_misty','L:LT. SURGE':'leader_lt_surge',
 'L:ERIKA':'leader_erika','L:KOGA':'leader_koga','L:SABRINA':'leader_sabrina',
 'L:BLAINE':'leader_blaine','L:CLAIR':'clair','L:LORELEI':'elite_four_lorelei',
 'L:BRUNO':'elite_four_bruno','L:AGATHA':'elite_four_agatha','L:LANCE':'elite_four_lance',
 'L:LAWRENCE III':'collector','L:BLUE':'champion_rival','L:RED':'red'});
const replace=(s,a,b,exactly,label)=>{exactly(s,a,label);return s.replace(a,()=>b);};

export async function installGymArt(root,source='tools/pokearena/gym-trainers'){
 const {files}=JSON.parse(await fs.readFile(path.join(source,'PROVENANCE.json'),'utf8'));
 for(const f of new Set(Object.values(GYM_PORTRAITS)))
  if(!files[f+'.png'])throw Error('gym portrait missing '+f);
 const dest=path.join(root,'assets/ui/gyms');await fs.mkdir(dest,{recursive:true});
 for(const [f,sha] of Object.entries(files)){
  const bytes=await fs.readFile(path.join(source,f));
  if(createHash('sha256').update(bytes).digest('hex')!==sha)throw Error('gym art hash mismatch '+f);
  await fs.writeFile(path.join(dest,f),bytes);
 }
 await fs.copyFile(path.join(source,'PROVENANCE.json'),path.join(dest,'PROVENANCE.json'));
 return Object.keys(files).length;
}
export function patchGymScreen(s,exactly){
 s=replace(s,'for(let k=0;k<=KL;k++){const m=medallaDe(k);pedir(m,`${m}.png`);pedir(`${m}-m`,`${m}-m.png`)}',
  'if(!escena.textures.exists("t2gymbadges")&&!enCola("t2gymbadges"))l.image("t2gymbadges","assets/ui/gyms/badges.png");if(!escena.textures.exists("t2gymliga")&&!enCola("t2gymliga"))l.image("t2gymliga","assets/ui/ligas/l5.png");',exactly,'gym medal preload');
 // Sprites are drawn 1:1 on a canvas of the frame's inner size: no uneven pixels.
 s=replace(s,'for(const c of COMBATES)pedir(retratoDe(c),`${retratoDe(c)}.png`)}',
  'const MAPA='+JSON.stringify(GYM_PORTRAITS)+',arch=c=>MAPA[c.lider?"L:"+c.nombre:"N:"+c.nombre]||MAPA[c.clase]||"cool_trainer_m";'+
  'for(const f of new Set(COMBATES.map(arch))){const k="t2gym-"+f;if(!escena.textures.exists(k)&&!enCola(k))l.image(k,"assets/ui/gyms/"+f+".png")}'+
  'const lienzo=(k,w,pinta)=>{if(escena.textures.exists(k))return;try{const cv=escena.textures.createCanvas(k,w,w),cx=cv.getContext();cx.imageSmoothingEnabled=false;pinta(cx);cv.refresh()}catch{}};'+
  'const armar=()=>{for(let k=0;k<=KL;k++){const src=k===KL?"t2gymliga":"t2gymbadges";if(!escena.textures.exists(src))continue;const im=escena.textures.get(src).getSourceImage(),w=k===KL?56:16;for(const x of["","-m"])lienzo(medallaDe(k)+x,w,cx=>cx.drawImage(im,k===KL?0:k*16,0,w,w,0,0,w,w))}'+
  'for(const c of COMBATES){const src="t2gym-"+arch(c),w=c.k===KL?CELDA7-4:CELDA-4;if(!escena.textures.exists(src))continue;const im=escena.textures.get(src).getSourceImage();lienzo(retratoDe(c),w,cx=>cx.drawImage(im,(w-64)/2,w-64))}};'+
  'armar();l.once("complete",armar)}',exactly,'gym portrait preload');
 const a=s.indexOf('}tarjeta(k,x,y,w,h){'),b=s.indexOf('}verFila(k,foco=null');
 if(a<0||b<a)throw Error('gym card anchor drifted');
 let card=s.slice(a,b);
 if(card.split('UI.apagadoTexto').length<5)throw Error('gym card colours drifted');
 card=card.replaceAll('UI.apagadoTexto','UI.tenue');
 card=replace(card,'py=y+32,','py=y+30,',exactly,'gym badge y');
 card=replace(card,'let yy=py+lado+6;','let yy=py+lado+4;',exactly,'gym leader y');
 card=replace(card,'yy+=16;const n=','yy+=13;const n=',exactly,'gym dots y');
 card=replace(card,'yy+=12;if(liga)','yy+=9;if(liga)',exactly,'gym badge name y');
 return s.slice(0,a)+card+s.slice(b);
}
