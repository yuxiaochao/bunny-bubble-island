/** Pure view helpers: show concrete recipe inputs/result without changing combat state. */
import {CARDS,RECIPES,recipeMatches} from './bubble-model.mjs?v=541';
import {WEAPONS} from './bubble-weapons.mjs?v=541';
export const RARITY_MS={common:310,rare:420,epic:490,legendary:560};
export const RARITY_ORDER=['common','rare','epic','legendary'];
export function revealPlan(rarities,reduced=false){
 if(reduced)return {delays:rarities.map(()=>0),duration:0,highest:rarities.reduce((a,b)=>RARITY_ORDER.indexOf(b)>RARITY_ORDER.indexOf(a)?b:a,'common')};
 const delays=rarities.map((_,i)=>i*105),duration=Math.max(0,...rarities.map((v,i)=>delays[i]+(RARITY_MS[v]||310)));
 return {delays,duration,highest:rarities.reduce((a,b)=>RARITY_ORDER.indexOf(b)>RARITY_ORDER.indexOf(a)?b:a,'common')};
}
export function recipeView(recipe){
 return {id:recipe.id,name:recipe.name,art:recipe.art,weapon:!!recipe.weapon,inputs:[...(recipe.weapon?[{id:recipe.weapon,name:WEAPONS[recipe.weapon].name,art:WEAPONS[recipe.weapon].art}]:[]),...recipe.need.map(id=>({id,name:CARDS[id].name,art:CARDS[id].art}))]};
}
/** Candidate formula shows currently reachable recipes, and which components are already held. */
export function awakeningView(recipe){
 const base=recipeView(recipe),c=CARDS['evo-'+recipe.id];if(!c)return base;
 return {...base,awaken:true,name:c.name,art:c.art,inputs:recipe.weapon?base.inputs:[{id:recipe.id,name:recipe.name,art:recipe.art}],previous:base};
}
export function cardRecipes(g,id){
 const c=CARDS[id];if(!c)return [];
 if(c.evo){const r=RECIPES.find(r=>r.id===c.evo);return r?[{...awakeningView(r),awaken:true,completes:true}]:[];}
 const matched=RECIPES.filter(r=>recipeMatches(g,r)&&r.need.includes(id)&&r.need.some(k=>g.cards.includes(k))&&!g.combos.includes(r.id));
 // Favor the player's weapon recipe if present, then first actual complete recipe.
 return matched.sort((a,b)=>Number(!!b.weapon)-Number(!!a.weapon)).map(r=>({...recipeView(r),awaken:false,completes:r.need.every(k=>g.cards.includes(k)||k===id)}));
}
export const cardRecipe=(g,id)=>cardRecipes(g,id)[0]||null;
export function fusionSequence(events){
 const result=[];
 for(const e of events){const [kind,id]=e.split(':');if(kind!=='combo'&&kind!=='evolution')continue;const r=RECIPES.find(r=>r.id===id);if(!r)continue;result.push({...((kind==='evolution')?awakeningView(r):recipeView(r)),phase:kind==='evolution'?'awaken':r.weapon?'ready':'fusion'});}
 // If an evolution and its ready event occur together, present the completed evolution once.
 return result.filter((item,i)=>!result.slice(i+1).some(next=>next.id===item.id&&next.phase==='awaken'));
}
