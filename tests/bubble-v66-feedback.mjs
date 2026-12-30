import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,choose,chestChoices,addEnemy,DT} from '../dist/bubble-model.mjs';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {gearStatSummary,equipmentEffects} from '../dist/bubble-equipment.mjs';
const quiet=(hero='hero',extra={})=>{const g=createGame(7,false,{stageId:'2-1',hero,...extra});g.enemies=[];g.nextShot=Infinity;g.nextSpawn=Infinity;g.nextEvent=Infinity;g.nextWave=Infinity;g.eliteSchedule=[];return g;};
test('rabbit reduces actual dash cooldown by 0.22 per star and reports the actual reduction, not a fake value',()=>{
 const g=quiet();g.player.dashCD=3;g.stars.push({id:1,x:g.player.x,y:g.player.y,age:0,value:2});advance(g,{},DT);
 assert.ok(Math.abs(g.player.dashCD-(3-DT-.44))<1e-8);assert.ok(Math.abs(g.player.traitGain-.44)<1e-8);assert.equal(g.player.traitKind,'hero');
 g.player.dashCD=.05;g.stars.push({id:2,x:g.player.x,y:g.player.y,age:0,value:1});advance(g,{},DT);assert.equal(g.player.dashCD,0);assert.ok(g.player.traitGain<.5);
});
test('bear dash knockback and cat 12% acceleration each report their actual effects',()=>{
 const b=quiet('bear'),p=b.player;const e=addEnemy(b,p.x+45,p.y,'mint');const x=e.x;advance(b,{dash:true,x:1},DT);assert.ok(e.x>x+20);assert.equal(p.traitKind,'bear');assert.equal(p.traitGain,1);
 const c=quiet('cat');advance(c,{dash:true,x:1},DT);assert.equal(c.player.traitKind,'cat');assert.ok(c.player.windTime>1.5);assert.ok(c.player.traitUntil>c.t);
});
test('full health and existing shield make wasted rewards unavailable; real injured state still permits healing',()=>{
 const g=quiet();g.player.hp=g.player.maxHP;g.player.guard=1;g.hasMoved=true;g.stats.elites=1;assert.ok(chestChoices(g,true).includes('chestTempo'));assert.ok(chestChoices(g,true).includes('chestGear'));assert.ok(!chestChoices(g,true).includes('heal'));assert.ok(!chestChoices(g,true).includes('shieldGift'));
 g.player.hp=2;assert.ok(chestChoices(g,true).includes('heal'));g.player.hp=g.player.maxHP;
 g.rarePending=1;advance(g,{},DT);assert.equal(g.choiceKind,'rare');assert.ok(choose(g,'chestTempo'));assert.equal(g.chestTempo,1);assert.equal(g.rarePending,0);
 const tier=g.xpTier;assert.equal(tier,0);g.chestTempo=3;assert.ok(!chestChoices(g,true).includes('chestTempo'));
});
test('eligible extra gear is unique, earned only on settlement after elite and active movement and not duplicated',()=>{
 const p=normalizeProfile({});const g=quiet('hero',{profile:p});g.hasMoved=true;g.t=40;g.stats.elites=1;g.rarePending=1;advance(g,{},DT);assert.ok(choose(g,'chestGear'));assert.ok(!chestChoices(g,true).includes('chestGear'));
 g.status='lost';const r=finishRun(p,g);assert.equal(r.profile.equipment.owned.length,2);assert.equal(new Set(r.profile.equipment.owned).size,2);assert.equal(finishRun(r.profile,g).profile.equipment.owned.length,2);
 const idle=quiet();idle.t=40;idle.stats.elites=1;idle.chestGearClaimed=true;idle.status='lost';assert.equal(finishRun(p,idle).profile.equipment.owned.length,0);
});
test('displayed gear summary follows actual fitted slots and species cooldown',()=>{
 const p=normalizeProfile({selected:{hero:'cat'},unlocked:{hero:['cat']},equipment:{owned:['frost-boots','frost-armor'],slots:{boots:'frost-boots',armor:'frost-armor'}}});const s=gearStatSummary(p);assert.equal(s.dash,4.14);assert.equal(s.guard,1);assert.equal(equipmentEffects(p).dashMultiplier,.92);
});
