import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advance,addEnemy} from '../dist/bubble-model.mjs';
import {EQUIPMENT_SETS,EQUIPMENT_ITEMS,EQUIPMENT_SLOTS,normalizeEquipment,equipmentEffects,claimStarterEquipment,selectEquipmentHunt,equipItem,chooseSpecialization,settleEquipment,renderEquipment,renderEquipmentDetail,drawEquipmentEffect} from '../web/bubble-equipment.mjs';
import {normalizeVoyageEquipment,captureCarry} from '../dist/bubble-voyage.mjs';
import {homePortrait} from '../dist/bubble-assets-plan.mjs';
import {majorEffect} from '../dist/bubble-controls.mjs';
const slots=EQUIPMENT_SLOTS.map(s=>s.id);
const kit=(set,parts=slots,job=null)=>({owned:parts.map(s=>set+'-'+s),slots:Object.fromEntries(parts.map(s=>[s,set+'-'+s])),starter:true,hunt:set,jobs:job?[job]:[],job});
const game=(equipment,bubble='star',extra={})=>{const g=createGame(203,false,{stageId:'1-1',hero:'hero',bubble,equipment,...extra});g.nextSpawn=g.nextWave=g.nextEvent=g.nextShot=g.bossNext=Infinity;g.eliteSchedule=[];return g;};
const hit=(g,e,weapon=g.weapon,damage=1)=>{const b={id:g.id++,weapon,damage,originX:e.x,originY:e.y,x:e.x,y:e.y,vx:0,vy:0,r:7,life:1,bounces:0,hit:[],kind:'normal',gen:0,canSplit:false,canChain:false,pierce:0,dead:false};g.bubbles.push(b);advance(g);return b;};
test('V46 legacy two-set save migrates without resetting job, tracked set, items, or fitted pieces',()=>{
 const legacy=kit('thunder',['helmet','focus'],'thunder'),n=normalizeEquipment({equipment:legacy}).equipment;
 assert.deepEqual(n.owned,legacy.owned);assert.equal(n.job,'thunder');assert.equal(n.slots.focus,'thunder-focus');assert.equal(n.victories.star,0);assert.equal(n.victories.guardian,0);
 assert.deepEqual(equipmentEffects({equipment:n}).sets,{frost:0,thunder:2,star:0,guardian:0});
 assert.equal(Object.keys(EQUIPMENT_ITEMS).length,24);
 assert.equal(Object.keys(EQUIPMENT_SETS).length,4);
});
test('V46 star focus charges every third successful shot; charged hit adds real damage and no double rescue',()=>{
 const g=game(kit('star',['helmet','focus']),'star'),e=addEnemy(g,80,120,'plum');assert.equal(e.hp,5);
 hit(g,e);assert.equal(g.equipmentProc.starCharge,1);hit(g,e);assert.equal(g.equipmentProc.starCharge,2);const n=hit(g,e);
 assert.equal(e.hp,1);assert.equal(g.equipmentProc.starCharge,0);assert.equal(g.stats.equipmentStar,1);assert.ok(n.gearProc);assert.ok(g.events.includes('gear-star'));assert.ok(g.effects.some(e=>e.type==='gear-star'&&majorEffect(e)));
 hit(g,e);assert.equal(e.hp,0);assert.equal(g.saved,1);
 const unaligned=game(kit('star',['helmet','focus']),'ice'),a=addEnemy(unaligned,80,120,'plum');hit(unaligned,a,'ice');hit(unaligned,a,'ice');assert.equal(unaligned.equipmentProc.starCharge,2);assert.equal(unaligned.stats.equipmentStar,0);
});
test('V46 full star job primes charge while dashing, explodes other targets once, and leaves protected enemies untouched',()=>{
 const g=game(kit('star',slots,'star'),'star'),p=g.player;
 advance(g,{x:1,dash:true});assert.equal(g.equipmentProc.starCharge,2);assert.ok(g.effects.some(e=>e.type==='gear-star-charge'));
 const e=addEnemy(g,p.x+80,p.y-90,'plum'),near=addEnemy(g,e.x+25,e.y,'plum'),protectedEnemy=addEnemy(g,e.x+34,e.y+7,'plum');protectedEnemy.protectedUntil=99;
 hit(g,e);assert.equal(e.hp,2);assert.equal(near.hp,near.max-1);assert.equal(protectedEnemy.hp,protectedEnemy.max);assert.equal(g.stats.equipmentStar,1);
});
test('V46 guardian restores a single shield only on an active dash and break retaliates, then cooldown prevents immediate recharge',()=>{
 const g=game(kit('guardian',slots,'guardian'),'giant'),p=g.player;
 assert.equal(p.guard,1);const near=addEnemy(g,p.x+10,p.y,'plum'),far=addEnemy(g,p.x+60,p.y,'plum'),hp=p.hp;
 advance(g);assert.equal(p.guard,0);assert.equal(p.hp,hp);assert.equal(near.hp,near.max-2);assert.equal(far.hp,far.max-2);assert.ok(far.frozen>0);assert.equal(g.stats.equipmentGuardian,1);
 g.enemies=[];g.t=2;p.inv=0;p.dashCD=0;advance(g,{x:1,dash:true});assert.equal(p.guard,1);assert.ok(g.equipmentProc.guardianAt>g.t);
 p.guard=0;p.dashCD=0;p.dash=0;p.inv=0;advance(g,{x:1,dash:true});assert.equal(p.guard,0);
 g.t=g.equipmentProc.guardianAt+.1;p.dashCD=0;p.dash=0;p.inv=0;advance(g,{x:1,dash:true});assert.equal(p.guard,1);
});
test('V46 guardian job without armor can actively obtain and retaliate with a shield; standardized trials never receive either new build',()=>{
 const g=game(kit('guardian',[],'guardian'));advance(g,{dash:true,x:1});assert.equal(g.player.guard,1);
 g.player.inv=0;const e=addEnemy(g,g.player.x+9,g.player.y,'plum');advance(g);assert.equal(g.player.guard,0);assert.ok(e.hp<e.max);
 for(const set of ['star','guardian'])for(const mode of [{masteryTier:1},{duel:true}]){
  const p=game(kit(set,slots,set),'star',mode);assert.equal(p.equipmentBuild.sets[set],0);assert.equal(p.equipmentBuild.job,null);assert.equal(p.player.guard,0);
  advance(p,{x:1,dash:true});assert.equal(p.player.guard,0);assert.equal(p.stats.equipmentGuardian,0);assert.equal(p.stats.equipmentStar,0);
 }
});
test('V46 targeted gear drops are one unique item per successful run with unlockable career and no currency spend',()=>{
 let p=claimStarterEquipment({stars:20},'guardian').profile;assert.equal(p.equipment.owned.length,2);assert.equal(p.stars,20);assert.equal(claimStarterEquipment(p,'star').ok,false);
 const g=game(p.equipment);g.status='won';g.bossCleared=true;let r=settleEquipment(p,g);assert.equal(r.items[0],'guardian-armor');assert.deepEqual(r.jobs,['guardian']);assert.equal(chooseSpecialization(p,'guardian').ok,true);
 p=selectEquipmentHunt(p,'star').profile;r=settleEquipment(p,g);assert.equal(r.items[0],'star-armor');assert.equal(p.stars,20);
 assert.equal(new Set(p.equipment.owned).size,p.equipment.owned.length);assert.equal(equipItem(p,'star-focus').ok,false);
 assert.equal(captureCarry(g).equipment.slots.helmet,'guardian-helmet');assert.equal(normalizeVoyageEquipment(g.equipmentSnapshot).hunt,'frost');
});
test('V46 four playstyle tabs, all six ghosted empty slot illustrations and complete modular full-set wardrobe',()=>{
 const p={selected:{hero:'cat'}};const empty=renderEquipment(p,{selectedSet:'star'});assert.equal((empty.match(/data-equipment-set=/g)||[]).length,4);assert.equal((empty.match(/gear-slot-empty-art/g)||[]).length,6);assert.match(empty,/gear-star-helmet.webp/);assert.match(empty,/data-equipment-bonus="star"/);assert.match(renderEquipmentDetail(p,{type:"set",id:"star"}),/连续命中蓄能/);
 for(const set of ['star','guardian'])for(const hero of ['hero','bear','cat']){
  const p={selected:{hero},equipment:kit(set,slots,set)};const markup=renderEquipment(p,{tab:'jobs'});assert.match(markup,new RegExp('data-fitted-portrait="'+set+'-armor-body"'));const wardrobe=renderEquipment(p);assert.match(wardrobe,new RegExp('data-fitted-art="'+set+'-helmet"'));assert.match(wardrobe,new RegExp('data-fitted-art="'+set+'-armor-body"'));assert.match(wardrobe,/data-fitted-art="head-idle"/);assert.equal(homePortrait(p),'job-'+set+'-'+hero);assert.doesNotMatch(markup,/data-action="hero-awakening"/);
 }
 const fx=new Proxy({},{get:()=>()=>fx});for(const type of ['gear-star','gear-guardian'])assert.equal(drawEquipmentEffect(fx,{type,x:40,y:40,ttl:.4,max:.8}),true);
});
