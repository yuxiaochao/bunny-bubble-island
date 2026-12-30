import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,addEnemy} from '../dist/bubble-model.mjs';
import {chooseCareerPath,normalizeEquipment,equipmentEffects,EQUIPMENT_SLOTS,renderEquipmentDetail} from '../dist/bubble-equipment.mjs';
import {normalizeVoyageEquipment,captureCarry} from '../dist/bubble-voyage.mjs';
import {makeTrainingGame,openTraining,changeTraining,normalizeTraining,trainingProfile} from '../dist/bubble-training.mjs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
const slots=EQUIPMENT_SLOTS.map(s=>s.id);
const profile=(job,path)=>normalizeProfile({equipment:{jobs:[job],job,paths:{[job]:path},owned:slots.map(s=>job+'-'+s),slots:Object.fromEntries(slots.map(s=>[s,job+'-'+s]))}});
function game(job,path,mode={}){const g=createGame(203,false,{stageId:'1-1',hero:'hero',bubble:'star',profile:profile(job,path),...mode});g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g}
function enemy(g,x,y,hp=100){const e=addEnemy(g,x,y,'plum');e.hp=e.max=hp;e.speed=0;return e;}
function hit(g,e){const b={id:g.id++,weapon:'star',damage:1,originX:e.x,originY:e.y,x:e.x,y:e.y,vx:0,vy:0,r:7,life:1,bounces:0,hit:[],kind:'normal',gen:0,canSplit:false,canChain:false,pierce:0,dead:false};g.bubbles.push(b);advance(g);}
test('Career paths require owned active job, reversible, old saves default, carry freezes selection',()=>{
 let p=profile('frost','control');assert.equal(equipmentEffects(p).path,'control');
 assert.equal(chooseCareerPath(p,'thunder','charge').ok,false);assert.equal(chooseCareerPath(p,'frost','undefined').ok,false);
 let r=chooseCareerPath(p,'frost','shatter');assert.equal(r.ok,true);assert.equal(equipmentEffects(r.profile).path,'shatter');assert.equal(equipmentEffects(p).path,'control');
 assert.equal(chooseCareerPath(r.profile,'frost','balanced').profile.equipment.paths.frost,undefined);
 assert.deepEqual(normalizeEquipment({equipment:{paths:{frost:'unknown',thunder:'charge',star:'x'}}}).equipment.paths,{thunder:'charge'});
 let c=normalizeVoyageEquipment(p.equipment);assert.equal(c.paths.frost,'control');assert.equal(captureCarry(game('frost','control')).equipment.paths.frost,'control');
 for(const mode of [{masteryTier:1},{duel:true}]){const g=game('thunder','charge',mode);assert.equal(g.equipmentBuild.job,null);assert.equal(g.equipmentBuild.path,'balanced');}
 assert.match(renderEquipmentDetail(p,{type:'path',id:'frost'}),/凝霜控场/);
});
test('Frost control actually reaches distant enemy, shatter sacrifices control for real hit damage',()=>{
 const a=game('frost','control'),b=game('frost','shatter');
 const aa=enemy(a,90,100),bb=enemy(b,90,100),af=enemy(a,180,100),bf=enemy(b,180,100);
 aa.slow=1;bb.slow=1;hit(a,aa);hit(b,bb);
 assert.equal(aa.hp,99);assert.equal(bb.hp,96);assert.ok(af.slow>1);assert.equal(bf.slow,0);assert.ok(b.events.includes('gear-shatter'));assert.ok(b.effects.some(e=>e.type==='gear-shatter'));
 hit(b,bb);assert.equal(bb.hp,95,'cooldown prevents repeated bonus');
});
test('Thunder chain reaches many targets, charge needs same target four hits and no chain; cannot double rescue',()=>{
 const a=game('thunder','chain'),b=game('thunder','charge');
 const aa=enemy(a,100,100),bb=enemy(b,100,100,7),othersA=[],othersB=[];
 for(let i=0;i<4;i++){othersA.push(enemy(a,140+i*14,160));othersB.push(enemy(b,140+i*14,160));}
 hit(a,aa);assert.equal(othersA.filter(t=>t.hp<100).length,4);
 for(let i=0;i<4;i++)hit(b,bb);
 assert.equal(bb.hp,0);assert.equal(b.stats.equipmentThunder,1);assert.equal(b.saved,1);assert.ok(othersB.every(t=>t.hp===100));assert.ok(b.events.includes('gear-charge'));
 const c=game('thunder','charge'),x=enemy(c,80,80),y=enemy(c,150,80);hit(c,x);hit(c,x);hit(c,x);hit(c,y);assert.equal(y.hp,99);assert.equal(c.equipmentProc.chargeCount,1);
});
test('Training paths persist in independent draft and construct the same actual kit',()=>{
 const p=profile('thunder','charge'),d=openTraining(p);assert.equal(d.paths.thunder,'charge');const n=changeTraining(d,'career-path','chain');assert.equal(n.paths.thunder,'chain');assert.equal(d.paths.thunder,'charge');assert.equal(makeTrainingGame(p,n,700).equipmentBuild.path,'chain');assert.equal(p.equipment.paths.thunder,'charge');assert.equal(trainingProfile(p,n).equipment.paths.thunder,'chain');assert.deepEqual(normalizeTraining(n).paths,{thunder:'chain'});
});
