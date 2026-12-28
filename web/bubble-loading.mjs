/** V39: shared, bounded image decoder. Download once per URL, reuse HTMLImageElement
 * as both the browser-cache warmup and source of the live Phaser texture. */
const clamp01=n=>Math.max(0,Math.min(1,Number(n)||0));
export class ImagePool {
 constructor({concurrency=4,backgroundConcurrency=concurrency,makeImage=()=>new globalThis.Image(),timeout=22000}={}){
  this.concurrency=Math.max(1,Math.min(6,Number(concurrency)||4));this.makeImage=makeImage;this.timeout=timeout;
  this.entries=new Map();this.queue=[];this.active=0;this.order=0;this.backgroundActive=0;this.backgroundConcurrency=Math.max(1,Math.min(this.concurrency,Number(backgroundConcurrency)||this.concurrency));
 }
 has(url){return this.entries.get(url)?.state==='ready';}
 get(url){return this.has(url)?this.entries.get(url).image:null;}
 request(url,priority=0){
  if(typeof url!=='string'||!url)return Promise.reject(new Error('missing-image-url'));
  let entry=this.entries.get(url);
  if(entry){
   if(entry.state==='queued'){entry.priority=Math.max(entry.priority,priority);this.pump();}
   else if(entry.state==='loading'&&priority>entry.priority){entry.priority=priority;if(entry.background&&priority>=0){entry.background=false;this.backgroundActive--;}if(entry.image&&'fetchPriority' in entry.image)entry.image.fetchPriority=priority>1?'high':'auto';this.pump();}
   return entry.promise;
  }
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});
  entry={url,priority,order:this.order++,state:'queued',image:null,promise,resolve,reject};
  this.entries.set(url,entry);this.queue.push(entry);this.pump();return promise;
 }
 prefetch(urls,priority=-1){return Promise.allSettled([...new Set(urls)].map(url=>this.request(url,priority)));}
 pump(){
  while(this.active<this.concurrency&&this.queue.length){
   this.queue.sort((a,b)=>b.priority-a.priority||a.order-b.order);
   const next=this.queue[0];if(next.priority<0&&this.backgroundActive>=this.backgroundConcurrency)break;
   const entry=this.queue.shift();entry.state='loading';entry.background=entry.priority<0;if(entry.background)this.backgroundActive++;this.active++;void this.load(entry);
  }
 }
 async load(entry){
  let img,timer,done=false;
  try{
   img=this.makeImage();entry.image=img;
   if('decoding' in img)img.decoding='async';
   if('fetchPriority' in img)img.fetchPriority=entry.priority>1?'high':entry.priority<0?'low':'auto';
   const loaded=new Promise((resolve,reject)=>{
    img.onload=()=>resolve();
    img.onerror=()=>reject(new Error('image-load:'+entry.url));
    img.src=entry.url;
    if(img.complete&&img.naturalWidth>0)resolve();
   });
   const decoded=loaded.then(async()=>{
    if(!img.naturalWidth)throw new Error('image-empty:'+entry.url);
    if(typeof img.decode==='function'){
     try{await img.decode();}catch(error){
      // Some browsers report an SVG decode error even while native image is
      // ready. A loaded SVG with dimensions still renders; raster cannot.
      if(!/\.svg(?:\?|$)/i.test(entry.url)||!img.complete||!img.naturalWidth)throw error;
     }
    }
   });
   await Promise.race([decoded,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('image-timeout:'+entry.url)),this.timeout);})]);
   entry.state='ready';done=true;entry.resolve(img);
  }catch(error){
   entry.state='failed';this.entries.delete(entry.url);entry.reject(error);
   if(img){img.onload=null;img.onerror=null;try{img.src='';}catch{}}
  }finally{
   clearTimeout(timer);if(img&&done){img.onload=null;img.onerror=null;}
   this.active--;if(entry.background)this.backgroundActive--;this.pump();
  }
 }
}
export const makeImagePool=options=>new ImagePool(options);
export const LOADING_BEAR_FRAMES=Object.freeze(['bear-idle','bear-run0','bear-run1','bear-run2','bear-run3','bear-win']);
export function loadTasks(textureIds,uiIds,asset,pool,textures){
 const textureKeys=new Set(textureIds),groups=new Map();
 // Group by URL as well as ID; the same artwork may be requested as card,
 // result portrait and texture. One successful completion means *all*
 // consumers for this URL are ready, including texture registration.
 for(const id of [...textureIds,...uiIds]){
  const url=asset(id);let group=groups.get(url);if(!group){group={url,keys:new Set(),ids:new Set(),ui:false};groups.set(url,group);}
  group.ids.add(id);if(textureKeys.has(id))group.keys.add(id);if(uiIds.includes(id))group.ui=true;
 }
 return [...groups.values()].map(group=>{
  const keys=[...group.keys],ready=keys.every(key=>textures.exists(key))&&(!group.ui||pool.has(group.url));
  return {...group,keys,ids:[...group.ids],ready};
 });
}
export function battleAssetsReady(textures,textureIds,uiIds,pool,asset){return loadTasks(textureIds,uiIds,asset,pool,textures).every(item=>item.ready);}
export async function prepareAssets(textures,textureIds,uiIds,pool,asset,onProgress=()=>{}){
 const tasks=loadTasks(textureIds,uiIds,asset,pool,textures),total=tasks.length,failed=[];
 let completed=tasks.filter(t=>t.ready).length;
 const emit=()=>onProgress(total?completed/total:1,{completed,total});
 emit();
 await Promise.all(tasks.filter(t=>!t.ready).map(async item=>{
  try{
   const image=await pool.request(item.url,3);
   for(const key of item.keys){
    if(!textures.exists(key))textures.addImage(key,image);
    if(!textures.exists(key))throw new Error('texture-register:'+key);
   }
   if(!pool.has(item.url))throw new Error('image-not-ready:'+item.url);
   completed++;emit();
  }catch{failed.push(...item.ids);}
 }));
 return {failed:[...new Set(failed)],completed,total,progress:total?completed/total:1};
}
function safe(text){return String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function loadingView({name='',progress=0,error=false,reduced=false,walkReady=false,winReady=false,asset}){
 const pct=Math.floor(clamp01(progress)*100);
 return `<section class="illustrated-panel load-panel load-journey" data-load-state="${error?'error':'active'}" data-walk="${!reduced&&walkReady?'ready':'idle'}" data-win="${winReady?'ready':'idle'}" data-reduced="${reduced?'yes':'no'}" aria-label="加载冒险资源"><h2>${error?'资源还没到齐':'正在准备冒险'}</h2><p class="load-destination">${safe(name)}</p><div class="load-travel" style="--load-progress:${pct}%"><span class="load-peak peak-a"></span><span class="load-peak peak-b"></span><div class="load-road"><span class="load-road-fill"></span><span class="load-road-step s1"></span><span class="load-road-step s2"></span><span class="load-road-step s3"></span><span class="load-finish" aria-hidden="true">★</span><div class="load-runner" aria-hidden="true"><span class="load-foot-shadow"></span><div class="load-bear"><img class="load-bear-idle" src="${safe(asset('bear-idle'))}" alt=""><div class="load-bear-walk">${[0,1,2,3].map(n=>`<img src="${safe(asset('bear-run'+n))}" alt="">`).join('')}</div><img class="load-bear-win" src="${safe(asset('bear-win'))}" alt=""></div></div></div></div><progress max="1" value="${clamp01(progress)}" id="load-progress" aria-label="实际资源加载进度"></progress><div class="load-status"><strong id="load-number">${pct}%</strong><span id="load-note" aria-live="polite">${error?'网络不稳定，可以重试或返回。':'正在加载地图与魔法'}</span></div>${error?`<div class="menu-buttons"><button class="primary" data-action="load-retry">重新加载</button><button class="secondary back-action" data-action="load-back"><img src="${safe(asset('ui-v41-back'))}" alt=""><span>返回</span></button></div>`:''}</section>`;
}
export function paintLoading(root,progress,{finish=false,walkReady=false,winReady=false}={}){
 const panel=root?.querySelector('.load-journey');if(!panel)return false;
 const p=clamp01(progress),pct=Math.floor(p*100),bar=panel.querySelector('#load-progress');
 if(bar)bar.value=p;
 panel.querySelector('.load-travel')?.style.setProperty('--load-progress',pct+'%');
 const number=panel.querySelector('#load-number');if(number)number.textContent=pct+'%';
 if(walkReady&&panel.dataset.reduced!=='yes')panel.dataset.walk='ready';if(winReady)panel.dataset.win='ready';
 if(finish&&panel.dataset.loadState==='active'&&p===1){
  panel.dataset.loadState='done';const note=panel.querySelector('#load-note');if(note)note.textContent='准备好啦！';
 }
 return true;
}
