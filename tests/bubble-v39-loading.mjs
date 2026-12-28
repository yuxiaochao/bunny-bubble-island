import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {ImagePool,battleAssetsReady,prepareAssets,loadingView,paintLoading,LOADING_BEAR_FRAMES} from '../dist/bubble-loading.mjs';
import {asset,CARD_ART,homeAssets,battleTextures,battleUiAssets} from '../dist/bubble-assets-plan.mjs';
import {CARDS,RECIPES} from '../dist/bubble-model.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
import {WEAPONS} from '../dist/bubble-weapons.mjs';
import {GROUND_TEXTURES} from '../dist/bubble-ground-fx.mjs';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function manualImages(){
 const records=[],pending=new Map();let active=0,peak=0;
 const makeImage=()=>({complete:false,naturalWidth:0,decoding:'',fetchPriority:'',
  set src(url){this.url=url;if(!url)return;records.push(url);pending.set(url,this);active++;peak=Math.max(peak,active);},
  get src(){return this.url;},
  decode(){return new Promise((resolve,reject)=>{this.resolveDecode=()=>{active--;resolve();};this.rejectDecode=()=>{active--;reject(new Error('decode failed'));};});}
 });
 async function load(url,success=true){const im=pending.get(url);assert.ok(im,url+' queued');pending.delete(url);
  if(!success){active--;im.onerror();await tick();return;}im.complete=true;im.naturalWidth=90;im.onload();await tick();assert.ok(im.resolveDecode);im.resolveDecode();await tick();}
 return {records,pending,makeImage,load,peak:()=>peak};
}
function instantImages({fail=new Set()}={}){
 const requests=[],images=new Map();
 return {requests,images,makeImage:()=>({complete:false,naturalWidth:0,
  set src(url){this.url=url;if(!url)return;requests.push(url);images.set(url,this);queueMicrotask(()=>{if(fail.has(url)){this.onerror?.();return;}this.complete=true;this.naturalWidth=128;this.onload?.();});},
  get src(){return this.url;},decode:async()=>{}})};
}
test('V39 home preload includes selected partner and stage, not unrelated chapters; draw manifests include all cards/ingredients/results',()=>{
 const p={stageClears:['1-1','1-2','1-3','2-1'],selected:{hero:'cat',bubble:'rainbow'}};
 const home=homeAssets(p,'frost');
 for(const id of ['cat','weapon-rainbow','mush-swamp','mush-witch','home-v39-garden','home-v39-voyage','home-v39-practice','frost'])assert.ok(home.includes(id),id);
 for(const id of ['hero','bear','ice-palace','ice-dragon'])assert.ok(!home.includes(id));
 for(const c of Object.values(CARDS))assert.ok(CARD_ART.includes(c.art),c.art);
 for(const r of RECIPES)assert.ok(CARD_ART.includes(r.art),r.art);
 for(const w of Object.values(WEAPONS))assert.ok(CARD_ART.includes(w.art)&&CARD_ART.includes(w.evoArt));
 for(const s of CHAPTERS){const textures=battleTextures(s.id,'bear');assert.ok(textures.includes('guard-shell'));for(const id of GROUND_TEXTURES)assert.ok(textures.includes(id));}
 for(const id of new Set([...home,...CARD_ART,...LOADING_BEAR_FRAMES,...battleUiAssets('bear'),...battleTextures('3-3','bear')]))assert.ok(statSync(new URL('../dist/'+asset(id),import.meta.url)).size,id);
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.match(html,/rel="preload" as="image" href=".\/bubble-assets\/home-v39-garden.webp"/);assert.match(html,/bubble-loading\.css/);
});
test('V39 queue respects concurrency, shares exact promise, promotes upcoming battleground and waits for actual decode',async()=>{
 const f=manualImages(),pool=new ImagePool({concurrency:2,makeImage:f.makeImage,timeout:1000});
 const a=pool.request('a',-1),b=pool.request('b',-1),c=pool.request('c',-1),d=pool.request('d',-1);
 assert.deepEqual(f.records,['a','b']);assert.strictEqual(pool.request('d',3),d);assert.strictEqual(pool.request('a',3),a);
 await f.load('a');assert.deepEqual(f.records,['a','b','d']);assert.ok(pool.has('a'));assert.ok(!pool.has('d'));
 await f.load('b');assert.deepEqual(f.records,['a','b','d','c']);
 await f.load('d');await f.load('c');await Promise.all([a,b,c,d]);assert.equal(f.peak(),2);
 assert.strictEqual(await pool.request('a',1),pool.get('a'));assert.equal(f.records.length,4);
});
test('V39 gate deduplicates canvas and draw art, reuses same decoded image, advances only on verified successes, retries only failures',async()=>{
 const fail=new Set(['x-card-fail']),fake=instantImages({fail}),pool=new ImagePool({concurrency:3,makeImage:fake.makeImage,timeout:1000});
 const added=new Map(),textures={exists:k=>added.has(k),addImage:(k,image)=>added.set(k,image)};
 const url=k=>'x-'+k,progress=[],textureIds=['shared','field'],uiIds=['shared','card-ok','card-fail'];
 assert.ok(!battleAssetsReady(textures,textureIds,uiIds,pool,url));
 let result=await prepareAssets(textures,textureIds,uiIds,pool,url,(n,v)=>progress.push([n,v.completed,v.total]));
 assert.equal(result.total,4);assert.equal(result.completed,3);assert.deepEqual(result.failed,['card-fail']);assert.equal(result.progress,.75);assert.deepEqual(progress.map(x=>x[0]),[0,.25,.5,.75]);
 assert.strictEqual(added.get('shared'),fake.images.get('x-shared'));assert.equal(fake.requests.filter(k=>k==='x-shared').length,1);
 fail.clear();progress.length=0;result=await prepareAssets(textures,textureIds,uiIds,pool,url,(n)=>progress.push(n));
 assert.deepEqual(result.failed,[]);assert.deepEqual(progress,[.75,1]);assert.deepEqual(fake.requests.sort(),['x-card-fail','x-card-fail','x-card-ok','x-field','x-shared'].sort());
 assert.ok(battleAssetsReady(textures,textureIds,uiIds,pool,url));const count=fake.requests.length;await prepareAssets(textures,textureIds,uiIds,pool,url);assert.equal(fake.requests.length,count);
});
test('V39 already decoded image registration failure does not redownload asset; failure is visible and recovery reaches true 100%',async()=>{
 const fake=instantImages(),pool=new ImagePool({makeImage:fake.makeImage}),keys=new Set();let fail=true;
 const textures={exists:k=>keys.has(k),addImage(k,image){assert.ok(image.naturalWidth);if(!fail)keys.add(k);}};
 const resolve=k=>'test-'+k;
 const first=await prepareAssets(textures,['guard'],[],pool,resolve);assert.equal(first.progress,0);assert.deepEqual(first.failed,['guard']);assert.equal(fake.requests.length,1);
 fail=false;const second=await prepareAssets(textures,['guard'],[],pool,resolve);assert.equal(second.progress,1);assert.equal(fake.requests.length,1);
});
test('V39 bear loader lays out real running frames, true accessible progress, error retry and reduced-motion mode',()=>{
 const opts={name:'冰原<&',progress:.38,error:false,walkReady:true,winReady:true,asset};const html=loadingView(opts);
 assert.match(html,/冰原&lt;&amp;/);assert.match(html,/data-walk="ready"/);assert.match(html,/--load-progress:38%/);assert.match(html,/value="0.38"/);
 for(let n=0;n<4;n++)assert.match(html,new RegExp('v16-bear-run'+n+'\\.webp'));
 assert.match(loadingView({...opts,error:true}),/重新加载/);assert.match(loadingView({...opts,reduced:true}),/data-walk="idle"/);
 const values={},bar={value:0},travel={style:{setProperty:(key,value)=>values[key]=value}},number={textContent:''},note={textContent:''},panel={dataset:{loadState:'active',reduced:'no'},querySelector:s=>({'#load-progress':bar,'.load-travel':travel,'#load-number':number,'#load-note':note}[s])},root={querySelector:()=>panel};
 paintLoading(root,.62,{walkReady:true});assert.equal(bar.value,.62);assert.equal(values['--load-progress'],'62%');assert.equal(number.textContent,'62%');assert.equal(panel.dataset.loadState,'active');
 paintLoading(root,1,{finish:true,winReady:true});assert.equal(panel.dataset.loadState,'done');assert.equal(note.textContent,'准备好啦！');
 const css=readFileSync(new URL('../dist/bubble-loading.css',import.meta.url),'utf8');assert.match(css,/real-bear-frame/);assert.match(css,/prefers-reduced-motion/);
});
