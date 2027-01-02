import {worldView,visibleWorld} from './bubble-open-world.mjs?v=542';
import {bossAttackAssets,bossCastTimeline,bossAttackTexture,bossAttackBody,drawBossAttackAccents} from './bubble-v75-boss-attacks.mjs?v=542';
import {contactPose} from './bubble-v61-combat-fx.mjs?v=542';
import {authoredEnemyPose,enemyAuthoredFrame} from './bubble-v62-enemy-sprites.mjs?v=542';
/** Render-only, state-driven enemy animation. No gameplay coordinates or hitboxes are modified.
 * Model states are authoritative: phase form switches only when bossPhase advances; guard
 * is separately represented (first chapter has no HP-threshold phase state).
 */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), finite=(n,f=0)=>Number.isFinite(n)?n:f;
const TAU=Math.PI*2, eliteKinds=new Set(['elite','mush-elite','ice-elite','coral-elite']);
const forms=Object.freeze({
 'mush-captain':['enemy-form-mush-captain-2'],
 'mush-witch':['enemy-form-mush-witch-2'],
 'mush-monarch':['enemy-form-mush-monarch-2','enemy-form-mush-monarch-3'],
 'ice-owl':['enemy-form-ice-owl-2'],
 'ice-queen':['enemy-form-ice-queen-2'],
 'ice-dragon':['enemy-form-ice-dragon-2','enemy-form-ice-dragon-3'],
 'coral-king':['enemy-form-coral-king-2'],'coral-queen':['enemy-form-coral-queen-2'],'coral-dragon':['enemy-form-coral-dragon-2','enemy-form-coral-dragon-3']
});
const bodyArt=Object.freeze({
 mint:'angry-mint',peach:'angry-charger',plum:'angry-plum',spitter:'angry-spitter',elite:'angry-elite',
 hopper:'mush-hopper',splitter:'mush-splitter',sporeling:'mush-sporeling',protector:'mush-protector','mush-elite':'mush-elite',
 'ice-flurry':'ice-flurry','ice-skater':'ice-skater','ice-wisp':'ice-wisp','ice-armor':'ice-armor','ice-elite':'ice-elite','coral-crab':'coral-crab','coral-jelly':'coral-jelly','coral-puffer':'coral-puffer','coral-elite':'coral-elite'
});
const motionArt=Object.freeze({
 mint:['enemy-motion-mint-compress','enemy-motion-mint-spring'],
 hopper:['enemy-motion-hopper-crouch','enemy-motion-hopper-jump'],
 'ice-skater':['enemy-motion-skater-bank','enemy-motion-skater-slide']
});
const eliteMotion=Object.freeze({
 elite:'enemy-motion-elite-dash','mush-elite':'enemy-motion-mush-elite-dash','ice-elite':'enemy-motion-ice-elite-slide'
});
export const ENEMY_MOTION_ART=Object.freeze([...Object.values(forms).flat(),'enemy-form-star-guard',...Object.values(motionArt).flat(),...Object.values(eliteMotion)]);
export function enemyMotionAssets(stageId,practice=false){
 const s=String(stageId||'1-1'), chapter=practice?1:Number(s.split('-')[0]);
 const base=[...motionArt.mint,eliteMotion.elite,...bossAttackAssets(s,practice)];
 if(chapter===1)return s==='1-3'&&!practice?[...base,'enemy-form-star-guard']:base;
 const boss=({'2-1':'mush-captain','2-2':'mush-witch','2-3':'mush-monarch','3-1':'ice-owl','3-2':'ice-queen','3-3':'ice-dragon','4-1':'coral-king','4-2':'coral-queen','4-3':'coral-dragon'})[s];
 const extra=chapter===4?[]:chapter===2?[...motionArt.hopper,eliteMotion['mush-elite']]:[...motionArt['ice-skater'],eliteMotion['ice-elite']];
 return [...new Set([...base,...extra,...(forms[boss]||[])])];
}
const baseKey=(e,g)=>e.kind==='boss'?(g.stage?.bossArt||'angry-boss'):(bodyArt[e.kind]||'angry-mint');
/** Returns genuine, stage-specific phase artwork (null = normal base sprite).
 * No HP-derived phase: only the actual model's state can switch combat forms. */
