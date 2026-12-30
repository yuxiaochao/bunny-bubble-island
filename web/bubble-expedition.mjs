import {normalizeVoyage,newVoyage,voyageAvailable,selectVoyageNode,voyageBoon,voyageTerms,chooseVoyageDecision,stageVoyage,settleVoyage,VOYAGE_NODES} from './bubble-voyage.mjs?v=542';
import {STAGE,chapterCleared} from './bubble-chapters.mjs?v=542';
/** Side adventure: three consecutive arena encounters on an already cleared island.
 * A loss ends the trip but never removes stars/rescues/discoveries. Between fights
 * choose one temporary boon. Campaign clears and mastery are unaffected. */
export const PATHS={
 calm:{name:'花间小路',art:'garden-seed',desc:'怪群较稀 · 安全路线',reward:4,spawn:1.12,hp:.92},
 wild:{name:'精英秘径',art:'angry-elite',desc:'少 1 爱心 · 更多精英',reward:14,spawn:.96,hp:1.22}
};
export const BOONS={
 shield:{name:'守护泉',art:'shield',desc:'下一战开局获得一层泡泡盾'},
 wind:{name:'风之祝福',art:'quick',desc:'下一战闪避冷却缩短 15%'},
 treasure:{name:'星星宝袋',art:'star',desc:'下一战胜利额外获得 10 星星'}
};
export const PROFESSIONS={
 hero:{name:'寻星者',art:'hero',trait:'拾取星星加快闪避恢复',desc:'每拾取 1 颗星星，闪避冷却缩短 0.22 秒'},
 bear:{name:'守护者',art:'bear',trait:'闪避震退周围果冻',desc:'闪避时推开并短暂减速附近果冻，精英和首领不会被推开'},
 cat:{name:'疾风斥候',art:'cat',trait:'闪避滑行更远，结束有风速加成',desc:'闪避持续 0.25 秒，落地后 1.4 秒移动加速 12%'}
};
const uint=x=>Math.max(0,Math.min(9999,Math.floor(Number(x)||0)));
const routeId=x=>typeof x==='string'&&/^[\w-]{1,70}$/.test(x);
export function normalizeExpedition(raw){
 const entries=Array.isArray(raw.expedition?.history)?raw.expedition.history:[];
 const counts={trips:uint(raw.expeditions?.trips),wins:uint(raw.expeditions?.wins),wildWins:uint(raw.expeditions?.wildWins)};
 const e=raw.expedition;if(!e||!routeId(e.id)||![1,2,3,4].includes(e.island)||!['active','failed','complete'].includes(e.status))return {expedition:null,expeditions:counts};
 let history=[];for(let i=0;i<Math.min(3,entries.length);i++){const x=entries[i];if(x?.leg!==i||!Object.hasOwn(PATHS,x.path)||typeof x.win!=='boolean')break;history.push({leg:i,path:x.path,win:x.win,reward:uint(x.reward),boon:Object.hasOwn(BOONS,x.boon)?x.boon:null});if(!x.win)break;}
 const won=history.filter(x=>x.win).length,loss=history.some(x=>!x.win);
 const status=loss||e.status==='failed'?'failed':won===3?'complete':'active';const voyage=normalizeVoyage(e.voyage,won,status);
 return {expedition:{id:e.id,island:e.island,status,history,leg:Math.min(3,won),path:voyage?voyage.node?VOYAGE_NODES[voyage.node].path:null:status==='active'&&Object.hasOwn(PATHS,e.path)?e.path:null,boon:voyage?voyageBoon({voyage,leg:won}):status==='active'&&Object.hasOwn(BOONS,e.boon)?e.boon:null,needsBoon:!voyage&&status==='active'&&won>0&&!Object.hasOwn(BOONS,e.boon),...(voyage?{voyage}:{})},expeditions:counts};
}
export const expeditionAvailable=(p,island)=>[1,2,3,4].includes(island)&&chapterCleared(p.stageClears,island);
export function beginExpedition(p,island,id='route-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),modern=false){
 if(!(modern?voyageAvailable(p,island):expeditionAvailable(p,island))||p.expedition?.status==='active'||!routeId(id))return false;p.expedition={id,island,status:'active',history:[],leg:0,path:null,boon:null,needsBoon:false,...(modern?{voyage:newVoyage(id,modern==='v3'?3:modern==='v2'?2:1)}:{})};return true;
}
export function abandonExpedition(p){const e=p.expedition;if(!e||e.status!=='active')return false;e.status='failed';e.path=null;e.boon=null;e.needsBoon=false;if(e.voyage){e.voyage.node=null;if(e.voyage.version===3)e.voyage.decision=null;}p.expeditions.trips++;return true;}
export function pickBoon(p,id){const e=p.expedition;if(!e||e.status!=='active'||e.voyage||!e.needsBoon||!Object.hasOwn(BOONS,id))return false;e.boon=id;e.needsBoon=false;return true;}
export function pickPath(p,id){const e=p.expedition;if(!e||e.status!=='active'||e.voyage||e.needsBoon||!Object.hasOwn(PATHS,id))return false;e.path=id;return true;}
export function pickEncounter(p,id){const ok=selectVoyageNode(p.expedition,id);if(ok)p.expedition.boon=voyageBoon(p.expedition);return ok;}
export function pickDecision(p,id){const ok=chooseVoyageDecision(p.expedition,id);if(ok)p.expedition.boon=voyageBoon(p.expedition);return ok;}
export function expeditionSnapshot(p){const e=p.expedition;if(!e||e.status!=='active'||e.needsBoon||!Object.hasOwn(PATHS,e.path)||!(e.voyage?voyageAvailable(p,e.island)&&e.voyage.node&&voyageTerms(e.voyage,e.leg):expeditionAvailable(p,e.island)))return null;return {id:e.id,island:e.island,leg:e.leg,path:e.path,boon:e.boon,stageId:e.island+'-'+(e.leg+1),...(e.voyage?{voyage:structuredClone(e.voyage)}:{})};}
export function matchesExpedition(p,s){const x=expeditionSnapshot(p);return !!x&&s?.id===x.id&&s.island===x.island&&s.leg===x.leg&&s.path===x.path&&s.boon===x.boon&&s.stageId===x.stageId&&JSON.stringify(s.voyage||null)===JSON.stringify(x.voyage||null);}
export function routeStage(stage,s){if(!s||s.stageId!==stage.id||!Object.hasOwn(PATHS,s.path))return stage;if(s.voyage?.node&&Object.hasOwn(VOYAGE_NODES,s.voyage.node))return stageVoyage(stage,s);const path=PATHS[s.path],factor=.80,elites=stage.elites.map(e=>Math.round(e*(s.path==='wild'?.68:.8)));if(s.path==='wild')elites.push(Math.min(Math.round(stage.bossAt*.76)-8,elites.at(-1)+14));return {...stage,duration:Math.round(stage.duration*factor),bossAt:Math.round(stage.bossAt*.76),bossHP:Math.ceil(stage.bossHP*factor*path.hp),elites,spawnFactor:stage.spawnFactor*path.spawn,enemyOffset:stage.enemyOffset+(s.path==='wild'?10:0),route:true};}
export function settleExpedition(p,g){
 if(!matchesExpedition(p,g.expedition))return null;const e=p.expedition,s=g.expedition,win=g.status==='won'&&g.bossCleared;
 const voyage=e.voyage?settleVoyage(p,e,g,win):null;const bonus=win?PATHS[s.path].reward+(s.boon==='treasure'?10:0)+(e.leg===2?18:0)+(voyage?.extra||0):0;
 e.history.push({leg:e.leg,path:s.path,win,reward:bonus,boon:s.boon});e.path=null;e.boon=null;
 if(win){e.leg++;if(s.path==='wild')p.expeditions.wildWins++;if(e.leg===3){e.status='complete';e.needsBoon=false;p.expeditions.trips++;p.expeditions.wins++;}else e.needsBoon=!e.voyage;}
 else {e.status='failed';e.needsBoon=false;p.expeditions.trips++;}
 return {win,bonus,complete:e.status==='complete',leg:e.leg,failed:e.status==='failed',...(voyage||{})};
}
