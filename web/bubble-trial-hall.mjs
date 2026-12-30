import {renderContractPanel,renderBuildChallenge} from './bubble-contract-ui.mjs?v=542';
import {contractAllowed,contractCount,CONTRACT_IDS} from './bubble-contracts.mjs?v=542';
/** V42 trial hall: keep the real progression and entry points, replace the
 * nine repetitive panels with one illustrated challenge and three waypoints. */
import {ISLANDS,CHAPTERS,STAGE,stagesOf} from './bubble-chapters.mjs?v=542';
import {TRIAL_TIERS,highestTier,tierAllowed,totalTiers,duelAllowed,duelCount} from './bubble-trials.mjs?v=542';
import {WEAPONS} from './bubble-weapons.mjs?v=542';
import {uiAsset as asset} from './bubble-assets-plan.mjs?v=542';

const art=(id,cls='')=>`<img${cls?' class="'+cls+'"':''} src="${asset(id)}" alt="" draggable="false">`;
const islandFor=id=>ISLANDS.find(x=>x.id===Number(id))||ISLANDS[0];

/** Locked waypoints may be selected for inspection; launch validity remains
 * governed exclusively by tierAllowed / duelAllowed. */
export function selectTrialStage(profile,island,preferred=null){
 const stages=stagesOf(islandFor(island).id);
 if(stages.some(stage=>stage.id===preferred))return preferred;
 return (stages.find(stage=>profile.stageClears.includes(stage.id)&&highestTier(profile,stage.id)<3)
  ||stages.find(stage=>stage.n===3&&contractAllowed(profile,stage.id,CONTRACT_IDS[0])&&contractCount(profile,stage.id)<3)
  ||stages.find(stage=>profile.stageClears.includes(stage.id))
  ||stages[0]).id;
}
const fallbackTabs=()=>`<div class="shop-tabs archive-tabs four-tabs">${[['trials','星光试炼'],['records','战绩手册'],['challenge','成就'],['bestiary','怪物']].map(([id,name])=>`<button class="${id==='trials'?'active':''}" data-action="${id}">${name}</button>`).join('')}</div>`;

