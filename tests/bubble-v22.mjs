import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,finishRun,readProfile,saveProfile,rewardFor} from '../dist/bubble-progress.mjs';
import {CHAPTERS,STAGE} from '../dist/bubble-chapters.mjs';
import {TRIAL_TIERS,highestTier,tierAllowed,totalTiers,duelAllowed,duelKey,duelKit} from '../dist/bubble-trials.mjs';
import {WEAPONS,weaponRecipe} from '../dist/bubble-weapons.mjs';
import {createGame,advance,DT,addEnemy} from '../dist/bubble-model.mjs';
import {playRoute} from './helpers/route-sim.mjs';
const clears=CHAPTERS.map(s=>s.id);
test('old mastery clears migrate to tier I, old saves retain unlocked stages, research, trip, stars and selected equipment',()=>{
 const p=normalizeProfile({schema:21,stars:400,stageClears:clears,masteryClears:['1-1','2-2'],discovered:['evo-weapon-star'],research:['bounce'],technique:'bounce',unlocked:{hero:['cat'],bubble:['ice']},selected:{hero:'cat',bubble:'ice'},expedition:{id:'route-old',island:3,status:'active',history:[],path:'calm'}});
 assert.equal(p.stars,400);assert.equal(highestTier(p,'1-1'),1);assert.equal(highestTier(p,'2-2'),1);assert.equal(totalTiers(p),2);assert.equal(p.technique,'bounce');assert.equal(p.selected.hero,'cat');assert.equal(p.expedition.island,3);assert.equal(p.records.weapon.star.awakened,true);assert.equal(p.records.weapon.star.wins,0);assert.deepEqual(p.masteryClears,['1-1','2-2']);assert.equal(tierAllowed(p,'1-1',2),true);assert.equal(tierAllowed(p,'1-1',3),false);
 const m=new Map(),storage={setItem:(k,v)=>m.set(k,v),getItem:k=>m.get(k)};saveProfile(p,storage);assert.deepEqual(readProfile(storage),p);
});
test('mastery tiers must be earned sequentially and grant each first-clear reward once, no campaign advance',()=>{
 let p=normalizeProfile({schema:22,stageClears:['1-1'],stage:'1-2'});const run=(tier,seed)=>{const g=createGame(seed,false,{stageId:'1-1',masteryTier:tier});g.status='won';g.bossCleared=true;return g;};
 let r=finishRun(p,run(3,1));assert.equal(r.masteryClear,false);assert.equal(highestTier(r.profile,'1-1'),0);p=r.profile;
 for(const tier of [1,2,3]){const g=run(tier,tier+5);const base=rewardFor(g),r=finishRun(p,g);assert.equal(r.trialClear,tier);assert.ok(r.reward>=base+TRIAL_TIERS[tier].reward);p=r.profile;assert.equal(highestTier(p,'1-1'),tier);assert.equal(p.stage,'1-2');assert.deepEqual(p.stageClears,['1-1']);assert.equal(finishRun(p,g).reward,0);}
 assert.equal(totalTiers(p),3);assert.equal(finishRun(p,run(3,99)).masteryClear,false);assert.equal(tierAllowed(p,'1-2',1),false);
});
test('tier II adds elite and boss pressure; tier III reduces starting life and creates real timed danger zones',()=>{
 const a=createGame(1,false,{stageId:'2-2',mastery:true}),b=createGame(1,false,{stageId:'2-2',masteryTier:2}),c=createGame(1,false,{stageId:'2-2',masteryTier:3});assert.equal(a.masteryTier,1);assert.ok(b.stage.bossHP>a.stage.bossHP);assert.ok(b.eliteSchedule.length>a.eliteSchedule.length);assert.ok(c.eliteSchedule.length>=b.eliteSchedule.length);assert.equal(c.player.hp,a.player.hp-1);assert.ok(c.stage.spawnFactor<b.stage.spawnFactor);
 c.t=24;c.nextShot=c.nextSpawn=c.nextEvent=Infinity;advance(c);assert.ok(c.hazards.some(h=>h.kind==='trial'));assert.ok(c.trialAt>c.t);
});
test('records track actual distinct cleared stages, award 3-stage badges once, failed or practice runs do not fake victory',()=>{
 let p=normalizeProfile({schema:22,stageClears:clears});for(const stageId of ['1-1','1-2','1-3']){const g=createGame(Number(stageId.at(-1)),false,{stageId,bubble:'ice',hero:'cat'});g.status='won';g.bossCleared=true;g.saved=54;g.stats.professionTriggers=3;const r=finishRun(p,g);p=r.profile;if(stageId==='1-3')assert.deepEqual(r.recordRewards.map(x=>x.key).sort(),['hero-cat-3','weapon-ice-3']);}
 assert.equal(p.records.weapon.ice.stages.length,3);assert.equal(p.records.hero.cat.triggers,9);assert.equal(p.records.hero.cat.wins,3);assert.equal(p.records.weapon.ice.best,54);
 const g=createGame(33,false,{stageId:'1-1',bubble:'ice',hero:'cat'});g.status='won';g.bossCleared=true;const same=finishRun(p,g);assert.equal(same.recordRewards.length,0);p=same.profile;const loss=createGame(34,false,{stageId:'2-1',bubble:'ice',hero:'cat'});loss.status='lost';loss.evolutions=['weapon-ice'];const found=finishRun(p,loss);assert.ok(found.recordRewards.some(x=>x.target==='awake'));assert.equal(found.profile.records.weapon.ice.stages.length,3);const practice=createGame(35,true,{stageId:'1-1',bubble:'ice'});practice.status='won';assert.equal(finishRun(found.profile,practice).profile,found.profile);
});
test('duel is a fixed awakened kit against immediate boss, separate from research and quest and normal progression',()=>{
 const p=normalizeProfile({schema:21,stars:200,stageClears:['1-1'],discovered:['bounce'],research:['bounce'],technique:'bounce'});assert.ok(duelAllowed(p,'1-1'));assert.equal(duelAllowed(p,'1-2'),false);
 for(const id of Object.keys(WEAPONS)){const g=createGame(1,false,{stageId:'1-1',bubble:id,technique:'bounce',duel:true,mastery:true,commission:{group:'rescue'}});assert.ok(g.duel);assert.equal(g.mastery,false);assert.equal(g.technique,null);assert.equal(g.commission,null);assert.equal(g.bossSpawned,true);assert.equal(g.end,80);assert.equal(g.nextSpawn,Infinity);assert.equal(g.xpTier,9);assert.ok(g.evolutions.includes(weaponRecipe(id)));assert.equal(g.aux.length,3);assert.equal(g.active,'rainstorm');assert.equal(g.enemies.filter(x=>x.kind==='boss').length,1);assert.equal(rewardFor(g),0);assert.deepEqual(g.aux,duelKit(id).aux);}
 let g=createGame(2,false,{stageId:'1-1',duel:true,bubble:'star'});g.status='won';g.bossCleared=true;g.t=19;g.discoveries=['evo-weapon-star'];g.stats.damage=1;const r=finishRun(p,g);assert.equal(r.reward,6);assert.equal(r.duelDone.first,true);assert.equal(r.profile.duels[duelKey('1-1','star')],19);assert.equal(r.profile.runs,p.runs);assert.equal(r.profile.records.weapon.star.wins,0);assert.ok(!r.profile.discovered.includes('evo-weapon-star'));assert.equal(finishRun(r.profile,g).reward,0);
 g=createGame(3,false,{stageId:'1-1',duel:true,bubble:'star'});g.status='won';g.bossCleared=true;g.t=15;const faster=finishRun(r.profile,g);assert.equal(faster.duelDone.best,true);assert.equal(faster.duelDone.first,false);assert.equal(faster.reward,0);assert.equal(faster.profile.duels[duelKey('1-1','star')],15);
 g=createGame(4,false,{stageId:'1-1',duel:true,bubble:'star'});g.stats.damage=4;advance(g);assert.equal(g.status,'lost');assert.equal(finishRun(faster.profile,g).reward,0);
});
test('all 12 bosses with five weapon duel kits are mechanically winnable with movement, stationary first-boss per island loses',()=>{
 for(const stageId of clears)for(const bubble of Object.keys(WEAPONS)){const g=playRoute({stageId,bubble,path:null,duel:true});assert.equal(g.status,'won',stageId+' '+bubble);assert.ok(g.stats.damage<=3);assert.ok(g.t<=80);if(STAGE(stageId).chapter>=2)assert.equal(g.stats.bossPhase,STAGE(stageId).bossPhases);}
 for(const stageId of ['1-1','2-1','3-1'])assert.equal(playRoute({stageId,bubble:'star',path:null,duel:true,active:false}).status,'lost');
});
test('higher tier IIs and IIIs are playable across three islands and idle tier III loses',()=>{
 for(const stageId of ['1-1','2-3','3-3'])for(const tier of [2,3]){const g=playRoute({stageId,bubble:'ice',path:null,masteryTier:tier});assert.equal(g.status,'won',stageId+' '+tier);}
 assert.equal(playRoute({stageId:'1-1',path:null,masteryTier:3,active:false}).status,'lost');
});
