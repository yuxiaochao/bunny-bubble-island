/** Texture manifest for the Phaser canvas. DOM images continue using the browser cache. */
import {BESTIARY,STAGE} from './bubble-chapters.mjs?v=32';
import {CARDS,RECIPES} from './bubble-model.mjs?v=32';
import {WEAPONS} from './bubble-weapons.mjs?v=32';
const legacy=new Set(['hero','bear','cat','mint','peach','charger','spitter','plum','elite','boss','boss-candy','boss-star','meadow','candy','festival','twin','bounce','split','rainbow','frost','magnet','quick','heart','wide','pierce','orbit','rainstorm','shield',...['hero','bear','cat'].flatMap(n=>['idle','run0','run1','run2','run3','cast','hurt','win'].map(k=>n+'-'+k))]);
export const asset=id=>'./bubble-assets/'+(legacy.has(id)?'v16-'+id:id)+(/^(garden-|voyage-|branch-|evo-prism$|evo-glacier$)/.test(id)?'.svg':'.webp');
export const INITIAL_TEXTURES=Object.freeze(['meadow','hero']);
const commonEnemies=['mint','peach','plum','spitter','elite'];
const chapterEnemies={1:[],2:['hopper','splitter','sporeling','protector','mush-elite'],3:['ice-skater','ice-flurry','ice-wisp','ice-armor','ice-elite']};
const props={1:[],2:['prop-pad','prop-fountain','prop-chest','prop-spore'],3:['prop-rink','prop-campfire','prop-snow','prop-frostchest']};
const combatArt=['bubble','star',...Object.values(WEAPONS).flatMap(w=>[w.art,w.evoArt]),...RECIPES.map(r=>r.art),...Object.values(CARDS).filter(c=>c.evo).map(c=>c.art)];
export function battleTextures(stageId,hero='hero',map='meadow',practice=false){
 const stage=STAGE(stageId),chapter=practice?1:stage.chapter,character=['hero','bear','cat'].includes(hero)?hero:'hero';
 return [...new Set([practice?map:stage.map,stage.bossArt,...commonEnemies.concat(chapterEnemies[chapter]).map(id=>BESTIARY[id].art),...props[chapter],...combatArt,...['idle','run0','run1','run2','run3','cast','hurt'].map(k=>character+'-'+k)])];
}
/** Request missing textures only. Completion means all required textures exist, not merely loader finished. */
export function loadBattleTextures(scene,names,onProgress=()=>{}){
 const missing=names.filter(name=>!scene.textures.exists(name));
 if(!missing.length){onProgress(1);return Promise.resolve([]);}
 const loader=scene.load;
 return new Promise(resolve=>{
  const progress=value=>onProgress(value);
  const complete=()=>{loader.off('progress',progress);resolve(missing.filter(name=>!scene.textures.exists(name)));};
  loader.on('progress',progress);loader.once('complete',complete);
  try{for(const name of missing)loader.image(name,asset(name),{timeout:20000});loader.start();}
  catch{loader.off('progress',progress);loader.off('complete',complete);resolve(missing.filter(name=>!scene.textures.exists(name)));}
 });
}
