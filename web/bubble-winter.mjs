import {worldX,worldY,worldView} from './bubble-open-world.mjs?v=542';
/** Ice valley encounter mechanics: inertia, chilling hazards, breakable armor,
 * distinct skater/warden movements and three telegraphed bosses. */
const W=400,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),unit=(x,y)=>{let d=Math.hypot(x,y);return d?[x/d,y/d]:[0,-1];};
export const WINTER_ENEMY={'ice-flurry':[3,17,50],'ice-skater':[4,18,55],'ice-wisp':[5,20,37],'ice-armor':[7,24,30],'ice-elite':[32,30,50]};
export function winterKind(g,r){const t=g.t,n=g.stage.n;if(n===1){if(t>40&&r<.14)return 'ice-wisp';if(r<.52)return 'ice-skater';return r<.85?'ice-flurry':'mint';}if(n===2){if(t>26&&r<.19)return 'ice-armor';if(r<.48)return 'ice-wisp';if(r<.76)return 'ice-skater';return 'ice-flurry';}if(t>12&&r<.22)return 'ice-armor';if(r<.41)return 'ice-wisp';if(r<.70)return 'ice-skater';return 'ice-flurry';}
export function makeWinterProps(stage,height){if(stage?.chapter!==3)return [];return (stage.props||[]).map((kind,i)=>({id:'winter-'+i,kind,x:i?306:91,y:height*(i?.69:.33),r:kind==='rink'?48:29,used:false,readyAt:0,progress:0,expires:Infinity}));}
export function winterMotion(g,vx,vy,dt){const p=g.player;if(g.stage?.chapter!==3)return [vx,vy];p.chill=Math.max(0,(p.chill||0)-dt);const rink=g.props.find(o=>o.kind==='rink'&&dist(p,o)<o.r+5),on=!!rink;
 if(on&&!p.onRink){g.stats.rinks++;g.events.push('rink-enter');}p.onRink=on;
 if(p.dash>0){p.iceVX=vx;p.iceVY=vy;return [vx,vy];}
 if(p.iceVX==null){p.iceVX=vx;p.iceVY=vy;}const k=on?Math.min(1,dt*5.5):Math.min(1,dt*17);
 p.iceVX+=(vx-p.iceVX)*k;p.iceVY+=(vy-p.iceVY)*k;const chilled=p.chill>0?.72:1;return [p.iceVX*chilled*(on?1.08:1),p.iceVY*chilled*(on?1.08:1)];
}
export function winterProps(g,dt,emit){const p=g.player;for(const o of g.props){if(o.kind!=='campfire'||o.used)continue;if(dist(p,o)<o.r+9&&(p.hp<p.maxHP||p.chill>0)){const chilled=p.chill>0;p.chill=0;o.progress+=chilled&&p.hp===p.maxHP?.65:dt;if(o.progress>=.65){o.used=true;const healed=p.hp<p.maxHP;p.hp=Math.min(p.maxHP,p.hp+1);g.stats.campfires++;if(healed)g.stats.heals++;emit(g,'terrain-fountain',o.x,o.y,'gold',.8,{healed,warmed:chilled});g.events.push('campfire-used');}}else o.progress=Math.max(0,o.progress-dt*.8);}}
export function frostArmor(g,e,emit,amount=1){if(!e.iceArmor)return false;e.iceArmor=Math.max(0,e.iceArmor-Math.max(1,Math.floor(amount)));g.stats.armorHits++;emit(g,'ward-break',e.x,e.y,'ice',.45);if(!e.iceArmor){g.stats.armorBreaks++;g.events.push('ice-armor-break');}return true;}
export function chillPlayer(g,emit){g.player.chill=Math.max(g.player.chill||0,1.45);g.stats.chills++;g.events.push('chilled');emit(g,'frost',g.player.x,g.player.y,'ice',.45);}
export function winterMove(g,e,dt,{hazard,emit}){
 if(!Object.hasOwn(WINTER_ENEMY,e.kind))return false;const p=g.player,[dx,dy]=unit(p.x-e.x,p.y-e.y),d=dist(p,e),slow=e.slow?.55:1,pace=e.speed*slow*(1+g.t*.001),walk=(s=pace)=>{e.x+=dx*s*dt;e.y+=dy*s*dt;};
 if(e.kind==='ice-flurry'||e.kind==='ice-armor'){walk();return true;}
 if(e.kind==='ice-wisp'){if(d>153)walk();else if(d<92)walk(-pace*.65);if(e.timer<=0&&d<245){e.state='ice-cast';e.timer=2.8;hazard(g,p.x,p.y,35,1.2,'freeze');g.stats.frostCasts++;emit(g,'frost',e.x,e.y,'ice',.4);}else if(e.timer<2.2)e.state='chase';return true;}
 const elite=e.kind==='ice-elite';
 if(e.state==='chase'){// slide in a shallow arc before telegraphing a straight lunge
  if(d>95){const side=Math.sin(e.phase)>0?1:-1;e.x+=(dx*.78-dy*.32*side)*pace*dt;e.y+=(dy*.78+dx*.32*side)*pace*dt;}
  if(d<185&&e.timer<=0){e.state='ice-windup';e.timer=elite?.82:.68;e.dx=dx;e.dy=dy;e.tx=worldX(g,e.x+dx*(elite?135:105),16);e.ty=worldY(g,e.y+dy*(elite?135:105),20);g.stats.skates++;}}
 else if(e.state==='ice-windup'&&e.timer<=0){e.state='ice-slide';e.timer=elite?.53:.45;emit(g,'frost',e.x,e.y,'ice',.45);}
 else if(e.state==='ice-slide'){e.x+=e.dx*(elite?260:230)*dt;e.y+=e.dy*(elite?260:230)*dt;if(e.timer<=0){e.state='ice-recover';e.timer=.85;if(elite)hazard(g,e.x,e.y,44,1.2,'freeze');}}
 else if(e.state==='ice-recover'&&e.timer<=0){e.state='chase';e.timer=elite?1.25:1.65;}return true;
}
function lineHazards(g,p,hazard,vertical,phase){const v=vertical,rect=worldView(g),origin=v?rect.y:rect.x,along=(v?p.y:p.x)-origin,span=v?g.height:W,fixed=v?p.x:p.y;const gap=phase>=3?(along<span*.5?1:3):2;for(let i=0;i<5;i++){if(i===gap)continue;const n=origin+span*(.12+i*.19);hazard(g,v?fixed:n,v?n:fixed,phase>=2?40:34,1.1+i*.07,'freeze');}}
export function winterBoss(g,e,dt,{hazard,emit,addEnemy}){
 const p=g.player,phase=g.stage.bossPhases===3?(e.hp/e.max<=.33?3:e.hp/e.max<=.66?2:1):e.hp/e.max<=.5?2:1,pattern=g.stage.bossPattern,d=dist(e,p),[dx,dy]=unit(p.x-e.x,p.y-e.y);
 if(phase>e.bossPhase){e.bossPhase=phase;g.stats.bossPhase=phase;g.events.push('boss-phase:'+phase);emit(g,'boss-phase',e.x,e.y,'ice',.9);}
 e.shield=e.phaseGateUntil>g.t;
 if(d>120){const pace=e.speed*(phase===3?1.22:1);e.x+=dx*pace*dt;e.y+=dy*pace*dt;}
 if(e.timer>0)return;e.attack++;g.stats.bossAttacks++;g.events.push('boss-attack');
 if(pattern==='owl'){e.timer=phase===2?2.45:3.0;lineHazards(g,p,hazard,e.attack%2===0,phase);if(phase===2&&e.attack%2===0)hazard(g,p.x,p.y,35,1.4,'freeze');}
 else if(pattern==='queen'){e.timer=phase===2?2.6:3.15;for(let i=0;i<(phase===2?5:3);i++){const angle=i*Math.PI*2/(phase===2?5:3)+e.attack*.55;hazard(g,p.x+Math.cos(angle)*52,p.y+Math.sin(angle)*52,phase===2?32:28,1.15+i*.1,'freeze');}hazard(g,p.x,p.y,31,1.05,'freeze');if(e.attack%3===1&&g.enemies.length<50){addEnemy(g,worldX(g,e.x+60,20),e.y,'ice-armor');if(phase===2)addEnemy(g,worldX(g,e.x-60,20),e.y,'ice-wisp');g.stats.bossSummons++;}}
 else{e.timer=phase===3?2.25:phase===2?2.7:3.2;lineHazards(g,p,hazard,e.attack%2===0,phase);if(phase>=2){hazard(g,p.x+58,p.y-50,35,1.4,'freeze');hazard(g,p.x-58,p.y+50,35,1.4,'freeze');}if(phase===3&&e.attack%2===0){hazard(g,e.x,e.y,82,1.5,'freeze');if(g.enemies.length<48){addEnemy(g,worldX(g,e.x+65,20),worldY(g,e.y+52,20),'ice-skater');g.stats.bossSummons++;}}}
}
