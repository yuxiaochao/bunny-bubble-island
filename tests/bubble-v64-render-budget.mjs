import test from 'node:test';
import assert from 'node:assert/strict';
import {denseBattle,battleRenderEffects} from '../dist/bubble-v64-render-budget.mjs';
const e=(type,id,x=0,y=0)=>({type,id,x,y,kind:'ice',ttl:.3,max:.6});
test('sparse effects preserve the identical collection; dense effect budget protects critical events',()=>{
 const critical=['coral-tide','coral-threat','gear-star','hero-awakening','terrain-fountain','guard-break','boss-phase','deflect','fusion-prism'].map((t,i)=>e(t,i));
 const minor=Array.from({length:60},(_,i)=>e('hit',i,4,18));
 const list=[...critical,...minor];
 assert.equal(battleRenderEffects(list,false),list);
 const result=battleRenderEffects(list,true);
 for(const item of critical)assert.ok(result.includes(item),item.type);
 assert.ok(result.includes(minor.at(-1)));assert.equal(result.length,critical.length+1);
 assert.equal(denseBattle({enemies:Array(32),bubbles:[],effects:[]}),true);
});
