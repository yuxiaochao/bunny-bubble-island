import {normalizeProfile,equip,finishRun,selectTechnique} from '../dist/bubble-progress.mjs';
import {adventurerInfo,featureAllowed} from '../dist/bubble-adventurer.mjs';
import {claimStarterEquipment,equipItem,chooseSpecialization} from '../dist/bubble-equipment.mjs';
import {availableResearch,canResearch} from '../dist/bubble-research.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
import {awakeningProgress,claimHeroAwakening} from '../dist/bubble-hero-awakening.mjs';
import {playRoute} from '../tests/helpers/route-sim.mjs';
import assert from 'node:assert/strict';
let p=normalizeProfile({});
const loss=playRoute({stageId:'1-1',active:false,path:null,seed:77,profile:p});assert.equal(loss.status,'lost');const lost=finishRun(p,loss);assert.equal(lost.profile.stageClears.length,0);console.log(JSON.stringify({type:'loss',time:Math.round(loss.t),reward:lost.reward,experience:lost.adventurerGain,level:adventurerInfo(lost.profile).level}));
for(const [i,{id:stageId}] of CHAPTERS.entries()){
 if(featureAllowed(p,'weapons'))for(const [group,id] of [['hero','bear'],['bubble','ice']]){const r=equip(p,group,id);if(r.ok)p=r.profile;}
 if(featureAllowed(p,'equipment')){
  const starter=claimStarterEquipment(p,'frost');if(starter.ok)p=starter.profile;
  for(const id of p.equipment.owned.filter(id=>id.startsWith('frost-'))){const r=equipItem(p,id);if(r.ok)p=r.profile;}
  if(p.equipment.jobs.includes('frost')){const r=chooseSpecialization(p,'frost');if(r.ok)p=r.profile;}
 }
 if(featureAllowed(p,'research')&&!p.technique){const id=availableResearch(p).find(k=>canResearch(p,k));if(id){const r=selectTechnique(p,id);if(r.ok)p=r.profile;}}
 const g=playRoute({stageId,bubble:p.selected.bubble,hero:p.selected.hero,technique:p.technique,profile:p,path:null,seed:77+i});assert.equal(g.status,'won',stageId);assert.ok(g.bossCleared);
 const r=finishRun(p,g);assert.ok(r.firstClear);assert.equal(finishRun(r.profile,g).reward,0);p=normalizeProfile(JSON.parse(JSON.stringify(r.profile)));assert.equal(p.stageClears.length,i+1);
 console.log(JSON.stringify({stage:stageId,time:Math.round(g.t),hearts:g.player.hp,maxHearts:g.player.maxHP,damage:g.stats.damage,cards:g.level,fusions:g.combos.length,level:adventurerInfo(p).level,xp:adventurerInfo(p).xp,earned:r.reward,stars:p.stars,ownedGear:p.equipment.owned.length,unlocked:r.adventurerUnlocked||[],hero:p.selected.hero,weapon:p.selected.bubble}));
}
assert.equal(p.stageClears.length,12);assert.ok(awakeningProgress(p,'bear').ready);assert.ok(claimHeroAwakening(p,'bear').ok);
console.log(JSON.stringify({finished:12,level:adventurerInfo(p).level,stars:p.stars,equipment:p.equipment.owned.length}));
