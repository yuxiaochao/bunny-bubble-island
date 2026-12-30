import {CONTRACTS,CONTRACT_IDS,contractDef,contractCount,contractAllowed,contractTotal,totalContractCount,buildGate,BUILD_CONTRACTS,BUILD_CONTRACT_IDS,activeBuildContract,buildQuota} from './bubble-contracts.mjs?v=542';
import {uiAsset as asset} from './bubble-assets-plan.mjs?v=542';
const art=(id,cls='')=>`<img${cls?' class="'+cls+'"':''} src="${asset(id)}" alt="" draggable="false" decoding="async">`;
/** Only island finale challenges get a contract panel. Standard trials are
 * unchanged, and a locked contract has a single compact progression cue. */
export function renderContractPanel(profile,stage){
 if(stage.n!==3)return '';
 const count=contractCount(profile,stage.id),open=contractAllowed(profile,stage.id,CONTRACT_IDS[0]);
 return `<section class="contract-shrine ${open?'':'contract-shrine-locked'}" aria-label="秘境契约"><header class="contract-shrine-head">${art('garden-crown')}<div><h3>秘境契约</h3><small>${open?'印章 '+totalContractCount(profile)+'/'+contractTotal()+' · 携带装备':'星光 III 通关后开启'}</small></div><span class="contract-seal-progress" aria-label="已收藏 ${count}/3 枚契约印章">${CONTRACT_IDS.map((id,i)=>`<i class="${i<count?'earned':''}">${i<count?'✦':'◇'}</i>`).join('')}</span></header>${open?`<div class="contract-options">${CONTRACT_IDS.map(id=>{
 const d=CONTRACTS[id],rec=profile.contracts?.[stage.id]?.[id],allowed=contractAllowed(profile,stage.id,id);
 return `<button class="contract-card ${id} ${rec?'earned':allowed?'ready':'locked'}" data-contract="${stage.id}|${id}" ${allowed?'':'disabled'} aria-label="${d.name}，${d.cue}，${rec?'已收藏，最佳 '+rec.best+' 秒':allowed?'首胜 '+d.reward+' 星星':'前一契约通关后开启'}">${art(d.art,'contract-art')}<span class="contract-info"><strong>${d.name}</strong><small>${d.cue}</small></span><span class="contract-reward">${rec?`<b>✓ ${rec.best}s</b><small>个人纪录</small>`:allowed?`<b>+${d.reward}${art('star')}</b><small>首胜印章</small>`:'<b>🔒</b><small>尚未开启</small>'}</span></button>`;
 }).join('')}</div>`:''}</section>`;
}
export function renderContractResult(result,g){
 const d=contractDef(result?.id);if(!d)return '';
 if(d.counter&&g){const count=g.stats?.[d.counter]||0,need=buildQuota(g.stageId,result.id),pct=Math.min(100,Math.round(count/Math.max(1,need)*100));
  return '<article class="contract-result build-result-trophy '+(result.won?'won':'')+'"><div class="build-trophy-image">'+art(d.art)+'<i>'+(result.won?'✓':'◇')+'</i></div><div class="build-trophy-name"><b>'+d.name+'</b><small>'+(result.won?(result.first?'流派印章已收藏':result.best?'个人纪录刷新':'已完成'):(result.reason||'目标未达成'))+'</small></div><div class="build-result-meter"><small>'+d.cue+'</small><strong>'+count+' / '+need+'</strong><i><em style="width:'+pct+'%"></em></i></div><div class="build-trophy-time"><span>'+art('garden-crown')+'<small>领主</small></span><b>'+(g.bossCleared?'已击败':'未击败')+'</b><span>'+art('bubble')+'<small>用时</small></span><b>'+Math.ceil(g.t*10)/10+'s</b></div></article>';
 }
 
 return `<div class="contract-result ${result.won?'won':''}">${art(d.art)}<span><b>${d.name} ${result.won?'完成':'未完成'}</b><small>${result.won?(result.first?'✦ 印章已收藏':result.best?'个人纪录刷新':'本次已完成'):(result.reason||'目标未达成')}</small></span><strong>${result.won?result.time+'s':'—'}</strong></div>`;
}

export function renderBuildChallenge(profile,stage){
 if(!buildGate(profile,stage.id))return '';
 const id=activeBuildContract(profile),d=BUILD_CONTRACTS[id],records=profile.buildContracts?.[stage.id]||{},count=Object.keys(records).length;
 const seals=BUILD_CONTRACT_IDS.map(k=>'<span class="'+(records[k]?'earned':'')+'">'+art(BUILD_CONTRACTS[k].art)+'<i>'+(records[k]?'✓':'◇')+'</i></span>').join('');
 const button=d?'<button class="build-challenge-launch" data-contract="'+stage.id+'|'+id+'">'+art(d.art)+'<span><b>'+d.name+'</b><small>'+d.cue+' '+buildQuota(stage.id,id)+' 次</small><small class="build-recommend">'+art('weapon-'+d.weapon)+'推荐</small></span><strong>'+(records[id]?records[id].best+'s':'首胜 +'+d.reward)+'</strong></button>':'<button class="build-challenge-launch" data-action="equipment" data-equipment-tab-open="jobs">'+art('gear-frost-focus')+'<span><b>选择职业专精</b><small>选择任一职业专精</small></span><strong>›</strong></button>';
 return '<section class="build-challenge-card"><header><h3>流派挑战</h3><small>携带装备 · 不排行</small><b>'+count+'/'+BUILD_CONTRACT_IDS.length+'</b></header><div class="build-seals">'+seals+'</div>'+button+'</section>';
}
