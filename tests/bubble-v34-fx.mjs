import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GROUND_TEXTURES,iceStamp,dangerStyle,drawDangerOverlay,drawChargeLane,drawIceBurst} from '../web/bubble-ground-fx.mjs';
test('ice stamp stays fixed in world coordinates and fades at the end of its lifetime',()=>{
 const z={x:141,y:236,r:38,life:2.0};
 const first=iceStamp(z),later=iceStamp({...z,life:.2});
 assert.equal(first.rotation,later.rotation);assert.equal(first.key,later.key);assert.ok(later.alpha<first.alpha);
 assert.equal(iceStamp({...z,life:-1}).alpha,0);
 assert.equal(iceStamp(z,true).key,'ice-track-aurora');assert.equal(first.diameter,z.r*2.08);
});
test('warning texture uses accurate damage diameter and continuously counts down until impact',()=>{
 for(const kind of ['goo','freeze','boss','trial','spore','elite','hop']){
  const h={kind,x:100,y:100,r:40,age:0,warn:1,life:1.45,used:false};
  assert.equal(dangerStyle(h).diameter,80);
  assert.equal(dangerStyle(h).progress,0);
  assert.equal(dangerStyle({...h,age:.5}).progress,.5);
  assert.equal(dangerStyle({...h,age:1,used:true}).progress,1);
  assert.equal(dangerStyle({...h,age:1.45,used:true}).fade,0);
 }
 assert.ok(Math.abs(dangerStyle({kind:'hop',r:30,age:0,warn:.39,life:.84}).progress-.72/1.11)<1e-6);
});
test('all original effect textures are packaged and render functions stay bounded in low quality',()=>{
 for(const id of GROUND_TEXTURES){const svg=readFileSync(new URL('../web/bubble-assets/'+id+'.svg',import.meta.url),'utf8');assert.match(svg,/<svg[^>]+width="256"/);}
 const calls=[];const recorder=new Proxy({}, {get:(_,method)=>(...args)=>{calls.push([method,args]);return recorder;}});
 const h={kind:'boss',x:100,y:120,r:40,age:.75,warn:1,life:1.45,used:false};
 drawDangerOverlay(recorder,h,undefined,true);assert.ok(calls.length<36);assert.ok(calls.some(c=>c[0]==='arc'));
 assert.ok(calls.filter(c=>c[0]==='strokeCircle').every(c=>c[1][2]<=h.r));
 drawChargeLane(recorder,40,60,160,130,16,.7);
 drawIceBurst(recorder,90,120,30,.8,true);
 assert.ok(calls.every(c=>c[1].flat().filter(v=>typeof v==='number').every(Number.isFinite)));
});
