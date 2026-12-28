import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {asset} from '../dist/bubble-assets-plan.mjs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {campaignMap,expeditionMap} from '../dist/bubble-route-map.mjs';
import {loadingView} from '../dist/bubble-loading.mjs';
const read=path=>fs.readFileSync(new URL('../dist/'+path,import.meta.url));
test('all menu header back controls retain accessible navigation and illustrated arrow',()=>{
 const src=read('bubble.mjs').toString()+read('bubble-route-map.mjs').toString();
 const buttons=[...src.matchAll(/<button class="shop-back"[^>]+>(.*?)<\/button>/g)];
 assert.ok(buttons.length>=12);
 for(const b of buttons){assert.match(b[0],/data-action="[^"]+"/);assert.match(b[0],/aria-label="返回(?:关卡)?"/);assert.match(b[1],/art\('ui-v41-back'\)/);}
 const p=normalizeProfile({stageClears:['1-1']});
 for(const h of [campaignMap(p),expeditionMap(p)])assert.match(h,/class="shop-back"[^>]*>\s*<img src="\.\/bubble-assets\/ui-v41-back.webp"/);
 assert.equal(read(asset('ui-v41-back')).toString('ascii',8,12),'WEBP');
});
test('loading failure return and bottom route controls preserve destination and label',()=>{
 const h=loadingView({name:'春日花园',error:true,asset});
 assert.match(h,/data-action="load-back"[^>]*><img src="\.\/bubble-assets\/ui-v41-back.webp"[^>]*><span>返回<\/span>/);
 assert.match(h,/data-action="load-retry"/);
 const map=campaignMap(normalizeProfile({}));
 assert.match(map,/class="secondary back-action" data-action="home">.*<span>返回乐园<\/span>/);
 const ocean=expeditionMap(normalizeProfile({stageClears:['1-1']}));
 assert.match(ocean,/class="secondary back-action" data-action="map">.*<span>返回主线关卡<\/span>/);
});
test('back control has touch target, compact sizing, focus and reduced motion',()=>{
 const css=read('bubble.css').toString();assert.match(css,/\.shop-head \.shop-back\{\s*display:grid;place-items:center;flex:0 0 43px/);assert.match(css,/\.shop-head \.shop-back\{width:36px;height:36px/);assert.match(css,/\.shop-head \.shop-back:focus-visible/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.shop-head \.shop-back/);
});
