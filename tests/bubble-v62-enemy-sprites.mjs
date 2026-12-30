import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {enemyAuthoredAssets,authoredEnemyPose,enemyAuthoredFrame,warmEnemyAuthoredArt,ENEMY_AUTHORED_ATLASES} from '../web/bubble-v62-enemy-sprites.mjs';
import {enemyMotionPose,bossPhaseForm} from '../web/bubble-enemy-motion.mjs';
const e=(e={})=>({kind:'coral-crab',id:1,x:100,y:200,hp:5,max:5,r:19,state:'chase',timer:1,bossPhase:1,attack:0,phase:0,...e});
const g=(g={})=>({t:1,stage:{bossArt:'coral-king'},...g});
test('24 original authored poses use six bounded atlases, scoped only to relevant stages',()=>{
 assert.equal(ENEMY_AUTHORED_ATLASES.length,6);assert.deepEqual(enemyAuthoredAssets('1-1'),[]);assert.deepEqual(enemyAuthoredAssets('4-1',true),[]);
 assert.equal(enemyAuthoredAssets('4-1').length,4);assert.equal(enemyAuthoredAssets('4-3').length,2);assert.equal(enemyAuthoredAssets('3-1').length,2);assert.deepEqual(enemyAuthoredAssets('3-2'),[]);
 for(const id of ENEMY_AUTHORED_ATLASES){const b=fs.readFileSync(new URL('../web/bubble-assets/'+id+'.webp',import.meta.url));assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<110000,id);}
});
test('crab leg cycle, crouch and pincer release are distinct art IDs without changing coordinates',()=>{
 const crab=e(),a=authoredEnemyPose(crab,g({t:0}),{},'move'),b=authoredEnemyPose(crab,g({t:.21}),{},'move');
 assert.notEqual(a.frame,b.frame);assert.equal(authoredEnemyPose(crab,g(),{},'windup').frame,2);assert.equal(authoredEnemyPose(crab,g(),{},'attack').frame,3);
 const cp=JSON.stringify(crab);assert.equal(enemyMotionPose(crab,g(),{moving:true}).authored.key,'enemy-v62-crab');assert.equal(JSON.stringify(crab),cp);
 assert.equal(authoredEnemyPose(crab,g({t:30}),{},'move',true).frame,0);assert.equal(authoredEnemyPose(crab,g(),{},'windup',true).frame,2);
});
test('phase-specific bosses keep original transformation/guard artwork and use independent new poses only in real phase',()=>{
 const boss=e({kind:'boss',bossPhase:1,attack:1,state:'cast'});
 assert.equal(authoredEnemyPose(boss,g(),{},'windup').key,'enemy-v62-king');assert.equal(authoredEnemyPose({...boss,bossPhase:2},g(),{},'windup').key,'enemy-v62-king-phase2');
 assert.equal(authoredEnemyPose({...boss,bossPhase:2},g(),{},'transform'),null);assert.equal(bossPhaseForm({...boss,bossPhase:2},g()),'enemy-form-coral-king-2');
 assert.equal(authoredEnemyPose({...boss,state:'boss-recover'},g(),{stateAge:.14},'recover').frame,3);
 const ice=g({stage:{bossArt:'ice-owl'}});assert.equal(authoredEnemyPose(boss,ice,{attackAge:1.03},'move').frame,2);assert.equal(authoredEnemyPose(boss,ice,{attackAge:1.12},'attack').frame,3);
 assert.equal(authoredEnemyPose({...boss,bossPhase:2},ice,{attackAge:1.12},'attack').key,'enemy-v62-owl-phase2');
});
test('jelly windup and extended tentacles follow casting state; freeze has priority',()=>{
 const jelly=e({kind:'coral-jelly',state:'ice-cast'});
 assert.equal(authoredEnemyPose(jelly,g(),{stateAge:.06},'attack').frame,2);assert.equal(authoredEnemyPose(jelly,g(),{stateAge:.2},'attack').frame,3);
 assert.equal(authoredEnemyPose(jelly,g(),{},'frozen'),null);
});
function mock(w,h){const frames=new Map,tex={source:[{width:w,height:h}],has:k=>frames.has(k),add(k,...args){frames.set(k,args);return args;}};return {frames,textures:{exists:()=>true,get:()=>tex}}}
test('only the indexed atlas cell is rendered, malformed image gracefully falls back',()=>{
 const {frames,textures}=mock(512,512);
 assert.equal(enemyAuthoredFrame(textures,'enemy-v62-crab',3),'motion-3');assert.deepEqual(frames.get('motion-3'),[0,256,256,256,256]);assert.equal(enemyAuthoredFrame(textures,'enemy-v62-crab',4),null);
 assert.equal(enemyAuthoredFrame(mock(512,511).textures,'enemy-v62-crab',1),null);assert.equal(enemyAuthoredFrame({exists:()=>false},'enemy-v62-crab',0),null);
});
test('optional atlas failure is not a battle start failure',async()=>{
 const textures={exists:()=>false},pool={request:async()=>{throw new Error('offline');}};
 assert.equal(await warmEnemyAuthoredArt(textures,pool,x=>x,['enemy-v62-crab']),false);
});
