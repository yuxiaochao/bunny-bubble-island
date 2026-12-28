import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile,finishRun,saveProfile,readProfile} from '../dist/bubble-progress.mjs';
import {beginExpedition,pickEncounter,expeditionSnapshot,routeStage} from '../dist/bubble-expedition.mjs';
import {VOYAGE_NODES,newVoyage,voyageOptions} from '../dist/bubble-voyage.mjs';
import {expeditionMap} from '../dist/bubble-route-map.mjs';
import {STAGE} from '../dist/bubble-chapters.mjs';
import {CARDS,createGame,advance,choose,voyageDraft} from '../dist/bubble-model.mjs';
import {WEAPONS} from '../dist/bubble-weapons.mjs';
import {playRoute} from './helpers/route-sim.mjs';
const clears=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'];
const profile=(hero='bear',bubble='ice')=>normalizeProfile({stars:70,seeds:2,stageClears:clears,unlocked:{hero:[hero],bubble:[bubble]},selected:{hero,bubble}});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}};
const seedFor=(node,leg=0)=>{for(let i=0;i<500;i++){const id='v34-'+i;if(voyageOptions(newVoyage(id,2),leg).includes(node))return id;}throw Error('no seed '+node);};
function begin(node,hero='bear',bubble='ice',island=1){const p=profile(hero,bubble);assert.ok(beginExpedition(p,island,seedFor(node),'v2'));assert.ok(pickEncounter(p,node));return p;}
function game(p,seed=25){const s=expeditionSnapshot(p);return createGame(seed,false,{stageId:s.stageId,expedition:s,hero:p.selected.hero,bubble:p.selected.bubble});}
function win(p,g,elites=0){g.status='won';g.bossCleared=true;g.stats.elites=elites;return finishRun(p,g);}

test('V34 seeded new routes vary per trip and leg, with affordable fallback and reload-stable offers; legacy active v1 stays unchanged',()=>{
 const seen=new Set(),risks=new Set(),shops=new Set();
 for(let i=0;i<24;i++){const v=newVoyage('trip-'+i,2),legs=[0,1,2].map(n=>voyageOptions(v,n));seen.add(legs.map(o=>o.join('/')).join(';'));for(let leg=0;leg<3;leg++){const o=legs[leg];assert.equal(o.length,4);assert.equal(new Set(o).size,4);assert.equal(o[0],'rest');assert.equal(VOYAGE_NODES[o[0]].cost,0);shops.add(o[1]);for(const risk of o.slice(2)){assert.equal(VOYAGE_NODES[risk].path,'wild');risks.add(risk);}assert.deepEqual(voyageOptions(structuredClone(v),leg),o);}assert.notDeepEqual(legs[0],legs[1]);}
 assert.ok(seen.size>=9);assert.deepEqual(shops,new Set(['forge','market']));assert.deepEqual(risks,new Set(['bounty','windway','chest','mystery']));
 let p=begin('forge');const snap=expeditionSnapshot(p),store=storage();saveProfile(p,store);p=readProfile(store);assert.deepEqual(expeditionSnapshot(p),snap);const absent=Object.keys(VOYAGE_NODES).find(id=>!voyageOptions(p.expedition.voyage,p.expedition.leg).includes(id));assert.ok(absent);assert.equal(pickEncounter(p,absent),false);assert.match(expeditionMap(p),/魔法工坊/);assert.match(expeditionMap(p),/−5🪙/);
 const invalid=structuredClone(p);invalid.expedition.voyage.purse=1;const recovered=normalizeProfile(invalid);assert.equal(recovered.expedition.voyage.node,null);assert.ok(!pickEncounter(recovered,'forge'));assert.ok(pickEncounter(recovered,'rest'));
 const legacy=profile();assert.ok(beginExpedition(legacy,1,'legacy',true));assert.equal(legacy.expedition.voyage.version,1);assert.ok(pickEncounter(legacy,'market'));const stored=normalizeProfile(legacy);assert.equal(stored.expedition.voyage.version,1);assert.deepEqual(voyageOptions(stored.expedition.voyage,0),['rest','market','chest']);assert.equal(stored.expedition.voyage.node,'market');
});

