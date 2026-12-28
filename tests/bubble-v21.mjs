import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {CHAPTERS,ISLANDS,STAGE,unlockedStage,chapterCleared,nextStage,BESTIARY} from '../dist/bubble-chapters.mjs';
import {normalizeProfile,finishRun,readProfile,saveProfile} from '../dist/bubble-progress.mjs';
import {beginExpedition,pickPath,expeditionSnapshot} from '../dist/bubble-expedition.mjs';
import {createGame,advance,addEnemy,DT,resizeField} from '../dist/bubble-model.mjs';
import {frostArmor,winterKind,winterMotion,chillPlayer,winterProps} from '../dist/bubble-winter.mjs';import {bossDamage} from '../dist/bubble-mushrooms.mjs';
const firstTwo=['1-1','1-2','1-3','2-1','2-2','2-3'],q=(stageId='3-1')=>{const g=createGame(30,false,{stageId});g.nextSpawn=g.nextShot=g.nextEvent=Infinity;return g;};
const tick=(g,n,input={})=>{for(let i=0;i<n&&g.status==='play';i++)advance(g,input,DT)};
test('twelve stages and four islands; v20 all-cleared migration preserves research, stars, weapon and route',()=>{
 const raw={schema:20,stageClears:firstTwo,stage:'2-3',stars:342,research:['bounce'],technique:'bounce',unlocked:{hero:['cat'],bubble:['crystal']},selected:{hero:'cat',bubble:'crystal'},expedition:{id:'r-v20',island:1,status:'active',history:[],leg:0,path:'wild',boon:null},expeditions:{wins:2,trips:3,wildWins:4}};
 const p=normalizeProfile(raw);assert.equal(CHAPTERS.length,12);assert.equal(ISLANDS.length,4);assert.equal(p.stage,'3-1');assert.equal(p.stars,342);assert.equal(p.technique,'bounce');assert.equal(p.selected.hero,'cat');assert.equal(p.selected.bubble,'crystal');assert.equal(p.expedition.id,'r-v20');assert.equal(p.expeditions.wins,2);assert.ok(unlockedStage(p.stageClears,'3-1'));assert.ok(!unlockedStage(p.stageClears,'3-2'));assert.equal(normalizeProfile({...raw,stage:'2-2'}).stage,'2-2');
 let r=p;for(const stageId of ['3-1','3-2','3-3']){const g=createGame(100+stageId.charCodeAt(2),false,{stageId});g.status='won';g.bossCleared=true;const done=finishRun(r,g);assert.ok(done.firstClear);r=done.profile;}assert.ok(chapterCleared(r.stageClears,3));assert.equal(r.stageClears.length,9);assert.ok(r.challenges.includes('iceKing'));assert.equal(nextStage(r.stageClears),'4-1');r.expedition=null;assert.ok(beginExpedition(r,3,'ice-trip'));assert.ok(pickPath(r,'wild'));assert.equal(expeditionSnapshot(r).stageId,'3-1');
});
test('ice patch has real inertia and dash remains responsive; resize preserves terrain positions',()=>{
 const g=q();const o=g.props.find(x=>x.kind==='rink');g.player.x=o.x;g.player.y=o.y;for(let i=0;i<10;i++)winterMotion(g,1,0,DT);const [x,y]=winterMotion(g,0,1,DT);assert.ok(x>.5&&y<.2);assert.ok(g.stats.rinks===1);g.player.dash=.1;assert.deepEqual(winterMotion(g,0,-1,DT),[0,-1]);const h=g.height,oy=o.y;resizeField(g,800);assert.ok(Math.abs(o.y-oy*800/h)<.01);
});
test('ice armor blocks two hits, giant breaks both layers at once, ordinary damage is not permanently resisted',()=>{
 const g=q('3-2'),e=addEnemy(g,90,90,'ice-armor');const hp=e.hp;const emit=()=>{};assert.ok(frostArmor(g,e,emit,1));assert.equal(e.hp,hp);assert.equal(e.iceArmor,1);assert.ok(frostArmor(g,e,emit,1));assert.equal(e.iceArmor,0);assert.equal(g.stats.armorBreaks,1);assert.equal(frostArmor(g,e,emit,1),false);const a=addEnemy(g,120,100,'ice-armor');assert.ok(frostArmor(g,a,emit,2));assert.equal(a.iceArmor,0);
 // Integration: actual projectile on armored foe leaves health untouched.
 const b=addEnemy(g,200,100,'ice-armor');const bhp=b.hp;g.bubbles.push({id:99,x:b.x,y:b.y,vx:0,vy:0,r:5,life:.5,bounces:0,hit:[],damage:1,kind:'normal',gen:0,canSplit:false,canChain:false,pierce:0,dead:false});advance(g);assert.equal(b.hp,bhp);assert.equal(b.iceArmor,1);
});
test('skater winds up then glides in a locked direction; frost caster telegraph causes chill only on hit',()=>{
 const g=q(),e=addEnemy(g,g.player.x-110,g.player.y,'ice-skater');e.timer=0;advance(g);assert.equal(e.state,'ice-windup');const [tx,ty]=[e.tx,e.ty];tick(g,43,{y:1});assert.equal(e.tx,tx);assert.equal(e.ty,ty);assert.ok(['ice-slide','ice-windup'].includes(e.state));assert.ok(g.stats.skates>=1);
 const h=q('3-2'),w=addEnemy(h,h.player.x-130,h.player.y,'ice-wisp');w.timer=0;advance(h);assert.ok(h.hazards.some(z=>z.kind==='freeze'));tick(h,75);assert.ok(h.stats.chills>=1);assert.ok(h.player.chill>0);assert.ok(h.player.hp<5);
});
test('campfire removes chill and restores one heart once; treasure and terrain absent from practice',()=>{
 const g=q('3-2'),o=g.props.find(x=>x.kind==='campfire');g.player.x=o.x;g.player.y=o.y;g.player.hp=3;chillPlayer(g,()=>{});tick(g,41);assert.equal(g.player.hp,4);assert.equal(g.player.chill,0);assert.equal(g.stats.campfires,1);tick(g,41);assert.equal(g.player.hp,4);assert.ok(o.used);assert.deepEqual(createGame(2,true,{stageId:'3-2'}).props,[]);
});
test('three ice bosses use different telegraphs, summon mechanics and gated phases',()=>{
 for(const id of ['3-1','3-2','3-3']){const g=q(id),e=addEnemy(g,200,90,'boss');e.timer=0;g.bossSpawned=true;g.bossId=e.id;advance(g);assert.ok(g.hazards.filter(h=>h.kind==='freeze').length>=4);assert.equal(g.stats.bossAttacks,1);if(id==='3-2')assert.ok(g.stats.bossSummons>0);bossDamage(g,e,99999);assert.ok(e.hp>0);advance(g);assert.equal(e.bossPhase,2);assert.equal(g.stats.bossPhase,2);assert.equal(bossDamage(g,e,100),false);tick(g,90,{y:1});if(id==='3-3'){bossDamage(g,e,99999);advance(g);assert.equal(e.bossPhase,3);}}
});
test('winter enemy and terrain assets available',()=>{for(const id of ['ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','ice-owl','ice-queen','ice-dragon','ice-forest','ice-cave','ice-palace','prop-rink','prop-campfire','prop-snow','prop-frostchest'])assert.ok(fs.existsSync('dist/bubble-assets/'+id+'.webp'),id);assert.equal(winterKind(q(),.4),'ice-skater');assert.ok(BESTIARY['boss-3-3']);});

