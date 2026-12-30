import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {EQUIPMENT_ITEMS,EQUIPMENT_ART,EQUIPMENT_SLOTS,normalizeEquipment,claimStarterEquipment,selectEquipmentHunt,equipItem,unequipItem,chooseSpecialization,equipmentEffects,settleEquipment,initEquipment,onEquipmentHit,onEquipmentDash,onEquipmentGuard,equipmentAppearance,equipmentTextureIds,renderEquipment,renderEquipmentDetail,renderEquipmentRewards,drawEquipmentEffect,drawEquipmentProjectile,drawEquipment,clearEquipment} from '../web/bubble-equipment.mjs';
const profile=set=>({stars:3,selected:{hero:'hero'},equipment:{starter:true,owned:Object.values(EQUIPMENT_ITEMS).filter(i=>i.set===set).map(i=>i.id),slots:Object.fromEntries(EQUIPMENT_SLOTS.map(({id})=>[id,set+'-'+id])),jobs:[set],job:set,hunt:set}});
const enemy=(id,x,y,extra={})=>({id,x,y,r:5,kind:'mint',hp:10,slow:0,frozen:0,...extra});
const game=(extra={})=>({campaign:true,duel:false,mastery:false,practice:false,stageId:'1-1',player:{x:0,y:0,guard:0,dashCD:6},enemies:[],effects:[],events:[],stats:{},t:1,weapon:'ice',cards:[],...extra});
const emit=(g,type,x,y,kind,ttl)=>{const e={type,x,y,kind,ttl,max:ttl};g.effects.push(e);return e};
const magicHit=(g,e)=>{e.hp--;onEquipmentHit(g,e,{weapon:'ice'},{emit,magicHit});};
test('old save, malformed slots, duplicates and unknown careers normalize safely',()=>{
 const p={equipment:{owned:['frost-helmet','frost-helmet','foo'],slots:{helmet:'frost-helmet',armor:'thunder-armor',cape:'frost-helmet'},jobs:['thunder','foo'],job:'foo',hunt:'foo',victories:{frost:-9,thunder:1e50}}};const n=normalizeEquipment(p).equipment;
 assert.deepEqual(n.owned,['frost-helmet']);assert.equal(n.slots.helmet,'frost-helmet');assert.equal(n.slots.armor,null);assert.equal(n.slots.cape,null);assert.equal(n.job,null);assert.equal(n.hunt,'frost');assert.equal(n.victories.thunder,999);assert.equal(equipmentEffects({}).dashMultiplier,1);assert.equal(equipmentEffects({}).frost.pulse,false);
});
test('starter grants one free two-piece set and cannot be farmed',()=>{
 const base={stars:14},r=claimStarterEquipment(base,'frost');assert.equal(r.ok,true);assert.equal(r.profile.stars,14);assert.equal(base.equipment,undefined);assert.equal(equipmentEffects(r.profile).sets.frost,2);assert.equal(equipmentEffects(r.profile).frost.pulse,true);assert.equal(claimStarterEquipment(r.profile,'thunder').ok,false);assert.equal(equipItem(r.profile,'thunder-focus').ok,false);assert.equal(chooseSpecialization(r.profile,'frost').ok,false);
});
test('targeted gear rewards and career choice never duplicate items',()=>{
 let p=claimStarterEquipment({},'thunder').profile,g=game({status:'won',bossCleared:true});initEquipment(g,p);
 const r=settleEquipment(p,g,{firstClear:true});assert.equal(r.items.length,1);assert.equal(r.jobs[0],'thunder');assert.equal(r.source,'boss');assert.equal(p.equipment.owned.length,3);assert.equal(chooseSpecialization(p,'thunder').ok,true);
 p=selectEquipmentHunt(p,'frost').profile;for(let i=0;i<24;i++)settleEquipment(p,g,{firstClear:true});assert.equal(p.equipment.owned.length,24);assert.equal(new Set(p.equipment.owned).size,24);assert.equal(settleEquipment(p,g).items.length,0);
});
test('elite chest rewards one item after real play, not idle/quit; boss keeps first-clear two items without stacking',()=>{
 const p=claimStarterEquipment({},'frost').profile;
 let g=game({status:'lost',t:42,hasMoved:false,stats:{elites:2},saved:8});assert.equal(settleEquipment(p,g).items.length,0);
 g.hasMoved=true;g.t=14;assert.equal(settleEquipment(p,g).items.length,0);
 g.t=42;const a=settleEquipment(p,g);assert.equal(a.items.length,1);assert.equal(a.source,'elite');
 g.status='won';g.bossCleared=true;const b=settleEquipment(p,g,{firstClear:true});assert.equal(b.items.length,1);assert.equal(b.source,'boss');
});
test('other sustained loss earns one item and practice/duel/standardized trials ignore permanent combat boosts',()=>{
 const p=profile('frost'),r=game({status:'lost',t:15,saved:100,hasMoved:false});assert.equal(settleEquipment(p,r).items.length,0);r.hasMoved=true;r.t=80;assert.equal(settleEquipment(p,r).items.length,1);
 r.practice=true;assert.equal(settleEquipment(p,r).items.length,0);
 for(const k of ['duel','mastery']){const g=game({[k]:true});initEquipment(g,p);assert.equal(g.equipmentBuild.sets.frost,0);assert.equal(g.player.guard,0);}
 const g=game();initEquipment(g,p,{carried:true});assert.equal(g.player.guard,0);
});
test('frost slows a crowd, full set shatters neighbors but skips boss/ward/protected targets and nested procs',()=>{
 const g=game({enemies:[enemy(1,12,12,{slow:1}),enemy(2,14,18),enemy(3,20,20,{kind:'boss'}),enemy(4,25,25,{protectedUntil:4}),enemy(5,200,200)]});initEquipment(g,profile('frost'));
 const b={weapon:'ice'};onEquipmentHit(g,g.enemies[0],b,{emit,magicHit});
 assert.ok(g.enemies[1].slow>0&&g.enemies[1].frozen>0);assert.equal(g.enemies[1].hp,8);assert.equal(g.enemies[2].slow,0);assert.equal(g.enemies[3].slow,0);assert.equal(g.enemies[4].slow,0);assert.equal(g.stats.equipmentFrost,1);assert.ok(g.events.includes('gear-frost'));
 const t=g.equipmentProc.frostAt;onEquipmentHit(g,g.enemies[0],{weapon:'ice'},{emit,magicHit});assert.equal(g.stats.equipmentFrost,1);g.t=t+1;onEquipmentHit(g,g.enemies[0],b,{emit,magicHit});assert.equal(g.stats.equipmentFrost,1);
});
test('thunder/zap targets differ from frost, protected targets never hit, discarded effect cannot modify old endpoint',()=>{
 const g=game({weapon:'crystal',enemies:[enemy(1,3,3),enemy(2,10,12),enemy(3,12,16),enemy(4,18,21,{shield:true}),enemy(5,40,11),enemy(6,300,300)]});initEquipment(g,profile('thunder'));onEquipmentHit(g,g.enemies[0],{weapon:'crystal'},{emit,magicHit});
 assert.equal(g.enemies[0].hp,10);assert.equal(g.enemies[1].hp,9);assert.equal(g.enemies[2].hp,9);assert.equal(g.enemies[3].hp,10);assert.equal(g.enemies[5].hp,10);assert.equal(g.stats.equipmentThunder,1);assert.ok(g.events.includes('gear-thunder'));assert.equal(g.effects[0].fromX,3);assert.equal(g.player.windTime,.75);
 g.t=20;const old=g.effects.at(-1),x=old.fromX;onEquipmentHit(g,g.enemies[0],{weapon:'crystal'},{emit:()=>null,magicHit});assert.equal(old.fromX,x);
});
test('dash, guard and changeable careers use immutable snapshot; thunder dash has a small invulnerability bonus',()=>{
 let p=profile('frost'),g=game({enemies:[enemy(1,20,5)]});initEquipment(g,p);assert.equal(g.player.guard,1);onEquipmentDash(g,{emit,magicHit});assert.ok(Math.abs(g.player.dashCD-5.52)<1e-9);assert.ok(g.enemies[0].slow>0);
 p=unequipItem(p,'armor').profile;p=chooseSpecialization(p,null).profile;assert.equal(g.equipmentBuild.startGuard,true);assert.equal(g.equipmentBuild.job,'frost');
 const t=game({enemies:[enemy(1,20,5)]});initEquipment(t,profile('thunder'));onEquipmentDash(t,{emit,magicHit});assert.equal(t.enemies[0].hp,9);assert.equal(t.enemies[0].slow,0);assert.equal(t.player.inv,.42);assert.equal(t.player.windTime,.75);t.player.guard=0;onEquipmentGuard(t,{emit,magicHit});assert.equal(t.player.guard,0);assert.equal(t.enemies[0].hp,8);
 assert.equal(chooseSpecialization(chooseSpecialization(profile('thunder'),null).profile,'thunder').ok,true);
});
test('mixed set counts, local images, UI and reward indicators',()=>{
 const p=profile('thunder');p.equipment.owned.push('frost-helmet');const q=equipItem(p,'frost-helmet').profile;assert.deepEqual(equipmentEffects(q).sets,{frost:1,thunder:5,star:0,guardian:0});const look=equipmentAppearance(q);assert.equal(look.layers.length,6);assert.equal(look.layers.find(l=>l.slot==='helmet').key,'gear-frost-tiara');assert.equal(equipmentTextureIds(q).length,6);
 let markup=renderEquipment(q);assert.match(markup,/装备工坊/);assert.match(markup,/data-equipment-slot="helmet"/);assert.doesNotMatch(markup,/data-equipment-unequip=/);assert.match(renderEquipmentDetail(q,{type:"item",id:"frost-helmet"}),/data-equipment-unequip="helmet"/);assert.match(renderEquipmentDetail(q,{type:"item",id:"thunder-helmet"}),/data-equipment-equip="thunder-helmet"/);markup=renderEquipment(q,{tab:'jobs'});assert.match(markup,/冰霜法师/);assert.match(markup,/雷霆术士/);assert.doesNotMatch(markup,/data-action="hero-awakening"/);assert.match(renderEquipmentRewards({items:['frost-helmet'],jobs:['frost'],source:'elite'}),/精英宝箱/);
});
test('all 40 original equipment and job images have local files',()=>{assert.equal(EQUIPMENT_ART.length,40);for(const key of EQUIPMENT_ART)assert.ok(existsSync(new URL('../web/bubble-assets/'+key+'.webp',import.meta.url))||existsSync(new URL('../dist/bubble-assets/'+key+'.webp',import.meta.url)),key);});
test('dedicated ice and thunder FX; projectile trails leave physical collisions unchanged',()=>{
 const calls=[],fx=new Proxy({},{get:(o,k)=>function(...args){calls.push(k);return fx}});const e={type:'gear-frost',x:5,y:10,ttl:.2,max:.4};
 assert.equal(drawEquipmentEffect(fx,e),true);assert.equal(drawEquipmentEffect(fx,{...e,type:'gear-thunder',fromX:0,fromY:0}),true);assert.equal(drawEquipmentEffect(fx,{...e,type:'ordinary'}),false);
 const b={x:15,y:20,vx:120,vy:40,r:8,weapon:'ice'},copy=JSON.stringify(b),g=game();initEquipment(g,profile('frost'));assert.equal(drawEquipmentProjectile(fx,g,b),true);assert.equal(JSON.stringify(b),copy);calls.length=0;initEquipment(g,profile('thunder'));assert.equal(drawEquipmentProjectile(fx,g,b),true);assert.ok(calls.includes('strokePoints'));initEquipment(g,{});assert.equal(drawEquipmentProjectile(fx,g,b),false);
});
test('moving layers reuse six sprites and clear when returning to menus',()=>{
 const images=[];function sprite(key){const s={texture:{key},visible:false};for(const fn of ['setPosition','setDepth','setFlipX','setAlpha','setRotation'])s[fn]=function(){return s};s.setTexture=k=>{s.texture.key=k;return s};s.setVisible=a=>{s.visible=a;return s};return s;}
 const graphics=new Proxy({},{get:(o,k)=>function(){return graphics}}),scene={hero:{y:13},add:{image:(x,y,k)=>{const s=sprite(k);images.push(s);return s},graphics:()=>graphics},textures:{exists:()=>true},sized:()=>{}};
 const g=game();initEquipment(g,profile('frost'));g.player.face=1;drawEquipment(scene,g);assert.equal(images.length,6);assert.ok(images.every(s=>s.visible));g.t++;g.player.face=-1;drawEquipment(scene,g);assert.equal(images.length,6);clearEquipment(scene);assert.ok(images.every(s=>!s.visible));
});

