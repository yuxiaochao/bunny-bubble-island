import {bossCastTimeline} from './bubble-v75-boss-attacks.mjs?v=542';
/** Six authored atlases, each with four independent poses.
 * The new art is optional rendering data: any missing or malformed atlas falls
 * back to the existing original pose without blocking the game. */
const dimensions=Object.freeze({
 'enemy-v62-crab':[256,256,1.08],
 'enemy-v62-king':[256,256,1.10],
 'enemy-v62-king-phase2':[256,256,1.12],
 'enemy-v62-owl':[256,195,1.16],
 'enemy-v62-owl-phase2':[256,216,1.17],
 'enemy-v62-jelly':[256,256,1.12]
});
export const ENEMY_AUTHORED_ATLASES=Object.freeze(Object.keys(dimensions));
export function enemyAuthoredAssets(stageId,practice=false){
 if(practice)return [];
 const stage=String(stageId);
 if(stage==='3-1')return ['enemy-v62-owl','enemy-v62-owl-phase2'];
 if(stage==='4-1')return ['enemy-v62-crab','enemy-v62-jelly','enemy-v62-king','enemy-v62-king-phase2'];
 if(stage.startsWith('4-'))return ['enemy-v62-crab','enemy-v62-jelly'];
 return [];
}
const keyFor=(e,g)=>{
 if(e.kind==='coral-crab')return 'enemy-v62-crab';
 if(e.kind==='coral-jelly')return 'enemy-v62-jelly';
 if(e.kind==='boss'){const phase=e.bossPhase>1?'-phase2':'';
  if(g.stage?.bossArt==='coral-king')return 'enemy-v62-king'+phase;
  if(g.stage?.bossArt==='ice-owl')return 'enemy-v62-owl'+phase;
 }
 return null;
};
export function authoredEnemyPose(e,g,record,state,reduced=false){
 const key=keyFor(e,g);if(!key||['transform','guard','frozen','rescue'].includes(state))return null;
 const age=Number(record.stateAge)||0,attackAge=Number.isFinite(record.attackAge)?record.attackAge:10;
 let frame=0;
 // A warning/attack pose remains readable in reduced motion; only the repeating
 // locomotion cycle is suppressed. Use actual model attack timer, not guessed HP.
 const cast=bossCastTimeline(e,g);
 if(cast){
  frame=cast.state==='windup'?2:cast.state==='attack'||cast.state==='recover'&&cast.progress<.24?3:0;
 }else if(key.startsWith('enemy-v62-owl')&&e.attack>0&&attackAge<1.45){
  // Ice line hazards start to resolve at 1.10s, and ripple until 1.38s.
  frame=attackAge<1.10?2:3;
 }else if(key.startsWith('enemy-v62-king')&&e.state==='boss-recover'&&age<.28)frame=3;
 else if(state==='windup')frame=2;
 else if(state==='attack')frame=key==='enemy-v62-jelly'&&age<.14?2:3;
 else if(state==='move'&&!reduced)frame=Math.floor(g.t*(key.includes('owl')?4.8:key.includes('jelly')?3.8:5.5)+(e.phase||0)*.4)%2;
 else if(state==='idle'&&!reduced&&(key.includes('owl')||key.includes('jelly')))frame=Math.floor(g.t*2.5+(e.phase||0)*.4)%2;
 return {key,frame,scale:dimensions[key][2]};
}
export function enemyAuthoredFrame(textures,key,index){
 const size=dimensions[key];if(!size||!Number.isInteger(index)||index<0||index>3||!textures?.exists(key))return null;
 const tex=textures.get?.(key),[w,h]=size,src=tex?.source?.[0];
 if(!src||src.width!==w*2||src.height!==h*2)return null;
 const name='motion-'+index;
 if(!tex.has(name)&&!tex.add(name,0,(index%2)*w,Math.floor(index/2)*h,w,h))return null;
 return name;
}
export async function warmEnemyAuthoredArt(textures,pool,asset,ids){
 // Shared ImagePool keeps cold loading bounded. Required battle assets have
 // higher priority; a missing atlas never blocks the normal sprite fallback.
 const results=await Promise.allSettled(ids.map(async key=>{
  if(!textures.exists(key)){const image=await pool.request(asset(key),-1);if(!textures.exists(key))textures.addImage(key,image);}
  return enemyAuthoredFrame(textures,key,0)!==null;
 }));
 return results.every(r=>r.status==='fulfilled'&&r.value);
}
