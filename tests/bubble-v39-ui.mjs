import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderHome} from '../dist/bubble-ui.mjs';
import {normalizeProfile} from '../dist/bubble-progress.mjs';
test('V39 home illustration assets use three distinct self-hosted compressed raster images',()=>{
 const p=normalizeProfile({stageClears:['1-1']});const h=renderHome(p,true);
 for(const [id,icon] of [['garden','garden'],['expedition','voyage'],['practice','practice']]){
  const match=h.match(new RegExp('data-action="'+id+'"[^>]*>.*?home-v39-'+icon+'\\.webp'));
  assert.ok(match,id);
  const file=fs.readFileSync(new URL('../dist/bubble-assets/home-v39-'+icon+'.webp',import.meta.url));
  assert.equal(file.toString('ascii',0,4),'RIFF');
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert.ok(file.length<40000);
 }
 assert.match(h,/home-adventure/);assert.match(h,/home-dock/);assert.match(h,/版本 V\d+/);
});
test('V39 animated interface honors small viewport and motion preferences',()=>{
 const css=fs.readFileSync(new URL('../dist/bubble.css',import.meta.url),'utf8');
 assert.match(css,/\.home-v39 \.home-destination>img\{[^}]+65px/);
 assert.match(css,/@media\(max-width:359px\),\(max-height:660px\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\s*\.home-v39 \*/);
 assert.match(css,/\.economy \.home-v39/);
});