test('all career portraits stay independent; each fitted hero retains exact equipment slots',()=>{
 for(const hero of ['hero','bear','cat']){
  const p=profile('thunder');p.selected.hero=hero;const job=renderEquipment(p,{tab:'jobs'});
  for(const set of ['frost','thunder','star','guardian']){const screen=renderEquipment(p,{tab:'jobs',selectedSet:set});assert.match(screen,new RegExp('data-fitted-portrait="'+set+'-armor-body"'));assert.equal((screen.match(/data-equipment-set=/g)||[]).length,4);}assert.match(job,/data-fitted-portrait="thunder-armor-body"/);assert.doesNotMatch(job,/job-side-wings/);
  const full=renderEquipment(p),mixed=renderEquipment(unequipItem(p,'helmet').profile);
  const count=hero==='bear'?9:10; // V55 combines body and arms and both legs, with real grip layers.
  assert.match(full,/data-fitted-art="head-idle"/);assert.match(full,/data-fitted-art="thunder-helmet"/);assert.match(full,/data-fitted-art="thunder-armor-body"/);assert.equal((full.match(/data-fitted-wear=/g)||[]).length,count);
  assert.match(mixed,/data-fitted-art="head-idle"/);assert.doesNotMatch(mixed,/data-fitted-wear="helmet"/);assert.equal((mixed.match(/data-fitted-wear=/g)||[]).length,count-1);
  if(hero!=='bear')assert.match(full,/data-fitted-wear="tail"/);

 }
 assert.ok(equipmentAppearance(profile('frost')).layers.find(l=>l.slot==='helmet').y<=-43);
});

