import test from 'node:test';import assert from 'node:assert/strict';
import {dangerStyle,drawDangerOverlay,drawTerrainCue} from '../web/bubble-ground-fx.mjs';
import {drawTerrainFeedback,terrainHeroPose} from '../web/bubble-terrain-feedback.mjs';
import {coralMove,coralProps} from '../web/bubble-coral.mjs';
import {researchPreview,renderResearchUI,previewResearch,openResearchDraft} from '../web/bubble-research-ui.mjs';
import {spineBearPose} from '../web/bubble-spine-bear.mjs';
import {createGame,advance} from '../web/bubble-model.mjs';
const art=id=>'<img src="'+id+'">';
function graphics(){const calls=[];const fx=new Proxy({}, {get:(_,k)=>(...a)=>{calls.push([k,...a]);return fx}});return {fx,calls};}
test('hostile boundary remains accurate, spent visual fades without extending past the hit area',()=>{
 for(const kind of ['goo','freeze','coral','boss']){
  const h={x:100,y:200,r:40,kind,age:.5,warn:1,life:1.45,used:false},orig=JSON.stringify(h),{fx,calls}=graphics();
  drawDangerOverlay(fx,h);assert.ok(calls.some(c=>c[0]==='strokeCircle'&&c[3]===h.r-.8));assert.ok(calls.every(c=>c.slice(1).filter(x=>typeof x==='number').every(Number.isFinite)));assert.equal(orig,JSON.stringify(h));assert.ok(dangerStyle(h).alpha<.8);
  const spent=graphics();drawDangerOverlay(spent.fx,{...h,used:true,age:1.2});assert.ok(spent.calls.filter(c=>c[0]==='strokeCircle').every(c=>c[3]<=h.r));
 }
});
test('friendly terrain cue is quiet at a distance and an actual cooldown draws a bounded fixed arc',()=>{
 const o={x:10,y:20,kind:'pad',r:24,readyAt:19,used:false},far=graphics(),near=graphics();
 drawTerrainCue(far.fx,o,15,false,{x:300,y:300});drawTerrainCue(near.fx,o,15,false,{x:12,y:22});assert.equal(far.calls.length,0);assert.ok(near.calls.some(x=>x[0]==='arc'&&x[3]===28));assert.equal(near.calls.filter(x=>x[0]==='strokeCircle').length,0);
});
test('coral enemy charge and friendly pickup use genuinely different visuals',()=>{
 const p={x:100,y:100,moving:true,hp:4,maxHP:4,guard:0,windTime:0},g={t:6,player:p,props:[{kind:'tidepool',x:100,y:100,r:30,readyAt:0}],stats:{tides:0,coralCharges:0,coralCasts:0},events:[],stars:[],id:10},effects=[];
 const emit=(g,type,x,y,kind,ttl,detail={})=>effects.push({type,x,y,kind,ttl,max:ttl,...detail});
 coralProps(g,.02,emit);assert.equal(effects[0].type,'coral-tide');assert.equal(g.stars.length,3);
 const enemy={kind:'coral-jelly',x:200,y:100,state:'chase',timer:0,phase:0,speed:0};coralMove(g,enemy,.02,{emit,hazard:()=>{}});assert.equal(effects.at(-1).type,'coral-threat');
 const ally=graphics(),threat=graphics();drawTerrainFeedback(ally.fx,{...g,effects:[effects[0]]});drawTerrainFeedback(threat.fx,{...g,effects:[effects.at(-1)]});assert.notDeepEqual(ally.calls,threat.calls);
 assert.equal(terrainHeroPose({...g,effects:[effects[0]]}).type,'tide');assert.equal(terrainHeroPose({...g,effects:[effects.at(-1)]}),null);
 assert.equal(spineBearPose({...g,hero:'bear',t:1,player:{...p,face:1}},{terrain:{type:'tide',progress:.4}}).action,'happy');
});
test('full-health shrine grants actual guard, not fictitious healing hearts',()=>{
 const g={t:3,player:{x:100,y:100,hp:4,maxHP:4,guard:0},props:[{kind:'pearlshrine',x:100,y:100,r:30,progress:.64,used:false}],stats:{pearls:0},events:[]},effects=[];
 coralProps(g,.02,(g,type,x,y,kind,ttl,detail)=>effects.push({type,x,y,kind,ttl,max:ttl,...detail}));assert.equal(g.player.hp,4);assert.equal(g.player.guard,1);assert.equal(effects[0].healed,false);assert.equal(effects[0].guardGained,true);
 const noHeal=graphics(),heal=graphics();drawTerrainFeedback(noHeal.fx,{...g,effects});drawTerrainFeedback(heal.fx,{...g,effects:[{...effects[0],healed:true}]});assert.notDeepEqual(noHeal.calls,heal.calls);
});
test('locked handbooks expose actual unmet requirements and an existing navigation route, never a purchase',()=>{
 const p={research:[],buildings:[],discovered:[],recipes:[],stars:100,seeds:10},a=previewResearch(p,openResearchDraft(p),'twin'),d=researchPreview(p,a);
 assert.equal(d.action,'locked');assert.equal(d.requirements.length,2);const html=renderResearchUI(p,a,{art});
 assert.match(html,/data-research-garden="workshop"/);assert.match(html,/冒险中发现双重泡泡/);assert.doesNotMatch(html,/data-research-confirm=/);
 const b=previewResearch(p,a,'bounce'),bhtml=renderResearchUI(p,b,{art});assert.match(bhtml,/data-action="map"/);assert.match(bhtml,/冒险中发现弹弹泡泡/);
 assert.equal(researchPreview({...p,discovered:['bounce']},b).action,'research');
});
test('enemy sprays cannot crowd out actual spring/tide/heal effects',()=>{
 const {fx,calls}=graphics(),g={t:2,player:{x:100,y:100},effects:[{type:'terrain-fountain',x:100,y:100,kind:'ice',ttl:.5,max:.8},...Array.from({length:12},(_,i)=>({type:'coral-threat',x:i*20,y:200,ttl:.3,max:.4,kind:'ice'}))]};
 assert.equal(drawTerrainFeedback(fx,g),4);assert.ok(calls.some(c=>c[0]==='fillStyle'&&c[1]===0xf48cae));
});

test('tide reward is visible before a card can cover the feedback; same three stars remain collectible',()=>{
 const g=createGame(125,false,{stageId:'4-1'});g.nextSpawn=g.nextShot=g.nextEvent=g.nextWave=Infinity;g.eliteSchedule=[];
 const pool=g.props.find(o=>o.kind==='tidepool');g.player.x=pool.x;g.player.y=pool.y;
 advance(g,{x:1});assert.equal(g.stars.length,3);assert.ok(g.stars.every(s=>s.readyAge===.42));assert.equal(g.xp,0);
 for(let i=0;i<16;i++)advance(g,{});assert.equal(g.xp,0);assert.equal(g.status,'play');
 for(let i=0;i<40&&g.status==='play';i++)advance(g,{});assert.ok(g.xp>0);
});
