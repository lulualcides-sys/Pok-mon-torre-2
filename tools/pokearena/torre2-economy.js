/* Pokémon Torre 2 — expanded economy (owner list 2, item 10). Pure rules, no
 * Phaser/DOM: selling items, a daily market whose prices move with the date
 * and rare loot that exists only to be sold. Nothing here touches battles,
 * kits or approved moves.
 */
const list=v=>Array.isArray(v)?v:[];
function hash(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
export const SELL_RATE=.5;
export const DEAL_DISCOUNT=.7;
// Rare loot: not usable, sold at the market (FireRed sell values).
export const RARE_LOOT=Object.freeze({
 stardust:Object.freeze({name:'PÓ ESTELAR',sell:1000,color:0x9fd8ff}),
 pearl:Object.freeze({name:'PÉROLA',sell:700,color:0xf4f1e6}),
 bigpearl:Object.freeze({name:'PÉROLA GRANDE',sell:3750,color:0xffe9a8}),
 starpiece:Object.freeze({name:'FRAG. ESTELAR',sell:4900,color:0xff7a8a}),
 nugget:Object.freeze({name:'PEPITA',sell:5000,color:0xffd23a})
});
export const RARE_IDS=Object.freeze(Object.keys(RARE_LOOT));
// Day multiplier of one item, 0.85 … 1.20, the same for everybody that day.
export function marketMultiplier(id,key){return .85+(hash('torre2-market-'+key+':'+id)%36)/100}
const round10=v=>Math.max(10,Math.round(v/10)*10);
export function dealOfDay(ids,key){
 const pool=list(ids);return pool.length?pool[hash('torre2-deal-'+key)%pool.length]:null;
}
// What the shop charges today. The deal item gets a fixed discount.
export function marketPrice(item,key,dealId=null){
 if(!item)return 0;
 if(!key)return item.price;
 return round10(item.price*(item.id===dealId?DEAL_DISCOUNT:marketMultiplier(item.id,key)));
}
// Items the player may sell: consumables and rare loot, never TMs.
export const SELLABLE_KINDS=Object.freeze(['ball','heal','status']);
export function sellValue(id,martItems,key){
 const rare=RARE_LOOT[id];
 if(rare)return round10(rare.sell*(key?0.5+marketMultiplier(id,key)*0.5:1));
 const item=list(martItems).find(i=>i.id===id);
 if(!item||!SELLABLE_KINDS.includes(item.kind))return 0;
 return round10(item.price*SELL_RATE*(key?marketMultiplier(id,key):1));
}
export function sellable(state,martItems){
 const inv=state?.inventory||{};
 const ids=[...list(martItems).filter(i=>SELLABLE_KINDS.includes(i.kind)).map(i=>i.id),...RARE_IDS];
 return ids.filter(id=>Number.isInteger(inv[id])&&inv[id]>0);
}
// Plan a sale without touching the state. Returns the inventory/money patch.
export function planSale(state,id,count,martItems,key){
 const n=Math.max(1,Math.floor(Number(count)||1)),have=Number(state?.inventory?.[id])||0;
 const each=sellValue(id,martItems,key);
 if(!each)return {ok:false,reason:'Esse item não pode ser vendido.'};
 if(have<=0)return {ok:false,reason:'Você não tem esse item.'};
 const qty=Math.min(n,have),gain=each*qty;
 return {ok:true,qty,gain,each,patch:{inventory:{...state.inventory,[id]:have-qty},money:(Number(state.money)||0)+gain}};
}
