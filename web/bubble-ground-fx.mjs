/** Render-only ground effects. The model's hazard radii and timing stay authoritative. */
const TAU=Math.PI*2,clamp01=n=>Math.max(0,Math.min(1,n));
export const GROUND_TEXTURES=['ice-track-a','ice-track-b','ice-track-c','ice-track-aurora','danger-amber','danger-violet','danger-frost'];
export const HAZARD_MATERIALS=['danger-v68-amber','danger-v68-spore','danger-v68-frost','danger-v68-coral'];
export function hazardMaterialAssets(stage,practice=false){const chapter=practice?1:Number(String(stage).split('-')[0]);return [HAZARD_MATERIALS[0],...({2:[HAZARD_MATERIALS[1]],3:[HAZARD_MATERIALS[2]],4:[HAZARD_MATERIALS[3]]}[chapter]||[])];}
export async function warmHazardArt(textures,pool,asset,ids){return Promise.allSettled(ids.map(async key=>{if(!textures.exists(key)){const image=await pool.request(asset(key),-1);if(!textures.exists(key))textures.addImage(key,image);}}));}
const stable=(a,b)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1;
export function iceStamp(z,glacier=false){
 const n=stable(z.x,z.y),variant=['ice-track-a','ice-track-b','ice-track-c'][Math.floor(n*3)];
 return {key:glacier?'ice-track-aurora':variant,diameter:z.r*2.08,rotation:(n-.5)*TAU,alpha:.92*clamp01(z.life/.72)};
}
const PALETTES={
 goo:['danger-amber',0xcd6942,0xffc276],elite:['danger-amber',0xb94c3e,0xffb359],hop:['danger-amber',0xc44b3e,0xffb461],
 boss:['danger-amber',0xb84447,0xff9a7e],trial:['danger-amber',0xa95635,0xffd17a],spore:['danger-violet',0x9b4267,0xffc0b5],freeze:['danger-frost',0x8657a3,0xffd1b2],coral:['danger-violet',0xb14778,0xffd7bd],splash:['danger-amber',0xc45e3e,0xffbc73]
};
export function dangerStyle(h){
 const [key,edge,highlight]=PALETTES[h.kind]||PALETTES.splash,lead=h.kind==='hop'&&Math.abs(h.warn-.39)<.03?.72:0,progress=clamp01((h.age+lead)/Math.max(.01,h.warn+lead)),fade=h.used?clamp01((h.life-h.age)/Math.max(.01,h.life-h.warn)):1;
 const material=h.kind==='freeze'?'frost':h.kind==='spore'?'spore':h.kind==='coral'?'coral':'amber';return {key,material:'danger-v68-'+material,edge,highlight,progress,fade,diameter:h.r*2,alpha:h.used?.44*fade:.52+.24*progress,materialAlpha:h.used?.88*fade:.56+.39*progress};
}
function arc(g,x,y,r,a,b){g.beginPath();g.arc(x,y,r,a,b,false);g.strokePath();}
export function drawDangerOverlay(g,h,style=dangerStyle(h),low=false){
 const {x,y,r}=h,{progress,edge,highlight,fade}=style;if(fade<=0||r<3)return;
 if(h.used){
  // Dissolve inward-to-outward, never outside the actual hazard radius.
  const p=1-fade,count=low?3:6;
  g.lineStyle(2,highlight,fade*.82).strokeCircle(x,y,r*(.62+.36*p));
  for(let i=0;i<count;i++){const a=i*TAU/count+.25,rr=r*(.26+.58*p),cx=x+Math.cos(a)*rr,cy=y+Math.sin(a)*rr,k=1.6+fade*2;g.fillStyle(highlight,fade*.75).fillTriangle(cx,cy,cx-Math.sin(a)*k-Math.cos(a)*k*1.4,cy+Math.cos(a)*k-Math.sin(a)*k*1.4,cx+Math.sin(a)*k-Math.cos(a)*k*1.4,cy-Math.cos(a)*k-Math.sin(a)*k*1.4);}
  return;
 }
 // Exact danger boundary stays continuous, with a subtle contrasting keyline.
 // Open sectors inside it provide the charge motion instead of a thick dark ring.
 g.lineStyle(1.8,0x53405b,.42).strokeCircle(x,y,r-.8);
 g.lineStyle(1.3,edge,.93).strokeCircle(x,y,r-1.0);
 const inset=Math.max(2,r-4),count=low?3:6;
 if(progress>.01){g.lineStyle(2.3,highlight,.98);arc(g,x,y,inset,-Math.PI/2,-Math.PI/2+TAU*Math.min(.999,progress));}
 // Frost shards, tide fins and amber warning chevrons are shape-coded, not just recolors.
 for(let i=0;i<count;i++){
  const a=i*TAU/count,co=Math.cos(a),si=Math.sin(a),outer=r-3,inner=Math.max(0,r-(h.kind==='freeze'?10:8)),k=low?2.2:3;
  const al=.40+.5*progress,color=i%2?edge:highlight;
  if(h.kind==='coral'){
   g.fillStyle(color,al).fillTriangle(x+co*inner,y+si*inner,x+co*outer-si*k,y+si*outer+co*k,x+co*(outer-2)+si*k,y+si*(outer-2)-co*k);
  }else if(h.kind==='freeze'){
   g.fillStyle(color,al).fillTriangle(x+co*inner,y+si*inner,x+co*outer-si*k,y+si*outer+co*k,x+co*outer+si*k,y+si*outer-co*k);
  }else{
   g.fillStyle(edge,al).fillTriangle(x+co*inner,y+si*inner,x+co*outer-si*k,y+si*outer+co*k,x+co*outer+si*k,y+si*outer-co*k);
  }
 }
}
export function drawChargeLane(g,x,y,tx,ty,width,progress,frost=false){
 const a=Math.atan2(ty-y,tx-x),len=Math.hypot(tx-x,ty-y);if(len<1)return;
 const co=Math.cos(a),si=Math.sin(a),edge=frost?0x8657a3:0xc76a48,shine=frost?0xffd7ed:0xffe3a8,p=clamp01(progress),w=width/2;
 g.fillStyle(edge,.08+.12*p).fillPoints([{x:x-si*w,y:y+co*w},{x:tx-si*w,y:ty+co*w},{x:tx+si*w,y:ty-co*w},{x:x+si*w,y:y-co*w}],true);
 g.lineStyle(1.5,edge,.86).lineBetween(x-si*w,y+co*w,tx-si*w,ty+co*w);g.lineStyle(1.5,edge,.86).lineBetween(x+si*w,y-co*w,tx+si*w,ty-co*w);
 g.lineStyle(3,shine,.45+.45*p).lineBetween(x,y,x+co*len*p,y+si*len*p);const n=Math.max(2,Math.floor(len/25));for(let i=1;i<=n;i++){const q=len*i/(n+1),cx=x+co*q,cy=y+si*q,s=5.5;g.lineStyle(2.5,shine,i/n<=p?.98:.45).lineBetween(cx-co*s-si*s,cy-si*s+co*s,cx,cy).lineBetween(cx,cy,cx-co*s+si*s,cy-si*s-co*s);}
}
export function drawIceBurst(g,x,y,r,alpha,low=false,kind='ice'){
 const n=low?5:9,ice=kind==='ice'||kind==='crystal',base=ice?0x55b9e4:0xe8948e,hi=ice?0xf1ffff:0xffddba;
 for(let i=0;i<n;i++){const a=i*TAU/n+.31,rr=r*(.5+(i%3)*.17),xx=x+Math.cos(a)*rr,yy=y+Math.sin(a)*rr,l=2.8+7*alpha,w=l*.42,c=Math.cos(a),s=Math.sin(a);g.fillStyle(base,alpha*.68).fillTriangle(xx+c*l,yy+s*l,xx-c*l*.65-s*w,yy-s*l*.65+c*w,xx-c*l*.65+s*w,yy-s*l*.65-c*w);g.fillStyle(hi,alpha*.95).fillTriangle(xx+c*l,yy+s*l,xx,yy,xx-c*l*.65-s*w,yy-s*l*.65+c*w);}
}

