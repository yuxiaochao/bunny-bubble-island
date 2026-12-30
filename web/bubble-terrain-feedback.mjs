/** V43: visual-only terrain feedback, driven by existing model effects.
 * No gameplay state, collision, HP, reward or world coordinates are mutated.
 * Host renders the optional texture/transform and draws additional Phaser Graphics. */
export const TERRAIN_EFFECT_TYPES=Object.freeze(['terrain-pad','terrain-fountain','terrain-chest','coral-tide','coral-pearl','coral-threat']);
const EFFECT_SET=new Set(TERRAIN_EFFECT_TYPES),HEROES=['hero','bear','cat'];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),finite=(x,d=0)=>Number.isFinite(x)?x:d;
const elapsed=e=>clamp(1-finite(e?.ttl)/Math.max(.001,finite(e?.max,1)));
const effects=(g,type)=>(Array.isArray(g?.effects)?g.effects:[]).filter(e=>e&&e.type===type&&e.ttl>0&&e.max>0);
const newest=(g,type)=>effects(g,type).reduce((a,b)=>!a||elapsed(b)<elapsed(a)?b:a,null);
const wave=u=>4*clamp(u)*(1-clamp(u));
const heroName=g=>HEROES.includes(g?.hero)?g.hero:'hero';
export const terrainPoseTexture=(hero,pose)=>'terrain-v43-'+hero+'-'+pose;
export const terrainChestKey=stage=>stage?.chapter===4?'terrain-v47-coralchest-open':stage?.chapter===3?'terrain-v43-frostchest-open':'terrain-v43-chest-open';
export function terrainTextureIds(stageId,hero='hero',practice=false){
 if(practice)return [];
 const chapter=typeof stageId==='object'?stageId?.chapter:Number(String(stageId).split('-')[0]);
 const name=HEROES.includes(hero)?hero:'hero';
 if(chapter===2)return [terrainPoseTexture(name,'spring'),terrainPoseTexture(name,'heal'),'terrain-v43-chest-open'];
 if(chapter===4)return [terrainPoseTexture(name,'ice'),terrainPoseTexture(name,'heal'),'terrain-v47-coralchest-open'];
 if(chapter===3)return [terrainPoseTexture(name,'ice'),terrainPoseTexture(name,'heal'),'terrain-v43-frostchest-open'];
 return ['terrain-v43-chest-open'];
}
/** Pose selection is independent from existing collision and hit animation.
 * dy/scale/rotation are applied to the sprite only, never g.player. */
