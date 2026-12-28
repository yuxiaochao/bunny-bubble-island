import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {normalizeProfile,selectTechnique,saveProfile,readProfile} from '../web/bubble-progress.mjs';
import {createGame} from '../web/bubble-model.mjs';
import {uiAsset} from '../web/bubble-assets-plan.mjs';
import {facilityRank,nextFacilityProject,unlockProject,projectOwned} from '../web/bubble-garden.mjs';
import {researchState} from '../web/bubble-research.mjs';
import {GARDEN_ART,GARDEN_NODES,openGardenDraft,selectGardenNode,selectGardenCompanion,selectGardenOrnament,commitGardenUpgrade,commitGardenCompanion,renderGardenUI} from '../web/bubble-garden-ui.mjs';
const art=id=>`<img src="${uiAsset(id)}" alt="">`;
const p0=()=>normalizeProfile({schema:33,seeds:30,stars:100,stageClears:['1-1','1-2','1-3'],buildings:['workshop'],unlocked:{hero:['bear']},selected:{hero:'bear'},discovered:['pierce','magnet','comet'],research:['bounce'],technique:'bounce',garden:['seed']});
test('V48 explorable garden has six unique spatial destinations, one contextual sheet and no list of duplicate facilities',()=>{
 const p=p0(),d=openGardenDraft(p),before=JSON.stringify(p);assert.equal(d.node,'home');
 for(const site of GARDEN_NODES){const selected=selectGardenNode(p,d,site.id),h=renderGardenUI(p,selected,{art});assert.equal((h.match(/data-garden-node=/g)||[]).length,6);assert.equal((h.match(/class="garden-sheet"/g)||[]).length,1);assert.equal((h.match(/aria-pressed="true" aria-label="泡泡工坊/g)||[]).length,site.id==='workshop'?1:0);assert.doesNotMatch(h,/garden-project-grid|\.svg/);assert.match(h,/data-action="map"/);}
 assert.equal(JSON.stringify(p),before);assert.equal(new Set(GARDEN_NODES.map(n=>n.id)).size,6);
 for(const id of GARDEN_ART){const src=uiAsset(id);assert.match(src,/\.webp$/);assert.ok(fs.statSync(new URL('../web/'+src,import.meta.url)).size>0,id);}
});
test('V48 facility upgrades are prerequisite-gated, cost seeds once and unlock actual persistent research options',()=>{
 let p=p0(),d=selectGardenNode(p,openGardenDraft(p),'workshop');assert.equal(facilityRank(p,'workshop'),2);assert.equal(nextFacilityProject(p,'workshop'),'workshop-3');assert.equal(researchState(p,'pierce'),'locked');assert.equal(commitGardenUpgrade(p,d,'greenhouse'),false);assert.equal(unlockProject(p,'academy-3'),false);assert.equal(p.seeds,30);assert.ok(commitGardenUpgrade(p,d,'workshop-3'));assert.equal(p.seeds,25);assert.equal(facilityRank(p,'workshop'),3);assert.equal(commitGardenUpgrade(p,d,'workshop-3'),false);assert.equal(researchState(p,'pierce'),'available');
 d=selectGardenNode(p,d,'greenhouse');assert.ok(commitGardenUpgrade(p,d,'greenhouse'));assert.ok(commitGardenUpgrade(p,d,'greenhouse-3'));assert.equal(p.seeds,17);assert.equal(researchState(p,'magnet'),'available');
 d=selectGardenNode(p,d,'academy');assert.ok(commitGardenUpgrade(p,d,'academy'));assert.ok(commitGardenUpgrade(p,d,'academy-3'));assert.equal(p.seeds,7);assert.equal(researchState(p,'comet'),'available');
 const saved=normalizeProfile(p);assert.deepEqual(saved.buildings,p.buildings);assert.equal(saved.technique,'bounce');assert.equal(saved.stars,100);assert.equal(saved.seeds,7);
 for(const id of ['pierce','magnet','comet']){let profile=normalizeProfile({...saved,seeds:10});const result=selectTechnique(profile,id);assert.ok(result.ok);profile=result.profile;assert.equal(profile.seeds,7);assert.equal(profile.technique,id);const g=createGame(22,false,{stageId:'2-1',technique:profile.technique});assert.equal(g.cards[0],id);assert.equal(id==='comet'?g.active:g.aux[0],id);assert.equal(g.xpTier,1);assert.equal(selectTechnique(profile,id).profile.seeds,7);}
 assert.equal(projectOwned(normalizeProfile({buildings:['academy-3']}),'academy'),true);
});
test('V48 companion preview is free; confirm recruits with seeds once and equips the existing hero',()=>{
 const p=p0(),base=openGardenDraft(p),d=selectGardenCompanion(p,base,'cat');assert.equal(p.selected.hero,'bear');assert.equal(p.seeds,30);assert.equal(commitGardenCompanion(p,d,'hero'),false);assert.ok(commitGardenCompanion(p,d,'cat'));assert.equal(p.selected.hero,'cat');assert.equal(p.seeds,25);assert.ok(p.unlocked.hero.includes('cat'));assert.equal(commitGardenCompanion(p,d,'cat'),false);
 const bear=selectGardenCompanion(p,d,'bear');assert.ok(commitGardenCompanion(p,bear,'bear'));assert.equal(p.seeds,25);const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};saveProfile(p,storage);assert.deepEqual(readProfile(storage),normalizeProfile(p));
 const plaza=selectGardenNode(p,d,'plaza');assert.equal(selectGardenCompanion(p,plaza,'cat').companion,'cat');assert.equal(commitGardenCompanion(p,plaza,'cat'),false);assert.equal(selectGardenOrnament(p,plaza,'crown').ornament,'crown');
});
test('V48 low level and unavailable projects cannot be bought, locked locations explain next unlock',()=>{
 const p=normalizeProfile({seeds:99,adventurer:{version:1,xp:28}}),d=selectGardenNode(p,openGardenDraft(p),'workshop'),h=renderGardenUI(p,d,{art});assert.match(h,/Lv\.6/);assert.doesNotMatch(h,/data-garden-upgrade=/);assert.equal(commitGardenUpgrade(p,d,'workshop'),false);assert.equal(p.seeds,99);
 const poor=normalizeProfile({...p0(),seeds:0});const hp=renderGardenUI(poor,d,{art});assert.match(hp,/data-garden-upgrade="workshop-3" disabled/);assert.equal(commitGardenUpgrade(poor,d,'workshop-3'),false);assert.equal(unlockProject(poor,'constructor'),false);
});
