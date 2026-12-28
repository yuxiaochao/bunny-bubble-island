import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeProfile,finishRun,rewardFor,readProfile,saveProfile,selectCommission} from '../dist/bubble-progress.mjs';
import {beginExpedition,abandonExpedition,pickPath,pickBoon,expeditionSnapshot,routeStage,PATHS,BOONS,PROFESSIONS} from '../dist/bubble-expedition.mjs';
import {STAGE} from '../dist/bubble-chapters.mjs';import {createGame,advance,addEnemy,choose,DT} from '../dist/bubble-model.mjs';
const clears=['1-1','1-2','1-3','2-1','2-2','2-3'];
test('expedition only opens after an island is cleared, legacy profile is retained, path and boon choice persist',()=>{
 let p=normalizeProfile({schema:19,stars:425,stageClears:clears.slice(0,3),research:['bounce'],technique:'bounce',stage:'2-1',selected:{hero:'hero'}});
 assert.equal(p.expedition,null);assert.equal(p.stars,425);assert.equal(p.stage,'2-1');assert.equal(p.technique,'bounce');assert.ok(!beginExpedition(p,2,'no'));assert.ok(beginExpedition(p,1,'test-1'));assert.ok(!beginExpedition(p,1,'test-2'));assert.ok(!pickBoon(p,'shield'));
 assert.ok(pickPath(p,'wild'));assert.equal(expeditionSnapshot(p).stageId,'1-1');assert.equal(expeditionSnapshot(p).path,'wild');const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};saveProfile(p,storage);assert.deepEqual(readProfile(storage),p);
});
test('three fights settle atomically with optional next-room boon, route bonus and badge, campaign unaffected',()=>{
 let p=normalizeProfile({stars:0,stageClears:clears,stage:'2-2'});assert.ok(beginExpedition(p,2,'test-trip'));let old=p;
 for(let i=0;i<3;i++){
  if(i)assert.ok(pickBoon(p,i===1?'treasure':'shield'));assert.ok(!pickBoon(p,'wind'));assert.ok(pickPath(p,i===1?'wild':'calm'));let s=expeditionSnapshot(p),g=createGame(i+10,false,{stageId:s.stageId,expedition:s});assert.equal(g.end,Math.round(STAGE(s.stageId).duration*.8));g.status='won';g.bossCleared=true;g.saved=20;const base=rewardFor(g);
  const r=finishRun(p,g);assert.ok(r.expeditionDone.win);assert.equal(r.expeditionDone.bonus,PATHS[s.path].reward+(s.boon==='treasure'?10:0)+(i===2?18:0));assert.ok(r.reward>=base+r.expeditionDone.bonus);assert.equal(r.profile.stage,'2-2');assert.deepEqual(r.profile.stageClears,clears);assert.equal(r.firstClear,false);p=r.profile;assert.equal(p.expedition.history.length,i+1);assert.equal(p.expedition.leg,i+1);assert.equal(finishRun(p,g).reward,0);assert.equal(p.expedition.needsBoon,i<2);if(i<2){assert.equal(expeditionSnapshot(p),null);assert.equal(pickPath(p,'wild'),false);}
 }
 assert.equal(p.expedition.status,'complete');assert.equal(p.expeditions.trips,1);assert.equal(p.expeditions.wins,1);assert.equal(p.expeditions.wildWins,1);assert.ok(beginExpedition(p,1,'test-new'));
});
test('loss retains ordinary rewards but stops trip; stale path cannot mutate or award twice; explicit abandon preserves stars',()=>{
 let p=normalizeProfile({stars:20,stageClears:clears});beginExpedition(p,1,'test-loss');pickPath(p,'calm');const s=expeditionSnapshot(p);pickPath(p,'wild');const stale=createGame(1,false,{stageId:s.stageId,expedition:s});stale.status='won';stale.bossCleared=true;assert.equal(finishRun(p,stale).reward,0);
 const current=expeditionSnapshot(p),g=createGame(2,false,{stageId:current.stageId,expedition:current});g.status='lost';g.saved=50;const r=finishRun(p,g);assert.equal(r.expeditionDone.bonus,0);assert.equal(r.profile.expedition.status,'failed');assert.equal(r.profile.expedition.history[0].win,false);assert.ok(r.profile.stars>20);p=r.profile;assert.ok(beginExpedition(p,2,'test-quit'));let stars=p.stars;assert.ok(abandonExpedition(p));assert.equal(p.stars,stars);assert.equal(p.expeditions.trips,2);assert.equal(expeditionSnapshot(p),null);
});
test('calm and wild have actual difficulty difference, temporary boon affects only the next run',()=>{
 const stage=STAGE('2-2'),base={id:'s',island:2,leg:1,stageId:stage.id};
 const calm=routeStage(stage,{...base,path:'calm'}),wild=routeStage(stage,{...base,path:'wild'});assert.ok(wild.bossHP>calm.bossHP);assert.ok(wild.spawnFactor<calm.spawnFactor);assert.ok(wild.elites[0]<calm.elites[0]);
 const s={...base,path:'calm',boon:'shield'},g=createGame(3,false,{stageId:stage.id,expedition:s});assert.equal(g.player.guard,1);assert.equal(createGame(3,true,{stageId:stage.id,expedition:s}).expedition,null);
 const w=createGame(4,false,{stageId:stage.id,expedition:{...s,boon:'wind'}});advance(w,{dash:true});assert.ok(w.player.dashCD<5.2);assert.equal(createGame(4,false,{stageId:stage.id}).player.guard,0);
});
test('each character profession has concrete combat effect',()=>{
 const stageId='1-1',rabbit=createGame(5,false,{stageId,hero:'hero'});rabbit.nextSpawn=rabbit.nextShot=Infinity;rabbit.player.dashCD=3;rabbit.stars.push({id:100,x:rabbit.player.x,y:rabbit.player.y,age:0,value:1});advance(rabbit);assert.ok(rabbit.player.dashCD<2.8);assert.equal(rabbit.stats.professionTriggers,1);
 const bear=createGame(6,false,{stageId,hero:'bear'});bear.nextSpawn=bear.nextShot=Infinity;const e=addEnemy(bear,bear.player.x+55,bear.player.y,'mint'),x=e.x;advance(bear,{dash:true});assert.ok(e.x>x+25);assert.ok(e.slow>0);assert.equal(bear.stats.professionTriggers,1);
 const cat=createGame(7,false,{stageId,hero:'cat'});cat.nextSpawn=cat.nextShot=Infinity;advance(cat,{dash:true});assert.ok(cat.player.dash>.21);assert.ok(cat.player.windTime>1.5);assert.equal(cat.stats.professionTriggers,1);assert.equal(Object.keys(PROFESSIONS).length,3);
});

import {playRoute} from './helpers/route-sim.mjs';
test('expedition two islands, both paths, all three combat zones; actual movement clears and idle does not',()=>{
 for(const island of [1,2])for(const leg of [1,2,3])for(const path of ['calm','wild']){
  const stageId=island+'-'+leg,bubble=['star','rainbow','ice'][leg-1],hero=['hero','bear','cat'][leg-1];
  const g=playRoute({stageId,bubble,hero,path,boon:leg===1?null:'shield'});
  assert.equal(g.status,'won',stageId+' '+path);assert.ok(g.bossCleared);if(island===2)assert.equal(g.stats.bossPhase,STAGE(stageId).bossPhases);
 }
 for(const path of ['calm','wild'])assert.equal(playRoute({stageId:'2-1',path,active:false}).status,'lost');
});
