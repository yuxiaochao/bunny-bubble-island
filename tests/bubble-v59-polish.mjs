import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {cardGracePose,drawCardGrace,drawFusionPulse} from '../web/bubble-v59-battle-fx.mjs';
import {captureMenuScroll,restoreMenuScroll} from '../web/bubble-menu-stability.mjs';
import {renderEquipment,renderEquipmentDetail} from '../web/bubble-equipment.mjs';
import {normalizeProfile} from '../web/bubble-progress.mjs';
test('post-card protection draws only for the real grace timer and follows the clamped avatar location',()=>{
 const p={x:10,y:20,cardGrace:.8,guard:1};assert.deepEqual(cardGracePose(p,2,{x:33,y:44},true),{x:33,y:44,fade:1,phase:0,progress:1});
 assert.equal(cardGracePose({...p,cardGrace:.08},2).fade,.5);assert.equal(cardGracePose({...p,cardGrace:0},2).fade,0);assert.equal(p.guard,1);
 let calls=[];const fx=new Proxy({}, {get:(_,k)=>(...a)=>{calls.push([k,...a]);return fx}});drawCardGrace(fx,p,2,{x:33,y:44},false);assert.ok(calls.some(c=>c[0]==='strokeEllipse'&&c[1]===33));assert.equal(calls.filter(c=>c[0]==='fillTriangle').length,10);calls=[];drawCardGrace(fx,{...p,cardGrace:0},2);assert.equal(calls.length,0);
});
test('same-view refresh restores focused control and nested horizontal scroll without scrolling it into view',()=>{
 let focused=false;const oldButton={id:'',attributes:[{name:'data-equipment-set',value:'thunder'}]},oldInner={scrollTop:82,scrollLeft:17};
 const old={scrollTop:4,ownerDocument:{activeElement:oldButton},contains:()=>true,querySelector:q=>q==='.gear-scroll'?oldInner:null};
 const newInner={scrollTop:0,scrollLeft:0},button={disabled:false,getAttribute:k=>k==='data-equipment-set'?'thunder':null,focus:o=>{assert.equal(o.preventScroll,true);focused=true}};
 const fresh={scrollTop:0,querySelector:q=>q==='.gear-scroll'?newInner:null,querySelectorAll:()=>[button]};restoreMenuScroll(fresh,captureMenuScroll(old));assert.ok(focused);assert.equal(fresh.scrollTop,4);assert.equal(newInner.scrollTop,82);assert.equal(newInner.scrollLeft,17);
});
test('workshop opens item details; only worn items provide explicit remove action',()=>{
 const p=normalizeProfile({stageClears:['1-1'],equipment:{owned:['frost-helmet'],slots:{helmet:'frost-helmet'},starter:true}});
 const html=renderEquipment(p,{tab:'gear',selectedSet:'frost'});assert.match(html,/data-equipment-set="frost" aria-pressed="true"/);assert.doesNotMatch(html,/data-equipment-unequip=/);assert.equal((html.match(/data-equipment-slot=/g)||[]).length,6);assert.match(renderEquipmentDetail(p,{type:"item",id:"frost-helmet"}),/data-equipment-unequip="helmet"/);assert.doesNotMatch(renderEquipmentDetail(p,{type:"item",id:"frost-boots"}),/data-equipment-unequip=/);
});
test('V59 visual layer, reveal state and result portrait are connected without game model changes',()=>{
 const src=fs.readFileSync(new URL('../web/bubble.mjs',import.meta.url),'utf8'),index=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8');assert.match(index,/bubble-v59-polish\.css/);assert.match(src,/setAttribute\('aria-busy','false'\)/);assert.match(src,/result-hero-copy/);assert.match(src,/drawCardGrace\(fx,p,g\.t,fit,low\)/);assert.match(src,/time-urgent/);
});

test('fusion battle echo is restrained ground-level sparkles, distinct from the full-screen fusion theater',()=>{
 const calls=[];const fx=new Proxy({}, {get:(_,k)=>(...a)=>{calls.push([k,...a]);return fx}});
 drawFusionPulse(fx,{x:45,y:75,kind:'gold',ttl:.7,max:1.4},true);
 assert.ok(calls.some(c=>c[0]==='strokeEllipse'&&c[1]===45&&c[2]===85));
 assert.equal(calls.filter(c=>c[0]==='fillTriangle').length,10);
});
