import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {beginExpedition,pickEncounter,pickDecision,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {voyageDecisions,voyageTerms,voyageOptions,newVoyage} from '../dist/bubble-voyage.mjs';
import {createGame,advance,choose} from '../dist/bubble-model.mjs';
import {expeditionMap} from '../dist/bubble-route-map.mjs';
import {playRoute} from './helpers/route-sim.mjs';
const stageClears=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'];
const profile=()=>normalizeProfile({stageClears,stars:55,selected:{hero:'bear',bubble:'ice'},unlocked:{hero:['bear'],bubble:['ice']}});
const seedFor=node=>{for(let i=0;i<200;i++){const id='v35-'+i;if(voyageOptions(newVoyage(id,3),0).includes(node))return id;}throw Error(node);};
function start(node,island=1){let p=profile();assert.ok(beginExpedition(p,island,seedFor(node),'v3'));assert.ok(pickEncounter(p,node));return p;}
function game(p){const s=expeditionSnapshot(p);assert.ok(s);return createGame(91,false,{stageId:s.stageId,expedition:s,hero:'bear',bubble:'ice'});}
function win(p,g,elites=0){g.status='won';g.bossCleared=true;g.stats.elites=elites;return finishRun(p,g);}
test('V35 selection requires explicit plan and persists deterministic choices; switching node clears decision',()=>{
 let p=start('mystery'),v=p.expedition.voyage;
 const options=voyageDecisions(v,0);assert.equal(options.length,2);assert.equal(expeditionSnapshot(p),null);
 assert.match(expeditionMap(p),/data-decision=/);assert.match(expeditionMap(p),/选择行动/);
 assert.equal(pickDecision(p,'unoffered'),false);assert.ok(pickDecision(p,options[0].id));const s=expeditionSnapshot(p);
 assert.deepEqual(expeditionSnapshot(normalizeProfile(p)),s);
 assert.ok(pickEncounter(p,'rest'));assert.equal(v.decision,null);assert.equal(expeditionSnapshot(p),null);
 assert.ok(pickEncounter(p,'mystery'));assert.deepEqual(voyageDecisions(v,0),options);
 assert.ok(pickDecision(p,options[1].id));assert.notEqual(v.decision,options[0].id);
});
test('V35 merchant offers real affordability, items and once-only costs',()=>{
 let p=start('market');p.expedition.voyage.purse=2;
 assert.ok(!pickDecision(p,'draft'));assert.ok(pickDecision(p,'supplies'));p=normalizeProfile(p);
 let g=game(p);assert.equal(g.marketPending,undefined);assert.equal(g.player.guard,1);
 const result=win(p,g);assert.equal(result.profile.expedition.voyage.purse,3);assert.equal(result.expeditionDone.decision,'supplies');assert.equal(finishRun(result.profile,g).reward,0);
 p=start('market');assert.ok(pickDecision(p,'draft'));g=game(p);assert.equal(g.marketPending,1);
 advance(g);assert.equal(g.choiceKind,'market');assert.ok(choose(g,g.choices[0]));assert.equal(g.marketPending,0);
 assert.equal(win(p,g).profile.expedition.voyage.purse,4);
});
test('V35 forge engraves a contrasted support option and rest saves coins or heals',()=>{
 let p=start('forge');assert.ok(pickDecision(p,'polish'));let g=game(p);assert.equal(g.expedition.boon,'wind');assert.equal(g.player.guard,1);assert.equal(g.marketPending,undefined);
 let result=win(p,g);assert.equal(result.profile.expedition.voyage.purse,5);p=result.profile;
 assert.ok(pickEncounter(p,'rest'));assert.ok(pickDecision(p,'gather'));g=game(p);g.player.hp=2;result=win(p,g);
 assert.equal(result.profile.expedition.voyage.purse,11);
 assert.deepEqual(result.profile.expedition.voyage.decisions,['polish','gather']);assert.deepEqual(normalizeProfile(result.profile).expedition.voyage.decisions,['polish','gather']);
 p=result.profile;assert.ok(pickEncounter(p,'rest'));assert.ok(pickDecision(p,'recover'));g=game(p);assert.equal(g.player.hp,4);
});
test('V35 deep vault adds real combat and conditional rewards',()=>{
 let p=start('chest');assert.ok(pickDecision(p,'cache'));let g=game(p);const regular=g.stage.elites.length;
 assert.ok(pickDecision(p,'vault'));g=game(p);assert.ok(g.stage.elites.length>regular);assert.equal(g.rarePending,1);
 const missed=win(structuredClone(p),g,1);assert.equal(missed.expeditionDone.fulfilled,false);assert.equal(missed.expeditionDone.seeds,1);
 const won=win(structuredClone(p),g,2);assert.equal(won.expeditionDone.fulfilled,true);assert.equal(won.expeditionDone.seeds,4);assert.equal(won.expeditionDone.extra,10);
});
test('V35 actual three-stage adventure works with chosen plans and saves history',()=>{
 let p=start('forge');assert.ok(pickDecision(p,'enchant'));
 for(let leg=0;leg<3;leg++){
  if(leg){const v=p.expedition.voyage;const node=leg===1?'rest':voyageOptions(v,leg).find(n=>n==='mystery')||'rest';assert.ok(pickEncounter(p,node));const options=voyageDecisions(v,leg);assert.ok(pickDecision(p,options[0].id));}
  const s=expeditionSnapshot(p);const g=playRoute({stageId:s.stageId,hero:'bear',bubble:'ice',expedition:s,seed:38+leg,path:null});assert.equal(g.status,'won',s.stageId+' '+s.voyage.node+' '+g.player.hp);
  p=finishRun(p,g).profile;assert.equal(p.expedition.leg,leg+1);
 }
 assert.equal(p.expedition.status,'complete');assert.equal(normalizeProfile(p).expedition.voyage.decisions.length,3);
});
