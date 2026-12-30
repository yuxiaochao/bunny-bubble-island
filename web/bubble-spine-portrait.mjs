// Static portraits are captures of the same official rig, grouped by slot;
// the browser combines the relevant layers without requesting a runtime on
// the home screen. Original V54.2 portraits remain for unsupported gear.
import {spineBearSupported} from './bubble-spine-bear.mjs?v=550';
const ORDER=['frost-wings','thunder-wings','frost-cape','thunder-cape','frost-helmet','thunder-helmet','base-legs','base-body','base-body-grip','frost-legs','frost-body','frost-body-grip','thunder-legs','thunder-body','thunder-body-grip','face','palm','fingers','frost-weapon','thunder-weapon'];
export function spinePortraitLayers(hero,kit={},action='idle'){
 if(!spineBearSupported(hero,kit)||!['idle','happy','hurt'].includes(action))return [];
 const style=k=>kit[k]?.split('-')[0],armor=style('armor')||'base',boots=style('boots')||'base',focus=style('focus');
 const plan=[['wings',kit.wings],['cape',kit.cape],['legs',boots+'-legs'],['body',armor+'-body'+(focus?'-grip':'')],['head','face'],['helmet',kit.helmet],['palm',focus?'palm':null],['focus',focus?focus+'-weapon':null],['front-grip',focus?'fingers':null]];
 return plan.filter(([,n])=>ORDER.includes(n)).map(([slot,name])=>{const i=ORDER.indexOf(name);const semantic=slot==='head'?'head-'+action:slot==='body'?(armor==='base'?'body':armor+'-armor-body'):slot==='focus'?focus+'-focus':slot==='legs'?(boots==='base'?'leg-pair':boots+'-boots-pair'):name;return {slot,name:semantic,frame:['spine-bear-v55/portrait-'+action+'.webp',i%5,Math.floor(i/5),5,4]};});
}