export function bossPhaseForm(e,g){
 if(e.kind!=='boss')return null;
 const key=baseKey(e,g), phase=Math.max(1,Math.trunc(finite(e.bossPhase,1)));
 if(phase>1&&forms[key])return forms[key][Math.min(phase-2,forms[key].length-1)];
 if(key==='angry-boss-star'&&e.state==='guard')return 'enemy-form-star-guard';
 return null;
}
export function enemyMotionState(e,g,record={}){
 if(e.hp<=0)return 'rescue';
 if(e.frozen>0&&e.kind!=='boss'&&e.state!=='hop')return 'frozen';
 const cast=bossCastTimeline(e,g);
 // A concurrent HP transformation must not hide an imminent or real attack.
 // Keep its new phase costume and phase sparkle while the true cast plays.
 if(cast&&cast.state!=='recover')return cast.state;
 if(e.kind==='boss'&&e.phaseGateUntil>g.t&&e.bossPhase>1)return 'transform';
 if(cast)return cast.state;
 if(['windup','hop-windup','ice-windup','boss-windup'].includes(e.state)||e.kind==='boss'&&e.state==='cast'&&g.stage?.bossArt==='coral-king')return 'windup';
 if(['dash','hop','ice-slide','cast'].includes(e.state)||e.state==='ice-cast'&&finite(record.stateAge)<.55)return 'attack';
 if(['recover','ice-recover','boss-recover'].includes(e.state))return 'recover';
 if(e.state==='guard'||e.shield)return 'guard';
 if(e.kind==='boss'&&e.attack>0&&finite(record.attackAge,10)<.52)return 'attack';
 if(e.kind==='protector'&&e.timer>2.65)return 'attack';
 if(e.impact>0||e.flash>0)return 'hit';
 const moving=record.moving??(e.state==='chase');
 return moving?'move':'idle';
}
const family=e=>e.kind==='boss'?'boss':e.kind.startsWith('coral-')?'coral':e.kind.startsWith('ice-')?'ice':['hopper','splitter','sporeling','protector','mush-elite'].includes(e.kind)?'mush':'jelly';
// Body weight and locomotion should be legible at mobile size even without
// extra pose textures. Every offset remains render-only and bounded.
export function speciesStride(kind,t,phase=0){const w=(rate)=>Math.sin(t*rate+phase),q=Math.abs(w(4.2));
 switch(kind){
 case 'plum':return {sx:1+.07*w(4.6),sy:1-.11*w(4.6),lift:Math.max(0,-w(4.6))*2.8,angle:w(4.6)*.045};
 case 'peach':return {sx:1+.05*Math.abs(w(12)),sy:1-.07*Math.abs(w(12)),lift:Math.max(0,w(12))*2.3,angle:w(12)*.055};
 case 'spitter':return {sx:1+.07*w(3.6),sy:1-.055*w(3.6),lift:2+Math.abs(w(5))*3,angle:w(3.6)*.045};
 case 'splitter':return {sx:1+.15*w(7.4),sy:1-.16*w(7.4),lift:Math.max(0,-w(7.4))*3,angle:w(7.4)*.035};
 case 'sporeling':return {sx:1+.03*w(5),sy:1+.025*w(5),lift:3+Math.abs(w(5))*3,angle:w(5)*.1};
 case 'protector':return {sx:1+.025*q,sy:1-.03*q,lift:q*1,angle:w(4.2)*.024};
 case 'ice-wisp':return {sx:1+.035*w(3.3),sy:1-.035*w(3.3),lift:5+Math.abs(w(3.3))*4,angle:w(3.3)*.07};
 case 'ice-armor':return {sx:1+.03*q,sy:1-.04*q,lift:q*.9,angle:w(4.2)*.033};
 case 'ice-flurry':return {sx:1+.035*w(8),sy:1-.045*w(8),lift:Math.max(0,w(8))*3,angle:w(8)*.09};
 default:return null;}}
/** Pure pose: anchored on model ground coordinates; only visual offsets, scale,
 * rotation, texture IDs and feedback are returned. All modifiers are bounded. */
