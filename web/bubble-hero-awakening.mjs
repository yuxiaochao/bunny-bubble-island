import {visibleSpineBear} from './bubble-spine-bear.mjs?v=550';
/** A character's personal magical mastery is independent of equipment/class.
 * Rewards remain owned even when the active appearance/ability is switched off. */
import {adventurerInfo} from './bubble-adventurer.mjs?v=542';

export const HERO_AWAKENING_LEVEL=10;
export const HERO_AWAKENING_TARGET=3;
export const HERO_AWAKENING_STAGE='3-3';
export const HERO_FORMS=Object.freeze({
 hero:{name:'月辉兔',base:'兔兔',art:'hero-awaken-hero',mantle:'hero-relic-hero',color:'#e6ac46',tint:0xffcf70,symbol:'☽',ability:'月辉星雨',desc:'拾取 12 星，释放星雨，最多命中 3 个附近敌人。',short:'拾星 · 群体攻击'},
 bear:{name:'曜盾熊',base:'熊熊',art:'hero-awaken-bear',mantle:'hero-relic-bear',color:'#c38b45',tint:0xf5b765,symbol:'✦',ability:'曜盾回响',desc:'破盾震退敌群；每 20 秒，闪避可重新召回护盾。',short:'护盾 · 防守反击'},
 cat:{name:'疾风喵',base:'喵喵',art:'hero-awaken-cat',mantle:'hero-relic-cat',color:'#49af9d',tint:0x7de7d1,symbol:'◇',ability:'追风弧光',desc:'闪避沿前进方向斩出风刃，命中最多 3 个敌人并减速。',short:'闪避 · 路径攻击'}
});
const valid=id=>Object.hasOwn(HERO_FORMS,id),unique=a=>Array.isArray(a)?[...new Set(a.filter(valid))]:[];
const unlockedHeroes=p=>Array.isArray(p?.unlocked?.hero)?p.unlocked.hero:['hero'];
export function normalizeHeroAwakening(raw){
 const src=raw?.heroAwakening,available=unlockedHeroes(raw),owned=unique(src?.owned).filter(id=>available.includes(id));
 const active=unique(src?.active).filter(id=>owned.includes(id));
 return {heroAwakening:{version:1,owned,active}};
}
const state=p=>normalizeHeroAwakening(p).heroAwakening;
export const activeHeroForm=(p,hero=p?.selected?.hero)=>valid(hero)&&state(p).active.includes(hero)?HERO_FORMS[hero]:null;
export function awakeningProgress(p,hero){
 const level=adventurerInfo(p).level,unlocked=unlockedHeroes(p).includes(hero),cleared=!!p?.stageClears?.includes(HERO_AWAKENING_STAGE);
 // Count actual distinct cleared stage records, never raw victory count or repeated farming.
 const records=Array.isArray(p?.records?.hero?.[hero]?.stages)?p.records.hero[hero].stages:[];
 const count=new Set(records.filter(id=>p.stageClears?.includes(id))).size;
 const owned=state(p).owned.includes(hero),active=state(p).active.includes(hero);
 const ready=valid(hero)&&unlocked&&level>=HERO_AWAKENING_LEVEL&&cleared&&count>=HERO_AWAKENING_TARGET;
 return {level,unlocked,cleared,count,owned,active,ready};
}
export function claimHeroAwakening(p,hero){
 const q=state(p),progress=awakeningProgress(p,hero);
 if(!progress.ready||progress.owned)return {ok:false,profile:p};
 q.owned.push(hero);q.active.push(hero);
 return {ok:true,profile:{...p,heroAwakening:q}};
}
export function toggleHeroAwakening(p,hero,active){
 const q=state(p);
 if(!q.owned.includes(hero)||typeof active!=='boolean')return {ok:false,profile:p};
 q.active=q.active.filter(id=>id!==hero);if(active)q.active.push(hero);
 return {ok:true,profile:{...p,heroAwakening:q}};
}
/** Loadout snapshot follows the chosen character and is frozen through a voyage.
 * Standardized leaderboard trials and duels opt out before the first update. */