test('V34 workshop offers true equipped weapon recipe, stable per voyage; purchase carries across rooms without consuming XP or duplicate cost',()=>{
 for(const bubble of Object.keys(WEAPONS)){
  let p=begin('forge','bear',bubble),g=game(p,15),other=game(p,999),tier=g.xpTier,purse=p.expedition.voyage.purse;
  assert.deepEqual(voyageDraft(g,true),voyageDraft(other,true));advance(g);advance(other);
  assert.deepEqual(g.choices,other.choices);assert.equal(g.choiceKind,'forge');assert.equal(g.choices.length,3);
  for(const ingredient of WEAPONS[bubble].recipe)assert.ok(g.choices.includes(ingredient));
  const id=WEAPONS[bubble].recipe[0];assert.ok(choose(g,id));assert.equal(g.xpTier,tier);assert.equal(g.cardLevels[id],1);assert.equal(g.marketPending,0);
  const settled=win(p,g);p=settled.profile;assert.equal(p.expedition.voyage.purse,purse-5+3);assert.equal(finishRun(p,g).reward,0);assert.equal(p.expedition.voyage.carry.cardLevels[id],1);assert.ok(pickEncounter(p,'rest'));assert.ok(game(p).cards.includes(id));assert.equal(game(p).weapon,bubble);
 }
});

test('V34 workshop upgrades built cards/awakens positive recipe instead of offering illegal full-slot choices',()=>{
 const p=begin('forge','bear','ice'),g=game(p);
 // existing weapon recipe + all auxiliary slots occupied, both recipe materials present.
 function take(id){g.status='choice';g.choices=[id];g.choiceKind='xp';assert.ok(choose(g,id));}
 take('frost');take('wide');take('heart');take('trail');
 assert.ok(g.combos.includes('weapon-ice'));
 const choices=voyageDraft(g,true);assert.ok(choices.includes('evo-weapon-ice'));assert.equal(choices.length,3);
 for(const id of choices)assert.ok(CARDS[id].evo||CARDS[id].transient||CARDS[id].branch||g.cards.includes(id));
 g.status='choice';g.choiceKind='forge';g.choices=choices;assert.ok(choose(g,'evo-weapon-ice'));assert.ok(g.evolutions.includes('weapon-ice'));
});

test('V34 windway is a real time-vs-health choice and bounty requires two rescues for bonus',()=>{
 let p=begin('windway');const s=expeditionSnapshot(p),g=game(p),normal=routeStage(STAGE(s.stageId),{...s,voyage:{...s.voyage,node:'chest'}});
 assert.equal(s.boon,'wind');assert.equal(s.path,'wild');assert.ok(g.stage.bossAt<normal.bossAt);assert.equal(g.player.hp,g.player.maxHP-1);advance(g,{x:1,y:0,dash:true});assert.ok(g.player.dashCD<=6*.85);const saved=win(p,g);assert.equal(saved.expeditionDone.coins,5);assert.equal(saved.expeditionDone.seeds,2);
 for(const n of [0,1,2,3]){
  p=begin('bounty');const g=game(p),snap=expeditionSnapshot(p),chest=routeStage(STAGE(snap.stageId),{...snap,voyage:{...snap.voyage,node:'chest'}});
  assert.ok(g.stage.elites.length>chest.elites.length);assert.equal(g.player.hp,g.player.maxHP-1);
  const r=win(p,g,n);assert.equal(r.expeditionDone.fulfilled,n>=2);assert.equal(r.expeditionDone.seeds,n>=2?3:1);assert.equal(r.expeditionDone.extra,n>=2?8:0);assert.equal(finishRun(r.profile,g).reward,0);
 }
});

test('V34 real simulation, three-room carried builds across islands and new routes; idle cannot win bounty',()=>{
 for(const [island,bubble,first,seed] of [[1,'ice','forge',38],[2,'giant','windway',71],[3,'star','bounty',54],[1,'rainbow','bounty',16],[2,'crystal','forge',27]]){
  let p=begin(first,'bear',bubble,island),lastTier=0;
  for(let leg=0;leg<3;leg++){
   if(leg>0){const opts=voyageOptions(p.expedition.voyage,leg);const node=(leg===1&&p.expedition.voyage.carry.hp<=3?'rest':opts.find(x=>['forge','windway','bounty'].includes(x)&&VOYAGE_NODES[x].cost<=p.expedition.voyage.purse)||'rest');assert.ok(pickEncounter(p,node));}
   const snap=expeditionSnapshot(p),g=playRoute({stageId:snap.stageId,hero:'bear',bubble,expedition:snap,seed:seed+leg,path:null});
   assert.equal(g.status,'won',island+' '+bubble+' '+leg+' '+snap.voyage.node+' '+g.t+' '+g.player.hp);assert.ok(g.xpTier>=lastTier);lastTier=g.xpTier;p=finishRun(p,g).profile;assert.equal(p.expedition.leg,leg+1);
  }
  assert.equal(p.expedition.status,'complete');assert.equal(p.stageClears.length,9);
 }
 const p=begin('bounty'),s=expeditionSnapshot(p);assert.equal(playRoute({stageId:s.stageId,hero:'bear',bubble:'ice',active:false,expedition:s,seed:9,path:null}).status,'lost');
});
