import test from 'node:test';import assert from 'node:assert/strict';
import {openTraining,normalizeTraining,changeTraining,makeTrainingGame,advanceTraining,trainingMetrics,trainingProfile} from '../dist/bubble-training.mjs';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
const p=normalizeProfile({stars:7,seeds:2,adventurer:{xp:0,version:1}});
test('training borrowed gear and roles are isolated and do not unlock or consume anything',()=>{
 const before=JSON.stringify(p);let d=openTraining(p);d=changeTraining(d,'hero','bear');d=changeTraining(d,'set','thunder');d=changeTraining(d,'job','thunder');d=changeTraining(d,'weapon','crystal');const trial=trainingProfile(p,d);
 assert.equal(trial.equipment.owned.length,6);assert.equal(trial.selected.hero,'bear');assert.equal(JSON.stringify(p),before);
 const g=makeTrainingGame(p,d,640);assert.equal(g.equipmentBuild.sets.thunder,6);assert.equal(g.hero,'bear');assert.equal(g.weapon,'crystal');
 g.status='won';g.bossCleared=true;assert.deepEqual(finishRun(p,g).profile,p);assert.equal(JSON.stringify(p),before);
});
test('real bubble collision metrics, distinct weapon output, finite rolling DPS and reset',()=>{
 let d=changeTraining(openTraining(p),'weapon','ice');d=changeTraining(d,'set','frost');d=changeTraining(d,'aux','frost');d=changeTraining(d,'aux','wide');d=changeTraining(d,'evo','weapon-ice');
 const g=makeTrainingGame(p,d,640),hp=g.enemies[0].hp;for(let i=0;i<900;i++)advanceTraining(g,{},1/60);
 const m=trainingMetrics(g);assert.ok(m.total>0&&m.hits>0&&m.procs>0&&m.dps10>0);assert.equal(m.total,hp-g.enemies[0].hp);assert.equal(g.status,'play');assert.equal(g.evolutions[0],'weapon-ice');assert.equal(g.choices.length,0);
 const reset=makeTrainingGame(p,d,640);assert.equal(trainingMetrics(reset).total,0);assert.equal(reset.stats.weaponHits,0);assert.equal(reset.enemies[0].hp,hp);assert.equal(reset.t,0);
});
test('wave training respawns a real repeatable wave; boss training uses actual boss and does not auto-complete the campaign',()=>{
 let d=changeTraining(openTraining(p),'mode','wave');const g=makeTrainingGame(p,d,640);assert.equal(g.enemies.length,8);g.enemies=[];for(let i=0;i<80;i++)advanceTraining(g,{},1/60);assert.equal(g.training.rounds,1);assert.equal(g.enemies.length,8);
 d=changeTraining(d,'mode','boss');const b=makeTrainingGame(p,d,640);assert.ok(b.enemies.some(x=>x.kind==='boss'&&x.hp===b.stage.bossHP));assert.equal(b.practice,true);assert.equal(b.props.length,0);assert.equal(b.nextSpawn,Infinity);
});
test('training skill slots, ranks and eligible evolutions obey the existing rules',()=>{
 let d=openTraining(p);for(const x of ['frost','wide','bounce','split'])d=changeTraining(d,'aux',x);assert.deepEqual(d.aux,['frost','wide','bounce']);d=changeTraining(d,'active','trail');d=changeTraining(d,'active','orbit');assert.equal(d.active,'orbit');
 d=changeTraining(d,'level','frost');d=changeTraining(d,'branch','branch-freeze');assert.equal(d.branches.frost,'branch-freeze');d=changeTraining(d,'weapon','ice');d=changeTraining(d,'evo','weapon-ice');assert.ok(d.evolutions.includes('weapon-ice'));d=changeTraining(d,'aux','wide');assert.equal(d.evolutions.includes('weapon-ice'),false);
 assert.equal(normalizeTraining({hero:'invalid',slots:{helmet:'frost-armor'}}).slots.helmet,null);
});
