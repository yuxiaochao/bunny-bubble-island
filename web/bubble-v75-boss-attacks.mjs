/** V75 authored Boss attack anticipation/release choreography.
 * Clock is derived from the hazards the model actually placed, including
 * staggered waves and timer offsets. Animation metadata is never used to
 * decide collisions, damage, immunity, movement, or the next attack.
 */
const finite=(n,f=0)=>Number.isFinite(n)?n:f;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=f=>f*f*(3-2*f);
const configs=Object.freeze({
 'angry-boss':          {chargeX:.14,chargeY:-.18,tilt:.07,releaseX:.16,releaseY:.06,lift:6,colour:0xffb762,motif:'slam'},
 'angry-boss-candy':    {chargeX:-.08,chargeY:.13,tilt:.17,releaseX:.13,releaseY:-.05,lift:4,colour:0xff9eac,motif:'scatter'},
 'angry-boss-star':     {chargeX:-.02,chargeY:.16,tilt:.03,releaseX:.22,releaseY:.09,lift:6,colour:0xeed079,motif:'stars'},
 'mush-captain':        {chargeX:.22,chargeY:-.22,tilt:.05,releaseX:-.04,releaseY:.15,lift:9,colour:0xf9bf70,motif:'leap'},
 'mush-witch':          {chargeX:.01,chargeY:-.05,tilt:.15,releaseX:.21,releaseY:.04,lift:5,colour:0xceb5ff,motif:'spores'},
 'mush-monarch':        {chargeX:-.06,chargeY:.10,tilt:.055,releaseX:.23,releaseY:.12,lift:5,colour:0xa9eda1,motif:'crown'},
 'ice-owl':             {chargeX:-.10,chargeY:.12,tilt:.045,releaseX:.24,releaseY:.03,lift:9,colour:0xc8f2ff,motif:'wings'},
 'ice-queen':           {chargeX:-.10,chargeY:.13,tilt:.045,releaseX:.19,releaseY:.14,lift:7,colour:0xcbc4ff,motif:'crystals'},
 'ice-dragon':          {chargeX:.12,chargeY:-.13,tilt:.12,releaseX:.20,releaseY:.08,lift:6,colour:0xa4defd,motif:'roar'},
 'coral-king':          {chargeX:-.07,chargeY:.10,tilt:.035,releaseX:.20,releaseY:-.03,lift:5,colour:0x83eac9,motif:'claws'},
 'coral-queen':         {chargeX:-.13,chargeY:.13,tilt:.04,releaseX:.24,releaseY:.04,lift:9,colour:0xdbbfff,motif:'tentacles'},
 'coral-dragon':        {chargeX:.10,chargeY:-.12,tilt:.15,releaseX:.16,releaseY:.12,lift:7,colour:0x91eced,motif:'tide'}
});
const phaseKeys=Object.freeze({
 'angry-boss-star':['enemy-form-star-guard'],
 'mush-captain':['enemy-form-mush-captain-2'],
 'mush-witch':['enemy-form-mush-witch-2'],
 'mush-monarch':['enemy-form-mush-monarch-2','enemy-form-mush-monarch-3'],
 'ice-queen':['enemy-form-ice-queen-2'],
 'ice-dragon':['enemy-form-ice-dragon-2','enemy-form-ice-dragon-3'],
 'coral-queen':['enemy-form-coral-queen-2'],
 'coral-dragon':['enemy-form-coral-dragon-2','enemy-form-coral-dragon-3']
});
const authoredV62=new Set(['ice-owl','coral-king']);
const stageArt=Object.freeze({'1-1':'angry-boss','1-2':'angry-boss-candy','1-3':'angry-boss-star','2-1':'mush-captain','2-2':'mush-witch','2-3':'mush-monarch','3-1':'ice-owl','3-2':'ice-queen','3-3':'ice-dragon','4-1':'coral-king','4-2':'coral-queen','4-3':'coral-dragon'});
const poseKeys=key=>['boss-v75-'+key+'-charge','boss-v75-'+key+'-release'];
export const BOSS_ATTACK_ART=Object.freeze(Object.keys(configs).filter(k=>!authoredV62.has(k)).flatMap(k=>[k,...(phaseKeys[k]||[])].flatMap(poseKeys)));
/** Required textures are scoped to the stage actually entered. Existing V62
 * boss atlases for owl and crab continue to use the existing asynchronous
 * optional loader with the original art fallback. */
export function bossAttackAssets(stageId,practice=false){
 if(practice)return [];
 const key=stageArt[String(stageId)];
 if(!key)return [];
 if(authoredV62.has(key))return [];
 return [key,...(phaseKeys[key]||[])].flatMap(poseKeys);
}
/** The renderer has no dependency on mutable hazard arrays. Trace timestamps
 * once when the attack enqueues its actual danger areas. Their clocks advance
 * once in the same simulation tick, hence the initial dt adjustment. */
