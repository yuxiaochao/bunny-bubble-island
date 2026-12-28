import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,addEnemy,choose,resizeField,DT} from '../dist/bubble-model.mjs';
import {normalizeVoyageEquipment,captureCarry} from '../dist/bubble-voyage.mjs';
import {normalizeProfile,finishRun,saveProfile,readProfile} from '../dist/bubble-progress.mjs';
import {beginExpedition,pickEncounter,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {majorEffect,renderEffects} from '../dist/bubble-controls.mjs';
const slots=['helmet','armor','boots','cape','wings','focus'];
function gear(set,parts=['helmet','focus'],job=null){return {owned:parts.map(x=>set+'-'+x),slots:Object.fromEntries(parts.map(x=>[x,set+'-'+x])),jobs:job?[job]:[],job};}
const make=(equipment,bubble='star',extra={})=>createGame(117,false,{stageId:'1-1',hero:'hero',bubble,equipment,...extra});
function silence(g){g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g;}
function collision(g,e,{weapon='star',damage=1,life=1,pierce=0}={}){
 const b={id:g.id++,weapon,damage,originX:e.x,originY:e.y,x:e.x,y:e.y,vx:1,vy:0,r:7,life,bounces:0,hit:[],kind:'normal',gen:0,canSplit:false,canChain:false,pierce,dead:false};
 g.bubbles.push(b);advance(g);return b;
}
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
test('V43 no fitted gear preserves combat and standardized trials/duels ignore equipment/job',()=>{
 const a=make(undefined),b=make({owned:[],slots:{}});for(let i=0;i<700;i++){for(const g of [a,b]){if(g.status==='choice')choose(g,g.choices[0]);else advance(g,{x:Math.sin(i*.03),y:Math.cos(i*.03),dash:i===60});}}
 for(const k of ['player','enemies','bubbles','stars','effects','events','stats','saved','status'])assert.deepEqual(a[k],b[k],k);
 for(const mode of [{masteryTier:1},{masteryTier:3},{duel:true}]){
  const plain=make(undefined,'star',mode),geared=make(gear('thunder',slots,'thunder'),'star',mode);
  assert.deepEqual(geared.player,plain.player);assert.deepEqual(geared.equipmentBuild,plain.equipmentBuild);assert.deepEqual(geared.equipmentSnapshot,plain.equipmentSnapshot);
  advance(plain,{x:1,dash:true});advance(geared,{x:1,dash:true});assert.deepEqual(geared.player,plain.player);assert.equal(geared.stats.equipmentThunder,0);
 }
});
test('V43 frost pulse really slows nearby enemies; giant splash can proc without a direct hit',()=>{
 const frost=silence(make(gear('frost'))),plain=silence(make(undefined));
 for(const g of [frost,plain]){const target=addEnemy(g,150,150,'mint'),near=addEnemy(g,211,150,'plum');collision(g,target);assert.equal(target.hp,1);assert.equal(near.hp,near.max);assert.ok(g===frost?near.slow>1:near.slow===0);}
 assert.equal(frost.stats.equipmentFrost,1);assert.ok(frost.events.includes('gear-frost'));assert.ok(frost.effects.some(e=>e.type==='gear-frost'));assert.equal(plain.stats.equipmentFrost,0);
 const splash=silence(make(gear('frost'),'giant')),center=addEnemy(splash,150,150,'plum'),near=addEnemy(splash,210,150,'plum');collision(splash,center,{weapon:'giant',damage:3,life:.001});
 assert.equal(splash.stats.equipmentFrost,1);assert.ok(near.slow>0);assert.ok(splash.events.includes('gear-frost'));
});
test('V43 thunder real secondary chain has valid endpoints and respects shared cooldown',()=>{
 const g=silence(make(gear('thunder'),'crystal')),target=addEnemy(g,100,100,'mint'),near=addEnemy(g,155,135,'plum'),far=addEnemy(g,220,135,'plum'),b=collision(g,target,{weapon:'crystal',damage:2,pierce:2});
 assert.ok(b.gearProc);assert.equal(g.stats.equipmentThunder,1);assert.equal(near.hp,near.max-1);assert.equal(far.hp,far.max-1);assert.equal(g.saved,1);
 const links=g.effects.filter(e=>e.type==='gear-thunder');assert.equal(links.length,2);assert.ok(links.every(e=>Number.isFinite(e.fromX)&&Number.isFinite(e.fromY)));assert.equal(links[0].fromX,target.x);assert.equal(links[0].fromY,target.y);assert.ok(majorEffect(links[0]));assert.ok(renderEffects(g.effects,'economy',true).includes(links[0]));
 const y=links[0].fromY;resizeField(g,g.height*1.1);assert.ok(links[0].fromY>y);const next=addEnemy(g,130,130,'mint');collision(g,next,{weapon:'crystal',damage:2});assert.equal(g.stats.equipmentThunder,1);assert.equal(g.saved,2);
});
test('V43 single armor shield, gear dash cooldown and career effects run through actual model actions',()=>{
 const g=silence(make(gear('frost',['armor','boots','helmet','focus'],'frost')));
 assert.equal(g.player.guard,1);addEnemy(g,g.player.x+10,g.player.y,'plum');const near=addEnemy(g,g.player.x+31,g.player.y,'plum'),hp=g.player.hp;advance(g);
 assert.equal(g.player.guard,0);assert.equal(g.player.hp,hp);assert.equal(g.stats.damage,0);assert.ok(near.frozen>0);
 g.player.inv=0;advance(g);assert.equal(g.player.guard,0);g.player.dashCD=0;g.player.inv=0;advance(g,{x:1,dash:true});assert.equal(g.player.dashCD,6*.92);assert.ok(g.stats.equipmentFrost>=2);
 const t=silence(make(gear('thunder',[],'thunder'))),victim=addEnemy(t,t.player.x+45,t.player.y,'plum');advance(t,{x:1,dash:true});assert.equal(victim.hp,victim.max-1);assert.ok(t.events.includes('gear-thunder'));assert.ok(t.player.inv>0);
});
test('V43 voyage locks real first-battle kit, persists on reload and never replenishes armor opening shield across legs',()=>{
 let p=normalizeProfile({stageClears:['1-1']});assert.ok(beginExpedition(p,1,'gear-voyage',true));assert.ok(pickEncounter(p,'market'));
 const first=expeditionSnapshot(p),frost=gear('frost',['armor','helmet','focus'],'frost'),g=createGame(41,false,{stageId:first.stageId,expedition:first,hero:'hero',bubble:'ice',equipment:frost});
 assert.equal(g.equipmentBuild.job,'frost');assert.equal(g.player.guard,1);frost.slots.helmet=null;frost.job=null;assert.equal(g.equipmentBuild.slots.helmet,'frost-helmet');g.player.guard=0;g.status='won';g.bossCleared=true;
 assert.equal(captureCarry(g).equipment.slots.helmet,'frost-helmet');p=finishRun(p,g).profile;const s=memory();saveProfile(p,s);p=readProfile(s);assert.ok(pickEncounter(p,'market'));
 const next=expeditionSnapshot(p),ng=createGame(42,false,{stageId:next.stageId,expedition:next,hero:'bear',bubble:'crystal',equipment:gear('thunder',slots,'thunder')});assert.equal(ng.hero,'hero');assert.equal(ng.weapon,'ice');assert.equal(ng.equipmentBuild.job,'frost');assert.equal(ng.player.guard,0);
 const old=structuredClone(p);delete old.expedition.voyage.carry.equipment;const oldSnap=expeditionSnapshot(normalizeProfile(old)),og=createGame(43,false,{stageId:oldSnap.stageId,expedition:oldSnap,equipment:gear('thunder',slots,'thunder')});assert.equal(og.equipmentBuild.sets.thunder,0);assert.deepEqual(oldSnap.voyage.carry.equipment,normalizeVoyageEquipment(null));assert.equal(og.player.guard,0);
});
