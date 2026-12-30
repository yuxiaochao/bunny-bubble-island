/** Keep intra-panel state updates visually continuous, including keyboard
 * focus and any nested horizontal/vertical scrolling, on mobile browsers. */
const CONTAINERS=['.shop-items','.shop-scroll','.settings-scroll','.result-scroll','.rank-scroll','.cart-scroll','.trial-hall-body','.gear-scroll','.hero-awake-scroll','.lab-body','.research-scroll','.book-scroll','.archive-scroll','.weapons-scroll','.garden-scroll','.cards-panel','.cards','.overlay-scroll'];
function activeIdentity(root){
 const el=root.ownerDocument?.activeElement;
 if(!el||!root.contains?.(el)||el===root)return null;
 const entries=Array.from(el.attributes||[]).filter(a=>a.name.startsWith('data-')&&a.value!=='').map(a=>[a.name,a.value]);
 if(el.id)return {id:el.id};
 return entries.length?{entries}:null;
}
export function captureMenuScroll(root){
 if(!root)return null;const positions={},horizontal={};
 for(const name of CONTAINERS){const node=root.querySelector?.(name);if(node){positions[name]=Math.max(0,Number(node.scrollTop)||0);horizontal[name]=Math.max(0,Number(node.scrollLeft)||0);}}
 return {top:Math.max(0,Number(root.scrollTop)||0),positions,horizontal,focus:activeIdentity(root)};
}
export function restoreMenuScroll(root,bookmark){
 if(!root||!bookmark)return;
 if(bookmark.focus&&root.querySelectorAll){
  const f=bookmark.focus;
  const candidate=Array.from(root.querySelectorAll('button,input,[tabindex],[id]')).find(e=>!e.disabled&&(f.id?e.id===f.id:f.entries.every(([k,v])=>e.getAttribute(k)===v)));
  candidate?.focus?.({preventScroll:true});
 }
 root.scrollTop=bookmark.top;
 for(const [name,top] of Object.entries(bookmark.positions||{})){const node=root.querySelector?.(name);if(node){node.scrollTop=top;if(bookmark.horizontal?.[name]!==undefined)node.scrollLeft=bookmark.horizontal[name];}}
}
