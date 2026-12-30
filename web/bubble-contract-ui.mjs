import {CONTRACTS,CONTRACT_IDS,contractCount,contractAllowed,contractTotal,totalContractCount} from './bubble-contracts.mjs?v=541';
import {uiAsset as asset} from './bubble-assets-plan.mjs?v=541';
const art=(id,cls='')=>`<img${cls?' class="'+cls+'"':''} src="${asset(id)}" alt="" draggable="false" decoding="async">`;
/** Only island finale challenges get a contract panel. Standard trials are
 * unchanged, and a locked contract has a single compact progression cue. */
export function renderContractPanel(profile,stage){
 if(stage.n!==3)return '';
 const count=contractCount(profile,stage.id),open=contractAllowed(profile,stage.id,CONTRACT_IDS[0]);
 return `<section class="contract-shrine ${open?'':'contract-shrine-locked'}" aria-label="秘境契约"><header class="contract-shrine-head">${art('garden-crown')}<div><h3>秘境契约</h3><small>${open?'印章 '+totalContractCount(profile)+'/'+contractTotal()+' · 自由构筑':'星光 III 通关后开启'}</small></div><span class="contract-seal-progress" aria-label="已收藏 ${count}/3 枚契约印章">${CONTRACT_IDS.map((id,i)=>`<i class="${i<count?'earned':''}">${i<count?'✦':'◇'}</i>`).join('')}</span></header>${open?`<div class="contract-options">${CONTRACT_IDS.map(id=>{
 const d=CONTRACTS[id],rec=profile.contracts?.[stage.id]?.[id],allowed=contractAllowed(profile,stage.id,id);
 return `<button class="contract-card ${id} ${rec?'earned':allowed?'ready':'locked'}" data-contract="${stage.id}|${id}" ${allowed?'':'disabled'} aria-label="${d.name}，${d.cue}，${rec?'已收藏，最佳 '+rec.best+' 秒':allowed?'首胜 '+d.reward+' 星星':'前一契约通关后开启'}">${art(d.art,'contract-art')}<span class="contract-info"><strong>${d.name}</strong><small>${d.cue}</small></span><span class="contract-reward">${rec?`<b>✓ ${rec.best}s</b><small>个人纪录</small>`:allowed?`<b>+${d.reward}${art('star')}</b><small>首胜印章</small>`:'<b>🔒</b><small>尚未开启</small>'}</span></button>`;
 }).join('')}</div>`:''}</section>`;
}
export function renderContractResult(result){
 const d=CONTRACTS[result?.id];if(!d)return '';
 return `<div class="contract-result ${result.won?'won':''}">${art(d.art)}<span><b>${d.name} ${result.won?'完成':'未完成'}</b><small>${result.won?(result.first?'✦ 印章已收藏':result.best?'个人纪录刷新':'本次已完成'):(result.reason||'目标未达成')}</small></span><strong>${result.won?result.time+'s':'—'}</strong></div>`;
}
