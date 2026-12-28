/** Menu illustrations should remain useful during cold loads. Embedded tiny
 * previews use the same original art, never a generic substitute. High-res
 * canvas textures and gameplay manifests are unchanged. */
import {ART_PREVIEWS,RESEARCH_VARIANTS} from './bubble-art-preview.mjs?v=50.1';
const fileName=url=>String(url||'').split(/[?#]/,1)[0].split('/').pop();
const prefix='./bubble-assets/';
export function researchArtwork(url){const name=fileName(url);return RESEARCH_VARIANTS[name]?prefix+RESEARCH_VARIANTS[name]:url;}
export function artworkPreview(url){return ART_PREVIEWS[fileName(url).replace(/^menu-v45-/,'')]||null;}
export function researchWarmPlan(facilities,research,draft={},current='none'){
 const rows=Object.entries(research),group=draft?.facility||facilities[0]?.id;
 const selected=research[draft?.id]?.art||research[current]?.art||'bubble';
 const core=[...new Set(['ui-v41-back','star','voyage-seed',selected,...facilities.map(f=>f.art),...rows.filter(([,r])=>r.facility===group).map(([,r])=>r.art),'bubble'])];
 return {core,other:[...new Set(rows.map(([,r])=>r.art))].filter(id=>!core.includes(id))};
}
/** Safe to call on every menu redraw; previews disappear individually on load,
 * without re-rendering a panel or interfering with scroll/tap state. */
export function decorateMenuArtwork(root){
 for(const img of root?.querySelectorAll?.('img[src]')||[]){
  const src=img.getAttribute('src');if(img.dataset.artSource===src)continue;
  img.dataset.artSource=src;
  const preview=artworkPreview(src);
  if(img.complete&&img.naturalWidth>0){delete img.dataset.artPreview;img.style.removeProperty('--art-preview');continue;}
  if(preview){img.dataset.artPreview='pending';img.style.setProperty('--art-preview',`url("${preview}")`);}
  const finish=()=>{if(img.getAttribute('src')!==src)return;delete img.dataset.artPreview;img.style.removeProperty('--art-preview');};
  // `load` fires only on successfully decoded displayable images. Failed full
  // requests retain the real tiny artwork instead of painting a broken icon.
  img.addEventListener('load',finish,{once:true});
  if(img.complete&&img.naturalWidth>0)finish();
 }
}
