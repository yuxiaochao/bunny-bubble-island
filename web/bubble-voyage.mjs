import {normalizeEquipment} from './bubble-equipment.mjs?v=542';
/** V28–31: each node is a real encounter, and each trip is a persisted run. */
export const VOYAGE_NODES={
 rest:{name:'露水泉',art:'garden-pond',path:'calm',detail:'+2 爱心 / 满心加盾',cost:0,stars:0,seeds:0},
 market:{name:'流浪商人',art:'voyage-market',path:'calm',detail:'选一张魔法卡',cost:4,stars:0,seeds:0},
 chest:{name:'宝藏秘径',art:'prop-chest',path:'wild',detail:'精英宝箱 · +2 种子',cost:0,stars:4,seeds:2},
 mystery:{name:'星光奇遇',art:'voyage-event',path:'wild',detail:'随机祝福 · 额外精英',cost:0,stars:2,seeds:1},
 forge:{name:'魔法工坊',art:'voyage-forge',path:'calm',detail:'武器配方 · 专属强化',cost:5,stars:0,seeds:0},
 windway:{name:'疾风岔道',art:'voyage-wind',path:'wild',detail:'闪避快 15% · 首领先来',cost:0,stars:2,seeds:1,coins:2},
 bounty:{name:'精英悬赏',art:'voyage-bounty',path:'wild',detail:'救援 2 精英 · +8 星 +2 种子',cost:0,stars:8,seeds:2,quota:2}
};
/** V3 encounters expose two explicit plans. Coin prices are settled once, at battle end. */
export const VOYAGE_DECISIONS={
 rest:{
  recover:{name:'饮下露水',art:'heart',cue:'+2 爱心 / 满心加盾',heal:2,guardFull:true},
  gather:{name:'采集露珠',art:'star',cue:'胜利 +3 星币',coins:3}
 },
 market:{
  draft:{name:'魔法卷轴',art:'rainbow',cue:'选 1 张魔法卡',cost:4,draft:'market'},
  supplies:{name:'旅行补给',art:'shield',cue:'+1 爱心 · 护盾',cost:2,heal:1,guard:true}
 },
 forge:{
  enchant:{name:'武器锻造',art:'fusion-prism',cue:'武器配方 / 觉醒',cost:5,draft:'forge'},
  polish:{name:'轻灵铭文',art:'quick',cue:'护盾 · 闪避 −15%',cost:3,guard:true,boon:'wind'}
 },
 chest:{
  cache:{name:'近处宝箱',art:'prop-chest',cue:'稀有卡 · +2 种子',rare:1},
  vault:{name:'秘藏宝库',art:'garden-crown',cue:'额外精英 · 2 救援',rare:1,extraElite:true,quota:2,stars:10,seeds:3}
 },
 mystery:{
  guardian:{name:'守护星灵',art:'shield',cue:'开局护盾',boon:'shield'},
  breeze:{name:'疾风星灵',art:'quick',cue:'闪避 −15%',boon:'wind'},
  fortune:{name:'幸运星灵',art:'star',cue:'胜利 +10 星星',boon:'treasure'}
 }
};
export function voyageDecisions(v,leg,node=v?.node){
 if(v?.version!==3||!VOYAGE_DECISIONS[node])return [];
 const plans=Object.entries(VOYAGE_DECISIONS[node]);
 if(node==='mystery')plans.splice(scramble(v.seed+leg*71)%3,1);
 return plans.map(([id,d])=>({id,...d,cost:d.cost||0}));
}
export function voyageNodeAffordable(v,leg,node){
 const n=VOYAGE_NODES[node];if(!n)return false;
 const plans=voyageDecisions(v,leg,node);
 return plans.length?plans.some(d=>v.purse>=d.cost):v.purse>=n.cost;
}
export function voyageTerms(v,leg){
 const n=VOYAGE_NODES[v?.node];if(!n)return null;
 const choices=voyageDecisions(v,leg);
 if(!choices.length)return {...n,heal:v.node==='rest'?2:0,guardFull:v.node==='rest',draft:['market','forge'].includes(v.node)?v.node:null,rare:v.node==='chest'?1:0};
 const d=choices.find(d=>d.id===v.decision);
 return d?{...n,cost:0,...d,coins:(n.coins||0)+(d.coins||0),name:n.name,decisionName:d.name}:null;
}
export function chooseVoyageDecision(e,id){
 const v=e?.voyage;if(e?.status!=='active'||v?.version!==3)return false;
 const d=voyageDecisions(v,e.leg).find(d=>d.id===id);
 if(!d||v.purse<d.cost)return false;
 v.decision=id;return true;
}
export const VOYAGE_XP=[3,8,15,24,37,54,75,100,130,165,205,250,300,355,415];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,Math.floor(Number(x)||0)));
const ids=(a)=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&/^[\w-]{1,40}$/.test(x)))].slice(0,30):[];
const pick=(x,valid,fallback)=>valid.includes(x)?x:fallback;
const safeLevels=(raw)=>Object.fromEntries(Object.entries(raw&&typeof raw==='object'?raw:{}).filter(([id,v])=>/^[\w-]{1,40}$/.test(id)&&Number.isFinite(v)&&v>=1).slice(0,30).map(([id,v])=>[id,clamp(v,1,3)]));
export const voyageAvailable=(p,island)=>[1,2,3,4].includes(island)&&(island===1?p.stageClears.includes('1-1'):p.stageClears.includes(island+'-3'));
/** Freeze only the fitted gear and active career, rather than mutable inventory.
 * Old in-progress trips normalize to an empty kit and cannot acquire gear mid-voyage. */
