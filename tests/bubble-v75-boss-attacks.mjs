import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGame,addEnemy,advance,DT} from '../web/bubble-model.mjs';
import {CHAPTERS} from '../web/bubble-chapters.mjs';
import {captureBossCast,bossCastTimeline,bossAttackAssets,BOSS_ATTACK_ART} from '../web/bubble-v75-boss-attacks.mjs';
import {enemyMotionPose,enemyMotionAssets,bossPhaseForm} from '../web/bubble-enemy-motion.mjs';
import {enemyAuthoredAssets} from '../web/bubble-v62-enemy-sprites.mjs';
const fixture=(stageId,phase=1)=>{
 const g=createGame(220,false,{stageId,hero:'hero',bubble:'star'});
 g.enemies=[];g.hazards=[];g.bubbles=[];g.effects=[];g.nextSpawn=g.nextShot=g.nextWave=g.nextEvent=Infinity;g.eliteSchedule=[];
 g.player.x=200;g.player.y=g.height*.74;g.player.inv=1000;
 const e=addEnemy(g,100,g.height*.3,'boss');g.bossSpawned=true;g.bossId=e.id;
 e.bossPhase=phase;e.timer=DT/2;
 if(phase===2)e.hp=Math.floor(e.max*(g.stage.bossPhases===3?.6:.48));
 if(phase===3)e.hp=Math.floor(e.max*.28);
 return {g,e};
};
test('actual first impact and last impact drive stage timing, empty queue does not invent damage',()=>{
 const e={kind:'boss',hp:100,attack:2},cast=captureBossCast(e,10,[{id:1,warn:1.1,kind:'spore'},{id:2,warn:1.65,kind:'spore'},{id:3,warn:1.3,kind:'spore'}],.02);e.visualCast=cast;
 assert.ok(Math.abs(cast.first-11.08)<1e-7);assert.ok(Math.abs(cast.last-11.63)<1e-7);
 assert.equal(bossCastTimeline(e,{t:11.07}).state,'windup');assert.equal(bossCastTimeline(e,{t:11.08}).state,'attack');
 assert.ok(bossCastTimeline(e,{t:11.63}).impact>.99);assert.equal(bossCastTimeline(e,{t:11.88}).state,'recover');
 assert.equal(bossCastTimeline(e,{t:12.3}),null);
 const empty=captureBossCast(e,20,[],.02);e.visualCast=empty;assert.equal(empty.impacts.length,0);assert.equal(bossCastTimeline(e,{t:empty.first}).impact,0);
});
test('every current campaign Boss attack uses the actual non-stub model warnings, release and recovery',()=>{
 for(const s of CHAPTERS){
  const {g,e}=fixture(s.id);advance(g,{},DT);
  assert.equal(e.attack,1,s.id);const cast=e.visualCast;assert.ok(cast,s.id+' missing cast');assert.ok(cast.impacts.length,s.id+' missing hazards');
  assert.equal(enemyMotionPose(e,g,{moving:false}).state,'windup',s.id);
  const art=new Set([...enemyMotionAssets(s.id),...enemyAuthoredAssets(s.id)]);
  const seen=new Set(),motion=new Set();let lastUsed=0;
  for(let i=0;i<200&&g.t<cast.end+.05;i++){
   const pose=enemyMotionPose(e,g,{moving:false});
   if(pose.bossAttack){seen.add(pose.state);motion.add(pose.authored?pose.authored.key+':'+pose.authored.frame:pose.key);if(pose.key.startsWith('boss-v75'))assert.ok(art.has(pose.key),s.id+' not preloaded '+pose.key);}
   // Real game hazard age crosses warn, and at that exact simulation tick
   // (with normal floating-point tolerance) the Boss is visibly releasing.
   const used=g.hazards.filter(h=>cast.impacts.some(x=>x.id===h.id)&&h.used).length;
   if(used>lastUsed){assert.equal(pose.state,'attack',s.id+' hazard resolved without release');assert.ok(pose.bossAttack.timeline.impact>.65,s.id+' no actual impact impulse');lastUsed=used;}
   advance(g,{},DT);
  }
  assert.ok(seen.has('windup')&&seen.has('attack')&&seen.has('recover'),s.id+' missing state '+[...seen]);assert.ok(motion.size>=2,s.id+' motion not distinct');
 }
});
test('each actual second/third form and star guard preserve identity in both attack frames',()=>{
 for(const s of CHAPTERS){
  for(let phase=2;phase<=(s.bossPhases||1);phase++){
   const {g,e}=fixture(s.id,phase);advance(g,{},DT);assert.ok(e.visualCast,s.id);
   const p=enemyMotionPose(e,g);assert.equal(e.bossPhase,phase);assert.equal(p.state,'windup');
   if(p.authored){assert.match(p.authored.key,/-phase2$/);assert.equal(p.authored.frame,2);}
   else assert.equal(p.key,'boss-v75-'+bossPhaseForm(e,g)+'-charge');
   const q=enemyMotionPose(e,{...g,t:e.visualCast.first});
   assert.equal(q.state,'attack');if(q.authored)assert.equal(q.authored.frame,3);else assert.equal(q.key,'boss-v75-'+bossPhaseForm(e,g)+'-release');
  }
 }
 const {g,e}=fixture('1-3');e.attack=2;advance(g,{},DT);assert.equal(e.state,'guard');assert.equal(enemyMotionPose(e,g).key,'boss-v75-enemy-form-star-guard-charge');
 const q=enemyMotionPose(e,{...g,t:e.visualCast.first});assert.equal(q.key,'boss-v75-enemy-form-star-guard-release');
});
test('new phase animation changes no model state and reduced motion keeps distinct attacks',()=>{
 const {g,e}=fixture('2-3');advance(g,{},DT);const before=JSON.stringify(e),a=enemyMotionPose(e,g,{},true),b=enemyMotionPose(e,{...g,t:e.visualCast.first},{},true);
 assert.notEqual(a.key,b.key);assert.equal(b.state,'attack');assert.ok(Math.abs(b.angle)<.15);assert.equal(JSON.stringify(e),before);
 const x=enemyMotionPose(e,{...g,t:e.visualCast.end},{},true);assert.ok(!x.bossAttack);
});
test('concurrent phase transformation preserves the release of a scheduled attack',()=>{
 const {g,e}=fixture('3-3');advance(g,{},DT);e.bossPhase=2;e.phaseGateUntil=e.visualCast.first+1;
 const p=enemyMotionPose(e,{...g,t:e.visualCast.first});assert.equal(p.state,'attack');assert.match(p.key,/enemy-form-ice-dragon-2-release$/);assert.ok(p.transform>0);
});
test('all authored attack files are bounded self-hosted WebPs and stage-scoped',()=>{
 assert.equal(BOSS_ATTACK_ART.length,42);
 for(const key of BOSS_ATTACK_ART){const f=new URL('../web/bubble-assets/'+key+'.webp',import.meta.url),b=fs.readFileSync(f);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<120000,key);}
 for(const s of CHAPTERS){const ids=bossAttackAssets(s.id);assert.ok(ids.length<=6,s.id);assert.ok(!bossAttackAssets(s.id,true).length);}
});
