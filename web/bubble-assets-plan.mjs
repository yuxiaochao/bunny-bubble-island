import {fittedTextureIds} from './fitted-bear.mjs?v=542';
import {rigTextureIds} from './bubble-character-rig.mjs?v=542';
import {activeHeroForm} from './bubble-hero-awakening.mjs?v=542';
import {equipmentEffects} from './bubble-equipment.mjs?v=542';
/** Shared asset manifests: canvas textures and decoded UI art. */
import {BESTIARY,STAGE,nextStage} from './bubble-chapters.mjs?v=542';
import {CARDS,RECIPES} from './bubble-model.mjs?v=542';
import {WEAPONS} from './bubble-weapons.mjs?v=542';
import {GROUND_TEXTURES} from './bubble-ground-fx.mjs?v=542';
const legacy=new Set(['hero','bear','cat','mint','peach','charger','spitter','plum','elite','boss','boss-candy','boss-star','meadow','candy','festival','twin','bounce','split','rainbow','frost','magnet','quick','heart','wide','pierce','orbit','rainstorm','shield',...['hero','bear','cat'].flatMap(n=>['idle','run0','run1','run2','run3','cast','hurt','win'].map(k=>n+'-'+k))]);
// Semantic art IDs stay stable for game rules and old save data; V40 replaces
// just the corresponding illustration files across all existing UI consumers.
const illustratedAliases=Object.freeze({'garden-crown':'ui-v40-crown','garden-seed':'ui-v40-flower','garden-windmill':'ui-v40-windmill','garden-pond':'ui-v40-fountain','garden-tree':'ui-v40-tree','garden-island':'ui-v40-tower','garden-home':'home-v39-garden'});
const v42Global=new Set(['branch-pinball','branch-shock','branch-seek','branch-burst','branch-freeze','branch-blizzard','branch-focus','branch-fan','branch-orbit','branch-orbit-fast','branch-rain','branch-rain-big','branch-trail','branch-trail-fast','voyage-bounty','voyage-event','voyage-forge','voyage-market','voyage-seed','voyage-wind']);
const v42SafeGlobal=new Set(['angry-boss','angry-boss-candy','angry-boss-star','mush-monarch','ice-dragon','boss','heart','frost','quick','awaken-pinball','awaken-bloom','awaken-snow','weapon-evo-star','fusion-pinball','fusion-bloom','weapon-ice','weapon-rainbow','cat','magnet','wide','pierce','shield','orbit','rainstorm','awaken-party','awaken-prism','awaken-glacier','weapon-evo-ice','weapon-evo-rainbow','fusion-snow','fusion-party','fusion-prism','fusion-glacier']);
const v42SafeUI=new Set(['angry-mint','angry-charger','angry-plum','mush-witch','angry-spitter','angry-elite']);
export const asset=id=>/^fitted-(?:(?:cat|rabbit)-)?motion-[0-4]$/.test(id)?'./bubble-assets/'+id+'-v542.webp':id==='guard-shell'?'./bubble-assets/guard-shell-v54.svg':v42Global.has(id)?'./bubble-assets/ui-v42-'+id+'.webp':v42SafeGlobal.has(id)?'./bubble-assets/ui-v42-safe-'+id+'.webp':illustratedAliases[id]?'./bubble-assets/'+illustratedAliases[id]+'.webp':'./bubble-assets/'+(legacy.has(id)?'v16-'+id:id)+((id==='guard-shell'||GROUND_TEXTURES.includes(id)||/^(garden-|voyage-|branch-|evo-prism$|evo-glacier$)/.test(id))?'.svg':'.webp');
export const uiAsset=id=>v42SafeUI.has(id)?'./bubble-assets/ui-v42-safe-'+id+'.webp':asset(id);
export const INITIAL_TEXTURES=Object.freeze(['meadow','hero']);
const unique=values=>[...new Set(values.filter(Boolean))];
/** Every card-art, recipe ingredient/result and awakening shown by draw/choice, fusion or HUD. */
export const CARD_ART=Object.freeze(unique(['bubble','star','heart',...Object.values(CARDS).map(c=>c.art),...RECIPES.map(r=>r.art),...Object.values(WEAPONS).flatMap(w=>[w.art,w.evoArt])]));
/** Prime the actual first screen rather than all islands/characters. */
export function homePortrait(p){const hero=['hero','bear','cat'].includes(p?.selected?.hero)?p.selected.hero:'hero',kit=equipmentEffects(p),full=Object.keys(kit.sets).find(id=>kit.sets[id]===6);return activeHeroForm(p,hero)?.art||(full?'job-'+full+'-'+hero:hero);}
export function homeAssets(p,goal=null){
 const stage=STAGE(nextStage(p?.stageClears||[])),hero=['hero','bear','cat'].includes(p?.selected?.hero)?p.selected.hero:'hero',weapon=WEAPONS[p?.selected?.bubble]||WEAPONS.star;
 return unique(['meadow',hero,homePortrait(p),weapon.art,stage.map,stage.bossArt,'star','bubble','home-v39-garden','home-v39-voyage','home-v39-practice','ui-v42-rank','gear-frost-focus','ui-v40-settings','ui-v40-music','ui-v40-cloud','ui-v40-play','garden-seed',goal]);
}
export function battleUiAssets(hero='hero'){
 const character=['hero','bear','cat'].includes(hero)?hero:'hero';
 return unique([...CARD_ART,'gear-thunder-focus','gear-star-focus','gear-guardian-focus','garden-crown','ui-v40-secret',character,character+'-win',character+'-hurt']);
}

const commonEnemies=['mint','peach','plum','spitter','elite'];
const chapterEnemies={1:[],2:['hopper','splitter','sporeling','protector','mush-elite'],3:['ice-skater','ice-flurry','ice-wisp','ice-armor','ice-elite'],4:['coral-crab','coral-jelly','coral-puffer','coral-elite']};
const props={1:[],2:['prop-pad','prop-fountain','prop-chest','prop-spore'],3:['prop-rink','prop-campfire','prop-snow','prop-frostchest'],4:['prop-whirlpool','prop-pearlshrine','prop-tidepool','prop-coralchest']};
const combatArt=['bubble','star',...Object.values(WEAPONS).flatMap(w=>[w.art,w.evoArt]),...RECIPES.map(r=>r.art),...Object.values(CARDS).filter(c=>c.evo).map(c=>c.art)];
export function battleTextures(stageId,hero='hero',map='meadow',practice=false,slots=undefined,{preferSpine=false}={}){
 const stage=STAGE(stageId),chapter=practice?1:stage.chapter,character=['hero','bear','cat'].includes(hero)?hero:'hero';
 return [...new Set([practice?map:stage.map,stage.bossArt,...commonEnemies.concat(chapterEnemies[chapter]).map(id=>BESTIARY[id].art),...props[chapter],...combatArt,'guard-shell',...GROUND_TEXTURES,...rigTextureIds(character),...(preferSpine?[]:fittedTextureIds(character,slots))])];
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
  try{for(const name of missing){const url=asset(name);if(url.endsWith('.svg')&&typeof loader.svg==='function')loader.svg(name,url,undefined,{timeout:20000});else loader.image(name,url,{timeout:20000});}loader.start();}
  catch{loader.off('progress',progress);loader.off('complete',complete);resolve(missing.filter(name=>!scene.textures.exists(name)));}
 });
}
