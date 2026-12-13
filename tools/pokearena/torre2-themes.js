/* Pokémon Torre 2 — interface themes (owner list 2, item 17). Only the shared
 * UI colour kit (frames, buttons, backgrounds, text tones) changes; sprites,
 * portraits, battle art and approved visuals are never touched. The choice is
 * stored on the device only.
 */
export const THEME_KEY='torre2-theme';
export const THEME_ORDER=Object.freeze(['padrao','escuro','claro','gba']);
export const THEME_LABEL=Object.freeze({padrao:'PADRÃO',escuro:'ESCURO',claro:'CLARO',gba:'RETRÔ GBA'});
// Only keys that exist in the base client's UI kit (ui.js) are overridden.
export const THEMES=Object.freeze({
 padrao:Object.freeze({}),
 escuro:Object.freeze({fondo:0x05080f,cuadro:0x0a1020,borde:0x3a4d73,bordeLuz:0x5a73a6,relleno:0x16213f,rellenoLuz:0x22305a,
  rellenoBajo:0x0d1530,panel:0x090d1c,panelBorde:0x2a3a60,panelLuz:0x44609a,apagado:0x0c1226,apagadoBorde:0x1c2744,
  suave:'#9fb3d6',tenue:'#6f86ad'}),
 claro:Object.freeze({fondo:0x6c8fc7,cuadro:0x7ba0d6,borde:0xbcd8ff,bordeLuz:0xeaf4ff,relleno:0x4f86d1,rellenoLuz:0x74a6ee,
  rellenoBajo:0x3768b4,panel:0x2f67b1,panelBorde:0xa7cbf5,panelLuz:0xd5e8ff,apagado:0x5a7399,apagadoBorde:0x8aa3c9,
  suave:'#e3efff',tenue:'#c5d9f5',apagadoTexto:'#a9bddb'}),
 gba:Object.freeze({fondo:0x0f380f,cuadro:0x1c4a1c,contorno:0x0a2a0a,borde:0x8bac0f,bordeLuz:0xc4d86a,relleno:0x306230,
  rellenoLuz:0x4a7d3a,rellenoBajo:0x1f4a1f,panel:0x1a3f1a,panelBorde:0x7d9a2a,panelLuz:0xb4cc4a,apagado:0x24402a,
  apagadoBorde:0x4a6a3a,oro:0xe0f8a0,oroBorde:0xc4d86a,oroLuz:0xf4ffd0,texto:'#e8f8c8',suave:'#b4cc7a',tenue:'#8aa85a',
  amarillo:'#f4ffa0',apagadoTexto:'#5a7a4a',bordeTexto:'#0a2a0a',textoOscuro:'#0f380f'})
});
const originals=new WeakMap();
export function themeName(value){return THEME_ORDER.includes(value)?value:'padrao'}
export function readTheme(storage=globalThis.localStorage){
 try{return themeName(storage?.getItem(THEME_KEY))}catch{return 'padrao'}
}
export function saveTheme(name,storage=globalThis.localStorage){
 try{storage?.setItem(THEME_KEY,themeName(name));return true}catch{return false}
}
export function nextTheme(name){return THEME_ORDER[(THEME_ORDER.indexOf(themeName(name))+1)%THEME_ORDER.length]}
// Mutates the shared UI object in place; 'padrao' restores the original values.
export function applyTheme(ui,name){
 if(!ui||typeof ui!=='object')return 'padrao';
 if(!originals.has(ui))originals.set(ui,{...ui});
 const base=originals.get(ui),n=themeName(name);
 Object.assign(ui,base,THEMES[n]);
 return n;
}