function trialIslandNav(island){
 return `<nav class="trial-hall-islands" aria-label="选择试炼岛屿">${ISLANDS.map(i=>`<button data-trial-island="${i.id}" class="trial-hall-island ${island.id===i.id?'selected':''}" aria-pressed="${island.id===i.id}">${art('ui-v40-island-'+i.id)}<b>${i.name}</b></button>`).join('')}</nav>`;
}
function stageWaypoints(profile,island,selected){
 return `<nav class="trial-hall-waypoints" aria-label="选择试炼关卡">${stagesOf(island.id).map(s=>{
  const unlocked=duelAllowed(profile,s.id),tier=highestTier(profile,s.id),active=s.id===selected.id;
  return `<button class="trial-hall-waypoint ${active?'selected':''} ${unlocked?'available':'locked'} ${tier===3?'completed':''}" data-trial-stage="${s.id}" aria-pressed="${active}" aria-label="${s.id} ${s.name}，${unlocked?'已通关试炼 '+tier+'/3':'主线通关后开启，查看关卡'}"><span class="trial-waypoint-pin" aria-hidden="true">${unlocked?tier===3?'✓':s.n:'🔒'}</span><b>${s.name}</b><small>${unlocked?tier+'/3':'锁定'}</small></button>`;
 }).join('')}</nav>`;
}
function stagePoster(profile,stage){
 const unlocked=duelAllowed(profile,stage.id),tier=highestTier(profile,stage.id);
 return `<header class="trial-hall-poster ${unlocked?'':'locked'}" style="--trial-terrain:url('${asset(stage.map)}')"><span class="trial-poster-glow" aria-hidden="true"></span><div class="trial-poster-info"><span class="trial-poster-code">${stage.id} · 不带装备</span><h3>${stage.name}</h3><div class="trial-poster-progress" aria-label="试炼完成 ${tier}/3"><span class="trial-poster-stars" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=tier?'done':''}">★</i>`).join('')}</span><b>${tier}/3</b></div>${unlocked?'':'<span class="trial-poster-lock">🔒 主线通关后开启</span>'}</div>${art(stage.bossArt,'trial-poster-boss')}</header>`;
}
const tierCue={1:'敌人更强',2:'更多精英',3:'−1心 · 星阵'};
const tierArt=(stage,n)=>n===1?'star':n===2?({1:'angry-elite',2:'mush-elite',3:'ice-elite',4:'coral-elite'}[stage.chapter]||'angry-elite'):'heart';
function tierSelector(profile,stage){
 const max=highestTier(profile,stage.id);
 return `<section class="trial-hall-ranks" aria-label="${stage.name}三个试炼层级">${Object.entries(TRIAL_TIERS).map(([id,t])=>{
  const n=Number(id),ok=tierAllowed(profile,stage.id,n),done=max>=n,state=done?'已通关，可重玩':ok?'可挑战':'未解锁';
  return `<button class="trial-hall-rank rank-${n} ${done?'done':ok?'ready':'locked'}" data-trial="${stage.id}|${n}" ${ok?'':'disabled'} title="${t.desc}" aria-label="${t.label} ${t.name}，${t.desc}，${state}${ok&&!done?'，首胜奖励 '+t.reward+' 星星':''}"><span class="trial-rank-index">${t.label}</span>${done?'<span class="trial-rank-mark done" aria-hidden="true">✓</span>':ok?'<span class="trial-rank-mark play" aria-hidden="true">▶</span>':'<span class="trial-rank-mark lock" aria-hidden="true">🔒</span>'}<span class="trial-rank-icon">${art(tierArt(stage,n))}${n===3?'<i class="trial-rank-loss" aria-hidden="true">−1</i>':''}</span><b class="trial-rank-name">${t.name}</b><small class="trial-rank-cue">${tierCue[n]}</small><span class="trial-rank-reward ${done?'done':''}">${done?'✓ 已通关':ok?`+${t.reward}${art('star')}`:'未解锁'}</span></button>`;
 }).join('')}</section>`;
}
function duelButton(profile,stage){
 const unlocked=duelAllowed(profile,stage.id),count=duelCount(profile,stage.id),weapon=WEAPONS[profile.selected?.bubble]||WEAPONS.star;
 return `<button class="trial-hall-duel ${unlocked?'':'locked'}" data-duel="${stage.id}" ${unlocked?'':'disabled'} aria-label="首领擂台 ${stage.name}，80 秒，最多受击 3 次，已有 ${count}/5 种武器徽记，${unlocked?'进入挑战':'未解锁'}">${art(weapon.evoArt,'trial-duel-art')}<span class="trial-duel-info"><b>首领擂台</b><small>不带装备 · 80 秒 · 最多受击 3 次</small></span><span class="trial-duel-record"><b>${count}/5</b><small>徽记</small></span><span class="trial-duel-arrow" aria-hidden="true">${unlocked?art('ui-v40-play'):'🔒'}</span></button>`;
}
export function renderTrialHall(profile,{island=1,stageId=null,tabs}={}){
 const zone=islandFor(island),stage=STAGE(selectTrialStage(profile,zone.id,stageId));
 return `<section class="shop-panel trial-panel trial-hall-v42 trial-theme-${zone.id}"><header class="shop-head trial-hall-head"><button class="shop-back" data-action="map" aria-label="返回关卡">${art('ui-v41-back')}</button><h2>挑战大厅</h2><div class="wallet trial-hall-total" aria-label="星光试炼总进度 ${totalTiers(profile)}/${CHAPTERS.length*3}">${art('garden-crown')}<b>${totalTiers(profile)}/${CHAPTERS.length*3}</b></div></header>${tabs??fallbackTabs()}${trialIslandNav(zone)}<div class="trial-hall-body" tabindex="0" aria-label="星光试炼与首领擂台"><article class="trial-hall-feature" aria-label="当前挑战 ${stage.name}">${stagePoster(profile,stage)}${stageWaypoints(profile,zone,stage)}</article>${tierSelector(profile,stage)}${duelButton(profile,stage)}${renderBuildChallenge(profile,stage)}${renderContractPanel(profile,stage)}</div></section>`;
}