export function enemyMotionPose(e,g,record={},reduced=false){
 const t=finite(g.t), state=enemyMotionState(e,g,record),type=family(e),phase=clamp(finite(e.bossPhase,1),1,3);
 const boss=e.kind==='boss',elite=eliteKinds.has(e.kind);
 const stride=t*(type==='jelly'?9:type==='mush'?8:type==='ice'?5.8:type==='coral'?6.2:3.2)+finite(e.phase);
 const wave=Math.sin(stride),beat=Math.abs(wave);
 const dirX=Math.abs(e.dx||0)>.06?e.dx:finite(record.directionX,0), facing=dirX<-.09;
 const baseForm=bossPhaseForm(e,g)||baseKey(e,g);
 let key=baseForm, sx=1,sy=1,lift=0,angle=0,flash=false,trail=0,transform=0;
 const age=clamp(e.kind==='boss'&&e.state==='chase'&&record.attackAge<.52?record.attackAge:finite(record.stateAge),0,10);
 if(state==='move'){
  if(type==='jelly'){sx=1+wave*.12;sy=1-wave*.13;lift=Math.max(0,-wave*5);if(e.kind==='mint'&&Math.abs(wave)>.24)key=motionArt.mint[wave>=0?0:1];}
  else if(type==='mush'){sx=1+wave*.05;sy=1-wave*.08;lift=Math.max(0,wave)*5;angle=wave*.065;if(e.kind==='hopper')key=motionArt.hopper[wave>.16?1:0];}
  else if(type==='ice'){sx=1+beat*.04;sy=1-beat*.04;angle=wave*.075;trail=.25+beat*.15;if(e.kind==='ice-skater')key=motionArt['ice-skater'][0];}
  else if(type==='coral'){if(e.kind==='coral-crab'){sx=1+wave*.06;sy=1-wave*.07;angle=wave*.10;lift=beat*2;}else if(e.kind==='coral-jelly'){sx=1+wave*.12;sy=1-wave*.11;lift=3+wave*3;angle=wave*.035;}else if(e.kind==='coral-puffer'){sx=sy=1+wave*.05;lift=beat*3;}else{sx=1+wave*.13;sy=1-wave*.07;lift=beat*4;angle=wave*.09;trail=.24;}}
  else{sx=1+wave*.035;sy=1-wave*.045;angle=wave*.026;lift=beat*1.5;}
  const gait=speciesStride(e.kind,t,finite(e.phase));if(gait)({sx,sy,lift,angle}=gait);
 }else if(state==='idle'){sx=1+wave*.022;sy=1-wave*.022;lift=0;}
 else if(state==='windup'){
  const duration=e.state==='cast'&&boss?1.35:e.state==='boss-windup'?(e.kind==='coral-puffer'?.96:1.05):e.state==='hop-windup'?.72:e.state==='ice-windup'?(elite?.82:.68):(elite?.74:.82);
  const f=clamp(1-finite(e.timer,duration)/duration,0,1);
  sx=1+.15*f;sy=1-.26*f;angle=-Math.sign(dirX)*(.06+.16*f);lift=-e.r*.08*f;
  if(e.kind==='coral-puffer'){sx=sy=1+.30*f;angle=0;lift=beat*2;}
  if(boss){const art=g.stage?.bossArt||'';if(art.includes('mush')){sx=1+.24*f;sy=1-.24*f;lift=-e.r*.07*f;}else if(art.includes('ice')){sx=1-.08*f;sy=1+.16*f;lift=3*f;angle=0;}else if(art.includes('coral')){sx=1+.14*f;sy=1+.09*f;angle=0;}}
  if(e.kind==='hopper')key=motionArt.hopper[0];else if(e.kind==='ice-skater')key=motionArt['ice-skater'][0];
  else if(elite)key=eliteMotion[e.kind]||key;else if(e.kind==='mint')key=motionArt.mint[0];
 }else if(state==='attack'){
  if(e.state==='hop'){sx=.95;sy=1.12;key=motionArt.hopper[1];angle=dirX*.08;}
  else if(e.state==='dash'||e.state==='ice-slide'){
   sx=1.17;sy=.89;angle=Math.sign(dirX)*.15;trail=1;key=eliteMotion[e.kind]||(e.kind==='ice-skater'?motionArt['ice-skater'][1]:key);
  }else{const pulse=Math.sin(clamp(age/.52,0,1)*Math.PI);sx=1+.11*pulse;sy=1+.16*pulse;lift=3*pulse;angle=wave*.035;trail=.25*pulse;if(e.kind==='spitter'||e.kind==='sporeling'||e.kind==='ice-wisp'){const f=clamp(age/.5,0,1);sx=1+.18*Math.sin(f*Math.PI);sy=1-.13*Math.sin(f*Math.PI);lift=5*pulse;trail=.1*pulse;}}
 }else if(state==='recover'){const f=1-clamp(age/.35,0,1);sx=1+.14*f;sy=1-.13*f;lift=-e.r*.06*f;}
 else if(state==='hit'){const contact=contactPose(e,t,reduced),hit=contact.strength;sx=1+contact.squash*hit;sy=1-contact.squash*.9*hit;angle=dirX*.10*hit;flash=true;}
 else if(state==='guard'){sx=1.04;sy=1.035;lift=0;}
 else if(state==='transform'){
  transform=clamp((e.phaseGateUntil-t)/1.45,0,1);
  const pulse=Math.sin(transform*Math.PI);sx=1+.12*pulse;sy=1+.09*pulse;lift=4*pulse;angle=0;
 }
 if(state==='frozen'){sx=1;sy=1;angle=0;lift=0;}
 if(reduced){
  // Reduced motion still shows discrete state/phase artwork and a purposeful
  // compressed warning/attack pose, but removes continual rocking and bouncing.
  if(state==='idle'||state==='move'){sx=1;sy=1;angle=0;lift=0;key=bossPhaseForm(e,g)||baseKey(e,g);}
  else{angle*=.4;lift*=.4;sx=1+(sx-1)*.6;sy=1+(sy-1)*.6;}trail*=.5;
 }
 const timeline=boss&&state!=='transform'?bossCastTimeline(e,g):null,bossMotion=bossAttackBody(e,g,timeline,dirX,reduced);
 let bossAttack=null,offsetX=0;
 if(bossMotion){
  ({sx,sy,lift,angle,offsetX}=bossMotion);trail=0;
  const priorRelease=timeline.state==='recover'&&timeline.progress<.24;
  const attackArt=bossAttackTexture(e,g,baseForm,priorRelease?'attack':timeline.state);
  if(attackArt){key=attackArt;sx=1+(sx-1)*.40;sy=1+(sy-1)*.40;angle*=.58;}
  bossAttack={...bossMotion,timeline};if(e.phaseGateUntil>t&&phase>1)transform=clamp((e.phaseGateUntil-t)/1.45,0,1);
 }
 const authored=authoredEnemyPose(e,g,record,state,reduced);
 const contact=contactPose(e,t,reduced),hit=contact.strength*(state==='hit'?1:state==='transform'||state==='frozen'?0:.24),d=Math.hypot(finite(e.impactX),finite(e.impactY))||1;
 const faceFlip=(type==='ice'&&(e.kind==='ice-skater'||e.kind==='ice-elite'))?dirX>.09:(!boss&&['peach','hopper','mush-elite','elite'].includes(e.kind)?facing:false);
 const phaseScale=boss&&phase>1?1+(phase-1)*.055:1;
 const color=type==='coral'?0x9bf1dd:type==='ice'?0xb4edff:type==='mush'?0xffd788:0xffd58e;
 return {key,baseForm,authored,bossAttack,state,type,sx:clamp(sx,.72,1.35),sy:clamp(sy,.72,1.35),lift,angle,flip:faceFlip,flash,trail,transform,color,phase,
  x:e.x+offsetX+hit*finite(e.impactX)/d*contact.recoil,y:e.y-lift-finite(e.air)+hit*finite(e.impactY)/d*contact.recoil,size:e.r*2.45*phaseScale};
}
/** Depth belongs to the visible battlefield, never absolute world Y. In open
 * fields sprites stay above floor/scenery/shadows and retain front/back order
 * as the camera crosses the origin or recycles a pooled image. */
