import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {renderEquipment,renderEquipmentDetail,previewEquipmentDrops,settleEquipment} from '../dist/bubble-equipment.mjs';
import {createGame,chestChoices,describeCard} from '../dist/bubble-model.mjs';
import {weaponPreview} from '../dist/bubble-ui.mjs';
import {WEAPONS} from '../dist/bubble-weapons.mjs';
test('true gear preview reuses the same hunt and unique item sequence as settlement',()=>{
 const p=normalizeProfile({equipment:{hunt:'thunder',owned:['thunder-helmet','thunder-focus']}});assert.deepEqual(previewEquipmentDrops(p,2),['thunder-armor','thunder-boots']);
 const g=createGame(7,false,{stageId:'2-1',profile:p});g.hasMoved=true;g.t=50;g.stats.elites=1;g.status='lost';g.chestGearClaimed=true;assert.match(describeCard(g,'chestGear'),/逐电靴/);assert.deepEqual(settleEquipment(p,g).items,['thunder-armor','thunder-boots']);
});
test('selected set UI shows 2/4/6 stages and real next threshold',()=>{
 const p=normalizeProfile({equipment:{starter:true,owned:['frost-helmet','frost-armor'],slots:{helmet:'frost-helmet',armor:'frost-armor'}}});
 const html=renderEquipment(p,{selectedSet:'frost'});assert.match(html,/data-tier="2"/);assert.match(html,/data-tier="4"/);const modal=renderEquipmentDetail(p,{type:"set",id:"frost"});assert.match(modal,/还差 2 件/);assert.match(modal,/还差 4 件/);assert.equal((modal.match(/<article data-tier="[246]" class="active"/g)||[]).length,1);
});
test('weapon preview uses exact base damage, cadence and projectile speed',()=>{for(const [id,w] of Object.entries(WEAPONS)){const html=weaponPreview(id);assert.match(html,new RegExp('<strong>'+w.damage+'</strong>'));assert.ok(html.includes(w.interval+'s'));assert.ok(html.includes(String(w.speed)));}});
