import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {updateProps} from '../web/bubble-mushrooms.mjs';
import {winterMotion,winterProps} from '../web/bubble-winter.mjs';
import {terrainTextureIds,terrainPoseTexture,terrainChestKey,terrainHeroPose,terrainPadPose,terrainOpenChests,isTerrainEffect,drawTerrainFeedback,TERRAIN_SFX} from '../web/bubble-terrain-feedback.mjs';
const emit=(g,type,x,y,kind,ttl)=>(g.effects.push({type,x,y,kind,ttl,max:ttl}),undefined);
function make(kind){
 return {hero:'hero',stage:{chapter:kind==='campfire'||kind==='rink'?3:2},t:3,player:{x:100,y:100,moving:true,dx:1,dy:0,hp:3,maxHP:5,dash:0,inv:0,face:1},props:[{id:'prop1',kind,x:100,y:100,r:30,readyAt:0,progress:0,used:false,expires:999}],effects:[],events:[],stats:{pads:0,fountains:0,heals:0,treasures:0,rinks:0,campfires:0},treasurePending:0};
}
test('all terrain pose textures exist and are alpha WebP; stage-scoped preloading is bounded',()=>{
 for(const hero of ['hero','bear','cat'])for(const pose of ['spring','heal','ice']){
  const p=new URL('../web/bubble-assets/'+terrainPoseTexture(hero,pose)+'.webp',import.meta.url);const b=fs.readFileSync(p);
  assert.equal(b.toString('ascii',12,16),'VP8X');assert.ok(b[20]&16);assert.ok(b.length<50000);
 }
 for(const id of [terrainChestKey({chapter:1}),terrainChestKey({chapter:3})]){
  const b=fs.readFileSync(new URL('../web/bubble-assets/'+id+'.webp',import.meta.url));assert.ok(b[20]&16);
 }
 assert.deepEqual(terrainTextureIds('2-1','bear'),['terrain-v43-bear-spring','terrain-v43-bear-heal','terrain-v43-chest-open']);
 assert.deepEqual(terrainTextureIds('3-2','cat'),['terrain-v43-cat-ice','terrain-v43-cat-heal','terrain-v43-frostchest-open']);
 assert.deepEqual(terrainTextureIds('2-1','hero',true),[]);
});
test('real mushroom pad triggers existing event, compresses prop and lifts render only',()=>{
 const g=make('pad');updateProps(g,.02,emit);assert.deepEqual(g.events,['pad-used']);const effect=g.effects[0];assert.equal(effect.type,'terrain-pad');assert.equal(g.stats.pads,1);
 effect.ttl=effect.max*.83;const snapshot=JSON.stringify(g),pad=terrainPadPose(g,g.props[0]);assert.ok(pad.sy<1&&pad.sx>1&&pad.dy>0);
 effect.ttl=effect.max*.5;const before=JSON.stringify(g),p=terrainHeroPose(g);assert.equal(p.key,'terrain-v43-hero-spring');assert.ok(p.dy<-20&&p.shadow<1);
 const low=terrainHeroPose(g,{reduced:true});assert.ok(Math.abs(low.dy)<Math.abs(p.dy));assert.equal(low.rotation,0);assert.equal(JSON.stringify(g),before);
 effect.ttl=0;g.t+=.58;assert.equal(terrainHeroPose(g),null);assert.equal(terrainPadPose(g,g.props[0]),null);
});
test('real healing fountain and campfire grant existing healing and happy reaction without double HP change',()=>{
 for(const kind of ['fountain','campfire']){
  const g=make(kind);g.hero='bear';g.props[0].progress=.54;
  if(kind==='fountain')updateProps(g,.04,emit);else winterProps(g,.12,emit);
  assert.equal(g.player.hp,4);assert.deepEqual(g.events,[kind==='fountain'?'fountain-used':'campfire-used']);
  const snapshot=JSON.stringify(g),p=terrainHeroPose(g);assert.equal(p.key,'terrain-v43-bear-heal');
  for(let i=0;i<10;i++)terrainHeroPose(g);assert.equal(JSON.stringify(g),snapshot);
 }
});
test('real ice entry creates cautious pose, moving fragments derive actual drift, hurt overrides art',()=>{
 const g=make('rink');g.hero='cat';winterMotion(g,1,0,.02);assert.equal(g.player.onRink,true);assert.deepEqual(g.events,['rink-enter']);
 g.player.iceVX=.8;const ice=terrainHeroPose(g);assert.equal(ice.key,'terrain-v43-cat-ice');assert.ok(ice.speed>.1);
 g.player.hurt=.2;assert.equal(terrainHeroPose(g).key,null);g.player.hurt=0;g.player.onRink=false;assert.equal(terrainHeroPose(g),null);
});
test('real collected chest removes prop but keeps render-only open-lid chest, then fade out',()=>{
 const g=make('chest');updateProps(g,.02,emit);assert.equal(g.props.length,0);assert.equal(g.treasurePending,1);assert.deepEqual(g.events,['chest-used']);
 const before=JSON.stringify(g),open=terrainOpenChests(g)[0];assert.equal(open.key,'terrain-v43-chest-open');assert.ok(open.alpha>0&&open.y<100);
 assert.equal(JSON.stringify(g),before);g.stage.chapter=3;assert.equal(terrainOpenChests(g)[0].key,'terrain-v43-frostchest-open');
 g.effects[0].ttl=.02;assert.ok(terrainOpenChests(g)[0].alpha<.2);g.effects[0].ttl=0;assert.deepEqual(terrainOpenChests(g),[]);
});
test('bounded Phaser primitive feedback draws without mutating the simulation and economy uses fewer marks',()=>{
 const g=make('pad');updateProps(g,.02,emit);emit(g,'terrain-fountain',100,100,'ice',.8);emit(g,'terrain-chest',100,100,'gold',.8);
 g.player.onRink=true;g.player.iceVX=.9;const before=JSON.stringify(g);let calls=0;
 const fx={};for(const method of ['lineStyle','strokeEllipse','fillStyle','fillTriangle','fillCircle','lineBetween'])fx[method]=(...args)=>{assert.ok(args.every(Number.isFinite));calls++;return fx;};
 assert.equal(drawTerrainFeedback(fx,g),3);const normal=calls;calls=0;assert.equal(drawTerrainFeedback(fx,g,{reduced:true}),3);assert.ok(calls<normal);
 assert.equal(JSON.stringify(g),before);assert.equal(isTerrainEffect({type:'terrain-pad'}),true);assert.equal(isTerrainEffect('frost'),false);
 for(const event of ['pad-used','fountain-used','campfire-used','chest-used','rink-enter'])assert.ok(TERRAIN_SFX[event].length);
});
