import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,addEnemy,choose,CARDS,campaignOffers,rarityFor,xpThreshold,xpRange,DT} from '../dist/bubble-model.mjs';
import {normalizeCarry,captureCarry,VOYAGE_XP} from '../dist/bubble-voyage.mjs';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {beginExpedition,pickEncounter,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
function quiet(opts={}){const g=createGame(29,false,{stageId:'1-1',...opts});g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g;}
function take(g,id,kind='xp'){g.status='choice';g.choiceKind=kind;g.choices=[id];return choose(g,id);}
test('V43 choosing a valid card grants 0.8 simulation seconds of independent grace before guard and damage, not additive',()=>{
 const g=quiet();g.player.guard=1;g.player.hp=3;g.status='choice';g.choices=['surgeGift'];assert.equal(choose(g,'invalid'),false);assert.equal(g.player.cardGrace,0);
 assert.ok(choose(g,'surgeGift'));assert.equal(g.player.cardGrace,.8);
 addEnemy(g,g.player.x+10,g.player.y,'plum');for(let i=0;i<10;i++)advance(g,{},.04);
 assert.ok(g.player.cardGrace>.39&&g.player.cardGrace<.41);assert.equal(g.player.guard,1);assert.equal(g.player.hp,3);assert.equal(g.stats.damage,0);
 g.status='choice';for(let i=0;i<40;i++)advance(g,{},.04);assert.ok(g.player.cardGrace>.39,'choice pauses grace countdown');
 assert.ok(take(g,'windGift'));assert.equal(g.player.cardGrace,.8,'refresh not additive');
 for(let i=0;i<19;i++)advance(g,{},.04);assert.equal(g.player.guard,1);assert.equal(g.stats.damage,0);
 for(let i=0;i<3;i++)advance(g,{},.04);assert.equal(g.player.guard,0);assert.equal(g.player.hp,3);assert.equal(g.stats.damage,0);
});
test('V43 campaign keeps selecting useful legal cards after nine old XP tiers; slot, branch and level limits remain',()=>{
 const g=quiet({bubble:'ice'});g.xp=1200;
 for(let i=0;i<20;i++){
  advance(g);assert.equal(g.status,'choice');assert.equal(g.choices.length,3);assert.equal(new Set(g.choices).size,3);
  const candidates=g.choices.map(id=>CARDS[id]);assert.ok(candidates.every(Boolean));
  assert.ok(choose(g,g.choices[0]),'choice '+g.choices[0]);assert.ok(g.aux.length<=3);assert.ok(Object.values(g.cardLevels).every(n=>n<=3));
  const [lo,hi]=xpRange(g);assert.ok(hi>lo);assert.ok(xpThreshold(g,g.xpTier)>xpThreshold(g,g.xpTier-1));
 }
 assert.equal(g.xpTier,20);assert.ok(g.cards.filter(id=>CARDS[id].active).length<=1);
});
test('V43 formed build late tactical gifts refresh short buffs instead of increasing permanent stats; real rare chest offers branches/awakenings',()=>{
 const g=quiet({bubble:'ice'});for(const id of ['frost','wide','trail','quick','frost','wide','quick','trail','branch-freeze','wide','quick','branch-trail'])assert.ok(take(g,id),id);
 assert.ok(g.combos.includes('weapon-ice'));let rare=campaignOffers(g,true);assert.ok(rare.includes('evo-weapon-ice'));assert.ok(take(g,'evo-weapon-ice','rare'));
 const h=quiet();assert.ok(take(h,'twin'));assert.ok(take(h,'twin'));assert.ok(campaignOffers(h,true).some(id=>CARDS[id].branch));
 const hp=g.player.maxHP,speed=g.player.speed,cards=[...g.cards];assert.ok(take(g,'surgeGift'));const until=g.surgeUntil;assert.equal(until,g.t+10);assert.ok(take(g,'surgeGift'));assert.equal(g.surgeUntil,until);
 g.player.dashCD=4;assert.ok(take(g,'windGift'));assert.equal(g.player.dashCD,0);assert.equal(g.player.windTime,5);assert.ok(take(g,'windGift'));assert.equal(g.player.windTime,5);
 assert.deepEqual(g.cards,cards);assert.equal(g.player.maxHP,hp);assert.equal(g.player.speed,speed);assert.ok(!g.discoveries.includes('surgeGift'));assert.equal(rarityFor({...g,choiceKind:'rare'},'surgeGift'),'epic');
});
test('V43 extended expedition XP tier beyond old fifteen survives real settlement/reload, no re-award of accumulated experience',()=>{
 let p=normalizeProfile({stageClears:['1-1']});assert.ok(beginExpedition(p,1,'long-voyage',true));assert.ok(pickEncounter(p,'rest'));
 const s=expeditionSnapshot(p),g=createGame(33,false,{stageId:s.stageId,expedition:s});g.xp=VOYAGE_XP.at(-1)+400;g.xpTier=VOYAGE_XP.length+4;g.level=22;g.status='won';g.bossCleared=true;
 const result=finishRun(p,g);assert.ok(result.expeditionDone.win);p=result.profile;assert.equal(p.expedition.voyage.carry.tier,19);assert.equal(normalizeCarry(captureCarry(g)).tier,19);
 assert.ok(pickEncounter(p,'rest'));const next=expeditionSnapshot(p),r=createGame(34,false,{stageId:next.stageId,expedition:next});assert.equal(r.xpTier,19);assert.equal(r.travelXP,g.xp);assert.equal(r.xp,0);assert.ok(xpThreshold(r,19)>VOYAGE_XP.at(-1));
});
