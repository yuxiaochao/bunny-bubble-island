import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,addEnemy,advance,DT} from '../dist/bubble-model.mjs';
import {enemyRenderDepth,enemyCueVisible,drawEnemyMotion,finishEnemyMotionFrame} from '../web/bubble-enemy-motion.mjs';
import {makeWorldSpawnRoom,worldView} from '../web/bubble-open-world.mjs';
const quiet=(stageId='1-1',world=true)=>{const g=createGame(42,false,{stageId,world});g.nextShot=g.nextSpawn=g.nextEvent=Infinity;g.player.inv=999;return g};
test('all ordinary and elite bodies are above the world floor at identical depth in translated and resized camera frames',()=>{
 for(const stageId of ['1-1','2-1','3-1','4-1'])for(const [x,y,h] of [[0,680,680],[1700,2450,568],[-1700,-2450,760],[3800,-5200,920]]){
  const g=quiet(stageId);g.player.x=x;g.player.y=y;g.height=h;
  const top={kind:'mint',x,y:y-h/2-90},mid={kind:'mint',x,y},bottom={kind:'mint',x,y:y+h/2+90},boss={kind:'boss',x,y:y-h/2-90};
  assert.equal(enemyRenderDepth(g,top),2);assert.equal(enemyRenderDepth(g,mid),5.4);assert.equal(enemyRenderDepth(g,bottom),8.8);assert.equal(enemyRenderDepth(g,boss),9);
 }
 const fixed=quiet('1-1',false);
 assert.equal(enemyRenderDepth(fixed,{kind:'mint',y:82}),1);
 assert.equal(enemyRenderDepth(fixed,{kind:'boss',y:82}),9);
});
test('actual hop and charge telegraphs remain eligible when a caster runs outside the body fringe',()=>{
 const g=quiet('2-1');g.player.x=-2500;g.player.y=-2600;const v=worldView(g),x=v.x-133,y=v.cy;
 assert.equal(enemyCueVisible(g,{state:'hop-windup',x,y,tx:v.x+18,ty:y}),true);
 assert.equal(enemyCueVisible(g,{state:'ice-windup',x,y,tx:v.x+22,ty:y}),true);
 assert.equal(enemyCueVisible(g,{state:'ice-windup',x,y,tx:x-90,ty:y}),false);
 assert.equal(enemyCueVisible(g,{state:'chase',x,y}),false);
 assert.equal(enemyCueVisible(g,{state:'hop-windup',x,y,tx:x-95,ty:y}),false);
});
test('spawn cap recycles only the farthest unseen chaser without rewards; visible bodies and boss protection stay',()=>{
 const g=quiet('2-3');g.player.x=-2100;g.player.y=-2200;g.t=20;
 const boss=addEnemy(g,g.player.x+35,g.player.y,'boss'),elite=addEnemy(g,g.player.x+650,g.player.y,'mush-elite');
 const ward=addEnemy(g,g.player.x+680,g.player.y,'protector');boss.wardIds=[ward.id];boss.wardUntil=g.t+4;
 const casting=addEnemy(g,g.player.x-650,g.player.y,'hopper');casting.state='hop-windup';casting.tx=g.player.x;casting.ty=g.player.y;
 const far=addEnemy(g,g.player.x+610,g.player.y,'mint');
 for(let i=0;i<50;i++)addEnemy(g,g.player.x+55+i*.3,g.player.y+80,'mint');
 assert.equal(g.enemies.length,55);assert.ok(makeWorldSpawnRoom(g));assert.ok(!g.enemies.includes(far));
 assert.equal(g.enemies.length,54);assert.ok(g.enemies.includes(boss)&&g.enemies.includes(elite)&&g.enemies.includes(ward)&&g.enemies.includes(casting));
 assert.equal(g.saved,0);assert.equal(g.stars.length,0);
 const visible=addEnemy(g,g.player.x+40,g.player.y,'mint');assert.equal(makeWorldSpawnRoom(g),false);assert.ok(g.enemies.includes(visible));
 const fixed=quiet('1-1',false);for(let i=0;i<55;i++)addEnemy(fixed,120,130,'mint');assert.equal(makeWorldSpawnRoom(fixed),false);assert.equal(fixed.enemies.length,55);
});
test('real model still emits fresh ordinary enemies at a translated cap instead of stalling',()=>{
 for(const stageId of ['1-1','2-1','3-1','4-1']){
  const g=quiet(stageId);g.player.x=-1000;g.player.y=-1400;g.t=25;g.nextSpawn=g.t;
  for(let i=0;i<55;i++)addEnemy(g,g.player.x+450+i*3,g.player.y,'mint');
  const old=new Set(g.enemies.map(e=>e.id));advance(g,{},DT);
  const spawned=g.enemies.filter(e=>!old.has(e.id));assert.ok(spawned.length>0,stageId);
  assert.ok(g.enemies.length<=55);assert.equal(g.saved,0);assert.equal(g.stars.length,0);
 }
});
test('pooled rendering never creates rescue ghosts merely because a living enemy was culled',()=>{
 class Img{setDisplaySize(){this.displayWidth=20;this.displayHeight=20;return this}setPosition(){return this}setDepth(){return this}setRotation(){return this}setFlipX(){return this}setAlpha(){return this}setTint(){return this}clearTint(){return this}}
 const scene={textures:{exists:()=>true},imageFor:()=>new Img(),sized(img){img.setDisplaySize();return img}};
 const g=quiet(),e=addEnemy(g,g.player.x+30,g.player.y,'mint');
 drawEnemyMotion(scene,g,e,null);g.t+=DT;g.effects=[{type:'rescue',x:e.x,y:e.y}];const seen=new Set();
 finishEnemyMotionFrame(scene,g,seen);assert.equal(seen.size,0);
 drawEnemyMotion(scene,g,e,null);e.hp=0;g.enemies=[];g.t+=DT;finishEnemyMotionFrame(scene,g,seen);assert.ok(seen.has('enemy-ghost-'+e.id));
});
