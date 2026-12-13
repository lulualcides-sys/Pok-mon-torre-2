/* Build-only: original FireRed/LeafGreen icons for the rare loot sold at the
 * Mart (Stardust, Pearl, Big Pearl, Star Piece, Nugget), from the SAME pinned
 * pret/pokefirered commit and pipeline as the Mart and held-item icons.
 * Writes tools/pokearena/torre2-rare-items/*.png + PROVENANCE.json.
 */
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {FRLG_ICON_COMMIT,FRLG_MART_ORIGIN,gbaItemPNGForWeb,paletteFromJASC} from './install-frlg-mart-item-icons.mjs';
export const RARE_ITEMS=Object.freeze({
 stardust:['stardust','star'],pearl:['pearl','pearl'],bigpearl:['big_pearl','pearl'],
 starpiece:['star_piece','star'],nugget:['nugget','nugget']
});
const get=async url=>{const r=await fetch(url);if(!r.ok)throw Error(r.status+' '+url);return Buffer.from(await r.arrayBuffer())};
const out='tools/pokearena/torre2-rare-items';
await mkdir(out,{recursive:true});
const prov={source:'pret/pokefirered',commit:FRLG_ICON_COMMIT,
 note:'Original FireRed/LeafGreen rare-item icons (graphics/items/icons + icon_palettes), indexed pixels kept, color 0 transparent. Personal fangame use.',items:{},files:{}};
for(const [id,[img,pal]] of Object.entries(RARE_ITEMS)){
 const png=await get(FRLG_MART_ORIGIN+'icons/'+img+'.png');
 const palette=paletteFromJASC((await get(FRLG_MART_ORIGIN+'icon_palettes/'+pal+'.pal')).toString());
 const bytes=gbaItemPNGForWeb(png,palette);
 await writeFile(path.join(out,id+'.png'),bytes);
 prov.items[id]={icon:'graphics/items/icons/'+img+'.png',palette:'graphics/items/icon_palettes/'+pal+'.pal'};
 prov.files[id+'.png']=createHash('sha256').update(bytes).digest('hex');
}
await writeFile(path.join(out,'PROVENANCE.json'),JSON.stringify(prov,null,1));
console.log('rare icons',Object.keys(prov.items).join(','));
