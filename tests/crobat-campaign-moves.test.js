import test from 'node:test';
import assert from 'node:assert/strict';
import {frlgKnownMoves,frlgUnlockLevel} from '../tools/pokearena/torre2-frlg-learnsets.js';
test('Crobat inherits the Zubat/Golbat learnset in the campaign',()=>{
 const known=frlgKnownMoves('crobat');
 for(const m of ['bite','wing-attack','confuse-ray','air-cutter','poison-fang'])assert.ok(known.includes(m),m);
 assert.equal(frlgUnlockLevel('crobat','wing-attack'),40);
});
