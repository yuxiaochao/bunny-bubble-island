import {worldX,worldY,worldView} from './bubble-open-world.mjs?v=542';
/** Chapter two's encounter logic stays separate from first chapter physics. */
const W=400,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),unit=(x,y)=>{const d=Math.hypot(x,y);return d?[x/d,y/d]:[0,-1];};
export const MUSHROOM_ENEMY={hopper:[3,17,48],splitter:[4,20,38],sporeling:[1,11,65],protector:[6,23,33],'mush-elite':[24,29,45]};
export function mushroomKind(g,roll){
 const t=g.t,n=g.stage.n;
 // Introduce the new mechanic one at a time, then use mixed formations.
 if(n===1){if(t>28&&roll<.17)return 'splitter';if(roll<.57)return 'hopper';if(t>62&&roll<.71)return 'peach';return 'mint';}
 if(n===2){if(t>33&&roll<.18)return 'protector';if(roll<.46)return 'splitter';if(roll<.73)return 'hopper';return roll<.88?'mint':'spitter';}
 if(t>13&&roll<.16)return 'protector';if(roll<.39)return 'splitter';if(roll<.65)return 'hopper';return roll<.84?'spitter':'plum';
}
export function makeProps(stage,height){
 if(stage?.chapter!==2)return [];
 return (stage.props||[]).map((kind,i)=>({id:'terrain-'+i,kind,x:i?302:96,y:height*(i?.66:.35),r:kind==='pad'?24:30,used:false,readyAt:0,progress:0,expires:Infinity}));
}
export function spawnTreasure(g,x,y){
 if(g.props.some(o=>o.kind==='chest'&&!o.used))return false;
 g.props.push({id:'chest-'+g.id++,kind:'chest',x:worldX(g,x,40),y:worldY(g,y,50),r:25,used:false,readyAt:0,progress:0,expires:g.t+21});
 g.events.push('chest-spawn');return true;
}
export function updateProps(g,dt,emit){
 const p=g.player;
 for(const o of g.props){
  if(o.used||g.t>=o.expires)continue;
  const d=dist(o,p);
  if(o.kind==='pad'&&d<o.r+10&&p.moving&&p.dash<=0&&g.t>=o.readyAt){o.readyAt=g.t+9;p.dash=.25;p.dashX=p.dx;p.dashY=p.dy;p.inv=Math.max(p.inv,.36);g.stats.pads++;emit(g,'terrain-pad',o.x,o.y,'gold',.55);g.events.push('pad-used');}
  else if(o.kind==='fountain'){if(d<o.r+7&&p.hp<p.maxHP){o.progress+=dt;if(o.progress>=.55){o.progress=1;o.used=true;p.hp=Math.min(p.maxHP,p.hp+1);g.stats.fountains++;g.stats.heals++;g.events.push('fountain-used');emit(g,'terrain-fountain',o.x,o.y,'ice',.8,{healed:true});}}else o.progress=Math.max(0,o.progress-dt*1.8);}
  else if(o.kind==='chest'&&d<o.r+9){o.used=true;g.stats.treasures++;g.treasurePending++;g.events.push('chest-used');emit(g,'terrain-chest',o.x,o.y,'gold',.8);}
 }
 g.props=g.props.filter(o=>o.kind!=='chest'||!o.used&&g.t<o.expires);
}
export function wardAbsorb(g,e,emit){
 if(!(e.protectedUntil>g.t))return false;
 e.protectedUntil=0;g.stats.wardBreaks++;emit(g,'ward-break',e.x,e.y,'ice',.48);g.events.push('ward-break');return true;
}
export function mushroomMove(g,e,dt,{hazard,emit}){
 const p=g.player,[dx,dy]=unit(p.x-e.x,p.y-e.y),d=dist(p,e),pace=e.speed*(e.slow?.52:1)*(1+g.t*.0013),walk=()=>{e.x+=dx*pace*dt;e.y+=dy*pace*dt;};
 if(e.kind==='hopper'){
  if(e.state==='chase'){walk();if(d<175&&e.timer<=0){e.state='hop-windup';e.timer=.72;e.tx=worldX(g,p.x,22);e.ty=worldY(g,p.y,23);e.jumpStartX=e.x;e.jumpStartY=e.y;g.stats.hopAttacks++;}}
  else if(e.state==='hop-windup'&&e.timer<=0){e.state='hop';e.timer=.39;hazard(g,e.tx,e.ty,30,.39,'hop');g.events.push('hopper-jump');}
  else if(e.state==='hop'){const f=clamp(1-e.timer/.39,0,1);e.x=e.jumpStartX+(e.tx-e.jumpStartX)*f;e.y=e.jumpStartY+(e.ty-e.jumpStartY)*f;e.air=Math.sin(f*Math.PI)*32;if(e.timer<=0){e.air=0;e.state='recover';e.timer=.85;emit(g,'hopper-land',e.x,e.y,'peach',.48);}}
  else if(e.state==='recover'&&e.timer<=0){e.state='chase';e.timer=1.65;}
  return true;
 }
 if(e.kind==='splitter'||e.kind==='sporeling'){walk();return true;}
 if(e.kind==='protector'){
  walk();if(e.timer<=0){e.timer=3.1;let count=0;for(const a of g.enemies){if(count>=4)break;if(a!==e&&a.hp>0&&!['boss','protector','elite','mush-elite'].includes(a.kind)&&dist(a,e)<84+a.r&&(a.protectionReady||0)<=g.t){a.protectedUntil=g.t+2.2;a.protectionReady=g.t+4.6;count++;}}if(count){g.stats.wardsGiven+=count;emit(g,'ward-aura',e.x,e.y,'ice',.75);}}
  return true;
 }
 return false;
}
export function bossDamage(g,e,amount){
 if(e.kind!=='boss'||!(g.stage?.chapter>=2)){e.hp-=amount;return true;}
 if(e.shield||e.phaseGateUntil>g.t)return false;
 let threshold=0;if(e.bossPhase<g.stage.bossPhases){threshold=g.stage.bossPhases===3?(e.bossPhase===1?Math.floor(e.max*.66):Math.floor(e.max*.33)):Math.floor(e.max*.5);}
 if(threshold>0&&e.hp-amount<=threshold){e.hp=threshold;e.phaseGateUntil=g.t+1.45;return true;}
 e.hp-=amount;return true;
}
export function mushroomBoss(g,e,dt,{hazard,emit,addEnemy}){
 const p=g.player,pattern=g.stage.bossPattern,ratio=e.hp/e.max,phase=g.stage.bossPhases===3?(ratio<=.33?3:ratio<=.66?2:1):(ratio<=.5?2:1);
 if(phase>e.bossPhase){e.bossPhase=phase;g.stats.bossPhase=Math.max(g.stats.bossPhase,phase);g.events.push('boss-phase:'+phase);emit(g,'boss-phase',e.x,e.y,'gold',1);if(pattern==='monarch'){e.wardIds=[];for(const off of [-1,1]){if(g.enemies.length<51){const m=addEnemy(g,worldX(g,e.x+off*63,24),worldY(g,e.y+32,24),'protector');e.wardIds.push(m.id);}}e.wardUntil=g.t+4.5;e.shield=e.wardIds.length>0;}}
 if(e.wardIds?.length){const alive=e.wardIds.some(id=>g.enemies.some(a=>a.id===id&&a.hp>0)),guard=alive&&g.t<e.wardUntil;if(e.shield&&!guard){g.events.push('boss-vulnerable');emit(g,'ward-break',e.x,e.y,'gold',.7);g.stats.bossWardBreaks++;e.wardIds=[];}e.shield=guard;}else e.shield=false;
 e.shield=e.shield||e.phaseGateUntil>g.t;
 const [dx,dy]=unit(p.x-e.x,p.y-e.y),d=dist(p,e);
 if(pattern==='captain'&&e.state==='boss-windup'){
  if(e.timer<=0){e.x=e.tx;e.y=e.ty;e.state='boss-recover';e.timer=1.15;emit(g,'hopper-land',e.x,e.y,'peach',.6);}return;
 }
 if(pattern==='captain'&&e.state==='boss-recover'){
  if(e.timer<=0){e.state='chase';e.timer=1.6;}return;
 }
 if(d>95){const pace=e.speed*(phase===3?1.18:1);e.x+=dx*pace*dt;e.y+=dy*pace*dt;}
 if(e.timer>0)return;
 e.attack++;g.stats.bossAttacks++;g.events.push('boss-attack');
 if(pattern==='captain'){
  e.state='boss-windup';e.timer=1.05;e.tx=worldX(g,p.x,28);e.ty=worldY(g,p.y,30);hazard(g,e.tx,e.ty,phase===2?50:40,1.05,'hop');
  if(phase===2){for(const off of [-1,1])hazard(g,e.tx+off*69,e.ty+off*35,29,1.22,'hop');}
 }else if(pattern==='witch'){
  e.timer=phase===2?2.25:2.75;hazard(g,p.x,p.y,41,1.0,'spore');
  if(phase===2)for(const off of [-1,1])hazard(g,p.x+off*58,p.y-off*56,32,1.2,'spore');
  if(e.attack%3===1&&g.enemies.filter(a=>a.kind==='splitter').length<4&&g.enemies.length<51){addEnemy(g,worldX(g,e.x+56,20),e.y,'splitter');if(phase===2)addEnemy(g,worldX(g,e.x-55,20),e.y,'hopper');g.stats.bossSummons++;}
 }else{
  e.timer=phase===3?2.0:phase===2?2.6:3.1;hazard(g,p.x,p.y,44,1.1,'boss');
  if(phase>=2){for(const off of [-1,1])hazard(g,p.x+off*64,p.y+off*47,34,1.3,'spore');}
  if(phase===3&&e.attack%2===0){for(const off of [-1,1])hazard(g,p.x+off*56,p.y-off*55,31,1.5,'boss');}
 }
}
