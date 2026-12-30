import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,addEnemy} from '../dist/bubble-model.mjs';
import {EQUIPMENT_SLOTS,chooseCareerPath,renderEquipmentDetail} from '../dist/bubble-equipment.mjs';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {BUILD_CONTRACT_IDS,BUILD_CONTRACTS,contractAllowed,buildQuota,contractTotal} from '../dist/bubble-contracts.mjs';
import {renderTrialHall} from '../dist/bubble-trial-hall.mjs';
import {playRoute} from './helpers/route-sim.mjs';
import {playGuardian} from './helpers/guardian-sim.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
const slots=EQUIPMENT_SLOTS.map(x=>x.id);
const profile=(job,path)=>normalizeProfile({stageClears:CHAPTERS.map(s=>s.id),adventurer:{xp:1970,version:1},equipment:{jobs:[job],job,paths:{[job]:path},slots:Object.fromEntries(slots.map(x=>[x,job+'-'+x])),owned:slots.map(x=>job+'-'+x)}});
function game(job,path,weapon='star'){const g=createGame(3,false,{stageId:'1-1',hero:'hero',bubble:weapon,profile:profile(job,path)});g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g;}
function enemy(g,x,y,hp=100){const e=addEnemy(g,x,y,'plum');e.hp=e.max=hp;e.speed=0;return e;}
function hit(g,e){const b={id:g.id++,weapon:g.weapon,damage:1,originX:e.x,originY:e.y,x:e.x,y:e.y,vx:0,vy:0,r:7,life:1,bounces:0,hit:[],kind:'normal',gen:0,canSplit:false,canChain:false,pierce:0,dead:false};g.bubbles.push(b);advance(g);}
test('Star speed path has faster actual charged damage; nova charges five hits and actually reaches nearby targets',()=>{
 const a=game('star','swift'),b=game('star','nova'),x=enemy(a,80,100),y=enemy(b,80,100),aNear=enemy(a,105,130),bNearby=[enemy(b,105,130),enemy(b,108,90)];
 hit(a,x);hit(a,x);assert.equal(x.hp,96);assert.equal(a.stats.careerSwift,1);assert.equal(aNear.hp,100);
 for(let i=0;i<4;i++)hit(b,y);assert.equal(b.stats.equipmentStar,0);hit(b,y);assert.equal(y.hp,94);assert.ok(bNearby.every(e=>e.hp<100));assert.equal(b.stats.careerNova,1);assert.ok(b.events.includes('gear-nova'));
});
test('Guardian defense preserves health and gains longer invulnerability, riposte gives real AoE damage instead',()=>{
 const a=game('guardian','ward','giant'),b=game('guardian','riposte','giant'),ax=enemy(a,a.player.x+8,a.player.y),bx=enemy(b,b.player.x+8,b.player.y),ar=enemy(a,a.player.x+45,a.player.y),br=enemy(b,b.player.x+45,b.player.y);
 const hp=a.player.hp;advance(a);advance(b);assert.equal(a.player.hp,hp);assert.equal(b.player.hp,hp);assert.ok(a.player.inv>=1.19);assert.equal(ar.hp,100);assert.ok(ar.slow>0);assert.equal(a.stats.careerWard,1);assert.ok(br.hp<=97);assert.equal(b.stats.careerRiposte,1);
 a.enemies=[];b.enemies=[];advance(a,{x:1,dash:true});advance(b,{x:1,dash:true});assert.equal(a.player.guard,1);assert.equal(b.player.guard,1);assert.ok(a.equipmentProc.guardianAt<b.equipmentProc.guardianAt);assert.equal(a.stats.careerWard,2);
});
test('All eight branch challenges are separate from fair trials and old seal totals',()=>{
 assert.equal(BUILD_CONTRACT_IDS.length,8);assert.equal(contractTotal(),12);
 const p=profile('star','nova');assert.ok(contractAllowed(p,'1-3','build-nova'));assert.match(renderEquipmentDetail(p,{type:'path',id:'star'}),/流星星潮/);assert.match(renderTrialHall(p,{island:1,stageId:'1-3'}),/0\/8/);
});
test('Four new career objectives require real live play, and successful settlement saves private seals',()=>{
 for(const id of BUILD_CONTRACT_IDS.slice(4)){const d=BUILD_CONTRACTS[id],p=profile(d.job,d.path),play=d.job==='guardian'?playGuardian:playRoute;
 const g=play({stageId:'1-3',path:null,hero:'bear',bubble:d.weapon,profile:p,contractId:id,seed:77});
 console.log(id,g.status,g.stats[d.counter],buildQuota('1-3',id),g.stats.damage,g.t);
 assert.ok(g.stats[d.counter]>=buildQuota('1-3',id));assert.equal(g.status,'won');const r=finishRun(p,g);assert.ok(r.contractDone.won);assert.equal(r.reward,30);assert.equal(r.profile.runs,p.runs);assert.ok(r.profile.buildContracts['1-3'][id]);
 }
});