export function terrainHeroPose(g,{reduced=false}={}){
 const p=g?.player;if(!p)return null;
 const spring=newest(g,'terrain-pad'),heal=newest(g,'terrain-fountain')||newest(g,'coral-pearl'),name=heroName(g);
 if(spring){
  const u=elapsed(spring),jump=wave((u-.11)/.89),squash=u<.14?Math.sin(Math.PI*u/.14):0;
  return {type:'spring',key:p.hurt>0?null:terrainPoseTexture(name,'spring'),dy:-jump*(reduced?9:33),
   sx:1+(reduced?.045:.13)*squash,sy:1-(reduced?.04:.16)*squash+(!reduced?.06*jump:0),
   rotation:reduced?0:Math.sin(Math.PI*u)*(p.face<0?-.08:.08),shadow:1-jump*(reduced?.1:.38),progress:u};
 }
 if(heal){
  const u=elapsed(heal),bounce=wave(u);
  return {type:'heal',key:p.hurt>0?null:terrainPoseTexture(name,'heal'),dy:-bounce*(reduced?2:6),sx:1,sy:1,rotation:0,shadow:1,progress:u};
 }
 const tide=newest(g,'coral-tide');
 if(tide&&p.windTime>0&&!p.inCurrent){const u=elapsed(tide);return {type:'tide',key:p.hurt>0?null:terrainPoseTexture(name,'heal'),dy:-wave(u)*(reduced?1:4),sx:1,sy:1,rotation:0,shadow:1,progress:u};}
 if(p.onRink||p.inCurrent){
  const vx=finite(p.iceVX),vy=finite(p.iceVY),speed=Math.min(1.5,Math.hypot(vx,vy));
  return {type:'ice',key:p.hurt>0?null:terrainPoseTexture(name,'ice'),dy:0,sx:1,sy:1,
   rotation:reduced?0:clamp(vx,-1,1)*.085,shadow:1,progress:0,speed};
 }
 return null;
}
export function terrainPadPose(g,prop,{reduced=false}={}){
 if(prop?.kind!=='pad')return null;
 const effect=effects(g,'terrain-pad').find(e=>Math.hypot(e.x-prop.x,e.y-prop.y)<5);
 // Model sets readyAt = g.t+9 upon launch. Fallback still works under effect caps.
 const time=9-(finite(prop.readyAt,-99)-finite(g?.t));
 const u=effect?elapsed(effect):time>=0&&time<.55?time/.55:null;
 if(u==null)return null;
 const compress=u<.33?Math.sin(Math.PI*u/.33):0,rebound=u>=.33&&u<.75?Math.sin(Math.PI*(u-.33)/.42):0;
 const intensity=reduced?.45:1;
 const sy=1+intensity*(-.32*compress+.15*rebound),sx=1+intensity*(.17*compress-.06*rebound);
 return {sx,sy,dy:(1-sy)*18,alpha:1-.33*u,progress:u};
}
/** Chests are removed immediately by the model when collected. Keep a short
 * open-lid render-only representation while the actual reward effect lives. */
export function terrainOpenChests(g,{reduced=false}={}){
 return effects(g,'terrain-chest').slice(-3).map(e=>{
  const u=elapsed(e),fade=1-clamp((u-.68)/.32);
  // Effect object itself is stable while alive but key below is renderer-friendly.
  const id='terrain-open-'+Math.round(e.x*10)+'-'+Math.round(e.y*10);
  return {id,key:terrainChestKey(g.stage),
   x:e.x,y:e.y-(reduced?5:8+wave(u)*3),size:reduced?61:61+wave(u)*9,alpha:fade,progress:u};
 });
}
export const isTerrainEffect=e=>EFFECT_SET.has(typeof e==='string'?e:e?.type);
/** Original synthesized SFX parameters in the game's existing oscillator format.
 * Trigger once on existing gameplay events, never once per rendered frame. */
