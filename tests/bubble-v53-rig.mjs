import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rigAttachmentPlan,rigTextureIds,rigPose,drawCharacterRig,clearCharacterRig} from '../web/bubble-character-rig.mjs';
import {RIG_ART} from '../web/bubble-rig-art.mjs';
import {wardrobeLayers,drawEquipment} from '../web/bubble-equipment.mjs';
const heroes=['hero','bear','cat'],sets=['frost','thunder','star','guardian'],slots=['helmet','armor','boots','cape','wings','focus'];
const kit=s=>Object.fromEntries(slots.map(k=>[k,s+'-'+k]));
test('V53 every role has a single packed actual texture and registered independently cut costume slots',()=>{
 for(const h of heroes){
  assert.deepEqual(rigTextureIds(h),['rig-v53-'+h]);
  const f=readFileSync(new URL('../web/bubble-assets/rig-v53-'+h+'.webp',import.meta.url));assert.equal(f.subarray(8,12).toString(),'WEBP');assert.ok(f.length<400000);
  for(const s of sets){const plan=rigAttachmentPlan(h,kit(s),'hurt');assert.equal(plan.filter(x=>x.frame).length,15);assert.ok(plan.every(x=>x.registered&&x.registered.frame.length===4));}
 }
});
test('V53 mixed equipment maps exactly to the worn slots; no phantom shield, focus or full-set portrait',()=>{
 for(const h of heroes){const a=rigAttachmentPlan(h,{helmet:'frost-helmet',armor:'star-armor',boots:'guardian-boots'});const frame=Object.fromEntries(a.map(x=>[x.slot,x.frame]));assert.equal(frame.helmet,'frost-helmet');assert.equal(frame['armor-body'],'star-armor-body');assert.equal(frame['boot-l'],'guardian-boots-l');assert.equal(frame['boot-r'],'guardian-boots-r');assert.equal(frame.focus,null);assert.equal(frame.wings,null);assert.equal(frame.cape,null);
 const bare=rigAttachmentPlan(h,{}).filter(x=>x.frame).map(x=>x.slot);assert.deepEqual(bare,['leg-l','leg-r','arm-l','body','arm-r','head']);
 }
});
test('V53 head, sleeves, weapon and boots are tied to physical bones, distinct legs animate, reduced motion preserves movement',()=>{
 for(const h of heroes){const p=rigAttachmentPlan(h,kit('frost'));const m=Object.fromEntries(p.map(x=>[x.slot,x.bone]));assert.equal(m.helmet,m.head);assert.equal(m['armor-l'],m['arm-l']);assert.equal(m['armor-r'],m['arm-r']);assert.equal(m.focus,m['arm-r']);assert.equal(m['boot-l'],m['leg-l']);assert.equal(m['boot-r'],m['leg-r']);assert.notEqual(m['boot-l'],m['boot-r']);}
 const g={t:1,player:{face:1,moving:true,motion:.17,cast:0,hurt:0}},copy=JSON.stringify(g),a=rigPose(g),b=rigPose({...g,player:{...g.player,motion:.44}});assert.notEqual(a.bones.leftLeg.angle,b.bones.leftLeg.angle);assert.equal(a.bones.leftLeg.angle,-a.bones.rightLeg.angle);assert.equal(JSON.stringify(g),copy);
 assert.equal(rigPose(g,{terrain:{type:'spring'}}).expression,'spring');assert.equal(rigPose(g,{terrain:{type:'heal'}}).expression,'happy');assert.equal(rigPose(g,{terrain:{type:'ice'}}).expression,'ice');assert.equal(rigPose({...g,player:{...g.player,hurt:.2}}).expression,'hurt');assert.equal(rigPose({...g,status:'won'},{outcome:true}).expression,'happy');assert.equal(rigPose({...g,player:{...g.player,cast:.2}}).expression,'cast');
});
test('V53 actual game code loads the same rig at the gate and hides legacy gear and base sprite',()=>{
 const main=readFileSync(new URL('../web/bubble.mjs',import.meta.url),'utf8');const assets=readFileSync(new URL('../web/bubble-assets-plan.mjs',import.meta.url),'utf8');assert.match(assets,/\.\.\.rigTextureIds\(character\)/);assert.match(main,/drawCharacterRig\(this,g/);assert.match(main,/attachments:false/);assert.match(main,/clearCharacterRig\(this\)/);
 const code=readFileSync(new URL('../web/bubble-character-rig.mjs',import.meta.url),'utf8');assert.match(code,/base.setVisible\(false\)/);
});
