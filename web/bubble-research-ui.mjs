import {SEED_PROJECTS} from './bubble-garden.mjs?v=542';
import {FACILITIES, RESEARCH, researchState, canResearch, facilityLevel} from './bubble-research.mjs?v=542';

const facilityOf=id=>RESEARCH[id]?.facility;
const validFacility=id=>FACILITIES.some(f=>f.id===id);
const idsOf=id=>Object.keys(RESEARCH).filter(k=>facilityOf(k)===id);
const equipped=p=>Object.hasOwn(RESEARCH,p?.technique)&&p.research?.includes(p.technique)?p.technique:'none';
const free={name:'自由探索',art:'bubble',desc:'开局正常三选一'};
const EFFECTS={bounce:'探险中飞尽回转，命中后弹向附近果冻；固定场地另可碰墙反弹',split:'命中后分成两颗小泡泡',frost:'泡泡减慢周围果冻',rainbow:'救出果冻后放出彩虹泡泡',orbit:'身边定时爆出一圈星星泡泡',trail:'移动留下减速冰花',rainstorm:'向果冻最密集处降下星雨',twin:'一次吹出两颗泡泡',wide:'泡泡变大，更易命中',quick:'更快吹出泡泡',pierce:'泡泡穿过一个果冻继续飞',magnet:'吸引更远的星星',comet:'定时向远处的果冻送出流星'};

