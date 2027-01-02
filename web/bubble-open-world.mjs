/** V75 continuous campaign field. The combat simulation, scenery and touch camera all
 * use the same absolute world coordinates. Fixed arenas remain the default model
 * and are explicitly preserved for training, trials, contracts and boss duels. */
const WIDTH=400,CHUNK=352,MAX_WORLD=1e6;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=(n,f=0)=>Number.isFinite(n)?n:f;
export const WORLD_CHUNK_SIZE=CHUNK;
export const WORLD_DECOR=Object.freeze({meadow:['world-scenery-flower-tree','world-scenery-daisies'],candy:['world-scenery-candy-tree','world-scenery-daisies'],festival:['world-scenery-star-tree','world-scenery-daisies'],'mush-path':['world-scenery-orange-mush','world-scenery-daisies'],'mush-swamp':['world-scenery-swamp-mush','world-scenery-orange-mush'],'mush-palace':['world-scenery-purple-mush','world-scenery-star-tree'],'ice-forest':['world-scenery-snow-pine','world-scenery-ice-crystal'],'ice-cave':['world-scenery-ice-crystal','world-scenery-snow-pine'],'ice-palace':['world-scenery-ice-arch','world-scenery-ice-crystal'],'coral-shore':['world-scenery-coral','world-scenery-deep-coral'],'coral-cave':['world-scenery-deep-coral','world-scenery-coral'],'coral-palace':['world-scenery-coral','world-scenery-deep-coral']});
export function worldEnabled({practice=false,training=false,mastery=false,duel=false,stageId=null,world=false}={}){return world===true&&!!stageId&&!practice&&!training&&!mastery&&!duel;}
export const worldTextureIds=map=>['world-floor-'+map,...(WORLD_DECOR[map]||WORLD_DECOR.meadow),'world-scenery-daisies'];
export function worldView(g){const width=WIDTH,height=finite(g?.height,680);if(!g?.world)return {x:0,y:0,width,height,cx:width/2,cy:height/2};const cx=finite(g.player.x,width/2),cy=finite(g.player.y,height/2);return {x:cx-width/2,y:cy-height/2,width,height,cx,cy};}
export const worldX=(g,x,pad=0)=>g.world?clamp(finite(x,g.player.x),-MAX_WORLD,MAX_WORLD):clamp(x,pad,WIDTH-pad);
export const worldY=(g,y,pad=0,farPad=pad)=>g.world?clamp(finite(y,g.player.y),-MAX_WORLD,MAX_WORLD):clamp(y,pad,g.height-farPad);
export const screenPoint=(g,p)=>{const r=worldView(g);return {...p,x:p.x-r.x,y:p.y-r.y};};
export function visibleWorld(g,p,margin=80){if(!g.world)return true;const r=worldView(g);return p.x>=r.x-margin&&p.x<=r.x+r.width+margin&&p.y>=r.y-margin&&p.y<=r.y+r.height+margin;}
// FNV-like deterministic mix; terrain never consumes the battle RNG.
function tileHash(seed,cx,cy,salt=0){let h=(Math.imul(cx,0x85ebca6b)^Math.imul(cy,0xc2b2ae35)^Math.imul(salt,0x27d4eb2d)^Number(seed))>>>0;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296;}
const tileKey=(x,y)=>x+':'+y;
function cellRect(g,pad=0){const r=worldView(g);return [Math.floor((r.x-pad)/CHUNK),Math.floor((r.y-pad)/CHUNK),Math.floor((r.x+r.width+pad)/CHUNK),Math.floor((r.y+r.height+pad)/CHUNK)];}
export function worldDecorations(g){if(!g.world)return [];const [a,b,c,d]=cellRect(g,112),keys=WORLD_DECOR[g.map]||WORLD_DECOR.meadow,out=[];for(let x=a;x<=c;x++)for(let y=b;y<=d;y++){for(let i=0;i<2;i++){const u=tileHash(g.seed,x,y,i*5+1),v=tileHash(g.seed,x,y,i*5+2),id='scenery:'+tileKey(x,y)+':'+i,xx=x*CHUNK+38+u*(CHUNK-76),yy=y*CHUNK+38+v*(CHUNK-76),art=keys[Math.floor(tileHash(g.seed,x,y,i*5+3)*keys.length)],size=i===0?66+Math.floor(tileHash(g.seed,x,y,4)*32):37+Math.floor(tileHash(g.seed,x,y,9)*18);if(visibleWorld(g,{x:xx,y:yy},110))out.push({id,x:xx,y:yy,art,size,flip:tileHash(g.seed,x,y,i+17)<.5});}}return out;}
const choices={1:['starpatch'],2:['pad','fountain'],3:['rink','campfire'],4:['whirlpool','tidepool','pearlshrine']};
const radii={starpatch:24,pad:24,fountain:30,rink:48,campfire:29,whirlpool:49,tidepool:43,pearlshrine:29};
const rewardKinds=new Set(['starpatch','fountain','campfire','tidepool','pearlshrine']);
const names={starpatch:'星星花丛',pad:'蘑菇跳板',fountain:'魔法泉',rink:'冰面',campfire:'暖意篝火',whirlpool:'潮汐漩涡',tidepool:'潮池',pearlshrine:'珍珠庇护'};
export const worldPropName=kind=>names[kind]||'新地貌';
export function initOpenWorld(g){g.world={seed:g.seed,cells:new Map(),found:new Set(),rewardClaims:0,seenAt:-Infinity,distance:0,lastX:g.player.x,lastY:g.player.y,activeKey:null,origin:{x:g.player.x,y:g.player.y}};g.stats.worldDiscoveries=0;g.stats.worldRewards=0;g.stats.worldDistance=0;syncWorldProps(g);return g.world;}
function ensureProp(g,cx,cy){const w=g.world,key=tileKey(cx,cy);if(w.cells.has(key))return w.cells.get(key);const list=choices[g.stage?.chapter]||choices[1],h=tileHash(w.seed,cx,cy,100),kind=list[Math.floor(tileHash(w.seed,cx,cy,101)*list.length)],x=cx*CHUNK+52+tileHash(w.seed,cx,cy,102)*(CHUNK-104),y=cy*CHUNK+52+tileHash(w.seed,cx,cy,103)*(CHUNK-104);let p=null;
 // Sparse, independently seeded terrain; initial authored props are retained.
 if(h<.62&&Math.hypot(x-w.origin.x,y-w.origin.y)>210&&!g.props.some(o=>!o.worldCell&&o.kind!=='chest'&&Math.hypot(o.x-x,o.y-y)<120))p={id:'world:'+key,worldCell:key,kind,x,y,r:radii[kind],used:false,readyAt:0,progress:0,expires:Infinity,oneShotReward:rewardKinds.has(kind)};
 w.cells.set(key,p);return p;}
