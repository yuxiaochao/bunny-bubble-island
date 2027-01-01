import {worldView} from './bubble-open-world.mjs?v=542';
// Offline-generated, vertex-weighted frames. Each slot remains separately
// replaceable; the gameplay actor never depends on the sprite's dimensions.
import {BAKED} from './fitted-motion.mjs?v=542';
import {BAKED as RABBIT} from './fitted-motion-rabbit.mjs?v=542';
import {BAKED as CAT} from './fitted-motion-cat.mjs?v=542';
export const FITTED_DATA={bear:BAKED,hero:RABBIT,cat:CAT};
const prefix=hero=>hero==='bear'?'fitted-motion-':hero==='hero'?'fitted-rabbit-motion-':'fitted-cat-motion-';
const textureKeys=hero=>Array.from({length:FITTED_DATA[hero]?.pages||0},(_,i)=>prefix(hero)+i);
export const fittedTextures=Array.from({length:BAKED.pages},(_,i)=>'fitted-motion-'+i);
const S=BAKED.scale,RX=218*S,RY=454*S;
const parts=['wings','cape','tail','leg-l','leg-r','body','arm-l','head','helmet','focus','arm-r'];
const valid=['frost','thunder','star','guardian'];
// V54.2 atlases already include final anatomical registration and paw fit.
export const FITTED_LEG_Y=1, FITTED_LEG_SHIFT=0;
export const isFittedLeg=slot=>slot==='leg-l'||slot==='leg-r';
export const fittedLegBox=(a,slot)=>isFittedLeg(slot)?{y:a[6]+FITTED_LEG_SHIFT,h:a[4]*FITTED_LEG_Y}:{y:a[6],h:a[4]};
export const fittedSupported=(hero,kit)=>!!FITTED_DATA[hero]&&Object.values(kit||{}).filter(Boolean).every(id=>valid.includes(id.split('-')[0]));
export function fittedTextureIds(hero,slots){
 const data=FITTED_DATA[hero];if(!data)return [];const keys=textureKeys(hero);
 if(slots===undefined)return keys;
 if(!fittedSupported(hero,slots))return [];
 const banks=['common',...new Set(Object.values(slots||{}).filter(Boolean).map(id=>id.split('-')[0]))];
 return banks.flatMap(k=>(data.packs[k]||[]).map(i=>keys[i]));
}
const style=(kit,slot)=>kit[slot]?.split('-')[0]||null;
export function fittedPlan(kit={},action='idle',frame=0,hero='bear'){
 const a=style(kit,'armor'),b=style(kit,'boots'),h=style(kit,'helmet'),c=style(kit,'cape'),w=style(kit,'wings'),f=style(kit,'focus');
 const running=action.startsWith('run'),cphase=Math.cos(frame/BAKED.count*Math.PI*2),liftL=running&&cphase<-.1,liftR=running&&cphase>.1;
 const left=liftL?'lift-l':'l',right=liftR?'r':'flat-r';
 const expr=({'run-cast':'cast',cast:'cast',hurt:'hurt',ice:'ice',spring:'spring',happy:'happy'})[action]||'idle';
 return {wings:w&&w+'-wings',cape:c&&c+'-cape',tail:hero==='bear'?null:'tail','leg-l':b?b+'-boots-'+left:'leg-'+left,'leg-r':b?b+'-boots-'+right:'leg-'+right,body:a?a+'-armor-body':'body','arm-l':a?a+'-armor-l':'arm-l','arm-r':a?a+'-armor-r':'arm-r',head:'head-'+expr,helmet:h&&h+'-helmet',focus:f&&f+'-focus'};
}
export function fittedPose(g,{terrain=null,outcome=false}={}){
 const p=g.player;let action='idle',f=g.t*.6%1;
 if(outcome){action=g.status==='won'?'happy':'hurt';f=.5}
 else if(p.hurt>0){action='hurt';f=Math.max(.1,Math.min(.9,.5+(1-p.hurt)*.25))}
 else if(terrain?.type==='spring'){action='spring';f=Math.min(.99,Math.max(0,terrain.progress||0))}
 else if(terrain?.type==='ice'){action='ice';f=g.t*1.2%1}
 else if(terrain?.type==='heal'||terrain?.type==='tide'){action='happy';f=Math.min(.99,Math.max(0,terrain.progress||0))}
 else if(p.moving||p.dash>0){action=p.cast>0?'run-cast':'run';f=((p.motion||0)*(g.hero==='cat'?2.25:g.hero==='hero'?1.95:1.8))%1}
 else if(p.cast>0){action='cast';f=Math.max(.12,Math.min(.9,1-p.cast/(g.weapon==='giant'?.32:.18)))}
 return {action,frame:Math.min(BAKED.count-1,Math.floor(f*BAKED.count))};
}
// Reserve the maximum silhouette envelope across all frames of the current kit.
 // Stable across direction flips, so a turn at the edge cannot teleport the actor.
 const envelopeCache=new Map();
 export function fittedEnvelope(kit={},hero='bear'){
  const data=FITTED_DATA[hero]||BAKED;const key=hero+':'+JSON.stringify(Object.keys(kit).sort().map(k=>[k,kit[k]]));
  if(envelopeCache.has(key))return envelopeCache.get(key);
  let left=0,right=0,top=0,bottom=0;
  for(const action of data.actions)for(let i=0;i<data.count;i++){
   const plan=fittedPlan(kit,action,i,hero);
   for(const [slot,name] of Object.entries(plan)){const a=data.frames[action+'-'+i+'/'+name];if(!a)continue;const leg=fittedLegBox(a,slot);
    left=Math.min(left,a[5]-RX);right=Math.max(right,a[5]+a[3]-RX);top=Math.min(top,leg.y-RY);bottom=Math.max(bottom,leg.y+leg.h-RY);
   }
  }
  const x=Math.max(-left,right);const result={left:-x,right:x,top,bottom};envelopeCache.set(key,result);return result;
 }
 export function fittedSafePlacement(x,y,w,h,sx,sy,angle,bounds){
  const c=Math.cos(angle),s=Math.sin(angle),corners=[];
  for(const a of [bounds.left,bounds.right])for(const b of [bounds.top,bounds.bottom])corners.push([a*sx*c-b*sy*s,a*sx*s+b*sy*c]);
  const loX=Math.min(...corners.map(p=>p[0])),hiX=Math.max(...corners.map(p=>p[0])),loY=Math.min(...corners.map(p=>p[1])),hiY=Math.max(...corners.map(p=>p[1]));
  const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
  const nx=clamp(x,2-loX,w-2-hiX),ny=clamp(y,2-loY,h-2-hiY);
  return {x:nx,y:ny,dx:nx-x,dy:ny-y,loX,hiX,loY,hiY};
 }
