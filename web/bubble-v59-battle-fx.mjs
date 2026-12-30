/** Brief post-card protection is a gold foot halo and orbiting sparkles, not
 * a second shield. Use the rendered rig's clamped placement when available;
 * no collision radius, duration, or combat state is changed. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function cardGracePose(p,t,placement=null,reduced=false){
 const remaining=clamp(Number(p.cardGrace)||0,0,.8),fade=Math.min(1,remaining/.16),phase=reduced?0:t*5;
 return {x:placement?.x??p.x,y:placement?.y??p.y+16,fade,phase,progress:remaining/.8};
}
export function drawCardGrace(fx,p,t,placement=null,reduced=false){
 const {x,y,fade,phase,progress}=cardGracePose(p,t,placement,reduced);if(!fade)return;
 fx.lineStyle(2.4,0xffedaf,fade*.9).strokeEllipse(x,y-2,45,14);
 fx.lineStyle(1,0xfff9dc,fade*.75).strokeEllipse(x,y-2,52,20);
 // Bright petal/spark shapes outline protection without obscuring the body.
 const count=reduced?3:5;
 for(let i=0;i<count;i++){const q=i*2*Math.PI/count+phase,cx=x+Math.cos(q)*(24+progress*3),cy=y-30+Math.sin(q)*24,k=1.5+progress*.8;fx.fillStyle(0xffe4a1,fade*.68);fx.fillTriangle(cx-k,cy,cx,cy-2*k,cx+k,cy);fx.fillTriangle(cx-k,cy,cx,cy+2*k,cx+k,cy);fx.fillStyle(0xfffdf0,fade*.9).fillCircle(cx,cy,.8);}
}

/** Fusion identity is already shown full-size in the theater and HUD toast.
 * The battle echo must never cover the hero's face or drown enemy telegraphs. */
export function drawFusionPulse(fx,e,reduced=false){
 const fade=clamp(e.ttl/Math.max(.001,e.max),0,1),progress=1-fade;
 const color=e.kind==='gold'?0xf7d472:0xcfa3ef,light=e.kind==='gold'?0xfff2bb:0xf7dfff;
 const radius=20+progress*58,x=e.x,y=e.y+10;
 fx.fillStyle(color,fade*.10).fillEllipse(x,y,radius*2,radius*.74);
 fx.lineStyle(2.4,light,fade*.78).strokeEllipse(x,y,radius*2,radius*.72);
 const n=reduced?5:9;
 for(let i=0;i<n;i++){
  const q=i*Math.PI*2/n+progress*.3,px=x+Math.cos(q)*radius,py=y+Math.sin(q)*radius*.38,k=1.2+fade*2;
  fx.fillStyle(i%2?color:light,fade*.83).fillTriangle(px-k,py,px,py-k*2,px+k,py);fx.fillTriangle(px-k,py,px,py+k*2,px+k,py);
 }
}
