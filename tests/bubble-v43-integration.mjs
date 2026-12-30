import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,finishRun} from '../web/bubble-progress.mjs';
import {createGame} from '../web/bubble-model.mjs';
import {claimStarterEquipment,equipmentEffects,chooseSpecialization} from '../web/bubble-equipment.mjs';
import {featureAllowed} from '../web/bubble-adventurer.mjs';
import {renderHome} from '../web/bubble-ui.mjs';
import {rememberEnemyIntro} from '../web/bubble-enemy-intro.mjs';
test('V43 gear workshop unlocks through meta progression, old players have access, cloud migration retains ownership and job',()=>{
 const fresh=normalizeProfile({}),old=normalizeProfile({stageClears:['1-1'],stars:100});
 assert.equal(featureAllowed(fresh,'equipment'),false);assert.ok(featureAllowed(old,'equipment'));
 assert.doesNotMatch(renderHome(fresh,true),/data-action="equipment"/);assert.match(renderHome(old,true),/data-action="equipment"/);
 const kit=claimStarterEquipment(old,'frost').profile,p=normalizeProfile(JSON.parse(JSON.stringify(kit)));
 assert.equal(p.equipment.slots.helmet,'frost-helmet');assert.equal(equipmentEffects(p).frost.pieces,2);
});
test('V43 actual settlement delivers boss loot and career; repeating the same run never duplicates rewards',()=>{
 let p=normalizeProfile({stageClears:['1-1'],stars:50});p=claimStarterEquipment(p,'frost').profile;
 const g=createGame(907,false,{stageId:'1-2',profile:p});g.t=94;g.status='won';g.bossCleared=true;g.saved=65;g.hasMoved=true;
 const r=finishRun(p,g);assert.equal(r.firstClear,true);assert.equal(r.equipmentReward.source,'boss');assert.equal(r.equipmentReward.items.length,1);assert.ok(r.equipmentReward.jobs.includes('frost'));
 const q=normalizeProfile(r.profile);assert.ok(q.equipment.owned.includes(r.equipmentReward.items[0]));assert.ok(chooseSpecialization(q,'frost').ok);
 const again=finishRun(q,g);assert.equal(again.reward,0);assert.equal(again.equipmentReward,undefined);assert.deepEqual(again.profile.equipment,q.equipment);
});
test('V43 first-seen enemy record survives JSON/cloud normalization and previous rescued enemies remain seen',()=>{
 const p=normalizeProfile({bestiary:['mint']});assert.ok(p.enemyIntroSeen.includes('mint'));
 const q=rememberEnemyIntro(p,'elite'),restored=normalizeProfile(JSON.parse(JSON.stringify(q)));
 assert.ok(restored.enemyIntroSeen.includes('elite'));assert.deepEqual(rememberEnemyIntro(restored,'elite').enemyIntroSeen,restored.enemyIntroSeen);
});

test('full career outfit appears in the home portrait for all three heroes',()=>{for(const hero of ['hero','bear','cat']){const slots=Object.fromEntries(['helmet','armor','boots','cape','wings','focus'].map(x=>[x,'frost-'+x]));const p=normalizeProfile({stageClears:['1-1'],unlocked:{hero:[hero]},selected:{hero},equipment:{owned:Object.values(slots),slots}});const markup=renderHome(p,true);assert.match(markup,/data-fitted-portrait="frost-armor-body"/);assert.match(markup,/data-fitted-portrait="frost-helmet"/);if(hero==='cat')assert.match(markup,/fitted-cat-portrait-idle-frost/);else if(hero==='hero')assert.match(markup,/spine-rabbit-v57\/portrait-idle/);}});