// Draft state is intentionally separate from the profile; it only describes a view.
export function openResearchDraft(p,facility){
 const current=equipped(p);
 if(validFacility(facility))return selectResearchFacility(p,{facility,id:current},facility);
 return {facility:facilityOf(current)||FACILITIES[0].id,id:current};
}
export function selectResearchFacility(p,draft,facility){
 if(!validFacility(facility))return openResearchDraft(p);
 if(draft&&draft.facility===facility&&facilityOf(draft.id)===facility)return {facility,id:draft.id};
 const ids=idsOf(facility),current=equipped(p);
 const id=ids.includes(current)?current:ids.find(k=>canResearch(p,k))||ids.find(k=>researchState(p,k)==='owned')||ids[0];
 return {facility,id};
}
export function previewResearch(p,draft,id){
 if(id==='none')return {facility:validFacility(draft?.facility)?draft.facility:FACILITIES[0].id,id};
 if(Object.hasOwn(RESEARCH,id))return {facility:facilityOf(id),id};
 return draft||openResearchDraft(p);
}
export function researchPreview(p,draft){
 const id=draft?.id==='none'||Object.hasOwn(RESEARCH,draft?.id)?draft.id:equipped(p);
 const item=id==='none'?free:RESEARCH[id],current=equipped(p)===id;
 const state=id==='none'?'owned':researchState(p,id);
 const affordable=state==='available'&&canResearch(p,id);
 const action=current?'current':state==='owned'?'equip':affordable?'research':state==='available'?'unaffordable':'locked';
 const missingBuilding=id!=='none'&&item.building&&!p.buildings?.includes(item.building);
 const discoveryMissing=id!=='none'&&researchState({...p,buildings:[...new Set([...(p.buildings||[]),...(item.building?[item.building]:[])])]},id)==='locked';
 const missing=id==='none'?null:missingBuilding?'建造'+SEED_PROJECTS[item.building].name:item.goal.split(' · ').at(-1);
 const requirements=action==='locked'?[...(missingBuilding?['建造'+SEED_PROJECTS[item.building].name]:[]),...(discoveryMissing?['冒险中'+item.goal.split(' · ').at(-1)]:[])]:[];
 return {id,item,state,action,current,affordable,missing,missingBuilding,requirements};
}
export function renderResearchUI(p,draft,{art}){
 draft=draft||openResearchDraft(p);
 const facility=validFacility(draft.facility)?draft.facility:FACILITIES[0].id;
 const current=equipped(p),active=current==='none'?free:RESEARCH[current],detail=researchPreview(p,draft);
 const fee=item=>item.seeds?art('voyage-seed')+'<b>'+item.seeds+'</b>':art('star')+'<b>'+item.price+'</b>';
 const action=detail.action;
 const footer=action==='current'?'<div class="lab-status confirmed"><span aria-hidden="true">✓</span> 当前已装备</div>':
 action==='locked'?(detail.missingBuilding?'<button class="secondary lab-next" data-research-garden="'+facility+'">'+art(FACILITIES.find(f=>f.id===facility).art)+'<b>前往设施</b>'+art('ui-v40-play')+'</button>':'<button class="secondary lab-next" data-action="map">'+art('home-v39-voyage')+'<b>去冒险发现魔法</b>'+art('ui-v40-play')+'</button>'):
 action==='unaffordable'?'<div class="lab-status locked">还差 '+fee({...detail.item,price:Math.max(0,detail.item.price-p.stars),seeds:Math.max(0,(detail.item.seeds||0)-(p.seeds||0))})+'</div>':
 '<button class="primary lab-commit" data-research-confirm="'+detail.id+'">'+(action==='research'?'研究并装备':'确认装备')+(action==='research'?'<span>'+fee(detail.item)+'</span>':'')+'</button>';
 return `<section class="shop-panel lab-panel">
 <header class="shop-head"><button class="shop-back" data-action="prep-back" aria-label="返回">${art('ui-v41-back')}</button><h2>魔法研究所</h2><div class="wallet lab-wallet">${art('star')}<b>${p.stars}</b>${art('voyage-seed')}<b>${p.seeds||0}</b></div></header>
 <button type="button" class="lab-current ${detail.current?'is-focused':''}" data-research-preview="${current}" aria-label="当前开局：${active.name}">${art(active.art)}<span><small>当前开局</small><b>${active.name}</b></span><i aria-hidden="true">✓</i></button>
 <div class="lab-body">
 <nav class="lab-facilities" aria-label="研究设施">${FACILITIES.map(f=>`<button class="lab-facility ${f.id===facility?'active':''}" data-research-facility="${f.id}" aria-pressed="${f.id===facility}">${art(f.art)}<span>${f.name}</span><small>${facilityLevel(p,f.id)}/${idsOf(f.id).length}</small></button>`).join('')}</nav>
 <div class="lab-grid" aria-label="手册选择">${[...idsOf(facility),'none'].map(id=>{const item=id==='none'?free:RESEARCH[id],state=id==='none'?'owned':researchState(p,id);return `<button class="lab-tile ${state} ${detail.id===id?'selected':''}" data-research-preview="${id}" aria-pressed="${detail.id===id}" aria-label="${item.name}${current===id?'，当前装备':state==='locked'?'，未解锁':state==='owned'?'，已掌握':'，可研究'}"><span class="lab-tile-art">${art(item.art)}${current===id?'<i class="lab-mark equipped" aria-hidden="true">✓</i>':state==='locked'?'<i class="lab-mark"><span class="lab-lock" aria-hidden="true"></span></i>':state==='available'?'<i class="lab-mark available" aria-hidden="true">+</i>':''}</span><b>${item.name}</b></button>`}).join('')}</div>
 <article class="lab-preview ${detail.state}" aria-live="polite"><div class="lab-preview-art">${art(detail.item.art)}</div><div><h3>${detail.item.name}</h3><p>${EFFECTS[detail.id]?'开局：'+EFFECTS[detail.id]:detail.item.desc}</p>${detail.state==='available'?'<small class="lab-cost">'+fee(detail.item)+'</small>':''}${detail.requirements.length?'<div class="lab-requirements">'+detail.requirements.map(x=>'<span><i class="lab-lock" aria-hidden="true"></i>'+x+'</span>').join('')+'</div>':''}</div></article></div>
 <footer class="lab-footer">${footer}</footer>
 </section>`;
}
