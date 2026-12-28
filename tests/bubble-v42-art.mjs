import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {asset,uiAsset,CARD_ART,battleTextures} from '../web/bubble-assets-plan.mjs';
import {V42_ASSET_ALIASES,V42_UI_ONLY_ART} from '../web/bubble-art-safe.mjs';
import {VOYAGE_NODES} from '../web/bubble-voyage.mjs';
import {BESTIARY,CHAPTERS} from '../web/bubble-chapters.mjs';
import {ENEMY_BODY_RECTS} from '../web/bubble-enemy-art.mjs';
function artBuffer(url){return fs.readFileSync(new URL('../web/'+url.replace(/^\.\//,''),import.meta.url));}
function dimensionsAndAlphaWebP(buf){
 assert.equal(buf.toString('ascii',0,4),'RIFF');
 assert.equal(buf.toString('ascii',8,12),'WEBP');
 assert.equal(buf.toString('ascii',12,16),'VP8X');
 return {alpha:(buf[20]&16)!==0,width:buf.readUIntLE(24,3)+1,height:buf.readUIntLE(27,3)+1};
}
test('all renamed V42 assets resolve to their actual separate transparent WebP cutouts',()=>{
 assert.equal(Object.keys(V42_ASSET_ALIASES).length,53);
 assert.equal(Object.keys(V42_UI_ONLY_ART).length,6);
 for(const [id,file] of Object.entries({...V42_ASSET_ALIASES,...V42_UI_ONLY_ART})){
  const path='./bubble-assets/'+file+'.webp';
  assert.equal(uiAsset(id),path,id);
  const b=artBuffer(path),d=dimensionsAndAlphaWebP(b);
  assert.ok(d.alpha,id);assert.equal(d.width,d.height,id);assert.ok([128,192,320].includes(d.width),id);assert.ok(b.length<100000,id);
 }
});
test('all card, route and boss artwork resolves to raster illustrations, preserving semantic game IDs',()=>{
 for(const id of [...CARD_ART,...Object.values(VOYAGE_NODES).map(x=>x.art),...CHAPTERS.map(x=>x.bossArt),...Object.values(BESTIARY).map(x=>x.art)]){
  assert.match(uiAsset(id),/\.webp$/);assert.ok(artBuffer(uiAsset(id)).length>1000,id);
 }
});
test('the six sprite-sheet body rectangles still reference original textures, not resized UI art',()=>{
 assert.deepEqual(Object.keys(V42_UI_ONLY_ART).sort(),Object.keys(ENEMY_BODY_RECTS).sort());
 for(const id of Object.keys(ENEMY_BODY_RECTS)){
  assert.equal(asset(id),'./bubble-assets/'+id+'.webp');
  assert.notEqual(asset(id),uiAsset(id));assert.ok(artBuffer(asset(id)).length>1000);
 }
 assert.match(asset('guard-shell'),/\.svg$/);
 assert.ok(battleTextures('1-1').includes('guard-shell'));
});
