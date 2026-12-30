import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {EQUIPMENT_ITEMS,WARDROBE_ART,wardrobeLayers,renderEquipment,equipItem,unequipItem,selectEquipmentHunt,equipmentEffects} from '../web/bubble-equipment.mjs';
import {artworkPreview} from '../web/bubble-menu-art.mjs';
const owned=Object.keys(EQUIPMENT_ITEMS);
const profile=(hero,slots={})=>({selected:{hero},equipment:{owned,slots,starter:true,hunt:'frost'}});
const ids=layers=>layers.map(i=>i.slot);
test('every base and fitted layer is an original alpha WebP with a real cold-load preview',()=>{
 assert.equal(WARDROBE_ART.length,54);
 for(const key of WARDROBE_ART){
  const url=new URL('../web/bubble-assets/'+key+'.webp',import.meta.url);assert.ok(existsSync(url),key);
  const b=readFileSync(url);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
  assert.ok(artworkPreview('./bubble-assets/'+key+'.webp'),key);
 }
});
test('same base on empty, partial, mixed and full set; exactly equipped slots, correct back/front/hand order',()=>{
 for(const hero of ['hero','bear','cat']){
  const p=profile(hero);assert.deepEqual(wardrobeLayers(p),[{slot:'base',key:'wear-base-'+hero}]);
  const mixed=profile(hero,{helmet:'frost-helmet',armor:'star-armor',boots:'guardian-boots',cape:'thunder-cape',wings:'frost-wings',focus:'star-focus'});
  const layers=wardrobeLayers(mixed);
  assert.deepEqual(ids(layers),['cape','wings','base','armor','boots','helmet','focus','paw']);
  assert.equal(layers.find(i=>i.slot==='helmet').key,'wear-v53-frost-helmet-'+hero);
  assert.equal(layers.find(i=>i.slot==='armor').key,'wear-v53-star-armor-'+hero);
  assert.equal(layers.find(i=>i.slot==='paw').key,'wear-paw-'+hero);
  assert.deepEqual(wardrobeLayers(selectEquipmentHunt(mixed,'guardian').profile),layers);
  const removed=unequipItem(mixed,'focus').profile;assert.deepEqual(ids(wardrobeLayers(removed)),['cape','wings','base','armor','boots','helmet']);
  assert.deepEqual(wardrobeLayers(equipItem(removed,'star-focus').profile),layers);
  const full=profile(hero,Object.fromEntries(['helmet','armor','boots','cape','wings','focus'].map(s=>[s,'frost-'+s])));
  assert.deepEqual(ids(wardrobeLayers(full)),ids(layers));assert.equal(wardrobeLayers(full).find(i=>i.slot==='base').key,'wear-base-'+hero);
  assert.equal(equipmentEffects(full).sets.frost,6);
 }
});
test('screenshot regression: bear frost crown, armour, wand, no phantom shield, wings, boots or cape',()=>{
 const p=profile('bear',{helmet:'frost-helmet',armor:'frost-armor',focus:'frost-focus'}),markup=renderEquipment(p);
 assert.deepEqual(ids(wardrobeLayers(p)),['base','armor','helmet','focus','paw']);
 const portrait=markup.match(/<div class="fitted-preview".*?<\/div>/)[0];
 for(const name of ['head-idle','frost-armor-body','frost-helmet','frost-focus','leg-pair','palm','fingers'])assert.ok(portrait.includes(name),name);
 assert.doesNotMatch(portrait,/v16-bear|job-frost-bear|gear-frost|frost-(wings|boots|cape)|frost-armor-[lr]/);assert.match(portrait,/spine-bear-v55\/portrait-idle/);
});
