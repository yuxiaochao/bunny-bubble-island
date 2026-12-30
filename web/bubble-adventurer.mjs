/** V42 adventurer level: a persisted onboarding progression, never a combat stat.
 * Existing adventurers migrate above the final functionality gate. */
export const ADVENTURER_LEVEL_XP=Object.freeze([0,10,28,52,85,120,180,255,345,450,570,710,870,1050,1250,1470,1710,1970,2250,2550]);
export const ADVENTURER_MAX_LEVEL=ADVENTURER_LEVEL_XP.length;
export const ADVENTURER_FEATURES=Object.freeze({
 map:{level:1,name:'主线关卡',art:'home-v39-voyage'},
 practice:{level:1,name:'泡泡训练场',art:'home-v39-practice'},
 weapons:{level:2,name:'泡泡武器',art:'weapon-star'},
 shop:{level:2,name:'伙伴装备',art:'bear'},
 garden:{level:3,name:'乐园小屋',art:'home-v39-garden'},
 book:{level:3,name:'魔法图鉴',art:'fusion-bloom'},
 trials:{level:4,name:'星光试炼',art:'garden-crown'},
 leaderboard:{level:4,name:'排行榜',art:'garden-crown'},
 records:{level:4,name:'战绩手册',art:'garden-crown'},
 challenge:{level:4,name:'成就',art:'star'},
 bestiary:{level:4,name:'怪物图鉴',art:'angry-mint'},
 expedition:{level:5,name:'群岛探险',art:'home-v39-voyage'},
 equipment:{level:5,name:'装备工坊',art:'gear-frost-focus'},
 research:{level:6,name:'魔法研究所',art:'ui-v40-tower'},
 commissions:{level:6,name:'委托',art:'ui-v40-commission'},
 'hero-awakening':{level:10,name:'伙伴觉醒',art:'hero-awaken-hero'},
 'training-presets':{level:12,name:'构筑手札',art:'fusion-bloom'},
 'route-scout':{level:15,name:'航路情报',art:'home-v39-voyage'},
 'build-challenge':{level:18,name:'流派挑战',art:'fusion-prism'},
 'master-journal':{level:20,name:'冒险大师手札',art:'garden-crown'}
});
const aliases={weapon:'weapons',partner:'shop',hero:'shop',wand:'shop',voyage:'expedition',mastery:'trials',duel:'trials',rank:'leaderboard',start:'map',commission:'commissions'};
const maxXP=ADVENTURER_LEVEL_XP.at(-1),legacyXP=ADVENTURER_LEVEL_XP[5],ledgerLimit=256;
const number=(x,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(Number(x))?Math.max(0,Math.min(max,Math.floor(Number(x)))):0;
const validRunId=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
const ledger=raw=>Array.isArray(raw)?[...new Set(raw.filter(validRunId))].slice(-ledgerLimit):[];
const list=x=>Array.isArray(x)?x:[];
const positive=x=>number(x)>0;
function substantive(p){
 if(!p||typeof p!=='object')return false;
 return ['stars','runs','wins','best','seeds'].some(k=>positive(p[k]))
  || ['stageClears','challenges','discovered','recipes','masteryClears','garden','buildings','research','recordMarks','bestiary'].some(k=>list(p[k]).length>0)
  || ['trips','wins','wildWins'].some(k=>positive(p.expeditions?.[k]))
  || !!p.expedition||!!p.technique||!!p.commissions?.selected
  || Object.values(p.commissions?.counts||{}).some(positive)
  || Object.values(p.trialTiers||{}).some(positive)||Object.values(p.duels||{}).some(positive)
  || Object.values(p.unlocked||{}).some(v=>list(v).length>1)
  || Object.entries(p.unlocked||{}).some(([key,v])=>list(v).some(id=>id!==({hero:'hero',bubble:'star',wand:'normal',map:'meadow'}[key])))
  || validRunId(p.lastRun)||list(p.recentRuns).some(validRunId);
}
/** raw and normalized profile are distinct at migration time: use real,
 * validated progress from normalized, not arbitrary raw counters. */
export function normalizeAdventurer(raw={},normalized=raw){
 const a=raw?.adventurer;
 if(a?.version===1&&typeof a.xp==='number'&&Number.isFinite(a.xp)){
  const legacy=a.legacy===true;
  return {version:1,xp:Math.max(legacy?legacyXP:0,number(a.xp,maxXP)),legacy,settled:ledger(a.settled)};
 }
 const legacy=!!substantive(normalized);
 return {version:1,xp:legacy?legacyXP:0,legacy,settled:ledger([...list(normalized?.recentRuns),normalized?.lastRun])};
}
export function featureLevel(id){const key=aliases[id]||id;return Object.hasOwn(ADVENTURER_FEATURES,key)?ADVENTURER_FEATURES[key].level:1;}
export function adventurerInfo(profile){
 const a=normalizeAdventurer(profile),xp=a.xp;
 let level=1;for(let n=1;n<ADVENTURER_LEVEL_XP.length&&xp>=ADVENTURER_LEVEL_XP[n];n++)level=n+1;
 const floor=ADVENTURER_LEVEL_XP[level-1],max=level===ADVENTURER_MAX_LEVEL,nextXP=max?floor:ADVENTURER_LEVEL_XP[level],needed=Math.max(0,nextXP-floor),into=xp-floor;
 const unlocks=Object.keys(ADVENTURER_FEATURES).filter(k=>featureLevel(k)<=level);
 const remaining=Object.keys(ADVENTURER_FEATURES).filter(k=>featureLevel(k)>level),nextUnlockLevel=remaining.length?Math.min(...remaining.map(featureLevel)):null;
 return {level,xp,floor,nextXP,into,needed,remaining:Math.max(0,nextXP-xp),fraction:max?1:Math.max(0,Math.min(1,into/needed)),max,unlocks,nextUnlockLevel,nextUnlocks:remaining.filter(k=>featureLevel(k)===nextUnlockLevel)};
}
export const featureAllowed=(profile,id)=>adventurerInfo(profile).level>=featureLevel(id);
export function adventurerHasSettled(profile,runId){
 return validRunId(runId)&&ledger(profile?.adventurer?.settled).includes(runId);
}
/** Meaningful attempts give a little XP; first wins move onboarding faster.
 * Practice and rapid quit/reset cannot be used as XP farming. */
export function adventurerXPFor(g,{firstClear=false,masteryClear=false,expeditionDone=null,duelDone=null}={}){
 if(!g||g.practice||!['won','lost'].includes(g.status)||!validRunId(g.runId))return 0;
 const t=number(g.t,240),saved=number(g.saved,300),elites=number(g.stats?.elites,12);
 const won=g.status==='won'&&g.bossCleared===true&&(!g.duel||duelDone?.won===true);
 if(!won&&t<12&&saved<3&&elites===0)return 0;
 if(g.duel)return won?12+(duelDone?.first?6:duelDone?.best?3:0):Math.min(7,3+Math.floor(t/20));
 if(!won)return Math.min(12,4+Math.floor(t/15)+Math.floor(saved/10)+Math.min(2,elites));
 const effort=Math.min(10,Math.floor(t/15)+Math.floor(saved/8)+Math.min(2,elites));
 return Math.min(44,16+effort+(firstClear?12:0)+(masteryClear?5:0)+(expeditionDone?.complete?6:0));
}
/** Pure outcome. The real finishRun commits it only after its existing
 * settlement validations; the extended bounded ledger guards repeat XP
 * settlements even after the original 32-run result history rolls over. */
export function settleAdventurer(profile,g,context={}){
 const a=normalizeAdventurer(profile),before=adventurerInfo({adventurer:a});
 const eligible=!!g&&!g.practice&&['won','lost'].includes(g.status)&&validRunId(g.runId)&&!a.settled.includes(g.runId);
 const gain=eligible?adventurerXPFor(g,context):0;
 const next={...a,xp:Math.min(maxXP,a.xp+gain),settled:eligible?ledger([...a.settled,g.runId]):a.settled};
 const after=adventurerInfo({adventurer:next});
 return {adventurer:next,adventurerGain:after.xp-before.xp,adventurerLevelBefore:before.level,adventurerLevelAfter:after.level,adventurerUnlocked:after.unlocks.filter(id=>!before.unlocks.includes(id))};
}
export function noAdventurerGain(profile){const {level}=adventurerInfo(profile);return {adventurerGain:0,adventurerLevelBefore:level,adventurerLevelAfter:level,adventurerUnlocked:[]};}
