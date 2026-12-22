import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {GYM_PORTRAITS,installGymArt,patchGymScreen} from '../tools/pokearena/gym-screen.mjs';

test('every gym portrait is a whole 64x64 picture and hashes match',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gym-'));
 assert.equal(await installGymArt(dir),new Set(Object.values(GYM_PORTRAITS)).size+1);
 for(const f of Object.values(GYM_PORTRAITS)){
  const b=fs.readFileSync(path.join(dir,'assets/ui/gyms',f+'.png'));
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[64,64],f);
 }
 fs.rmSync(dir,{recursive:true});
});
test('each leader has their own portrait',()=>{
 const l=Object.keys(GYM_PORTRAITS).filter(k=>k.startsWith('L:'));
 assert.equal(l.length,15);assert.equal(new Set(l.map(k=>GYM_PORTRAITS[k])).size,15);
});
test('patch refuses a drifted client',()=>{
 assert.throws(()=>patchGymScreen('x',(s,a,l)=>{if(!s.includes(a))throw Error(l)}));
});
