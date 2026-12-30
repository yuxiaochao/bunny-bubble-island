import {featureAllowed} from './bubble-adventurer.mjs?v=541';
import {SEED_PROJECTS,canUnlockProject,unlockProject,facilityRank,nextFacilityProject} from './bubble-garden.mjs?v=541';
import {FACILITIES,RESEARCH,facilityLevel,canResearch,commissionFor} from './bubble-research.mjs?v=541';
import {GARDEN,journeyCount,nextGoal} from './bubble-journey.mjs?v=541';

// Each destination is a recognizable place, not a second list of buttons.
// The small central footpath is reserved for the animated companion.
export const GARDEN_NODES=Object.freeze([
 {id:'workshop',name:'泡泡工坊',art:'facility-workshop',x:23,y:18,tx:42,ty:26,feature:'research'},
 {id:'greenhouse',name:'魔法温室',art:'facility-greenhouse',x:77,y:18,tx:57,ty:26,feature:'research'},
 {id:'home',name:'伙伴小屋',art:'home-v39-garden',x:23,y:50,tx:43,ty:55,feature:'shop'},
 {id:'academy',name:'星光学院',art:'facility-academy',x:77,y:50,tx:57,ty:55,feature:'research'},
 {id:'plaza',name:'星愿广场',art:'garden-pond',x:23,y:82,tx:43,ty:77,feature:'garden'},
 {id:'board',name:'委托小站',art:'ui-v40-commission',x:77,y:82,tx:57,ty:77,feature:'commissions'}
]);
const COMPANIONS=Object.freeze({hero:{name:'兔兔',line:'准备好新旅程啦！'},bear:{name:'熊熊',line:'有我守护，放心出发！'},cat:{name:'喵喵',line:'嘿嘿，出发去追风！'}});
const nodeBy=id=>GARDEN_NODES.find(n=>n.id===id)||GARDEN_NODES[2];
const ownsHero=(p,id)=>!!p.unlocked?.hero?.includes(id);
const selectedHero=p=>Object.hasOwn(COMPANIONS,p.selected?.hero)?p.selected.hero:'hero';
export const GARDEN_ART=Object.freeze([...new Set(['meadow','hero','hero-idle','hero-run0','hero-run1','hero-run2','hero-run3','bear','bear-idle','bear-run0','bear-run1','bear-run2','bear-run3','cat','cat-idle','cat-run0','cat-run1','cat-run2','cat-run3','ui-v41-back','ui-v40-play','voyage-seed','star','home-v39-voyage','gear-frost-focus','fusion-bloom',...GARDEN_NODES.map(n=>n.art),...GARDEN.map(o=>o.art),...Object.values(RESEARCH).map(r=>r.art)])]);
export function openGardenDraft(p){return {node:'home',from:'home',companion:selectedHero(p),ornament:nextGoal(p)?.id||GARDEN[0].id};}
export function selectGardenNode(p,draft,id){const base=draft||openGardenDraft(p);if(!GARDEN_NODES.some(n=>n.id===id))return base;return {...base,from:base.node,node:id};}
export function selectGardenCompanion(p,draft,id){const base=draft||openGardenDraft(p);return base.node==='home'&&Object.hasOwn(COMPANIONS,id)?{...base,from:base.node,companion:id}:base;}
export function selectGardenOrnament(p,draft,id){const base=draft||openGardenDraft(p);return base.node==='plaza'&&GARDEN.some(o=>o.id===id)?{...base,from:base.node,ornament:id}:base;}
/** Explicit confirmation, always validated against the selected location and current save. */
export function commitGardenUpgrade(p,draft,id){
 if(!featureAllowed(p,'research')||!FACILITIES.some(f=>f.id===draft?.node)||nextFacilityProject(p,draft.node)!==id)return false;
 return unlockProject(p,id);
}
/** Recruiting with seeds and fitting an already-owned partner are separate from previewing. */
export function commitGardenCompanion(p,draft,id){
 if(draft?.node!=='home'||draft.companion!==id||!featureAllowed(p,'shop')||!Object.hasOwn(COMPANIONS,id)||!p.selected||!p.unlocked?.hero)return false;
 if(!ownsHero(p,id)&&!unlockProject(p,id))return false;
 if(p.selected.hero===id)return false;
 p.selected.hero=id;return true;
}
const fee=(art,n)=>`<span class="garden-fee">${art('voyage-seed')}<b>${n}</b></span>`;
const button=(label,attrs='',className='')=>`<button type="button" class="garden-action ${className}" ${attrs}>${label}</button>`;
const gate=(name,level)=>`<div class="garden-lock"><b>Lv.${level}</b><span>达到冒险家等级即可开启${name}</span></div>`;
function facilitySheet(p,n,art){
 const rank=facilityRank(p,n.id),count=facilityLevel(p,n.id),total=Object.values(RESEARCH).filter(r=>r.facility===n.id).length;
 const projectId=nextFacilityProject(p,n.id),project=SEED_PROJECTS[projectId],manual=RESEARCH[project?.manual],can=project&&canUnlockProject(p,projectId),researchOpen=featureAllowed(p,'research');
 return `<div class="garden-sheet-title">${art(n.art)}<div><h3>${n.name} <i>${['','I','II','III'][rank]}</i></h3><small>已研究 ${count}/${total} 本手册</small></div><div class="garden-level" aria-label="设施等级 ${rank}/3">${[1,2,3].map(i=>`<i class="${rank>=i?'filled':''}"></i>`).join('')}</div></div>`+
 (!researchOpen?gate('研究',6):`<div class="garden-upgrade-preview">${manual?`${art(manual.art)}<div><b>${manual.name}</b><small>升级至 ${rank+1===2?'II':'III'} 后可研究</small></div>${fee(art,project.cost)}`:`${art('garden-crown')}<div><b>设施已满级</b><small>发现更多魔法，点亮完整手册</small></div>`}</div><div class="garden-sheet-actions">${button('研究手册','data-garden-research data-facility="'+n.id+'"','primary')}${project?button(can?'升级设施':`缺 ${Math.max(0,project.cost-p.seeds)} 种子`,'data-garden-upgrade="'+projectId+'"'+(can?'':' disabled'),'garden-upgrade'):''}${n.id==='workshop'&&featureAllowed(p,'equipment')?button(art('gear-frost-focus')+'<span>装备工坊</span>','data-action="equipment"','garden-gear'):''}</div>`);
}
function homeSheet(p,draft,art){const id=Object.hasOwn(COMPANIONS,draft.companion)?draft.companion:selectedHero(p),owned=ownsHero(p,id),current=selectedHero(p)===id,project=SEED_PROJECTS[id],can=!!project&&canUnlockProject(p,id);
 return `<div class="garden-sheet-title garden-greeting">${art(id)}<div><h3>${COMPANIONS[id].name}${current?' <i>同行中</i>':''}</h3><small>${COMPANIONS[id].line}</small></div></div><div class="garden-partners" aria-label="选择同行伙伴">${Object.keys(COMPANIONS).map(key=>`<button type="button" data-garden-companion="${key}" class="${key===id?'selected':''} ${ownsHero(p,key)?'':'unrecruited'}" aria-pressed="${key===id}" aria-label="${COMPANIONS[key].name}${selectedHero(p)===key?'，同行中':ownsHero(p,key)?'，已招募':'，未招募'}">${art(key)}<b>${COMPANIONS[key].name}</b>${selectedHero(p)===key?'<i>✓</i>':!ownsHero(p,key)?fee(art,SEED_PROJECTS[key].cost):''}</button>`).join('')}</div><div class="garden-sheet-actions">${button(current?'✓ 当前同行':owned?'一起出发':can?'招募并同行 '+fee(art,project.cost):`缺 ${Math.max(0,project.cost-p.seeds)} 种子`,'data-garden-confirm-partner="'+id+'"'+(current||!owned&&!can?' disabled':''),'primary')}${button('魔杖与伙伴','data-action="shop"','garden-subtle')}</div>`;
}
function plazaSheet(p,draft,art){const goal=nextGoal(p),item=GARDEN.find(o=>o.id===draft.ornament)||goal||GARDEN[0],earned=p.garden.includes(item.id),n=Math.min(item.target,journeyCount(p,item.metric));return `<div class="garden-sheet-title">${art(item.art)}<div><h3>${item.name}</h3><small>${earned?'已点亮 '+(item.magic?'· 新魔法已开放':''):item.goal}</small></div><strong class="garden-progress-count">${earned?'✓':n+'/'+item.target}</strong></div><div class="garden-ornaments" aria-label="星愿收藏">${GARDEN.map(i=>`<button type="button" data-garden-ornament="${i.id}" data-ornament="${i.id}" class="${p.garden.includes(i.id)?'earned':'unearned'} ${item.id===i.id?'selected':''} ${goal?.id===i.id?'garden-task-next':''}" aria-pressed="${item.id===i.id}" aria-label="${i.name} ${p.garden.includes(i.id)?'已获得':'待解锁'}">${art(i.art)}${p.garden.includes(i.id)?'<i>✓</i>':''}</button>`).join('')}</div><div class="garden-wish-progress" aria-label="目标进度 ${n}/${item.target}"><i style="width:${n/item.target*100}%"></i><span class="garden-task-status">${earned?'已获得':art('star')+' '+item.reward}</span></div><div class="garden-sheet-actions">${button(art('fusion-bloom')+' 魔法图鉴','data-action="book"','primary')}${button('继续冒险','data-action="map"','garden-subtle')}</div>`;}
function boardSheet(p,n,art){const c=commissionFor(p),completed=Object.values(p.commissions.counts).reduce((a,b)=>a+b,0);return `<div class="garden-sheet-title">${art(n.art)}<div><h3>委托小站</h3><small>已完成 ${completed} 份委托</small></div></div>${featureAllowed(p,'commissions')?`<div class="garden-upgrade-preview">${art(c?.art||'star')}<div><b>${c?.label||'新委托等你来'}</b><small>${c?'冒险达成目标后结算':'接取后随下一次冒险出发'}</small></div>${c?`<span class="garden-fee">${art('star')}<b>${c.reward}</b></span>`:''}</div><div class="garden-sheet-actions">${button(c?'查看委托':'领取委托','data-action="commissions"','primary')}</div>`:gate('委托',6)}`;}
export function renderGardenUI(p,draft,{art}){
 draft=draft||openGardenDraft(p);const n=nodeBy(draft.node),from=nodeBy(draft.from),hero=selectedHero(p);
 const node=(site)=>{const isFacility=FACILITIES.some(f=>f.id===site.id),rank=isFacility?facilityRank(p,site.id):null,locked=!featureAllowed(p,site.feature),ready=isFacility&&featureAllowed(p,'research')&&Object.keys(RESEARCH).some(id=>RESEARCH[id].facility===site.id&&canResearch(p,id));
  return `<button type="button" data-garden-node="${site.id}" class="garden-node ${n.id===site.id?'selected':''} ${locked?'future':''} ${rank>=2?'built':''} ${rank?'rank-'+rank:''}" style="--x:${site.x}%;--y:${site.y}%" aria-pressed="${n.id===site.id}" aria-label="${site.name}${rank?' 等级'+rank:''}${locked?'，Lv.6开启':''}"><span class="garden-node-art">${art(site.art)}${rank?`<i class="garden-rank">${['','I','II','III'][rank]}</i>`:''}${rank===3?`<span class="garden-building-star">${art('star')}</span>`:''}${ready?'<em class="garden-new" aria-hidden="true"></em>':''}</span><b>${site.name}</b>${locked?'<small>Lv.6</small>':''}</button>`;};
 const sheet=n.id==='home'?homeSheet(p,draft,art):n.id==='plaza'?plazaSheet(p,draft,art):n.id==='board'?boardSheet(p,n,art):facilitySheet(p,n,art);
 return `<section class="shop-panel garden-panel garden-world-panel"><header class="shop-head"><button class="shop-back" data-action="home" aria-label="返回">${art('ui-v41-back')}</button><h2>泡泡乐园</h2><div class="wallet">${art('voyage-seed')}<b>${p.seeds}</b></div></header><div class="garden-world" aria-label="乐园地图"><div class="garden-footpath" aria-hidden="true"><i></i><i></i><i></i></div><div class="garden-map-wish" aria-hidden="true">${art('garden-crown')}<b>${p.garden.length}/${GARDEN.length}</b></div>${GARDEN_NODES.map(node).join('')}<div class="garden-walker ${from.id!==n.id?'walking':''}" style="--from-x:${from.tx}%;--from-y:${from.ty}%;--to-x:${n.tx}%;--to-y:${n.ty}%" aria-hidden="true"><span class="garden-walker-body" style="--idle:url(./bubble-assets/v16-${hero}-idle.webp);${[0,1,2,3].map(i=>`--run${i}:url(./bubble-assets/v16-${hero}-run${i}.webp)`).join(';')}"></span><i class="garden-walker-shadow"></i><span class="garden-walker-glow">✦</span></div></div><div class="garden-sheet" aria-live="polite">${sheet}</div><div class="garden-world-footer">${featureAllowed(p,'expedition')?button(art('home-v39-voyage')+'<span>群岛探险</span>','data-action="expedition"','garden-voyage'):''}${button(art('ui-v40-play')+'<span>出发冒险</span>','data-action="map"','primary garden-depart')}</div></section>`;
}