/** Friendly objects use dotted/leaf-like marks, never the red countdown used
 * by actual hazards. Healing progress is an arc at a FIXED radius; an expanding
 * circle used to imply an attack or a changing interaction area. */
const FRIENDLY={rink:0x568bb0,campfire:0xc59545,fountain:0x47a6a4,pad:0xd2a047,chest:0xca9a46,spore:0x9a7db6,whirlpool:0x5ecece,tidepool:0xffbc8d,pearlshrine:0xe9b3f2};
export function terrainCue(o,t=0,reduced=false){
 const radius=Math.max(4,Number(o.r)||10)+4,cool=!!o.used||t<Number(o.readyAt||0),color=FRIENDLY[o.kind]||0x83a580;
 const duration=['campfire','pearlshrine'].includes(o.kind)?.65:o.kind==='fountain'?.55:0;
 return {radius,cool,color,progress:duration?clamp01((Number(o.progress)||0)/duration):0,pulse:reduced?1:.88+.12*Math.sin(t*2.8)};
}
export function drawTerrainCue(g,o,t=0,reduced=false,player=null){
 const {radius:r,cool,color,progress,pulse}=terrainCue(o,t,reduced),x=o.x,y=o.y;
 // Small segments and diamonds sit around the real usable area. No flashy
 // warning color and no oversized circle obscuring the painted terrain object.
 const distance=player?Math.hypot(player.x-x,player.y-y):0,near=distance<r+30,always=['whirlpool','rink'].includes(o.kind);
 const n=reduced?3:4,soft=near?1:.50;
 // Quiet open arcs around scenery acknowledge availability; they never
 // resemble a hostile solid boundary. Actual recharge rotates inside the same area.
 if(!cool&&(near||always||o.kind==='chest')){
  g.lineStyle(near?1.9:1.25,color,.48*pulse*soft);
  for(let i=0;i<n;i++){const theta=i*TAU/n-.4+(always&&!reduced?t*.32:0);arc(g,x,y,r,theta,theta+TAU/n*.35);}
 }
 if(cool){
  const duration=o.kind==='pad'?9:o.kind==='tidepool'?11:0;
  if(!o.used&&duration&&near){const q=clamp01(1-(o.readyAt-t)/duration);g.lineStyle(2,0x778295,.47);arc(g,x,y,r,-Math.PI/2,-Math.PI/2+TAU*Math.max(.001,Math.min(.999,q)));}
  return;
 }
 if(near||o.kind==='chest')for(let i=0;i<(reduced?2:3);i++){
  const a=i*TAU/(reduced?2:3)+Math.PI/4,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
  g.fillStyle(0xfffbe5,.86*soft).fillCircle(px,py,2.35);g.fillStyle(color,.82*soft).fillCircle(px,py,1.25);
 }
 if(progress>0){g.lineStyle(4,0xfffce5,.86);arc(g,x,y,r+4,-Math.PI/2,-Math.PI/2+TAU*Math.min(.999,progress));g.lineStyle(2.1,color,1);arc(g,x,y,r+4,-Math.PI/2,-Math.PI/2+TAU*Math.min(.999,progress));}

}
