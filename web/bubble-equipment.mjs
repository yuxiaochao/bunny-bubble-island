/** Equipment builds and switchable career paths; no permanent bonuses in standardized trials/duels. */
export const EQUIPMENT_SLOTS=[{id:'helmet',name:'头饰'},{id:'armor',name:'护甲'},{id:'boots',name:'靴子'},{id:'cape',name:'披风'},{id:'wings',name:'翅膀'},{id:'focus',name:'魔法武器'}];
export const EQUIPMENT_SETS={
 frost:{name:'冰霜回响',job:'冰霜法师',label:'冻结 · 控场',color:'#68cdee',tint:0x74d8f8,badge:'❄',match:'ice',bonus:['2 件 · 凛冬脉冲','4 件 · 冰花闪跃','6 件 · 寒霜爆裂']},
 thunder:{name:'逐电星灵',job:'雷霆术士',label:'连锁 · 清场',color:'#e9ae39',tint:0xffd568,badge:'✦',match:'crystal',bonus:['2 件 · 雷光接力','4 件 · 闪电突袭','6 件 · 雷暴接力']}
};
const SETS=EQUIPMENT_SETS;
const NAMES={
 frost:[['冰晶冠','扩大冰霜脉冲'],['霜绒甲','开局获得一次保护'],['雪踪靴','闪避冷却缩短 8%'],['极光披风','冰霜减速持续更久'],['晶羽','冰花闪跃范围扩大'],['雪魄魔杖','冰武器联动更强']],
 thunder:[['雷芒冠','扩大电链寻找范围'],['雷云甲','开局获得一次保护'],['逐电靴','闪避冷却缩短 8%'],['夜雷披风','电链冷却略缩短'],['雷光羽','闪电突袭范围扩大'],['雷鸣魔杖','水晶武器联动更强']]
};
export const EQUIPMENT_ITEMS=Object.fromEntries(Object.entries(SETS).flatMap(([set,def])=>EQUIPMENT_SLOTS.map(({id:slot},i)=>{const id=set+'-'+slot,[name,desc]=NAMES[set][i];return [id,{id,set,slot,name,desc,art:'gear-'+id,color:def.color}];})));
export const EQUIPMENT_ART=[...Object.values(EQUIPMENT_ITEMS).map(i=>i.art),...['hero','bear','cat'].flatMap(hero=>['job-frost-'+hero,'job-thunder-'+hero]),'gear-frost-tiara','gear-thunder-tiara'];
const isSet=id=>Object.hasOwn(SETS,id),isItem=id=>Object.hasOwn(EQUIPMENT_ITEMS,id);
const slots=()=>Object.fromEntries(EQUIPMENT_SLOTS.map(s=>[s.id,null]));
export function normalizeEquipment(raw={}){
 const src=raw?.equipment&&typeof raw.equipment==='object'?raw.equipment:{},owned=[...new Set(Array.isArray(src.owned)?src.owned.filter(isItem):[])],fitted=slots();
 for(const {id} of EQUIPMENT_SLOTS){const item=src.slots?.[id];if(owned.includes(item)&&EQUIPMENT_ITEMS[item].slot===id)fitted[id]=item;}
 const jobs=[...new Set(Array.isArray(src.jobs)?src.jobs.filter(isSet):[])],victories=Object.fromEntries(Object.keys(SETS).map(k=>[k,Number.isFinite(+src.victories?.[k])?Math.max(0,Math.min(999,Math.floor(+src.victories[k]))):0]));
 return {equipment:{owned,slots:fitted,jobs,job:jobs.includes(src.job)?src.job:null,hunt:isSet(src.hunt)?src.hunt:'frost',victories,starter:src.starter===true}};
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
 const e=read(p),sets={frost:0,thunder:0};for(const id of Object.values(e.slots))if(id)sets[EQUIPMENT_ITEMS[id].set]++;
 const set=Object.keys(SETS).find(k=>sets[k]>=4)||Object.keys(SETS).find(k=>sets[k]>=2)||null;
 return {slots:{...e.slots},sets,set,job:e.job,dashMultiplier:e.slots.boots?.endsWith('-boots')?.92:1,startGuard:!!e.slots.armor,
 frost:{pieces:sets.frost,pulse:sets.frost>=2||e.job==='frost',dash:sets.frost>=4,shatter:sets.frost>=6,radius:48+(e.slots.helmet==='frost-helmet'?15:0),slow:1.4+(e.slots.cape==='frost-cape'?.65:0),dashRadius:58+(e.slots.wings==='frost-wings'?23:0),match:e.slots.focus==='frost-focus'},
 thunder:{pieces:sets.thunder,chain:sets.thunder>=2||e.job==='thunder',dash:sets.thunder>=4,storm:sets.thunder>=6,radius:85+(e.slots.helmet==='thunder-helmet'?18:0),cooldown:3.2-(e.slots.cape==='thunder-cape'?.45:0),dashRadius:64+(e.slots.wings==='thunder-wings'?20:0),match:e.slots.focus==='thunder-focus'}};
}
/** Existing unique-run settlement must call exactly once. One elite reward or boss first-clear two pieces; no stacking/farming. */
export function settleEquipment(p,g,{firstClear=false}={}){
 const e=read(p);p.equipment=e;
 if(g.practice||g.duel||!g.stageId||!['won','lost'].includes(g.status))return {items:[],jobs:[]};
 const realVictory=g.status==='won'&&g.bossCleared===true,eliteReward=g.hasMoved===true&&g.t>=35&&(g.stats?.elites||0)>=1,earned=realVictory||eliteReward||(g.hasMoved===true&&g.t>=65&&g.saved>=38);
 if(!earned)return {items:[],jobs:[]};
 const active=g.equipmentBuild?.slots?g.equipmentBuild:equipmentEffects(p),jobs=[];
 if(realVictory)for(const set of Object.keys(SETS))if(active.sets?.[set]>=2){e.victories[set]=Math.min(999,e.victories[set]+1);if(e.victories[set]>=1&&!e.jobs.includes(set)){e.jobs.push(set);jobs.push(set);}}
 const items=[],priority=['armor','boots','cape','wings','helmet','focus'],n=realVictory&&firstClear?2:1;
 for(let i=0;i<n;i++){let next=null;for(const set of [e.hunt,...Object.keys(SETS).filter(k=>k!==e.hunt)]){next=priority.map(slot=>set+'-'+slot).find(id=>!e.owned.includes(id));if(next)break;}if(!next)break;e.owned.push(next);items.push(next);}
 return {items,jobs,source:realVictory?'boss':eliteReward?'elite':'adventure'};
}
export function initEquipment(g,p,{carried=false}={}){
 const allowed=!g.duel&&!g.mastery&&(g.campaign||g.practice),build=equipmentEffects(allowed?p:{});
 g.equipmentBuild=build;g.equipmentProc={frostAt:0,thunderAt:0,busy:false};
 if(allowed&&!carried&&build.startGuard)g.player.guard=Math.max(1,g.player.guard||0);
 g.stats.equipmentFrost=0;g.stats.equipmentThunder=0;return build;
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
export function onEquipmentHit(g,e,b,{emit,magicHit}={}){
 const kit=effects(g);if(!kit||!b?.weapon||b.gearProc||(!live(e,g)&&e.hp>0))return;
 b.gearProc=true;
 proc(g,()=>{
  if(kit.frost.pulse&&g.t>=g.equipmentProc.frostAt){
   const frozen=e.slow>0||e.frozen>0,match=kit.frost.match&&g.weapon==='ice',synergy=g.cards?.includes('frost')||g.active==='trail';
   g.equipmentProc.frostAt=g.t+(kit.job==='frost'?2.15:2.8);
   const targets=chill(g,e,kit.frost.radius+(match?14:0)+(synergy?8:0),kit.frost.slow+(synergy?.4:0),kit.job==='frost'?.34:0,emit);
   if(kit.frost.shatter&&frozen&&magicHit)for(const target of targets.filter(t=>t.id!==e.id).slice(0,3))magicHit(g,target,e.x,e.y);
  }
  if(kit.thunder.chain&&g.t>=g.equipmentProc.thunderAt){
   const match=kit.thunder.match&&g.weapon==='crystal',synergy=g.cards?.includes('bounce')||g.cards?.includes('rainbow');
   g.equipmentProc.thunderAt=g.t+kit.thunder.cooldown-(kit.job==='thunder'?.55:0);
   chain(g,e,kit.thunder.radius+(match?16:0),(kit.thunder.storm?3:1)+(match||synergy?1:0),[e.id],emit,magicHit);
  }
 });
}
export function onEquipmentDash(g,{emit,magicHit}={}){
 const kit=effects(g);if(!kit)return;g.player.dashCD*=kit.dashMultiplier;
 proc(g,()=>{if(kit.frost.dash||kit.job==='frost')chill(g,g.player,kit.frost.dashRadius,kit.frost.slow,kit.frost.dash?.65:.38,emit);
  if(kit.thunder.dash||kit.job==='thunder'){g.player.inv=Math.max(g.player.inv||0,.42);chain(g,g.player,kit.thunder.dashRadius,kit.thunder.storm?3:2,[],emit,magicHit);}
 });
}
export function onEquipmentGuard(g,{emit,magicHit}={}){
 const kit=effects(g);if(!kit)return;proc(g,()=>{if(kit.slots.armor==='frost-armor')chill(g,g.player,34,1,.25,emit);if(kit.slots.armor==='thunder-armor'&&kit.thunder.chain)chain(g,g.player,42,1,[],emit,magicHit);});
}
const POS={cape:{x:-12,y:-4,w:47,h:42,depth:9.5},wings:{x:-12,y:-14,w:88,h:52,depth:9.6},armor:{x:-4,y:0,w:19,h:15,depth:10.15},boots:{x:1,y:10,w:21,h:13,depth:10.16},helmet:{x:-5,y:-46,w:25,h:19,depth:10.18},focus:{x:25,y:-11,w:20,h:24,depth:10.2}};
export function equipmentAppearance(p){
 const build=p?.sets?p:equipmentEffects(p),layers=Object.entries(POS).flatMap(([slot,pos])=>{const id=build.slots?.[slot],item=EQUIPMENT_ITEMS[id];return item?[{slot,id,key:slot==='helmet'?'gear-'+item.set+'-tiara':item.art,set:item.set,...pos}]:[];});
 return {layers,job:build.job,tint:SETS[build.job||build.set]?.tint||null,color:SETS[build.job||build.set]?.color||null};
}
export const equipmentTextureIds=p=>equipmentAppearance(p).layers.map(o=>o.key);
export function clearEquipment(scene){if(scene?.equipmentLayer)for(const i of scene.equipmentLayer.values())i.setVisible(false);scene?.equipmentAura?.clear();}
export function drawEquipment(scene,g,{reduced=false}={}){
 if(!scene?.hero||!g?.equipmentBuild)return clearEquipment(scene);
 const look=equipmentAppearance(g.equipmentBuild),p=g.player,hero=scene.hero;if(!look.layers.length&&!look.job)return clearEquipment(scene);
 scene.equipmentLayer??=new Map();const seen=new Set(),face=p.face<0?-1:1,bob=hero.y-(p.y+13);
 for(const part of look.layers){if(!scene.textures.exists(part.key))continue;const prev=scene.equipmentLayer.get(part.slot),img=prev||scene.add.image(0,0,part.key);
  if(!prev)scene.equipmentLayer.set(part.slot,img);else if(img.texture.key!==part.key)img.setTexture(part.key);seen.add(part.slot);
  const swing=reduced?0:p.moving?Math.sin(p.motion*11):Math.sin(g.t*2.8)*.3,drift=['wings','cape'].includes(part.slot)?swing*2:part.slot==='boots'?Math.abs(swing):0;
  scene.sized?.(img,part.w,part.h);img.setPosition(p.x+part.x*face,p.y+part.y+bob+drift).setVisible(true).setDepth(part.depth).setFlipX(face<0).setAlpha(part.slot==='cape'?.96:1).setRotation((['wings','cape'].includes(part.slot)?swing*.07:0)*face);
 }
 for(const [key,img] of scene.equipmentLayer)if(!seen.has(key))img.setVisible(false);
 if(look.tint){const a=scene.equipmentAura??(scene.equipmentAura=scene.add.graphics().setDepth(9.3));a.clear();a.fillStyle(look.tint,.12).fillEllipse(p.x,p.y+9,58,18);a.lineStyle(1.8,look.tint,reduced?.42:.33+Math.sin(g.t*3)*.12).strokeEllipse(p.x,p.y+8,54,14);if(look.job&&!reduced)for(let i=0;i<5;i++){const q=g.t*1.25+i*6.283/5;a.fillStyle(look.tint,.75).fillCircle(p.x+Math.cos(q)*30,p.y-22+Math.sin(q)*14,1.6);}}
 else scene.equipmentAura?.clear();
}
export function drawEquipmentEffect(fx,e,low=false){
 const a=e.ttl/e.max,progress=1-a;
 if(e.type==='gear-frost'){const r=13+progress*60;fx.lineStyle(2.5,0x9feeff,a).strokeCircle(e.x,e.y,r);fx.fillStyle(0x9feeff,a*.1).fillCircle(e.x,e.y,r);for(let i=0;i<(low?6:10);i++){const q=i*Math.PI*2/(low?6:10)+progress*.4,x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;fx.lineStyle(2,0xe8ffff,a).lineBetween(x-3,y,x+3,y).lineBetween(x,y-3,x,y+3);}return true;}
 if(e.type==='gear-thunder'){const x0=e.fromX??e.x,y0=e.fromY??e.y,dx=e.x-x0,dy=e.y-y0,len=Math.hypot(dx,dy)||1,points=[{x:x0,y:y0}];for(let i=1;i<5;i++){const off=(i%2?1:-1)*(low?3:9);points.push({x:x0+dx*i/5-dy/len*off,y:y0+dy*i/5+dx/len*off});}points.push({x:e.x,y:e.y});fx.lineStyle(7,0xa47cff,a*.32).strokePoints(points,false);fx.lineStyle(3,0xffd55c,a).strokePoints(points,false);fx.lineStyle(1,0xffffff,a).strokePoints(points,false);fx.lineStyle(2,0xffe59e,a).strokeCircle(e.x,e.y,9+progress*16);return true;}
 return false;
}
export function drawEquipmentProjectile(tracer,g,b,low=false){
 const id=g.equipmentBuild?.slots?.focus,set=EQUIPMENT_ITEMS[id]?.set;if(!set||!b.weapon||!tracer)return false;
 const d=Math.hypot(b.vx,b.vy)||1,dx=b.vx/d,dy=b.vy/d,len=low?11:20,x0=b.x-dx*len,y0=b.y-dy*len;
 if(set==='frost'){tracer.lineStyle(low?2:4,0x80d9ec,.4).lineBetween(x0,y0,b.x,b.y);if(!low){tracer.fillStyle(0xebffff,.9).fillCircle(x0,y0,1.9);tracer.lineStyle(1.2,0xf0ffff,.85).lineBetween(x0-3,y0,x0+3,y0).lineBetween(x0,y0-3,x0,y0+3);}}
 else{const points=[{x:x0,y:y0},{x:x0+dx*len*.35+dy*4,y:y0+dy*len*.35-dx*4},{x:x0+dx*len*.65-dy*3,y:y0+dy*len*.65+dx*3},{x:b.x,y:b.y}];tracer.lineStyle(low?2:4,0x9763e8,.45).strokePoints(points,false);if(!low)tracer.lineStyle(1.3,0xffe8a1,.85).strokePoints(points,false);}
 return true;
}
const img=(id,cls='')=>`<img src="./bubble-assets/${id}.webp" class="${cls}" alt="" draggable="false">`,heroLabel={hero:'兔兔',bear:'熊熊',cat:'喵喵'},heroId=p=>Object.hasOwn(heroLabel,p?.selected?.hero)?p.selected.hero:'hero',jobArt=(job,hero)=>isSet(job)?'job-'+job+'-'+hero:'v16-'+hero,slotBadge={helmet:'♛',armor:'◇',boots:'✦',cape:'⌁',wings:'⋈',focus:'✧'};
function renderDoll(p,kit,e){const hero=heroId(p),look=equipmentAppearance(kit),fullJob=Object.keys(SETS).find(id=>kit.sets[id]===6);return `<div class="gear-doll gear-doll-${hero}${fullJob?' gear-doll-full':''}" style="--gear-tint:${look.color||'#dec2ed'}"><div class="gear-doll-glow"></div>${img(fullJob?jobArt(fullJob,hero):'v16-'+hero,'gear-hero')}${fullJob?'':look.layers.map(i=>img(i.key,'gear-layer gear-layer-'+i.slot)).join('')}<span class="gear-class-name">${heroLabel[hero]}${e.job?' · '+SETS[e.job].job:''}</span></div>`;}
export function renderEquipment(profile,{tab='gear',selectedSet}={}){
 const e=read(profile),kit=equipmentEffects(profile),hero=heroId(profile),set=isSet(selectedSet)?selectedSet:e.hunt;
 const tabButtons=`<div class="gear-tabs"><button data-equipment-tab="gear" class="${tab==='gear'?'selected':''}">装备</button><button data-equipment-tab="jobs" class="${tab==='jobs'?'selected':''}">职业转职</button></div>`;
 let body='';
 if(tab==='jobs'){body=`<div class="job-grid">${Object.entries(SETS).map(([id,d])=>{const owned=e.jobs.includes(id),selected=e.job===id;return `<article class="job-card ${id} ${selected?'selected':''}"><div class="job-art">${img(jobArt(id,hero))}<span class="job-tag">${d.badge}</span></div><h3>${d.job}</h3><p>${d.label}</p><small>${id==='frost'?'冰花闪跃 · 冻结敌群':'闪电突袭 · 连锁疾行'}</small><button class="${selected?'secondary':'primary'}" data-equipment-job="${id}" ${owned&&!selected?'':'disabled'}>${selected?'已转职':owned?'选择职业':'穿 2 件并通关 1 次'}</button></article>`;}).join('')}</div>${e.job?`<button class="secondary gear-reset-job" data-equipment-job="none">返回初始职业</button>`:''}`;}
 else{
  const shown=Object.values(EQUIPMENT_ITEMS).filter(o=>o.set===set);
  body=`<div class="gear-hero-panel">${renderDoll(profile,kit,e)}<div class="gear-slots">${EQUIPMENT_SLOTS.map(({id,name})=>{const item=EQUIPMENT_ITEMS[e.slots[id]];return `<button class="gear-slot ${item?'filled '+item.set:''}" data-equipment-unequip="${id}" ${item?'':'disabled'} aria-label="${item?'卸下 '+item.name:name}">${item?img(item.art):`<span class="gear-slot-empty">${slotBadge[id]}</span>`}<small>${name}</small></button>`;}).join('')}</div></div><div class="gear-set-toggles">${Object.entries(SETS).map(([id,d])=>`<button data-equipment-set="${id}" class="${id===set?'selected':''}" style="--set-color:${d.color}">${img('gear-'+id+'-helmet')}<span><b>${d.name}</b><small>${kit.sets[id]}/6 装备</small></span><i>${id===e.hunt?'✦':''}</i></button>`).join('')}</div><div class="gear-bonus-row" style="--set-color:${SETS[set].color}">${SETS[set].bonus.map((b,i)=>`<span class="${kit.sets[set]>=(i+1)*2?'active':''}">${b}</span>`).join('')}</div>${!e.starter?`<button class="primary gear-claim" data-equipment-starter="${set}">领取 ${SETS[set].name} 入门套装</button>`:''}<div class="gear-collection-head"><b>收藏 ${e.owned.filter(id=>EQUIPMENT_ITEMS[id].set===set).length}/6</b>${e.starter?`<button class="secondary" data-equipment-hunt="${set}" ${e.hunt===set?'disabled':''}>${e.hunt===set?'当前掉落目标':'追踪此套装'}</button>`:''}</div><div class="gear-collection">${shown.map(o=>{const owned=e.owned.includes(o.id),worn=e.slots[o.slot]===o.id;return `<button class="gear-item ${o.set} ${owned?'':'locked'} ${worn?'equipped':''}" data-equipment-equip="${o.id}" ${owned&&!worn?'':'disabled'} aria-label="${o.name} ${o.desc}">${img(o.art)}<strong>${o.name}</strong><small>${owned?worn?'已装备':o.desc:'冒险掉落'}</small></button>`;}).join('')}</div>`;
 }
 return `<section class="shop-panel equipment-panel"><header class="shop-head"><button class="shop-back" data-action="home" aria-label="返回">${img('ui-v41-back')}</button><h2>装备工坊</h2><span class="gear-head-icon">${img('gear-frost-focus')}</span></header>${tabButtons}<div class="gear-scroll">${body}</div></section>`;
}
export function renderEquipmentRewards(reward){
 if(!reward?.items?.length&&!reward?.jobs?.length)return '';
 const title=reward.source==='elite'?'精英宝箱':reward.source==='boss'?'领主战利品':'新的收藏';
 return `<div class="gear-reward"><b>${title}</b>${(reward.items||[]).filter(isItem).map(id=>`<span>${img(EQUIPMENT_ITEMS[id].art)}<small>${EQUIPMENT_ITEMS[id].name}</small></span>`).join('')}${(reward.jobs||[]).filter(isSet).map(id=>`<span>${img('gear-'+id+'-helmet')}<small>解锁：${SETS[id].job}</small></span>`).join('')}</div>`;
}
