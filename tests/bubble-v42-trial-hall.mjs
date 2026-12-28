import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {renderTrialHall,selectTrialStage} from '../dist/bubble-trial-hall.mjs';
import {CHAPTERS,stagesOf} from '../dist/bubble-chapters.mjs';
import {tierAllowed,duelAllowed,highestTier,duelCount} from '../dist/bubble-trials.mjs';

const all=CHAPTERS.map(s=>s.id);
const attrs=(html,key)=>[...html.matchAll(new RegExp('<button[^>]*'+key+'="([^"]+)"([^>]*)>','g'))].map(m=>({value:m[1],disabled:/\bdisabled\b/.test(m[2]),attrs:m[2]}));
const p4=()=>normalizeProfile({stageClears:all.slice(0,4),unlocked:{hero:['bear'],bubble:['ice']},selected:{hero:'bear',bubble:'ice'},duels:{'2-1|ice':26.5}});
test('V42 4/9 bear challenge hall displays precisely one selected illustrated challenge and one boss duel instead of repeated stages',()=>{
 const p=p4(),tabs='<nav data-qa-tabs><button data-action="records">战绩手册</button><button data-action="challenge">成就</button><button data-action="bestiary">怪物</button></nav>';
 const html=renderTrialHall(p,{island:2,tabs});
 assert.match(html,/trial-theme-2/);assert.match(html,/当前挑战 孢子小径/);assert.match(html,/mush-path\.webp/);assert.match(html,/mush-captain\.webp/);
 assert.equal((html.match(/class="trial-hall-poster/g)||[]).length,1);
 assert.equal((html.match(/mush-captain\.webp/g)||[]).length,1,'boss portrait is only on the big illustration');
 assert.deepEqual(attrs(html,'data-trial-stage').map(x=>x.value),['2-1','2-2','2-3']);
 assert.deepEqual(attrs(html,'data-trial').map(x=>[x.value,x.disabled]),[['2-1|1',false],['2-1|2',true],['2-1|3',true]]);
 assert.deepEqual(attrs(html,'data-duel').map(x=>[x.value,x.disabled]),[['2-1',false]]);
 assert.match(html,/已有 1\/5 种武器徽记/);assert.match(html,/weapon-evo-ice\.webp/);
 assert.ok(html.includes(tabs));assert.match(html,/星光试炼总进度 0\/36/);assert.equal((html.match(/data-action="map"/g)||[]).length,1);
 for(const id of [1,2,3,4])assert.ok(html.includes('ui-v40-island-'+id+'.webp'));
});
test('V42 all unlocked/locked stages can be inspected but only authoritative tierAllowed/duelAllowed actions launch',()=>{
 for(let n=0;n<=12;n++){
  const p=normalizeProfile({stageClears:all.slice(0,n),trialTiers:Object.fromEntries(all.slice(0,n).map((stage,i)=>[stage,1+(i%3)]))});
  for(const stage of CHAPTERS){
   const html=renderTrialHall(p,{island:stage.chapter,stageId:stage.id});
   assert.equal(selectTrialStage(p,stage.chapter,stage.id),stage.id);
   const tiers=attrs(html,'data-trial'),duels=attrs(html,'data-duel');
   assert.equal(tiers.length,3);for(let i=0;i<3;i++){assert.equal(tiers[i].value,stage.id+'|'+(i+1));assert.equal(!tiers[i].disabled,tierAllowed(p,stage.id,i+1));}
   assert.deepEqual(duels.map(d=>[d.value,!d.disabled]),[[stage.id,duelAllowed(p,stage.id)]]);
   assert.match(html,new RegExp('试炼完成 '+highestTier(p,stage.id)+'/3'));
   assert.match(html,new RegExp('已有 '+duelCount(p,stage.id)+'/5 种武器徽记'));
   if(!duelAllowed(p,stage.id))assert.match(html,/主线通关后开启/);
  }
 }
});
test('V42 selected stage defaults to next incomplete available tier and preserves explicit map entry and locked preview',()=>{
 const p=normalizeProfile({stageClears:all.slice(0,5),trialTiers:{'2-1':3}});
 assert.equal(selectTrialStage(p,2),'2-2');assert.equal(selectTrialStage(p,2,'2-1'),'2-1');assert.equal(selectTrialStage(p,2,'2-3'),'2-3');assert.equal(selectTrialStage(p,2,'1-1'),'2-2');
 assert.equal(selectTrialStage(p,3),'3-1');assert.equal(selectTrialStage(p,999),'1-1');
 const locked=renderTrialHall(p,{island:2,stageId:'2-3'});
 assert.match(locked,/trial-hall-poster locked/);assert.match(locked,/主线通关后开启/);assert.ok(attrs(locked,'data-trial').every(x=>x.disabled));assert.ok(attrs(locked,'data-duel')[0].disabled);
 const done=renderTrialHall(p,{island:2,stageId:'2-1'});assert.equal((done.match(/class="trial-rank-reward done"/g)||[]).length,3);assert.ok(attrs(done,'data-trial').every(x=>!x.disabled),'completed trial tiers are replayable');
});
test('V42 all hall artwork assets resolve and responsive CSS avoids giant repeated cards',()=>{
 const p=normalizeProfile({stageClears:all});
 for(const stage of CHAPTERS){
  const html=renderTrialHall(p,{island:stage.chapter,stageId:stage.id});
  for(const rel of [...html.matchAll(/(?:src="|url\(')(\.\/bubble-assets\/[^"')]+)["')]/g)].map(m=>m[1]))assert.ok(statSync(new URL('../dist/'+rel,import.meta.url)).size,rel);
 }
 const css=readFileSync(new URL('../dist/bubble-trial-hall.css',import.meta.url),'utf8');
 assert.match(css,/max-width:350px/);assert.match(css,/max-height:650px/);assert.match(css,/trial-hall-feature\{flex:1/);
 assert.match(css,/trial-hall-body\{[^}]*overflow-y:auto/);
});