export function syncWorldProps(g){if(!g.world)return;const w=g.world,[x0,y0,x1,y1]=cellRect(g,100),key=[x0,y0,x1,y1].join(',');if(key===w.activeKey)return;w.activeKey=key;const next=g.props.filter(o=>!o.worldCell);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const p=ensureProp(g,x,y);if(p)next.push(p);}g.props=next;}
export function updateWorldTerrain(g,dt,emit){if(!g.world)return;const w=g.world,p=g.player;w.distance+=Math.hypot(p.x-w.lastX,p.y-w.lastY);w.lastX=p.x;w.lastY=p.y;g.stats.worldDistance=Math.round(w.distance);syncWorldProps(g);
 for(const o of g.props){if(!o.worldCell)continue;const d=Math.hypot(o.x-p.x,o.y-p.y);if(!w.found.has(o.id)&&d<145){w.found.add(o.id);g.stats.worldDiscoveries++;if(g.t-w.seenAt>4){w.seenAt=g.t;g.events.push('world-found:'+o.kind);}}if(o.oneShotReward&&w.rewardClaims>=5&&!o.used)o.used=true;if(o.kind==='starpatch'&&!o.used&&d<o.r+12&&p.moving){o.used=true;for(let i=0;i<3;i++)g.stars.push({id:g.id++,x:o.x+Math.cos(i*Math.PI*2/3)*20,y:o.y+Math.sin(i*Math.PI*2/3)*20,age:0,readyAge:.2,value:1});emit(g,'star',o.x,o.y,'yellow',.65);g.events.push('world-stars');}if(o.used&&o.oneShotReward&&!o.counted&&w.rewardClaims<5){o.counted=true;w.rewardClaims++;g.stats.worldRewards=w.rewardClaims;}}
}
// Ordinary enemies that are far behind leave the active simulation without drops.
// Bosses and elites remain a real encounter and close the distance, never reset HP.
export function cullWorld(g){if(!g.world)return;const p=g.player,range=Math.max(750,g.height*.92+250);g.enemies=g.enemies.filter(e=>e.kind==='boss'||e.kind.includes('elite')||Math.hypot(e.x-p.x,e.y-p.y)<range);g.hazards=g.hazards.filter(h=>Math.hypot(h.x-p.x,h.y-p.y)<range);g.stars=g.stars.filter(s=>Math.hypot(s.x-p.x,s.y-p.y)<range);g.props=g.props.filter(o=>o.kind!=='chest'||Math.hypot(o.x-p.x,o.y-p.y)<range);}
/** Keep a capped enemy population near the moving encounter. If the ordinary
 * spawn cap fills with lagging enemies, recycle the farthest idle ordinary
 * enemy outside the camera's expanded threat fringe. No reward or defeat,
 * no moving/replacing visible enemies, elites, bosses, or active boss wards. */
