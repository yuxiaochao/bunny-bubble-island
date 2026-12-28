/** V28–31: each node is a real encounter, and each trip is a persisted run. */
export const VOYAGE_NODES={
 rest:{name:'露水泉',art:'garden-pond',path:'calm',detail:'+2 爱心 / 满心加盾',cost:0,stars:0,seeds:0},
 market:{name:'流浪商人',art:'voyage-market',path:'calm',detail:'选一张魔法卡',cost:4,stars:0,seeds:0},
 chest:{name:'宝藏秘径',art:'prop-chest',path:'wild',detail:'精英宝箱 · +2 种子',cost:0,stars:4,seeds:2},
 mystery:{name:'星光奇遇',art:'voyage-event',path:'wild',detail:'随机祝福 · 额外精英',cost:0,stars:2,seeds:1}
};
export const VOYAGE_XP=[3,8,15,24,37,54,75,100,130,165,205,250,300,355,415];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,Math.floor(Number(x)||0)));
const ids=(a)=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&/^[\w-]{1,40}$/.test(x)))].slice(0,30):[];
const pick=(x,valid,fallback)=>valid.includes(x)?x:fallback;
const safeLevels=(raw)=>Object.fromEntries(Object.entries(raw&&typeof raw==='object'?raw:{}).filter(([id,v])=>/^[\w-]{1,40}$/.test(id)&&Number.isFinite(v)&&v>=1).slice(0,30).map(([id,v])=>[id,clamp(v,1,3)]));
export const voyageAvailable=(p,island)=>[1,2,3].includes(island)&&(island===1?p.stageClears.includes('1-1'):p.stageClears.includes(island+'-3'));
export function normalizeCarry(c){if(!c||typeof c!=='object')return null;return {hero:pick(c.hero,['hero','bear','cat'],'hero'),bubble:pick(c.bubble,['star','crystal','giant','ice','rainbow'],'star'),wand:pick(c.wand,['normal','spring','fan'],'normal'),technique:typeof c.technique==='string'&&/^[\w-]{1,40}$/.test(c.technique)?c.technique:null,hp:clamp(c.hp,1,9),maxHP:clamp(c.maxHP,4,9),guard:c.guard?1:0,cardLevels:safeLevels(c.cardLevels),branches:Object.fromEntries(Object.entries(c.branches&&typeof c.branches==='object'?c.branches:{}).filter(([k,v])=>/^[\w-]{1,40}$/.test(k)&&typeof v==='string'&&/^[\w-]{1,40}$/.test(v)).slice(0,12)),cards:ids(c.cards),xp:clamp(c.xp,0,3000),tier:clamp(c.tier,0,VOYAGE_XP.length),level:clamp(c.level,0,100)};}
export function normalizeVoyage(v,leg,status){if(v?.version!==1)return null;const node=status==='active'&&Object.hasOwn(VOYAGE_NODES,v.node)?v.node:null;return {version:1,seed:clamp(v.seed,0,0xffffffff),node,purse:clamp(v.purse,0,99),carry:leg>0?normalizeCarry(v.carry):null,visits:(Array.isArray(v.visits)?v.visits:[]).slice(0,leg).filter(n=>Object.hasOwn(VOYAGE_NODES,n))};}
export function newVoyage(id){let seed=2166136261;for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619);return {version:1,seed:seed>>>0,node:null,purse:5,carry:null,visits:[]};}
export function voyageOptions(v,leg){return leg===0?['rest','market','chest']:leg===1?['rest','market','mystery']:['rest','market','chest','mystery'];}
export function selectVoyageNode(e,id){const v=e?.voyage,n=VOYAGE_NODES[id];if(e?.status!=='active'||!v||!n||!voyageOptions(v,e.leg).includes(id)||v.purse<n.cost)return false;v.node=id;e.path=n.path;return true;}
export function mysteryBoon(v,leg){return ['shield','wind','treasure'][(v.seed+leg*17)%3];}
export function voyageBoon(e){return e.voyage?.node==='mystery'?mysteryBoon(e.voyage,e.leg):null;}
export function stageVoyage(stage,s){const n=VOYAGE_NODES[s.voyage.node],leg=s.leg,hard=n.path==='wild',bossAt=Math.round(stage.bossAt*[.74,.66,.72][leg]),duration=bossAt+Math.round((stage.duration-stage.bossAt)*.74)+18;
 const elites=[Math.round(bossAt*.48),...(leg>0||hard?[Math.round(bossAt*.78)]:[])];if(hard&&leg>0)elites.push(Math.round(bossAt*.30));elites.sort((a,b)=>a-b);
 return {...stage,bossAt,duration,bossHP:Math.ceil(stage.bossHP*(hard?1.03:.83)*[.88,1.22,1.62][leg]),elites,spawnFactor:stage.spawnFactor*(hard?.94:1.09)*[1,.89,.82][leg],enemyOffset:stage.enemyOffset+(hard?9:0)+leg*9,route:true};}
export function captureCarry(g){return normalizeCarry({hero:g.hero,bubble:g.weapon,wand:g.wand,technique:g.technique,hp:g.player.hp,maxHP:g.player.maxHP,guard:g.player.guard,cardLevels:g.cardLevels,branches:g.branches,cards:g.cards,xp:(g.travelXP||0)+g.xp,tier:g.xpTier,level:g.level});}
export function settleVoyage(p,e,g,win){const v=e.voyage,n=VOYAGE_NODES[v.node],node=v.node;const seeds=win?1+n.seeds+(e.leg===2?2:0):g.saved>=15?1:0,coins=win?3+Math.min(5,g.stats.elites*2):0;v.purse=Math.min(99,Math.max(0,v.purse-n.cost)+coins);v.visits.push(node);v.node=null;if(win)v.carry=captureCarry(g);p.seeds=Math.min(9999,(p.seeds||0)+seeds);return {seeds,coins,node,extra:win?n.stars:0};}
