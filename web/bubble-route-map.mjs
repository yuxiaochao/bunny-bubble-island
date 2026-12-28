import {VOYAGE_NODES,voyageOptions,voyageAvailable,voyageDecisions,voyageTerms,voyageNodeAffordable} from './bubble-voyage.mjs?v=41';
import {CARDS} from './bubble-model.mjs?v=41';
/** Visual navigation only. Existing unlock, route, reward and save logic stays authoritative. */
import {ISLANDS,CHAPTERS,STAGE,stagesOf,nextStage,unlockedStage,chapterCleared,BESTIARY} from './bubble-chapters.mjs?v=41';
import {PATHS,BOONS,expeditionAvailable,PROFESSIONS} from './bubble-expedition.mjs?v=41';
import {highestTier} from './bubble-trials.mjs?v=41';
import {WEAPONS} from './bubble-weapons.mjs?v=41';
import {asset} from './bubble-assets-plan.mjs?v=41';
const art=id=>`<img src="${asset(id)}" alt="" draggable="false">`;
const bg=id=>`--terrain:url('${asset(id)}')`;
const positions=[{x:25,y:18},{x:74,y:46},{x:29,y:73}];
const routeD=['M90 65 C120 98 260 71 266 166','M266 166 C270 238 122 187 104 263'];
const state=(p,id)=>p.stageClears.includes(id)?'cleared':unlockedStage(p.stageClears,id)?'open':'locked';
const road=(d,status)=>`<path class="cart-road-shadow" d="${d}"/><path class="cart-road ${status}" d="${d}"/>`;
const mapSvg=body=>`<svg class="cart-lines" viewBox="0 0 360 360" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
const legend=`<div class="cart-legend"><span><i class="cleared"></i>已通关</span><span><i class="open"></i>可挑战</span><span><i class="locked"></i>未解锁</span></div>`;
export function islandStatus(p,i){const levels=stagesOf(i.id),count=levels.filter(s=>p.stageClears.includes(s.id)).length;return {count,unlocked:unlockedStage(p.stageClears,levels[0].id),expedition:expeditionAvailable(p,i.id)};}
export function chapterWaypoints(p,islandId){return stagesOf(islandId).map((s,index)=>({...s,...positions[index],state:state(p,s.id),recommended:nextStage(p.stageClears)===s.id,tier:highestTier(p,s.id)}));}
function islandNav(p,selected){
 return `<nav class="cart-island-nav" aria-label="选择岛屿">${ISLANDS.map(i=>{const s=islandStatus(p,i);return `<button class="mini-island ${selected===i.id?'selected':''} ${s.unlocked?'':'locked'}" data-island="${i.id}" aria-pressed="${selected===i.id}" style="${bg(i.art)}"><span class="mini-island-disc">${art(i.bossArt)}<i>${s.unlocked?(s.count===3?'✓':s.count+'/3'):'🔒'}</i></span><b>${i.name}</b></button>`}).join('')}</nav>`;
}
function chapterNode(s){
 const done=s.state==='cleared',ok=s.state!=='locked',label=done?'已通关 · 重玩':ok?'开始冒险':'未解锁';
 return `<div class="cart-stage ${s.x>50?'side-right':'side-left'} ${s.state} ${s.recommended&&ok&&!done?'recommended':''}" style="--x:${s.x}%;--y:${s.y}%;${bg(s.map)}"><button class="cart-stage-node" data-stage="${s.id}" ${ok?'':'disabled'} aria-label="${s.id} ${s.name} ${label}" title="${s.mechanic}"><span class="cart-stage-disc">${art(s.bossArt)}<i>${done?'✓ '+s.id:ok?'▶ '+s.id:'🔒 '+s.id}</i></span><b>${s.name}</b></button>${done?`<button class="cart-trial" data-mastery="${s.id}" aria-label="${s.name} 星光试炼">✦ ${s.tier?`试炼 ${s.tier}/3`:'试炼'}</button>`:''}</div>`;
}
export function campaignMap(p,islandId){
 const current=ISLANDS.find(i=>i.id===islandId)||ISLANDS[0],nodes=chapterWaypoints(p,current.id),active=nodes.find(n=>n.recommended);
 return `<section class="chapter-panel island-panel cart-panel"><header class="shop-head"><button class="shop-back" data-action="home" aria-label="返回">${art('ui-v41-back')}</button><h2>泡泡群岛</h2><div class="wallet">${art('star')}<b>${p.stageClears.length}/${CHAPTERS.length}</b></div></header>${islandNav(p,current.id)}<div class="cart-tools"><button class="cart-tool" data-action="weapons">${art(WEAPONS[p.selected.bubble].art)}<span><b>${WEAPONS[p.selected.bubble].name}</b></span></button><button class="cart-tool trip-tool" data-action="expedition">${art('home-v39-voyage')}<span><b>${p.expedition?.status==='active'?'继续探险':'群岛探险'}</b></span></button></div><div class="cart-scroll" tabindex="0" aria-label="岛屿路线地图"><div class="cart-map chapter-cart cart-theme-${current.id}" style="${bg(current.art)}"><span class="cart-compass" aria-hidden="true">✥</span>${mapSvg(routeD.map((d,n)=>road(d,nodes[n+1].state)).join(''))}${nodes.map(chapterNode).join('')}</div>${current.id<3?`<button class="cart-next" data-island="${current.id+1}" ${chapterCleared(p.stageClears,current.id)?'':'disabled'}>${art(ISLANDS[current.id].bossArt)}<span><b>${chapterCleared(p.stageClears,current.id)?'下一岛 · '+ISLANDS[current.id].name:'🔒 '+ISLANDS[current.id].name}</b></span></button>`:''}</div><div class="chapter-bottom fixed-actions"><button class="secondary" data-action="book">📖 魔法图鉴</button><button class="secondary" data-action="trials">🏅 挑战大厅</button><button class="secondary back-action" data-action="home">${art('ui-v41-back')}<span>返回乐园</span></button></div></section>`;
}
/** Harbor art uses landscapes rather than boss portraits. Progress and unlock
 * state live below each island; the real voyageAvailable gate remains sole authority. */
function harborMap(p){
 const routes=['M92 70 C155 62 244 102 264 157','M264 157 C272 215 134 228 92 281'];
 return `<div class="cart-map ocean-cart ocean-v40"><span class="ocean-compass-v40" aria-hidden="true">✥</span><svg class="ocean-lanes-v40" viewBox="0 0 360 360" preserveAspectRatio="none" aria-hidden="true">${routes.map((d,n)=>`<path class="ocean-lane ${voyageAvailable(p,ISLANDS[n+1].id)?'open':'locked'}" d="${d}"/>`).join('')}</svg><div class="ocean-islands-v40">${ISLANDS.map(i=>{
  const status=islandStatus(p,i),open=voyageAvailable(p,i.id),count=status.count;
  return `<button class="ocean-island-v40 island-${i.id} ${open?'open':'locked'}" data-trip="${i.id}" ${open?'':'disabled'} aria-label="${i.name} ${count}/3 关，${open?'可出发':'尚未解锁'}"><span class="ocean-land-v40">${art('ui-v40-island-'+i.id)}</span><b class="ocean-island-name">${i.name}</b><span class="ocean-island-meta"><span class="ocean-island-progress" aria-label="已通关 ${count}/3"><span class="ocean-progress-dots" aria-hidden="true">${[0,1,2].map(k=>`<i class="${k<count?'done':''}"></i>`).join('')}</span><b>${count}/3</b></span><span class="ocean-island-action"><i aria-hidden="true">${open?'▶':'🔒'}</i>${open?'出发':'锁定'}</span></span></button>`;
 }).join('')}</div></div>`;
}
function harborRecords(p){
 return `<div class="route-record ocean-record-v40" aria-label="探险战绩"><span>${art('garden-crown')}<b>${p.expeditions.wins}</b><small>全胜</small></span><span>${art('ui-v40-secret')}<b>${p.expeditions.wildWins}</b><small>秘径胜场</small></span><span>${art('star')}<b>${p.expeditions.trips}</b><small>旅程</small></span></div>`;
}
function branchMap(exp,stage){
 const selected=exp.path;
 const branch=(side,id,d)=>`<path class="cart-road-shadow" d="${d}"/><path class="cart-branch ${selected===id?'selected '+id:selected?'unselected':'available '+id}" d="${d}"/>`;
 const endpoint=exp.leg===2?'探险徽章':'下一战';
 return `<div class="branch-cart cart-theme-${exp.island}" style="${bg(stage.map)}"><span class="branch-checkpoint top-check">${art(stage.bossArt)}<span><b>第 ${exp.leg+1} 战</b><small>${stage.name}</small></span></span><svg class="cart-lines" viewBox="0 0 360 260" preserveAspectRatio="none" aria-hidden="true">${branch('left','calm','M180 35 Q180 66 91 85 L91 150 Q91 218 180 227')}${branch('right','wild','M180 35 Q180 66 269 85 L269 150 Q269 218 180 227')}</svg><div class="cart-branch-buttons">${Object.entries(PATHS).map(([id,path])=>`<button class="cart-path-node ${id} ${selected===id?'selected':''}" data-path="${id}" aria-pressed="${selected===id}"><span class="path-round">${art(id==='wild'?(exp.island===3?'ice-elite':exp.island===2?'mush-elite':'angry-elite'):'garden-seed')}</span><b>${path.name}</b><span class="path-risk" title="${path.desc}">${id==='wild'?art('heart')+'<b>−1</b>':art('shield')+'<b>安全</b>'}</span><strong>+${path.reward+(exp.leg===2?18:0)+(exp.boon==='treasure'?10:0)} ⭐</strong></button>`).join('')}</div><span class="branch-checkpoint end-check">${art(exp.leg===2?'garden-crown':'star')}<b>${endpoint}</b></span></div>`;
}
function progressTrack(exp){return `<div class="cart-progress" aria-label="三战旅程进度">${[0,1,2].map(i=>{const h=exp.history[i],status=h?'done':i===exp.leg?'current':'future';return `<span class="cart-progress-point ${status}"><i>${h?'✓':i+1}</i><small>${h?PATHS[h.path].name:''}</small></span>`}).join('')}</div>`;}
export function expeditionMap(p,retire=false){
 if(p.expedition?.status==='active'&&p.expedition.voyage)return voyageRoute(p,retire);
 const exp=p.expedition,live=exp?.status==='active',role=PROFESSIONS[p.selected.hero],stage=live?STAGE(exp.island+'-'+(exp.leg+1)):null,island=live?ISLANDS.find(i=>i.id===exp.island):null;
 const boons=live&&exp.needsBoon?`<section class="cart-boons"><h3>旅途奇遇 · 选择祝福</h3><div class="boon-grid">${Object.entries(BOONS).map(([id,b])=>`<button class="boon-card" data-boon="${id}">${art(b.art)}<b>${b.name}</b><small>${b.desc}</small></button>`).join('')}</div></section>`:'';
 return `<section class="shop-panel route-panel cart-panel ${live?'':'harbor-panel-v40'}"><header class="shop-head"><button class="shop-back" data-action="map" aria-label="返回">${art('ui-v41-back')}</button><h2>群岛探险</h2>${live?`<div class="wallet">${art('garden-crown')}<b>${p.expeditions.wins}</b></div>`:`<span class="ocean-summary-v40" aria-label="主线通关 ${p.stageClears.length}/${CHAPTERS.length}"><b>${p.stageClears.length}/${CHAPTERS.length}</b><small>通关</small></span>`}</header><div class="cart-role">${art(role.art)}<span><b>${role.name}</b><small>${role.trait}</small></span><button class="secondary" data-action="shop">换伙伴</button></div><div class="cart-scroll ${live?'':'harbor-scroll-v40'}" tabindex="0" aria-label="群岛探险路线地图">${live?`<div class="cart-map-heading"><span><b>${island.name}</b></span></div>${progressTrack(exp)}${exp.needsBoon?boons:`${exp.boon?`<div class="boon-ribbon">${art(BOONS[exp.boon].art)}<span>携带 ${BOONS[exp.boon].name}</span></div>`:''}${branchMap(exp,stage)}`}${retire?`<div class="route-retire-note">结束当前旅程？已赚取星星保留。<button data-action="route-retire-confirm">确认结束</button><button data-action="route-retire-cancel">继续旅程</button></div>`:`<button class="secondary route-retire" data-action="route-retire">结束本次探险</button>`}`:`<div class="cart-map-heading"><span><b>${exp?.status==='complete'?'🏆 上次探险全胜！':'选择一座岛屿出发'}</b></span></div>${harborMap(p)}`}</div>${!live?harborRecords(p):''}${live&&!exp.needsBoon?`<button class="primary" data-action="route-launch" ${exp.path?'':'disabled'}>${exp.path?'进入 '+PATHS[exp.path].name:'选择路线'}</button>`:''}<button class="secondary back-action" data-action="map">${art('ui-v41-back')}<span>返回主线关卡</span></button></section>`;
}

function voyageNodeCue(id,v){
 if(v?.version===3&&id==='market')return '<b>2–4🪙</b>'+art('rainbow');
 if(v?.version===3&&id==='forge')return '<b>3–5🪙</b>'+art('fusion-prism');
 if(id==='rest')return art('heart')+'<b>+2</b>';
 if(id==='market')return '<b>−4🪙</b>'+art('rainbow');
 if(id==='forge')return '<b>−5🪙</b>'+art('fusion-prism');
 if(id==='chest')return art('voyage-seed')+'<b>+2</b>';
 if(id==='windway')return art('quick')+'<b>−15%</b>';
 if(id==='bounty')return art('angry-elite')+'<b>2</b>'+art('star');
 return art('star')+'<b>?</b>';
}
function encounterCard(d,v){
 const ok=v.purse>=d.cost,selected=v.decision===d.id;
 return `<button class="encounter-plan ${selected?'chosen':''}" data-decision="${d.id}" ${ok?'':'disabled'} aria-pressed="${selected}"><span class="encounter-art">${art(d.art)}</span><span class="encounter-info"><b>${d.name}</b><small>${d.cue}</small></span>${d.cost?`<strong class="encounter-cost">−${d.cost} 🪙</strong>`:''}${selected?'<i>✓</i>':''}</button>`;
}
/** Actual branching route: each stage has an event node, then a battle checkpoint. */
export function voyageRoute(p,retire=false){
 const e=p.expedition,v=e.voyage,stage=STAGE(e.island+'-'+(e.leg+1)),island=ISLANDS.find(i=>i.id===e.island),carry=v.carry,options=voyageOptions(v,e.leg),selected=VOYAGE_NODES[v.node],plans=voyageDecisions(v,e.leg),terms=voyageTerms(v,e.leg);
 const x=(i)=>options.length===3?18+32*i:13+25*i,paths=options.map((id,i)=>{const n=x(i)*3.6;return `<path class="voyage-road ${v.node===id?'on':''}" d="M180 32 Q180 61 ${n} 82 L${n} 152 Q${n} 187 180 207"/>`}).join('');
 const hp=carry?`<div class="voyage-hp" aria-label="爱心 ${carry.hp}/${carry.maxHP}">${Array.from({length:carry.maxHP},(_,i)=>`<img src="${asset('heart')}" alt="" class="${i>=carry.hp?'lost':''}">`).join('')}</div>`:'';
 return `<section class="shop-panel route-panel cart-panel voyage-panel"><header class="shop-head"><button class="shop-back" data-action="map" aria-label="返回">${art('ui-v41-back')}</button><h2>${island.name}</h2><div class="wallet">${art('voyage-seed')}<b>${p.seeds}</b></div></header><div class="voyage-trip-stats">${art(carry?.hero||p.selected.hero)}<div>${hp||'<b>准备出发</b>'}<div class="voyage-kit">${art(WEAPONS[carry?.bubble||p.selected.bubble].art)}${carry?carry.cards.filter(id=>CARDS[id]&&!CARDS[id].evo).slice(0,5).map(id=>art(CARDS[carry.branches[id]||id]?.art||CARDS[id].art)).join(''):''}</div></div><span class="voyage-purse" aria-label="旅途星币 ${v.purse}">🪙 <b>${v.purse}</b></span></div><div class="voyage-track" aria-label="三战旅程">${[0,1,2].map(i=>`<div class="voyage-stop ${i<e.leg?'done':i===e.leg?'current':'future'}">${art(STAGE(e.island+'-'+(i+1)).bossArt)}<b>${i<e.leg?'✓':i===2?'♛':i+1}</b>${i<e.leg&&v.visits[i]?art(VOYAGE_NODES[v.visits[i]].art):''}</div>`).join('')}</div><div class="cart-scroll voyage-scroll"><div class="voyage-cart ${plans.length?'has-encounter':''}" style="${bg(stage.map)}"><div class="voyage-start">${art('garden-island')}</div><svg class="voyage-paths" viewBox="0 0 360 240" preserveAspectRatio="none" aria-hidden="true">${paths}</svg><div class="voyage-nodes count-${options.length}">${options.map(id=>{const n=VOYAGE_NODES[id],ok=voyageNodeAffordable(v,e.leg,id),detail=voyageNodeCue(id,v);return `<button class="voyage-node ${n.path==='wild'?'risky':''} ${v.node===id?'chosen':''}" data-encounter="${id}" ${ok?'':'disabled'} aria-pressed="${v.node===id}" aria-label="${n.name}，${n.cost&&v.version!==3?'消耗 '+n.cost+' 星币，':''}${n.path==='wild'?'消耗 1 爱心，':''}${n.detail}">${art(n.art)}<b>${n.name}</b><span>${detail}</span>${n.path==='wild'?'<i class="risk-mark">✦</i>':''}</button>`}).join('')}</div><div class="voyage-end">${art(stage.bossArt)}<span><b>${stage.name}</b><small>${e.leg===2?'最终首领':'战斗 '+(e.leg+1)}</small></span></div></div>${plans.length?`<div class="encounter-plans" aria-label="选择奇遇行动"><div class="encounter-title">${art(selected.art)}<b>${selected.name}</b>${selected.path==='wild'?art('heart')+'<small>−1</small>':''}</div><div class="encounter-grid">${plans.map(d=>encounterCard(d,v)).join('')}</div></div>`:selected?`<div class="voyage-selected">${art(selected.art)}${selected.path==='wild'?art('heart')+'<b>−1</b>':''}<b>${selected.detail}</b>${v.node==='mystery'&&e.boon?art(BOONS[e.boon].art)+'<b>'+BOONS[e.boon].name+'</b>':''}</div>`:''}${retire?'<div class="route-retire-note">结束本次探险？已获得奖励保留。<button data-action="route-retire-confirm">确认</button><button data-action="route-retire-cancel">继续</button></div>':''}</div><button class="primary" data-action="route-launch" ${terms?'':'disabled'}>${terms?'前往 '+selected.name:selected?'选择行动':'选择路线'}</button><div class="chapter-bottom"><button class="secondary" data-action="map">主线关卡</button><button class="secondary route-retire" data-action="route-retire">结束探险</button></div></section>`;
}
