/** First-encounter introductions; the host pauses simulation and persists seen IDs.
 * Queue time uses simulation seconds, presentation time visible frame milliseconds. */
import {BESTIARY,CHAPTERS,STAGE} from './bubble-chapters.mjs?v=541';
const ELITES=new Set(['elite','mush-elite','ice-elite','coral-elite']);
const CHAPTER_ENEMIES=Object.freeze({
 1:['mint','peach','plum','spitter','elite'],
 2:['hopper','splitter','sporeling','protector','mush-elite','mint','peach','plum','spitter'],
 3:['ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','mint'],
 4:['coral-crab','coral-jelly','coral-puffer','coral-elite','mint']
});
const TIPS=Object.freeze({
 mint:'保持移动，别被贴身包围',peach:'冲刺前会预警，向侧面闪避',plum:'生命较厚，拉开距离持续攻击',
 spitter:'看见警示圈，立刻离开范围',elite:'躲开冲刺，再避开落地警示圈',
 hopper:'避开跳跃落点的警示圈',splitter:'分裂后还有小孢子，别急着靠近',sporeling:'小孢子追得快，注意保持距离',
 protector:'先救援苔盾菇，避免反复套盾','mush-elite':'冲刺后留有孢子圈，保持距离',
 'ice-flurry':'小心被冰霜减速，持续移动','ice-skater':'锁定方向后滑冲，向侧面闪避','ice-wisp':'远离冻结预警圈',
 'ice-armor':'巨型泡泡能更快破除冰铠','ice-elite':'侧闪躲滑冲，再避开冻结落点',
 'boss-1-1':'警示圈出现后马上离开','boss-1-2':'交错警示圈间留有安全空隙','boss-1-3':'护盾展开时闪避，消退后攻击',
 'boss-2-1':'看准跳跃落点，用弹跳板躲开','boss-2-2':'绕开孢子陷阱，必要时靠近魔法泉','boss-2-3':'先救援护卫，再攻击菌冠王',
 'boss-3-1':'划线雪暴来临时向侧面闪避','boss-3-2':'破除冰铠，远离冻结法阵','boss-3-3':'注意冰线与交错冰圈的安全空隙',
 'coral-crab':'直线冲刺前先沿侧面靠近','coral-jelly':'侧移穿过交错潮圈','coral-puffer':'膨胀时离开环形预警','coral-elite':'滑冲后还有延迟潮圈','boss-4-1':'双钳落点预警后，向侧面闪避','boss-4-2':'从月轮留出的缺口通过','boss-4-3':'避开中心潮圈，从星环缺口穿过'
});
export const ENEMY_INTRO_KEYS=Object.freeze(Object.keys(BESTIARY));
const KEY_SET=new Set(ENEMY_INTRO_KEYS);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const ENEMY_INTRO_GAP=6;
const QUEUE_FRESH=15;
export function normalizeEnemyIntroSeen(raw){
 const valid=new Set(Array.isArray(raw)?raw.filter(x=>typeof x==='string'&&KEY_SET.has(x)):[]);
 return ENEMY_INTRO_KEYS.filter(id=>valid.has(id));
}
export function rememberEnemyIntro(profile,key){
 return {...profile,enemyIntroSeen:normalizeEnemyIntroSeen([...(Array.isArray(profile?.enemyIntroSeen)?profile.enemyIntroSeen:[]),key])};
}
export function enemyIntroKey(enemy,g={}){
 const kind=enemy?.kind;if(kind!=='boss')return KEY_SET.has(kind)?kind:null;
 const stageId=g.stage?.id||g.stageId;
 if(CHAPTERS.some(s=>s.id===stageId))return 'boss-'+stageId;
 const stage=CHAPTERS.find(s=>s.map===g.map);return 'boss-'+(stage?.id||'1-1');
}
export function enemyIntroInfo(id){
 if(!KEY_SET.has(id))return null;
 const enemy=BESTIARY[id],tier=id.startsWith('boss-')?'boss':ELITES.has(id)?'elite':'normal';
 return {id,...enemy,tier,tip:TIPS[id]||'保持距离，留意攻击预警'};
}
export function enemyIntroDuration(tier,reduced=false){
 const timings=reduced?{normal:1500,elite:1800,boss:2200}:{normal:1800,elite:2200,boss:2650};
 return timings[tier]||timings.normal;
}
export function enemyIntroArt(stageId,seen=[],practice=false){
 const stage=STAGE(stageId),known=new Set(normalizeEnemyIntroSeen(seen));
 const keys=[...(CHAPTER_ENEMIES[practice?1:stage.chapter]||CHAPTER_ENEMIES[1]),...(!practice?['boss-'+stage.id]:[])];
 return [...new Set(keys.filter(id=>!known.has(id)).map(id=>BESTIARY[id]?.art).filter(Boolean))];
}
const priority=e=>e.tier==='boss'?3:e.tier==='elite'?2:1;
export class EnemyIntroQueue{
 constructor({gap=ENEMY_INTRO_GAP}={}){this.gap=clamp(Number.isFinite(gap)?gap:ENEMY_INTRO_GAP,2,30);this.reset();}
 reset(runId=null){this.runId=runId;this.pending=new Map();this.shown=new Set();this.active=null;this.nextAt=-Infinity;this.elapsed=0;}
 updateRun(g){if(g?.runId!=null&&this.runId!==g.runId)this.reset(g.runId);}
 discover(g,seen=[]){
  if(!g)return;this.updateRun(g);
  const known=new Set(normalizeEnemyIntroSeen(seen)),now=Number(g.t)||0;
  for(const id of known)this.pending.delete(id);
  const living=new Set();
  for(const enemy of Array.isArray(g.enemies)?g.enemies:[]){
   if(!enemy||!(enemy.hp>0))continue;
   const id=enemyIntroKey(enemy,g),info=enemyIntroInfo(id);if(!info)continue;living.add(id);
   if(!known.has(id)&&!this.shown.has(id)&&!this.pending.has(id))this.pending.set(id,{...info,encounterAt:now});
  }
  for(const [id,entry] of this.pending)if(!living.has(id)&&now-entry.encounterAt>QUEUE_FRESH)this.pending.delete(id);
  return living;
 }
 /** Host must resolve card and end-of-battle precedence before begin(). */
 begin(g,seen=[],{allow=true,reduced=false}={}){
  const living=this.discover(g,seen)||new Set();
  if(!g||!allow||g.status!=='play'||this.active)return null;
  const now=Number(g.t)||0;
  const entries=[...this.pending.values()].sort((a,b)=>priority(b)-priority(a)||Number(living.has(b.id))-Number(living.has(a.id))||a.encounterAt-b.encounterAt);
  const next=entries.find(info=>info.tier==='boss'||now>=this.nextAt);if(!next)return null;
  this.pending.delete(next.id);this.shown.add(next.id);this.elapsed=0;
  this.active={...next,duration:enemyIntroDuration(next.tier,reduced),reduced:!!reduced};
  return this.active;
 }
 tick(delta,{visible=true,t=0}={}){
  if(!this.active||!visible)return null;
  this.elapsed+=clamp(Number.isFinite(delta)?delta:0,0,250);
  return this.elapsed>=this.active.duration?this.finish(t):null;
 }
 finish(t=0){
  if(!this.active)return null;
  const entry=this.active;this.active=null;this.elapsed=0;this.nextAt=(Number(t)||0)+this.gap;
  return entry;
 }
 skip(t=0){return this.finish(t);}
}
export function renderEnemyIntro(entry,{uiAsset,reduced=entry?.reduced}={}){
 if(!entry||!KEY_SET.has(entry.id)||typeof uiAsset!=='function')return '';
 const label={normal:'新敌登场',elite:'精英登场',boss:'领主登场'}[entry.tier]||'新敌登场';
 const heading=entry.tier==='boss'?'♛':entry.tier==='elite'?'✦':'✧',src=escape(uiAsset(entry.art));
 return `<section class="enemy-intro enemy-intro--${entry.tier}${reduced?' reduced':''}" role="alertdialog" aria-modal="true" aria-labelledby="enemy-intro-name" aria-describedby="enemy-intro-description enemy-intro-tip">
  <div class="enemy-intro-glow" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="enemy-intro-ribbon"><span aria-hidden="true">${heading}</span>${label}<span aria-hidden="true">${heading}</span></div>
  <figure class="enemy-intro-art"><img src="${src}" alt="" draggable="false" decoding="sync"></figure>
  <div class="enemy-intro-copy"><h2 id="enemy-intro-name">${escape(entry.name)}</h2><p id="enemy-intro-description">${escape(entry.desc)}</p></div>
  <div class="enemy-intro-tip" id="enemy-intro-tip"><span aria-hidden="true">✦</span>${escape(entry.tip)}</div>
  <button type="button" class="enemy-intro-skip" data-action="enemy-intro-skip" aria-label="跳过敌人介绍">轻触继续 <span aria-hidden="true">›</span></button>
 </section>`;
}
