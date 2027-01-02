/** Combat feedback uses confirmed model events. No extra damage, randomness,
 * hitstop, collision changes, or screen-wide obscuring overlays. */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const TAU=Math.PI*2;
const PALETTES={star:[0xffca58,0xfff3bf],crystal:[0x66c8e8,0xe8fbff],giant:[0xf6ab68,0xffe6aa],ice:[0x67c7ed,0xe4faff],rainbow:[0xd5a1ed,0xffd8e8],pink:[0xec91bd,0xffe9d9],normal:[0x88cfeb,0xeaffff]};
export const WEAPON_CONTACT=Object.freeze({
 star:{hold:.027,squash:.13,recoil:4,flash:0xffe6b0},
 crystal:{hold:.042,squash:.19,recoil:6,flash:0xe4fbff},
 giant:{hold:.067,squash:.30,recoil:9,flash:0xffdfab},
 ice:{hold:.041,squash:.17,recoil:4,flash:0xcdf7ff},
 rainbow:{hold:.029,squash:.14,recoil:5,flash:0xffd9f1}
});
export function contactPose(e,t,reduced=false){
 const spec=WEAPON_CONTACT[e.impactWeapon]||{hold:0,squash:.17,recoil:5,flash:0xffe4bf},age=Math.max(0,t-(Number.isFinite(e.impactAt)?e.impactAt:t-.15+(e.impact||0))),hold=reduced?0:spec.hold;
 const strength=clamp(1-Math.max(0,age-hold)/Math.max(.001,.15-hold),0,1);
 if(!(e.impact>0))return {...spec,hold,strength:0};
 return {...spec,hold,strength:strength*(reduced?.6:1)};
}
export function impactPose(e,reduced=false){
 const life=clamp(e.ttl/Math.max(.001,e.max),0,1),age=1-life;
 const amount=Number(e.damage)||0,heavy=amount>=2,blocked=e.blocked===true;
 const a=Math.atan2(Number(e.dy)||0,Number.isFinite(e.dx)?e.dx:1),r=(blocked?12:heavy?24:15)*(0.25+.75*Math.sqrt(age));
 const [color,light]=blocked?[0x8adac8,0xf2fff2]:(PALETTES[e.kind]||PALETTES.normal);
 return {age,life,heavy,blocked,color,light,r,a,count:reduced?3:heavy?6:4};
}
function diamond(fx,x,y,a,w,h,color,alpha){
 const ux=Math.cos(a),uy=Math.sin(a),vx=-uy,vy=ux;
 fx.fillStyle(color,alpha).fillTriangle(x+ux*h,y+uy*h,x+vx*w,y+vy*w,x-ux*h,y-uy*h);
 fx.fillTriangle(x-ux*h,y-uy*h,x-vx*w,y-vy*w,x+ux*h,y+uy*h);
}
export function drawImpact(fx,e,reduced=false){
 const {life,age,heavy,blocked,color,light,r,a,count}=impactPose(e,reduced);
 if(life<=0)return true;
 // Compact hit-point glint, then fragments travel along actual shot direction.
 // Blocked attacks use a distinct teal deflection, never a damage burst.
 const alpha=life*.87,center=1.5+life*(heavy?5:3);
 if(age<.35)diamond(fx,e.x,e.y,a,center*.65,center*1.35,light,alpha);
 for(let i=0;i<count;i++){
  const q=a+(blocked?Math.PI:0)+(i-(count-1)/2)*.61;
  const x=e.x+Math.cos(q)*r,y=e.y+Math.sin(q)*r;
  const tint=e.kind==='rainbow'?[0xffc5d9,0xffde83,0x9de4ac,0x9cdcf5,0xd3a5ff][i%5]:i%2?color:light;diamond(fx,x,y,q,1+life*(heavy?2.8:1.7),(e.kind==='crystal'?9:heavy?6:4)*life+1,tint,alpha);
 }
 if(heavy&&!blocked){if(e.kind==='giant'){fx.lineStyle(2.6,color,alpha*.66).strokeEllipse(e.x,e.y+2,14+age*38,10+age*26);fx.lineStyle(1.2,light,alpha*.8).strokeEllipse(e.x,e.y+2,11+age*32,7+age*21);}else if(e.kind==='ice'){for(let i=0;i<(reduced?3:5);i++){const q=i*TAU/(reduced?3:5);diamond(fx,e.x+Math.cos(q)*r*.68,e.y+Math.sin(q)*r*.68,q,2,3+life*5,light,alpha*.7);}}else fx.lineStyle(1.6,color,alpha*.45).strokeCircle(e.x,e.y,7+age*14);}
 return true;
}
export function drawCast(fx,e,reduced=false){
 const a=Math.atan2(Number(e.dy)||0,Number.isFinite(e.dx)?e.dx:1),life=clamp(e.ttl/e.max,0,1),age=1-life,[c,l]=PALETTES[e.kind]||PALETTES.normal;
 for(let i=0;i<(reduced?2:4);i++){
  const q=a+(i-1.5)*.48,x=e.x+Math.cos(q)*(5+age*11),y=e.y+Math.sin(q)*(5+age*11);
  diamond(fx,x,y,q,1.2,2+3*life,i%2?c:l,life*.78);
 }
 return true;
}
/** Ribbon lies behind the body and is clipped to the actual travelled path. */
export function dashTrailPose(p,reduced=false){
 if(!(p.dash>0))return null;
 const dx=p.x-(p.dashStartX??p.x),dy=p.y-(p.dashStartY??p.y),dist=Math.hypot(dx,dy);
 if(dist<.5)return null;
 const len=Math.min(dist,reduced?24:65),ux=dx/dist,uy=dy/dist;
 return {x:p.x,y:p.y+8,ux,uy,len,alpha:clamp(p.dash/.1,0,1)};
}
export function drawDashTrail(fx,p,reduced=false){
 const t=dashTrailPose(p,reduced);if(!t)return;
 const {x,y,ux,uy,len,alpha}=t,vx=-uy,vy=ux;
 for(let i=0;i<(reduced?2:3);i++){
  const offset=(i-1)*10,w=4-i*.55,tx=x-ux*len*(.65+i*.12)+vx*offset,ty=y-uy*len*(.65+i*.12)+vy*offset;
  fx.fillStyle(i===1?0xffffff:0x9de5f0,alpha*(i===1?.66:.37)).fillTriangle(x+vx*(offset+w),y+vy*(offset+w),x+vx*(offset-w),y+vy*(offset-w),tx,ty);
 }
}
export function drawRescueBurst(fx,e,reduced=false){
 const life=clamp(e.ttl/e.max,0,1),age=1-life,boss=e.type==='boss-reward',elite=e.type==='elite-reward';
 const count=reduced?5:boss?14:elite?9:6,rad=(boss?71:elite?44:25)*Math.sqrt(age)+6;
 const color=boss?0xffd574:elite?0xe7c4ff:0xffda83;
 // A warm cloud of sparkling bubble fragments, not a red damage warning.
 for(let i=0;i<count;i++){
  const q=i*TAU/count+e.x*.017,x=e.x+Math.cos(q)*rad,y=e.y+Math.sin(q)*rad*.78-age*10;
  const r=(boss?4:elite?3.1:2.4)*life+1;
  fx.fillStyle(color,life*.24).fillCircle(x,y,r*1.5);
  diamond(fx,x,y,q+.7,r*.7,r*1.6,i%2?color:0xfff9e2,life*.83);
 }
 return true;
}
// Actual rain impact metadata comes from the model. First-frame trails reach the
// confirmed impact point at the same time as HP changes; the falling fragments
// and afterglow dissipate without applying phantom damage.
const RAIN_COLORS=[0xf889ba,0xffc357,0x68daa6,0x64c9ff,0xb49af7];
function rainStar(fx,x,y,size,col,alpha){
 for(let i=0;i<5;i++){const a=-Math.PI/2+i*TAU/5,b=a+TAU/10,c=a+TAU/5;fx.fillStyle(col,alpha).fillTriangle(x,y,x+Math.cos(a)*size,y+Math.sin(a)*size,x+Math.cos(b)*size*.39,y+Math.sin(b)*size*.39);fx.fillTriangle(x,y,x+Math.cos(b)*size*.39,y+Math.sin(b)*size*.39,x+Math.cos(c)*size,y+Math.sin(c)*size);}
}
export function drawRainstorm(fx,e,reduced=false){
 if(e.type!=='rainstorm'||e.kind!=='rainbow'||!Number.isFinite(e.r))return false;
 const life=clamp(e.ttl/e.max,0,1),age=1-life,r=e.r;if(life<=0)return true;
 const actual=e.impacts||[],n=reduced?(r>=90?6:4):(r>=90?12:8),glow=Math.min(1,life*1.7);
 // Match radius exactly, but avoid red hazard rings or opaque fills.
 fx.fillStyle(0xc7b6ff,.12*glow).fillCircle(e.x,e.y,r);
 fx.lineStyle(1.1,0xd4c1ff,.32*glow).strokeCircle(e.x,e.y,r);
 for(let i=0;i<n;i++){
  const target=actual[i],q=i*2.39996,rho=r*(.20+.65*Math.sqrt((i+.5)/n));
  const x=e.x+(target?target.x:Math.cos(q)*rho),y=e.y+(target?target.y:Math.sin(q)*rho);
  const col=RAIN_COLORS[i%5],alpha=glow*(target ? 1 : .85),height=(reduced?44:72)*(1-age*.52),size=(target?13:9)*(1-age*.35);
  if(age<.43){fx.lineStyle(target?9:6,col,alpha*.42).lineBetween(x-8,y-height,x,y);fx.lineStyle(target?3.6:2.5,col,alpha*.94).lineBetween(x-7,y-height,x,y);fx.lineStyle(1.3,0xfffcf1,alpha*.95).lineBetween(x-6,y-height,x,y);}
  const fall=age<.25?0:Math.min(12,(age-.25)*22);fx.fillStyle(col,alpha*.22).fillCircle(x,y+fall,size*1.05);rainStar(fx,x,y+fall,size,col,alpha);rainStar(fx,x,y+fall,size*.52,0xfffbec,alpha*.96);
  if(target&&age<.45){const rad=7+age*27;fx.lineStyle(2.4,col,glow*.9).strokeCircle(x,y,rad);}
  if(!reduced&&age>.16){for(let j=0;j<3;j++){const a=q+j*TAU/3,rr=age*17;fx.fillStyle(col,life*.7).fillCircle(x+Math.cos(a)*rr,y+Math.sin(a)*rr,1.4);}}
 }
 return true;
}
/** Incoming and outgoing streaks meet exactly at a real world turn. */
export function drawRicochet(fx,e,reduced=false){
 if(e.type!=='ricochet-turn')return false;
 const life=clamp(e.ttl/e.max,0,1),age=1-life;if(life<=0)return true;
 const [col,light]=PALETTES[e.kind]||PALETTES.star;
 const a=Math.atan2(e.fromVY||0,e.fromVX||1),b=Math.atan2(e.dy||0,e.dx||1);
 const length=(reduced?17:26)*(1-age*.6),x=e.x,y=e.y;
 fx.lineStyle(3.2,col,life*.63).lineBetween(x-Math.cos(a)*length,y-Math.sin(a)*length,x,y);
 fx.lineStyle(3.5,light,life*.95).lineBetween(x,y,x+Math.cos(b)*length,y+Math.sin(b)*length);
 fx.lineStyle(1.4,col,life*.82).lineBetween(x+Math.cos(b)*length,y+Math.sin(b)*length,x+Math.cos(b+.65)*length*.52,y+Math.sin(b+.65)*length*.52);
 fx.lineStyle(1.4,col,life*.82).lineBetween(x+Math.cos(b)*length,y+Math.sin(b)*length,x+Math.cos(b-.65)*length*.52,y+Math.sin(b-.65)*length*.52);
 diamond(fx,x,y,b,3+life*3,5+life*5,light,life*.96);
 if(!reduced)for(let i=0;i<4;i++){const q=b+(i-1.5)*.62,dist=10+age*18;diamond(fx,x+Math.cos(q)*dist,y+Math.sin(q)*dist,q,2,3+life*2,col,life*.64);}
 return true;
}
/** A returning bubble keeps a gold/icy double streak for its entire real
 * ricochet segment, including when it comes back into the mobile viewport. */
