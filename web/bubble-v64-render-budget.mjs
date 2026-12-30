import {majorEffect} from './bubble-controls.mjs?v=542';
export const denseBattle=g=>g.enemies.length>=32||g.bubbles.length>=48||g.effects.length>=40;
export function battleRenderEffects(effects, dense){
 if(!dense)return effects;
 const kept=[],minor=new Map();
 for(const e of effects){
  if(majorEffect(e)||e.type.startsWith('terrain-')||e.type.startsWith('coral-')||e.type.startsWith('hero-')||e.type.startsWith('gear-')||e.type==='deflect'){kept.push(e);continue;}
  // Keep a recent representative per effect and spatial cell, never discard all
  // feedback for a weapon or a distinct location.
  const key=e.type+'/'+e.kind+'/'+Math.floor(e.x/42)+'/'+Math.floor(e.y/42);
  minor.set(key,e);
 }
 return [...Array.from(minor.values()).slice(-26),...kept];
}
