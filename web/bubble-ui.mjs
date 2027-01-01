import {fittedPortrait} from './fitted-portrait.mjs?v=542';
import {equipmentEffects} from './bubble-equipment.mjs?v=542';
import {activeHeroForm} from './bubble-hero-awakening.mjs?v=542';
import {adventurerInfo,ADVENTURER_FEATURES,featureAllowed} from './bubble-adventurer.mjs?v=542';
/** V41: polished, visual-first game menus. Game rules remain in the model. */
import {uiAsset as asset,homePortrait} from './bubble-assets-plan.mjs?v=542';
import {STAGE,nextStage,CHAPTERS,ISLANDS} from './bubble-chapters.mjs?v=542';
import {WEAPONS} from './bubble-weapons.mjs?v=542';
import {SHOP} from './bubble-progress.mjs?v=542';
const img=(id,cls='')=>`<img${cls?' class="'+cls+'"':''} src="${asset(id)}" alt="" draggable="false">`;
const nav=(id,icon,name)=>`<button class="home-destination" data-action="${id}">${img(icon)}<b>${name}</b></button>`;
export function renderHome(p,ready,goal='',cloudBadge=''){
 const portrait=homePortrait(p),fitted=!activeHeroForm(p)?fittedPortrait(p.selected.hero,equipmentEffects(p).slots,'idle','home-fitted'):null,stage=STAGE(nextStage(p.stageClears)),all=p.stageClears.length===CHAPTERS.length,w=WEAPONS[p.selected.bubble],hero={...SHOP.hero[p.selected.hero],name:activeHeroForm(p)?.name||SHOP.hero[p.selected.hero].name},adv=adventurerInfo(p),ok=id=>featureAllowed(p,id);
 return `<div class="home-content home-v26 home-v39 home-v40 home-v42 home-v67"><header class="home-top"><div class="home-audio-controls"><button class="home-settings" data-action="settings" aria-label="操作和画质设置">${img('ui-v40-settings','home-tool-icon')}</button><button id="home-music" class="home-settings home-music" data-action="home-music" aria-label="播放背景音乐" aria-pressed="false">${img('ui-v40-music','home-tool-icon')}</button>${cloudBadge}</div><span class="home-bank" aria-label="${p.stars} 颗星星">${img('star')}<b>${p.stars}</b></span></header>
 <div class="home-brand"><h1 class="title">兔兔<em>泡泡岛</em></h1></div>
 <div class="home-hero-stage" style="--hero-landscape:url('${asset(stage.map)}')"><div class="home-hero-shadow"></div>${ok('shop')?`<button class="home-partner" data-action="shop" aria-label="更换伙伴：${hero.name}">${fitted||img(portrait)}<span class="partner-name">${hero.name}</span></button>`:`<div class="home-partner">${fitted||img(portrait)}<span class="partner-name">${hero.name}</span></div>`}<span class="home-orb one">${img(w.art)}</span><span class="home-orb two">${img('star')}</span><span class="home-orb three">${img('bubble')}</span>${ok('equipment')?`<button data-action="equipment" class="home-gear-link" aria-label="装备工坊">${img('gear-frost-focus')}<b>装备</b></button>`:''}</div>
 <div class="home-adventure"><button class="adventure-level" data-action="adventure" aria-label="查看冒险家等级 ${adv.level}"><span class="adv-badge">Lv.${adv.level}</span><div class="adv-progress"><div class="adv-meter"><i style="width:${Math.round(adv.fraction*100)}%"></i></div><small>${adv.max?"冒险大师":adv.nextUnlocks.length?`Lv.${adv.nextUnlockLevel} · ${ADVENTURER_FEATURES[adv.nextUnlocks[0]].name}　${adv.into}/${adv.needed}`:`${adv.into}/${adv.needed} EXP`}</small></div><em aria-hidden="true">›</em></button><div class="home-start-row"><button class="home-start primary" data-action="map" ${ready?'':'disabled'} aria-label="${ready?'继续冒险，'+stage.name:'准备中'}" style="--next-map:url('${asset(stage.map)}')">${img(stage.bossArt)}<span><strong>${ready?(all?'继续挑战':p.stageClears.length?'继续冒险':'开始冒险'):'准备中…'}</strong><small>${all?'群岛主线已通关':stage.id+' · '+stage.name}</small></span>${img('ui-v40-play','home-play-icon')}</button>${ok('weapons')?`<button class="home-loadout" data-action="weapons" aria-label="切换泡泡武器：${w.name}">${img(w.art)}<b>${w.tag}</b></button>`:''}</div>
 <div class="home-progress" aria-label="通关 ${p.stageClears.length}/${CHAPTERS.length}">${ISLANDS.map((_,i)=>`<i class="home-progress-world">${[0,1,2].map(n=>`<span class="${p.stageClears.length>i*3+n?'complete':p.stageClears.length===i*3+n?'next':''}"></span>`).join('')}</i>`).join('')}<b>${p.stageClears.length}/${CHAPTERS.length}</b></div></div>
 <div class="home-dock"><nav class="home-destinations" aria-label="乐园活动">${ok('garden')?nav('garden','home-v39-garden','乐园小屋'):''}${ok('expedition')?nav('expedition','home-v39-voyage','群岛探险'):''}${ok('leaderboard')?nav('leaderboard','ui-v42-rank','排行榜'):''}<button class="home-destination" data-action="practice" ${ready?'':'disabled'}>${img('home-v39-practice')}<b>训练场</b></button></nav>
 ${goal}</div><span class="home-version" aria-label="版本 V74">V74</span></div>`;
}
const demoTarget=(x,y,cls='')=>`<span class="demo-target ${cls}" style="--x:${x}%;--y:${y}%">${img('angry-mint')}</span>`;
const projectile=(x,y,id,cls='',delay=0)=>`<span class="demo-projectile ${cls}" style="--x:${x}%;--y:${y}%;--delay:${delay}s">${img(WEAPONS[id].art)}</span>`;
const stats={star:[4,2,2],crystal:[5,4,1],giant:[2,5,3],ice:[3,2,5],rainbow:[3,4,2]};
export function weaponPreview(id){
 const w=WEAPONS[id]||WEAPONS.star,id2=WEAPONS[id]?id:'star';let content='';
 if(id2==='star')content=`${demoTarget(85,50)}${[24,45,66].map((x,i)=>projectile(x,50,id2,'stream',i*.17)).join('')}`;
 if(id2==='crystal')content=`<span class="demo-beam"></span>${[46,65,83].map(x=>demoTarget(x,50,'pierced')).join('')}${projectile(35,50,id2,'pierce')}`;
 if(id2==='giant')content=`<span class="demo-impact giant-impact"></span>${demoTarget(79,26)}${demoTarget(89,60)}${demoTarget(59,77)}${projectile(45,52,id2,'giant-shot')}`;
 if(id2==='ice')content=`<span class="demo-impact ice-impact"></span>${demoTarget(77,40,'frozen')}${demoTarget(88,70,'frozen')}${projectile(47,52,id2,'ice-shot')}<span class="demo-freeze">❄</span>`;
 if(id2==='rainbow')content=`<svg class="demo-split-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M22 50H57L88 23M57 50L88 77M57 50H88" /></svg>${demoTarget(89,22)}${demoTarget(89,50)}${demoTarget(89,78)}${projectile(43,50,id2,'rainbow-shot')}${projectile(72,35,id2,'split',.3)}${projectile(72,65,id2,'split',.6)}`;
 return `<div class="weapon-showcase visual-weapon weapon-${id2}"><div class="weapon-caption"><h3>${w.name}</h3></div><div class="weapon-demo" role="img" aria-label="${w.desc}"><span class="demo-source">${img(w.art)}</span>${content}</div><div class="weapon-stats weapon-real-stats">${[['单发伤害',w.damage],['发射间隔',w.interval+'s'],['弹速',w.speed]].map(([label,value])=>`<div><strong>${value}</strong><span>${label}</span></div>`).join('')}</div></div>`;
}
/** The effect is still shown; the chip carries only the meaningful level/slot cue. */
export function cardImpact(id){return ({'evo-weapon-star':'发射 +1 · 间隔 −22%','evo-weapon-crystal':'穿透 +2 · 首击折射','evo-weapon-giant':'爆裂范围更广 · 双重震荡','evo-weapon-ice':'冰圈扩大 · 冻结更久','evo-weapon-rainbow':'追踪分裂','evo-pinball':'反弹 +1','evo-bloom':'连锁 +1 轮','evo-snow':'大范围减速','evo-party':'分身 +1','evo-prism':'反弹 · 彩色分身','evo-glacier':'冰河扩大 · 持续救援'})[id]||'';}
export function cardCue(card,level){
 if(card.evo)return {text:'进化',label:card.type};
 if(card.branch)return {text:'专精',label:'分支专精'};
 if(card.transient)return {text:'即时',label:'即时祝福，不占槽位'};
 if(level)return {text:'Lv.'+level+' → '+(level+1),label:'升级'};
 if(card.active)return {text:'主动',label:'主动魔法'};
 return {text:'',label:card.rare?'精英祝福':'辅助魔法'};
}
