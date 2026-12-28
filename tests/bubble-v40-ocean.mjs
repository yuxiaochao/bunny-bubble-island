import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {expeditionMap} from '../dist/bubble-route-map.mjs';
import {beginExpedition} from '../dist/bubble-expedition.mjs';
import {voyageAvailable} from '../dist/bubble-voyage.mjs';

const all=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'];
const nodes=html=>[...html.matchAll(/<button class="ocean-island-v40[^>]+data-trip="([1234])"([^>]*)>(.*?)<\/button>/gs)].map(m=>({id:Number(m[1]),disabled:/\bdisabled\b/.test(m[2]),label:m[2],body:m[3]}));
test('V40 four-stage bear harbor has real floating islands, separate progress, and exactly one nonduplicate set of voyage metrics',()=>{
 const p=normalizeProfile({stageClears:all.slice(0,4),unlocked:{hero:['bear']},selected:{hero:'bear'},expeditions:{wins:2,wildWins:5,trips:7}});
 const html=expeditionMap(p),islands=nodes(html);
 assert.equal(islands.length,4);assert.match(html,/v16-bear\.webp/);assert.match(html,/主线通关 4\/12/);assert.match(html,/守护者/);
 assert.deepEqual(islands.map(i=>i.disabled),[false,true,true,true]);
 for(let i=0;i<4;i++){
  const node=islands[i];assert.ok(node.body.includes('ui-v40-island-'+(i+1)+'.webp'));
  assert.match(node.body,/ocean-land-v40.*?ocean-island-name.*?ocean-island-meta/s);
  assert.match(node.body,new RegExp(['3/3','1/3','0/3','0/3'][i]));
  assert.ok(!/angry-boss|mush-monarch|ice-dragon|cart-isle-disc/.test(node.body),'no boss circular art in map');
 }
 assert.match(html,/果冻乐园 3\/3 关，可出发/);assert.match(html,/蘑菇王国 1\/3 关，尚未解锁/);assert.match(html,/冰雪山谷 0\/3 关，尚未解锁/);
 const head=html.slice(0,html.indexOf('</header>'));assert.ok(!/garden-crown|ui-v40-crown/.test(head));
 assert.equal((html.match(/<small>全胜<\/small>/g)||[]).length,1);
 assert.equal((html.match(/<small>秘径胜场<\/small>/g)||[]).length,1);
 assert.equal((html.match(/<small>旅程<\/small>/g)||[]).length,1);
 assert.match(html,/<b>2<\/b><small>全胜/);assert.match(html,/<b>5<\/b><small>秘径胜场/);assert.match(html,/<b>7<\/b><small>旅程/);
});
test('V40 harbor disabled states still exactly obey voyageAvailable through all campaign progress; active route bypass unchanged',()=>{
 for(let n=0;n<=12;n++){
  const p=normalizeProfile({stageClears:all.slice(0,n)}),islands=nodes(expeditionMap(p));
  assert.deepEqual(islands.map(i=>!i.disabled),[1,2,3,4].map(i=>voyageAvailable(p,i)));
 }
 const p=normalizeProfile({stageClears:all.slice(0,4)});
 assert.ok(beginExpedition(p,1,'ocean-test','v3'));const html=expeditionMap(p);
 assert.ok(!html.includes('harbor-panel-v40'));assert.match(html,/voyage-panel/);assert.match(html,/data-encounter/);
});
test('V40 256px transparent WebP island assets are committed-sized; responsive ocean CSS is isolated',()=>{
 for(let n=1;n<=4;n++){const path=new URL('../dist/bubble-assets/ui-v40-island-'+n+'.webp',import.meta.url),buf=readFileSync(path);
  assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');assert.equal(buf.toString('ascii',12,16),'VP8X');assert.ok(buf[20]&16,'WebP alpha flag');
  assert.equal(buf.readUIntLE(24,3)+1,256);assert.equal(buf.readUIntLE(27,3)+1,256);assert.ok(statSync(path).size<45_000);
 }
 const css=readFileSync(new URL('../dist/bubble-v40-ocean.css',import.meta.url),'utf8');
 assert.match(css,/max-width:350px/);assert.match(css,/max-height:620px/);assert.match(css,/ocean-island-name/);
 assert.match(css,/ocean-island-v40\.locked/);assert.match(css,/ocean-record-v40/);
});
