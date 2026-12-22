import test from 'node:test';
import assert from 'node:assert/strict';
import {fitPitch,MENU_BOTTOM,patchTitleMenuLayout} from '../tools/pokearena/title-menu-layout.mjs';
test('the eight PLAY entries stay inside the 360 px stage on desktop and phone',()=>{
 for(const [top,pitch] of [[138,29],[118,32]]){
  const p=fitPitch(top,8,pitch);
  assert.ok(top+8*p<=MENU_BOTTOM&&MENU_BOTTOM<360);assert.ok(p>=26);
 }
 assert.equal(fitPitch(138,6,29),29,'short menus keep the native pitch');
});
test('refuses an unknown title source',()=>{
 assert.throws(()=>patchTitleMenuLayout('x',(t,p,l)=>{if(t.split(p).length!==2)throw Error(l)}));
});
