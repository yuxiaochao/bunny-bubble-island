import {fittedSupported,fittedPlan} from './fitted-bear.mjs?v=542';
import {fittedWardrobe,fittedPortrait} from './fitted-portrait.mjs?v=542';
/** Equipment builds and switchable career paths; no permanent bonuses in standardized trials/duels. */
export const EQUIPMENT_SLOTS=[{id:'helmet',name:'头饰'},{id:'armor',name:'护甲'},{id:'boots',name:'靴子'},{id:'cape',name:'披风'},{id:'wings',name:'翅膀'},{id:'focus',name:'魔法武器'}];
export const EQUIPMENT_SETS={
 frost:{name:'冰霜回响',job:'冰霜法师',label:'冻结 · 控场',color:'#68cdee',tint:0x74d8f8,badge:'❄',match:'ice',bonus:['2 件 · 凛冬脉冲','4 件 · 冰花闪跃','6 件 · 寒霜爆裂']},
 thunder:{name:'逐电星灵',job:'雷霆术士',label:'连锁 · 清场',color:'#e9ae39',tint:0xffd568,badge:'✦',match:'crystal',bonus:['2 件 · 雷光接力','4 件 · 闪电突袭','6 件 · 雷暴接力']},
 star:{name:'星辉追梦',job:'星辉术士',label:'连击 · 爆发',color:'#d796df',tint:0xf598f4,badge:'✧',match:'star',bonus:['2 件 · 星光蓄能','4 件 · 闪跃聚星','6 件 · 流星绽放']},
 guardian:{name:'翡翠守护',job:'翡翠守卫',label:'格挡 · 反击',color:'#73c5a3',tint:0x74dca1,badge:'◆',match:'giant',bonus:['2 件 · 闪跃护盾','4 件 · 屏障反击','6 件 · 余辉震荡']}
};
const SETS=EQUIPMENT_SETS;
export const CAREER_PATHS={
 frost:{balanced:{name:'凛冬回响',art:'gear-frost-focus',cue:'原本冰花与碎冰'},control:{name:'凝霜控场',art:'frost',cue:'宽域减速 · 更久冻结',detail:'脉冲半径 +26，减速 +0.9 秒；六件套强化冻结时长'},shatter:{name:'裂晶爆发',art:'fusion-snow',cue:'冻结后碎冰 · 单体爆发',detail:'已减速目标额外 2 伤害（六件套 3）；脉冲缩小，1.8 秒冷却'}},
 thunder:{balanced:{name:'雷光接力',art:'gear-thunder-focus',cue:'原本电链与突袭'},chain:{name:'电弧清场',art:'gear-thunder-wings',cue:'额外弹跳 · 多目标',detail:'电链多 1 个目标，半径 +16；较长冷却'},charge:{name:'蓄电穿心',art:'weapon-crystal',cue:'同一目标连续 4 次',detail:'同一目标四次命中额外 2 伤害（六件套 3）；1.8 秒冷却，不跳电链'}},
 star:{balanced:{name:'蓄能星爆',art:'gear-star-focus',cue:'原本连击蓄能与星爆'},swift:{name:'星光疾奏',art:'ui-v42-safe-quick',cue:'更快蓄能 · 小型爆发',detail:'两次命中蓄满（不匹配时三次），额外伤害 1（六件 2）；无星爆溅射'},nova:{name:'流星星潮',art:'fusion-prism',cue:'五次命中 · 群体星潮',detail:'五次命中爆发，半径 +22；可波及三名附近敌人（六件更多）'}},
 guardian:{balanced:{name:'翠叶守护',art:'gear-guardian-focus',cue:'原本召盾与反击'},ward:{name:'森语护持',art:'ui-v42-safe-shield',cue:'更快复盾 · 安全反应',detail:'闪避护盾冷却再减 3 秒，四件套格挡保护 1.2 秒；以减速代替反击伤害'},riposte:{name:'翡翠逆袭',art:'weapon-giant',cue:'护盾破裂 · 范围反击',detail:'护盾恢复冷却加 2 秒，反击扩大 20；额外伤害 2（六件 3）'}}
};
export function normalizeCareerPaths(raw){return Object.fromEntries(Object.entries(CAREER_PATHS).filter(([job,paths])=>Object.hasOwn(paths,raw?.[job])&&raw[job]!=='balanced').map(([job])=>[job,raw[job]]));}
export function careerPath(e){return CAREER_PATHS[e?.job]?.[e?.paths?.[e.job]]?e.paths[e.job]:'balanced';}
export function chooseCareerPath(p,job,path){const e=read(p);if(!e.jobs.includes(job)||e.job!==job||!Object.hasOwn(CAREER_PATHS[job]||{},path))return fail(p);e.paths=normalizeCareerPaths({...e.paths,[job]:path});return result(p,e);}