export function initHeroAwakening(g,p,carried=null){
 const validMode=!g.duel&&!g.mastery&&(g.campaign||g.practice);
 const active=validMode&&(carried?carried.hero===g.hero&&carried.heroAwakening===true:!!activeHeroForm(p,g.hero));
 g.heroAwakened=!!active;
 g.awakening=active?{hero:g.hero,stars:0,readyAt:0,procUntil:0}:null;
 g.stats.heroAwakenings=0;
 return g.awakening;
}
export function awakeningAssetIds(p,hero,carried=null){
 const def=valid(hero)&&((carried?carried.hero===hero&&carried.heroAwakening===true:!!activeHeroForm(p,hero)))?HERO_FORMS[hero]:null;
 return def?[def.mantle]:[];
}
export const HERO_AWAKEN_ART=Object.values(HERO_FORMS).flatMap(x=>[x.art,x.mantle]);
const enabled=(g,id)=>g.awakening?.hero===id&&g.heroAwakened&&!g.duel&&!g.mastery;
const live=(e,g)=>e.hp>0&&!e.shield&&!(e.phaseGateUntil>g.t)&&!(e.protectedUntil>g.t);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(g,r)=>g.enemies.filter(e=>live(e,g)&&dist(e,g.player)<=r+(e.r||0)).sort((a,b)=>dist(a,g.player)-dist(b,g.player));
function spend(g,emit,type,kind,x=g.player.x,y=g.player.y,ttl=.66){
 g.awakening.procUntil=g.t+ttl;g.stats.heroAwakenings++;g.events?.push('hero-awakening:'+g.hero);
 return emit?.(g,type,x,y,kind,ttl);
}
export function onAwakeningStar(g,value){if(enabled(g,'hero'))g.awakening.stars=Math.min(24,g.awakening.stars+Math.max(0,Number(value)||0));}
export function tickHeroAwakening(g,{emit,magicHit}={}){
 if(!enabled(g,'hero')||g.awakening.stars<12||g.t<g.awakening.readyAt)return false;
 const targets=near(g,115).slice(0,3);if(!targets.length)return false;
 g.awakening.stars-=12;g.awakening.readyAt=g.t+1.5;spend(g,emit,'hero-awaken-star','gold');
 for(const e of targets){const fx=emit?.(g,'hero-awaken-ray',e.x,e.y,'gold',.58);if(fx){fx.fromX=g.player.x;fx.fromY=g.player.y;}magicHit?.(g,e,g.player.x,g.player.y);}
 return true;
}
export function onAwakeningDash(g,{emit,magicHit}={}){
 const p=g.player;
 if(enabled(g,'bear')&&p.guard<=0&&g.t>=g.awakening.readyAt){
  p.guard=1;g.awakening.readyAt=g.t+20;spend(g,emit,'hero-awaken-guard','gold');return true;
 }
 if(!enabled(g,'cat'))return false;
 const length=Math.hypot(p.dx,p.dy)||1,dx=p.dx/length,dy=p.dy/length;
 const targets=g.enemies.filter(e=>live(e,g)).map(e=>({e,along:(e.x-p.x)*dx+(e.y-p.y)*dy,across:Math.abs((e.x-p.x)*dy-(e.y-p.y)*dx)})).filter(x=>x.along>=-(x.e.r||0)&&x.along<=105+(x.e.r||0)&&x.across<=24+(x.e.r||0)).sort((a,b)=>a.along-b.along).slice(0,3);
 const effect=spend(g,emit,'hero-awaken-wind','ice',p.x,p.y,.38);
 if(effect){effect.fromX=p.x+dx*108;effect.fromY=p.y+dy*108;}
 for(const {e} of targets){if(e.kind!=='boss')e.slow=Math.max(e.slow||0,1.4);magicHit?.(g,e,p.x,p.y);}
 return true;
}
export function onAwakeningGuard(g,{emit,magicHit}={}){
 if(!enabled(g,'bear'))return false;
 // Never recharge immediately following a block; dash after the timer expires.
 g.awakening.readyAt=Math.max(g.awakening.readyAt,g.t+20);
 spend(g,emit,'hero-awaken-shock','gold');
 const p=g.player,targets=near(g,68);
 for(const e of targets){if(e.kind==='boss'||e.kind.includes('elite'))continue;e.slow=Math.max(e.slow||0,1.3);const d=dist(e,p)||1;e.x=Math.max(8,Math.min(392,e.x+(e.x-p.x)*27/d));e.y=Math.max(8,Math.min(g.height-8,e.y+(e.y-p.y)*27/d));}
 for(const e of targets.slice(0,2))magicHit?.(g,e,p.x,p.y);
 return true;
}
export function awakeningHUDState(g){
 const f=g.heroAwakened&&HERO_FORMS[g.hero];if(!f)return null;
 const a=g.awakening,p=g.player,progress=g.hero==='hero'?Math.min(1,a.stars/12):g.hero==='bear'?(p.guard||g.t>=a.readyAt?1:Math.max(0,1-(a.readyAt-g.t)/20)):Math.max(0,1-(p.dashCD||0)/4.5);
 const label=g.hero==='hero'?Math.min(12,a.stars)+'/12':g.hero==='bear'?(p.guard?'护盾':g.t>=a.readyAt?'闪避':Math.ceil(a.readyAt-g.t)+'s'):'风刃';
 return {hero:g.hero,label,progress:Math.round(progress*100),form:f};
}
export function awakeningHUD(g){
 const state=awakeningHUDState(g);if(!state)return '';
 const {form:f,label,progress}=state;
 return `<span class="skill-badge hero-awake-badge" title="${f.name} · ${f.ability}" aria-label="${f.ability} ${label}" style="--form-color:${f.color};--awake-progress:${progress}%"><img src="./bubble-assets/${f.mantle}.webp" alt=""><b>${label}</b></span>`;
}
/** Wearable illustrated mantle follows the existing frame-by-frame hero sprite
 * rather than replacing the locomotion with a static portrait. */
