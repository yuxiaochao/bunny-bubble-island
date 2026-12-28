/** Original enemy sheets contain a neighboring tile below a few cutouts.
 * Register only the audited main-body rectangle, preserving original pixels.
 * Collision and game coordinates are deliberately unaffected. */
export const ENEMY_BODY_FRAME='enemy-body';
export const ENEMY_BODY_RECTS=Object.freeze({
 'angry-mint':[0,0,340,260],
 'angry-plum':[0,0,338,274],
 'angry-spitter':[0,0,322,272],
 'angry-elite':[0,0,326,280],
 'angry-charger':[0,0,340,269],
 'mush-witch':[0,0,325,319]
});
export function enemyBodyFrame(textures,key){
 const rect=ENEMY_BODY_RECTS[key];if(!rect||!textures?.exists(key))return undefined;
 const tex=textures.get(key);if(!tex)return undefined;
 if(tex.has(ENEMY_BODY_FRAME))return ENEMY_BODY_FRAME;
 const [x,y,w,h]=rect,source=tex.source?.[0];
 // Never apply coordinates for a different-sized or missing texture.
 if(!source||x+w>source.width||y+h>source.height)return undefined;
 return tex.add(ENEMY_BODY_FRAME,0,x,y,w,h)?ENEMY_BODY_FRAME:undefined;
}
/** Keep a compact damage badge above the character, within the play surface. */
export function damageBadgePosition(player,stage,shell,worldW,worldH){
 const scale=stage.width/worldW,left=stage.left-shell.left,top=stage.top-shell.top;
 const x=left+player.x/worldW*stage.width,y=top+player.y/worldH*stage.height-Math.max(30,32*scale);
 return {x:Math.max(left+31,Math.min(left+stage.width-31,x)),y:Math.max(top+17,y)};
}
