/** V50: late-game, unranked island contracts. They are deliberately separate
 * from the standard trial tiers, leaderboard, campaign clears and gear drops.
 * All fitted equipment and character choices work here; players collect one
 * permanent seal per contract and can replay for a personal time record. */
import {CHAPTERS} from './bubble-chapters.mjs?v=542';
export const CONTRACTS=Object.freeze({
 'contract-storm':Object.freeze({name:'星阵风暴',short:'星阵',art:'fusion-prism',cue:'星阵接连落下',desc:'每隔一会儿出现星阵，提前走位避开落点。',reward:24,period:10,warn:1.55}),
 'contract-hunt':Object.freeze({name:'精英契约',short:'猎手',art:'voyage-bounty',cue:'救出 3 个精英',desc:'四波精英在领主动身前出现，至少救出 3 个再击败领主。',reward:40,quota:3}),
 'contract-oath':Object.freeze({name:'守护誓约',short:'誓约',art:'shield',cue:'最多受伤 2 次',desc:'护盾不计受伤。最多失去 2 次爱心，并击败领主。',reward:60,maxDamage:2,period:18,warn:1.7})
});
export const CONTRACT_IDS=Object.freeze(Object.keys(CONTRACTS));
export const contractDef=id=>Object.hasOwn(CONTRACTS,id)?CONTRACTS[id]:null;
const finalStage=id=>CHAPTERS.some(s=>s.id===id&&s.n===3);
const gate=(profile,stageId)=>finalStage(stageId)&&profile.stageClears?.includes(stageId)&&profile.trialTiers?.[stageId]===3;
const asRecord=(v,max)=>Number.isFinite(v?.best)&&v.best>0&&v.best<=max?{
 best:Math.ceil(v.best*10)/10,wins:Math.max(1,Math.min(9999,Math.floor(Number(v.wins)||1)))}:null;
export function normalizeContracts(raw,profile){
 const contracts={};for(const stage of CHAPTERS){if(!gate(profile,stage.id))continue;
  const out={};for(const id of CONTRACT_IDS){const rec=asRecord(raw.contracts?.[stage.id]?.[id],stage.duration);if(!rec)break;out[id]=rec;}
  if(Object.keys(out).length)contracts[stage.id]=out;
 }
 return {contracts};
}
export function contractAllowed(profile,stageId,id){
 const index=CONTRACT_IDS.indexOf(id);return index>=0&&gate(profile,stageId)&&(index===0||!!profile.contracts?.[stageId]?.[CONTRACT_IDS[index-1]]);
}
export const contractCount=(p,id)=>CONTRACT_IDS.filter(k=>p.contracts?.[id]?.[k]).length;
export const totalContractCount=p=>CHAPTERS.filter(s=>s.n===3).reduce((sum,s)=>sum+contractCount(p,s.id),0);
export const contractTotal=()=>CHAPTERS.filter(s=>s.n===3).length*CONTRACT_IDS.length;
export const contractStage=(base,id)=>{
 const def=contractDef(id);if(!def||!base||base.n!==3)return base;
 const bossAt=Math.floor(base.bossAt*.94),hunt=id==='contract-hunt',storm=id==='contract-storm';
 const extras=hunt?[.22,.42,.63,.82]:[.38,.70,.86];
 const elites=[...new Set(extras.map(n=>Math.round(bossAt*n)))].sort((a,b)=>a-b);
 return {...base,contractId:id,bossAt,elites,bossHP:Math.ceil(base.bossHP*(storm?1.20:hunt?1.23:1.27)),spawnFactor:base.spawnFactor*(storm?.88:hunt?.90:.92)};
};
/** Deliberate, telegraphed hazard patterns centered at the player's old
 * position, not tracking them while the warning is active. All attacks use
 * the game's existing capped hazard/queue and damage logic. */
export function contractHazards(g){
 const def=contractDef(g.contractId);if(!def?.period||g.t<(g.contractPulseAt??12))return [];
 g.contractPulseAt=g.t+def.period;g.contractPulses=(g.contractPulses||0)+1;
 const p=g.player,points=[[0,0]],count=g.contractId==='contract-storm'?3:2,angle=g.contractPulses%2?Math.PI/6:Math.PI/2;
 for(let i=0;i<count;i++){const a=angle+i*Math.PI*2/count;points.push([Math.cos(a)*57,Math.sin(a)*57]);}
 return points.map(([dx,dy],n)=>({x:p.x+dx,y:p.y+dy,r:n?22:27,warn:def.warn+(n ? .15 : 0),kind:'trial'}));
}
export const contractFailed=g=>{const d=contractDef(g.contractId);return !!(d?.maxDamage!=null&&g.stats.damage>d.maxDamage);};
export const contractGoalMet=g=>{const d=contractDef(g.contractId);return !!d&&g.hasMoved===true&&!contractFailed(g)&&(!d.quota||g.stats.elites>=d.quota);};
export function contractObjective(g){
 const d=contractDef(g.contractId);if(!d)return null;
 if(d.quota)return {art:d.art,label:'精英救援',value:Math.min(g.stats.elites,d.quota)+'/'+d.quota,done:g.stats.elites>=d.quota};
 if(d.maxDamage!=null)return {art:'heart',label:'誓约·受伤',value:g.stats.damage+'/'+d.maxDamage,done:g.stats.damage<=d.maxDamage};
 return {art:d.art,label:'下一轮星阵',value:Math.max(0,Math.ceil((g.contractPulseAt??12)-g.t))+' 秒',done:false};
}
/** The only permanent result is this private record and first-success stars.
 * No stars for failure or repeated attempts, no leaderboard/campaign mutations.
 * The caller keeps the existing run-id deduplication boundary. */
export function settleContract(p,g){
 const id=g.contractId,d=contractDef(id),stage=CHAPTERS.find(s=>s.id===g.stageId);
 const allowed=!!d&&!!stage&&contractAllowed(p,g.stageId,id)&&!g.practice&&!g.duel&&!g.expedition;
 const won=allowed&&g.status==='won'&&g.bossCleared===true&&contractGoalMet(g)&&Number.isFinite(g.t)&&g.t>0&&g.t<=stage.duration;
 if(!won)return {reward:0,contractDone:{id,won:false,first:false,best:false,reason:!allowed?'秘境未开启':contractFailed(g)?'受伤次数超过限制':d.quota&&g.stats.elites<d.quota?'精英救援目标未完成':!g.hasMoved?'需要主动走位':'领主尚未击败'}};
 p.contracts??={};const records=p.contracts[g.stageId]??={},old=records[id],time=Math.ceil(g.t*10)/10,first=!old,best=first||time<old.best;
 records[id]={best:best?time:old.best,wins:Math.min(9999,(old?.wins||0)+1)};
 return {reward:first?d.reward:0,contractDone:{id,won:true,first,best,time,previous:old?.best||null}};
}