export function enemyRenderDepth(g,e){
 if(e.kind==='boss')return 9;
 if(!g.world)return Math.min(9,Math.round(e.y/82));
 const r=worldView(g);
 return 2+6.8*clamp((e.y-r.y)/r.height,0,1);
}
/** A remote caster can already be outside the body render fringe while its
 * telegraph still intersects the viewport. Use the actual target/line, not
 * merely the caster position, so the real hit remains readable. */
export function enemyCueVisible(g,e){
 if(visibleWorld(g,e,120))return true;
 if(e.state==='hop-windup')return visibleWorld(g,{x:e.tx,y:e.ty},42);
 if(e.state!=='ice-windup'&&e.state!=='windup')return false;
 const n=['elite','mush-elite'].includes(e.kind)?118:96;
 const tx=e.state==='ice-windup'?e.tx:e.x+e.dx*n,ty=e.state==='ice-windup'?e.ty:e.y+e.dy*n;
 const v=worldView(g),pad=12;
 return Math.max(e.x,tx)>=v.x-pad&&Math.min(e.x,tx)<=v.x+v.width+pad&&Math.max(e.y,ty)>=v.y-pad&&Math.min(e.y,ty)<=v.y+v.height+pad;
}
const memories=new WeakMap();
function memory(scene,g){
 let m=memories.get(scene);
 if(!m||m.runId!==g.runId||g.t<m.time-.001){m={runId:g.runId,time:g.t,records:new Map(),ghosts:new Map()};memories.set(scene,m);}
 m.time=g.t;return m;
}
export function resetEnemyMotion(scene){memories.delete(scene);}
function drawTrail(shadow,e,pose,record){
 if(!shadow||pose.trail<=0)return;
 const vx=Math.abs(record.directionX||0)+Math.abs(record.directionY||0)>.05?record.directionX:e.dx||0;
 const vy=Math.abs(record.directionX||0)+Math.abs(record.directionY||0)>.05?record.directionY:e.dy||0;
 const len=Math.hypot(vx,vy)||1,x=vx/len,y=vy/len, strength=pose.trail;
 for(let i=0;i<3;i++){
  const side=(i-1)*e.r*.27, tail=e.r*(.4+.4*i)*strength;
  const ax=e.x-y*side,ay=e.y+e.r*.25+x*side;
  shadow.lineStyle(Math.max(1,3-i*.4),pose.color,.46*strength).lineBetween(ax,ay,ax-x*tail,ay-y*tail);
 }
}
/** For one live enemy per frame. Pass scene.imageFor and scene.sized-compatible
 * BubbleScene; does not touch warning graphics or threat state. */
