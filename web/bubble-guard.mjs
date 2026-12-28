/** Player shield geometry follows the animated sprite rather than the hitbox. */
export function guardPose(hero,t,reduced=false){
 const size=hero==='cat'?{w:82,h:77,offset:-14}:hero==='bear'?{w:82,h:82,offset:-17}:{w:82,h:88,offset:-21};
 const breath=reduced?0:Math.sin(t*3)*.012;
 return {w:size.w*(1+breath),h:size.h*(1-breath),offset:size.offset,alpha:1};
}
/** Petal-like shards of the bubble shell, not a generic frost/hit ring. */
export function guardFragments(t,low=false){
 const a=Math.max(0,Math.min(1,t)),count=low?5:9;
 return Array.from({length:count},(_,i)=>{const angle=(i+.25)*Math.PI*2/count;return {x:Math.cos(angle)*(37+27*a),y:Math.sin(angle)*(34+24*a)-17,angle:angle+a*.65,size:Math.max(1,5*(1-a)),alpha:1-a};});
}
