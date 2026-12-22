/* Pokémon cries, BUILD TIME ONLY (owner decision 2026-12-22).
 * The base client already plays assets/sfx/gritos/<dex>.ogg on evolution, Mega and gacha, but the mirrored copy
 * never had the files. Source: PokeAPI/cries at a pinned commit; the audio is copyright The Pokémon Company
 * (stated in that repository's LICENSE), so it is not committed here and is credited in PROVENANCE.json. */
import fs from "node:fs/promises";
import path from "node:path";
export const CRIES_COMMIT="b3a9044bb839b5e3152aaa536c7b463a0fcf0140";
const ROOT="https://raw.githubusercontent.com/PokeAPI/cries/"+CRIES_COMMIT+"/cries/pokemon/latest/";
// Forms with a cry of their own (PokeAPI ids). Any other form or skin plays its species' cry.
export const FORM_CRIES=Object.freeze({
 "0006-0001":10034,"0052-0002":10161,"0065-0001":10037,"0094-0001":10038,"0150-0002":10044,"0208-0001":10072,
 "0302-0001":10066,"0382-0001":10077,"0383-0001":10078,"0384-0001":10079,"0428-0001":10088,"0448-0001":10059,
 "0487-0001":10007,"0720-0001":10086});
export function cryFiles(manifestKeys){
 const species=[...new Set(manifestKeys.map(k=>k.slice(0,4)).filter(k=>/^\d{4}$/.test(k)&&+k>0))].sort();
 return [...species.map(d=>[d,Number(d)]),...Object.entries(FORM_CRIES)];
}
// Ask only for files that exist: a skin or form without its own cry requests the species file.
// Owner 2026-12-22: cries at a quarter of the client's volume, halved twice (evolution, Mega and gacha).
export const CRY_VOLUME=.25;
export function patchCryVolume(source){
 const from="sfx(n,{pan:Math.max(-1,Math.min(1,(x-320)/400)),...opciones});return true}";
 if(source.split(from).length!==2)throw Error("grito anchor drifted");
 return source.replace(from,"sfx(n,{pan:Math.max(-1,Math.min(1,(x-320)/400)),...opciones,vol:(opciones.vol??1)*"+CRY_VOLUME+"});return true}");
}
export function patchCryLoader(source){
 const from="for(const d of dexes){if(!d||gritosPedidos.has(d))continue;";
 if(source.split(from).length!==2)throw Error("prepararGritos anchor drifted");
 return source.replace(from,"for(let d of dexes){if(d&&!"+JSON.stringify(Object.keys(FORM_CRIES))+
  ".includes(d))d=String(d).slice(0,4);if(!d||gritosPedidos.has(d))continue;");
}
// Some upstream files are MP3 named .ogg (e.g. Pikachu); decodeAudioData detects the format from the bytes.
export const isAudio=b=>b.length>1000&&(b.subarray(0,4).toString("latin1")==="OggS"||
 b.subarray(0,3).toString("latin1")==="ID3"||b[0]===0xff&&(b[1]&0xe0)===0xe0);
async function load(url){
 let error;
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(url,{headers:{"User-Agent":"pokemon-torre-2-build"}});
   if(r.ok){const b=Buffer.from(await r.arrayBuffer());
    if(isAudio(b))return b;error=Error("Not an audio file: "+url)}
   else error=Error("HTTP "+r.status+" "+url);
  }catch(e){error=e}
  await new Promise(done=>setTimeout(done,300*(attempt+1)));
 }
 throw error;
}
export async function installCries(site,{concurrency=16}={}){
 const manifest=JSON.parse(await fs.readFile(path.join(site,"assets/pmd/manifest.json"),"utf8"));
 const dir=path.join(site,"assets/sfx/gritos"),jobs=cryFiles(Object.keys(manifest));
 await fs.mkdir(dir,{recursive:true});
 let next=0,bytes=0;
 await Promise.all(Array.from({length:concurrency},async()=>{
  while(next<jobs.length){
   const [dex,id]=jobs[next++],file=path.join(dir,dex+".ogg");
   if(await fs.stat(file).catch(()=>null))continue;
   const b=await load(ROOT+id+".ogg");
   await fs.writeFile(file,b);bytes+=b.length;
  }
 }));
 await fs.writeFile(path.join(dir,"PROVENANCE.json"),JSON.stringify({source:"https://github.com/PokeAPI/cries",
  commit:CRIES_COMMIT,copyright:"The Pokémon Company",files:jobs.length},null,1));
 return {files:jobs.length,bytes};
}
