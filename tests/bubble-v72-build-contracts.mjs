import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {createGame,advance} from '../dist/bubble-model.mjs';
import {BUILD_CONTRACTS,BUILD_CONTRACT_IDS,CONTRACT_IDS,contractAllowed,contractTotal,contractObjective,buildQuota,activeBuildContract} from '../dist/bubble-contracts.mjs';
import {chooseSpecialization,chooseCareerPath} from '../dist/bubble-equipment.mjs';
import {renderTrialHall} from '../dist/bubble-trial-hall.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
import {playRoute} from './helpers/route-sim.mjs';
const slots=['helmet','armor','boots','cape','wings','focus'];
const profile=(id,xp=1970)=>{const d=BUILD_CONTRACTS[id],job=d.job;return normalizeProfile({stageClears:CHAPTERS.map(x=>x.id),adventurer:{xp,version:1},stars:100,equipment:{owned:slots.map(x=>job+'-'+x),slots:Object.fromEntries(slots.map(x=>[x,job+'-'+x])),jobs:['frost','thunder'],job,paths:{[job]:d.path}}});}
const rank=p=>({stageClears:p.stageClears,trialTiers:p.trialTiers,masteryClears:p.masteryClears,duels:p.duels,records:p.records,best:p.best,wins:p.wins,runs:p.runs,expeditions:p.expeditions,adventurer:p.adventurer,equipment:p.equipment});
test('Lv18 free-build challenge does not require fair trial III, remains separate and follows current career',()=>{
 const id='build-control',p=profile(id);assert.equal(activeBuildContract(p),id);assert.ok(contractAllowed(p,'1-3',id));assert.equal(contractAllowed(p,'1-2',id),false);assert.equal(contractAllowed(profile(id,1710),'1-3',id),false);assert.equal(contractAllowed(p,'1-3','contract-storm'),false);assert.equal(contractAllowed(p,'1-3','build-shatter'),false);assert.equal(CONTRACT_IDS.length,3);assert.equal(contractTotal(),12);
 const html=renderTrialHall(p,{island:1,stageId:'1-3'});assert.match(html,/流派挑战/);assert.match(html,/携带装备 · 不排行/);assert.match(html,/data-contract="1-3\|build-control"/);
 const old=normalizeProfile(JSON.parse(JSON.stringify(p)));assert.equal(old.equipment.paths.frost,'control');const g=createGame(7,false,{stageId:'1-3',mastery:id,profile:p});assert.equal(g.equipmentBuild.path,'control');assert.equal(g.mastery,false);assert.equal(contractObjective(g).value,'0/18');
 const trial=createGame(8,false,{stageId:'1-3',mastery:1,profile:p});assert.equal(trial.equipmentBuild.job,null);assert.equal(trial.contractId,null);
});
test('All four specializations achieve their own goals with active actual model play, not by rating fabricated scores',()=>{
 for(const id of BUILD_CONTRACT_IDS.slice(0,4)){const d=BUILD_CONTRACTS[id],p=profile(id),before=rank(p),g=playRoute({stageId:'1-3',path:null,bubble:d.weapon,hero:'bear',profile:p,contractId:id,seed:77});
 console.log(id,g.status,g.stats[d.counter],g.t,g.stats.damage);
 assert.ok(g.stats[d.counter]>=buildQuota('1-3',id),id+' quota');assert.equal(g.status,'won',id);const r=finishRun(p,g);assert.equal(r.reward,d.reward);assert.equal(r.contractDone.won,true);assert.deepEqual(rank(r.profile),before);assert.equal(finishRun(r.profile,g).reward,0);
 const saved=normalizeProfile(JSON.parse(JSON.stringify(r.profile)));assert.ok(saved.buildContracts['1-3'][id]);assert.deepEqual(saved.contracts,{});
 const switchJob=chooseSpecialization(saved,d.job==='frost'?'thunder':'frost').profile;assert.ok(normalizeProfile(switchJob).buildContracts['1-3'][id]);
 const second=playRoute({stageId:'1-3',path:null,bubble:d.weapon,hero:'bear',profile:saved,contractId:id,seed:77});assert.equal(finishRun(saved,second).reward,0);
 }
});
test('Missing count cannot succeed even after boss clear; idle and wrong career are rejected',()=>{
 const id='build-charge',p=profile(id),g=createGame(8,false,{stageId:'1-3',mastery:id,profile:p});
 g.t=70;g.bossCleared=true;g.stats.careerCharge=15;advance(g,{x:1});assert.equal(g.status,'lost');assert.equal(finishRun(p,g).reward,0);
 const invalid=createGame(9,false,{stageId:'1-3',mastery:id,profile:profile('build-control')});invalid.stats.careerCharge=9;invalid.bossCleared=true;invalid.t=90;advance(invalid,{x:1});assert.equal(invalid.status,'lost');
 const idle=playRoute({stageId:'1-3',path:null,bubble:'crystal',hero:'bear',profile:p,contractId:id,active:false,seed:77});assert.equal(finishRun(p,idle).reward,0);
});
