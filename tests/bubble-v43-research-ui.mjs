import test from 'node:test';
import assert from 'node:assert/strict';
import { openResearchDraft, selectResearchFacility, previewResearch, researchPreview, renderResearchUI } from '../web/bubble-research-ui.mjs';
import {selectTechnique,normalizeProfile} from '../web/bubble-progress.mjs';
const art=id=>`<img data-art="${id}" alt="">`;
const source=()=>normalizeProfile({stars:60,seeds:3,stageClears:['1-1','1-2','1-3','2-1'],research:['bounce'],technique:'bounce',discovered:['bounce','split','frost','twin','rainstorm','wide','quick'],buildings:['workshop']});
test('research draft starts at actual current slot, facility deep links only preview',()=>{
 const p=source(),before=JSON.stringify(p),initial=openResearchDraft(p);
 assert.deepEqual(initial,{facility:'workshop',id:'bounce'});
 const direct=openResearchDraft(p,'academy');
 assert.equal(direct.facility,'academy');assert.equal(direct.id,'rainstorm');
 assert.equal(JSON.stringify(p),before);
});
test('all tab and manual previews are pure including locked and free',()=>{
 const p=source(),before=JSON.stringify(p);
 let d=openResearchDraft(p);
 for(const f of ['workshop','greenhouse','academy']){d=selectResearchFacility(p,d,f);const html=renderResearchUI(p,d,{art});assert.equal((html.match(/data-research-facility=/g)||[]).length,3);assert.match(html,/当前开局/);}
 for(const id of ['none','frost','wide','split','twin','rainstorm','bounce']){d=previewResearch(p,d,id);assert.equal(researchPreview(p,d).id,id);assert.equal((renderResearchUI(p,d,{art}).match(/data-research-confirm=/g)||[]).length<=1,true);}
 assert.equal(JSON.stringify(p),before);
});
test('only explicit commit matches the true price and owned reuse',()=>{
 const p=source(),d=previewResearch(p,openResearchDraft(p),'twin');
 assert.equal(researchPreview(p,d).action,'research');assert.match(renderResearchUI(p,d,{art}),/研究并装备/);
 const buy=selectTechnique(p,d.id);assert.equal(buy.ok,true);assert.equal(buy.profile.seeds,p.seeds-2);assert.equal(buy.profile.stars,p.stars);
 const free=selectTechnique(buy.profile,null);assert.equal(free.profile.technique,null);
 const reuse=selectTechnique(free.profile,'twin');assert.equal(reuse.ok,true);assert.equal(reuse.profile.seeds,buy.profile.seeds);
});
test('locked, unaffordable, current states are explanations rather than actionable buttons',()=>{
 const p=source(); 
 let d=previewResearch(p,openResearchDraft(p),'wide');
 assert.equal(researchPreview(p,d).action,'locked');assert.match(renderResearchUI(p,d,{art}),/建造魔法温室 II/);assert.doesNotMatch(renderResearchUI(p,d,{art}),/data-research-confirm/);
 const low={...p,stars:1};
 d=previewResearch(low,d,'split');assert.equal(researchPreview(low,d).action,'unaffordable');assert.match(renderResearchUI(low,d,{art}),/还差/);assert.doesNotMatch(renderResearchUI(low,d,{art}),/data-research-confirm/);
 d=previewResearch(p,d,'bounce');assert.equal(researchPreview(p,d).action,'current');assert.doesNotMatch(renderResearchUI(p,d,{art}),/data-research-confirm/);
});
