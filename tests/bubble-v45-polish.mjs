import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ImagePool} from '../web/bubble-loading.mjs';
import {ART_PREVIEWS,RESEARCH_VARIANTS} from '../web/bubble-art-preview.mjs';
import {researchArtwork,artworkPreview,researchWarmPlan,decorateMenuArtwork} from '../web/bubble-menu-art.mjs';
import {FACILITIES,RESEARCH} from '../web/bubble-research.mjs';
import {uiAsset} from '../web/bubble-assets-plan.mjs';
import {terrainCue,drawTerrainCue} from '../web/bubble-ground-fx.mjs';
import {speciesStride,enemyMotionPose} from '../web/bubble-enemy-motion.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
test('V45 background warm traffic leaves slots for newly visible menu artwork and raises an in-flight request priority',async()=>{
 const requests=[],pending=new Map();
 const pool=new ImagePool({concurrency:3,backgroundConcurrency:1,timeout:500,makeImage:()=>({complete:false,naturalWidth:32,fetchPriority:'',set src(v){if(v){requests.push(v);pending.set(v,this);}},decode:async()=>{}})});
 const a=pool.request('background1',-1),b=pool.request('background2',-1),c=pool.request('background3',-1);assert.deepEqual(requests,['background1']);
 const menu=pool.request('menu-visible',5);assert.deepEqual(requests,['background1','menu-visible']);assert.equal(pending.get('menu-visible').fetchPriority,'high');
 assert.equal(pool.request('background1',5),a);assert.equal(pending.get('background1').fetchPriority,'high');assert.deepEqual(requests,['background1','menu-visible','background2']);
 pending.get('menu-visible').complete=true;pending.get('menu-visible').onload();await tick();assert.ok(pool.has('menu-visible'));assert.equal(requests.length,3);
 for(const key of ['background1','background2']){pending.get(key).complete=true;pending.get(key).onload();await tick();}
 assert.equal(requests.at(-1),'background3');pending.get('background3').complete=true;pending.get('background3').onload();await Promise.all([a,b,c,menu]);assert.equal(pool.backgroundActive,0);assert.equal(pool.active,0);
});
test('V45 research variants use same semantic artwork, retain original and substantially reduce bytes; critical previews are actual WebP',()=>{
 let original=0,optimised=0;
 for(const [source,variant] of Object.entries(RESEARCH_VARIANTS)){
  const a=fs.statSync(new URL('../web/bubble-assets/'+source,import.meta.url)).size,b=fs.statSync(new URL('../web/bubble-assets/'+variant,import.meta.url)).size;original+=a;optimised+=b;assert.ok(b<a);assert.equal(artworkPreview('./bubble-assets/'+variant),ART_PREVIEWS[source]);
 }
 assert.ok(optimised/original<.55);assert.ok(Object.keys(RESEARCH_VARIANTS).length>=12);
 for(const id of ['ui-v41-back','star','voyage-seed','bubble',...FACILITIES.map(f=>f.art),...Object.values(RESEARCH).map(r=>r.art)]){
  const url=researchArtwork(uiAsset(id)),data=artworkPreview(url);assert.ok(data,id);const bytes=Buffer.from(data.split(',')[1],'base64');assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
test('V45 first active research facility and selected card are warmed before other groups',()=>{
 const p=researchWarmPlan(FACILITIES,RESEARCH,{facility:'greenhouse',id:'rainbow'},'bounce');
 assert.ok(p.core.includes('facility-greenhouse'));assert.ok(p.core.includes('rainbow'));assert.ok(p.core.includes('wide'));assert.ok(!p.core.includes('orbit'));assert.ok(p.other.includes('orbit'));
});
test('V45 real icon preview survives failure and is cleared on actual load without redraw',()=>{
 const attrs={},style={setProperty:(k,v)=>attrs[k]=v,removeProperty:k=>delete attrs[k]},node={dataset:{},style,complete:false,naturalWidth:0,getAttribute:()=>uiAsset('bounce'),addEventListener:(ev,fn)=>{node[ev]=fn}};
 const root={querySelectorAll:()=>[node]};decorateMenuArtwork(root);assert.equal(node.dataset.artPreview,'pending');assert.match(attrs['--art-preview'],/data:image\/webp;base64/);
 decorateMenuArtwork(root);node.complete=true;node.naturalWidth=298;node.load();assert.equal(attrs['--art-preview'],undefined);assert.equal(node.dataset.artPreview,undefined);
});
test('V45 friendly terrain cue uses fixed radius, clear cooldown and bounded progress; no model mutation',()=>{
 const o={kind:'fountain',x:100,y:50,r:26,used:false,readyAt:0,progress:.2},snapshot=JSON.stringify(o);const a=terrainCue(o,12),b=terrainCue({...o,progress:.5},12);assert.equal(a.radius,b.radius);assert.ok(a.progress<b.progress&&b.progress<=1);assert.equal(terrainCue({...o,readyAt:20},12).cool,true);
 const calls=[],proxy=new Proxy({}, {get(_,name){return(...args)=>{calls.push([name,...args]);return proxy;}}});drawTerrainCue(proxy,o,12);assert.ok(calls.filter(c=>c[0]==='arc').every(c=>c[3]===a.radius||c[3]===a.radius+4));assert.equal(JSON.stringify(o),snapshot);
});
test('V45 locomotion reveals weight/family without moving hitboxes and respects reduced motion',()=>{
 for(const k of ['plum','peach','spitter','splitter','sporeling','protector','ice-wisp','ice-armor','ice-flurry'])assert.ok(speciesStride(k,1.75));
 assert.notDeepEqual(speciesStride('plum',1.75),speciesStride('spitter',1.75));
 const e={kind:'ice-wisp',state:'chase',x:20,y:30,r:19,hp:3,phase:0},g={t:2},snapshot=JSON.stringify(e);assert.ok(enemyMotionPose(e,g,{moving:true}).lift>0);assert.equal(enemyMotionPose(e,g,{moving:true},true).lift,0);assert.equal(JSON.stringify(e),snapshot);
});