export function clearHeroAwakening(scene){scene?.heroAwakeMantle?.setVisible(false);scene?.heroAwakeAura?.clear();}
export function drawHeroAwakening(scene,g,{reduced=false,rigged=false}={}){
 const def=g?.heroAwakened&&HERO_FORMS[g.hero];if(!def||!scene?.hero)return clearHeroAwakening(scene);
 const p=g.player,hero=visibleSpineBear(scene)||(scene.fittedBear?.root?.visible?scene.fittedBear.root:scene.hero),t=g.t,sway=reduced?0:Math.sin(p.moving?p.motion*10:t*2.2),proc=g.awakening.procUntil>t;
 const a=scene.heroAwakeAura??(scene.heroAwakeAura=scene.add.graphics().setDepth(9.12));a.clear();
 a.fillStyle(def.tint,.12).fillEllipse(p.x,p.y+7,proc?82:64,18);
 a.lineStyle(proc?2.8:1.5,def.tint,proc?.8:.4).strokeEllipse(p.x,p.y+6,proc?79:62,17);
 if(scene.textures.exists(def.mantle)&&!(rigged&&g.equipmentBuild?.slots?.wings)){
  const m=scene.heroAwakeMantle??(scene.heroAwakeMantle=scene.add.image(0,0,def.mantle).setDepth(9.65));
  if(m.texture.key!==def.mantle)m.setTexture(def.mantle);
  scene.sized?.(m,proc?113:103,proc?72:66);const hw=(m.displayWidth||103)/2,hh=(m.displayHeight||66)/2,x=Math.max(hw,Math.min(400-hw,hero.x)),y=Math.max(hh,Math.min((g.height||680)-hh,hero.y-(rigged?31:19)+sway*1.4));m.setVisible(true).setPosition(x,y).setFlipX(p.face<0).setRotation((rigged?(visibleSpineBear(scene)?.rotation??(scene.fittedBear?.root?.visible?scene.fittedBear.root.rotation:scene.characterRig?.root.rotation||0)):0)+sway*.035).setAlpha(proc?1:.92);
 }else{scene.heroAwakeMantle?.setVisible(false);}
 // Two restrained motes with a brighter phase during the actual proc.
 if(!reduced)for(let i=0;i<(proc?5:2);i++){const q=t*1.6+i*Math.PI*2/(proc?5:2);a.fillStyle(def.tint,proc?.9:.62).fillCircle(p.x+Math.cos(q)*35,p.y-14+Math.sin(q)*17,proc?2.4:1.6);}
}
export function drawHeroAwakeningEffect(fx,e,low=false){
 if(!e.type.startsWith('hero-awaken-'))return false;
 const alpha=e.ttl/e.max,t=1-alpha;const color=e.type==='hero-awaken-wind'?0x8de7d8:0xffd172;
 if(e.type==='hero-awaken-ray'||e.type==='hero-awaken-wind'){
  const x0=e.fromX??e.x,y0=e.fromY??e.y,dx=e.x-x0,dy=e.y-y0,len=Math.hypot(dx,dy)||1;
  const pts=Array.from({length:7},(_,i)=>{const s=i/6,arc=Math.sin(s*Math.PI)*(e.type==='hero-awaken-wind'?19:11)*(i%2?1:-1);return {x:x0+dx*s-dy/len*arc,y:y0+dy*s+dx/len*arc};});
  fx.lineStyle(low?4:9,color,alpha*.36).strokePoints(pts,false);fx.lineStyle(low?2:3,color,alpha).strokePoints(pts,false);fx.lineStyle(1,0xfffff1,alpha*.86).strokePoints(pts,false);return true;
 }
 const radius=(e.type==='hero-awaken-star'?115:e.type==='hero-awaken-shock'?72:40)*t+12;
 fx.lineStyle(2.5,color,alpha*.9).strokeCircle(e.x,e.y,radius);fx.fillStyle(color,alpha*.11).fillCircle(e.x,e.y,radius);
 for(let i=0;i<(low?5:9);i++){const a=i*6.283/(low?5:9)+t*.23,x=e.x+Math.cos(a)*radius,y=e.y+Math.sin(a)*radius,r=2.4+alpha*3;fx.fillStyle(i%2?color:0xfff7df,alpha).fillTriangle(x-r,y,x,y-r*1.8,x+r,y).fillTriangle(x-r,y,x,y+r*1.8,x+r,y);}
 return true;
}
const img=(key,cls='',alt='')=>`<img class="${cls}" src="./bubble-assets/${key}.webp" alt="${alt}" draggable="false" width="320" height="320">`;
const safeHero=hero=>valid(hero)?hero:'hero';
export function renderHeroAwakening(p,selected=p?.selected?.hero,{celebrate=false}={}){
 const id=safeHero(selected),def=HERO_FORMS[id],info=awakeningProgress(p,id);
 const tabs=Object.entries(HERO_FORMS).map(([key,f])=>{const a=awakeningProgress(p,key);return `<button data-hero-awake-preview="${key}" aria-pressed="${key===id}" class="${key===id?'chosen':''}" style="--form-color:${f.color}">${img(f.art,'awake-tab-hero')}<strong>${f.base}</strong><span class="awake-tab-state">${a.active?'✦':a.owned?'✓':a.ready?'!':'◇'}</span></button>`;}).join('');
 const requirement=(label,value,target,done)=>`<div class="awake-requirement ${done?'done':''}"><span>${done?'✓':'◇'}</span><b>${label}</b><strong>${Math.min(value,target)}/${target}</strong><i><em style="width:${Math.max(0,Math.min(value/target*100,100))}%"></em></i></div>`;
 const requirements=info.owned?`<div class="awake-unlocked"><span>✦</span><b>羁绊已达成</b><small>可随时切换普通形态</small></div>`:`<div class="awake-requirements">${requirement('冒险家等级',info.level,HERO_AWAKENING_LEVEL,info.level>=HERO_AWAKENING_LEVEL)}${requirement('冰雪山谷通关',info.cleared?1:0,1,info.cleared)}${requirement(def.base+'不同关卡胜利',info.count,HERO_AWAKENING_TARGET,info.count>=HERO_AWAKENING_TARGET)}${!info.unlocked?'<div class="awake-requirement"><b>先解锁此伙伴</b></div>':''}</div>`;
 const cta=info.owned?`<button class="${info.active?'secondary':'primary'} awake-action" data-hero-awake-toggle="${id}|${!info.active}">${info.active?'切回普通形态':'启用觉醒形态'}</button>`:`<button class="primary awake-action" data-hero-awake-claim="${id}" ${info.ready?'':'disabled'}>${info.ready?'觉醒伙伴':'尚未达成羁绊'}</button>`;
 return `<section class="shop-panel hero-awake-panel" style="--form-color:${def.color}"><header class="shop-head"><button class="shop-back" data-action="hero-awake-back" aria-label="返回">${img('ui-v41-back')}</button><h2>伙伴觉醒</h2><span class="awake-head-mark">✦</span></header><div class="hero-awake-scroll"><nav class="awake-tabs" aria-label="选择伙伴">${tabs}</nav><article class="awake-showcase ${id} ${celebrate?'awaken-celebrate':''} ${info.owned?'owned':''}"><div class="awake-halo" aria-hidden="true"></div>${celebrate?'<div class="awake-flare" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>':''}${img(def.art,'awake-portrait',def.name)}<div class="awake-name"><h3>${def.name}</h3><span>${info.active?'觉醒中':info.owned?'已解锁':'觉醒形态'}</span></div></article><div class="awake-skill awake-skill-v67">${img(def.mantle,'awake-skill-art')}<span><b>${def.ability}</b><small>${def.desc}</small></span><div class="awake-trigger-path"><span>${img(id==='hero'?'star':id==='bear'?'ui-v42-safe-shield':'ui-v42-safe-orbit')}${id==='hero'?'12 星':id==='bear'?'破盾':'闪避'}</span><i>➜</i><span>${img(def.mantle)}${id==='hero'?'星雨':id==='bear'?'回响':'风刃'}</span></div></div>${requirements}</div><footer class="awake-footer">${cta}<small>星光试炼、领主擂台使用普通形态</small></footer></section>`;
}