export function captureBossCast(enemy,time,hazards,dt){
 const at=finite(time),step=Math.max(0,finite(dt)),impacts=hazards.filter(h=>Number.isFinite(h.warn)&&h.warn>=0).map(h=>({id:h.id,at:at+Math.max(0,h.warn-step),kind:h.kind})).sort((a,b)=>a.at-b.at);
 // A full danger queue is a legitimate attack attempt with no hit markers.
 // Keep a short visible preparation but never synthesize fake hit effects.
 const start=at,first=impacts[0]?.at??(at+.65),last=impacts.at(-1)?.at??first;
 return {sequence:enemy.attack,start,first,last,impacts,end:last+.62};
}
export function bossCastTimeline(e,g){
 if(e.kind!=='boss'||e.hp<=0)return null;
 const cast=e.visualCast,t=finite(g.t);
 if(!cast||cast.sequence!==e.attack||!Number.isFinite(cast.start+cast.first+cast.last+cast.end)||t<cast.start-1e-6||t>=cast.end)return null;
 const since=t-cast.start;
 if(t<cast.first-1e-7)return {state:'windup',progress:clamp(since/Math.max(.04,cast.first-cast.start)),impact:0,age:since,cast};
 const releaseEnd=cast.last+.22;
 let impulse=0;
 for(const h of cast.impacts){const age=t-h.at;if(age>=-1e-7&&age<.24)impulse=Math.max(impulse,Math.exp(-Math.max(0,age)*10));}
 if(t<releaseEnd)return {state:'attack',progress:clamp((t-cast.first)/Math.max(.22,releaseEnd-cast.first)),impact:impulse,age:t-cast.first,cast};
 return {state:'recover',progress:clamp((t-releaseEnd)/Math.max(.04,cast.end-releaseEnd)),impact:0,age:t-releaseEnd,cast};
}
export function bossAttackTexture(e,g,baseForm,state){
 const key=g.stage?.bossArt||'angry-boss';
 if(authoredV62.has(key)||!configs[key])return null;
 if(state==='windup')return poseKeys(baseForm)[0];
 if(state==='attack')return poseKeys(baseForm)[1];
 return null;
}
/** Weight-shift choreography appropriate to each specific creature. Pose
 * changes remain spatially close to the collision anchor so the warning
 * areas and hitboxes stay intuitive. Discrete artwork is selected separately. */
export function bossAttackBody(e,g,timeline,dirX=0,reduced=false){
 if(!timeline)return null;
 const spec=configs[g.stage?.bossArt||'angry-boss']||configs['angry-boss'],sign=dirX<-.1?-1:1;
 const f=smooth(timeline.progress),p=timeline.state==='attack'?Math.max(.38,timeline.impact):0;
 let sx=1,sy=1,lift=0,angle=0,offsetX=0;
 if(timeline.state==='windup'){
  sx=1+spec.chargeX*f;sy=1+spec.chargeY*f;angle=-sign*spec.tilt*f;
  lift=spec.motif==='leap'?-3*f:Math.min(3,spec.lift*.35)*f;
  offsetX=-sign*3*f;
 }else if(timeline.state==='attack'){
  sx=1+spec.releaseX*p;sy=1+spec.releaseY*p;angle=sign*spec.tilt*p*.64;lift=spec.lift*p;offsetX=sign*4*p;
 }else{
  const settle=1-f; sx=1+spec.releaseX*.35*settle;sy=1+spec.releaseY*.35*settle;lift=spec.lift*.30*settle;angle=sign*spec.tilt*.12*settle;offsetX=sign*2*settle;
 }
 if(reduced){sx=1+(sx-1)*.42;sy=1+(sy-1)*.42;angle*=.33;lift*=.35;offsetX*=.3;}
 return {sx,sy,lift,angle,offsetX,pulse:p,colour:spec.colour,motif:spec.motif};
}
/** Body-local accents at the *actual* impact time, not decorative ground
 * circles. Muted size and lifetime keep warning boundaries legible. */
export function drawBossAttackAccents(graphics,e,pose,reduced=false){
 const a=pose?.bossAttack;
 if(!graphics||!a||a.timeline.state!=='attack'||a.timeline.impact<=0)return;
 const intensity=a.timeline.impact,n=reduced?3:6,colour=a.colour;
 const cx=pose.x,cy=pose.y-e.r*.08,spread=e.r*(.67+.30*(1-intensity));
 // Stroke rays are small power flecks at the body boundary, never hazards.
 for(let i=0;i<n;i++){
  const angle=(-Math.PI*.87)+(Math.PI*1.74)*(i/(n-1));
  const angle2=angle+(a.motif==='scatter'?(.28*(i%2?1:-1)):0);
  const x=cx+Math.cos(angle2)*spread,y=cy+Math.sin(angle2)*spread*.73;
  const s=2+4*intensity;
  if(a.motif==='spores'||a.motif==='tentacles')graphics.fillStyle(colour,intensity*.42).fillCircle(x,y,s*.74);
  else if(a.motif==='crystals'||a.motif==='stars'||a.motif==='crown')graphics.fillStyle(colour,intensity*.64).fillTriangle(x-s,y,x,y-s*1.8,x+s,y).fillTriangle(x-s,y,x,y+s*1.8,x+s,y);
  else graphics.lineStyle(2.5,colour,intensity*.5).lineBetween(x,y,x+Math.cos(angle2)*s*2.2,y+Math.sin(angle2)*s*2.2);
 }
}
