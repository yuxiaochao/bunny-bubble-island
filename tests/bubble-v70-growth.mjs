import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {adventurerInfo,featureAllowed,ADVENTURER_LEVEL_XP} from '../dist/bubble-adventurer.mjs';
import {openTraining,changeTraining} from '../dist/bubble-training.mjs';
import {renderAdventureBook,renderPresetBook,presetCapacity,writePreset,readPresets,deletePreset,trainingSignature} from '../dist/bubble-growth-v70.mjs';
import {beginExpedition} from '../dist/bubble-expedition.mjs';import {scoutNext} from '../dist/bubble-route-map.mjs';import {voyageOptions,VOYAGE_NODES} from '../dist/bubble-voyage.mjs';
const p=level=>normalizeProfile({adventurer:{version:1,xp:ADVENTURER_LEVEL_XP[level-1]},stageClears:['1-1','1-2','1-3'],stars:12});
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('meaningful milestones use existing adventurer XP, preserve legacy unlocks and max level',()=>{
 for(const level of [11,12,14,15,19,20]){const q=p(level);assert.equal(adventurerInfo(q).level,level);assert.equal(featureAllowed(q,'training-presets'),level>=12);assert.equal(featureAllowed(q,'route-scout'),level>=15);assert.equal(presetCapacity(q),level>=20?5:level>=12?3:0);assert.ok(featureAllowed(q,'hero-awakening'));}
 assert.equal(adventurerInfo(p(11)).nextUnlockLevel,12);assert.ok(renderAdventureBook(p(11),12,{art:x=>x}).includes('还需'));
 assert.ok(renderAdventureBook(p(20),20,{art:x=>x}).includes('冒险大师'));
});
test('local loadout presets are explicitly saved; independent from gameplay profile and capacity protected',()=>{
 const q=p(12),before=JSON.stringify(q),store=memory(),d=changeTraining(openTraining(q),'weapon','ice');
 assert.equal(writePreset(p(11),0,d,null,store),null);assert.equal(writePreset(q,3,d,null,store),null);
 const result=writePreset(q,0,d,{signature:trainingSignature(d),metrics:{total:32,hits:8,dps10:4,elapsed:10}},store);
 assert.equal(result[0].config.weapon,'ice');assert.equal(result[0].metrics.dps10,4);assert.equal(JSON.stringify(q),before);
 assert.equal(readPresets(store)[0].config.weapon,'ice');assert.ok(renderPresetBook(q,d,store,{art:x=>x}).includes('4.0'));
 assert.ok(writePreset(p(20),4,d,null,store)[4]);assert.equal(deletePreset(q,0,store)[0],null);
});
test('Lv15 real next-leg forecast matches deterministic actual route, does not mutate expedition',()=>{
 const low=p(14),high=p(15);for(const q of [low,high])assert.ok(beginExpedition(q,1,'v70-scout-seed','v3'));
 const before=JSON.stringify(high.expedition);assert.equal(scoutNext(low,low.expedition,low.expedition.voyage),'');const html=scoutNext(high,high.expedition,high.expedition.voyage);
 for(const id of voyageOptions(high.expedition.voyage,1))assert.ok(html.includes(VOYAGE_NODES[id].name));assert.equal(JSON.stringify(high.expedition),before);
 assert.equal(scoutNext(high,{...high.expedition,leg:2},high.expedition.voyage),'');
});
