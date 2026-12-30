import test from 'node:test';import assert from 'node:assert/strict';
import {normalizeControls,loadControls,saveControls,beginStick,updateStick,stickDisplay,renderScale,renderEffects,enqueueEffect,makeHudCache} from '../dist/bubble-controls.mjs';
import {createGame,advance,addEnemy,resizeField,DT} from '../dist/bubble-model.mjs';
import {playRoute} from './helpers/route-sim.mjs';
test('touch stick dead zone, normalized diagonal, follow-origin and quick reversal',()=>{
 const s=beginStick(7,100,100);updateStick(s,103,102,40,4);assert.equal(s.dx,0);assert.equal(s.dy,0);updateStick(s,300,100,40,4);assert.equal(s.x,260);assert.equal(s.dx,1);assert.equal(s.dy,0);updateStick(s,245,100,40,4);assert.ok(s.dx<0);updateStick(s,200,55,40,4);assert.ok(Math.abs(Math.hypot(s.dx,s.dy)-1)<1e-8);assert.ok(s.dx<0&&s.dy<0);
 const before={...s};updateStick(s,NaN,50);assert.deepEqual(s,before);
 const shown=stickDisplay(s,{left:0,right:320,top:0,bottom:430},{left:0,top:0},36);assert.ok(shown.left>=36&&shown.left<=284&&shown.top>=36&&shown.top<=394);
});
test('settings independent of saves, defaults and malformed data safe, economy changes pixels not game rules',()=>{
 const m=new Map([['bubble-island.profile.v2','old-save']]),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.deepEqual(loadControls(storage),{dashSide:'left',quality:'auto',haptics:false});saveControls({dashSide:'left',quality:'economy',haptics:true},storage);assert.deepEqual(loadControls(storage),{dashSide:'left',quality:'economy',haptics:true});assert.equal(m.get('bubble-island.profile.v2'),'old-save');saveControls({dashSide:'right',quality:'economy',haptics:true},storage);assert.deepEqual(loadControls(storage),{dashSide:'right',quality:'economy',haptics:true});m.delete('bubble-island.controls.v2');m.set('bubble-island.controls.v1',JSON.stringify({dashSide:'right',quality:'economy',haptics:true}));assert.deepEqual(loadControls(storage),{dashSide:'left',quality:'economy',haptics:true});assert.ok(m.has('bubble-island.controls.v2'));assert.deepEqual(normalizeControls({dashSide:'???',quality:5,haptics:'yes'}),{dashSide:'left',quality:'auto',haptics:false});assert.ok(renderScale(3,360,'economy')<renderScale(3,360,'auto'));assert.equal(renderScale(1,320,'auto'),1);
});
test('HUD segments only update when data changes; critical effect survives saturated budget',()=>{
 const h=makeHudCache();assert.equal(h.changed('hp','5/5'),true);assert.equal(h.changed('hp','5/5'),false);assert.equal(h.changed('xp','3'),true);assert.equal(h.changed('hp','5/5'),false);h.clear();assert.equal(h.changed('hp','5/5'),true);
 const effects=Array.from({length:100},(_,i)=>({type:'hit',i}));assert.equal(enqueueEffect(effects,{type:'cast'}),false);assert.ok(enqueueEffect(effects,{type:'fusion-prism'}));assert.equal(effects.length,100);assert.ok(renderEffects(effects,'economy').some(e=>e.type==='fusion-prism'));assert.equal(renderEffects(effects,'auto').length,100);assert.ok(renderEffects(effects,'economy').length<100);assert.ok(renderEffects(effects,'auto',true).length<=13);
});
test('real hit event is weapon-specific, guard block distinct, field resize preserves airborne origin',()=>{
 const g=createGame(2,false,{stageId:'1-1',bubble:'star',hero:'bear'});g.nextSpawn=g.nextShot=Infinity;const e=addEnemy(g,100,100,'mint');g.bubbles.push({id:77,weapon:'star',damage:1,x:e.x,y:e.y,vx:0,vy:0,r:5,life:.4,bounces:0,hit:[],kind:'normal',gen:0,canSplit:false,canChain:false,pierce:0,dead:false});advance(g);assert.ok(g.events.includes('impact:star'));const p=g.player;addEnemy(g,p.x,p.y,'mint');advance(g);assert.ok(g.events.includes('guard-block'));assert.equal(p.guard,0);assert.equal(p.hp,p.maxHP);
 const w=createGame(3,false,{stageId:'2-1'}),jumper=addEnemy(w,90,120,'hopper');jumper.jumpStartY=110;jumper.ty=240;const old=w.height;resizeField(w,800);assert.ok(Math.abs(jumper.jumpStartY-110*800/old)<1e-8);assert.ok(Math.abs(jumper.ty-240*800/old)<1e-8);
});
test('multi-seed late-game stress: all professions × five weapons, 90% or near sustained clear; idle starter loses',()=>{
 let win=0,total=0;for(const seed of [7,19])for(const hero of ['hero','bear','cat'])for(const bubble of ['star','crystal','giant','ice','rainbow']){const g=playRoute({stageId:'3-3',bubble,hero,path:null,seed});total++;if(g.status==='won')win++;assert.ok(g.enemies.length<=55);assert.ok(g.bubbles.length<=76);assert.ok(g.stars.length<=120);assert.ok(g.effects.length<=100);}
 assert.ok(win>=24,`active wins ${win}/${total}`);for(const seed of [7,19])for(const bubble of ['star','crystal','giant','ice','rainbow'])assert.equal(playRoute({stageId:'1-1',bubble,path:null,seed,active:false}).status,'lost');
});
