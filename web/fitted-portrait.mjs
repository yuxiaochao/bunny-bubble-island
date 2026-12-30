import {fittedSupported,fittedPlan,isFittedLeg,FITTED_LEG_Y} from './fitted-bear.mjs?v=541';
import {PORTRAITS} from './fitted-portraits.mjs';
import {PORTRAITS as RABBIT} from './fitted-portraits-rabbit.mjs';
import {PORTRAITS as CAT} from './fitted-portraits-cat.mjs';
const dataByHero={bear:PORTRAITS,hero:RABBIT,cat:CAT},names={hero:'兔兔',bear:'熊熊',cat:'喵喵'};
const ORDER=['wings','cape','tail','leg-l','leg-r','body','arm-l','head','helmet','focus','arm-r'];
function layers(hero,kit,action){
 const portraits=dataByHero[hero];if(!fittedSupported(hero,kit)||!portraits?.[action])return [];
 const data=portraits[action],plan=fittedPlan(kit,action,action==='idle'?0:4,hero);
 return ORDER.filter(k=>plan[k]&&data[plan[k]]).map(k=>({slot:k,name:plan[k],frame:data[plan[k]]}));
}
function css(frame,slot){const [file,x,y,cols,rows]=frame;return `background-image:url('./bubble-assets/${file}${file.includes('-common.webp')?'?v=541':''}');background-size:${cols*100}% ${rows*100}%;background-position:${cols>1?x*100/(cols-1):0}% ${rows>1?y*100/(rows-1):0}%${isFittedLeg(slot)?';transform-origin:50% 77%;transform:translateY(-2.27%) scaleY('+FITTED_LEG_Y+')':''}`;}
export function fittedPortraitUrls(hero,kit,actions=['idle']){return [...new Set(actions.flatMap(a=>layers(hero,kit,a).map(o=>'./bubble-assets/'+o.frame[0]+(o.frame[0].includes('-common.webp')?'?v=541':''))))];}
export function fittedWardrobe(hero,kit){return layers(hero,kit,'idle').map(o=>`<span data-fitted-wear="${o.slot}" data-fitted-art="${o.name}" class="fitted-preview-part" style="${css(o.frame,o.slot)}"></span>`).join('');}
export function fittedPortrait(hero,kit,action='idle',cls=''){
 const parts=layers(hero,kit,action);if(!parts.length)return '';
 return `<span class="fitted-portrait ${cls}" role="img" aria-label="${names[hero]}穿戴效果">${parts.map(o=>`<i data-fitted-portrait="${o.name}" style="${css(o.frame,o.slot)}"></i>`).join('')}</span>`;
}
