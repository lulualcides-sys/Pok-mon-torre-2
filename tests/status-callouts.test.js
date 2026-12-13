import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../tools/pokearena/torre2-status-callouts.js',import.meta.url),'utf8')
 .replace("import * as vfx from '../vfx.js';","const vfx={};");
const {statusChanges}=await import('data:text/javascript,'+encodeURIComponent(src));
test('adds only the missing pop-ups and a cure message',()=>{
 assert.deepEqual(statusChanges({},{quemado:{}}).map(c=>c.text),['BURNED!']);
 assert.deepEqual(statusChanges({},{paralizado:{}}).map(c=>c.text),['PARALYZED!']);
 assert.deepEqual(statusChanges({},{congelado:{}}).map(c=>c.text),['FROZEN!']);
 assert.deepEqual(statusChanges({},{veneno:{}}),[],'POISONED! already exists in the base client');
 assert.deepEqual(statusChanges({veneno:true},{}).map(c=>c.text),['CURED!']);
 assert.deepEqual(statusChanges({quemado:true},{quemado:{}}),[],'no repeat while it stays on');
});
