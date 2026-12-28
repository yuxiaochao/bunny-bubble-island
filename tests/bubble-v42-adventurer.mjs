import test from 'node:test';
import assert from 'node:assert/strict';
import {ADVENTURER_LEVEL_XP,ADVENTURER_MAX_LEVEL,ADVENTURER_FEATURES,featureAllowed,featureLevel,adventurerInfo,adventurerXPFor,settleAdventurer} from '../dist/bubble-adventurer.mjs';
import {normalizeProfile,finishRun,equip,selectTechnique,selectCommission,saveProfile,readProfile} from '../dist/bubble-progress.mjs';
import {createGame} from '../dist/bubble-model.mjs';
import {beginExpedition,pickEncounter,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {GuestCloud,GUEST_KEY} from '../dist/bubble-cloud.mjs';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
const newP=()=>normalizeProfile(null);
function attempt(seed,{t=0,saved=0,won=false,practice=false,duel=false,expedition=null,stageId='1-1'}={}){
 const g=createGame(seed,practice,{stageId,duel,expedition});g.t=t;g.saved=saved;g.status=won?'won':'lost';g.bossCleared=won;return g;
}

test('V42 fresh adventurer level 1 reveals only main/practice; each level unlocks features, system controls remain available',()=>{
 const p=newP(),a=adventurerInfo(p);
 assert.equal(p.schema,33);assert.deepEqual(p.adventurer,{version:1,xp:0,legacy:false,settled:[]});
 assert.equal(a.level,1);assert.equal(a.xp,0);assert.equal(a.needed,10);assert.equal(a.remaining,10);assert.equal(a.fraction,0);
 assert.deepEqual(a.unlocks,['map','practice']);assert.deepEqual(a.nextUnlocks,['weapons','shop']);assert.equal(a.nextUnlockLevel,2);
 for(const [key,item] of Object.entries(ADVENTURER_FEATURES))assert.equal(featureAllowed(p,key),item.level===1,key);
 assert.ok(featureAllowed(p,'cloud'));assert.ok(featureAllowed(p,'settings'));assert.equal(featureLevel('duel'),4);
 for(let level=1;level<=ADVENTURER_MAX_LEVEL;level++){
  const xp=ADVENTURER_LEVEL_XP[level-1],q=normalizeProfile({...p,adventurer:{...p.adventurer,xp}}),info=adventurerInfo(q);
  assert.equal(info.level,level);for(const [key,item] of Object.entries(ADVENTURER_FEATURES))assert.equal(featureAllowed(q,key),item.level<=level,key);
 }
 assert.equal(adventurerInfo(normalizeProfile({...p,adventurer:{version:1,xp:999999}})).level,ADVENTURER_MAX_LEVEL);
 assert.ok(!equip(p,'bubble','ice').ok);assert.ok(equip(p,'bubble','star').ok);assert.ok(!selectCommission(p,'rescue').ok);
});
test('V42 old substantive local/cloud profile migrates once to all former entrances, without losing saved progress or upgrading fresh empty storage',()=>{
 const old={schema:31,stageClears:['1-1','1-2','1-3','2-1'],stars:300,runs:17,wins:5,selected:{hero:'bear',bubble:'giant'},unlocked:{hero:['bear'],bubble:['giant']},discovered:['bounce'],research:['bounce'],technique:'bounce',seeds:9,expeditions:{wins:2,trips:3,wildWins:4},trialTiers:{'1-1':1},duels:{'1-1|giant':20.5}};
 const p=normalizeProfile(old);
 assert.ok(p.adventurer.legacy);assert.equal(adventurerInfo(p).level,6);assert.equal(p.adventurer.xp,120);
 for(const [k,item] of Object.entries(ADVENTURER_FEATURES))assert.equal(featureAllowed(p,k),item.level<=6,k);
 // New post-V42 features may introduce further legitimate level gates.
 assert.deepEqual(p.stageClears,old.stageClears);assert.equal(p.selected.hero,'bear');assert.equal(p.selected.bubble,'giant');assert.equal(p.stars,300);assert.deepEqual(p.duels,old.duels);assert.equal(p.technique,'bounce');
 assert.deepEqual(normalizeProfile(p),p);
 const store=memory();saveProfile(p,store);assert.deepEqual(readProfile(store),p);
 for(const raw of [{schema:20,runs:1},{schema:31,stars:1},{schema:31,unlocked:{hero:['cat']}},{schema:30,research:['bounce']}]){
  assert.equal(adventurerInfo(normalizeProfile(raw)).level,6);
 }
 const empty=normalizeProfile({schema:31,unlocked:{hero:['hero'],wand:['normal'],map:['meadow'],bubble:['star']},selected:{hero:'hero',bubble:'star',wand:'normal',map:'meadow'}});
 assert.equal(adventurerInfo(empty).level,1);
 const q=normalizeProfile({...p,adventurer:{version:1,xp:0,legacy:true}});
 assert.equal(adventurerInfo(q).level,6);
});
test('V42 first meaningful loss quickly opens weapon/shop, first clear opens home/library, subsequent normalizations do NOT re-migrate',()=>{
 const p=newP(),g=attempt(1,{t:60,saved:20});
 const a=finishRun(p,g);assert.equal(a.adventurerGain,10);assert.deepEqual(a.adventurerUnlocked,['weapons','shop']);assert.equal(a.adventurerLevelBefore,1);assert.equal(a.adventurerLevelAfter,2);
 assert.equal(adventurerInfo(a.profile).level,2);assert.equal(a.profile.adventurer.legacy,false);
 assert.ok(featureAllowed(a.profile,'weapons'));assert.ok(!featureAllowed(a.profile,'garden'));assert.ok(!featureAllowed(a.profile,'research'));
 const store=memory();saveProfile(a.profile,store);const q=readProfile(store);assert.equal(adventurerInfo(q).level,2);
 assert.ok(equip(q,'bubble','ice').ok);assert.ok(!selectCommission(q,'rescue').ok);
 const b=finishRun(q,attempt(2,{t:100,saved:80,won:true}));
 assert.ok(b.firstClear);assert.equal(b.adventurerGain,38);assert.equal(b.adventurerLevelAfter,3);assert.deepEqual(b.adventurerUnlocked,['garden','book']);assert.deepEqual(b.profile.stageClears,['1-1']);
 assert.ok(featureAllowed(b.profile,'garden'));assert.ok(!featureAllowed(b.profile,'expedition'));
 assert.equal(adventurerInfo(normalizeProfile(b.profile)).level,3);
});
test('V42 no practice XP, no fast-quit farming, duplicate settlements and rolled 32-run history cannot double-award',()=>{
 let p=newP(),practice=attempt(3,{practice:true,t:60,saved:999,won:true});
 assert.equal(finishRun(p,practice).adventurerGain,0);assert.deepEqual(finishRun(p,practice).profile,p);
 const quick=attempt(4,{t:1,saved:0});assert.equal(adventurerXPFor(quick),0);
 const q=finishRun(p,quick);assert.equal(q.adventurerGain,0);assert.equal(q.profile.adventurer.xp,0);p=q.profile;
 const g=attempt(5,{t:90,saved:30}),r=finishRun(p,g);assert.ok(r.adventurerGain>0);p=r.profile;
 assert.equal(finishRun(p,g).adventurerGain,0);assert.equal(finishRun(p,g).reward,0);
 // Older duplicate after the original 32-run ring has rolled over.
 p={...p,lastRun:'later',recentRuns:Array.from({length:32},(_,i)=>'later-'+i)};
 assert.equal(finishRun(p,g).adventurerGain,0);assert.equal(finishRun(p,g).reward,0);
 assert.equal(settleAdventurer(p,g).adventurerGain,0);
 assert.equal(normalizeProfile(p).adventurer.settled.includes(g.runId),true);
});
test('V42 XP carries on real duel/expedition results, but stale expedition snapshots never settle',()=>{
 let p=normalizeProfile({schema:31,stageClears:['1-1','1-2','1-3']});
 const duel=attempt(6,{duel:true,won:true,t:24});duel.stats.damage=2;
 const r=finishRun(p,duel);assert.ok(r.duelDone.won);assert.equal(r.adventurerGain,18);p=r.profile;
 assert.equal(finishRun(p,duel).adventurerGain,0);
 assert.ok(beginExpedition(p,1,'adv-v42',true));assert.ok(pickEncounter(p,'market'));
 const stale=expeditionSnapshot(p),g=attempt(7,{expedition:stale,won:true,t:75,saved:35});
 assert.ok(pickEncounter(p,'chest'));assert.equal(finishRun(p,g).adventurerGain,0);
 const fresh=attempt(8,{expedition:expeditionSnapshot(p),won:true,t:75,saved:35});
 const e=finishRun(p,fresh);assert.ok(e.expeditionDone.win);assert.ok(e.adventurerGain>0);assert.equal(finishRun(e.profile,fresh).adventurerGain,0);
});
test('V42 guest cloud round trip preserves new XP and ledger, no permanent attack bonus',async()=>{
 const p0=newP(),p=finishRun(p0,attempt(9,{t:60,saved:20})).profile,store=memory();saveProfile(p,store);
 const token='a'.repeat(64);let serverProfile=null;
 const cloud=new GuestCloud({config:{url:'https://example.test',key:'ok'},storage:store,getProfile:()=>readProfile(store),applyProfile:q=>saveProfile(q,store),normalize:normalizeProfile,hasLocalProfile:()=>true,crypto:{getRandomValues(a){a.fill(170);return a;}},rpc:async(name,args)=>{if(name==='bubble_guest_save'){serverProfile=JSON.parse(JSON.stringify(args.p_profile));return {status:'saved',revision:1};}return {status:'ok',nickname:'游客',revision:1,profile:serverProfile};}});
 assert.ok(await cloud.register('游客'));assert.equal(cloud.token,token);assert.deepEqual(serverProfile.adventurer,p.adventurer);
 assert.ok(JSON.parse(store.getItem(GUEST_KEY)));const remote=normalizeProfile(JSON.parse(JSON.stringify(serverProfile)));
 assert.equal(adventurerInfo(remote).level,2);assert.deepEqual(remote.adventurer.settled,p.adventurer.settled);
 const low=createGame(10,false,{stageId:'1-1',...p0.selected,adventurer:p0.adventurer}),high=createGame(10,false,{stageId:'1-1',...p0.selected,adventurer:{version:1,xp:2550}});
 assert.deepEqual(high.player,low.player);assert.equal(high.weapon,low.weapon);
});
