// Static portraits are captures of the same official rig, grouped by slot;
// the browser combines the relevant layers without requesting a runtime on
// the home screen. Original V54.2 portraits remain for unsupported gear.
import {spineCharacterSupported} from './bubble-spine-bear.mjs?v=550';
const ORDER=["frost-wings","thunder-wings","star-wings","guardian-wings","frost-cape","thunder-cape","star-cape","guardian-cape","frost-helmet","thunder-helmet","star-helmet","guardian-helmet","base-legs","base-body","base-body-grip","frost-legs","frost-body","frost-body-grip","thunder-legs","thunder-body","thunder-body-grip","star-legs","star-body","star-body-grip","guardian-legs","guardian-body","guardian-body-grip","face","palm","fingers","frost-weapon","thunder-weapon","star-weapon","guardian-weapon","tail"];
export function spinePortraitLayers(hero,kit={},action='idle'){
 if(!spineCharacterSupported(hero,kit)||!['idle','happy','hurt'].includes(action))return [];
 const style=k=>kit[k]?.split('-')[0],armor=style('armor')||'base',boots=style('boots')||'base',focus=style('focus');
 const plan=[['wings',kit.wings],['cape',kit.cape],['tail',hero!=='bear'?'tail':null],['legs',boots+'-legs'],['body',armor+'-body'+(focus?'-grip':'')],['head','face'],['helmet',kit.helmet],['palm',focus?'palm':null],['focus',focus?focus+'-weapon':null],['front-grip',focus?'fingers':null]];
 return plan.filter(([,n])=>ORDER.includes(n)).map(([slot,name])=>{const i=ORDER.indexOf(name);const semantic=slot==='head'?'head-'+action:slot==='body'?(armor==='base'?'body':armor+'-armor-body'):slot==='focus'?focus+'-focus':slot==='legs'?(boots==='base'?'leg-pair':boots+'-boots-pair'):name;return {slot,name:semantic,frame:[(hero==='hero'?'spine-rabbit-v57':hero==='cat'?'spine-cat-v58':'spine-bear-v56')+'/portrait-'+action+'.webp',i%6,Math.floor(i/6),6,6]};});
}
