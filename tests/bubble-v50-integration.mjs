import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,equip,finishRun,selectTechnique} from '../dist/bubble-progress.mjs';
import {adventurerInfo,featureAllowed} from '../dist/bubble-adventurer.mjs';
import {claimStarterEquipment,equipItem,chooseSpecialization} from '../dist/bubble-equipment.mjs';
import {availableResearch,canResearch} from '../dist/bubble-research.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
import {CONTRACT_IDS,contractAllowed,contractCount} from '../dist/bubble-contracts.mjs';
import {awakeningProgress,claimHeroAwakening} from '../dist/bubble-hero-awakening.mjs';
import {playRoute} from './helpers/route-sim.mjs';

test('V50 integrated twelve-stage fresh journey earns unlocks, real gear and companion awakening',()=>{
 let p=normalizeProfile({});
 for(const [i,{id:stageId}] of CHAPTERS.entries()){
  if(featureAllowed(p,'weapons'))for(const [group,id] of [['hero','bear'],['bubble','ice']]){const r=equip(p,group,id);if(r.ok)p=r.profile;}
  if(featureAllowed(p,'equipment')){
   const starter=claimStarterEquipment(p,'frost');if(starter.ok)p=starter.profile;
   for(const id of p.equipment.owned.filter(id=>id.startsWith('frost-'))){const r=equipItem(p,id);if(r.ok)p=r.profile;}
   if(p.equipment.jobs.includes('frost')){const r=chooseSpecialization(p,'frost');if(r.ok)p=r.profile;}
  }
  if(featureAllowed(p,'research')&&!p.technique){const id=availableResearch(p).find(k=>canResearch(p,k));if(id){const r=selectTechnique(p,id);if(r.ok)p=r.profile;}}
  const g=playRoute({stageId,bubble:p.selected.bubble,hero:p.selected.hero,technique:p.technique,profile:p,path:null,seed:77+i});
  assert.equal(g.status,'won',stageId);const settlement=finishRun(p,g);assert.ok(settlement.firstClear);
  p=normalizeProfile(JSON.parse(JSON.stringify(settlement.profile)));assert.equal(p.stageClears.length,i+1);
 }
 assert.equal(p.stageClears.length,12);assert.ok(adventurerInfo(p).level>=10);assert.ok(p.equipment.owned.length>=12);
 assert.ok(awakeningProgress(p,'bear').ready);const unlocked=claimHeroAwakening(p,'bear');assert.ok(unlocked.ok);
 assert.deepEqual(normalizeProfile(JSON.parse(JSON.stringify(unlocked.profile))).heroAwakening.active,['bear']);
});

test('V50 fourth finale contracts are achievable; defense build earns the strict oath with awakened bear without touching leaderboard fields',()=>{
 const slots=['helmet','armor','boots','cape','wings','focus'];
 const load=set=>({owned:slots.map(n=>set+'-'+n),slots:Object.fromEntries(slots.map(n=>[n,set+'-'+n])),jobs:[set],job:set});
 let p=normalizeProfile({stageClears:CHAPTERS.map(s=>s.id),trialTiers:{'4-3':3},stars:50,equipment:load('frost'),unlocked:{hero:['hero','bear']},heroAwakening:{owned:['bear'],active:['bear']},adventurer:{xp:800,version:1}});
 const original={stages:p.stageClears,trial:p.trialTiers,records:p.records};
 for(const id of CONTRACT_IDS){
  assert.ok(contractAllowed(p,'4-3',id));
  if(id==='contract-oath')p=normalizeProfile({...p,equipment:load('guardian')});
  const g=playRoute({stageId:'4-3',path:null,bubble:'ice',hero:'bear',profile:p,contractId:id,seed:77});
  assert.equal(g.status,'won',id);assert.equal(g.heroAwakened,true); // A flawless avoidance run need not consume a shield; the defense oath still requires a real awakening proc.
  if(id==='contract-oath')assert.ok(g.stats.heroAwakenings>0);
  const r=finishRun(p,g);assert.ok(r.contractDone.first);p=normalizeProfile(r.profile);
  assert.deepEqual({stages:p.stageClears,trial:p.trialTiers,records:p.records},original);
 }
 assert.equal(contractCount(p,'4-3'),3);assert.ok(JSON.stringify(p).length<65536);
});

test('V50 polish: all equipment/awakening portraits and fourth-island icon have embedded original-art previews',async()=>{
 const {EQUIPMENT_ART}=await import('../dist/bubble-equipment.mjs');
 const {HERO_AWAKEN_ART}=await import('../dist/bubble-hero-awakening.mjs');
 const {uiAsset}=await import('../dist/bubble-assets-plan.mjs');
 const {artworkPreview}=await import('../dist/bubble-menu-art.mjs');
 for(const id of [...EQUIPMENT_ART,...HERO_AWAKEN_ART,'ui-v40-island-4']){
  const preview=artworkPreview(uiAsset(id));assert.ok(preview,id);
  const b=Buffer.from(preview.split(',')[1],'base64');assert.equal(b.toString('ascii',0,4),'RIFF',id);assert.equal(b.toString('ascii',8,12),'WEBP',id);
 }
});
