/** Combat feedback uses confirmed model events. No extra damage, randomness,
 * hitstop, collision changes, or screen-wide obscuring overlays. */
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const TAU=Math.PI*2;
const PALETTES={star:[0xffca58,0xfff3bf],crystal:[0x66c8e8,0xe8fbff],giant:[0xf6ab68,0xffe6aa],ice:[0x67c7ed,0xe4faff],rainbow:[0xd5a1ed,0xffd8e8],pink:[0xec91bd,0xffe9d9],normal:[0x88cfeb,0xeaffff]};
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
  diamond(fx,x,y,q,1+life*(heavy?2.8:1.7),(heavy?6:4)*life+1,i%2?color:light,alpha);
 }
 if(heavy&&!blocked)fx.lineStyle(1.6,color,alpha*.45).strokeCircle(e.x,e.y,7+age*14);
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
export function drawCombatFeedback(fx,e,reduced=false,visualAge=0){
 if(visualAge>0)e={...e,ttl:Math.max(0,e.ttl-visualAge)};
 if(['hit','deflect','cast','rescue','elite-reward','boss-reward'].includes(e.type)&&e.ttl<=0)return true;
 if(e.type==='hit'||e.type==='deflect')return drawImpact(fx,e,reduced);
 if(e.type==='cast')return drawCast(fx,e,reduced);
 if(['rescue','elite-reward','boss-reward'].includes(e.type))return drawRescueBurst(fx,e,reduced);
 return false;
}
