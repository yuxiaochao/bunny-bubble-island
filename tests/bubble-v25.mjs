import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {ISLANDS} from '../dist/bubble-chapters.mjs';
import {beginExpedition,pickPath,settleExpedition,pickBoon,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {chapterWaypoints,campaignMap,expeditionMap,islandStatus} from '../dist/bubble-route-map.mjs';
const partial=()=>normalizeProfile({schema:22,stars:265,stage:'2-2',stageClears:['1-1','1-2','1-3','2-1'],selected:{hero:'cat',bubble:'giant'},unlocked:{hero:['cat'],bubble:['giant']}});
test('campaign map matches player screenshot unlocks, preserves stage and trial actions',()=>{
 const p=partial(),before=JSON.stringify(p),nodes=chapterWaypoints(p,2);
 assert.deepEqual(nodes.map(n=>n.state),['cleared','open','locked']);assert.equal(nodes[1].recommended,true);
 assert.ok(nodes[0].x<nodes[1].x&&nodes[2].x<nodes[1].x);
 const html=campaignMap(p,2);assert.match(html,/data-stage="2-1"\s+aria-label/);assert.match(html,/data-mastery="2-1"/);assert.match(html,/data-stage="2-2"\s+aria-label/);assert.match(html,/data-stage="2-3" disabled/);assert.match(html,/data-island="3" disabled/);
 assert.equal(JSON.stringify(p),before);
});
test('harbor map gates by cleared islands and every active branch remains actionable',()=>{
 const p=partial();assert.deepEqual(ISLANDS.map(i=>islandStatus(p,i).expedition),[true,false,false,false]);
 let html=expeditionMap(p);assert.match(html,/data-trip="1"\s+aria-label/);assert.doesNotMatch(html,/data-trip="1"\s+disabled/);assert.match(html,/data-trip="2" disabled/);assert.match(html,/data-trip="3" disabled/);
 assert.ok(beginExpedition(p,1,'test-trip'));html=expeditionMap(p);assert.match(html,/data-path="calm"/);assert.match(html,/data-path="wild"/);assert.match(html,/data-action="route-launch" disabled/);
 assert.ok(pickPath(p,'wild'));html=expeditionMap(p);assert.match(html,/data-path="wild" aria-pressed="true"/);assert.match(html,/进入 精英秘径/);
 const s=expeditionSnapshot(p);settleExpedition(p,{expedition:s,status:'won',bossCleared:true});html=expeditionMap(p);assert.match(html,/data-boon="shield"/);assert.doesNotMatch(html,/data-action="route-launch"/);assert.ok(pickBoon(p,'treasure'));html=expeditionMap(p);assert.match(html,/携带 星星宝袋/);assert.match(html,/\+24 ⭐/);assert.match(html,/精英秘径/);
});
