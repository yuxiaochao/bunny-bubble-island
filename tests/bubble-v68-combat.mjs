import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {SkeletonJson,Skeleton,AnimationState,AnimationStateData,Physics} from '@esotericsoftware/spine-core';
import {spineBearPose} from '../dist/bubble-spine-bear.mjs';
import {contactPose,WEAPON_CONTACT} from '../dist/bubble-v61-combat-fx.mjs';
import {dangerStyle,hazardMaterialAssets,warmHazardArt} from '../dist/bubble-ground-fx.mjs';
test('actual licensed skeleton: contact and run-cast wrist rises naturally from elbow for three partners, with stable arm length',()=>{
 for(const [dir,name] of [['spine-bear-v56','bear'],['spine-rabbit-v57','rabbit'],['spine-cat-v58','cat']]){
  const raw=JSON.parse(fs.readFileSync(new URL('../web/bubble-assets/'+dir+'/'+name+'.json',import.meta.url)));raw.slots=[];raw.skins=[];for(const a of Object.values(raw.animations)){delete a.slots;delete a.attachments;delete a.drawOrder;delete a.events;}
  const data=new SkeletonJson({}).readSkeletonData(raw),s=new Skeleton(data),state=new AnimationState(new AnimationStateData(data));
  for(const act of ['cast','run-cast'])for(let i=0;i<=20;i++){
   const f=act==='cast'?.40+i*.30/20:i/20;s.setToSetupPose();const entry=state.setAnimation(0,act,false);entry.trackTime=f*entry.animation.duration;state.apply(s);s.updateWorldTransform(Physics.update);
   const a=s.findBone('R-upper'),b=s.findBone('R-elbow'),c=s.findBone('R-hand');
   assert.ok(c.worldY>=b.worldY+7,dir+' '+act+' '+f+' wrist rises');assert.ok(c.worldX>b.worldX+10,dir+' hand ahead');
   assert.ok(Math.abs(Math.hypot(c.worldX-b.worldX,c.worldY-b.worldY)-b.data.length)<.01,'forearm bone length stable');
   const grip=s.findBone('grip');assert.ok(grip.worldX>c.worldX&&grip.worldY>c.worldY-2);
  }
 }
 assert.equal(spineBearPose({t:1,weapon:'giant',player:{cast:.32,hurt:0,moving:false}}).f,.45);
});
test('weapon-specific localized contact holds then decays, without mutating model or global time',()=>{
 const e={impact:.15,impactAt:5,impactWeapon:'giant',x:1,y:2};const before=JSON.stringify(e);
 assert.equal(contactPose(e,5.055).strength,1);assert.ok(contactPose(e,5.13).strength<.5);assert.ok(contactPose(e,5.15).strength<1e-6);
 assert.ok(WEAPON_CONTACT.giant.hold>WEAPON_CONTACT.star.hold);assert.ok(WEAPON_CONTACT.giant.recoil>WEAPON_CONTACT.crystal.recoil);assert.ok(contactPose(e,5.055,true).strength<1);assert.equal(JSON.stringify(e),before);
});
test('four painted hazard materials are transparent lightweight WebP and exact damage footprint unchanged',async()=>{
 for(const [kind,name] of [['goo','amber'],['spore','spore'],['freeze','frost'],['coral','coral']]){
  const h={kind,x:30,y:40,r:27,age:.7,warn:1,life:1.5,used:false};const original=JSON.stringify(h),style=dangerStyle(h);assert.equal(style.material,'danger-v68-'+name);assert.equal(style.diameter,54);assert.equal(style.progress,.7);assert.equal(JSON.stringify(h),original);
  const bytes=fs.readFileSync(new URL('../web/bubble-assets/'+style.material+'.webp',import.meta.url));assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.ok(bytes.length<40000);
 }
 assert.deepEqual(hazardMaterialAssets('3-1'),['danger-v68-amber','danger-v68-frost']);
 const result=await warmHazardArt({exists:()=>false},{request:async()=>{throw Error('offline')}},x=>x,['danger-v68-frost']);assert.equal(result[0].status,'rejected');
});
