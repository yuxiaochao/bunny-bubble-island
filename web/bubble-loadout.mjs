import {WEAPONS} from './bubble-weapons.mjs?v=542';
import {equip,saveProfile} from './bubble-progress.mjs?v=542';

/** A preview is temporary. Only commit reads the latest profile and saves. */
export function openLoadout(profile){return {candidate:profile.selected.bubble};}
export function previewLoadout(draft,id){return draft&&Object.hasOwn(WEAPONS,id)?{candidate:id}:draft;}
export function selectedLoadout(draft,profile){return draft?.candidate??profile.selected.bubble;}
export function commitLoadout(draft,profile,storage=globalThis.localStorage){
 if(!draft)return {profile,ok:false};
 const result=equip(profile,'bubble',draft.candidate);
 if(result.ok)saveProfile(result.profile,storage);
 return result;
}
