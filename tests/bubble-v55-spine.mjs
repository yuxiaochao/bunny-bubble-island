import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {spineBearSupported,spineBearSkinNames,spineBearPose} from '../web/bubble-spine-bear.mjs';
import {spinePortraitLayers} from '../web/bubble-spine-portrait.mjs';
import {fittedPortrait} from '../web/fitted-portrait.mjs';
const slots=['helmet','armor','boots','cape','wings','focus'],sets=['frost','thunder','star','guardian'];
const source=JSON.parse(fs.readFileSync(new URL('../web/bubble-assets/spine-bear-v56/bear.json',import.meta.url)));
test('Spine rollout selects only genuinely authored bear gear; other characters and unsupported sets retain complete existing renderer',()=>{
 assert.ok(spineBearSupported('bear',{}));assert.ok(!spineBearSupported('hero',{}));assert.ok(!spineBearSupported('cat',{}));
 for(const s of sets){let kit=Object.fromEntries(slots.map(k=>[k,s+'-'+k]));assert.equal(spineBearSupported('bear',kit),true);}
 for(const s of sets)for(const k of slots)assert.ok(source.skins.some(a=>a.name===s+'-'+k));
});
test('all 15625 compatible equipment combinations have existing skins and matching preview layers',()=>{
 const atlasPaths=new Set();for(let i=0;i<15625;i++){let n=i,kit={};for(const k of slots){let v=n%5;n=Math.floor(n/5);if(v)kit[k]=sets[v-1]+'-'+k;}assert.ok(spineBearSupported('bear',kit));for(const name of spineBearSkinNames(kit))assert.ok(source.skins.some(s=>s.name===name),name);for(const a of ['idle','happy','hurt']){const p=spinePortraitLayers('bear',kit,a);assert.ok(p.find(x=>x.slot==='head'));assert.ok(p.find(x=>x.slot==='body'));assert.equal(p.some(x=>x.slot==='helmet'),!!kit.helmet);assert.equal(p.some(x=>x.slot==='focus'),!!kit.focus);for(const x of p)atlasPaths.add(x.frame[0]);}if(i%101===0)assert.match(fittedPortrait('bear',kit),/spine-bear-v56/);}assert.ok([...atlasPaths].every(x=>fs.existsSync(new URL('../web/bubble-assets/'+x,import.meta.url))));
});
test('crowns are 119 vertex head-weighted mesh attachments; torso and both arms use one skin',()=>{
 for(const s of sets){const c=source.skins.find(x=>x.name===s+'-helmet').attachments.helmet.helmet;assert.equal(c.type,'mesh');assert.equal(c.uvs.length/2,119);assert.equal(source.slots.find(x=>x.name==='helmet').bone,'head');assert.ok(c.triangles.length>400);const m=source.skins.find(x=>x.name===s+'-armor').attachments.body.body;assert.ok(m.uvs.length/2>=550)}
 assert.ok(!source.slots.some(x=>x.name==='arm-L'||x.name==='arm-R'));assert.ok(source.slots.findIndex(x=>x.name==='weapon')<source.slots.findIndex(x=>x.name==='front-R'));
});
test('pose follows actual gameplay state and never uses elapsed wall clock',()=>{const g={t:.5,player:{moving:false,hurt:0,cast:0,dash:0}};assert.equal(spineBearPose(g).action,'idle');g.player.moving=true;g.player.motion=.3;assert.equal(spineBearPose(g).action,'run');g.player.cast=.2;assert.equal(spineBearPose(g).action,'run-cast');assert.equal(spineBearPose(g,{terrain:{type:'spring',progress:.5}}).action,'spring');g.player.hurt=.7;assert.equal(spineBearPose(g).action,'hurt');g.status='won';assert.equal(spineBearPose(g,{outcome:true}).action,'happy')});
