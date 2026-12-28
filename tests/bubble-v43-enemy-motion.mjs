import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {enemyMotionAssets,ENEMY_MOTION_ART,bossPhaseForm,enemyMotionState,enemyMotionPose,drawEnemyMotion,finishEnemyMotionFrame,resetEnemyMotion} from '../web/bubble-enemy-motion.mjs';
const enemy=(kind='mint',extra={})=>({kind,id:1,x:100,y:200,r:20,hp:5,max:5,phase:.7,state:'chase',timer:1,bossPhase:1,attack:0,impact:0,air:0,dx:0,dy:0, ...extra});
const game=(g={})=>({runId:'run1',t:1,stage:{bossArt:'mush-monarch'},effects:[],...g});
test('phase art follows real phase states and not HP guess',()=>{
 let e=enemy('boss',{bossPhase:1,hp:1});
 assert.equal(bossPhaseForm(e,game()),null);
 assert.equal(bossPhaseForm({...e,bossPhase:2},game()),'enemy-form-mush-monarch-2');
 assert.equal(bossPhaseForm({...e,bossPhase:3},game()),'enemy-form-mush-monarch-3');
 assert.equal(bossPhaseForm({...e,bossPhase:1,state:'guard'},game({stage:{bossArt:'angry-boss-star'}})),'enemy-form-star-guard');
 assert.equal(bossPhaseForm(enemy('elite',{bossPhase:3}),game()),null);
});
test('every actual phased boss has the exact stage art and third forms only where used',()=>{
 for (const [id,key,count] of [['2-1','mush-captain',2],['2-2','mush-witch',2],['2-3','mush-monarch',3],['3-1','ice-owl',2],['3-2','ice-queen',2],['3-3','ice-dragon',3]]){
  const art=enemyMotionAssets(id),g=game({stage:{bossArt:key}});
  for(let n=2;n<=count;n++){
   const phase=bossPhaseForm(enemy('boss',{bossPhase:n}),g);
   assert.ok(art.includes(phase));assert.ok(ENEMY_MOTION_ART.includes(phase));
  }
  if(count===2)assert.ok(!art.includes('enemy-form-'+key+'-3'));
 }
 assert.ok(enemyMotionAssets('1-3').includes('enemy-form-star-guard'));
 assert.ok(!enemyMotionAssets('1-3',true).includes('enemy-form-star-guard'));
});
test('normal enemies actually change pose: mint compression, mushroom jump, ice skid',()=>{
 const g=game(),mint=enemyMotionPose(enemy('mint'),g);
 assert.notEqual(mint.sx,mint.sy);assert.match(mint.key,/enemy-motion-mint-/);
 const jump=enemyMotionPose(enemy('hopper',{state:'hop',air:29}),g);
 assert.equal(jump.key,'enemy-motion-hopper-jump');assert.equal(jump.state,'attack');assert.equal(jump.y,171);
 const ice=enemyMotionPose(enemy('ice-skater',{state:'ice-slide',dx:1}),g);
 assert.equal(ice.key,'enemy-motion-skater-slide');assert.ok(ice.trail>.8);assert.notEqual(ice.angle,0);
});
test('charge and recovery distinguish elites while freeze suppresses walk animation',()=>{
 const g=game(),windup=enemyMotionPose(enemy('elite',{state:'windup',timer:.15,dx:1}),g),dash=enemyMotionPose(enemy('elite',{state:'dash',dx:1}),g);
 assert.equal(windup.state,'windup');assert.equal(windup.key,'enemy-motion-elite-dash');assert.ok(windup.sy<1);
 assert.equal(dash.state,'attack');assert.ok(dash.trail>=1);assert.equal(dash.key,windup.key);
 assert.equal(enemyMotionState(enemy('elite',{state:'recover'}),g),'recover');
 const frozen=enemyMotionPose(enemy('mint',{frozen:1}),g);assert.equal(frozen.state,'frozen');assert.equal(frozen.angle,0);assert.equal(frozen.sx,1);
});
test('real phase gate provides a discrete boss replacement and bounded animation; never modifies model',()=>{
 const e=enemy('boss',{bossPhase:2,phaseGateUntil:2.1,r:45}),g=game();
 const snapshot=JSON.stringify(e),p=enemyMotionPose(e,g,{},false),quiet=enemyMotionPose(e,g,{},true);
 assert.equal(p.key,'enemy-form-mush-monarch-2');assert.equal(p.state,'transform');assert.ok(p.transform>0);assert.ok(p.size>e.r*2.45);
 assert.ok(quiet.lift<=p.lift);assert.equal(snapshot,JSON.stringify(e));
 const low=enemyMotionPose(enemy('mint'),g,{},true);assert.equal(low.key,'angry-mint');assert.equal(low.sx,1);assert.equal(low.lift,0);
});
test('actual damage flashes and recoils without becoming a game coordinate mutation',()=>{
 const e=enemy('mint',{impact:.15,impactX:9,impactY:0}),p=enemyMotionPose(e,game());
 assert.equal(p.state,'hit');assert.equal(p.flash,true);assert.equal(e.x,100);assert.equal(p.x,105);
});
class Img{
 constructor(key){this.key=key;this.displayWidth=10;this.displayHeight=10}
 setDisplaySize(w,h){this.displayWidth=w;this.displayHeight=h;return this}
 setPosition(x,y){this.x=x;this.y=y;return this}
 setDepth(){return this}setRotation(){return this}setFlipX(){return this}setAlpha(x){this.alpha=x;return this}
 setTint(){return this}setTintFill(){return this}clearTint(){return this}
}
function scene(){return {imgs:new Map(),textures:{exists:()=>true},imageFor(group,id,k){let i=this.imgs.get(id)||new Img(k);i.key=k;this.imgs.set(id,i);return i},sized(img,w,h){img.setDisplaySize(w,h);return img}};}
test('render-only rescue ghost is brief, bounded and reset between runs',()=>{
 const s=scene(),g=game(),e=enemy('mint');drawEnemyMotion(s,g,e,null);
 const seen=new Set();finishEnemyMotionFrame(s,game({t:1.01,effects:[{type:'rescue',x:100,y:200}]}),seen);
 assert.ok(seen.has('enemy-ghost-1'));assert.ok(s.imgs.get('enemy-ghost-1').alpha<=.76);
 const later=new Set();finishEnemyMotionFrame(s,game({t:1.4,effects:[]}),later);assert.equal(later.size,0);
 resetEnemyMotion(s);const other=new Set();finishEnemyMotionFrame(s,game({runId:'run2',t:0}),other);assert.equal(other.size,0);
});
test('all motion assets are self-hosted WebP cutouts',()=>{
 for(const id of ENEMY_MOTION_ART){const f=new URL('../web/bubble-assets/'+id+'.webp',import.meta.url);const b=fs.readFileSync(f);assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<120000,id)}
});
