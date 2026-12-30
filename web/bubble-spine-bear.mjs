/** V55: official Spine 4.2 runtime, independently authored continuous skin, real
 * head-following crown mesh and per-slot equipment. Gameplay stays in model. */
import {fittedSafePlacement} from './fitted-bear.mjs?v=542';
const DATA='bear-organic-v55',ATLAS='bear-organic-atlas-v55',URL='./bubble-assets/spine-bear-v55/';
const FAMILIES=['frost','thunder'],SLOTS=['helmet','armor','boots','cape','wings','focus'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function spineBearSupported(hero,slots={}){
 return hero==='bear'&&Object.entries(slots||{}).every(([slot,id])=>!id||(SLOTS.includes(slot)&&FAMILIES.some(s=>id===s+'-'+slot)));
}
export function spineBearSkinNames(slots={}){
 const set=k=>slots[k]?.split('-')[0];
 return SLOTS.flatMap(k=>slots[k]?(k==='focus'?[(set('armor')||'base')+'-grip',set(k)+'-'+k]:[set(k)+'-'+k]):[]);
}
export function spineBearPose(g,{terrain=null,outcome=false,reduced=false}={}){
 const p=g.player,t=g.t||0;let action='idle',f=(t/1.8)%1;
 if(outcome){action=g.status==='won'?'happy':'hurt';f=.42}
 else if(p.hurt>0){action='hurt';f=clamp(1-p.hurt*.9,.12,.8)}
 else if(terrain?.type==='spring'){action='spring';f=clamp(terrain.progress||0,0,.999)}
 else if(terrain?.type==='ice'){action='ice';f=t%1}
 else if(terrain?.type==='heal'){action='happy';f=clamp(terrain.progress||0,0,.999)}
 else if(p.moving||p.dash>0){action=p.cast>0?'run-cast':'run';f=((p.motion||0)*1.8)%1}
 else if(p.cast>0){action='cast';f=clamp(1-p.cast/(g.weapon==='giant'?.32:.18),.10,.94)}
 if(reduced&&action==='idle')f=0;
 return {action,f};
}
export function canLoadSpineBear(scene){
 return !!(scene?.spine&&scene.game?.renderer?.type===globalThis.Phaser?.WEBGL&&typeof scene.load?.spineJson==='function'&&typeof scene.add?.spine==='function');
}
export async function prepareSpineBear(scene){
 if(!canLoadSpineBear(scene))return false;
 if(scene.spineBearReady)return true;
 if(scene.spineBearLoading)return scene.spineBearLoading;
 scene.spineBearLoading=new Promise(resolve=>{
  const loader=scene.load;let bad=false;
  const error=()=>{bad=true};
  const finish=()=>{
   loader.off('loaderror',error);
   try{if(!bad){const data=scene.spine.getSkeletonData(DATA,ATLAS);scene.spineBearReady=!!data?.findSkin('frost-helmet')&&!!data?.findSkin('thunder-helmet')}}catch(e){console.warn('Spine bear assets unavailable',e.message);scene.spineBearReady=false}
   resolve(!!scene.spineBearReady);
  };
  loader.on('loaderror',error);loader.once('complete',finish);
  try{loader.spineJson(DATA,URL+'bear.json',{timeout:20000});loader.spineAtlas(ATLAS,URL+'bear.atlas',false,{timeout:20000});loader.start()}
  catch(e){bad=true;loader.off('complete',finish);finish();}
 }).finally(()=>{scene.spineBearLoading=null});
 return scene.spineBearLoading;
}
export function clearSpineBear(scene){if(scene?.spineBear){scene.spineBear.root.setVisible(false);scene.spineBear.fx.clear();}}
export const visibleSpineBear=scene=>scene?.spineBear?.root?.visible?scene.spineBear.root:null;
function createSpineBear(scene){
 const root=scene.add.spine(0,0,DATA,ATLAS).setDepth(10).setVisible(false).setName('spine-bear');
 root.animationState.timeScale=0;root.animationStateData.defaultMix=0;
 const fx=scene.add.graphics().setDepth(10.1);return scene.spineBear={root,fx,kitKey:null,action:null,track:null,placement:null};
}
function setKit(r,kit){
 const key=JSON.stringify(SLOTS.map(k=>kit[k]||null));if(r.kitKey===key)return;
 const {root}=r,s=root.skeleton,d=s.data,skin=new globalThis.spine.Skin('v55-equipped');
 skin.addSkin(d.defaultSkin);
 for(const name of spineBearSkinNames(kit)){const part=d.findSkin(name);if(part)skin.addSkin(part)}
 s.setSkin(skin);s.setSlotsToSetupPose();r.kitKey=key;
}
// The model remains authoritative: pose is synchronized to simulation time,
// not wall time. Pausing/choosing cards freezes the skeleton and its FX.
export function drawSpineBear(scene,g,opts={}){
 const kit=g.equipmentBuild?.slots||{};
 if(!scene.spineBearReady||!canLoadSpineBear(scene)||!spineBearSupported(g.hero,kit)){clearSpineBear(scene);return false}
 let r=scene.spineBear;
 try{
  r??=createSpineBear(scene);const {root,fx}=r,p=g.player,base=scene.hero,s=root.skeleton,pose=spineBearPose(g,opts);
  setKit(r,kit);
  if(r.action!==pose.action){r.track=root.animationState.setAnimation(0,pose.action,false);r.track.mixDuration=0;r.action=pose.action}
  r.track.trackTime=pose.f*r.track.animation.duration;root.animationState.apply(s);
  s.color.set(1,p.hurt>0?.77:1,p.hurt>0?.80:1,1);
  s.updateWorldTransform(globalThis.spine.Physics.update);
  const size=.235,sx=size*clamp((base.displayWidth||73)/73,.72,1.36)*(p.face<0?-1:1),sy=size*clamp((base.displayHeight||75.3)/75.3,.72,1.36),rot=base.rotation||0;
  const b=s.getBoundsRect(),bounds={left:b.x,right:b.x+b.width,top:-b.y-b.height,bottom:-b.y};
  const safe=fittedSafePlacement(base.x,base.y+4,400,g.height||680,sx,sy,rot,bounds);
  root.setPosition(safe.x,safe.y).setScale(sx,sy).setRotation(rot).setVisible(true);
  r.pose=pose;r.placement=safe;fx.clear();
  // Effects anchored to actual skeleton sockets, not to a floating gear icon.
  const point=name=>{const n=s.findBone(name),v={x:n.worldX,y:n.worldY};root.skeletonToPhaserWorldCoordinates(v);return v};
  if(!opts.reduced&&p.moving&&kit.boots==='frost-boots')for(let i=0;i<3;i++){const a=(g.t*2+i/3)%1,v=point(i%2?'L-foot':'R-foot'),x=v.x-a*9*(p.face<0?-1:1),y=v.y+a*3,z=1.2*(1-a)+.3;fx.fillStyle(0xbcefff,(1-a)*.66);fx.fillTriangle(x-z,y,x,y-z*1.8,x+z,y);fx.fillTriangle(x-z,y,x,y+z*1.2,x+z,y)}
  if(!opts.reduced&&p.cast>0&&kit.focus){const bone=s.findBone('grip'),tip=s.getAttachmentByName('cast-point','tip');if(tip){const v=tip.computeWorldPosition(bone,new globalThis.spine.Vector2());root.skeletonToPhaserWorldCoordinates(v);const a=clamp(p.cast*4,0,1);
   if(kit.focus==='frost-focus'){fx.fillStyle(0xc6f8ff,a*.8);for(let i=0;i<4;i++){const q=i*Math.PI/2+g.t*8;fx.fillCircle(v.x+Math.cos(q)*5,v.y+Math.sin(q)*5,1.3)}}
   else{const c=point('chest');fx.lineStyle(1.4,0xffcf64,a*.9);fx.beginPath();fx.moveTo(c.x,c.y);for(let i=1;i<5;i++){const k=i/5;fx.lineTo(c.x+(v.x-c.x)*k+Math.sin(i*9+g.t*50)*2,c.y+(v.y-c.y)*k+Math.cos(i*7)*2)}fx.lineTo(v.x,v.y);fx.strokePath()}
  }}
  base.setVisible(false);return true;
 }catch(e){console.warn('Spine bear rendering fallback',e.message);scene.spineBearReady=false;clearSpineBear(scene);return false}
}
