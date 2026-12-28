import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {asset,homeAssets} from '../dist/bubble-assets-plan.mjs';
import {renderHome} from '../dist/bubble-ui.mjs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
const read=path=>fs.readFileSync(new URL('../dist/'+path,import.meta.url));
test('V40 hand-painted achievements preserve six stable logical IDs and render valid self-hosted WebP',()=>{
 const pairs={'garden-crown':'crown','garden-seed':'flower','garden-windmill':'windmill','garden-pond':'fountain','garden-tree':'tree','garden-island':'tower'};
 for(const [logical,name] of Object.entries(pairs)){const path=asset(logical);assert.equal(path,'./bubble-assets/ui-v40-'+name+'.webp');const buf=read(path);assert.equal(buf.toString('ascii',0,4),'RIFF');assert.equal(buf.toString('ascii',8,12),'WEBP');assert.ok(buf.length<60000);}
});
test('V40 homepage represents marked settings, music and start arrows with illustrated assets; advanced profile retained',()=>{
 const p=normalizeProfile({stars:821,stageClears:['1-1','1-2','1-3','2-1'],unlocked:{hero:['bear'],bubble:['giant']},selected:{hero:'bear',bubble:'giant'}});
 const h=renderHome(p,true);assert.match(h,/ui-v40-settings.webp/);assert.match(h,/ui-v40-music.webp/);assert.match(h,/ui-v40-play.webp/);assert.doesNotMatch(h,/home-play-triangle/);
 assert.match(h,/821 颗星星/);assert.match(h,/2-2 · 迷雾菇沼/);assert.match(h,/版本 V\d+/);assert.match(h,/4\/9/);
 for(const id of ['ui-v40-settings','ui-v40-music','ui-v40-cloud','ui-v40-play']){assert.ok(homeAssets(p).includes(id));assert.ok(read(asset(id)).length>0);}
});
test('V40 garden renders one achievement list, with highlighted next goal and preserved status',()=>{
 const source=read('bubble.mjs').toString(),line=source.split('\n').find(s=>s.includes('else if(v===\'garden\')'));
 assert.ok(line.includes('garden-v40-goals'));assert.ok(line.includes('garden-task-next'));assert.ok(line.includes('nextGoal(profile)?.id'));assert.ok(line.includes('data-ornament='));
 assert.ok(!line.includes('${goalCard(profile)}'));assert.ok(line.includes('garden-task-status'));
 assert.match(source,/class="cloud-sync-flag"/);assert.match(source,/b.dataset.state=cloud.status/);
});
test('V40 distinguishes the commission board and secret-path record from the crown',()=>{
 const route=read('bubble-route-map.mjs').toString(),game=read('bubble.mjs').toString();
 assert.match(route,/art\('ui-v40-secret'\).*wildWins/);
 assert.match(game,/commission-link">\$\{art\('ui-v40-commission'\)/);
 for(const id of ['ui-v40-commission','ui-v40-secret'])assert.equal(read(asset(id)).toString('ascii',8,12),'WEBP');
});