export function drawEnemyMotion(scene,g,e,shadow,{reduced=false}={}){
 const m=memory(scene,g),prior=m.records.get(e.id),dt=prior?g.t-prior.time:0;
 const distance=prior&&dt>0?Math.hypot(e.x-prior.x,e.y-prior.y):0;
 const dir=distance>.01?[ (e.x-prior.x)/distance,(e.y-prior.y)/distance ]:[finite(prior?.directionX),finite(prior?.directionY)];
 const record={x:e.x,y:e.y,time:g.t,state:e.state,phase:e.bossPhase,attack:e.attack,
  moving:dt>0?distance/dt>3:prior?.moving??true,directionX:dir[0],directionY:dir[1],
  stateSince:prior&&prior.state===e.state?prior.stateSince:g.t,
  attackAt:prior&&prior.attack===e.attack?prior.attackAt:g.t};
 record.stateAge=clamp(g.t-record.stateSince,0,10);record.attackAge=record.attack?g.t-record.attackAt:10;
 const pose=enemyMotionPose(e,g,record,reduced);
 const authored=pose.authored,frame=authored&&enemyAuthoredFrame(scene.textures,authored.key,authored.frame);
 const key=frame?authored.key:scene.textures.exists(pose.key)?pose.key:scene.textures.exists(pose.baseForm)?pose.baseForm:baseKey(e,g);
 const img=scene.imageFor('enemy',e.id,key,frame||undefined);
 // Real pose drawings replace exaggerated whole-sprite distortions. Preserve
 // model position, body depth, hit impulse and stage-specific phase art.
 if(frame){const weight=pose.state==='hit'?.72:.16;pose.sx=1+(pose.sx-1)*weight;pose.sy=1+(pose.sy-1)*weight;pose.angle*=pose.state==='hit'?.65:.20;pose.size*=authored.scale;}
 // Reset each frame because the pool reuses scaled, tinted sprites.
 scene.sized(img,pose.size,pose.size);
 img.setDisplaySize(img.displayWidth*pose.sx,img.displayHeight*pose.sy)
  .setPosition(pose.x,pose.y).setDepth(enemyRenderDepth(g,e))
  .setRotation(pose.angle).setFlipX(pose.flip).setAlpha(1);
 if(e.frozen>0)img.setTint(0xa3e6ff);else if(e.impact>.105||e.flash>.135)img.setTint(contactPose(e,g.t,reduced).flash);else if(e.slow>0)img.setTint(0xc3eefd);else img.clearTint();
 if(shadow){
  const airborne=(finite(e.air)+Math.max(0,pose.lift))/Math.max(1,e.r*2);
  // Keep ice/coral silhouettes distinct on their very light painted floors.
  // Two restrained ground-level layers, never a glowing hazard circle.
  const cool=g.stage?.chapter>=3,shade=cool?0x3d506d:0x608454,alpha=clamp((cool?.28:.18)-airborne*.12,.06,.28);
  shadow.fillStyle(shade,alpha*.45).fillEllipse(e.x,e.y+e.r*.67,e.r*2.08*(1-airborne*.3),e.r*.68);
  shadow.fillStyle(shade,alpha*.74).fillEllipse(e.x,e.y+e.r*.65,e.r*1.78*(1-airborne*.3),e.r*.46);
  drawTrail(shadow,e,pose,record);
  drawBossAttackAccents(shadow,e,pose,reduced);
  if(pose.transform>0){ // a few diamonds close to the body: not a hazard ring
   const k=reduced?4:8,a=Math.sin(pose.transform*Math.PI)*.85;
   for(let i=0;i<k;i++){const q=i*TAU/k+pose.transform*1.2,x=e.x+Math.cos(q)*e.r*1.25,y=e.y+Math.sin(q)*e.r*1.05,r=3+4*a;shadow.fillStyle(i%2?pose.color:0xffffff,a).fillTriangle(x-r,y,x,y-r*2,x+r,y).fillTriangle(x-r,y,x,y+r*2,x+r,y);}
  }
 }
 m.records.set(e.id,{...record,enemy:e,pose,key,frame:frame||undefined});return pose;
}
/** Capture the short rescue/dissolve after the model has removed an enemy.
 * This is a visual ghost in the sprite pool; never a live collision target. Call
 * immediately before scene.prune('enemy', seen). */
