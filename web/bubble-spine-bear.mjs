import {worldView} from './bubble-open-world.mjs?v=542';
/** V55: official Spine 4.2 runtime, independently authored continuous skin, real
 * head-following crown mesh and per-slot equipment. Gameplay stays in model. */
import {fittedSafePlacement} from './fitted-bear.mjs?v=542';
const RIGS={bear:{data:'bear-organic-v56',atlas:'bear-organic-atlas-v56',dir:'spine-bear-v56',file:'bear',size:.235},hero:{data:'rabbit-organic-v57',atlas:'rabbit-organic-atlas-v57',dir:'spine-rabbit-v57',file:'rabbit',size:.215},cat:{data:'cat-organic-v58',atlas:'cat-organic-atlas-v58',dir:'spine-cat-v58',file:'cat',size:.215}};
const FAMILIES=['frost','thunder','star','guardian'],SLOTS=['helmet','armor','boots','cape','wings','focus'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function spineBearSupported(hero,slots={}){
 return hero==='bear'&&spineCharacterSupported(hero,slots);
}
export function spineCharacterSupported(hero,slots={}){
 return Object.hasOwn(RIGS,hero)&&Object.entries(slots||{}).every(([slot,id])=>!id||(SLOTS.includes(slot)&&FAMILIES.some(s=>id===s+'-'+slot)));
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
 else if(terrain?.type==='heal'||terrain?.type==='tide'){action='happy';f=clamp(terrain.progress||0,0,.999)}
 else if(p.moving||p.dash>0){action=p.cast>0?'run-cast':'run';f=((p.motion||0)*1.8)%1}
 else if(p.cast>0){action='cast';f=clamp(.45+.55*(1-p.cast/(g.weapon==='giant'?.32:.18)),.45,.98)}
 else if(g.weapon==='giant'&&p.charge>0){action='cast';f=.04+.20*clamp(p.charge,0,1)}
 if(reduced&&action==='idle')f=0;
 return {action,f};
}
export function canLoadSpineBear(scene){
 return !!(scene?.spine&&scene.game?.renderer?.type===globalThis.Phaser?.WEBGL&&typeof scene.load?.spineJson==='function'&&typeof scene.add?.spine==='function');
}
export const spineReady=(scene,hero)=>!!scene?.spineRigReady?.[hero];
export async function prepareSpineBear(scene,hero='bear'){
 const cfg=RIGS[hero];if(!cfg||!canLoadSpineBear(scene))return false;
 if(spineReady(scene,hero))return true;
 const ready=scene.spineRigReady??={},pending=scene.spineRigLoading??={};
 if(pending[hero])return pending[hero];
 const url='./bubble-assets/'+cfg.dir+'/';
 const loadVariant=(atlasKey,atlasFile)=>new Promise(resolve=>{
  const loader=scene.load;let bad=false;
  const error=()=>{bad=true};
  const finish=()=>{
   loader.off('loaderror',error);
   let valid=false;
   try{if(!bad){const data=scene.spine.getSkeletonData(cfg.data,atlasKey);valid=FAMILIES.every(f=>!!data?.findSkin(f+'-helmet'))}}catch(e){console.warn('Spine character assets unavailable',e.message)}
   if(valid){(scene.spineRigAtlas??={})[hero]=atlasKey;ready[hero]=true;}resolve(valid);
  };
  loader.on('loaderror',error);loader.once('complete',finish);
  try{loader.spineJson(cfg.data,url+cfg.file+'.json',{timeout:20000});loader.spineAtlas(atlasKey,url+atlasFile,false,{timeout:20000});loader.start()}
  catch(e){bad=true;loader.off('complete',finish);finish();}
 });
 // Prefer the pixel-identical lossless WebP. A failed browser decoder or
 // texture load can still use the original PNG atlas, before legacy fallback.
 pending[hero]=loadVariant(cfg.atlas,cfg.file+'-v60.atlas').then(ok=>ok||loadVariant(cfg.atlas+'-png',cfg.file+'.atlas')).finally(()=>{delete pending[hero]});
 return pending[hero];
}
export function clearSpineBear(scene){if(scene?.spineBear){scene.spineBear.root.setVisible(false);scene.spineBear.fx.clear();}}
export const visibleSpineBear=scene=>scene?.spineBear?.root?.visible?scene.spineBear.root:null;
function createSpineBear(scene,hero){
 const cfg=RIGS[hero];const root=scene.add.spine(0,0,cfg.data,scene.spineRigAtlas?.[hero]||cfg.atlas).setDepth(10).setVisible(false).setName('spine-'+cfg.file);
 root.animationState.timeScale=0;root.animationStateData.defaultMix=0;
 const fx=scene.add.graphics().setDepth(10.1);return scene.spineBear={root,fx,hero,kitKey:null,action:null,track:null,placement:null};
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
 if(!spineReady(scene,g.hero)||!canLoadSpineBear(scene)||!spineCharacterSupported(g.hero,kit)){clearSpineBear(scene);return false}
 let r=scene.spineBear;
 try{
  if(r&&r.hero!==g.hero){r.root.destroy();r.fx.destroy();r=scene.spineBear=null;}
  r??=createSpineBear(scene,g.hero);const {root,fx}=r,p=g.player,base=scene.hero,s=root.skeleton,pose=spineBearPose(g,opts);
  setKit(r,kit);
  if(r.action!==pose.action){r.track=root.animationState.setAnimation(0,pose.action,false);r.track.mixDuration=0;r.action=pose.action}
  r.track.trackTime=pose.f*r.track.animation.duration;root.animationState.apply(s);
  const arm=s.findIkConstraint('R-arm-ik');if(arm)arm.bendDirection=pose.action==='cast'||pose.action==='run-cast'?1:-1;
  s.color.set(1,p.hurt>0?.77:1,p.hurt>0?.80:1,1);
  s.updateWorldTransform(globalThis.spine.Physics.update);
  const size=RIGS[g.hero].size,sx=size*clamp((base.displayWidth||73)/73,.72,1.36)*(p.face<0?-1:1),sy=size*clamp((base.displayHeight||75.3)/75.3,.72,1.36),rot=base.rotation||0;
  const b=s.getBoundsRect(),bounds={left:b.x,right:b.x+b.width,top:-b.y-b.height,bottom:-b.y};
  const v=worldView(g),safe=fittedSafePlacement(base.x-v.x,base.y+4-v.y,400,g.height||680,sx,sy,rot,bounds);safe.x+=v.x;safe.y+=v.y;
  root.setPosition(safe.x,safe.y).setScale(sx,sy).setRotation(rot).setVisible(true);
  r.pose=pose;r.placement=safe;fx.clear();
  // Effects anchored to actual skeleton sockets, not to a floating gear icon.
  const point=name=>{const n=s.findBone(name),v={x:n.worldX,y:n.worldY};root.skeletonToPhaserWorldCoordinates(v);return v};
  if(!opts.reduced&&p.moving&&kit.boots==='frost-boots')for(let i=0;i<3;i++){const a=(g.t*2+i/3)%1,v=point(i%2?'L-foot':'R-foot'),x=v.x-a*9*(p.face<0?-1:1),y=v.y+a*3,z=1.2*(1-a)+.3;fx.fillStyle(0xbcefff,(1-a)*.66);fx.fillTriangle(x-z,y,x,y-z*1.8,x+z,y);fx.fillTriangle(x-z,y,x,y+z*1.2,x+z,y)}
  if(!opts.reduced&&p.cast>0&&kit.focus){const bone=s.findBone('grip'),tip=s.getAttachmentByName('cast-point','tip');if(tip){const v=tip.computeWorldPosition(bone,new globalThis.spine.Vector2());root.skeletonToPhaserWorldCoordinates(v);const a=clamp(p.cast*4,0,1);
   if(kit.focus==='frost-focus'){fx.fillStyle(0xc6f8ff,a*.8);for(let i=0;i<4;i++){const q=i*Math.PI/2+g.t*8;fx.fillCircle(v.x+Math.cos(q)*5,v.y+Math.sin(q)*5,1.3)}}
   else if(kit.focus==='thunder-focus'){const c=point('chest');fx.lineStyle(1.4,0xffcf64,a*.9);fx.beginPath();fx.moveTo(c.x,c.y);for(let i=1;i<5;i++){const k=i/5;fx.lineTo(c.x+(v.x-c.x)*k+Math.sin(i*9+g.t*50)*2,c.y+(v.y-c.y)*k+Math.cos(i*7)*2)}fx.lineTo(v.x,v.y);fx.strokePath()}
   else if(kit.focus==='star-focus'){fx.fillStyle(0xffe8ae,a*.82);for(let i=0;i<3;i++){const q=i*2.094+g.t*7,x=v.x+Math.cos(q)*6,y=v.y+Math.sin(q)*6,k=1.3+a;fx.fillTriangle(x-k,y,x,y-k*1.7,x+k,y);fx.fillTriangle(x-k,y,x,y+k*1.7,x+k,y)}}
   else if(kit.focus==='guardian-focus'){fx.fillStyle(0xc1efa0,a*.78);for(let i=0;i<3;i++){const q=i*2.094+g.t*6,x=v.x+Math.cos(q)*5,y=v.y+Math.sin(q)*5;fx.fillEllipse(x,y,3.6,1.8)}}
  }}
  if(!opts.reduced&&g.equipmentBuild?.star?.charge&&(kit.armor==='star-armor'||kit.focus==='star-focus')){
   const c=point('chest'),n=g.equipmentProc?.starCharge||0,burst=(g.effects||[]).filter(e=>e.type==='gear-star').reduce((a,e)=>Math.max(a,Math.min(1,e.ttl/.78)),0);
   for(let i=0;i<Math.min(n,3);i++){const q=g.t*2+i*2.094,x=c.x+Math.cos(q)*7,y=c.y+Math.sin(q)*4;fx.fillStyle(0xffedb2,.55);fx.fillCircle(x,y,1.25)}
   if(burst>0){fx.lineStyle(1.4,0xffdf8e,burst*.85);fx.strokeCircle(c.x,c.y,4+3*burst);fx.fillStyle(0xfff2c1,burst*.85);fx.fillCircle(c.x,c.y,2+burst)}
  }
  if(!opts.reduced&&g.equipmentBuild?.guardian?.ward&&(kit.armor==='guardian-armor'||kit.focus==='guardian-focus')){
   const c=point('chest'),burst=(g.effects||[]).filter(e=>e.type==='gear-guardian').reduce((a,e)=>Math.max(a,Math.min(1,e.ttl/.75)),0);
   if(burst>0){fx.lineStyle(1.4,0xe2f7c7,burst*.84);fx.strokeEllipse(c.x,c.y,12+burst*4,16);fx.fillStyle(0x99d69c,burst*.8);fx.fillTriangle(c.x-2,c.y,c.x,c.y-4,c.x+2,c.y);fx.fillTriangle(c.x-2,c.y,c.x,c.y+4,c.x+2,c.y)}
  }
  // Keep the illustrated armor and wings intact. The accents follow the
  // animated chest/back/cape sockets, and flare on confirmed set procs.
  if(!opts.reduced&&(kit.armor||kit.wings)){
   const c=point('chest'),back=point('back'),cape=point('cape-mid'),side=p.face<0?-1:1;
   const proc=set=>(g.effects||[]).filter(e=>e.type==='gear-'+set).reduce((n,e)=>Math.max(n,e.ttl/e.max),0);
   const diamond=(x,y,r,color,alpha)=>{fx.fillStyle(color,alpha).fillTriangle(x-r,y,x,y-r*1.7,x+r,y);fx.fillTriangle(x-r,y,x,y+r*1.7,x+r,y);};
   for(const [part,at] of [[kit.armor,c],[kit.wings,back]]){
    if(!part)continue;const set=part.split('-')[0],wing=part.endsWith('wings'),power=proc(set),pulse=Math.max(power,p.dash>0&&wing?.75:0),phase=g.t*(set==='thunder'?8:3),width=wing?16:7;
    if(set==='frost'){for(let i=0;i<3;i++){const q=(phase*.15+i/3)%1,x=at.x+(i-1)*width*.62-side*q*4,y=at.y+(wing?8:2)-q*8;diamond(x,y,1.1+pulse*1.2,0xd5faff,(1-q)*(.38+pulse*.52));}}
    else if(set==='thunder'){const a=.25+pulse*.65;if(pulse>0||Math.sin(phase)>0.65){fx.lineStyle(1.2+pulse*.6,0xffda70,a);fx.beginPath().moveTo(at.x-width,at.y+3).lineTo(at.x-width*.3,at.y-2).lineTo(at.x+Math.sin(phase)*3,at.y+4).lineTo(at.x+width,at.y-4).strokePath();}}
    else if(set==='star'){for(let i=0;i<3;i++){const q=phase+i*2.094;diamond(at.x+Math.cos(q)*width,at.y+Math.sin(q)*5,1.1+pulse*1.4,0xffebb5,.42+pulse*.48);}}
    else if(set==='guardian'){for(let i=0;i<2;i++){const q=phase+i*3.14,x=at.x+Math.cos(q)*width,y=at.y+Math.sin(q)*5;fx.fillStyle(0xc1edb1,.5+pulse*.42).fillEllipse(x,y,3.5+pulse*2,1.7+pulse);}}
   }
  }
  base.setVisible(false);return true;
 }catch(e){console.warn('Spine bear rendering fallback',e.message);scene.spineRigReady[g.hero]=false;clearSpineBear(scene);return false}
}
