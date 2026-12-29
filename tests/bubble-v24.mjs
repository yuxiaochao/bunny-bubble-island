import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {statSync} from 'node:fs';
import {asset,INITIAL_TEXTURES,battleTextures,loadBattleTextures} from '../dist/bubble-assets-plan.mjs';
import {CHAPTERS,BESTIARY} from '../dist/bubble-chapters.mjs';
import {CARDS,RECIPES} from '../dist/bubble-model.mjs';
import {WEAPONS} from '../dist/bubble-weapons.mjs';
const size=names=>names.reduce((n,key)=>n+statSync(new URL('../dist/'+asset(key),import.meta.url)).size,0);
test('all stages and characters have complete unique on-disk texture manifests',()=>{
 for(const stage of CHAPTERS)for(const hero of ['hero','bear','cat']){
  const list=battleTextures(stage.id,hero);
  assert.equal(new Set(list).size,list.length);
  assert.ok(list.includes(stage.bossArt)&&list.includes(stage.map));
  assert.ok(list.includes('rig-v53-'+hero));for(const action of ['idle','run0','run1','run2','run3','cast','hurt'])assert.ok(!list.includes(hero+'-'+action));
  for(const kind of stage.enemies||[])assert.ok(list.includes(BESTIARY[kind].art));
  for(const prop of stage.props||[])assert.ok(list.includes('prop-'+prop));
  for(const r of RECIPES)assert.ok(list.includes(r.art));
  for(const c of Object.values(CARDS).filter(c=>c.evo))assert.ok(list.includes(c.art));
  for(const w of Object.values(WEAPONS))assert.ok(list.includes(w.art));
  assert.ok(size(list)>0);
 }
 assert.ok(battleTextures('1-1','bear','candy',true).includes('candy'));
 assert.ok(!battleTextures('1-1','hero').includes('ice-dragon'));
 assert.ok(!battleTextures('3-3','cat').includes('mush-palace'));
 assert.ok(size(INITIAL_TEXTURES)<size(battleTextures('1-1','hero'))/3);
});
test('texture loader verifies completion, retry only missing and cache skips work',async()=>{
 const cached=new Set(['hero']),loader=new EventEmitter(),queue=[],requests=[];
 let fail=true;
 Object.assign(loader,{image(name){queue.push(name);requests.push(name)},start(){for(const key of queue.splice(0)){if(!(fail&&key==='cat-idle'))cached.add(key);}this.emit('progress',1);this.emit('complete');}});
 const scene={textures:{exists:k=>cached.has(k)},load:loader},progress=[];
 assert.deepEqual(await loadBattleTextures(scene,['hero','meadow','cat-idle'],n=>progress.push(n)),['cat-idle']);
 assert.deepEqual(requests,['meadow','cat-idle']);assert.equal(loader.listenerCount('progress'),0);
 fail=false;assert.deepEqual(await loadBattleTextures(scene,['hero','meadow','cat-idle']),[]);
 assert.deepEqual(requests,['meadow','cat-idle','cat-idle']);
 assert.deepEqual(await loadBattleTextures(scene,['hero','meadow','cat-idle']),[]);
 assert.equal(requests.length,3);assert.deepEqual(progress,[1]);
});
