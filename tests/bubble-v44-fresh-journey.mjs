import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,equip,finishRun,selectTechnique} from '../dist/bubble-progress.mjs';
import {adventurerInfo,featureAllowed} from '../dist/bubble-adventurer.mjs';
import {claimStarterEquipment,equipItem,chooseSpecialization} from '../dist/bubble-equipment.mjs';
import {availableResearch,canResearch} from '../dist/bubble-research.mjs';
import {playRoute} from './helpers/route-sim.mjs';
test('V44 fresh save: legitimate combat progression, equipment acquisition, and nine sequential stage clears',()=>{
 let p=normalizeProfile({}),earnedGear=0,starterGear=0;assert.equal(adventurerInfo(p).level,1);assert.equal(p.stars,0);
 for(const [i,stageId] of ['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'].entries()){
  if(featureAllowed(p,'weapons'))for(const [group,id] of [['hero','bear'],['bubble','ice']]){const r=equip(p,group,id);if(r.ok)p=r.profile;}
  if(featureAllowed(p,'equipment')){
   const starter=claimStarterEquipment(p,'frost');if(starter.ok){starterGear+=starter.profile.equipment.owned.length-p.equipment.owned.length;p=starter.profile;}
   for(const id of p.equipment.owned.filter(id=>id.startsWith('frost-'))){const r=equipItem(p,id);if(r.ok)p=r.profile;}
   if(p.equipment.jobs.includes('frost')){const r=chooseSpecialization(p,'frost');if(r.ok)p=r.profile;}
  }
  if(featureAllowed(p,'research')&&!p.technique){const id=availableResearch(p).find(k=>canResearch(p,k));if(id){const r=selectTechnique(p,id);if(r.ok)p=r.profile;}}
  const g=playRoute({stageId,bubble:p.selected.bubble,hero:p.selected.hero,technique:p.technique,profile:p,path:null,seed:77+i});
  console.log(stageId,g.status,Math.round(g.t),g.player.hp,'tier',g.xpTier);
  assert.equal(g.status,'won',stageId+' playable with earned progression');assert.equal(g.bossCleared,true);
  const result=finishRun(p,g);const gained=result.profile.equipment.owned.filter(id=>!p.equipment.owned.includes(id));assert.equal(gained.length,g.chestGearClaimed&&g.hasMoved&&g.stats.elites>0?2:1);earnedGear+=gained.length;assert.equal(result.firstClear,true);assert.equal(result.profile.stageClears.length,i+1);assert.equal(finishRun(result.profile,g).reward,0);
  p=normalizeProfile(JSON.parse(JSON.stringify(result.profile)));
  assert.equal(p.stageClears.length,i+1);assert.ok(p.stars>=0);
  console.log('meta',adventurerInfo(p).level,'earned',result.reward,'equipment',p.equipment.owned.length);
 }
 assert.equal(p.stageClears.length,9);assert.ok(featureAllowed(p,'research'));assert.equal(p.equipment.owned.length,earnedGear+starterGear);assert.equal(new Set(p.equipment.owned).size,p.equipment.owned.length);assert.ok(p.equipment.jobs.includes('frost'));assert.ok(p.equipment.owned.length<24,'other equipment sets remain after nine main stages');
});
