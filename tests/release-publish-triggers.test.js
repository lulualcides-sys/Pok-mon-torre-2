import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('every gameplay module physically overlaid into release triggers QA and publish',()=>{
 // Alpha 0.76.2 is the published release; 0.71.3 is kept as manual rollback.
 const builder=read('tools/pokearena/publish-alpha0762.mjs');
 const workflow=read('.github/workflows/torre2-alpha0762-publish.yml');
 const overlays=[...builder.matchAll(/\['(tools\/pokearena\/[^']+\.js)','torre2\/[^']+\.js'\]/g)]
  .map(x=>x[1]);
 assert.deepEqual(overlays,[
  'tools/pokearena/torre2-arena-move-policy.js',
  'tools/pokearena/torre2-johto-100-species.js',
  'tools/pokearena/torre2-auto-battle.js',
  'tools/pokearena/torre2-wobbuffet-native.js',
  'tools/pokearena/torre2-gen3-status.js',
  'tools/pokearena/torre2-versus-intro.js',
  'tools/pokearena/batch24/runtime.js',
  'tools/pokearena/torre2-campaign-core.js',
  'tools/pokearena/torre2-route-data.js',
  'tools/pokearena/torre2-trainer-cards.js',
  'tools/pokearena/torre2-campaign-scene.js',
  // Reviewed: identical to the built module plus playerSpriteId (Red/Leaf).
  'tools/pokearena/torre2-frlg-npc.js',
  // Reviewed: identical to the built module, restyled with the native kit.
  'tools/pokearena/torre2-battle-report.js',
  // Reviewed 2026-11-19: byte-identical to the pinned build module before
  // the per-round switch reset / campaign-only cooldown table.
  'tools/pokearena/torre2-party-battle.js',
  'tools/pokearena/torre2-move-pool.js',
  // Reviewed 2026-12-12: only adds Crobat (Zubat line) to the FRLG tables.
  'tools/pokearena/torre2-frlg-learnsets.js',
  // Reviewed 2026-11-19: byte-identical to the pinned build before the
  // Master Ball row / Master Ball sprite.
  'tools/pokearena/torre2-capture-arena.js',
  'tools/pokearena/torre2-ball-sprites.js',
  // Reviewed 2026-11-20: identical to the audited build before the Fly/Dig
  // visibility restore on a party switch.
  'tools/pokearena/torre2-combat-boundary.js',
  // Reviewed 2026-11-20: identical to the audited build before the Lugia/Ho-Oh rates.
  'tools/pokearena/torre2-capture-mechanics.js',
  // Reviewed NEW module 2026-12-12: offline 8-player CPU tournament.
  'tools/pokearena/torre2-new-190-data.js',
  'tools/pokearena/torre2-new-190-species.js',
  'tools/pokearena/torre2-torneo-scene.js',
  'tools/pokearena/torre2-economy.js',
  // Reviewed NEW module (not in the audited build): legacy, rewards, ranking.
  'tools/pokearena/torre2-legacy.js',
  'tools/pokearena/torre2-legendaries.js',
  'tools/pokearena/torre2-legendary-lairs.js',
  'tools/pokearena/torre2-fire-particle-cap.js',
  'tools/pokearena/torre2-daily-missions.js',
  'tools/pokearena/torre2-trade-code.js',
  'tools/pokearena/torre2-story.js',
  'tools/pokearena/torre2-route-weather.js',
  'tools/pokearena/torre2-challenge-tower.js',
  'tools/pokearena/torre2-battle-events.js',
  'tools/pokearena/torre2-individuality.js',
  'tools/pokearena/torre2-arena-trainers.js',
  'tools/pokearena/torre2-custom-battles.js',
  'tools/pokearena/torre2-trainer-look.js',
  'tools/pokearena/torre2-terrain.js',
  'tools/pokearena/torre2-npc-quests.js',
  'tools/pokearena/torre2-battle-speed.js',
  'tools/pokearena/torre2-world.js',
  'tools/pokearena/torre2-arena-follow.js',
  'tools/pokearena/torre2-dex-filter.js',
  'tools/pokearena/torre2-dex-extra.js',
  'tools/pokearena/torre2-themes.js',
  'tools/pokearena/torre2-defense-core.js',
  'tools/pokearena/torre2-defense-scene.js',
  'tools/pokearena/torre2-fx-preview-scene.js',
  'tools/pokearena/torre2-boss-entrance.js',
  'tools/pokearena/torre2-status-callouts.js',
  'tools/pokearena/multiplayer/torre2-multiplayer-core.js',
  'tools/pokearena/multiplayer/torre2-mqtt.js',
  'tools/pokearena/multiplayer/torre2-multiplayer.js'
 ],'Any changed or added release overlay must be reviewed explicitly');
 const pull=workflow.slice(workflow.indexOf('  pull_request:'),workflow.indexOf('  push:'));
 const push=workflow.slice(workflow.indexOf('  push:'),workflow.indexOf('  workflow_dispatch:'));
 for(const path of overlays){
  assert.ok(pull.includes("'"+path+"'"),'Missing QA trigger '+path);
  assert.ok(push.includes("'"+path+"'"),'Missing deployment trigger '+path);
 }
 assert.ok(push.includes("'tools/pokearena/publish-alpha0762.mjs'"));
 assert.ok(!push.includes("'.github/workflows/torre2-alpha0762-publish.yml'"),
  'Workflow-only changes must not republish a game release');
 assert.ok(!push.includes("'tests/alpha0713-hotfix-navigation-browser.cjs'"),
  'Test-only commits must not republish a game release');
 // The 0.71.3 pipeline must never publish on its own any more.
 const legacy=read('.github/workflows/torre2-alpha0713-hotfix-publish.yml');
 assert.ok(!/\n  push:\n/.test(legacy),'0.71.3 must not deploy on push (rollback only)');
 assert.match(legacy,/if: github\.event_name == 'workflow_dispatch' && github\.ref == 'refs\/heads\/main'/);
});
