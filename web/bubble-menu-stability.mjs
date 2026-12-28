/** Keep intra-panel state updates visually continuous on small mobile browsers. */
const CONTAINERS=['.shop-items','.shop-scroll','.settings-scroll','.result-scroll','.rank-scroll','.cart-scroll','.trial-hall-body','.gear-scroll','.hero-awake-scroll','.lab-body','.research-scroll','.book-scroll','.archive-scroll','.weapons-scroll','.garden-scroll','.cards','.overlay-scroll'];
export function captureMenuScroll(root){
 if(!root)return null;const positions={};
 for(const name of CONTAINERS){const node=root.querySelector?.(name);if(node)positions[name]=Math.max(0,Number(node.scrollTop)||0);}
 return {top:Math.max(0,Number(root.scrollTop)||0),positions};
}
export function restoreMenuScroll(root,bookmark){
 if(!root||!bookmark)return;
 root.scrollTop=bookmark.top;
 for(const [name,top] of Object.entries(bookmark.positions||{})){const node=root.querySelector?.(name);if(node)node.scrollTop=top;}
}
