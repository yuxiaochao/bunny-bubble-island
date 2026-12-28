import test from 'node:test';
import assert from 'node:assert/strict';
import {ENEMY_BODY_RECTS,ENEMY_BODY_FRAME,enemyBodyFrame,damageBadgePosition} from '../dist/bubble-enemy-art.mjs';
import fs from 'node:fs';
test('V37 audited frames exclude previous adjacent sprite fragments and register idempotently',()=>{
 const dims={'angry-mint':[340,320],'angry-plum':[338,340],'angry-spitter':[322,340],'angry-elite':[326,340],'angry-charger':[340,333],'mush-witch':[340,319]};
 const starts={'angry-mint':311,'angry-plum':294,'angry-spitter':300,'angry-elite':297,'angry-charger':309};
 for(const [key,[w,h]] of Object.entries(dims)){
  let add=0,registered=false,rect=null;const tex={source:[{width:w,height:h}],has:n=>registered,add:(n,src,...r)=>{assert.equal(n,ENEMY_BODY_FRAME);assert.equal(src,0);add++;registered=true;rect=r;return {name:n}}};
  const textures={exists:k=>k===key,get:()=>tex};
  assert.equal(enemyBodyFrame(textures,key),ENEMY_BODY_FRAME);assert.equal(enemyBodyFrame(textures,key),ENEMY_BODY_FRAME);assert.equal(add,1);assert.deepEqual(rect,ENEMY_BODY_RECTS[key]);if(key in starts)assert.ok(rect[1]+rect[3]<starts[key]);else assert.ok(rect[0]+rect[2]<336);
 }
 assert.equal(enemyBodyFrame({exists:()=>false},'angry-mint'),undefined);assert.equal(enemyBodyFrame({exists:()=>true,get:()=>({has:()=>false,source:[{width:50,height:50}]})},'angry-mint'),undefined);
 assert.equal(enemyBodyFrame(null,'ice-dragon'),undefined);
});
test('V37 damage badge stays above player and within mobile arena',()=>{
 for(const [width,height] of [[320,450],[390,620],[430,720]]){
  const box={left:8,top:95,width,height};const p={x:180,y:300};const pos=damageBadgePosition(p,box,{left:0,top:0},360,560);
  assert.equal(pos.x,8+180/360*width);assert.ok(pos.y<95+300/560*height-25);
  const edge=damageBadgePosition({x:0,y:0},box,{left:0,top:0},360,560);assert.ok(edge.x>=39);assert.ok(edge.y>=112);
 }
});
test('V37 home toolbar has a shared row and resets inherited relative offsets',()=>{
 const css=fs.readFileSync(new URL('../dist/bubble.css',import.meta.url),'utf8');assert.match(css,/\.home-v26 \.home-top\{display:grid;grid-template-columns:minmax\(0,1fr\) auto/);assert.match(css,/\.home-v26 \.home-settings,\.home-v26 \.home-music\{position:relative!important;inset:auto!important;top:auto!important;left:auto!important/);assert.match(css,/\.home-v26 \.home-cloud\{[^}]+height:var\(--top-control\)/);
});
