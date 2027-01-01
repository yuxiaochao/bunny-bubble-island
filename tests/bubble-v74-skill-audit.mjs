import assert from 'node:assert/strict';
import test from 'node:test';
import {CARDS,BRANCHES,RECIPES,createGame,advance,choose,addEnemy,campaignOffers,chestChoices} from '../dist/bubble-model.mjs';
import {WEAPONS,weaponRecipe,weaponCadence} from '../dist/bubble-weapons.mjs';
import {normalizeProfile,finishRun} from '../dist/bubble-progress.mjs';
import {enqueueEffect,renderEffects,majorEffect} from '../dist/bubble-controls.mjs';
import {battleRenderEffects} from '../dist/bubble-v64-render-budget.mjs';
import {makeTrainingGame,openTraining,changeTraining,advanceTraining,trainingMetrics} from '../dist/bubble-training.mjs';
let results=[];const check=(id,detail,fn)=>{try{const value=fn();results.push({id,detail,result:'PASS',value});}catch(e){results.push({id,detail,result:'FAIL',value:e.message});}};
const q=(weapon='star',hero='hero')=>{let g=createGame(123,false,{stageId:'1-1',bubble:weapon,hero,unlockedMagic:['first','branchMaster','legendMaster']});g.props=[];g.nextSpawn=g.nextShot=g.nextEvent=g.nextWave=Infinity;g.eliteSchedule=[];return g};
const take=(g,id)=>{g.status='choice';g.choiceKind='rare';g.choices=[id];assert.ok(choose(g,id),'cannot select '+id);return g};
const skills=(g,...ids)=>ids.reduce((a,k)=>take(a,k),g);
const branch=(g,id)=>skills(g,BRANCHES[id].parent,BRANCHES[id].parent,id);
function dummy(g,dx,dy=0,hp=100){const e=addEnemy(g,g.player.x+dx,g.player.y+dy,'plum');e.trainingDummy=true;e.speed=0;e.hp=e.max=hp;return e;}
const step=(g,n=1,input={})=>{for(let i=0;i<n;i++){assert.equal(g.status,'play');advance(g,input);}};
const launch=(g,dx=100,dy=0,hp=100)=>{const e=dummy(g,dx,dy,hp);g.nextShot=0;step(g);g.auditCadence=g.nextShot-g.t;g.nextShot=Infinity;return e;};
const inject=(g,e,kind='normal',gen=0,options={})=>{g.bubbles.push({id:g.id++,x:e.x,y:e.y,vx:265,vy:0,r:8,life:1,hit:[],bounces:0,kind,gen,damage:1,canSplit:true,canChain:true,pierce:0,dead:false,...options});step(g);};
const eq=(a,b)=>assert.equal(a,b);const gt=(a,b)=>assert.ok(a>b,`${a} <= ${b}`);const near=(a,b,d=.017)=>assert.ok(Math.abs(a-b)<d,`${a} != ${b}`);
// Every card is independently exercised through real choose/advance calls, not just text or art.
check('twin','shot count rank 1/2',()=>{const g=skills(q(),'twin','twin');launch(g);eq(g.bubbles.length,3);return 3});
check('bounce','rebounds on wall then hits other enemy',()=>{const g=skills(q(),'bounce');const a=launch(g,50),b=dummy(g,90,45);step(g,28);gt(g.stats.bounces,0);gt(100-b.hp,0);return [a.hp,b.hp,g.stats.bounces]});
check('split','on-impact child projectile count and actual second target hit',()=>{const g=skills(q(),'split');const a=dummy(g,40),b=dummy(g,80,25);inject(g,a);eq(g.bubbles.filter(x=>x.kind==='small').length,2);step(g,24);gt(100-b.hp,0);return b.hp});
check('rainbow','kill triggers 3 children that damage another target',()=>{const g=skills(q(),'rainbow'),a=dummy(g,40,0,1),b=dummy(g,100,25);inject(g,a);eq(g.bubbles.filter(x=>x.kind==='rainbow').length,3);step(g,30);gt(100-b.hp,0);return [g.stats.chains,b.hp]});
check('frost','slow neighboring enemy on hit',()=>{const g=skills(q(),'frost'),a=dummy(g,70),b=dummy(g,100,25);inject(g,a);gt(b.slow,2.4);return b.slow});
check('magnet','draws stars outside baseline pickup radius rank 1',()=>{const a=q(),b=skills(q(),'magnet');for(const g of [a,b])g.stars.push({id:1,x:g.player.x+120,y:g.player.y,age:0,value:1});step(a);step(b);gt(a.stars[0].x,b.stars[0].x);return [a.stars[0].x,b.stars[0].x]});
check('quick','real fire cadence shorter',()=>{const a=q(),b=skills(q(),'quick');for(const g of [a,b]){dummy(g,100);g.nextShot=0;step(g)}gt(a.nextShot,b.nextShot);return [a.nextShot-a.t,b.nextShot-b.t]});
check('heart','heal and max health increase',()=>{const g=q();g.player.hp=1;const h=g.player.maxHP;take(g,'heart');eq(g.player.hp,3);eq(g.player.maxHP,h+1);return [g.player.hp,g.player.maxHP]});
check('wide','hit radius increased',()=>{const a=q(),b=skills(q(),'wide');launch(a);launch(b);gt(b.bubbles[0].r,a.bubbles[0].r);return [a.bubbles[0].r,b.bubbles[0].r]});
check('pierce','second target damaged with star weapon',()=>{const g=skills(q(),'pierce'),a=launch(g,40),b=dummy(g,95);step(g,30);gt(100-a.hp,0);gt(100-b.hp,0);return [a.hp,b.hp]});
check('super','rainbow echo adds one actual projectile',()=>{const g=skills(q(),'rainbow','super'),a=dummy(g,55,0,1);inject(g,a);eq(g.bubbles.filter(b=>b.kind==='rainbow').length,4);return 4});
check('guard','blocks real contact, restores after 18s',()=>{const g=skills(q(),'guard'),h=g.player.hp;g.player.cardGrace=0;const a=addEnemy(g,g.player.x,g.player.y,'mint');step(g);eq(g.player.hp,h);eq(g.player.guard,0);g.enemies=[];g.t=18;step(g);eq(g.player.guard,1);return 'blocked and recharged'});
check('orbit','direct AoE damage and real orbit projectiles',()=>{const g=skills(q(),'orbit'),a=dummy(g,44),b=dummy(g,-44);step(g);eq(a.hp,99);eq(b.hp,99);eq(g.bubbles.length,4);return [a.hp,b.hp,g.bubbles.length]});
check('rainstorm','cluster targeting, actual damage and cooldown, no shot',()=>{const g=skills(q(),'rainstorm'),a=[dummy(g,-70),dummy(g,-110,25),dummy(g,-120,-25)],b=dummy(g,150),far=dummy(g,0,-260);step(g);assert.deepEqual(a.map(e=>e.hp),[98,98,98]);eq(b.hp,100);eq(far.hp,100);near(g.nextActive-g.t,3.05);return [a.map(e=>e.hp),g.nextActive-g.t]});
check('trail','requires moving; leaves real damaging slowing trail',()=>{const g=skills(q(),'trail'),e=dummy(g,30,20);step(g,10);eq(g.trails.length,0);step(g,25,{x:1});gt(g.trails.length,0);gt(100-e.hp,0);gt(e.slow,0);return [e.hp,e.slow]});
check('comet','actual projectile hits remote target',()=>{const g=skills(q(),'comet'),a=dummy(g,0,-230),b=dummy(g,0,130);step(g);eq(g.bubbles.length,2);step(g,45);gt(100-a.hp,0);gt(100-b.hp,0);return [a.hp,b.hp]});
check('starluck','10 picked stars heal one heart',()=>{const g=skills(q(),'starluck');g.player.hp=1;for(let i=0;i<10;i++)g.stars.push({id:i+100,x:g.player.x,y:g.player.y,value:1,age:0});step(g);eq(g.player.hp,2);return [g.xp,g.player.hp]});
check('dashburst','dash spawns and hits with six extra bubbles',()=>{const g=skills(q(),'dashburst'),e=dummy(g,40);step(g,1,{dash:true,x:1});eq(g.bubbles.length,6);step(g,15);gt(100-e.hp,0);return e.hp});
check('heal','recover two hearts',()=>{const g=q();g.player.hp=1;take(g,'heal');eq(g.player.hp,3);return 3});
check('pulse','all live enemies take real damage',()=>{const g=q(),a=dummy(g,100),b=dummy(g,0,-270);take(g,'pulse');eq(a.hp,99);eq(b.hp,99);return [a.hp,b.hp]});
check('shieldGift','blocks next contact',()=>{const g=skills(q(),'shieldGift'),h=g.player.hp;g.player.cardGrace=0;addEnemy(g,g.player.x,g.player.y,'mint');step(g);eq(g.player.hp,h);eq(g.player.guard,0);return h});
check('surgeGift','10s attack interval 22% shorter, no stacking',()=>{const g=skills(q(),'surgeGift','surgeGift');dummy(g,100);g.nextShot=0;step(g);near(g.nextShot-g.t,.69*.78);eq(g.surgeUntil,10);g.t=11;g.nextShot=0;step(g);near(g.nextShot-g.t,.69);return '0.5382s vs 0.69s'});
check('windGift','cooldown reset and actual move faster',()=>{const a=q(),b=q();b.player.dashCD=4;take(b,'windGift');eq(b.player.dashCD,0);step(a,15,{x:1});step(b,15,{x:1});gt(b.player.x,a.player.x);return [a.player.x,b.player.x]});
check('chestTempo','three stacks cap, real fire cadence',()=>{const g=skills(q(),'chestTempo','chestTempo','chestTempo','chestTempo');eq(g.chestTempo,3);dummy(g,100);g.nextShot=0;step(g);near(g.nextShot-g.t,.69*.85);return g.nextShot-g.t});
check('chestGear','valid elite reward gives previewed extra unique item at settlement',()=>{const p=normalizeProfile(null),g=q();g.hasMoved=true;g.stats.elites=1;g.t=45;assert.ok(chestChoices(g,true).includes('chestGear'));take(g,'chestGear');g.status='lost';const r=finishRun(p,g);const items=r.profile.equipment.owned;eq(items.length,2);assert.ok(items.includes(g.rewardGearPreview));return items});
check('branch-pinball','two extra bounces compared to other branch',()=>{const a=branch(q(),'branch-pinball'),b=branch(q(),'branch-shock');launch(a);launch(b);eq(a.bubbles[0].bounces-b.bubbles[0].bounces,2);return [a.bubbles[0].bounces,b.bubbles[0].bounces]});
check('branch-shock','rebound emits 5 real secondary projectiles',()=>{const g=branch(q(),'branch-shock'),b=dummy(g,145,50),a=launch(g,70);step(g,12);eq(g.bubbles.filter(x=>x.kind==='small').length,5);return 5});
check('branch-seek','separate child aim and damage on different targets',()=>{const g=branch(q(),'branch-seek'),a=dummy(g,40),b=dummy(g,100,60),c=dummy(g,100,-60),d=dummy(g,130);inject(g,a);eq(g.bubbles.length,3);step(g,45);assert.ok([b,c,d].every(e=>e.hp<100));return [b.hp,c.hp,d.hp]});
check('branch-burst','five child shots',()=>{const g=branch(q(),'branch-burst'),a=dummy(g,40);inject(g,a);eq(g.bubbles.length,5);return 5});
check('branch-freeze','delayed extra damage',()=>{const g=branch(q(),'branch-freeze'),a=dummy(g,50),b=dummy(g,85,20);inject(g,a);gt(b.freezeAt,g.t);step(g,52);eq(b.hp,99);return b.hp});
check('branch-blizzard','actual wider slow field',()=>{const a=branch(q(),'branch-freeze'),b=branch(q(),'branch-blizzard');const vals=[];for(const g of [a,b]){const x=dummy(g,70),y=dummy(g,145);inject(g,x);vals.push(y.slow)}eq(vals[0],0);gt(vals[1],0);return vals});
check('branch-focus','four narrow piercing projectiles',()=>{const g=branch(q(),'branch-focus');launch(g);eq(g.bubbles.length,4);assert.ok(g.bubbles.every(b=>b.pierce===1));return 4});
check('branch-fan','six wide-spread shots',()=>{const g=branch(q(),'branch-fan');launch(g);eq(g.bubbles.length,6);return 6});
check('branch-orbit','large AoE and 12 shots instead of 6',()=>{const g=branch(q(),'branch-orbit'),a=dummy(g,100);step(g);eq(g.bubbles.length,12);eq(a.hp,99);return [a.hp,g.bubbles.length]});
check('branch-orbit-fast','rotation triggers .65s faster',()=>{const a=branch(q(),'branch-orbit'),b=branch(q(),'branch-orbit-fast');step(a);step(b);near(a.nextActive-b.nextActive,.65);return [a.nextActive-a.t,b.nextActive-b.t]});
check('branch-rain','two distinct clusters actually damaged',()=>{const g=branch(q(),'branch-rain'),a=dummy(g,-120),b=dummy(g,120);step(g);eq(a.hp,97);eq(b.hp,97);eq(g.effects.filter(e=>e.type==='rainstorm').length,2);return [a.hp,b.hp]});
check('branch-rain-big','extra range reaches target beyond base radius',()=>{const g=branch(q(),'branch-rain-big'),a=dummy(g,-45),b=dummy(g,70);step(g);eq(a.hp,97);eq(b.hp,97);return [a.hp,b.hp]});
check('branch-trail','larger longer-lasting trail',()=>{const a=branch(q(),'branch-trail'),b=branch(q(),'branch-trail-fast');for(const g of [a,b])step(g,14,{x:1});gt(a.trails[0].r,b.trails[0].r);gt(a.trails[0].life,b.trails[0].life);return [a.trails[0].r,b.trails[0].r]});
check('branch-trail-fast','faster pulses damage more',()=>{const a=branch(q(),'branch-trail'),b=branch(q(),'branch-trail-fast');const vals=[];for(const g of [a,b]){const e=dummy(g,20,20);g.trails=[{x:e.x,y:e.y,r:25,life:2,pulse:.01}];step(g,90);vals.push(100-e.hp)}gt(vals[1],vals[0]);return vals});
check('evo-pinball','adds one actual bounce',()=>{const a=skills(q(),'twin','bounce'),b=skills(q(),'twin','bounce','evo-pinball');launch(a);launch(b);eq(b.bubbles[0].bounces-a.bubbles[0].bounces,1);return [a.bubbles[0].bounces,b.bubbles[0].bounces]});
check('evo-bloom','third-generation linked kill creates another wave',()=>{const a=skills(q(),'split','rainbow'),b=skills(q(),'split','rainbow','evo-bloom');for(const g of [a,b]){const e=dummy(g,70,0,1);inject(g,e,'rainbow',2)}eq(a.stats.chains,0);eq(b.stats.chains,1);return [a.stats.chains,b.stats.chains]});
check('evo-snow','larger slow radius at same rank',()=>{const a=skills(q(),'bounce','frost'),b=skills(q(),'bounce','frost','evo-snow');const vals=[];for(const g of [a,b]){const e=dummy(g,60),f=dummy(g,140);inject(g,e);vals.push(f.slow)}eq(vals[0],0);gt(vals[1],0);return vals});
check('evo-party','rank1 split gets an extra child',()=>{const a=skills(q(),'twin','split'),b=skills(q(),'twin','split','evo-party');for(const g of [a,b])inject(g,dummy(g,60));eq(a.bubbles.length,2);eq(b.bubbles.length,3);return [a.bubbles.length,b.bubbles.length]});
check('evo-party','rank3 seek split still gets an extra child as promised',()=>{const a=skills(branch(q(),'branch-seek'),'twin'),b=skills(branch(q(),'branch-seek'),'twin','evo-party');for(const g of [a,b])inject(g,dummy(g,60));eq(b.bubbles.length,a.bubbles.length+1);return [a.bubbles.length,b.bubbles.length]});
check('evo-prism','rebound rainbow count 2→4',()=>{const a=skills(q(),'bounce','split'),b=skills(q(),'bounce','split','evo-prism');for(const g of [a,b]){dummy(g,145,45);launch(g,70);step(g,12)}const vals=[a,b].map(g=>g.bubbles.filter(b=>b.kind==='rainbow').length);assert.deepEqual(vals,[2,4]);return vals});
check('evo-glacier','trail radius and pulse rate improved',()=>{const a=skills(q(),'trail','frost'),b=skills(q(),'trail','frost','evo-glacier');for(const g of [a,b])step(g,34,{x:1});gt(b.trails[0].r,a.trails[0].r);gt(a.trails[0].pulse,b.trails[0].pulse);return [a.trails[0].r,b.trails[0].r]});
for(const [id,w] of Object.entries(WEAPONS)){
 check('weapon-'+id,'base attack: real damage, range/speed, actual signature',()=>{const g=q(id),b=dummy(g,145),c=dummy(g,110,50),a=launch(g,80);eq(g.bubbles[0].damage,w.damage);near(Math.hypot(g.bubbles[0].vx,g.bubbles[0].vy),w.speed);step(g,30);gt(100-a.hp,0);if(id==='crystal')gt(100-b.hp,0);if(id==='giant')gt(100-c.hp,0);if(id==='ice')gt(g.stats.weaponFreezes,0);if(id==='rainbow')gt(g.stats.weaponBursts,0);return [100-a.hp,100-b.hp,100-c.hp,g.stats.weaponBursts,g.stats.weaponFreezes]});
 check('evo-weapon-'+id,'matching recipe actual weapon enhancement',()=>{const a=skills(q(id),...w.recipe),b=skills(q(id),...w.recipe,'evo-weapon-'+id);const es=[];for(const g of [a,b]){const u=dummy(g,145),v=dummy(g,110,50),t=launch(g,80);es.push([t,u,v]);}if(id==='star'){gt(b.bubbles.length,a.bubbles.length);gt(a.auditCadence,b.auditCadence);return [a.bubbles.length,b.bubbles.length]};if(id==='crystal'){eq(b.bubbles[0].pierce-a.bubbles[0].pierce,2);step(b,13);gt(b.bubbles.filter(x=>x.kind==='small').length,0);return 'pierce +2, secondary shards'};for(const g of [a,b])step(g,20);if(id==='giant'){gt(100-es[1][2].hp,100-es[0][2].hp);return [es[0][2].hp,es[1][2].hp]}if(id==='ice'){gt(es[1][0].frozen,es[0][0].frozen);return [es[0][0].frozen,es[1][0].frozen]}if(id==='rainbow'){gt(b.bubbles.filter(x=>x.kind==='rainbow').length,a.bubbles.filter(x=>x.kind==='rainbow').length);return [a.bubbles.length,b.bubbles.length]}});
}
// Cross-weapon interactions and perceptibility edge cases.
check('pierce/crystal','rare pierce adds actual penetration to crystal',()=>{const a=q('crystal'),b=skills(q('crystal'),'pierce');launch(a);launch(b);gt(b.bubbles[0].pierce,a.bubbles[0].pierce);return [a.bubbles[0].pierce,b.bubbles[0].pierce]});
check('branch-focus/crystal','focused branch adds actual penetration to crystal',()=>{const a=skills(q('crystal'),'twin','twin'),b=branch(q('crystal'),'branch-focus');launch(a);launch(b);gt(b.bubbles[0].pierce,a.bubbles[0].pierce);return [a.bubbles[0].pierce,b.bubbles[0].pierce]});
check('super/rainbow-weapon','rare card is useful for innate rainbow splitting without echo OR not offered',()=>{const a=q('rainbow'),b=skills(q('rainbow'),'super');for(const g of [a,b]){launch(g,40);step(g,9)}const counts=[a,b].map(g=>g.bubbles.filter(x=>x.kind==='rainbow').length);assert.ok(counts[1]>counts[0]||!campaignOffers(a,true).includes('super'),`${counts} and super is offered without echo`);return counts});
check('rainstorm/visual-budget','actual rainstorm FX survives full effect queue and low quality',()=>{const g=skills(q(),'rainstorm');const target=dummy(g,100);for(let i=0;i<100;i++)enqueueEffect(g.effects,{type:'pop',kind:'normal',x:i,y:i,ttl:1,max:1});step(g);eq(target.hp,98);assert.ok(g.effects.some(x=>x.type==='rainstorm'),'damage happens but rainstorm itself was discarded');assert.ok(battleRenderEffects(renderEffects(g.effects,'economy'),true).some(x=>x.type==='rainstorm'));return target.hp});
check('rainstorm/range','effect includes actual AoE radius for accurate presentation',()=>{const g=branch(q(),'branch-rain-big');dummy(g,80);step(g);const fx=g.effects.find(x=>x.type==='rainstorm');eq(fx.r,109);return fx.r});
check('rainstorm/blocked','active hit counts only real damage',()=>{const g=skills(q(),'rainstorm'),e=addEnemy(g,g.player.x+80,g.player.y,'boss');e.trainingDummy=true;e.shield=true;const hp=e.hp;step(g);eq(e.hp,hp);eq(g.stats.activeHits,0);return g.stats.activeHits});
check('comet/blocked','active hit count unchanged before any projectile collision',()=>{const g=skills(q(),'comet'),e=dummy(g,190);step(g);eq(e.hp,100);eq(g.stats.activeHits,0);return g.stats.activeHits});
check('training/active-hits','training hit metric includes real active damage',()=>{const p=normalizeProfile(null);let d=changeTraining(openTraining(p),'active','rainstorm');const g=makeTrainingGame(p,d,640);g.nextShot=Infinity;for(let i=0;i<120;i++)advanceTraining(g,{},1/60);const m=trainingMetrics(g);gt(m.total,0);gt(m.hits,0);return m});
for(const id of Object.keys(WEAPONS)){
 check('matrix/'+id+'/twin','one more real shot on each base weapon',()=>{const a=q(id),b=skills(q(id),'twin');launch(a,140);launch(b,140);eq(b.bubbles.length,a.bubbles.length+1);return [a.bubbles.length,b.bubbles.length]});
 check('matrix/'+id+'/bounce','actual wall rebound on each base weapon',()=>{const g=skills(q(id),'bounce');launch(g,155);step(g,1);const b=g.bubbles[0];b.x=390;b.y=100;b.vx=265;b.vy=0;step(g,3);gt(g.stats.bounces,0);assert.ok(b.vx<0);return g.stats.bounces});
 check('matrix/'+id+'/split','one-target confirmed impact generates split bubbles, even if base weapon pierces',()=>{const g=skills(q(id),'split');launch(g,75);step(g,30);gt(g.stats.splits,0);return g.stats.splits});
 check('matrix/'+id+'/rainbow','kill with base weapon triggers rainbow echo',()=>{const g=skills(q(id),'rainbow');launch(g,70,0,1);step(g,30);gt(g.stats.chains,0);return g.stats.chains});
 check('matrix/'+id+'/frost','base weapon hit slows a neighbor through frost card',()=>{const g=skills(q(id),'frost');const b=dummy(g,100,31);launch(g,70);step(g,24);gt(b.slow,0);return b.slow});
 check('matrix/'+id+'/quick','real first-shot fire interval reduced',()=>{const a=q(id),b=skills(q(id),'quick');launch(a,145);launch(b,145);gt(a.auditCadence,b.auditCadence);return [a.auditCadence,b.auditCadence]});
 check('matrix/'+id+'/rainstorm','skill alone damages cluster while selected base weapon fire is off',()=>{const g=skills(q(id),'rainstorm');const a=dummy(g,-80),b=dummy(g,-125,20);step(g);eq(a.hp,98);eq(b.hp,98);return [a.hp,b.hp]});
 check('matrix/'+id+'/orbit','skill alone damages targets independent of base weapon',()=>{const g=skills(q(id),'orbit');const a=dummy(g,44);step(g);eq(a.hp,99);return a.hp});
 check('matrix/'+id+'/trail','trail interacts with enemy regardless of base weapon',()=>{const g=skills(q(id),'trail');const a=dummy(g,30,20);step(g,25,{x:1});gt(100-a.hp,0);return a.hp});
 check('matrix/'+id+'/comet','skill independently hits remote target',()=>{const g=skills(q(id),'comet');const a=dummy(g,0,-230);step(g,45);gt(100-a.hp,0);return a.hp});
}
check('split+bounce','split immediately on first direct hit even with further bounce target',()=>{const g=skills(q(),'split','bounce');dummy(g,145,40);launch(g,70);step(g,10);gt(g.stats.bounces,0);gt(g.stats.splits,0);return [g.stats.bounces,g.stats.splits]});
check('super/no-echo','does not offer a currently nonfunctional rare card to a star build with no rainbow echo',()=>{const g=q();assert.ok(!campaignOffers(g,true).includes('super'),'super offered with no echo learned');return true});
test('V74 covers every card in the registry',()=>assert.deepEqual(Object.keys(CARDS).filter(id=>!results.some(r=>r.id===id)),[]));
for(const r of results)test(`V74 ${r.id}: ${r.detail}`,()=>assert.equal(r.result,'PASS',typeof r.value==='string'?r.value:JSON.stringify(r.value)));