export function makeWorldSpawnRoom(g,limit=55){
 if(g.enemies.length<limit)return true;
 if(!g.world)return false;
 const wards=new Set(g.enemies.filter(e=>e.kind==='boss'&&e.hp>0&&e.wardUntil>g.t).flatMap(e=>e.wardIds||[]));
 let candidate=-1,distance=-1;
 for(let i=0;i<g.enemies.length;i++){
  const e=g.enemies[i];
  if(e.kind==='boss'||e.kind.includes('elite')||wards.has(e.id)||e.state!=='chase'||visibleWorld(g,e,180))continue;
  const d=Math.hypot(e.x-g.player.x,e.y-g.player.y);
  if(d>distance){candidate=i;distance=d;}
 }
 if(candidate<0)return false;
 g.enemies.splice(candidate,1);
 return g.enemies.length<limit;
}
export function worldPursuit(g,e){if(!g.world||!(e.kind==='boss'||e.kind.includes('elite')))return;e.worldBaseSpeed??=e.speed;const d=Math.hypot(e.x-g.player.x,e.y-g.player.y);e.speed=d>g.height*.65?Math.max(e.worldBaseSpeed,g.player.speed*1.1):e.worldBaseSpeed;}
// Each ricochet has a finite physical reach based on projectile speed, NOT
// the moving camera. A slow bubble can never choose a target it cannot reach.
export const worldRicochetReach=b=>Math.min(270,Math.hypot(b.vx,b.vy)*1.05);
export function steerWorldRicochet(b,target){
 const speed=Math.hypot(b.vx,b.vy),dx=target.x-b.x,dy=target.y-b.y,d=Math.hypot(dx,dy);
 if(speed<1||d<.001||d>worldRicochetReach(b))return false;
 b.worldLegX=b.x;b.worldLegY=b.y;b.vx=dx/d*speed;b.vy=dy/d*speed;b.life=Math.max(b.life,.65,Math.min(1.25,d/speed+.20));return true;
}
// No invisible camera-wall collision. At the true flight endpoint, find a
// reachable fresh foe or make one bounded return pass along the incoming path.
// Repeat target-directed bounces spend the same finite bounce resource.
export function rangeRicochet(g,b,target){
 if(!g.world||!b.bounces||b.life>0)return false;
 const speed=Math.hypot(b.vx,b.vy),incomingX=b.vx,incomingY=b.vy;
 if(speed<1)return false;
 b.worldTurnReturned=false;
 if(!target||!steerWorldRicochet(b,target)){
  if(b.worldReturned)return false;
  const legDistance=Math.hypot(b.x-(b.worldLegX??b.originX??b.x),b.y-(b.worldLegY??b.originY??b.y));
  b.worldReturned=true;b.worldTurnReturned=true;b.worldLegX=b.x;b.worldLegY=b.y;b.vx=-incomingX;b.vy=-incomingY;
  // Fly back along the actual finite leg; even the large bubble or a fast
  // crystal outside the viewport can visibly return to the battle.
  b.life=Math.max(.95,Math.min(2.5,legDistance/speed+.08));
 }
 b.bounces--;return true;
}
