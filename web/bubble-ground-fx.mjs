/** Render-only ground effects. The model's hazard radii and timing stay authoritative. */
const TAU=Math.PI*2,clamp01=n=>Math.max(0,Math.min(1,n));
export const GROUND_TEXTURES=['ice-track-a','ice-track-b','ice-track-c','ice-track-aurora','danger-amber','danger-violet','danger-frost'];
const stable=(a,b)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1;
export function iceStamp(z,glacier=false){
 const n=stable(z.x,z.y),variant=['ice-track-a','ice-track-b','ice-track-c'][Math.floor(n*3)];
 return {key:glacier?'ice-track-aurora':variant,diameter:z.r*2.08,rotation:(n-.5)*TAU,alpha:.92*clamp01(z.life/.72)};
}
const PALETTES={
 goo:['danger-amber',0xcd6942,0xffc276],elite:['danger-amber',0xb94c3e,0xffb359],hop:['danger-amber',0xc44b3e,0xffb461],
 boss:['danger-amber',0xb84447,0xff9a7e],trial:['danger-amber',0xa95635,0xffd17a],spore:['danger-violet',0x9b4267,0xffc0b5],freeze:['danger-frost',0x8657a3,0xffd1b2],splash:['danger-amber',0xc45e3e,0xffbc73]
};
export function dangerStyle(h){
 const [key,edge,highlight]=PALETTES[h.kind]||PALETTES.splash,lead=h.kind==='hop'&&Math.abs(h.warn-.39)<.03?.72:0,progress=clamp01((h.age+lead)/Math.max(.01,h.warn+lead)),fade=h.used?clamp01((h.life-h.age)/Math.max(.01,h.life-h.warn)):1;
 return {key,edge,highlight,progress,fade,diameter:h.r*2,alpha:h.used?.8*fade:.80+.20*progress};
}
function arc(g,x,y,r,a,b){g.beginPath();g.arc(x,y,r,a,b,false);g.strokePath();}
export function drawDangerOverlay(g,h,style=dangerStyle(h),low=false){
 const {x,y,r}=h,{progress,edge,highlight,fade}=style;if(fade<=0)return;
 if(h.used){
  const p=1-fade;
  g.lineStyle(2.4,highlight,fade*.9).strokeCircle(x,y,r*(.82+.26*p));
  const count=low?4:7;for(let i=0;i<count;i++){const a=i*TAU/count+.25,rr=r*(.38+.57*p),cx=x+Math.cos(a)*rr,cy=y+Math.sin(a)*rr;g.fillStyle(highlight,fade*.75).fillTriangle(cx,cy,cx-Math.sin(a)*3-Math.cos(a)*5,cy+Math.cos(a)*3-Math.sin(a)*5,cx+Math.sin(a)*3-Math.cos(a)*5,cy-Math.cos(a)*3-Math.sin(a)*5);}
  return;
 }
 // The continuous outer outline is the actual danger boundary; an inset
 // bright arc fills clockwise with the countdown, never expanding the hit area.
 g.lineStyle(3.1,0x663b53,.55).strokeCircle(x,y,r-1.4);
 g.lineStyle(1.8,edge,.98).strokeCircle(x,y,r-1.1);
 g.lineStyle(2.4,0xfff0cd,.32+.20*progress).strokeCircle(x,y,r-4.5);
 if(progress>.01){g.lineStyle(3.5,highlight,.97);arc(g,x,y,Math.max(3,r-4.5),-Math.PI/2,-Math.PI/2+TAU*Math.min(.999,progress));}
 const count=low?4:Math.max(4,Math.min(8,Math.round(r/9)));
 for(let i=0;i<count;i++){const a=i*TAU/count,co=Math.cos(a),si=Math.sin(a),l=r-5,tip=r-10;g.fillStyle(edge,.65+.32*progress).fillTriangle(x+co*tip,y+si*tip,x+co*l-si*3.3,y+si*l+co*3.3,x+co*l+si*3.3,y+si*l-co*3.3);}
}
export function drawChargeLane(g,x,y,tx,ty,width,progress,frost=false){
 const a=Math.atan2(ty-y,tx-x),len=Math.hypot(tx-x,ty-y);if(len<1)return;
 const co=Math.cos(a),si=Math.sin(a),edge=frost?0x8657a3:0xc76a48,shine=frost?0xffd7ed:0xffe3a8,p=clamp01(progress),w=width/2;
 g.fillStyle(edge,.17+.12*p).fillPoints([{x:x-si*w,y:y+co*w},{x:tx-si*w,y:ty+co*w},{x:tx+si*w,y:ty-co*w},{x:x+si*w,y:y-co*w}],true);
 g.lineStyle(1.8,edge,.86).lineBetween(x-si*w,y+co*w,tx-si*w,ty+co*w);g.lineStyle(1.8,edge,.86).lineBetween(x+si*w,y-co*w,tx+si*w,ty-co*w);
 const n=Math.max(2,Math.floor(len/25));for(let i=1;i<=n;i++){const q=len*i/(n+1),cx=x+co*q,cy=y+si*q,s=5.5;g.lineStyle(2.5,shine,i/n<=p?.98:.45).lineBetween(cx-co*s-si*s,cy-si*s+co*s,cx,cy).lineBetween(cx,cy,cx-co*s+si*s,cy-si*s-co*s);}
}
export function drawIceBurst(g,x,y,r,alpha,low=false,kind='ice'){
 const n=low?5:9,ice=kind==='ice'||kind==='crystal',base=ice?0x55b9e4:0xe8948e,hi=ice?0xf1ffff:0xffddba;
 for(let i=0;i<n;i++){const a=i*TAU/n+.31,rr=r*(.5+(i%3)*.17),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr,l=2.8+7*alpha,w=l*.42,c=Math.cos(a),s=Math.sin(a);g.fillStyle(base,alpha*.68).fillTriangle(xx+c*l,yy+s*l,xx-c*l*.65-s*w,yy-s*l*.65+c*w,xx-c*l*.65+s*w,yy-s*l*.65-c*w);g.fillStyle(hi,alpha*.95).fillTriangle(xx+c*l,yy+s*l,xx,yy,xx-c*l*.65-s*w,yy-s*l*.65+c*w);}
}
