import test from 'node:test';
import assert from 'node:assert/strict';
import {THEMES,THEME_ORDER,applyTheme,nextTheme,themeName,readTheme,saveTheme,THEME_KEY} from '../tools/pokearena/torre2-themes.js';
const baseUi=()=>({fondo:1,cuadro:2,contorno:3,borde:4,bordeLuz:5,relleno:6,rellenoLuz:7,rellenoBajo:8,panel:9,panelBorde:10,panelLuz:11,
 apagado:12,apagadoBorde:13,oro:14,oroBorde:15,oroLuz:16,texto:'#ffffff',suave:'#aaa',tenue:'#bbb',amarillo:'#ffd23c',
 apagadoTexto:'#ccc',bordeTexto:'#061433',textoOscuro:'#0c1d44'});
test('themes only override existing UI kit keys and keep the type of each value',()=>{
 const ui=baseUi();
 for(const name of THEME_ORDER)for(const [k,v] of Object.entries(THEMES[name])){
  assert.ok(k in ui,name+' unknown key '+k);assert.equal(typeof v,typeof ui[k],name+'.'+k);
 }
});
test('applying a theme changes the kit and padrao restores it exactly',()=>{
 const ui=baseUi(),orig={...ui};
 assert.equal(applyTheme(ui,'gba'),'gba');assert.notDeepEqual(ui,orig);assert.equal(ui.panel,THEMES.gba.panel);
 applyTheme(ui,'claro');assert.equal(ui.panel,THEMES.claro.panel);assert.equal(ui.contorno,orig.contorno,'claro keeps the outline of the original');
 assert.equal(applyTheme(ui,'padrao'),'padrao');assert.deepEqual(ui,orig);
 assert.equal(applyTheme(ui,'nope'),'padrao');
});
test('cycling, validation and storage failures never throw',()=>{
 assert.equal(nextTheme('padrao'),'escuro');assert.equal(nextTheme('gba'),'padrao');assert.equal(themeName('x'),'padrao');
 const mem=new Map(),st={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
 assert.equal(readTheme(st),'padrao');assert.equal(saveTheme('escuro',st),true);assert.equal(mem.get(THEME_KEY),'escuro');assert.equal(readTheme(st),'escuro');
 const bad={getItem(){throw new Error('x')},setItem(){throw new Error('x')}};
 assert.equal(readTheme(bad),'padrao');assert.equal(saveTheme('gba',bad),false);
});
