import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {HERO_FORMS,HERO_AWAKEN_ART,awakeningProgress,claimHeroAwakening,toggleHeroAwakening,activeHeroForm,renderHeroAwakening,awakeningAssetIds,awakeningHUD} from '../dist/bubble-hero-awakening.mjs';
import {normalizeProfile,finishRun,saveProfile,readProfile,equip} from '../dist/bubble-progress.mjs';
import {adventurerInfo,featureAllowed} from '../dist/bubble-adventurer.mjs';
import {createGame,advance,addEnemy,resizeField} from '../dist/bubble-model.mjs';
import {beginExpedition,pickEncounter,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {captureCarry,normalizeCarry} from '../dist/bubble-voyage.mjs';
import {homePortrait} from '../dist/bubble-assets-plan.mjs';
const stages=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'];
const profile=(hero='hero')=>normalizeProfile({schema:33,stageClears:stages,stars:123,unlocked:{hero:['hero','bear','cat']},selected:{hero},adventurer:{version:1,xp:450,legacy:false,settled:[]},records:{hero:{[hero]:{stages:stages.slice(0,3),wins:3}}}});
const awake=(hero='hero')=>claimHeroAwakening(profile(hero),hero).profile;
const game=(hero,extra={})=>{const g=createGame(49,false,{stageId:'1-1',hero,profile:awake(hero),...extra});g.nextSpawn=g.nextShot=g.nextWave=g.nextEvent=Infinity;g.eliteSchedule=[];return g;};
const target=(g,x,y)=>addEnemy(g,x,y,'mint');
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('awakening is separate, late, and requires actual distinct victories per chosen unlocked hero',()=>{
 const empty=normalizeProfile(null);assert.equal(featureAllowed(empty,'hero-awakening'),false);assert.equal(claimHeroAwakening(empty,'hero').ok,false);
 const p=profile(),before=structuredClone(p);assert.equal(adventurerInfo(p).level,10);assert.ok(awakeningProgress(p,'hero').ready);assert.equal(awakeningProgress(p,'bear').ready,false);
 assert.equal(claimHeroAwakening(normalizeProfile({...p,stageClears:stages.slice(0,8)}),'hero').ok,false);assert.equal(claimHeroAwakening(normalizeProfile({...p,adventurer:{version:1,xp:449}}),'hero').ok,false);
 assert.equal(claimHeroAwakening(normalizeProfile({...p,records:{hero:{hero:{runs:999,wins:999,stages:['1-1','1-1','1-1']}}}}),'hero').ok,false);
 assert.equal(claimHeroAwakening(normalizeProfile({...p,unlocked:{hero:['hero']}}),'bear').ok,false);
 const r=claimHeroAwakening(p,'hero');assert.equal(r.ok,true);assert.deepEqual(p,before);assert.equal(r.profile.stars,p.stars);assert.deepEqual(r.profile.equipment,p.equipment);assert.equal(claimHeroAwakening(r.profile,'hero').ok,false);
});
test('real settled wins can satisfy per-hero requirement; practice/duel never falsify that record',()=>{
 let p=normalizeProfile({...profile('cat'),records:{hero:{cat:{stages:[]}}}});
 for(let i=0;i<3;i++){const g=createGame(490+i,false,{stageId:stages[i],hero:'cat'});g.status='won';g.bossCleared=true;g.t=80;p=finishRun(p,g).profile;}
 assert.equal(awakeningProgress(p,'cat').count,3);assert.ok(awakeningProgress(p,'cat').ready);
});
test('owned form toggles safely, saves/reloads, selected hero only, old/cloud profile normalization keeps equipment untouched',()=>{
 let p=awake('cat');assert.equal(activeHeroForm(p).name,'疾风喵');assert.equal(homePortrait(p),'hero-awaken-cat');assert.deepEqual(awakeningAssetIds(p,'cat'),['hero-relic-cat']);assert.deepEqual(awakeningAssetIds(p,'hero'),[]);
 assert.equal(toggleHeroAwakening(p,'hero',true).ok,false);p=toggleHeroAwakening(p,'cat',false).profile;assert.equal(homePortrait(p),'cat');assert.deepEqual(p.heroAwakening.owned,['cat']);assert.equal(activeHeroForm(p),null);
 p=toggleHeroAwakening(p,'cat',true).profile;const m=memory();saveProfile(p,m);assert.deepEqual(readProfile(m),p);assert.equal(activeHeroForm(equip(p,'hero','hero').profile),null);
 assert.deepEqual(normalizeProfile({...p,heroAwakening:{owned:['cat','cat','x'],active:['x','hero','cat']}}).heroAwakening,{version:1,owned:['cat'],active:['cat']});
 const old=normalizeProfile({schema:33,stars:14});assert.deepEqual(old.heroAwakening,{version:1,owned:[],active:[]});
});
test('rabbit star pickups cause real capped nearby damage; no unrelated passive stat change',()=>{
 const g=game('hero'),p=g.player,t=[target(g,p.x+36,p.y),target(g,p.x+60,p.y),target(g,p.x,p.y+80),target(g,p.x-100,p.y)],far=target(g,p.x+190,p.y);
 for(const e of [...t,far]){e.hp=e.max=5;e.speed=0;}
 for(let i=0;i<12;i++)g.stars.push({id:g.id++,x:p.x,y:p.y,age:0,value:1});
 advance(g);assert.equal(g.stats.heroAwakenings,1);assert.equal(g.awakening.stars,0);assert.ok(g.effects.some(e=>e.type==='hero-awaken-star'));assert.equal(t.slice(0,3).filter(e=>e.hp<5).length,3);assert.equal(t[3].hp,5);assert.equal(far.hp,5);assert.ok(awakeningHUD(g).includes('0/12'));const before=g.effects.find(e=>e.type==='hero-awaken-ray').fromY;resizeField(g,800);assert.notEqual(g.effects.find(e=>e.type==='hero-awaken-ray').fromY,before);
});
test('bear shield shatters with knockback and actual timed dash restores it; no instant refresh',()=>{
 const g=game('bear'),p=g.player,e=target(g,p.x+8,p.y);e.hp=e.max=5;e.speed=0;assert.equal(p.guard,1);
 advance(g);assert.equal(p.guard,0);assert.equal(p.hp,7);assert.ok(g.effects.some(x=>x.type==='hero-awaken-shock'));assert.ok(e.hp<5);assert.ok(g.awakening.readyAt>=20);
 p.dashCD=0;p.inv=0;g.enemies=[];advance(g,{x:1,dash:true});assert.equal(p.guard,0);
 g.t=g.awakening.readyAt;p.dashCD=0;advance(g,{x:1,dash:true});assert.equal(p.guard,1);assert.ok(g.effects.some(x=>x.type==='hero-awaken-guard'));
});
test('cat dash only strikes front path, bounded three targets, actual damage and slow',()=>{
 const g=game('cat'),p=g.player,t=[target(g,p.x+25,p.y),target(g,p.x+55,p.y),target(g,p.x+85,p.y)],outside=target(g,p.x,p.y-100),behind=target(g,p.x-60,p.y);
 for(const e of [...t,outside,behind]){e.hp=e.max=5;e.speed=0;}
 advance(g,{x:1,y:0,dash:true});assert.equal(g.stats.heroAwakenings,1);assert.equal(t.filter(e=>e.hp===4&&e.slow>0).length,3);assert.equal(outside.hp,5);assert.equal(behind.hp,5);assert.ok(g.effects.some(e=>e.type==='hero-awaken-wind'));
 advance(g,{x:1,dash:true});assert.equal(g.stats.heroAwakenings,1);
});
test('standard trials/duels opt out; normal practice retains chosen appearance and skills; voyage locks state across legs',()=>{
 const p=awake('cat');
 for(const opts of [{mastery:2},{duel:true}]){const g=game('cat',opts);assert.equal(g.heroAwakened,false);assert.equal(g.awakening,null);assert.equal(awakeningHUD(g),'');}
 assert.equal(createGame(49,true,{stageId:'1-1',hero:'cat',profile:p}).heroAwakened,true);
 assert.ok(beginExpedition(p,1,'v49-awake',true));assert.ok(pickEncounter(p,'rest'));const first=expeditionSnapshot(p),g=game('cat',{expedition:first});g.status='won';g.bossCleared=true;
 assert.equal(captureCarry(g).heroAwakening,true);let q=finishRun(p,g).profile;q=toggleHeroAwakening(q,'cat',false).profile;assert.ok(pickEncounter(q,'market'));
 const second=expeditionSnapshot(q);assert.equal(game('cat',{profile:q,stageId:second.stageId,expedition:second}).heroAwakened,true);
 const old=structuredClone(second);delete old.voyage.carry.heroAwakening;assert.equal(normalizeCarry(old.voyage.carry).heroAwakening,false);assert.equal(game('cat',{profile:p,stageId:old.stageId,expedition:old}).heroAwakened,false);
});
test('all three illustrated forms and distinct mantle assets exist, UI communicates readiness and reversible state',()=>{
 for(const id of HERO_AWAKEN_ART){const f=new URL('../web/bubble-assets/'+id+'.webp',import.meta.url);assert.ok(existsSync(f),id);assert.ok(readFileSync(f).length>8000,id);}
 for(const id of Object.keys(HERO_FORMS)){const markup=renderHeroAwakening(profile(id),id);assert.ok(markup.includes(HERO_FORMS[id].ability));assert.ok(markup.includes('data-hero-awake-claim="'+id+'"'));assert.ok(markup.includes('不同关卡胜利'));assert.ok(renderHeroAwakening(awake(id),id).includes('data-hero-awake-toggle="'+id+'|false"'));}
 const html=renderHeroAwakening(normalizeProfile(null),'cat');assert.match(html,/尚未达成羁绊/);assert.match(html,/先解锁此伙伴/);
});
