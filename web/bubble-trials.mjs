import {CHAPTERS,STAGE} from './bubble-chapters.mjs?v=541';
import {WEAPONS,weaponRecipe} from './bubble-weapons.mjs?v=541';
const stageIds=CHAPTERS.map(s=>s.id),stages=x=>Array.isArray(x)?[...new Set(x.filter(id=>stageIds.includes(id)))]:[],n=x=>Math.max(0,Math.min(999999,Math.floor(Number(x)||0)));
export const TRIAL_TIERS={
 1:{name:'星光',label:'I',desc:'敌人更强',reward:15},
 2:{name:'精英盛宴',label:'II',desc:'更多精英 · 密集怪群',reward:25},
 3:{name:'勇气试炼',label:'III',desc:'少1心 · 星阵落点',reward:40}
};
export const trialTier=x=>x===true?1:[1,2,3].includes(Number(x))?Number(x):0;
export const highestTier=(p,id)=>p.trialTiers?.[id]||0;
export function tierAllowed(p,id,tier){return stageIds.includes(id)&&p.stageClears.includes(id)&&tier>=1&&tier<=3&&tier<=highestTier(p,id)+1;}
export const totalTiers=p=>Object.values(p.trialTiers||{}).reduce((a,b)=>a+b,0);
export function trialStage(stage,tier){if(tier<2)return stage;const elite=[...stage.elites];const early=Math.round(elite[0]*.55);if(!elite.includes(early))elite.unshift(early);if(tier===3){const late=Math.min(stage.bossAt-7,elite.at(-1)+13);if(late>elite.at(-1))elite.push(late);}
 return {...stage,elites:elite,spawnFactor:stage.spawnFactor*(tier===2?.94:.90),bossHP:Math.ceil(stage.bossHP*(tier===2?1.11:1.21)),trialTier:tier};
}
export const duelAllowed=(p,id)=>stageIds.includes(id)&&p.stageClears.includes(id);
export const duelKey=(stage,weapon)=>stage+'|'+weapon;
export const duelCount=(p,id)=>Object.keys(WEAPONS).filter(w=>p.duels?.[duelKey(id,w)]).length;
export function duelStage(stage){return {...stage,duration:80,bossAt:0,bossHP:stage.chapter===1?Math.max(stage.n===1?120:150,Math.ceil(stage.bossHP*1.36)):Math.max(45,Math.ceil(stage.bossHP*(stage.chapter===4?.57:.66))),elites:[],props:[]};}
export function duelKit(weapon){const w=WEAPONS[weapon]||WEAPONS.star,aux=[...w.recipe];if(!aux.includes('twin'))aux.push('twin');else aux.push('wide');return {aux,active:'rainstorm',evolution:weaponRecipe(weapon)};}
const HERO_IDS=['hero','bear','cat'];
export function normalizeTrials(raw,clears,oldMastery){
 const trialTiers={};for(const id of clears){const k=Math.max(oldMastery.includes(id)?1:0,trialTier(raw.trialTiers?.[id]));if(k)trialTiers[id]=k;}
 const duels={};for(const id of stageIds)for(const weapon of Object.keys(WEAPONS)){const k=duelKey(id,weapon),v=Number(raw.duels?.[k]);if(clears.includes(id)&&Number.isFinite(v)&&v>0&&v<=80)duels[k]=Math.ceil(v*10)/10;}
 const records={weapon:{},hero:{}};
 for(const [group,ids] of [['weapon',Object.keys(WEAPONS)],['hero',HERO_IDS]])for(const id of ids){const r=raw.records?.[group]?.[id]||{};records[group][id]={runs:n(r.runs),wins:n(r.wins),best:n(r.best),stages:stages(r.stages).filter(x=>clears.includes(x)),awakened:group==='weapon'&&(!!r.awakened||raw.discovered?.includes?.('evo-weapon-'+id)||false),triggers:group==='hero'?n(r.triggers):0};}
 const marks=Array.isArray(raw.recordMarks)?[...new Set(raw.recordMarks.filter(x=>typeof x==='string'&&/^(weapon|hero)-[a-z]+-(3|6|9|12|awake)$/.test(x)))].slice(0,50):[];
 return {trialTiers,duels,records,recordMarks:marks};
}
export function recordRun(p,g){
 if(g.practice||g.duel||!g.stageId||!stageIds.includes(g.stageId))return [];
 const won=g.status==='won'&&g.bossCleared&&p.stageClears.includes(g.stageId),marks=[];
 for(const [group,id] of [['weapon',g.weapon],['hero',g.hero]]){const rec=p.records[group][id];if(!rec)continue;rec.runs++;rec.best=Math.max(rec.best,g.saved||0);if(won){rec.wins++;if(!rec.stages.includes(g.stageId))rec.stages.push(g.stageId);}if(group==='hero')rec.triggers+=g.stats?.professionTriggers||0;
  if(group==='weapon'&&g.evolutions?.includes(weaponRecipe(id)))rec.awakened=true;
  if(won)for(const target of [3,6,9,12])if(rec.stages.length>=target){const key=group+'-'+id+'-'+target;if(!p.recordMarks.includes(key)){p.recordMarks.push(key);marks.push({key,group,id,target,reward:target===3?8:target===6?14:target===9?22:30});}}
  if(group==='weapon'&&g.evolutions?.includes(weaponRecipe(id))){const key=group+'-'+id+'-awake';if(!p.recordMarks.includes(key)){p.recordMarks.push(key);marks.push({key,group,id,target:'awake',reward:8});}}
 }
 return marks;
}
export function finishDuel(p,g){if(!duelAllowed(p,g.stageId)||!WEAPONS[g.weapon])return {reward:0,duelDone:null};const key=duelKey(g.stageId,g.weapon),old=p.duels[key],won=g.status==='won'&&g.bossCleared&&(g.stats?.damage||0)<=3;let first=false,best=false,elapsed=0;if(won){elapsed=Math.max(.1,Math.min(80,Math.ceil((g.t||.1)*10)/10));if(!old||elapsed<old){first=!old;best=true;p.duels[key]=elapsed;}}
 return {reward:first?6:0,duelDone:{won,first,best,time:elapsed,previous:old||null}};}