export function drawRicochetTrail(fx,b,t,reduced=false){
 if(!(b.worldRicochetUntil>t))return false;
 const a=Math.atan2(b.vy,b.vx),dx=Math.cos(a),dy=Math.sin(a),r=(b.r||8),len=reduced?14:27,fade=Math.min(1,(b.worldRicochetUntil-t)*4);
 const [col,light]=PALETTES[b.weapon]||PALETTES.star;
 for(let i of [-1,1]){const x=b.x-dy*i*r*.65,y=b.y+dx*i*r*.65;fx.lineStyle(2.2,i===1?light:col,fade*.86).lineBetween(x-dx*len,y-dy*len,x,y);}
 if(!reduced)diamond(fx,b.x-dx*(len+5),b.y-dy*(len+5),a,2,4,light,fade*.72);
 return true;
}
export function drawCombatFeedback(fx,e,reduced=false,visualAge=0){
 if(visualAge>0)e={...e,ttl:Math.max(0,e.ttl-visualAge)};
 if(['hit','deflect','cast','rescue','elite-reward','boss-reward'].includes(e.type)&&e.ttl<=0)return true;
 if(drawRainstorm(fx,e,reduced)||drawRicochet(fx,e,reduced))return true;
 if(e.type==='hit'||e.type==='deflect')return drawImpact(fx,e,reduced);
 if(e.type==='cast')return drawCast(fx,e,reduced);
 if(['rescue','elite-reward','boss-reward'].includes(e.type))return drawRescueBurst(fx,e,reduced);
 return false;
}
