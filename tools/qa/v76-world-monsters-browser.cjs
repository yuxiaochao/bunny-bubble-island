/* Real mobile Chromium battle entry and rendering. Local HTTP shim exposes
 * read-only battle diagnostics plus a freeze used only for pixel comparisons.
 * Standard Playwright Chromium in CI; optional compact Chromium for local QA. */
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const compact=process.env.CHROMIUM_PATH?require(process.env.CHROMIUM_PATH):null;
const root=path.resolve(process.env.BUILD_ROOT||path.join(__dirname,'../../dist')),out=process.env.QA_OUTPUT||'/tmp/v76-monsters-browser';
fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa76={get g(){return g},get view(){return view},get scene(){return scene},get busy(){return loadingBusy},freeze(){loadingBusy=true},thaw(){loadingBusy=false}};');fs.createReadStream(f).pipe(res)});
const stages=Array.from({length:4},(_,i)=>[1,2,3].map(n=>(i+1)+'-'+n)).flat(),enemyIntroSeen=['mint','peach','plum','spitter','elite','hopper','splitter','protector','sporeling','mush-elite','ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','coral-crab','coral-jelly','coral-elite','coral-puffer',...stages.map(id=>'boss-'+id)];
const scenarios=[['1-1',390,760],['2-1',320,568],['3-1',390,760],['4-1',320,568]];
async function renderState(p){return p.evaluate(()=>{const {g,scene}=__qa76,c=scene.cameras.main,ground=scene.openGround;return {t:g.t,x:g.player.x,y:g.player.y,ground:ground.depth,scenery:scene.maps.scenery.size,live:g.enemies.length,visible:g.enemies.filter(e=>Math.abs(e.x-g.player.x)<170&&Math.abs(e.y-g.player.y)<g.height/2-36).map(e=>{const im=scene.maps.enemy.get(e.id);return {id:e.id,kind:e.kind,x:e.x,y:e.y,displayX:im?.x,displayY:im?.y,visible:im?.visible,active:im?.active,key:im?.texture.key,depth:im?.depth,frame:im?.frame?.name}})};});}
async function pixelWitness(p,stage,sign,id){
 const before=await p.evaluate(id=>{const {g,scene}=__qa76;__qa76.freeze();const e=g.enemies.find(e=>e.id===id);if(!e)throw Error('witness gone');e.x=g.player.x+100;e.y=g.player.y-55;e.state='chase';e.air=0;e.impact=0;e.flash=0;scene.draw();const img=scene.maps.enemy.get(id);return {depth:img.depth,floor:scene.openGround.depth,x:img.x-g.player.x+200,y:img.y-g.player.y+g.height/2,worldH:g.height,size:Math.max(img.displayWidth,img.displayHeight),key:img.texture.key,pool:scene.pools.enemy.length};},id);
 await p.waitForTimeout(150);const first=await p.locator('canvas').screenshot({path:path.join(out,stage+'-'+sign+'-body.png')});
 await p.evaluate(id=>__qa76.scene.maps.enemy.get(id).setVisible(false),id);
 await p.waitForTimeout(150);const second=await p.locator('canvas').screenshot({path:path.join(out,stage+'-'+sign+'-hidden.png')});
 const pixels=await p.evaluate(async ({a,b,m})=>{
  const image=src=>new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='data:image/png;base64,'+src});
  const [ia,ib]=await Promise.all([image(a),image(b)]),c=document.createElement('canvas');c.width=ia.width;c.height=ia.height;const cx=c.getContext('2d',{willReadFrequently:true});
  const x=Math.max(0,Math.floor((m.x-m.size*.65)*ia.width/400)),y=Math.max(0,Math.floor((m.y-m.size*.65)*ia.height/m.worldH)),w=Math.min(ia.width-x,Math.ceil(m.size*1.3*ia.width/400)),h=Math.min(ia.height-y,Math.ceil(m.size*1.3*ia.height/m.worldH));
  cx.drawImage(ia,0,0);const va=cx.getImageData(x,y,w,h).data;cx.clearRect(0,0,c.width,c.height);cx.drawImage(ib,0,0);const vb=cx.getImageData(x,y,w,h).data;
  let diff=0;for(let i=0;i<va.length;i+=4)if(Math.abs(va[i]-vb[i])+Math.abs(va[i+1]-vb[i+1])+Math.abs(va[i+2]-vb[i+2])>65)diff++;
  return diff;
 },{a:first.toString('base64'),b:second.toString('base64'),m:before});
 await p.evaluate(id=>{const {scene}=__qa76;scene.maps.enemy.get(id).setVisible(true);__qa76.thaw();},id);
 console.log(JSON.stringify({stage,sign,witness:id,pixels,...before}));
 if(process.env.EXPECT_OLD&&sign==='negative'){assert.ok(before.depth<before.floor,'reproduced old depth below terrain');assert.ok(pixels<15,'old model hidden in screenshot: '+pixels);}
 else{assert.ok(before.depth>before.floor,'sprite above ground');assert.ok(pixels>40,'real screenshot changes when actual body is hidden: '+pixels);}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const [stage,w,h] of scenarios.filter(c=>!process.env.QA_STAGE||process.env.QA_STAGE.split(',').includes(c[0]))){
  const b=await chromium.launch({headless:true,...(compact?{executablePath:await compact.executablePath(),args:compact.args}:{}),args:[...(compact?.args||[]),'--enable-unsafe-swiftshader']});
  try{const c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await c.addInitScript(profile=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(profile));},{stars:3000,runs:20,stageClears:stages,enemyIntroSeen,selected:{hero:'hero',bubble:'star'}});
   const p=await c.newPage(),errs=[],fails=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+':'+r.status())});
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();await p.locator('[data-action=map]').first().click();await p.locator('[data-island="'+stage[0]+'"]').click();await p.locator('[data-stage="'+stage+'"]').click();await p.locator('[data-action=weapon-confirm]').click();
   await p.waitForFunction(()=>window.__qa76?.view==='play'&&!__qa76.busy&&__qa76.g.world);
   await p.evaluate(()=>{const g=__qa76.g;g.player.inv=999;g.nextShot=Infinity;g.xpTier=100;});
   const first=await renderState(p);const canvas=await p.locator('canvas').boundingBox(),cdp=await c.newCDPSession(p),sx=canvas.x+canvas.width*.52,sy=canvas.y+canvas.height*.58;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx-70,y:sy-105,id:1}]});
   await p.waitForFunction(()=>__qa76.g.player.y<-720&&__qa76.g.player.x<-300&&__qa76.g.enemies.length>=3,null,{timeout:45000});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await p.waitForFunction(()=>__qa76.g.enemies.some(e=>e.kind!=='boss'&&e.y<-550&&Math.abs(e.x-__qa76.g.player.x)<170&&Math.abs(e.y-__qa76.g.player.y)<__qa76.g.height/2-36&&__qa76.scene.maps.enemy.get(e.id)?.visible),null,{timeout:16000});
   const negative=await renderState(p);assert.ok(negative.live>=3&&negative.visible.length);assert.ok(negative.t>first.t);
   // This is a naturally spawned body in the real running battle, not a fabricated sprite.
   const witness=negative.visible.find(e=>e.kind!=='boss'&&e.y<-510);assert.ok(witness,'actual spawn near negative camera');
   assert.ok(witness.visible&&witness.active&&witness.key&&!witness.key.startsWith('__'));
   if(!process.env.EXPECT_OLD)assert.ok(negative.visible.every(e=>e.key&&!e.key.startsWith('__')&&e.depth>negative.ground));
   await p.screenshot({path:path.join(out,stage+'-negative-active.png')});
   await pixelWitness(p,stage,'negative',witness.id);
   if(process.env.EXPECT_OLD){console.log(JSON.stringify({stage,first,negative,errs,fails}));continue;}
   // Jump only the camera/model player to the distant opposite quadrant; keep
   // all live enemies so normal culling/pooling and spawning must recover.
   const priorIds=await p.evaluate(()=>{const g=__qa76.g,ids=g.enemies.map(e=>e.id);g.player.x=1750;g.player.y=1750;g.nextSpawn=g.t;return ids;});
   await p.waitForFunction(ids=>__qa76.g.enemies.some(e=>!ids.includes(e.id)&&Math.abs(e.x-__qa76.g.player.x)<170&&Math.abs(e.y-__qa76.g.player.y)<__qa76.g.height/2-36),priorIds,{timeout:14000});
   const positive=await renderState(p),pos=positive.visible.find(e=>!priorIds.includes(e.id));assert.ok(pos?.visible&&pos.active&&pos.depth>positive.ground&&pos.key&&!pos.key.startsWith('__'));
   assert.ok(!positive.visible.some(e=>priorIds.includes(e.id)),'distant stale ordinary pool entries removed');
   await pixelWitness(p,stage,'positive',pos.id);
   // Scheduled elites and bosses also enter at this distant location with
   // actual world-space state/pose and matching hazards, not synthetic sprites.
   await p.evaluate(()=>{const g=__qa76.g;g.eliteSchedule=[g.t+.1];g.bossNext=g.t+.1;});
   await p.waitForFunction(()=>{const {g,scene}=__qa76,b=g.enemies.find(e=>e.kind==='boss'),n=g.enemies.find(e=>e.kind.includes('elite'));return b&&n&&scene.maps.enemy.get(b.id)?.visible&&scene.maps.enemy.get(n.id)?.visible;},null,{timeout:12000});
   const eliteBoss=await p.evaluate(()=>{const {g,scene}=__qa76;return g.enemies.filter(e=>e.kind==='boss'||e.kind.includes('elite')).map(e=>{const im=scene.maps.enemy.get(e.id);return {id:e.id,kind:e.kind,x:e.x,y:e.y,hp:e.hp,depth:im?.depth,visible:im?.visible,key:im?.texture.key}});});
   assert.ok(eliteBoss.some(e=>e.kind==='boss'&&e.visible&&e.depth===9&&e.key&&!e.key.startsWith('__')));
   assert.ok(eliteBoss.some(e=>e.kind.includes('elite')&&e.visible&&e.depth>positive.ground&&e.key&&!e.key.startsWith('__')));
   await p.waitForFunction(()=>{const {g,scene}=__qa76,b=g.enemies.find(e=>e.kind==='boss');return b?.visualCast&&g.hazards.some(h=>b.visualCast.impacts.some(i=>i.id===h.id))&&scene.maps.enemy.get(b.id)?.visible;},null,{timeout:15000});
   const cast=await p.evaluate(()=>{const {g,scene}=__qa76,b=g.enemies.find(e=>e.kind==='boss'),im=scene.maps.enemy.get(b.id);return {key:im.texture.key,frame:im.frame.name,depth:im.depth,visible:im.visible,attack:b.attack,hazards:g.hazards.filter(h=>b.visualCast.impacts.some(i=>i.id===h.id)).map(h=>({x:h.x,y:h.y,r:h.r,warn:h.warn,used:h.used}))};});
   assert.ok(cast.hazards.length>0&&cast.hazards.every(h=>h.x>1000&&h.y>1000),'hazards located beside distant player');
   await p.screenshot({path:path.join(out,stage+'-positive-boss.png')});
   console.log(JSON.stringify({stage,eliteBoss,cast}));
   assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({stage,w,h,first,negative,positive,errs,fails}));
  }finally{await b.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
