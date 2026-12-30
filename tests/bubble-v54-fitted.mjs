import test from 'node:test';import assert from 'node:assert/strict';
import {fittedPlan,fittedSupported,fittedPose} from '../web/fitted-bear.mjs';
import {BAKED} from '../web/fitted-motion.mjs';
test('fitted skins replace underlying body, legs and arms and support independent slot selection',()=>{
 const k={armor:'frost-armor',boots:'thunder-boots',focus:'frost-focus'};
 assert.equal(fittedPlan(k).body,'frost-armor-body');assert.equal(fittedPlan(k)['arm-r'],'frost-armor-r');assert.equal(fittedPlan(k)['leg-r'],'thunder-boots-flat-r');assert.equal(fittedPlan(k).wings,null);
 assert.equal(fittedPlan({}).body,'body');assert.equal(fittedPlan({}).focus,null);assert.equal(fittedSupported('bear',k),true);assert.equal(fittedSupported('cat',k),true);assert.equal(fittedSupported('bear',{wings:'star-wings'}),true);
});
test('all live poses select available frames, true alternate raised-foot and planted-foot drawings',()=>{
 const kit={armor:'frost-armor',boots:'thunder-boots',focus:'frost-focus',wings:'thunder-wings',helmet:'frost-helmet',cape:'frost-cape'};
 for(const action of BAKED.actions)for(let i=0;i<BAKED.count;i++)for(const k of [kit,{},Object.fromEntries(['armor','boots','cape','wings','helmet','focus'].map((k,i)=>[k,['frost','thunder','star','guardian'][i%4]+'-'+k])),Object.fromEntries(['armor','boots','cape','wings','helmet','focus'].map(k=>[k,'star-'+k])),Object.fromEntries(['armor','boots','cape','wings','helmet','focus'].map(k=>[k,'guardian-'+k]))])for(const p of Object.values(fittedPlan(k,action,i)))if(p)assert.ok(BAKED.frames[action+'-'+i+'/'+p],action+' '+i+' '+p);
 assert.equal(fittedPlan(kit,'run',0)['leg-r'],'thunder-boots-r');assert.equal(fittedPlan(kit,'run',4)['leg-l'],'thunder-boots-lift-l');assert.equal(fittedPlan(kit,'hurt').head,'head-hurt');
 assert.equal(fittedPose({player:{moving:true,cast:.1,motion:.4},t:1}).action,'run-cast');
});
test('edge visual fitting keeps full registered silhouette inside arena at all rotations, no model mutation',async()=>{
 const {fittedEnvelope,fittedSafePlacement}=await import('../web/fitted-bear.mjs');
 const kit={armor:'frost-armor',boots:'thunder-boots',focus:'frost-focus',wings:'thunder-wings',helmet:'frost-helmet',cape:'frost-cape'},b=fittedEnvelope(kit);
 for(const x of [22,200,378])for(const y of [23,210,538])for(const sx of [-.4,.4])for(const angle of [-.12,0,.12]){
  const p=fittedSafePlacement(x,y,400,568,sx,.4,angle,b);
  assert.ok(p.x+p.loX>=1.999&&p.x+p.hiX<=398.001&&p.y+p.loY>=1.999&&p.y+p.hiY<=566.001);
 }
 const p=fittedSafePlacement(200,280,400,568,.4,.4,0,b);assert.equal(p.dx,0);assert.equal(p.dy,0);
});
test('cold-load only downloads common plus worn outfit banks',async()=>{
 const {fittedTextureIds}=await import('../web/fitted-bear.mjs');
 assert.deepEqual(fittedTextureIds('bear',{}),['fitted-motion-0']);
 assert.deepEqual(fittedTextureIds('bear',{armor:'frost-armor'}),['fitted-motion-0','fitted-motion-1']);
 assert.deepEqual(fittedTextureIds('bear',{cape:'thunder-cape'}),['fitted-motion-0','fitted-motion-2']);
 assert.equal(fittedTextureIds('bear',{cape:'thunder-cape',armor:'frost-armor'}).length,3);
 assert.deepEqual(fittedTextureIds('bear',{armor:'star-armor'}),['fitted-motion-0','fitted-motion-3']);assert.deepEqual(fittedTextureIds('bear',{armor:'guardian-armor'}),['fitted-motion-0','fitted-motion-4']);
 assert.deepEqual(fittedTextureIds('cat',{}),['fitted-cat-motion-0']);
});
test('hurt badge stays outside face, and stays in field at the ceiling',async()=>{
 const {fittedDamageBadgePosition}=await import('../web/bubble-enemy-art.mjs');
 const stage={left:7,top:105,width:376,height:575},shell={left:0,top:0};
 const p={x:200,y:300,loX:-35,hiX:35,loY:-65,hiY:0};
 const b=fittedDamageBadgePosition(p,stage,shell,400,612);assert.ok(b.y<stage.top+(p.y+p.loY)*575/612);
 const c=fittedDamageBadgePosition({...p,y:67,x:36},stage,shell,400,612);assert.ok(c.x>stage.left+(36+35)*376/400);
});
test('result and home portraits use the same fitted kit and expressions as battle',async()=>{
 const {fittedPortrait}=await import('../web/fitted-portrait.mjs');const k={armor:'frost-armor',focus:'thunder-focus'};
 const won=fittedPortrait('bear',k,'happy','result-art'),hurt=fittedPortrait('bear',k,'hurt');
 assert.match(won,/data-fitted-portrait="head-happy"/);assert.match(hurt,/data-fitted-portrait="head-hurt"/);
 assert.match(won,/data-fitted-portrait="frost-armor-body"/);assert.match(won,/data-fitted-portrait="thunder-focus"/);assert.doesNotMatch(won,/data-fitted-portrait="frost-wings"/);
 assert.match(fittedPortrait('cat',k),/fitted-cat-portrait-idle-frost/);assert.match(fittedPortrait('hero',k),/fitted-rabbit-portrait-idle-frost/);
});
test('each species has independently baked anatomy, tail and four fully compatible equipment banks',async()=>{
 const {FITTED_DATA,fittedTextureIds,fittedEnvelope}=await import('../web/fitted-bear.mjs');
 const sets=['frost','thunder','star','guardian'],slots=['helmet','armor','boots','cape','wings','focus'];
 for(const [hero,data] of Object.entries(FITTED_DATA)){
  for(const s of sets){
   const kit=Object.fromEntries(slots.map(k=>[k,s+'-'+k]));
   assert.equal(fittedTextureIds(hero,kit).length,2);
   for(const action of data.actions)for(let i=0;i<data.count;i++)for(const name of Object.values(fittedPlan(kit,action,i,hero)))if(name)assert.ok(data.frames[action+'-'+i+'/'+name],hero+' '+s+' '+action+' '+name);
  }
  for(const i of [0,1,2,3])for(const j of [0,1,2,3]){const k=Object.fromEntries(slots.map((s,n)=>[s,sets[(n+i+j)%4]+'-'+s]));for(const name of Object.values(fittedPlan(k,'run-cast',4,hero)))if(name)assert.ok(data.frames['run-cast-4/'+name]);}
  const b=fittedEnvelope({},hero);assert.ok(b.top<0);
  if(hero!=='bear')assert.ok(data.frames['run-0/tail']&&data.frames['run-4/tail']);
 }
 assert.notDeepEqual(FITTED_DATA.hero.frames['idle-0/head-idle'],FITTED_DATA.cat.frames['idle-0/head-idle']);
 assert.notDeepEqual(FITTED_DATA.hero.sockets['run-4'],FITTED_DATA.bear.sockets['run-4']);
});
test('new rabbit ears and cat tail stay inside registered silhouette under all directions',async()=>{
 const {fittedEnvelope,fittedSafePlacement}=await import('../web/fitted-bear.mjs');
 for(const hero of ['hero','cat','bear']){
  const slots={helmet:'star-helmet',armor:'guardian-armor',wings:'frost-wings',cape:'thunder-cape',boots:'star-boots',focus:'guardian-focus'},b=fittedEnvelope(slots,hero);
  for(const x of [22,378])for(const y of [23,545])for(const sign of [-1,1]){
   const s=hero==='hero'?.165/.44:.19/.44,p=fittedSafePlacement(x,y,400,568,s*sign,s,.09,b);
   assert.ok(p.x+p.loX>=1.999&&p.x+p.hiX<=398.001&&p.y+p.loY>=1.999&&p.y+p.hiY<=566.001);
  }
 }
});
