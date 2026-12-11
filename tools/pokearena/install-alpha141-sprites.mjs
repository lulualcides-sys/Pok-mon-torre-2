/* Sprites of the species and forms that are new in Poké Arena 2D 1.4.1, BUILD
 * TIME ONLY (owner 2026-12-11: "pode usar no spritecollab").
 * The 1.4.1 client ships its Pokémon art inside encrypted packs; those packs
 * are NOT opened. Only the animation metadata of the 1.4.1 manifest is reused
 * (data/alpha141-pmd-new-entries.json) and every image comes from the original
 * PMDCollab SpriteCollab sheets (CC BY-NC 4.0, same pinned commit as Johto).
 * Additive: an entry/folder that already exists is never overwritten.
 * A sheet whose size does not match the 1.4.1 frame grid is rebuilt from the
 * SpriteCollab AnimData.xml instead of being stretched.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {JOHTO_SPRITECOLLAB_COMMIT} from './install-johto-sprites.mjs';
const ROOT='https://raw.githubusercontent.com/PMDCollab/SpriteCollab/'+JOHTO_SPRITECOLLAB_COMMIT+'/';
const DATA=new URL('../../data/alpha141-pmd-new-entries.json',import.meta.url);
// "0487-0001" → sprite/0487/0001 ; "0380" → sprite/0380
export const collabDir=key=>key.split('-').join('/');
export function pngSize(buf){
 if(!buf||buf.length<24||buf.readUInt32BE(12)!==0x49484452)return null;
 return {w:buf.readUInt32BE(16),h:buf.readUInt32BE(20)};
}
// PMD sheets: columns = frames, rows = 8 directions (or 1).
export function gridOk(size,a){
 if(!size)return false;
 const cols=a.durations.length;
 return size.w===a.fw*cols&&(size.h===a.fh*8||size.h===a.fh);
}
const tag=(s,n)=>s.match(new RegExp('<'+n+'>([\\s\\S]*?)<\\/'+n+'>'))?.[1]?.trim()||'';
function animData(xml){
 const m=new Map();
 for(const b of xml.matchAll(/<Anim>([\s\S]*?)<\/Anim>/g)){
  const x=b[1],name=tag(x,'Name');if(!name)continue;
  m.set(name,{copy:tag(x,'CopyOf'),fw:+tag(x,'FrameWidth'),fh:+tag(x,'FrameHeight'),
   durations:[...x.matchAll(/<Duration>(\d+)<\/Duration>/g)].map(d=>+d[1]),
   hitFrame:tag(x,'HitFrame')?+tag(x,'HitFrame'):-1,returnFrame:tag(x,'ReturnFrame')?+tag(x,'ReturnFrame'):-1});
 }
 return m;
}
async function load(url,fetcher){
 let last=null;
 for(let i=0;i<3;i++){
  try{const r=await fetcher(url,{headers:{'User-Agent':'pokemon-torre-2-sprite-build'}});
   if(r.ok)return Buffer.from(await r.arrayBuffer());if(r.status===404)return null;last=Error('HTTP '+r.status+' '+url)}
  catch(e){last=e}
  await new Promise(d=>setTimeout(d,200*(i+1)));
 }
 throw last;
}
async function pool(items,limit,task){let i=0;await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length)await task(items[i++])}))}
export async function installAlpha141Sprites(site,{fetcher=fetch,entries=null}={}){
 const root=path.join(site,'assets/pmd'),mf=path.join(root,'manifest.json');
 const manifest=JSON.parse(await fs.readFile(mf,'utf8'));
 const wanted=entries||JSON.parse(await fs.readFile(DATA,'utf8')).entries;
 const added=[],missing=[],rebuilt=[];
 await pool(Object.keys(wanted).filter(k=>!manifest[k]),8,async key=>{
  const dir=collabDir(key),entry=JSON.parse(JSON.stringify(wanted[key]));
  let meta=null;
  const files=new Map();
  for(const [name,a] of Object.entries(entry.anims)){
   const base=a.file.split('/').pop();
   if(!files.has(base))files.set(base,await load(ROOT+'sprite/'+dir+'/'+base,fetcher));
   const buf=files.get(base);
   if(!buf){delete entry.anims[name];continue}
   if(!gridOk(pngSize(buf),a)){
    meta??=animData((await load(ROOT+'sprite/'+dir+'/AnimData.xml',fetcher))?.toString('utf8')||'');
    let src=meta.get(base.replace('-Anim.png','')),d=0;while(src?.copy&&d++<8)src=meta.get(src.copy);
    if(!src||!gridOk(pngSize(buf),src)){delete entry.anims[name];continue}
    Object.assign(a,{fw:src.fw,fh:src.fh,durations:src.durations,hitFrame:src.hitFrame,returnFrame:src.returnFrame});
    delete a.cabeza;rebuilt.push(key+':'+name);
   }
   a.file=key+'/'+base;
  }
  if(!entry.anims.Idle){missing.push(key);return}
  await fs.mkdir(path.join(root,key),{recursive:true});
  for(const [base,buf] of files)if(buf)await fs.writeFile(path.join(root,key,base),buf);
  const portrait=await load(ROOT+'portrait/'+dir+'/Normal.png',fetcher);
  if(portrait)await fs.writeFile(path.join(root,key,'portrait.png'),portrait);
  manifest[key]=entry;added.push(key);
 });
 await fs.writeFile(mf,JSON.stringify(manifest));
 await fs.writeFile(path.join(root,'ALPHA141-SPRITECOLLAB.json'),JSON.stringify({
  source:'https://github.com/PMDCollab/SpriteCollab',commit:JOHTO_SPRITECOLLAB_COMMIT,license:'CC BY-NC 4.0',
  credits:'PMDCollab SpriteCollab contributors (credits.txt in each species folder of the source repository)',
  metadata:'Poké Arena 2D 1.4.1 manifest entries (animation timing only)',
  added:added.sort(),missing:missing.sort(),rebuilt:rebuilt.sort()},null,1));
 return {added:added.length,missing:missing.sort(),rebuilt:rebuilt.length};
}
if(import.meta.url==='file://'+process.argv[1]){
 const site=process.argv[2];if(!site){console.error('uso: install-alpha141-sprites.mjs <arena2d>');process.exit(2)}
 console.log(JSON.stringify(await installAlpha141Sprites(site)));
}