import {playRoute} from './helpers/route-sim.mjs';
test('winter campaign: five weapons in three zones clear with deliberate play, idle loses; all bosses reach advertised phases',()=>{
 for(const stageId of ['3-1','3-2','3-3'])for(const bubble of ['star','crystal','giant','ice','rainbow']){
  const g=playRoute({stageId,bubble,path:null});assert.equal(g.status,'won',stageId+' '+bubble);assert.equal(g.stats.bossPhase,STAGE(stageId).bossPhases);assert.ok(g.bossCleared);
  if(stageId!=='3-1')assert.ok(g.stats.armorBreaks>0);
 }
 for(const bubble of ['star','crystal','giant','ice','rainbow'])assert.equal(playRoute({stageId:'3-1',bubble,path:null,active:false}).status,'lost');
});
test('winter expedition paths can finish all 3 nodes with the three existing professions',()=>{
 for(const leg of [1,2,3])for(const path of ['calm','wild']){const stageId='3-'+leg,bubble=['star','rainbow','ice'][leg-1],hero=['hero','bear','cat'][leg-1];const g=playRoute({stageId,bubble,hero,path,boon:leg===1?null:'shield'});assert.equal(g.status,'won',stageId+' '+path);assert.equal(g.stats.bossPhase,STAGE(stageId).bossPhases);}
});