export function clearFitted(scene){scene?.fittedBear?.root.setVisible(false)}
function ensure(scene,hero,kit){
 const data=FITTED_DATA[hero],keys=textureKeys(hero),required=fittedTextureIds(hero,kit);
 if(!required.every(k=>scene.textures.exists(k)))return null;
 const registered=scene.fittedBearPages??=new Set();
 for(const page of required)if(!registered.has(page)){
  const tex=scene.textures.get(page);
  for(const [k,a] of Object.entries(data.frames))if(keys[a[0]]===page&&!tex.has(k))tex.add(k,0,...a.slice(1,5));
  registered.add(page);
 }
 if(scene.fittedBear)return scene.fittedBear;
 const root=scene.add.container(0,0).setDepth(10).setVisible(false).setName('fitted-bear'),images={};
 for(const k of parts){const im=scene.add.image(0,0,keys[0]).setOrigin(0).setVisible(false).setName('fitted-'+k);root.add(im);images[k]=im;}
 const fx=scene.add.graphics();root.add(fx);
 return scene.fittedBear={root,images,fx};
}
export function drawFitted(scene,g,opts={}){
 let kit=g.equipmentBuild?.slots||{};
 if(!fittedSupported(g.hero,kit)){clearFitted(scene);return false}
 const hero=g.hero,data=FITTED_DATA[hero],keys=textureKeys(hero),r=ensure(scene,hero,kit);if(!r)return false;
 r.hero=hero;const p=g.player,base=scene.hero,pose=fittedPose(g,opts),plan=fittedPlan(kit,pose.action,pose.frame,hero),token=pose.action+'-'+pose.frame;
 const ss=(hero==='hero'?.165:hero==='cat'?.183:.19)/S;const clamp=(x)=>Math.max(.72,Math.min(1.36,x));
 const sx=ss*clamp((base.displayWidth||73)/73)*(p.face<0?-1:1),sy=ss*clamp((base.displayHeight||75.3)/75.3),angle=base.rotation||0;
 const v=worldView(g),safe=fittedSafePlacement(base.x-v.x,base.y+8*sy-v.y,400,g.height||680,sx,sy,angle,fittedEnvelope(kit,hero));safe.x+=v.x;safe.y+=v.y;
 r.root.setPosition(safe.x,safe.y).setScale(sx,sy).setRotation(angle).setVisible(true);
 r.placement=safe;
 for(const slot of parts){
  const im=r.images[slot],name=slot==='head'&&pose.action==='idle'&&Math.floor(g.t*10)%37===36?'head-blink':plan[slot],key=token+'/'+name,a=data.frames[key];
  if(!a){im.setVisible(false);continue}
  if(im.frame.name!==key||im.texture.key!==keys[a[0]])im.setTexture(keys[a[0]],key);
  const leg=fittedLegBox(a,slot);im.setPosition(a[5]-RX,leg.y-RY).setScale(1,isFittedLeg(slot)?FITTED_LEG_Y:1).setVisible(true);
  if(p.hurt>0)im.setTint(0xffc6cb);else im.clearTint();
 }
 // Brief equipment-local accents based on real cast timer and actual equipped focus.
 const fx=r.fx;fx.clear();const sockets=data.sockets[token],loc=([x,y])=>[x*S-RX,y*S-RY],tip=loc(sockets.tip),chest=loc(sockets.chest);
 if(!opts.reduced&&p.moving&&kit.boots==='frost-boots'){
  for(let j=0;j<3;j++){const age=(g.t*2+j/3)%1,foot=loc(j%2?sockets.leftFoot:sockets.rightFoot),fr=data.frames[token+'/'+plan[j%2?'leg-l':'leg-r']],x=foot[0]-age*10,y=fr?(fr[6]-RY)+(foot[1]-(fr[6]-RY))*FITTED_LEG_Y+FITTED_LEG_SHIFT+age*2:foot[1]+age*2,z=1.3*(1-age)+.35;fx.fillStyle(0xbcefff,(1-age)*.65);fx.fillTriangle(x-z,y,x,y-z*1.6,x+z,y);fx.fillTriangle(x-z,y,x,y+z*1.2,x+z,y);}
 }
 if(!opts.reduced&&kit.armor==='thunder-armor'&&p.cast>0){fx.lineStyle(1,0xffe094,.7);fx.lineBetween(chest[0]-4,chest[1]-1,chest[0]-1,chest[1]-5);fx.lineBetween(chest[0]-1,chest[1]-5,chest[0]+1,chest[1]-3);fx.lineBetween(chest[0]+1,chest[1]-3,chest[0]+4,chest[1]-6);}
 if(!opts.reduced&&p.cast>0&&plan.focus){
  const focus=plan.focus.split('-')[0],thunder=focus==='thunder',a=Math.min(1,p.cast*4);
  if(thunder){fx.lineStyle(1.8,0xf9b735,a*.9);fx.beginPath();fx.moveTo(...chest);for(let i=1;i<=4;i++){let k=i/5;fx.lineTo(chest[0]+(tip[0]-chest[0])*k+Math.sin(i*9+g.t*50)*2,chest[1]+(tip[1]-chest[1])*k+Math.cos(i*7)*2)}fx.lineTo(...tip);fx.strokePath();}
  else if(focus==='frost'){fx.fillStyle(0xc6f8ff,a*.7);for(let j=0;j<4;j++){let t=j*Math.PI/2+g.t*6;fx.fillCircle(tip[0]+Math.cos(t)*5,tip[1]+Math.sin(t)*5,1.3)}}
 }
 // Star charge is derived from the live successful-collision counter, not
 // from elapsed time; a charged hit briefly lights the wand and brooch.
 if(!opts.reduced&&g.equipmentBuild?.star?.charge&&(kit.focus==='star-focus'||kit.armor==='star-armor')){
  const count=g.equipmentProc?.starCharge||0,burst=(g.effects||[]).filter(e=>e.type==='gear-star').reduce((a,e)=>Math.max(a,Math.min(1,e.ttl/.78)),0);
  const at=kit.focus==='star-focus'?tip:chest;
  const sparkle=(x,y,r,a)=>{fx.fillStyle(0xffedb7,a);fx.fillTriangle(x-r,y,x,y-r*1.6,x+r,y);fx.fillTriangle(x-r,y,x,y+r*1.6,x+r,y);};
  if(count>0)for(let i=0;i<Math.min(3,count);i++){let q=g.t*2.4+i*2.094;const x=at[0]+Math.cos(q)*5,y=at[1]+Math.sin(q)*3;sparkle(x,y,1.1,.55);}
  if(burst>0){sparkle(at[0],at[1],2.1+burst*1.4,burst*.95);fx.fillStyle(0xfff0ce,burst*.65);fx.fillCircle(chest[0],chest[1],2.5);}
 }
 // The leaf crest responds only to an actual guard-triggered counterattack.
 if(!opts.reduced&&g.equipmentBuild?.guardian?.ward&&(kit.armor==='guardian-armor'||kit.focus==='guardian-focus')){
  const f=(g.effects||[]).filter(e=>e.type==='gear-guardian').reduce((a,e)=>Math.max(a,Math.min(1,e.ttl/.75)),0);
  if(f>0){const [x,y]=chest;fx.lineStyle(1.4,0xd8f5b4,f*.85);fx.strokeEllipse(x,y,10+f*2,13);fx.fillStyle(0xb3f1a3,f*.65);fx.fillTriangle(x-2,y,x,y-3,x+2,y);fx.fillTriangle(x-2,y,x,y+3,x+2,y);}
 }
 r.pose=pose;base.setVisible(false);return true;
}
