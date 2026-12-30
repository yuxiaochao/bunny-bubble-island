import test from 'node:test';
import assert from 'node:assert/strict';
import {FITTED_DATA, fittedPlan, fittedLegBox, FITTED_LEG_Y, FITTED_LEG_SHIFT} from '../web/fitted-bear.mjs';
import {fittedWardrobe, fittedPortrait, fittedPortraitUrls} from '../web/fitted-portrait.mjs';
import {asset} from '../web/bubble-assets-plan.mjs';
test('three anatomies: detached knee is refit under the hip, all poses and every boot choice retain the same registered stride',()=>{
 const choices=[undefined,'frost','thunder','star','guardian'];
 for(const [hero,d] of Object.entries(FITTED_DATA))for(const action of d.actions)for(let frame=0;frame<d.count;frame++)for(const a of choices)for(const b of choices){
  const kit={...(a?{armor:a+'-armor'}:{}),...(b?{boots:b+'-boots'}:{})},plan=fittedPlan(kit,action,frame,hero),token=action+'-'+frame;
  const body=d.frames[token+'/'+plan.body];
  for(const slot of ['leg-l','leg-r']){
   const raw=d.frames[token+'/'+plan[slot]],fit=fittedLegBox(raw,slot);
   assert.ok(raw&&body);
   assert.equal(fit.h,raw[4]*FITTED_LEG_Y);
   assert.equal(fit.y,raw[6]+FITTED_LEG_SHIFT);
   assert.ok(fit.y<body[6]+body[4]+2,hero+' '+token+' '+slot+' '+a+' '+b);
   assert.ok(fit.y+fit.h>body[6]+body[4]-5);
  }
 }
});
test('home, workshop, happy and hurt use the same compact paw and boot fit, new shared assets are cache-busted',()=>{
 for(const hero of Object.keys(FITTED_DATA))for(const boots of [undefined,'frost','thunder','star','guardian']){
  const k={armor:'frost-armor',...(boots?{boots:boots+'-boots'}:{})};
  for(const action of ['idle','happy','hurt']){
   const html=fittedPortrait(hero,k,action);assert.equal((html.match(/scaleY\(0\.78\)/g)||[]).length,2);
   assert.ok(fittedPortraitUrls(hero,k,[action]).some(x=>x.endsWith('common.webp?v=541')));
  }
  assert.equal((fittedWardrobe(hero,k).match(/scaleY\(0\.78\)/g)||[]).length,2);
 }
 for(const key of ['fitted-motion-0','fitted-cat-motion-0','fitted-rabbit-motion-0'])assert.ok(asset(key).endsWith('.webp?v=541'));
});