const NAMES={
 frost:[['冰晶冠','冰霜脉冲半径 +15'],['霜绒甲','开局护盾 1 层'],['雪踪靴','闪避冷却缩短 8%'],['极光披风','冰霜减速 +0.65 秒'],['晶羽','冰花闪跃半径 +23'],['雪魄魔杖','冰武器匹配：脉冲半径 +14']],
 thunder:[['雷芒冠','电链半径 +18'],['雷云甲','开局护盾 1 层'],['逐电靴','闪避冷却缩短 8%'],['夜雷披风','电链冷却 −0.45 秒'],['雷光羽','闪电突袭半径 +20'],['雷鸣魔杖','水晶武器匹配：电链半径 +16']],
 star:[['星辰冠','星爆半径 +14'],['星河甲','开局护盾 1 层'],['追星靴','闪避冷却缩短 8%'],['暮星披风','星爆额外目标 +1'],['流光星翼','闪避星能 +1'],['星愿魔杖','星光武器匹配：3 次命中蓄满']],
 guardian:[['翠叶冠','格挡反击半径 +12'],['护心甲','开局护盾 1 层'],['踏叶靴','闪避冷却缩短 8%'],['林息披风','护盾冷却 −1 秒'],['翠羽','格挡反击目标 +1'],['森心魔杖','巨型武器匹配：反击半径 +12']]
};
export const EQUIPMENT_ITEMS=Object.fromEntries(Object.entries(SETS).flatMap(([set,def])=>EQUIPMENT_SLOTS.map(({id:slot},i)=>{const id=set+'-'+slot,[name,desc]=NAMES[set][i];return [id,{id,set,slot,name,desc,art:'gear-'+id,color:def.color}];})));
export const EQUIPMENT_ART=[...Object.values(EQUIPMENT_ITEMS).map(i=>i.art),...Object.keys(SETS).flatMap(set=>[...['hero','bear','cat'].map(hero=>'job-'+set+'-'+hero),'gear-'+set+'-tiara'])];
const isSet=id=>Object.hasOwn(SETS,id),isItem=id=>Object.hasOwn(EQUIPMENT_ITEMS,id);
const slots=()=>Object.fromEntries(EQUIPMENT_SLOTS.map(s=>[s.id,null]));
export function normalizeEquipment(raw={}){
 const src=raw?.equipment&&typeof raw.equipment==='object'?raw.equipment:{},owned=[...new Set(Array.isArray(src.owned)?src.owned.filter(isItem):[])],fitted=slots();
 for(const {id} of EQUIPMENT_SLOTS){const item=src.slots?.[id];if(owned.includes(item)&&EQUIPMENT_ITEMS[item].slot===id)fitted[id]=item;}
 const jobs=[...new Set(Array.isArray(src.jobs)?src.jobs.filter(isSet):[])],victories=Object.fromEntries(Object.keys(SETS).map(k=>[k,Number.isFinite(+src.victories?.[k])?Math.max(0,Math.min(999,Math.floor(+src.victories[k]))):0]));
 return {equipment:{owned,slots:fitted,jobs,job:jobs.includes(src.job)?src.job:null,hunt:isSet(src.hunt)?src.hunt:'frost',victories,paths:normalizeCareerPaths(src.paths),starter:src.starter===true}};
}
const read=p=>normalizeEquipment(p).equipment,result=(p,e)=>({ok:true,profile:{...p,equipment:e}}),fail=p=>({ok:false,profile:p});
export function selectEquipmentHunt(p,id){if(!isSet(id))return fail(p);const e=read(p);e.hunt=id;return result(p,e);}
export function equipItem(p,id){const e=read(p);if(!isItem(id)||!e.owned.includes(id))return fail(p);e.slots[EQUIPMENT_ITEMS[id].slot]=id;return result(p,e);}
export function unequipItem(p,slot){const e=read(p);if(!Object.hasOwn(e.slots,slot))return fail(p);e.slots[slot]=null;return result(p,e);}
export function chooseSpecialization(p,id){const e=read(p);if(id!==null&&!e.jobs.includes(id))return fail(p);e.job=id;return result(p,e);}
export function claimStarterEquipment(p,id){
 const e=read(p);if(e.starter||!isSet(id))return fail(p);e.starter=true;e.hunt=id;
 for(const s of ['helmet','focus']){const item=id+'-'+s;if(!e.owned.includes(item))e.owned.push(item);e.slots[s]=item;}return result(p,e);
}
export function equipmentEffects(p){
 const e=read(p),sets=Object.fromEntries(Object.keys(SETS).map(id=>[id,0]));for(const id of Object.values(e.slots))if(id)sets[EQUIPMENT_ITEMS[id].set]++;
 const set=Object.keys(SETS).sort((a,b)=>sets[b]-sets[a]).find(id=>sets[id]>=2)||null;
 return {slots:{...e.slots},sets,set,job:e.job,path:careerPath(e),dashMultiplier:e.slots.boots?.endsWith('-boots')?.92:1,startGuard:!!e.slots.armor,
 frost:{pieces:sets.frost,pulse:sets.frost>=2||e.job==='frost',dash:sets.frost>=4,shatter:sets.frost>=6,radius:48+(e.slots.helmet==='frost-helmet'?15:0),slow:1.4+(e.slots.cape==='frost-cape'?.65:0),dashRadius:58+(e.slots.wings==='frost-wings'?23:0),match:e.slots.focus==='frost-focus'},
 thunder:{pieces:sets.thunder,chain:sets.thunder>=2||e.job==='thunder',dash:sets.thunder>=4,storm:sets.thunder>=6,radius:85+(e.slots.helmet==='thunder-helmet'?18:0),cooldown:3.2-(e.slots.cape==='thunder-cape'?.45:0),dashRadius:64+(e.slots.wings==='thunder-wings'?20:0),match:e.slots.focus==='thunder-focus'},
 star:{pieces:sets.star,charge:sets.star>=2||e.job==='star',dash:sets.star>=4,nova:sets.star>=6,radius:45+(e.slots.helmet==='star-helmet'?14:0),targets:2+(e.slots.cape==='star-cape'?1:0),dashCharge:1+(e.slots.wings==='star-wings'?1:0),match:e.slots.focus==='star-focus'},
 guardian:{pieces:sets.guardian,ward:sets.guardian>=2||e.job==='guardian',riposte:sets.guardian>=4,shock:sets.guardian>=6,radius:44+(e.slots.helmet==='guardian-helmet'?12:0),targets:2+(e.slots.wings==='guardian-wings'?1:0),cooldown:(sets.guardian>=6?10:14)-(e.slots.cape==='guardian-cape'?1:0),match:e.slots.focus==='guardian-focus'}};
}
export function previewEquipmentDrops(p,count=1){
 const e=read(p),owned=new Set(e.owned),result=[],priority=['armor','boots','cape','wings','helmet','focus'];
 for(let i=0;i<Math.min(2,Math.max(0,count));i++){
  let next;for(const set of [e.hunt,...Object.keys(SETS).filter(k=>k!==e.hunt)]){next=priority.map(slot=>set+'-'+slot).find(id=>!owned.has(id));if(next)break;}if(!next)break;owned.add(next);result.push(next);
 }
 return result;
}
/** Existing unique-run settlement must call exactly once. One targeted unique equipment piece per meaningful adventure; no stacking/farming. */
export function settleEquipment(p,g,{firstClear=false}={}){
 const e=read(p);p.equipment=e;
 if(g.practice||g.duel||g.mastery||!g.stageId||!['won','lost'].includes(g.status))return {items:[],jobs:[]};
 const realVictory=g.status==='won'&&g.bossCleared===true,eliteReward=g.hasMoved===true&&g.t>=35&&(g.stats?.elites||0)>=1,earned=realVictory||eliteReward||(g.hasMoved===true&&g.t>=65&&g.saved>=38);
 if(!earned)return {items:[],jobs:[]};
 const active=g.equipmentBuild?.slots?g.equipmentBuild:equipmentEffects(p),jobs=[];
 if(realVictory)for(const set of Object.keys(SETS))if(active.sets?.[set]>=2){e.victories[set]=Math.min(999,e.victories[set]+1);if(e.victories[set]>=1&&!e.jobs.includes(set)){e.jobs.push(set);jobs.push(set);}}
 const items=previewEquipmentDrops({equipment:e},g.chestGearClaimed&&eliteReward?2:1);e.owned.push(...items);
 return {items,jobs,source:realVictory?'boss':eliteReward?'elite':'adventure'};
}
export function initEquipment(g,p,{carried=false}={}){
 const allowed=!g.duel&&!g.mastery&&(g.campaign||g.practice),build=equipmentEffects(allowed?p:{});
 g.equipmentBuild=build;g.equipmentProc={frostAt:0,thunderAt:0,chargeTarget:null,chargeCount:0,starCharge:0,guardianAt:0,busy:false};
 if(allowed&&!carried&&build.startGuard)g.player.guard=Math.max(1,g.player.guard||0);
 g.stats.equipmentFrost=0;g.stats.equipmentThunder=0;g.stats.equipmentStar=0;g.stats.equipmentGuardian=0;g.stats.careerControl=0;g.stats.careerShatter=0;g.stats.careerChain=0;g.stats.careerCharge=0;g.stats.careerSwift=0;g.stats.careerNova=0;g.stats.careerWard=0;g.stats.careerRiposte=0;return build;
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=(e,g)=>e.hp>0&&!e.shield&&!(e.phaseGateUntil>g.t)&&!(e.protectedUntil>g.t);
const effects=g=>g.equipmentBuild&&g.equipmentProc&&!g.equipmentProc.busy?g.equipmentBuild:null;
const around=(g,c,r,omit=[])=>g.enemies.filter(e=>live(e,g)&&!omit.includes(e.id)&&distance(c,e)<=r+(e.r||0)).sort((a,b)=>distance(c,a)-distance(c,b));
function proc(g,fn){g.equipmentProc.busy=true;try{return fn();}finally{g.equipmentProc.busy=false;}}
function chill(g,c,r,seconds,freeze,emit){
 const targets=around(g,c,r).filter(e=>e.kind!=='boss');
 for(const e of targets){e.slow=Math.max(e.slow||0,seconds);if(freeze)e.frozen=Math.max(e.frozen||0,freeze);}
 if(targets.length){g.stats.equipmentFrost++;g.events?.push('gear-frost');emit?.(g,'gear-frost',c.x,c.y,'ice',.65);}
 return targets;
}
function chain(g,c,r,max,omit,emit,magicHit){
 const targets=around(g,c,r,omit).slice(0,max);let prev=c;
 for(const target of targets){if(!live(target,g))continue;const fx=emit?.(g,'gear-thunder',target.x,target.y,'gold',.52);
  if(fx&&fx.type==='gear-thunder'){fx.fromX=prev.x;fx.fromY=prev.y;}
  if(magicHit)magicHit(g,target,prev.x,prev.y);else target.slow=Math.max(.2,target.slow||0);prev=target;}
 if(targets.length){g.stats.equipmentThunder++;g.events?.push('gear-thunder');if(g.equipmentBuild.job==='thunder')g.player.windTime=Math.max(g.player.windTime||0,.75);}
 return targets;
}
const starTarget=g=>{const kit=g.equipmentBuild?.star,matched=kit?.match&&g.weapon==='star',synergy=g.cards?.some(c=>c==='quick'||c==='twin');if(g.equipmentBuild?.job==='star'){if(g.equipmentBuild.path==='swift')return matched||synergy?2:3;if(g.equipmentBuild.path==='nova')return 5;}return matched||synergy?3:4;};
/** Charge on successful weapon collisions; return only the next charged-hit bonus.
 * Model applies this before boss damage/rescue, so a burst cannot double-rescue its own target. */
export function equipmentHitBonus(g,b,e){const k=effects(g);if(!k||!b?.weapon||b.gearProc)return 0;const p=g.equipmentProc;let n=k.star?.charge&&p.starCharge>=starTarget(g)-1?(k.job==='star'?(k.path==='swift'?(k.star.nova?2:1):k.path==='nova'?1:2):1):0;
 if(e&&k.job==='frost'&&k.path==='shatter'&&g.t>=p.frostAt&&(e.slow>0||e.frozen>0))n+=k.frost.shatter?3:2;
 if(e&&k.job==='thunder'&&k.path==='charge'&&g.t>=p.thunderAt&&p.chargeTarget===e.id&&p.chargeCount===3)n+=k.thunder.storm?3:2;
 return n;}
function starBurst(g,e,kit,emit,magicHit){
 g.stats.equipmentStar++;
 if(kit.job==='star'&&kit.path==='swift'){g.stats.careerSwift++;g.events?.push('gear-swift');emit?.(g,'gear-swift',e.x,e.y,'rainbow',.38);return;}
 if(kit.job==='star'&&kit.path==='nova'){const targets=around(g,e,kit.star.radius+22,[e.id]).slice(0,kit.star.targets+(kit.star.nova?2:1));if(magicHit)for(const other of targets)magicHit(g,other,e.x,e.y);if(targets.length>=2)g.stats.careerNova++;g.events?.push('gear-nova');emit?.(g,'gear-nova',e.x,e.y,'rainbow',.82);return;}
 g.events?.push('gear-star');emit?.(g,'gear-star',e.x,e.y,'rainbow',.78);
 if(kit.star.nova&&magicHit)for(const other of around(g,e,kit.star.radius,[e.id]).slice(0,kit.star.targets))magicHit(g,other,e.x,e.y);
}
function guardianRiposte(g,kit,emit,magicHit){
 if(!kit.guardian?.ward)return;
 const path=kit.job==='guardian'?kit.path:'balanced';
 if(path==='ward'){g.player.inv=Math.max(g.player.inv||0,kit.guardian.riposte?1.2:1);for(const e of around(g,g.player,kit.guardian.radius+20))if(e.kind!=='boss')e.slow=Math.max(e.slow||0,kit.guardian.shock?1.5:.8);g.stats.equipmentGuardian++;g.stats.careerWard++;g.events?.push('gear-ward');emit?.(g,'gear-ward',g.player.x,g.player.y,'green',.72);return;}
 const synergy=g.cards?.includes('shield')||g.active==='orbit',match=kit.guardian.match&&g.weapon==='giant',r=kit.guardian.radius+(kit.guardian.riposte?20:0)+(match?12:0)+(synergy?8:0)+(path==='riposte'?20:0);
 const targets=around(g,g.player,r).slice(0,path==='riposte'?kit.guardian.targets+2:kit.guardian.riposte?kit.guardian.targets+1:2);
 for(const target of targets){if(magicHit){magicHit(g,target,g.player.x,g.player.y);if(path==='riposte'){for(let i=0;i<(kit.guardian.shock?2:1)&&live(target,g);i++)magicHit(g,target,g.player.x,g.player.y);}else if(match&&kit.guardian.shock&&live(target,g))magicHit(g,target,g.player.x,g.player.y);}if(target.kind!=='boss'&&kit.guardian.shock)target.frozen=Math.max(target.frozen||0,.5);}
 g.stats.equipmentGuardian++;if(path==='riposte'&&targets.length){g.stats.careerRiposte++;g.events?.push('gear-riposte');emit?.(g,'gear-riposte',g.player.x,g.player.y,'green',.65);}else{g.events?.push('gear-guardian');emit?.(g,'gear-guardian',g.player.x,g.player.y,'green',.75);}
}
export function onEquipmentHit(g,e,b,{emit,magicHit}={}){
 const kit=effects(g);if(!kit||!b?.weapon||b.gearProc||(!live(e,g)&&e.hp>0))return;
 b.gearProc=true;
 proc(g,()=>{
  if(kit.star?.charge){g.equipmentProc.starCharge++;if(g.equipmentProc.starCharge>=starTarget(g)){g.equipmentProc.starCharge=0;starBurst(g,e,kit,emit,magicHit);}}
  if(kit.frost.pulse&&g.t>=g.equipmentProc.frostAt){
   const frozen=e.slow>0||e.frozen>0,match=kit.frost.match&&g.weapon==='ice',synergy=g.cards?.includes('frost')||g.active==='trail';
   const cp=kit.job==='frost'?kit.path:'balanced',control=cp==='control',shatter=cp==='shatter';
   g.equipmentProc.frostAt=g.t+(shatter?1.8:control?2.6:kit.frost.shatter&&match?1.65:kit.job==='frost'?2.15:2.8);
   const targets=chill(g,e,kit.frost.radius+(match?14:0)+(synergy?8:0)+(control?26:shatter?-14:0),kit.frost.slow+(synergy?.4:0)+(control?.9+(kit.frost.shatter?.4:0):0),control?(kit.frost.shatter?.9:.65):kit.job==='frost'?.34:0,emit);
   if(control&&targets.length>=2)g.stats.careerControl++;
   if(shatter&&frozen){g.stats.careerShatter++;if(!targets.length)g.stats.equipmentFrost++;g.events?.push('gear-shatter');emit?.(g,'gear-shatter',e.x,e.y,'ice',.52);}
   if(cp==='balanced'&&kit.frost.shatter&&frozen&&magicHit)for(const target of targets.filter(t=>t.id!==e.id).slice(0,match?4:3)){magicHit(g,target,e.x,e.y);if(match&&live(target,g))magicHit(g,target,e.x,e.y);}
  }
  if(kit.thunder.chain&&kit.job==='thunder'&&kit.path==='charge'){
   const p=g.equipmentProc;
   if(p.chargeTarget!==e.id){p.chargeTarget=e.id;p.chargeCount=0;}
   if(g.t>=p.thunderAt){p.chargeCount++;if(p.chargeCount>=4){p.chargeCount=0;p.thunderAt=g.t+1.8;g.stats.equipmentThunder++;g.stats.careerCharge++;g.events?.push('gear-charge');emit?.(g,'gear-charge',e.x,e.y,'gold',.58);} }
  }else if(kit.thunder.chain&&g.t>=g.equipmentProc.thunderAt){
   const match=kit.thunder.match&&g.weapon==='crystal',synergy=g.cards?.includes('bounce')||g.cards?.includes('rainbow');
   const wide=kit.job==='thunder'&&kit.path==='chain';
   g.equipmentProc.thunderAt=g.t+kit.thunder.cooldown-(kit.job==='thunder'?.55:0)+(wide?.6:0);
   const connected=chain(g,e,kit.thunder.radius+(match?16:0)+(wide?16:0),(kit.thunder.storm?3:1)+(match||synergy?1:0)+(wide?1:0),[e.id],emit,magicHit);if(wide&&connected.length>=2)g.stats.careerChain++;
  }
 });
}
export function onEquipmentDash(g,{emit,magicHit}={}){
 const kit=effects(g);if(!kit)return;g.player.dashCD*=kit.dashMultiplier;
 proc(g,()=>{if(kit.star?.charge&&(kit.star.dash||kit.job==='star')){g.equipmentProc.starCharge=Math.min(starTarget(g)-1,g.equipmentProc.starCharge+kit.star.dashCharge);emit?.(g,'gear-star-charge',g.player.x,g.player.y,'rainbow',.35);}
  if(kit.guardian?.ward&&!g.player.guard&&g.t>=g.equipmentProc.guardianAt){g.player.guard=1;g.equipmentProc.guardianAt=g.t+kit.guardian.cooldown-(kit.guardian.shock&&kit.guardian.match&&g.weapon==='giant'?1.5:0)-(kit.job==='guardian'?2:0)+(kit.job==='guardian'?(kit.path==='ward'?-3:kit.path==='riposte'?2:0):0);if(kit.job==='guardian'&&kit.path==='ward'){g.stats.careerWard++;g.events?.push('gear-ward');emit?.(g,'gear-ward',g.player.x,g.player.y,'green',.5);}g.events?.push('guard-gain');emit?.(g,'guard-gain',g.player.x,g.player.y,'green',.55);}
  if(kit.frost.dash||kit.job==='frost'){const wide=kit.job==='frost'&&kit.path==='control';const targets=chill(g,g.player,kit.frost.dashRadius+(wide?20:0),kit.frost.slow+(wide?.9:0),wide?(kit.frost.dash?.9:.65):kit.frost.dash?.65:.38,emit);if(wide&&targets.length>=2)g.stats.careerControl++;}
  if(kit.thunder.dash||kit.job==='thunder'){g.player.inv=Math.max(g.player.inv||0,.42);if(!(kit.job==='thunder'&&kit.path==='charge'))chain(g,g.player,kit.thunder.dashRadius,kit.thunder.storm?3:2,[],emit,magicHit);}
 });
}
export function onEquipmentGuard(g,{emit,magicHit}={}){
 const kit=effects(g);if(!kit)return;proc(g,()=>{if(kit.slots.armor==='frost-armor')chill(g,g.player,34,1,.25,emit);if(kit.slots.armor==='thunder-armor'&&kit.thunder.chain&&!(kit.job==='thunder'&&kit.path==='charge'))chain(g,g.player,42,1,[],emit,magicHit);guardianRiposte(g,kit,emit,magicHit);});
}
const POS={cape:{x:-12,y:-4,w:47,h:42,depth:9.5},wings:{x:-12,y:-14,w:88,h:52,depth:9.6},armor:{x:-4,y:0,w:19,h:15,depth:10.15},boots:{x:1,y:10,w:21,h:13,depth:10.16},helmet:{x:-5,y:-46,w:25,h:19,depth:10.18},focus:{x:25,y:-11,w:20,h:24,depth:10.2}};
export function equipmentAppearance(p){
 const build=p?.sets?p:equipmentEffects(p),layers=Object.entries(POS).flatMap(([slot,pos])=>{const id=build.slots?.[slot],item=EQUIPMENT_ITEMS[id];return item?[{slot,id,key:slot==='helmet'?'gear-'+item.set+'-tiara':item.art,set:item.set,...pos}]:[];});
 return {layers,job:build.job,tint:SETS[build.job||build.set]?.tint||null,color:SETS[build.job||build.set]?.color||null};
}
export const equipmentTextureIds=p=>equipmentAppearance(p).layers.map(o=>o.key);
export function clearEquipment(scene){if(scene?.equipmentLayer)for(const i of scene.equipmentLayer.values())i.setVisible(false);scene?.equipmentAura?.clear();}
export function drawEquipment(scene,g,{reduced=false,attachments=true}={}){
 if(!scene?.hero||!g?.equipmentBuild)return clearEquipment(scene);
 const look=equipmentAppearance(g.equipmentBuild),p=g.player,hero=scene.hero;if(!look.layers.length&&!look.job)return clearEquipment(scene);
 scene.equipmentLayer??=new Map();const seen=new Set(),face=p.face<0?-1:1,bob=hero.y-(p.y+13);
 for(const part of attachments?look.layers:[]){if(!scene.textures.exists(part.key))continue;const prev=scene.equipmentLayer.get(part.slot),img=prev||scene.add.image(0,0,part.key);
  if(!prev)scene.equipmentLayer.set(part.slot,img);else if(img.texture.key!==part.key)img.setTexture(part.key);seen.add(part.slot);
  const swing=reduced?0:p.moving?Math.sin(p.motion*11):Math.sin(g.t*2.8)*.3,drift=['wings','cape'].includes(part.slot)?swing*2:part.slot==='boots'?Math.abs(swing):0;
  scene.sized?.(img,part.w,part.h);img.setPosition(p.x+part.x*face,p.y+part.y+bob+drift).setVisible(true).setDepth(part.depth).setFlipX(face<0).setAlpha(part.slot==='cape'?.96:1).setRotation((['wings','cape'].includes(part.slot)?swing*.07:0)*face);
 }
 for(const [key,img] of scene.equipmentLayer)if(!seen.has(key))img.setVisible(false);
 if(look.tint){const a=scene.equipmentAura??(scene.equipmentAura=scene.add.graphics().setDepth(9.3));a.clear();a.fillStyle(look.tint,.12).fillEllipse(p.x,p.y+9,58,18);a.lineStyle(1.8,look.tint,reduced?.42:.33+Math.sin(g.t*3)*.12).strokeEllipse(p.x,p.y+8,54,14);if(look.job&&!reduced)for(let i=0;i<5;i++){const q=g.t*1.25+i*6.283/5;a.fillStyle(look.tint,.75).fillCircle(p.x+Math.cos(q)*30,p.y-22+Math.sin(q)*14,1.6);}
  if(g.equipmentBuild.star?.charge){const count=starTarget(g)-1,ready=Math.min(count,g.equipmentProc?.starCharge||0);for(let i=0;i<count;i++){const x=p.x+(i-(count-1)/2)*9,y=p.y+17;a.fillStyle(i<ready?0xffd6fb:0xa17ca6,i<ready?1:.35).fillCircle(x,y,2.7);if(i<ready)a.lineStyle(1,0xfff5bd,.8).strokeCircle(x,y,3.6);}}
  if(g.equipmentBuild.job==='thunder'&&g.equipmentBuild.path==='charge'){for(let i=0;i<4;i++){const x=p.x+(i-1.5)*9,y=p.y+18;a.fillStyle(i<(g.equipmentProc?.chargeCount||0)?0xffe27c:0x9a86bc,.86).fillCircle(x,y,2.7);}}
  if(g.equipmentBuild.guardian?.ward&&!p.guard){const available=g.t>=(g.equipmentProc?.guardianAt||0);a.lineStyle(1.5,available?0xc7ffe3:0x6eaf8f,available?.9:.35).strokeEllipse(p.x,p.y+10,61,21);}
 }
 else scene.equipmentAura?.clear();
}
export function drawEquipmentEffect(fx,e,low=false){
 const a=e.ttl/e.max,progress=1-a;
 if(e.type==='gear-shatter'){const n=low?5:9,r=12+progress*33;for(let i=0;i<n;i++){const q=i*Math.PI*2/n,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.fillStyle(0xb9f8ff,a).fillTriangle(x,y,x-Math.sin(q)*5-Math.cos(q)*14,y+Math.cos(q)*5-Math.sin(q)*14,x+Math.sin(q)*5-Math.cos(q)*14,y-Math.cos(q)*5-Math.sin(q)*14);}return true;}
 if(e.type==='gear-charge'){for(let i=0;i<(low?3:5);i++){const q=i*Math.PI*2/5,dx=Math.cos(q),dy=Math.sin(q),r=9+progress*30;fx.lineStyle(4,0xb58cff,a*.6).lineBetween(e.x,e.y,e.x+dx*r,e.y+dy*r);fx.lineStyle(2,0xffef9b,a).lineBetween(e.x,e.y,e.x+dx*r,e.y+dy*r);}fx.fillStyle(0xffefb0,a*.6).fillCircle(e.x,e.y,9*(1-progress));return true;}
 if(e.type==='gear-swift'){for(let i=0;i<(low?4:6);i++){const q=i*Math.PI*2/6,x=e.x+Math.cos(q)*progress*27,y=e.y+Math.sin(q)*progress*27;fx.fillStyle(0xfff0b2,a).fillCircle(x,y,2.6);}return true;}
 if(e.type==='gear-nova'){const n=low?5:10,r=14+progress*68;for(let i=0;i<n;i++){const q=i*Math.PI*2/n,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.lineStyle(2,0xffe7b7,a).lineBetween(e.x,e.y,x,y);fx.fillStyle(0xf8bbff,a).fillCircle(x,y,3.3);}return true;}
 if(e.type==='gear-ward'){const n=low?4:7;for(let i=0;i<n;i++){const q=i*Math.PI*2/n+progress*.6,x=e.x+Math.cos(q)*(16+progress*14),y=e.y-7+Math.sin(q)*(10+progress*7);fx.fillStyle(0xd9ffc2,a*.8).fillEllipse(x,y,6,3);fx.fillStyle(0xfff8c7,a).fillCircle(x,y-3,1.3);}return true;}
 if(e.type==='gear-riposte'){const n=low?4:8,r=12+progress*51;for(let i=0;i<n;i++){const q=i*Math.PI*2/n,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.fillStyle(0xbaffad,a).fillTriangle(x,y,x-Math.cos(q-.3)*18,y-Math.sin(q-.3)*18,x-Math.cos(q+.3)*18,y-Math.sin(q+.3)*18);}return true;}
 if(e.type==='gear-frost'){const r=13+progress*60;fx.lineStyle(2.5,0x9feeff,a).strokeCircle(e.x,e.y,r);fx.fillStyle(0x9feeff,a*.1).fillCircle(e.x,e.y,r);for(let i=0;i<(low?6:10);i++){const q=i*Math.PI*2/(low?6:10)+progress*.4,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.lineStyle(2,0xe8ffff,a).lineBetween(x-3,y,x+3,y).lineBetween(x,y-3,x,y+3);}return true;}
 if(e.type==='gear-star'||e.type==='gear-star-charge'){const n=e.type==='gear-star'?8:5,r=(e.type==='gear-star'?12+progress*51:8+progress*23);fx.fillStyle(0xf9b5fb,a*.14).fillCircle(e.x,e.y,r);fx.lineStyle(2.2,0xf5c6ff,a).strokeCircle(e.x,e.y,r);for(let i=0;i<(low?Math.min(n,5):n);i++){const q=i*Math.PI*2/n+progress*.5,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.lineStyle(2,0xffedb4,a).lineBetween(x-4,y,x+4,y).lineBetween(x,y-5,x,y+5);}return true;}
 if(e.type==='gear-guardian'){const r=19+progress*55;fx.fillStyle(0x83e6b2,a*.11).fillCircle(e.x,e.y,r);fx.lineStyle(4,0x79ddad,a*.65).strokeCircle(e.x,e.y,r);fx.lineStyle(1.7,0xf9f6c7,a).strokeCircle(e.x,e.y,r+5);for(let i=0;i<(low?5:9);i++){const q=i*Math.PI*2/(low?5:9),x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.fillStyle(0xe9faca,a).fillCircle(x,y,2.8);}return true;}
 if(e.type==='gear-thunder'){const x0=e.fromX??e.x,y0=e.fromY??e.y,dx=e.x-x0,dy=e.y-y0,len=Math.hypot(dx,dy)||1,points=[{x:x0,y:y0}];for(let i=1;i<5;i++){const off=(i%2?1:-1)*(low?3:9);points.push({x:x0+dx*i/5-dy/len*off,y:y0+dy*i/5+dx/len*off});}points.push({x:e.x,y:e.y});fx.lineStyle(7,0xa47cff,a*.32).strokePoints(points,false);fx.lineStyle(3,0xffd55c,a).strokePoints(points,false);fx.lineStyle(1,0xffffff,a).strokePoints(points,false);fx.lineStyle(2,0xffe59e,a).strokeCircle(e.x,e.y,9+progress*16);return true;}
 return false;
}
export function drawEquipmentProjectile(tracer,g,b,low=false){
 const id=g.equipmentBuild?.slots?.focus,set=EQUIPMENT_ITEMS[id]?.set;if(!set||!b.weapon||!tracer)return false;
 const d=Math.hypot(b.vx,b.vy)||1,dx=b.vx/d,dy=b.vy/d,len=low?11:20,x0=b.x-dx*len,y0=b.y-dy*len;
 if(set==='frost'){tracer.lineStyle(low?2:4,0x80d9ec,.4).lineBetween(x0,y0,b.x,b.y);if(!low){tracer.fillStyle(0xebffff,.9).fillCircle(x0,y0,1.9);tracer.lineStyle(1.2,0xf0ffff,.85).lineBetween(x0-3,y0,x0+3,y0).lineBetween(x0,y0-3,x0,y0+3);}}
 else if(set==='star'){tracer.lineStyle(low?2:5,0xc68eea,.5).lineBetween(x0,y0,b.x,b.y);if(!low){tracer.lineStyle(1.5,0xffefb2,.95).lineBetween(x0-4,y0,x0+4,y0).lineBetween(x0,y0-4,x0,y0+4);}}
 else if(set==='guardian'){tracer.lineStyle(low?2:5,0x7acb9a,.46).lineBetween(x0,y0,b.x,b.y);if(!low){tracer.fillStyle(0xeaf8b9,.85).fillCircle(x0,y0,2.3);tracer.lineStyle(1.5,0x8fdbb6,.85).strokeCircle(x0,y0,4);}}
 else{const points=[{x:x0,y:y0},{x:x0+dx*len*.35+dy*4,y:y0+dy*len*.35-dx*4},{x:x0+dx*len*.65-dy*3,y:y0+dy*len*.65+dx*3},{x:b.x,y:b.y}];tracer.lineStyle(low?2:4,0x9763e8,.45).strokePoints(points,false);if(!low)tracer.lineStyle(1.3,0xffe8a1,.85).strokePoints(points,false);}
 return true;
}
const img=(id,cls='')=>`<img src="./bubble-assets/${id}.webp" class="${cls}" alt="" draggable="false">`,heroLabel={hero:'兔兔',bear:'熊熊',cat:'喵喵'},heroId=p=>Object.hasOwn(heroLabel,p?.selected?.hero)?p.selected.hero:'hero',jobArt=(job,hero)=>isSet(job)?'job-'+job+'-'+hero:'v16-'+hero,slotBadge={helmet:'♛',armor:'◇',boots:'✦',cape:'⌁',wings:'⋈',focus:'✧'};
const kitProgress=(n)=>`<span class="gear-progress" aria-hidden="true">${Array.from({length:6},(_,i)=>`<i class="${i<n?'filled':''}"></i>`).join('')}</span>`;
/** Front-facing wardrobe rig, independent of inventory thumbnails and career illustrations.
 * All artwork shares a 400x480 registration canvas; mixed sets and partially dressed
 * characters use exactly the same base and the same slot-specific attachments. */
const WARDROBE_HEROES=['hero','bear','cat'];
const WARDROBE_SLOTS=['cape','wings','armor','boots','helmet','focus'];
const fittedByHero=['helmet','armor','boots'];
const wardrobeKey=(item,hero)=>'wear-v53-'+item.set+'-'+item.slot+(fittedByHero.includes(item.slot)?'-'+hero:'');
export const WARDROBE_ART=[...WARDROBE_HEROES.flatMap(h=>['wear-base-'+h,'wear-paw-'+h]),...Object.values(EQUIPMENT_ITEMS).flatMap(i=>fittedByHero.includes(i.slot)?WARDROBE_HEROES.map(h=>wardrobeKey(i,h)):[wardrobeKey(i,'hero')])];
export function wardrobeLayers(p){
 const hero=heroId(p),kit=equipmentEffects(p),items=Object.fromEntries(WARDROBE_SLOTS.map(slot=>[slot,EQUIPMENT_ITEMS[kit.slots[slot]]]));
 const part=slot=>items[slot]?{slot,key:wardrobeKey(items[slot],hero)}:null;
 return [part('cape'),part('wings'),{slot:'base',key:'wear-base-'+hero},part('armor'),part('boots'),part('helmet'),part('focus'),items.focus?{slot:'paw',key:'wear-paw-'+hero}:null].filter(Boolean);
}
function renderDoll(p,kit,e){
 const hero=heroId(p),look=equipmentAppearance(kit);
 if(fittedSupported(hero,kit.slots)){
 const art=fittedWardrobe(hero,kit.slots);
 return `<div class="gear-doll gear-doll-${hero}" style="--gear-tint:${look.color||'#dec2ed'}"><div class="gear-doll-glow"></div><div class="fitted-preview" role="img" aria-label="${heroLabel[hero]}的当前穿戴效果">${art}</div><span class="gear-class-name">${heroLabel[hero]}${e.job?' · '+SETS[e.job].job:''}</span></div>`;
 }
 return `<div class="gear-doll gear-doll-${hero}" style="--gear-tint:${look.color||'#dec2ed'}"><div class="gear-doll-glow"></div><div class="gear-paper-doll" role="img" aria-label="${heroLabel[hero]}的当前穿戴效果">${wardrobeLayers(p).map(({slot,key})=>`<img src="./bubble-assets/${key}.webp" class="wear-part wear-part-${slot}" data-wear-slot="${slot}" alt="" draggable="false">`).join('')}</div><span class="gear-class-name">${heroLabel[hero]}${e.job?' · '+SETS[e.job].job:''}</span></div>`;
}
export function gearStatSummary(profile){const k=equipmentEffects(profile),hero=heroId(profile),base=hero==='cat'?4.5:6,cd=base*k.dashMultiplier;return {dash:Math.round(cd*100)/100,baseDash:base,guard:hero==='bear'||k.startGuard?1:0,job:k.job,active:k.set,sets:k.sets};}
function gearStatPanel(profile){const v=gearStatSummary(profile);return `<div class="gear-stat-panel"><div><strong>${v.dash}<small>秒</small></strong><span>闪避冷却</span>${v.dash<v.baseDash?'<i>−8%</i>':''}</div><div><strong>${v.guard}<small>层</small></strong><span>初始护盾</span></div><div><strong>${v.active?v.sets[v.active]:0}<small>/6</small></strong><span>套装进度</span></div></div>`;}
function jobPathEntry(e,job){
 if(e.job!==job||!CAREER_PATHS[job])return '';
 const d=CAREER_PATHS[job][careerPath(e)];
 return '<button class="job-path-entry" data-equipment-path-menu="'+job+'">'+img(d.art)+'<span><b>'+d.name+'</b><small>职业专精</small></span><em>›</em></button>';
}
export function renderEquipment(profile,{tab='gear',selectedSet}={}){
 const e=read(profile),kit=equipmentEffects(profile),hero=heroId(profile),set=isSet(selectedSet)?selectedSet:tab==='jobs'&&e.job?e.job:e.hunt;
 const tabButtons=`<div class="gear-tabs"><button data-equipment-tab="gear" aria-pressed="${tab==='gear'}" class="${tab==='gear'?'selected':''}">装备</button><button data-equipment-tab="jobs" aria-pressed="${tab==='jobs'}" class="${tab==='jobs'?'selected':''}">职业转职</button></div>`;
 let body='';
 if(tab==='jobs'){
 const d=SETS[set],owned=e.jobs.includes(set),selected=e.job===set,stats=kit.sets[set];
 let trigger={frost:['weapon-ice','命中 / 闪避','霜冻脉冲','冻结、冰花突围'],thunder:['weapon-crystal','命中 / 闪避','电光接力','连锁、加速突袭'],star:['weapon-star','连续命中','蓄能星爆','额外伤害、星能'],guardian:['weapon-giant','闪避 / 格挡','翠叶护盾','召盾、受击反击']}[set];
 if(selected){const cp=careerPath(e),alt={
  control:['frost','命中 / 闪避','凝霜控场','宽域冻结、减速'],
  shatter:['fusion-snow','命中减速目标','裂晶爆发','近身碎冰、额外伤害'],
  chain:['gear-thunder-wings','命中怪群','电弧清场','广域连锁、更多目标'],
  charge:['weapon-crystal','同一目标 4 次','蓄电穿心','集中爆发、不再跳链'],swift:['ui-v42-safe-quick','快速命中','星光疾奏','高频星爆'],nova:['fusion-prism','连续 5 次','流星星潮','大范围星潮'],ward:['ui-v42-safe-shield','闪避 / 格挡','森语护持','复盾、延长保护'],riposte:['weapon-giant','护盾破裂','翡翠逆袭','扩大反击、群体伤害']
 }[cp];if(alt)trigger=alt;}
 body=`<nav class="job-select" aria-label="职业选择">${Object.entries(SETS).map(([key,x])=>`<button data-equipment-set="${key}" aria-pressed="${key===set}" class="${key===set?'selected':''}" style="--job-color:${x.color}">${img('gear-'+key+'-helmet')}<b>${x.job}</b><i>${e.job===key?'✓':e.jobs.includes(key)?'✦':'◇'}</i></button>`).join('')}</nav><article class="job-card job-feature ${set} ${selected?'selected':''}" style="--job-color:${d.color}"><div class="job-art">${fittedPortrait(hero,Object.fromEntries(WARDROBE_SLOTS.map(slot=>[slot,set+'-'+slot])),'idle','job-fitted')||img(jobArt(set,hero))}<span class="job-tag">${d.badge}</span><div class="job-feature-name"><h3>${d.job}</h3><span>${selected?'当前职业':owned?'可转职':'尚未解锁'}</span></div></div><div class="job-effect-stage"><span>${img(trigger[0])}<b>${trigger[1]}</b></span><i>➜</i><span>${img('gear-'+set+'-focus')}<b>${trigger[2]}</b></span></div><strong class="job-effect-title">${trigger[3]}</strong>${jobPathEntry(e,set)}${owned?'':`<div class="job-unlock"><span>装备 ${Math.min(2,stats)}/2 件</span><span>通关 ${Math.min(1,e.victories[set])}/1 次</span></div>`}<button class="${selected?'secondary':'primary'}" data-equipment-job="${set}" ${owned&&!selected?'':'disabled'}>${selected?'已转职':owned?'确认转职':'穿 2 件并通关 1 次'}</button></article>${e.job?`<button class="secondary gear-reset-job" data-equipment-job="none">返回初始职业</button>`:''}`;
 }

 else{
  const shown=Object.values(EQUIPMENT_ITEMS).filter(o=>o.set===set);
  body=`<div class="gear-hero-panel">${renderDoll(profile,kit,e)}<div class="gear-slots">${EQUIPMENT_SLOTS.map(({id,name})=>{const item=EQUIPMENT_ITEMS[e.slots[id]];return `<button class="gear-slot ${item?'filled '+item.set:''}" data-equipment-slot="${id}" aria-label="${item?'查看 '+item.name:'选择 '+name}">${item?img(item.art):img('gear-'+set+'-'+id,'gear-slot-empty-art')}<small>${name}</small>${item?'':'<i class="gear-add" aria-hidden="true">+</i>'}</button>`;}).join('')}</div></div>${gearStatPanel(profile)}
  <div class="gear-set-toggles">${Object.entries(SETS).map(([id,d])=>`<button data-equipment-set="${id}" aria-pressed="${id===set}" title="${d.name} · ${d.label}" class="${id===set?'selected':''}" style="--set-color:${d.color}">${img('gear-'+id+'-helmet')}<span><b>${d.name}</b><small>${d.label}</small>${kitProgress(kit.sets[id])}</span><i>${id===e.hunt?'✦':''}</i></button>`).join('')}</div>
  <button class="gear-bonus-summary" data-equipment-bonus="${set}" style="--set-color:${SETS[set].color}" aria-label="查看${SETS[set].name}套装效果">${img('gear-'+set+'-focus')}<span><b>套装效果</b><small>${kit.sets[set]}/6</small></span><div>${[2,4,6].map(n=>`<i data-tier="${n}" class="${kit.sets[set]>=n?'active':''}">${kit.sets[set]>=n?'✓':n}</i>`).join('')}</div><em>›</em></button>
  <div class="gear-collection-head"><b>收藏 ${e.owned.filter(id=>EQUIPMENT_ITEMS[id].set===set).length}/6</b>${e.starter?`<button class="secondary" data-equipment-hunt="${set}" ${e.hunt===set?'disabled':''}>${e.hunt===set?'已追踪':'追踪套装'}</button>`:''}</div><div class="gear-collection gear-inventory">${shown.map(o=>{const owned=e.owned.includes(o.id),worn=e.slots[o.slot]===o.id;return `<button class="gear-item ${o.set} ${owned?'':'locked'} ${worn?'equipped':''}" data-equipment-detail="${o.id}" aria-label="查看 ${o.name}">${img(o.art)}<small>${EQUIPMENT_SLOTS.find(s=>s.id===o.slot).name}</small>${worn?'<i>✓</i>':owned?'':'<i>🔒</i>'}</button>`;}).join('')}</div>`;

 }
 return `<section class="shop-panel equipment-panel"><header class="shop-head"><button class="shop-back" data-action="equipment-back" aria-label="返回">${img('ui-v41-back')}</button><h2>装备工坊</h2><span class="gear-head-icon">${img('gear-'+set+'-focus')}</span></header>${tabButtons}<div class="gear-scroll">${body}</div>${tab==='gear'&&!e.starter?`<div class="gear-starter-footer"><button class="primary gear-claim" data-equipment-starter="${set}">${img('gear-'+set+'-helmet')}<span>领取 ${SETS[set].name} 入门套装</span></button></div>`: ''}</section>`;
}
export function renderEquipmentDetail(profile,detail){
 if(!detail)return '';
 const e=read(profile),kit=equipmentEffects(profile);
 const wrap=(title,body,color='#c3a0dd')=>`<div class="gear-detail-cover"><button class="gear-detail-backdrop" data-equipment-close="1" aria-label="关闭装备详情"></button><section role="dialog" aria-modal="true" aria-label="${title}" class="gear-detail-pop" style="--detail-color:${color}"><button class="gear-detail-close" data-equipment-close="1" aria-label="关闭">×</button>${body}</section></div>`;
 if(detail.type==='path'&&e.job===detail.id&&CAREER_PATHS[detail.id]){
 const job=detail.id,path=careerPath(e);
 const cards=Object.entries(CAREER_PATHS[job]).map(([id,d])=>'<button class="career-path '+(id===path?'selected':'')+'" data-equipment-career-path="'+job+'|'+id+'" aria-pressed="'+(id===path)+'" '+(id===path?'disabled':'')+'>'+img(d.art)+'<b>'+d.name+'</b><small>'+d.cue+'</small><span>'+(d.detail||'原职业效果')+(id===path?' · 使用中':'')+'</span></button>').join('');
 return wrap(SETS[job].job+'专精','<h3>职业专精</h3><div class="career-path-grid">'+cards+'</div><p class="career-foot">免费切换 · 下一场战斗生效</p>',SETS[job].color);
 }
 if(detail.type==='slot'&&EQUIPMENT_SLOTS.some(x=>x.id===detail.id)){
 const slot=EQUIPMENT_SLOTS.find(x=>x.id===detail.id);return wrap('更换'+slot.name,`<h3>更换${slot.name}</h3><div class="gear-picker">${Object.keys(SETS).map(set=>{const o=EQUIPMENT_ITEMS[set+'-'+slot.id],owned=e.owned.includes(o.id),worn=e.slots[slot.id]===o.id;return `<button data-equipment-detail="${o.id}" class="${owned?'':'locked'}">${img(o.art)}<b>${o.name}</b><small>${worn?'已穿戴':owned?'可穿戴':'未收集'}</small></button>`;}).join('')}</div>`);
 }
 if(detail.type==='set'&&isSet(detail.id)){const set=detail.id,def=SETS[set],n=kit.sets[set],tierDetails={frost:['命中触发减速脉冲','闪避冻结附近果冻','匹配冰泡：碎冰连击'],thunder:['命中电链 1 个目标','闪避触发电光突袭','雷暴电链 3 个目标'],star:['连续命中蓄能','闪避增加星能','星爆波及附近敌群'],guardian:['闪避获得一层护盾','格挡时扩大反击','匹配巨泡：双击反击']}[set];
 if(kit.job===set&&kit.path!=='balanced'){
  if(set==='frost'&&kit.path==='control')tierDetails[2]='凝霜：延长脉冲冻结与减速';
  if(set==='frost'&&kit.path==='shatter')tierDetails[2]='裂晶：冻结目标额外伤害 2 → 3';
  if(set==='thunder'&&kit.path==='charge'){tierDetails[0]='蓄电：连续命中同一目标';tierDetails[1]='闪避保留 0.42 秒保护';tierDetails[2]='蓄电爆发额外伤害 2 → 3';}
  if(set==='thunder'&&kit.path==='chain')tierDetails[2]='电弧：雷暴最多额外 1 个目标';
  if(set==='star'&&kit.path==='swift')tierDetails[2]='疾奏：额外伤害 1 → 2';
  if(set==='star'&&kit.path==='nova')tierDetails[2]='星潮：额外波及目标';
  if(set==='guardian'&&kit.path==='ward'){tierDetails[1]='护持：格挡保护延长至 1.2 秒';tierDetails[2]='护持：扩大减速时长';}
  if(set==='guardian'&&kit.path==='riposte')tierDetails[2]='逆袭：每个目标伤害 2 → 3';
 }
 return wrap(def.name,`<div class="gear-detail-head">${img('gear-'+set+'-focus')}<div><h3>${def.name}</h3><p>${n}/6 件穿戴 · ${def.label}</p></div></div><div class="gear-detail-tiers">${def.bonus.map((b,i)=>{const need=(i+1)*2,active=n>=need;return `<article data-tier="${need}" class="${active?'active':''}"><i>${active?'✓':need}</i><div><b>${b.split(' · ')[1]}</b><small>${tierDetails[i]}</small></div><em>${active?'已激活':'还差 '+(need-n)+' 件'}</em></article>`;}).join('')}</div>`,def.color);}
 const item=EQUIPMENT_ITEMS[detail.id];if(!item)return '';
 const worn=e.slots[item.slot]===item.id,owned=e.owned.includes(item.id),current=EQUIPMENT_ITEMS[e.slots[item.slot]],def=SETS[item.set],oldStats=gearStatSummary(profile);
 const simulated={...profile,equipment:{...e,owned:[...new Set([...e.owned,item.id])],slots:{...e.slots,[item.slot]:item.id}}},nextStats=gearStatSummary(simulated);
 const n=kit.sets[item.set],after=nextStats.sets[item.set];
 return wrap(item.name,`<div class="gear-detail-head">${img(item.art)}<div><span class="gear-detail-rarity">${def.name} · ${EQUIPMENT_SLOTS.find(x=>x.id===item.slot).name}</span><h3>${item.name}</h3><p>${worn?'已穿戴':owned?'已收集':'尚未获得'}</p></div></div><div class="gear-detail-effect"><b>装备效果</b><strong>${item.desc}</strong></div>${current&&!worn?`<div class="gear-detail-compare">${img(current.art)}<div><small>当前穿戴</small><b>${current.name}</b><span>${current.desc}</span></div></div>`:''}<div class="gear-detail-change">${oldStats.dash!==nextStats.dash?`<div><small>闪避冷却</small><b>${oldStats.dash} → ${nextStats.dash}s</b></div>`:""}${oldStats.guard!==nextStats.guard?`<div><small>护盾</small><b>${oldStats.guard} → ${nextStats.guard}</b></div>`:""}<div><small>套装进度</small><b>${worn?n+"/6":n+" → "+after+"/6"}</b></div></div><button class="gear-detail-bonus" data-equipment-bonus="${item.set}">${img('gear-'+item.set+'-focus')}<span>查看 2 / 4 / 6 件套效果</span><b>›</b></button><div class="gear-detail-actions">${worn?`<button class="secondary" data-equipment-unequip="${item.slot}">卸下</button><button class="primary" data-equipment-picker="${item.slot}">更换</button>`:owned?`<button class="primary" data-equipment-equip="${item.id}">确认穿戴</button>`:`<button class="primary" data-equipment-hunt="${item.set}" ${e.hunt===item.set?'disabled':''}>${e.hunt===item.set?'已追踪 · 冒险掉落':'追踪此套装'}</button>`}</div>`,def.color);
}
export function renderEquipmentRewards(reward,hero=null){
 if(!reward?.items?.length&&!reward?.jobs?.length)return '';
 const title=reward.source==='elite'?'精英宝箱':reward.source==='boss'?'领主战利品':'新的收藏';
 return `<div class="gear-reward"><b>${title}</b>${(reward.items||[]).filter(isItem).map(id=>`<span>${img(EQUIPMENT_ITEMS[id].art)}<small>${EQUIPMENT_ITEMS[id].name}</small></span>`).join('')}${(reward.jobs||[]).filter(isSet).map(id=>`<span>${img(hero&&['hero','bear','cat'].includes(hero)?'job-'+id+'-'+hero:'gear-'+id+'-helmet')}<small>解锁：${SETS[id].job}</small></span>`).join('')}</div>`;
}