export function finishEnemyMotionFrame(scene,g,seen,{reduced=false,visualAge=0}={}){
 const m=memory(scene,g);
 for(const [id,rec] of m.records){
  if(seen.has(id))continue;
  m.records.delete(id);
  const e=rec.enemy;
  if(g.t-rec.time>.45||!e||(Array.isArray(g.enemies)&&e.hp>0)||!g.effects?.some(f=> (f.type==='rescue'||f.type==='elite-reward'||f.type==='boss-reward')&&Math.hypot(f.x-rec.x,f.y-rec.y)<e.r+14))continue;
  if(m.ghosts.size>=24)m.ghosts.delete(m.ghosts.keys().next().value);
  m.ghosts.set(id,{key:rec.key,frame:rec.frame,pose:rec.pose,x:rec.x,y:rec.y,born:g.t,visualBorn:visualAge,boss:e.kind==='boss',elite:eliteKinds.has(e.kind)});
 }
 for(const [id,d] of m.ghosts){
  const f=clamp((g.t-d.born+Math.max(0,visualAge-d.visualBorn))/(reduced?.2:d.boss?.72:d.elite?.48:.36),0,1);
  if(f>=1){m.ghosts.delete(id);continue;}
  const k='enemy-ghost-'+id;seen.add(k);
  const ghost=scene.imageFor('enemy',k,d.key,d.frame),s=d.pose.size*(1+.13*Math.sin(f*Math.PI))*(1-Math.pow(f,1.7)*.8);
  scene.sized(ghost,s,s);
  ghost.setPosition(d.x,d.y-f*(reduced?4:15)).setDepth(10).setFlipX(d.pose.flip).setRotation(0)
   .setAlpha((1-f)*.76).setTint(0xffe4b0);
 }
}