export function normalizeVoyageEquipment(raw){
 const e=normalizeEquipment({equipment:raw}).equipment;
 return normalizeEquipment({equipment:{owned:Object.values(e.slots).filter(Boolean),slots:e.slots,jobs:e.job?[e.job]:[],job:e.job,paths:e.paths}}).equipment;
}
export function normalizeCarry(c){if(!c||typeof c!=='object')return null;return {hero:pick(c.hero,['hero','bear','cat'],'hero'),bubble:pick(c.bubble,['star','crystal','giant','ice','rainbow'],'star'),wand:pick(c.wand,['normal','spring','fan'],'normal'),technique:typeof c.technique==='string'&&/^[\w-]{1,40}$/.test(c.technique)?c.technique:null,hp:clamp(c.hp,1,9),maxHP:clamp(c.maxHP,4,9),guard:c.guard?1:0,cardLevels:safeLevels(c.cardLevels),branches:Object.fromEntries(Object.entries(c.branches&&typeof c.branches==='object'?c.branches:{}).filter(([k,v])=>/^[\w-]{1,40}$/.test(k)&&typeof v==='string'&&/^[\w-]{1,40}$/.test(v)).slice(0,12)),cards:ids(c.cards),xp:clamp(c.xp,0,3000),tier:clamp(c.tier,0,128),level:clamp(c.level,0,256),equipment:normalizeVoyageEquipment(c.equipment),heroAwakening:c.heroAwakening===true};}
const oldOptions=leg=>leg===0?['rest','market','chest']:leg===1?['rest','market','mystery']:['rest','market','chest','mystery'];
const scramble=x=>{let n=x>>>0;n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return (n^(n>>>15))>>>0;};
/** V2 offers are deterministic from the persisted voyage seed; no reload rerolls. */
export function voyageOptions(v,leg){
 if(v?.version!==2&&v?.version!==3)return oldOptions(leg);
 const pool=['chest','mystery','windway','bounty'];let seed=scramble(v.seed);
 for(let i=pool.length-1;i>0;i--){seed=scramble(seed+i+1);const j=seed%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 const r=leg%4,merchant=(scramble(v.seed+13)+leg)%2?'forge':'market';
 return ['rest',merchant,pool[r],pool[(r+1)%4]];
}
export function normalizeVoyage(v,leg,status){
 if(![1,2,3].includes(v?.version))return null;
 const out={version:v.version,seed:clamp(v.seed,0,0xffffffff),node:null,purse:clamp(v.purse,0,99),carry:leg>0?normalizeCarry(v.carry):null,visits:[]};
 out.visits=(Array.isArray(v.visits)?v.visits:[]).slice(0,status==='failed'?leg+1:leg).filter((n,i)=>voyageOptions(out,i).includes(n));
 if(v.version===3){out.decision=null;out.decisions=Array.from({length:out.visits.length},(_,i)=>voyageDecisions(out,i,out.visits[i]).some(d=>d.id===v.decisions?.[i])?v.decisions[i]:null);}
 if(status==='active'&&voyageOptions(out,leg).includes(v.node)&&voyageNodeAffordable(out,leg,v.node)){
  out.node=v.node;
  if(v.version===3&&voyageDecisions(out,leg).some(d=>d.id===v.decision&&d.cost<=out.purse))out.decision=v.decision;
 }
 return out;
}
export function newVoyage(id,version=1){let seed=2166136261;for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619);return {version:[2,3].includes(version)?version:1,seed:seed>>>0,node:null,purse:5,carry:null,visits:[],...(version===3?{decision:null,decisions:[]}:{})};}
export function selectVoyageNode(e,id){const v=e?.voyage,n=VOYAGE_NODES[id];if(e?.status!=='active'||!v||!n||!voyageOptions(v,e.leg).includes(id)||!voyageNodeAffordable(v,e.leg,id))return false;if(v.version===3&&v.node!==id)v.decision=null;v.node=id;e.path=n.path;return true;}
export function mysteryBoon(v,leg){return ['shield','wind','treasure'][(v.seed+leg*17)%3];}
export function voyageBoon(e){const v=e.voyage,node=v?.node;if(v?.version===3&&voyageDecisions(v,e.leg).length)return voyageTerms(v,e.leg)?.boon||null;return node==='mystery'?mysteryBoon(v,e.leg):node==='windway'?'wind':null;}
export function stageVoyage(stage,s){const n=voyageTerms(s.voyage,s.leg)||VOYAGE_NODES[s.voyage.node],leg=s.leg,hard=n.path==='wild',wind=s.voyage.node==='windway',bounty=s.voyage.node==='bounty';
 const bossAt=Math.round(stage.bossAt*[.74,.66,.72][leg]*(wind?.86:1)),duration=bossAt+Math.round((stage.duration-stage.bossAt)*.74)+18;
 const elites=[Math.round(bossAt*.48),...(leg>0||hard?[Math.round(bossAt*.78)]:[])];if(hard&&leg>0)elites.push(Math.round(bossAt*.30));if(bounty||n.extraElite)elites.push(Math.round(bossAt*.22));elites.sort((a,b)=>a-b);
 return {...stage,bossAt,duration,bossHP:Math.ceil(stage.bossHP*(hard?1.03:.83)*[.88,1.22,1.62][leg]*(wind?.92:1)),elites,spawnFactor:stage.spawnFactor*(hard?.94:1.09)*[1,.89,.82][leg]*(wind?1.05:bounty?.98:1),enemyOffset:stage.enemyOffset+(hard?9:0)+leg*9,route:true};
}
export function captureCarry(g){return normalizeCarry({hero:g.hero,bubble:g.weapon,wand:g.wand,technique:g.technique,hp:g.player.hp,maxHP:g.player.maxHP,guard:g.player.guard,cardLevels:g.cardLevels,branches:g.branches,cards:g.cards,xp:(g.travelXP||0)+g.xp,tier:g.xpTier,level:g.level,equipment:g.equipmentSnapshot,heroAwakening:g.heroAwakened===true});}
export function settleVoyage(p,e,g,win){
 const v=e.voyage,n=voyageTerms(v,e.leg),node=v.node,decision=v.decision,fulfilled=!n.quota||g.stats.elites>=n.quota;
 const seeds=win?1+(fulfilled?n.seeds:0)+(e.leg===2?2:0):g.saved>=15?1:0,coins=win?3+Math.min(5,g.stats.elites*2)+(n.coins||0):0;
 v.purse=Math.min(99,Math.max(0,v.purse-n.cost)+coins);v.visits.push(node);v.node=null;if(v.version===3){v.decisions.push(decision||null);v.decision=null;}
 if(win)v.carry=captureCarry(g);
 p.seeds=Math.min(9999,(p.seeds||0)+seeds);
 return {seeds,coins,node,...(decision?{decision,decisionName:n.decisionName}:{}),extra:win&&fulfilled?n.stars:0,...(n.quota?{fulfilled:win&&fulfilled}:{})};
}
