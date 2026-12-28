import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,readProfile,saveProfile,selectTechnique,selectCommission,finishRun,rewardFor} from '../dist/bubble-progress.mjs';
import {FACILITIES,RESEARCH,researchState,facilityLevel,commissionFor,commissionMet,commissionProgress} from '../dist/bubble-research.mjs';
import {createGame,advance,choose,campaignOffers,addEnemy,xpRange} from '../dist/bubble-model.mjs';
import fs from 'node:fs';
const stageId='1-2';
test('research is discovered by playing, purchased with existing stars, reequipped without a second charge, one technique at a time',()=>{
 const old={schema:18,stars:160,stageClears:['1-1','1-2','1-3'],stage:'2-1',discovered:['split','orbit'],recipes:['snow'],masteryClears:['1-1'],unlocked:{hero:['cat'],bubble:['rainbow']},selected:{hero:'cat',bubble:'rainbow'},garden:['windmill']};
 let p=normalizeProfile(old);
 assert.equal(p.stars,160);assert.equal(p.stage,'2-1');assert.equal(p.selected.hero,'cat');assert.equal(p.selected.bubble,'rainbow');assert.equal(p.technique,null);assert.equal(researchState(p,'trail'),'locked');
 assert.equal(selectTechnique(p,'trail').ok,false);assert.equal(researchState(p,'bounce'),'available');assert.equal(researchState(p,'frost'),'available');
 let res=selectTechnique(p,'split');assert.equal(res.ok,true);p=res.profile;assert.equal(p.stars,135);assert.deepEqual(p.research,['split']);assert.equal(facilityLevel(p,'workshop'),1);
 p=selectTechnique(p,'orbit').profile;assert.equal(p.stars,100);assert.equal(p.technique,'orbit');p=selectTechnique(p,'split').profile;assert.equal(p.stars,100);assert.equal(p.technique,'split');p=selectTechnique(p,null).profile;assert.equal(p.technique,null);assert.equal(p.research.length,2);
 const storage=new Map(),s={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};saveProfile(p,s);assert.deepEqual(readProfile(s),p);
 const low=normalizeProfile({...old,stars:2});assert.equal(selectTechnique(low,'bounce').ok,false);assert.equal(low.stars,2);
});
test('research grants its real skill, consumes an ordinary slot and first draft; never enabled in practice',()=>{
 for(const [id,d] of Object.entries(RESEARCH)){
  const g=createGame(1,false,{stageId,technique:id});
  assert.equal(g.technique,id);assert.deepEqual(g.cards,[id]);assert.equal(g.cardLevels[id],1);assert.equal(g.xpTier,1);assert.deepEqual(xpRange(g),[0,8]);assert.equal(g.level,1);
  assert.equal(g.active,d.active?id:null);assert.deepEqual(g.aux,d.active?[]:[id]);assert.ok(campaignOffers(g,false).every(k=>k!==undefined));
  g.nextSpawn=g.nextShot=g.nextEvent=Infinity;g.xp=3;advance(g);assert.equal(g.status,'play');g.xp=8;advance(g);assert.equal(g.status,'choice');assert.ok(choose(g,g.choices[0]));assert.equal(g.xpTier,2);
  assert.equal(createGame(2,true,{stageId,technique:id}).technique,null);
 }
 const normal=createGame(1,false,{stageId});assert.equal(normal.cards.length,0);assert.deepEqual(xpRange(normal),[0,3]);
 const bounce=createGame(2,false,{stageId,technique:'bounce'});addEnemy(bounce,bounce.player.x,bounce.player.y-60,'mint');bounce.nextSpawn=Infinity;bounce.nextShot=0;advance(bounce);assert.ok(bounce.bubbles.some(b=>b.bounces>=2));
 const orbit=createGame(3,false,{stageId,technique:'orbit'});addEnemy(orbit,orbit.player.x+40,orbit.player.y,'mint');orbit.nextSpawn=orbit.nextShot=Infinity;orbit.nextActive=0;advance(orbit);assert.ok(orbit.stats.activeHits>0||orbit.bubbles.length>0);
});
test('commissions are voluntary, snapshot on launch, award once after an actual completed normal run, rotate on completion',()=>{
 let p=normalizeProfile({stars:20});assert.equal(commissionFor(p),null);p=selectCommission(p,'rescue').profile;const c=commissionFor(p);assert.equal(c.goal,25);
 const g=createGame(500,false,{stageId,commission:c});g.saved=25;g.status='lost';assert.equal(commissionProgress(g,c),25);assert.equal(commissionMet(g,c),true);
 const base=rewardFor(g);const result=finishRun(p,g);assert.equal(result.commissionDone.group,'rescue');assert.equal(result.reward,base+c.reward);p=result.profile;assert.equal(p.stars,20+base+c.reward);assert.equal(p.commissions.counts.rescue,1);assert.equal(p.commissions.selected,null);assert.equal(commissionFor(p,'rescue').goal,45);
 assert.equal(finishRun(p,g).reward,0);const practice=createGame(501,true,{stageId,commission:c});practice.status='won';practice.saved=999;assert.equal(practice.commission,null);assert.equal(finishRun(p,practice).reward,0);assert.equal(p.commissions.counts.rescue,1);
});
test('unfinished commission retained, no arbitrary reward, future board changes do not overwrite an active run snapshot',()=>{
 let p=selectCommission(normalizeProfile({stars:20}),'magic').profile;const c=commissionFor(p),g=createGame(25,false,{stageId,commission:c});g.status='lost';
 const r=finishRun(p,g);assert.equal(r.commissionDone,null);assert.equal(r.profile.commissions.selected,'magic');assert.equal(r.profile.commissions.counts.magic,0);
 const next=createGame(26,false,{stageId,commission:c});next.status='lost';next.combos=['bloom'];p=selectCommission(r.profile,'explore').profile;const got=finishRun(p,next);assert.equal(got.profile.commissions.selected,'explore');assert.equal(got.profile.commissions.counts.magic,1);assert.equal(got.commissionDone.reward,10);
 const quest=commissionFor(normalizeProfile({commissions:{counts:{explore:2}}}),'explore');next.stats.dashes=10;next.stats.damage=4;assert.ok(!commissionMet(next,quest));next.stats.damage=3;assert.ok(commissionMet(next,quest));
});
test('new research and commissions sanitize malformed save and all rendered facility assets exist',()=>{const p=normalizeProfile({schema:19,research:['split','split','???'],technique:'orbit',commissions:{counts:{rescue:-100,magic:2.8,explore:'nope'},selected:'garbage'}});assert.deepEqual(p.research,['split']);assert.equal(p.technique,null);assert.deepEqual(p.commissions,{counts:{rescue:0,magic:2,explore:0},selected:null});for(const f of FACILITIES)assert.ok(fs.existsSync('dist/bubble-assets/'+f.art+'.webp'));});
