import test from 'node:test';import assert from 'node:assert/strict';
import {renderHome,weaponPreview,cardCue} from '../dist/bubble-ui.mjs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {WEAPONS} from '../dist/bubble-weapons.mjs';
import {CARDS} from '../dist/bubble-model.mjs';
test('visual home preserves all access points, shows next stage, stars and true progress',()=>{
 const p=normalizeProfile({schema:22,stars:456,stageClears:['1-1','1-2','1-3','2-1'],unlocked:{hero:['cat'],bubble:['giant']},selected:{hero:'cat',bubble:'giant'}}),before=JSON.stringify(p);
 const html=renderHome(p,true,'<div>goal</div>');
 for(const a of ['settings','shop','map','weapons','garden','expedition','practice'])assert.ok(html.includes('data-action="'+a+'"'),a);
 assert.match(html,/2-2 · 迷雾菇沼/);assert.match(html,/456 颗星星/);assert.match(html,/通关 4\/12/);
 assert.equal((html.match(/span class="complete"/g)||[]).length,4);assert.equal(JSON.stringify(p),before);
 assert.match(renderHome(p,false),/data-action="map" disabled/);
});
test('each weapon preview has its own explanatory geometry, source and accessible mechanics',()=>{
 const expected={star:'stream',crystal:'demo-beam',giant:'giant-impact',ice:'ice-impact',rainbow:'demo-split-line'};
 for(const [id,w] of Object.entries(WEAPONS)){const html=weaponPreview(id);assert.ok(html.includes(expected[id]));assert.ok(html.includes(w.art));assert.ok(html.includes(w.desc));assert.ok(html.includes(w.name));}
});
test('card cues preserve essential slot, level and evolution semantics without duplicate copy',()=>{
 assert.equal(cardCue(CARDS.bounce,0).label,'辅助魔法');
 assert.equal(cardCue(CARDS.bounce,2).text,'Lv.2 → 3');
 assert.equal(cardCue(CARDS.orbit,0).text,'主动');
 assert.equal(cardCue(CARDS['evo-weapon-giant'],1).text,'♛ 觉醒');
 assert.equal(cardCue(CARDS.heal,0).label,'即时祝福，不占槽位');
});
