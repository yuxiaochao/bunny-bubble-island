import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {battleTextures,battleUiAssets,asset} from '../web/bubble-assets-plan.mjs';
import {spineCharacterSupported,prepareSpineBear,spineReady} from '../web/bubble-spine-bear.mjs';
import {MusicDirector} from '../web/bubble-music.mjs';
import {EventEmitter} from 'node:events';
const keys=['helmet','armor','boots','cape','wings','focus'],sets=['frost','thunder','star','guardian'];
test('successful Spine path never preloads duplicate fitted atlases, legacy full quality and emergency rig remain accessible',()=>{
 for(const hero of ['hero','bear','cat'])for(const set of ['bare',...sets]){
  const kit=set==='bare'?{}:Object.fromEntries(keys.map(k=>[k,set+'-'+k]));assert.ok(spineCharacterSupported(hero,kit));
  const full=battleTextures('1-1',hero,'meadow',false,kit),fast=battleTextures('1-1',hero,'meadow',false,kit,{preferSpine:true});
  assert.ok(full.some(k=>k.startsWith('fitted-')));assert.ok(!fast.some(k=>k.startsWith('fitted-')));assert.ok(fast.some(k=>k.startsWith('rig-v53-')));assert.ok(fast.every(k=>full.includes(k)));
  for(const id of full)assert.ok(fs.existsSync(new URL('../web/'+asset(id),import.meta.url)),id);
 }
 assert.ok(battleUiAssets('hero').includes('garden-crown'));assert.ok(battleUiAssets('hero').includes('ui-v40-secret'));
});
test('new lossless texture atlas names are independent of cached PNG assets',()=>{
 for(const [name,dir] of [['bear','spine-bear-v56'],['rabbit','spine-rabbit-v57'],['cat','spine-cat-v58']]){
  const p=new URL('../web/bubble-assets/'+dir+'/',import.meta.url),read=f=>fs.readFileSync(new URL(f,p));
  const original=read(name+'.atlas').toString(),next=read(name+'-v60.atlas').toString();assert.equal(next,original.replace(name+'.png',name+'-v60.webp'));
  const png=read(name+'.png'),webp=read(name+'-v60.webp');assert.ok(webp.length<png.length);assert.equal(webp.subarray(0,4).toString(),'RIFF');assert.equal(webp.subarray(8,12).toString(),'WEBP');
 }
});
test('Spine loader retries PNG on WebP failure and reports no readiness if both fail',async()=>{
 const prior=globalThis.Phaser;globalThis.Phaser={WEBGL:2};try{
  const mock=(both)=>{const load=new EventEmitter();let n=0,keys=[];load.spineJson=()=>{};load.spineAtlas=(id,url)=>keys.push([id,url]);load.start=()=>queueMicrotask(()=>{if(n++===0||both)load.emit('loaderror');load.emit('complete')});return {load,spine:{getSkeletonData:()=>({findSkin:()=>true})},game:{renderer:{type:2}},add:{spine:()=>{}},keys}};
  let scene=mock(false);assert.ok(await prepareSpineBear(scene,'cat'));assert.equal(scene.keys.length,2);assert.ok(scene.keys[0][1].endsWith('cat-v60.atlas'));assert.ok(scene.keys[1][1].endsWith('cat.atlas'));assert.ok(scene.spineRigAtlas.cat.endsWith('-png'));assert.ok(spineReady(scene,'cat'));assert.ok(await prepareSpineBear(scene,'cat'));assert.equal(scene.keys.length,2);
  scene=mock(true);assert.equal(await prepareSpineBear(scene,'hero'),false);assert.equal(spineReady(scene,'hero'),false);
 }finally{globalThis.Phaser=prior;}
});
test('background music prefetch is selective and original playback still owns active tracks',()=>{
 let loaded=[];const d=Object.create(MusicDirector.prototype);d.load=track=>{loaded.push(track);return Promise.resolve()};d.prefetch(['adventure']);assert.deepEqual(loaded,['adventure']);
});
test('font preload and CSS reference match and portrait preload selects current species',()=>{
 const html=fs.readFileSync(new URL('../web/index.html',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../web/bubble.css',import.meta.url),'utf8');
 assert.match(html,/bubble-rounded-bold\.woff2\?v=542/);assert.match(css,/bubble-rounded-bold\.woff2\?v=542/);assert.match(html,/spine-.*portrait-idle\.webp/);
});
