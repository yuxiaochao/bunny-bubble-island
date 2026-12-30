/** V53: shared articulated character rig, skin/slot attachments as described in
 * https://esotericsoftware.com/spine-skins. Native Phaser transforms only,
 * no external runtime/license or gameplay/physics changes. The fitting room
 * and battle attachments come from the same painted canonical mannequin.
 */
import {drawSpineBear,clearSpineBear} from './bubble-spine-bear.mjs?v=550';
import {fittedTextures,drawFitted,clearFitted} from './fitted-bear.mjs?v=542';
import {RIG_ART} from './bubble-rig-art.mjs?v=542';
const HEROES=['hero','bear','cat'],SETS=['frost','thunder','star','guardian'];
const heroId=id=>HEROES.includes(id)?id:'hero';
export const rigTextureIds=id=>['rig-v53-'+heroId(id)];
const ROOT=[200,461];
const BONES={
 back:[200,303],body:[200,338],head:[200,280],
 leftArm:[151,313],rightArm:[249,313],leftLeg:[157,405],rightLeg:[243,405]
};
const ORDER=['cape','wings','leg-l','boot-l','leg-r','boot-r','arm-l','armor-l','body','armor-body','focus','arm-r','armor-r','head','helmet'];
const SLOTDATA={
 cape:'back',wings:'back','leg-l':'leftLeg','boot-l':'leftLeg','leg-r':'rightLeg','boot-r':'rightLeg',
 'arm-l':'leftArm','armor-l':'leftArm',body:'body','armor-body':'body',focus:'rightArm','arm-r':'rightArm','armor-r':'rightArm',head:'head',helmet:'head'
};
const slotSet=(slots,key)=>{
 const id=slots?.[key],set=typeof id==='string'?id.split('-')[0]:null;
 return SETS.includes(set)&&id===set+'-'+key?set:null;
};
export function rigAttachmentPlan(hero,slots={},expression='idle'){
 const h=heroId(hero),art=RIG_ART[h],head=art['head-'+expression]?'head-'+expression:'head-idle';
 const c=slotSet(slots,'cape'),w=slotSet(slots,'wings'),a=slotSet(slots,'armor'),b=slotSet(slots,'boots'),f=slotSet(slots,'focus'),helmet=slotSet(slots,'helmet');
 const names={cape:c&&c+'-cape',wings:w&&w+'-wings','leg-l':'leg-l','boot-l':b&&b+'-boots-l','leg-r':'leg-r','boot-r':b&&b+'-boots-r','arm-l':'arm-l','armor-l':a&&a+'-armor-l',body:'body','armor-body':a&&a+'-armor-body',focus:f&&f+'-focus','arm-r':'arm-r','armor-r':a&&a+'-armor-r',head,helmet:helmet&&helmet+'-helmet'};
 return ORDER.map(slot=>({slot,bone:SLOTDATA[slot],frame:names[slot],registered:names[slot]?art[names[slot]]:null}));
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const transform=(angle=0,x=0,y=0,sx=1,sy=1)=>({angle,x,y,sx,sy});
/** Pure pose controls: independent shoulders, hips, head and back. All clothing
 * and weapon attachments on a bone receive the exact same transform. */
export function rigPose(g,{terrain=null,outcome=false,reduced=false}={}){
 const p=g.player, moving=!!(p.moving||p.dash>0),t=g.t||0,phase=(p.motion||0)*11,
 stride=moving?Math.sin(phase):0,lift=moving?Math.cos(phase):0,
 amount=reduced?.6:1,cast=Math.min(1,Math.max(0,(p.cast||0)*3)),hurt=(p.hurt||0)>0,
 type=terrain?.type,win=outcome&&g.status==='won',lost=outcome&&g.status!=='won';
 let expression=hurt||lost?'hurt':win?'happy':type==='spring'?'spring':(type==='heal'||type==='tide')?'happy':type==='ice'?'ice':cast>0?'cast':'idle';
 let la=amount*(stride*.29),ra=amount*(-stride*.30-cast*.32),ll=amount*(stride*.28),rl=amount*(-stride*.28);
 let lx=0,rx=0,ly=-Math.max(0,lift)*10*amount,ry=-Math.max(0,-lift)*10*amount,lean=amount*stride*.055,head=amount*stride*.035;
 if(type==='spring'&&!hurt){la=.64*amount;ra=-.64*amount;ll=.35*amount;rl=-.35*amount;ly=ry=-10*amount;head=-.07*amount;}
 if(type==='ice'&&!hurt){la=.24*amount;ra=-.28*amount;ll=-.12*amount;rl=.12*amount;ly=ry=0;head=clamp((p.iceVX||0)*.04,-.10,.10)*amount;}
 if((type==='heal'||type==='tide')&&!hurt){la=.13*amount;ra=-.13*amount;head=.025*amount;}
 if(hurt||lost){la=.35*amount;ra=-.31*amount;ll=rl=0;ly=ry=0;head=-.11*amount;lean=-.11*amount;}
 if(win){la=.70*amount;ra=-.70*amount;ll=.19*amount;rl=-.19*amount;head=Math.sin(t*3)*.055*amount;}
 if(p.dash>0){lean=.16*amount;ll=.31*amount;rl=-.31*amount;ly=-6*amount;ry=-6*amount;}
 const sway=reduced?0:Math.sin(moving?phase*.70:t*2.6);
 const rig={expression,lean,face:p.face<0?-1:1,bones:{body:transform(),head:transform(head,0,(moving?-1:Math.sin(t*3)*1.3)*amount),
   leftArm:transform(la),rightArm:transform(ra),leftLeg:transform(ll,lx,ly),rightLeg:transform(rl,rx,ry),
   back:transform(sway*.035,0,0,1+.018*sway,1)}};
 return rig;
}
function registerFrames(scene,hero){
 const key=rigTextureIds(hero)[0],texture=scene.textures.get(key),frames=RIG_ART[hero];
 if(!scene.textures.exists(key)||!texture)return null;
 for(const [name,data] of Object.entries(frames)){
  if(!texture.has(name))texture.add(name,0,...data.frame);
 }
 return key;
}
export function clearCharacterRig(scene){
 if(scene?.characterRig)scene.characterRig.root.setVisible(false);clearFitted(scene);clearSpineBear(scene);
}
function createRig(scene,hero,key){
 if(scene.characterRig){scene.characterRig.root.destroy();scene.characterRig=null;}
 const root=scene.add.container(0,0).setDepth(10).setVisible(false).setName('character-rig');
 const parts=new Map();
 for(const slot of ORDER){const img=scene.add.image(0,0,key,'head-idle').setName('rig-'+slot).setVisible(false);root.add(img);parts.set(slot,img);}
 const rig={root,parts,hero,key};scene.characterRig=rig;return rig;
}
/** Draw one articulated actor, with no floating legacy gear sprites. Each
 * frame is packed into the single loaded texture for this animal. Absolute
 * artwork registration is converted into the origin of the correct bone. */
export function drawCharacterRig(scene,g,{terrain=null,outcome=false,reduced=false}={}){
 if(!scene?.hero||!g?.player)return false;
 if(drawSpineBear(scene,g,{terrain,outcome,reduced})){clearFitted(scene);if(scene.characterRig)scene.characterRig.root.setVisible(false);return true;}
 if(drawFitted(scene,g,{terrain,outcome,reduced})){if(scene.characterRig)scene.characterRig.root.setVisible(false);return true;}
 const hero=heroId(g.hero),key=rigTextureIds(hero)[0];
 if(!scene.textures.exists(key)){clearCharacterRig(scene);return false;}
 let rig=scene.characterRig;
 if(!rig||rig.hero!==hero){if(!registerFrames(scene,hero)){clearCharacterRig(scene);return false;}rig=createRig(scene,hero,key);}
 const base=scene.hero,p=g.player,pose=rigPose(g,{terrain,outcome,reduced}),kit=g.equipmentBuild?.slots||{};
 const scalar=hero==='hero'?.165:.190;
 // Preserve original sprite's world registration, hit squash and terrain jump.
 const xscale=clamp((base.displayWidth||73)/73,.72,1.36),yscale=clamp((base.displayHeight||75.3)/75.3,.72,1.36);
 rig.root.setPosition(base.x,base.y).setRotation((base.rotation||0)+pose.lean*pose.face).setScale(scalar*xscale*pose.face,scalar*yscale).setVisible(true);
 const plan=rigAttachmentPlan(hero,kit,pose.expression);
 for(const part of plan){
  const img=rig.parts.get(part.slot);
  if(!part.frame||!part.registered){img.setVisible(false);continue;}
  const [rx,ry,rw,rh]=part.registered.rect, [bx,by]=BONES[part.bone],bone=pose.bones[part.bone];
  if(img.frame.name!==part.frame||img.texture.key!==key)img.setTexture(key,part.frame);
  img.setOrigin((bx-rx)/rw,(by-ry)/rh).setDisplaySize(rw*bone.sx,rh*bone.sy)
    .setPosition(bx-ROOT[0]+bone.x,by-ROOT[1]+bone.y).setRotation(bone.angle).setVisible(true);
  if(p.hurt>0)img.setTint(0xffb4bc);else img.clearTint();
 }
 base.setVisible(false);
 return true;
}
