import test from 'node:test';
import assert from 'node:assert/strict';
import {impactPose,dashTrailPose,drawCombatFeedback,drawDashTrail} from '../web/bubble-v61-combat-fx.mjs';
import {enemyMotionPose,enemyMotionState} from '../web/bubble-enemy-motion.mjs';
import {createGame,addEnemy,advance} from '../web/bubble-model.mjs';
function gfx(){const calls=[];const fx=new Proxy({}, {get:(_,k)=>(...a)=>{calls.push([k,...a]);return fx;}});return {calls,fx};}
test('confirmed damage and a deflected shot have distinguishable bounded geometry',()=>{
 const hit={type:'hit',x:80,y:100,dx:0,dy:-2,kind:'star',ttl:.1,max:.21,damage:1};
 const normal=impactPose(hit),heavy=impactPose({...hit,damage:3}),blocked=impactPose({...hit,blocked:true,damage:0});
 assert.equal(normal.a,-Math.PI/2);assert.ok(heavy.r>normal.r);assert.ok(heavy.count>normal.count);assert.notEqual(blocked.color,normal.color);assert.equal(blocked.heavy,false);
 const {fx,calls}=gfx();drawCombatFeedback(fx,hit);assert.ok(calls.some(c=>c[0]==='fillTriangle'));assert.ok(calls.every(c=>c.slice(1).every(Number.isFinite)));
 const reduced=gfx();drawCombatFeedback(reduced.fx,{...hit,damage:3},true);assert.ok(reduced.calls.length<=calls.length+3);
});
test('dash ribbon is based on real travelled displacement and never lies beyond the origin',()=>{
 const p={x:5,y:11,dash:.18,dashStartX:5,dashStartY:1};assert.deepEqual(dashTrailPose(p),{x:5,y:19,ux:0,uy:1,len:10,alpha:1});assert.equal(dashTrailPose({...p,dash:0}),null);
 const {fx,calls}=gfx();drawDashTrail(fx,p);assert.equal(calls.filter(c=>c[0]==='fillTriangle').length,3);assert.equal(dashTrailPose({...p,y:1}),null);
});
test('incoming damage cannot hide active dangerous pose or boss transformation',()=>{
 const e={kind:'elite',id:1,x:120,y:180,r:20,hp:6,state:'windup',timer:.15,dx:1,impact:.15,impactX:100,flash:.18};
 const g={t:1,stage:{bossArt:'mush-monarch'}};
 const p=enemyMotionPose(e,g);assert.equal(p.state,'windup');assert.ok(p.sy<1);assert.ok(p.x-e.x<2);
 assert.equal(enemyMotionState({...e,state:'dash'},g),'attack');
 assert.equal(enemyMotionState({...e,kind:'boss',bossPhase:2,phaseGateUntil:2},g),'transform');
 assert.equal(enemyMotionState({...e,state:'chase'},g),'hit');
 assert.equal(enemyMotionState({...e,kind:'ice-wisp',state:'ice-cast',impact:0,flash:0},g,{stateAge:1,moving:true}),'move');
});
test('visual time finishes victory effects without modifying combat clock or reward state',()=>{
 const {fx,calls}=gfx();const e={type:'boss-reward',kind:'gold',x:200,y:250,max:1.25,ttl:1.23};
 drawCombatFeedback(fx,e,false,2);assert.equal(calls.length,0);assert.equal(e.ttl,1.23);
 drawCombatFeedback(fx,e,false,.4);assert.ok(calls.length>20);assert.equal(e.ttl,1.23);
});
test('real collision carries damage and directional metadata; dash records actual origin',()=>{
 const g=createGame(12,false,{stageId:'1-1'});g.nextSpawn=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.nextWave=Infinity;g.eliteSchedule=[];
 const enemy=addEnemy(g,200,120,'mint');enemy.hp=9;enemy.speed=0;
 g.bubbles.push({id:99,x:200,y:120,r:10,age:0,life:1,damage:3,weapon:'star',kind:'normal',vx:0,vy:2,hit:[],pierce:0,bounces:0,gen:0,canSplit:false,canChain:false});
 const x=g.player.x,y=g.player.y;advance(g,{x:1,dash:true});const hit=g.effects.find(x=>x.type==='hit');
 assert.ok(hit);assert.equal(hit.damage,3);assert.equal(hit.dy,2);assert.equal(enemy.hp,6);assert.equal(g.player.dashStartX,x);assert.equal(g.player.dashStartY,y);
});
