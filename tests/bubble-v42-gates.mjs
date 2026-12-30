import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile} from '../web/bubble-progress.mjs';import {renderHome} from '../web/bubble-ui.mjs';import {campaignMap} from '../web/bubble-route-map.mjs';
const has=(html,id)=>html.includes('data-action="'+id+'"');
test('V42: fresh home exposes play/practice and next unlock, not advanced destinations',()=>{
 const p=normalizeProfile({}),h=renderHome(p,true),m=campaignMap(p,1);
 for(const id of ['map','practice','settings'])assert.ok(has(h,id),id);
 for(const id of ['shop','weapons','garden','expedition','leaderboard'])assert.ok(!has(h,id),id);
 for(const id of ['weapons','expedition','book','trials'])assert.ok(!has(m,id),id);
 assert.match(h,/Lv\.1/);assert.match(h,/Lv\.2 · 泡泡武器/);
});
test('V42: levels actually progressively expose entries, old active profiles keep all',()=>{
 let p=normalizeProfile({stageClears:['1-1']});
 let h=renderHome(p,true);assert.match(h,/Lv\.6/);for(const id of ['shop','weapons','garden','expedition','leaderboard'])assert.ok(has(h,id),id);
 p=normalizeProfile({adventurer:{version:1,xp:10}});h=renderHome(p,true);assert.ok(has(h,'weapons'));assert.ok(!has(h,'garden'));
 p=normalizeProfile({adventurer:{version:1,xp:52}});h=renderHome(p,true);assert.ok(has(h,'garden'));assert.ok(has(h,'leaderboard'));assert.ok(!has(h,'expedition'));
});
