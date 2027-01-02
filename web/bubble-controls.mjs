const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const CONTROL_DEFAULTS=Object.freeze({dashSide:'left',quality:'auto',haptics:false});
export const CONTROL_STORAGE='bubble-island.controls.v2';
const LEGACY_CONTROL_STORAGE='bubble-island.controls.v1';
export function normalizeControls(raw){return {dashSide:raw?.dashSide==='right'?'right':'left',quality:raw?.quality==='economy'?'economy':'auto',haptics:raw?.haptics===true};}
// v1 was bottom-corner layout. Migrate existing players to the requested
// upper-left position once, preserving graphics and vibration preferences.
export function loadControls(storage){try{
 const current=storage?.getItem(CONTROL_STORAGE);if(current)return normalizeControls(JSON.parse(current));
 const old=normalizeControls(JSON.parse(storage?.getItem(LEGACY_CONTROL_STORAGE)||'null'));
 const migrated={...old,dashSide:'left'};try{storage?.setItem(CONTROL_STORAGE,JSON.stringify(migrated));}catch{}return migrated;
 }catch{return normalizeControls(null);}}
export function saveControls(c,storage){const normalized=normalizeControls(c);try{storage?.setItem(CONTROL_STORAGE,JSON.stringify(normalized));}catch{}return normalized;}
/** A floating stick follows an overextended finger instead of forcing a long
 * backtrack to the original touch point. Values remain bounded, even if a
 * mouse or touch moves outside the arena while captured. */
export function beginStick(id,x,y){return {id,x,y,dx:0,dy:0,visualX:0,visualY:0};}
export function updateStick(stick,x,y,radius=40,dead=5){
 if(!Number.isFinite(x)||!Number.isFinite(y))return stick;
 let dx=x-stick.x,dy=y-stick.y,len=Math.hypot(dx,dy);
 if(len>radius){const shift=(len-radius)/len;stick.x+=dx*shift;stick.y+=dy*shift;dx=x-stick.x;dy=y-stick.y;len=radius;}
 const force=len<=dead?0:Math.pow(clamp((len-dead)/(radius-dead),0,1),.9);
 stick.dx=len?dx/len*force:0;stick.dy=len?dy/len*force:0;stick.visualX=len?dx/len*Math.min(radius,len):0;stick.visualY=len?dy/len*Math.min(radius,len):0;return stick;
}
export function stickDisplay(stick,arena,shell,margin=35){
 const x=clamp(stick.x,arena.left+margin,Math.max(arena.left+margin,arena.right-margin)),y=clamp(stick.y,arena.top+margin,Math.max(arena.top+margin,arena.bottom-margin));
 return {left:x-shell.left,top:y-shell.top,dx:stick.visualX,dy:stick.visualY};
}
export const renderScale=(deviceRatio,width,quality='auto')=>Math.max(quality==='economy'?.72:1,Math.min(quality==='economy'?1.15:2.25,(Number(deviceRatio)||1)*width/400));
const MAJOR=new Set(['ricochet-turn','rainstorm','orbit','comet','boss-phase','guard-break','guard-gain','elite-reward','boss-reward','ward-break','ward-aura','terrain-chest','terrain-fountain','terrain-pad','giant-burst','ice-shatter','rainbow-fan','prism','chain','heart','hopper-land','spore-burst','gear-frost','gear-thunder','gear-shatter','gear-charge','gear-swift','gear-nova','gear-ward','gear-riposte','gear-star','gear-guardian']);
/** Simulation effects are retained; only rendering budget is reduced.
 * Critical effects are never displaced by harmless rapid-shot particles. */
export const majorEffect=e=>MAJOR.has(e.type)||e.type.startsWith('fusion-');
export function renderEffects(effects,quality='auto',reduced=false){if(quality!=='economy'&&!reduced)return effects;const minorBudget=reduced?12:26,major=effects.filter(majorEffect),minor=effects.filter(e=>!majorEffect(e)).slice(-minorBudget);return [...minor,...major];}
export function makeHudCache(){const values=new Map();return {changed(key,value){if(values.get(key)===value)return false;values.set(key,value);return true;},clear(){values.clear();}};}

export function enqueueEffect(queue,e,limit=100){if(queue.length>=limit){if(!majorEffect(e))return false;const i=queue.findIndex(x=>!majorEffect(x));if(i<0)queue.shift();else queue.splice(i,1);}queue.push(e);return true;}