test('V74 split is once per eligible parent despite piercing and multiple collisions',()=>{
 const g=skills(q('crystal'),'split');for(const dx of [145,110])dummy(g,dx);launch(g,70);step(g,30);eq(g.stats.splits,1);gt(g.stats.weaponHits,1);
 const c=skills(q('crystal'),'pierce','twin','twin','branch-focus','bounce','wide','evo-weapon-crystal');launch(c,140);eq(c.bubbles[0].pierce,6);
});
test('V74 highest flower-petal branch gets a sixth child from party evolution',()=>{
 const g=skills(branch(q(),'branch-burst'),'twin','evo-party');inject(g,dummy(g,60));eq(g.bubbles.length,6);
});
test('V74 no overlapping dual-rain damage duplication; distinct groups damage only once',()=>{
 const g=branch(q(),'branch-rain'),a=dummy(g,-90),middle=dummy(g,0,0),b=dummy(g,90);step(g);eq(a.hp,97);eq(middle.hp,97);eq(b.hp,97);eq(g.stats.activeHits,3);
});
test('V74 active hits count actual harm from comet not casts, and equipment hits still counted in total',()=>{
 const g=skills(q(),'comet'),e=dummy(g,190);step(g);eq(g.stats.activeHits,0);step(g,40);eq(g.stats.activeHits,1);eq(g.stats.damageHits,1);eq(e.hp,99);eq(g.stats.weaponHits,0);
});
import {drawRainstorm} from '../dist/bubble-v61-combat-fx.mjs';
test('V74 render uses exact radius and confirmed impact coordinates; legacy map event keeps its own look',()=>{
 const calls=[],fx=new Proxy({}, {get:(_,key)=>(...args)=>{calls.push([key,...args]);return fx;}});
 const e={type:'rainstorm',kind:'rainbow',x:155,y:130,r:109,ttl:.72,max:.85,impacts:[{x:12,y:18,damage:3}]};
 assert.equal(drawRainstorm(fx,e,true),true);assert.ok(calls.some(x=>x[0]==='strokeCircle'&&x[1]===155&&x[2]===130&&x[3]===109));assert.ok(calls.some(x=>x[0]==='lineBetween'&&x[3]===167&&x[4]===148));
 assert.equal(drawRainstorm(fx,{...e,kind:'yellow'},true),false);assert.equal(majorEffect(e),true);
});
