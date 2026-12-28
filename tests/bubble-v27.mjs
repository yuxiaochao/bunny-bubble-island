import test from 'node:test';import assert from 'node:assert/strict';
import {openLoadout,previewLoadout,selectedLoadout,commitLoadout} from '../dist/bubble-loadout.mjs';
import {readProfile,saveProfile,normalizeProfile,selectTechnique,selectCommission} from '../dist/bubble-progress.mjs';
import {createGame,advance,addEnemy,choose} from '../dist/bubble-model.mjs';
import {guardPose,guardFragments} from '../dist/bubble-guard.mjs';
import {renderEffects,enqueueEffect} from '../dist/bubble-controls.mjs';
import {beginExpedition,pickPath,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}};
const initial=()=>normalizeProfile({schema:22,stars:456,stageClears:['1-1','1-2','1-3'],unlocked:{hero:['bear'],bubble:['giant']},selected:{hero:'bear',bubble:'giant'}});
test('weapon preview is reversible, return and reload keep the original equipped choice',()=>{
 const storage=memory(),p=saveProfile(initial(),storage),before=JSON.stringify(p);let draft=openLoadout(p);draft=previewLoadout(draft,'ice');assert.equal(selectedLoadout(draft,p),'ice');assert.equal(selectedLoadout(null,readProfile(storage)),'giant');assert.equal(JSON.stringify(readProfile(storage)),before);assert.equal(previewLoadout(draft,'invalid'),draft);assert.equal(commitLoadout(null,p,storage).ok,false);
 assert.equal(selectedLoadout(openLoadout(readProfile(storage)),p),'giant');
});
test('explicit commit saves selected weapon and retains nested prep changes, stars and clears',()=>{
 const storage=memory(),p=saveProfile(initial(),storage),draft=previewLoadout(openLoadout(p),'rainbow');const later=selectCommission(selectTechnique(p,null).profile,'explore').profile;later.stars=390;saveProfile(later,storage);
 const result=commitLoadout(draft,readProfile(storage),storage);assert.equal(result.ok,true);const after=readProfile(storage);assert.equal(after.selected.bubble,'rainbow');assert.ok(after.unlocked.bubble.includes('rainbow'));assert.equal(after.selected.hero,'bear');assert.equal(after.stars,390);assert.deepEqual(after.stageClears,p.stageClears);assert.equal(after.commissions.selected,'explore');
});
test('committed selection reaches practice, campaign, expedition, trial and duel while preserving route',()=>{
 const storage=memory(),p=initial();assert.ok(beginExpedition(p,1,'test-route'));assert.ok(pickPath(p,'wild'));saveProfile(p,storage);const route=expeditionSnapshot(p),draft=previewLoadout(openLoadout(p),'crystal');commitLoadout(draft,readProfile(storage),storage);const after=readProfile(storage);assert.deepEqual(expeditionSnapshot(after),route);
 for(const mode of [{practice:true},{},{expedition:route},{mastery:1},{duel:true}]){const g=createGame(12,!!mode.practice,{stageId:'1-1',...after.selected,...mode});assert.equal(g.weapon,'crystal');assert.equal(g.hero,'bear');}
});
test('shield blocks exactly one hit, creates distinct break effect and recharges in 18 seconds',()=>{
 const g=createGame(2,false,{stageId:'1-1',hero:'bear'});g.nextShot=g.nextSpawn=g.nextWave=Infinity;const p=g.player;addEnemy(g,p.x,p.y,'mint');advance(g);assert.equal(p.guard,0);assert.equal(p.hp,p.maxHP);assert.ok(g.effects.some(e=>e.type==='guard-break'));assert.ok(g.events.includes('guard-block'));
 g.enemies=[];g.status='choice';g.choiceKind='rare';g.choices=['guard'];assert.ok(choose(g,'guard'));assert.equal(p.guard,1);p.guard=0;g.t=g.guardAt;advance(g);assert.equal(p.guard,1);assert.ok(g.effects.some(e=>e.type==='guard-gain'));
});
test('guard effects survive economy rendering and crowded particle queue; still pose fits all heroes',()=>{
 const effects=Array.from({length:100},()=>({type:'hit'}));assert.ok(enqueueEffect(effects,{type:'guard-break'}));assert.ok(renderEffects(effects,'economy',true).some(e=>e.type==='guard-break'));for(const hero of ['hero','bear','cat']){const pose=guardPose(hero,20,true);assert.deepEqual(pose,guardPose(hero,5,true));assert.ok(pose.w>=78&&pose.h>=77&&pose.offset<0);}assert.equal(guardFragments(.25).length,9);assert.equal(guardFragments(.25,true).length,5);assert.ok(guardFragments(.9).every(f=>f.alpha<.2));
});