export const TERRAIN_SFX=Object.freeze({
 'pad-used':[[190,880,.17,.035,'sine'],[410,1230,.115,.02,'triangle']],
 'fountain-used':[[640,1140,.18,.038,'sine'],[1360,1910,.16,.019,'triangle']],
 'campfire-used':[[360,760,.23,.027,'sine'],[900,1250,.17,.015,'triangle']],
 'rink-enter':[[1580,470,.12,.026,'triangle'],[950,1420,.09,.015,'sine']],
 'coral-current':[[640,440,.15,.025,'sine']],
 'coral-tide':[[440,840,.18,.03,'sine'],[880,1200,.12,.022,'triangle']],
 'coral-pearl':[[680,1100,.2,.035,'sine'],[990,1700,.16,.025,'triangle']],
 'chest-used':[[410,1030,.19,.04,'sine'],[1190,1840,.24,.029,'triangle']]
});
const heart=(fx,x,y,size,alpha,color=0xf58eac)=>{
 const r=size*.23,dy=size*.16;
 fx.fillStyle(color,alpha).fillCircle(x-r*.92,y-dy,r).fillCircle(x+r*.92,y-dy,r)
 .fillTriangle(x-r*1.85,y-dy/2,x+r*1.85,y-dy/2,x,y+size*.46);
 fx.fillStyle(0xfff1df,alpha*.75).fillCircle(x-r*1.14,y-dy-size*.07,Math.max(.6,size*.07));
};
const diamond=(fx,x,y,r,alpha,color)=>{
 fx.fillStyle(color,alpha).fillTriangle(x,y-r,x+r*.72,y,x,y+r).fillTriangle(x,y-r,x-r*.72,y,x,y+r);
};
function drawSpring(fx,g,e,low){
 const u=elapsed(e),a=(1-u)*.9,rx=11+u*42,ry=5+u*14;
 fx.lineStyle(low?2:3,0xffd67f,a).strokeEllipse(e.x,e.y+3,rx*2,ry*2);
 fx.lineStyle(1.2,0xfffbe3,a*.8).strokeEllipse(e.x,e.y+3,rx*1.65,ry*1.65);
 for(let i=0;i<(low?4:8);i++){
  const angle=i*Math.PI*2/(low?4:8)+e.x*.01,r=7+u*43;
  const x=e.x+Math.cos(angle)*r,y=e.y+Math.sin(angle)*r*.52-14*wave(u);
  diamond(fx,x,y,Math.max(1.5,(1-u)*4),a,i%2?0xffce79:0xfff6c9);
 }
 const p=g.player;if(p&&u>.68){
  const q=(u-.68)/.32;fx.lineStyle(2,0xffe3a2,(1-q)*.75).strokeEllipse(p.x,p.y+13,24+q*28,7+q*9);
 }
}
function drawHeal(fx,g,e,low){
 const u=elapsed(e),a=(1-u)*.95,p=g.player||e,warm=e.kind==='gold';
 const c=warm?0xffcf79:0x83edee;
 fx.lineStyle(low?2:3,c,a*.88).strokeEllipse(e.x,e.y+4,16+u*68,9+u*31);
 fx.lineStyle(1.5,0xfff8e3,a*.7).strokeEllipse(e.x,e.y+4,12+u*54,6+u*23);
 const count=low?3:6;
 for(let i=0;i<count;i++){
  const q=clamp(u*1.35-i*.09),theta=i*2.399+e.x*.003;
  const x=e.x+(p.x-e.x)*q+Math.cos(theta)*(7+q*15);
  const y=e.y+(p.y-e.y)*q-18-25*Math.sin(Math.PI*q)+Math.sin(theta)*8;
  fx.fillStyle(c,a*.78).fillCircle(x,y,2.5+(1-q)*1.5);
  fx.fillStyle(0xffffff,a*.75).fillCircle(x-.6,y-.9,1);
 }
 if(e.healed===false){
  // Full-health shrine/campfire activation grants protection/warming, not imaginary healing.
  for(let i=0;i<(low?2:4);i++){const q=i*Math.PI*2/(low?2:4)+u*.4;diamond(fx,p.x+Math.cos(q)*(16+u*7),p.y-15+Math.sin(q)*18,2+3*a,a,0xffe6a6);}
  return;
 }
 for(let i=0;i<(low?2:4);i++){
  const q=clamp(u*1.33-i*.12),x=p.x+(i%2===0?-1:1)*(9+i*4),y=p.y-20-q*37;
  heart(fx,x,y,12+Math.sin(Math.PI*q)*4,(1-u)*.9,warm?0xffc06d:0xf48cae);
 }
}
function drawChest(fx,e,low){
 const u=elapsed(e),a=1-u,c=e.kind==='ice'?0xa4efff:0xffd86f;
 fx.lineStyle(2.5,c,a*.85).strokeEllipse(e.x,e.y+15,20+u*55,7+u*20);
 for(let i=0;i<(low?4:9);i++){
  const r=10+u*44,theta=i*2.399+e.x*.007;
  const x=e.x+Math.cos(theta)*r,y=e.y+Math.sin(theta)*r*.42-30*wave(u)-7;
  diamond(fx,x,y,Math.max(1.7,a*(i%3?4:6)),a,i%2?0xfff8d6:c);
 }
}
function drawIce(fx,g,low){
 const p=g.player;if(!p?.onRink)return;
 const vx=finite(p.iceVX),vy=finite(p.iceVY),mag=Math.hypot(vx,vy);
 if(mag<.12)return;
 const dx=vx/mag,dy=vy/mag,speed=Math.min(1,mag),t=finite(g.t);
 for(let i=0;i<(low?2:5);i++){
  const q=(t*3.5+i*.23)%1,dist=7+q*33,side=i%2===0?-1:1;
  const x=p.x-dx*dist-dy*side*(5+q*4),y=p.y+12-dy*dist+dx*side*(5+q*4);
  const a=(1-q)*speed*.78;
  fx.lineStyle(1.6,0xa4ecff,a).lineBetween(x,y,x-dx*(6+q*9),y-dy*(6+q*9));
  diamond(fx,x,y,1.5+(1-q)*3,a,i%2?0xf2ffff:0x74c8ef);
 }
}
function drawTide(fx,g,e,low,hostile=false){
 const u=elapsed(e),fade=1-u,body=hostile?0xc56c9d:0x55bed3,hi=hostile?0xffd5ca:0xe7ffff;
 // Actual friendly tide stars travel from the pool, hostile spells eject
 // violet spray from the attacker. These are not additional charge warnings.
 const n=low?3:6;
 for(let i=0;i<n;i++){const q=i*Math.PI*2/n+u*.8,r=6+u*(hostile?26:34),x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r*.65-10*Math.sin(u*Math.PI);fx.fillStyle(body,fade*.55).fillCircle(x,y,3.2+2*fade);fx.fillStyle(hi,fade*.90).fillCircle(x-1,y-1,1.4+fade);}
 if(!hostile){const p=g.player||e;for(let i=0;i<(low?2:4);i++){const q=clamp(u*1.25-i*.1),x=e.x+(p.x-e.x)*q,y=e.y+(p.y-e.y)*q-24*Math.sin(q*Math.PI);diamond(fx,x,y,2.5+fade*2,fade,hi);}}
}
function drawCurrent(fx,g,low){
 const p=g.player;if(!p?.inCurrent)return;
 const o=(g.props||[]).find(o=>o.kind==='whirlpool'&&Math.hypot(p.x-o.x,p.y-o.y)<o.r+10);
 if(!o)return;
 const a=Math.atan2(p.y-o.y,p.x-o.x),n=low?2:5;
 for(let i=0;i<n;i++){const q=(g.t*2+i/n)%1,ang=a-q*.56,x=o.x+Math.cos(ang)*Math.hypot(p.x-o.x,p.y-o.y),y=o.y+Math.sin(ang)*Math.hypot(p.x-o.x,p.y-o.y)+8;
  fx.fillStyle(0x55bed3,(1-q)*.55).fillCircle(x,y,1.4+(1-q)*2);fx.fillStyle(0xeaffff,(1-q)*.8).fillCircle(x-.4,y-.6,.9);}
}
/** Draw to a dedicated Phaser.Graphics layer (e.g. depth 14). Does not clear it
 * and uses only stable Graphics primitives already used by the game. */
export function drawTerrainFeedback(fx,g,{reduced=false}={}){
 if(!fx||!g?.player)return 0;let drawn=0;
 const visible=(g.effects||[]).filter(x=>x?.ttl>0&&x.max>0&&isTerrainEffect(x));
 // Enemy spam must never drown the player's real terrain interaction cue.
 const friendly=visible.filter(e=>e.type!=='coral-threat').slice(-(reduced?3:5)),hostile=visible.filter(e=>e.type==='coral-threat').slice(-(reduced?2:3));
 for(const e of [...hostile,...friendly]){
  if(e.type==='terrain-pad')drawSpring(fx,g,e,reduced);
  else if(e.type==='coral-tide')drawTide(fx,g,e,reduced);
  else if(e.type==='coral-threat')drawTide(fx,g,e,reduced,true);
  else if(e.type==='terrain-fountain'||e.type==='coral-pearl')drawHeal(fx,g,e,reduced);
  else drawChest(fx,e,reduced);drawn++;
 }
 drawIce(fx,g,reduced);drawCurrent(fx,g,reduced);return drawn;
}
