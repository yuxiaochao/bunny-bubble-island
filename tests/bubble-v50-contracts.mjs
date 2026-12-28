import test from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {createGame,advance,addEnemy} from '../dist/bubble-model.mjs';
import {CONTRACT_IDS,CONTRACTS,contractAllowed,contractCount,contractTotal,totalContractCount,contractStage,contractObjective} from '../dist/bubble-contracts.mjs';
import {renderTrialHall} from '../dist/bubble-trial-hall.mjs';
import {renderContractResult} from '../dist/bubble-contract-ui.mjs';
import {CHAPTERS,STAGE} from '../dist/bubble-chapters.mjs';
import {playRoute} from './helpers/route-sim.mjs';
const all=CHAPTERS.map(s=>s.id);
const profile=()=>normalizeProfile({stageClears:all,trialTiers:{'1-3':3,'2-3':3,'3-3':3},stars:50});
const [storm,hunt,oath]=CONTRACT_IDS;
const completed=(id,seed=11,stageId='1-3')=>{const g=createGame(seed,false,{stageId,mastery:id});g.t=100;g.status='won';g.bossCleared=true;g.hasMoved=true;g.stats.elites=3;return g;}
const rank=p=>({stageClears:p.stageClears,trialTiers:p.trialTiers,masteryClears:p.masteryClears,duels:p.duels,records:p.records,best:p.best,wins:p.wins,runs:p.runs,expeditions:p.expeditions,adventurer:p.adventurer,equipment:p.equipment});
const quiet=g=>{g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g;};
test('V50 only eligible island finale after tier III exposes the first challenge; old and malformed saves cannot jump the seal chain',()=>{
 const p=profile(),old=normalizeProfile({stageClears:all,trialTiers:{'1-3':2,'2-1':3}});
 assert.ok(contractAllowed(p,'1-3',storm));assert.ok(!contractAllowed(p,'1-3',hunt));assert.ok(!contractAllowed(p,'1-3',oath));
 assert.ok(!contractAllowed(old,'1-3',storm));assert.ok(!contractAllowed(old,'2-1',storm));assert.ok(!contractAllowed(p,'1-2',storm));
 const forged=normalizeProfile({...p,contracts:{'1-3':{[hunt]:{best:50,wins:9},[oath]:{best:40,wins:2}},'1-2':{[storm]:{best:20,wins:1}},'2-3':{[storm]:{best:-1,wins:1}}}});
 assert.equal(totalContractCount(forged),0);assert.equal(contractTotal(),CHAPTERS.filter(s=>s.n===3).length*3);assert.equal(totalContractCount(old),0);
});
test('V50 each seal is a one-time actual success reward; replay updates personal time without farming, and public/campaign records remain identical',()=>{
 let p=profile(),before=rank(p),stars=p.stars;
 for(const [i,id] of CONTRACT_IDS.entries()){
  assert.ok(contractAllowed(p,'1-3',id));const g=completed(id,i+10);
  const r=finishRun(p,g);assert.equal(r.reward,CONTRACTS[id].reward);assert.ok(r.contractDone.first);assert.equal(r.profile.stars,p.stars+CONTRACTS[id].reward);
  assert.deepEqual(rank(r.profile),before);assert.equal(r.adventurerGain,0);assert.equal(r.firstClear,false);assert.equal(r.equipmentReward,undefined);
  p=normalizeProfile(JSON.parse(JSON.stringify(r.profile)));assert.equal(contractCount(p,'1-3'),i+1);
  assert.equal(finishRun(p,g).reward,0,'run-id settlement duplicate');
  const retry=completed(id,i+99);retry.t=90;const rr=finishRun(p,retry);assert.equal(rr.reward,0);assert.ok(rr.contractDone.best);assert.equal(rr.contractDone.first,false);p=rr.profile;
  assert.equal(p.contracts['1-3'][id].best,90);assert.equal(p.contracts['1-3'][id].wins,2);
  assert.deepEqual(rank(p),before);
 }
 assert.equal(p.stars,stars+24+40+60);
});
test('V50 contract storm emits real capped telegraphed hazards; no contract hazard in regular or ranked runs',()=>{
 const stormGame=quiet(createGame(16,false,{stageId:'1-3',mastery:storm}));assert.equal(stormGame.contractId,storm);assert.equal(stormGame.mastery,false);
 stormGame.t=11.99;advance(stormGame,{x:1});
 assert.equal(stormGame.contractPulses,1);assert.equal(stormGame.hazards.length,4);assert.ok(stormGame.hazards.every(h=>h.kind==='trial'&&h.warn>=1.5&&!h.used));
 const center=stormGame.hazards[0],oldX=center.x;for(let i=0;i<15;i++)advance(stormGame,{x:1});assert.equal(center.x,oldX,'telegraph stays where warned');
 assert.equal(stormGame.contractPulses,1);assert.match(contractObjective(stormGame).value,/秒/);
 for(const mode of [{},{masteryTier:3},{duel:true},{mastery:storm,stageId:'1-2'},{mastery:storm,practice:true}]){
  const g=quiet(createGame(16,!!mode.practice,{stageId:'1-3',...mode}));g.t=11.99;advance(g,{x:1});assert.equal(g.contractId,null,'standard mode isolated');
 }
});
test('V50 elite rescue and damage restriction are real model win conditions; both can fail despite defeating the boss',()=>{
 const b=STAGE('1-3'),s=contractStage(b,hunt);assert.equal(s.elites.length,4);assert.ok(s.elites.every(x=>x<s.bossAt));
 const a=quiet(createGame(55,false,{stageId:'1-3',mastery:hunt}));assert.equal(contractObjective(a).value,'0/3');a.bossCleared=true;a.stats.elites=2;advance(a,{x:1});assert.equal(a.status,'lost');
 const h=quiet(createGame(56,false,{stageId:'1-3',mastery:hunt}));h.bossCleared=true;h.stats.elites=3;advance(h,{x:1});assert.equal(h.status,'won');
 const g=quiet(createGame(57,false,{stageId:'1-3',mastery:oath}));g.stats.damage=2;g.player.inv=0;g.player.guard=0;const hp=g.player.hp;addEnemy(g,g.player.x+5,g.player.y,'plum');advance(g,{x:1});assert.equal(g.stats.damage,3);assert.ok(g.player.hp<hp);assert.equal(g.status,'lost');assert.equal(contractObjective(g).value,'3/2');
 const blocked=finishRun(profile(),completed(hunt));assert.equal(blocked.reward,0);assert.equal(blocked.contractDone.won,false);
 const idle=completed(storm);idle.hasMoved=false;assert.equal(finishRun(profile(),idle).reward,0);
 const practice=createGame(10,true,{stageId:'1-3',mastery:storm});assert.equal(practice.contractId,null);
});
test('V50 equipped character kit works only in free-build secret realm and not ranked tiers',()=>{
 const slots=['helmet','armor','boots','cape','wings','focus'];const equipment={owned:slots.map(n=>'thunder-'+n),slots:Object.fromEntries(slots.map(n=>[n,'thunder-'+n])),jobs:['thunder'],job:'thunder'};
 const contract=createGame(5,false,{stageId:'1-3',mastery:storm,equipment}),trial=createGame(5,false,{stageId:'1-3',mastery:3,equipment});
 assert.equal(contract.equipmentBuild.thunder.pieces,6);assert.equal(trial.equipmentBuild.thunder.pieces,0);
});
test('V50 challenge cards use real assets, distinct goal cues, lock state, record and correct clickable destination',()=>{
 let p=profile();const locked=renderTrialHall(normalizeProfile({stageClears:all}),{island:1,stageId:'1-3'});assert.match(locked,/星光 III 通关后开启/);assert.doesNotMatch(locked,/data-contract=/);
 const hall=renderTrialHall(p,{island:1,stageId:'1-3'});assert.match(hall,/星阵接连落下/);assert.match(hall,/救出 3 个精英/);assert.match(hall,/最多受伤 2 次/);assert.match(hall,/data-contract="1-3\|contract-storm"\s+aria-label/);assert.match(hall,/data-contract="1-3\|contract-hunt" disabled/);
 assert.doesNotMatch(renderTrialHall(p,{island:1,stageId:'1-2'}),/秘境契约/);
 const r=finishRun(p,completed(storm));p=r.profile;const done=renderTrialHall(p,{island:1,stageId:'1-3'});assert.match(done,/100s/);assert.match(done,/data-contract="1-3\|contract-hunt"\s+aria-label/);assert.match(renderContractResult(r.contractDone),/印章已收藏/);
 for(const m of done.matchAll(/src="(\.\/bubble-assets\/[^"]+)"/g))assert.ok(statSync(new URL('../dist/'+m[1],import.meta.url)).size,m[1]);
 const css=readFileSync(new URL('../dist/bubble-trial-hall.css',import.meta.url),'utf8');assert.match(css,/contract-card\{[^}]*min-height:64px/);assert.match(css,/max-width:350px[^]*contract-card\{min-height:56px/);
});
test('V50 all nine first three island contracts are achievable through actual active equipped play, idle cannot earn a seal',()=>{
 const slots=['helmet','armor','boots','cape','wings','focus'],equipment={owned:slots.map(n=>'frost-'+n),slots:Object.fromEntries(slots.map(n=>[n,'frost-'+n])),jobs:['frost'],job:'frost'};
 let p=normalizeProfile({...profile(),equipment});
 for(const stageId of ['1-3','2-3','3-3'])for(const id of CONTRACT_IDS){
  const g=playRoute({stageId,path:null,bubble:'ice',hero:'bear',profile:p,contractId:id,seed:77});
  assert.equal(g.contractId,id);if(id===storm)assert.ok(g.contractPulses>=3);if(id===hunt)assert.ok(g.stats.elites>=3);if(id===oath)assert.ok(g.stats.damage<=2);
  console.log('contract',stageId,id,g.status,g.t.toFixed(1),'damage',g.stats.damage,'elites',g.stats.elites);
  assert.equal(g.status,'won',stageId+' '+id+' playable with an earned build');const r=finishRun(p,g);assert.ok(r.contractDone.first);p=r.profile;
 }
 assert.equal(totalContractCount(p),9);
 const idle=playRoute({stageId:'1-3',path:null,bubble:'ice',hero:'bear',profile:p,contractId:storm,seed:77,active:false});assert.ok(!finishRun(p,idle).contractDone.won);
});
