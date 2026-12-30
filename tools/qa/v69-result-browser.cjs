const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;const {executablePath,args}=sp;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../../dist'),out=process.env.QA_OUTPUT||'/tmp/v69-result-browser';
fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const p=path.resolve(dir,'.'+(decodeURIComponent(new URL(req.url,'http://localhost').pathname)==='/'?'/index.html':decodeURIComponent(new URL(req.url,'http://localhost').pathname)));if(!p.startsWith(dir+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(p)]||'application/octet-stream');if(p.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(p,'utf8').replace('if(failed.length){loadingBusy=false','if(failed.length){window.__qaFailed=failed;loadingBusy=false')+'\nwindow.__combatQA={get game(){return g},get view(){return view},get scene(){return scene},get actor(){return visibleSpineBear(scene)?scene.spineBear.placement:null},get audio(){return audio?.state},setView,beginOutcome};');fs.createReadStream(p).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;let b;try{
for(const [width,height] of [[390,760],[320,568]]) {
 b=await chromium.launch({executablePath:await executablePath(),args:[...args,'--enable-unsafe-swiftshader'],headless:true});
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.route('https://**/*',r=>r.abort());
 await c.addInitScript(()=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:3000,adventurerXP:1000,stageClears:['1-1','1-2','1-3','2-1','2-2'],enemyIntroSeen:['mint','peach','plum','spitter','elite','hopper','splitter','sporeling','protector','mush-elite','boss-2-3'],selected:{hero:'hero',bubble:'star'}}));});
 const page=await c.newPage(),errors=[],fails=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+' '+r.status())});
 page.on('requestfailed',r=>console.log('request failed',r.url(),r.failure()?.errorText));await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('.home-version').waitFor();assert.equal(await page.locator('.home-version').textContent(),'V69');
 await page.locator('[data-action=map]').click();
 await page.locator('[data-island="2"]').click();
 await page.locator('[data-stage="2-3"]').click();await page.locator('[data-action=weapon-confirm]').click({timeout:20000});
 try{await page.waitForFunction(()=>['play','enemy-intro'].includes(window.__combatQA?.view),null,{timeout:40000});const skip=page.locator('[data-action=enemy-intro-skip]:visible');if(await skip.count())await skip.click();await page.waitForFunction(()=>window.__combatQA?.view==='play',null,{timeout:12000});}catch(e){console.log('failed state',await page.evaluate(()=>({failed:window.__qaFailed,view:window.__combatQA?.view,body:document.body.innerText.slice(0,900)})),errors,fails);await page.screenshot({path:path.join(out,width+'-failure.png')});throw e;}console.log('entered',width,await page.evaluate(()=>({spine:!!__combatQA.actor,stage:__combatQA.game.stageId,view:__combatQA.view})));
 const canvas=await page.locator('canvas').boundingBox(),dash=await page.locator('#dash-button').boundingBox(),half={x:canvas.x+canvas.width*.55,y:canvas.y+canvas.height*.64};
 const client=await c.newCDPSession(page);const touch=(id,x,y)=>({x,y,id,radiusX:3,radiusY:3,force:.8});
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(0,half.x,half.y)]});
 await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch(0,half.x+45,half.y-10)]});
 const pre=await page.evaluate(()=>({x:__combatQA.game.player.x,dashes:__combatQA.game.stats.dashes}));
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(0,half.x+45,half.y-10),touch(1,dash.x+dash.width/2,dash.y+dash.height/2)]});
 await page.waitForFunction(n=>__combatQA.game.stats.dashes>n,pre.dashes);
 await page.screenshot({path:path.join(out,width+'-dash.png')});
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const post=await page.evaluate(()=>({x:__combatQA.game.player.x,start:__combatQA.game.player.dashStartX,dashes:__combatQA.game.stats.dashes,audio:__combatQA.audio}));assert.equal(post.dashes,pre.dashes+1);assert.ok(post.x>=post.start);
 // Controlled scenarios, through the real model and scene; no production hooks or cloud writes.
 const state=await page.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs?v=690');const g=__combatQA.game,p=g.player;g.enemies=[];g.bubbles=[];g.events=[];g.effects=[];g.hazards=[];g.nextSpawn=Infinity;g.nextEvent=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.eliteSchedule=[];p.inv=10;p.x=200;p.y=g.height*.72;const e=addEnemy(g,200,g.height*.42,'hopper');e.hp=18;e.max=18;e.speed=0;e.state='hop-windup';e.timer=.60;e.tx=p.x;e.ty=p.y;e.jumpStartX=e.x;e.jumpStartY=e.y;g.bubbles.push({id:g.id++,x:e.x,y:e.y,r:10,life:1,damage:3,weapon:'star',kind:'normal',vx:0,vy:-4,hit:[],pierce:0,bounces:0,gen:0,canSplit:false,canChain:false});return {id:e.id};});
 await page.waitForFunction(id=>{const g=__combatQA.game;return g.effects.some(f=>f.type==='hit'&&f.damage===3)&&g.enemies.find(e=>e.id===id)?.state==='hop-windup';},state.id);
 await page.screenshot({path:path.join(out,width+'-windup-hit.png')});
 await page.waitForFunction(id=>__combatQA.game.enemies.find(e=>e.id===id)?.state==='hop',state.id,{timeout:5000});
 await page.screenshot({path:path.join(out,width+'-hop.png')});
 const bossId=await page.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs?v=690');const g=__combatQA.game,p=g.player;g.enemies=[];g.bubbles=[];g.effects=[];g.hazards=[];const e=addEnemy(g,200,g.height*.40,'boss');e.hp=Math.floor(e.max*.66);e.bossPhase=1;e.phaseGateUntil=g.t+1.45;e.speed=0;g.bossId=e.id;g.bossSpawned=true;return e.id;});
 await page.waitForFunction(id=>{const e=__combatQA.game.enemies.find(e=>e.id===id),img=__combatQA.scene.maps.enemy.get(id);return e?.bossPhase===2&&img?.texture.key==='enemy-form-mush-monarch-2';},bossId);
 await page.screenshot({path:path.join(out,width+'-phase2.png')});
 await page.evaluate(id=>{const g=__combatQA.game,e=g.enemies.find(e=>e.id===id);g.bubbles.push({id:g.id++,x:e.x,y:e.y,r:10,life:1,damage:99,weapon:'star',kind:'normal',vx:1,vy:0,hit:[],pierce:0,bounces:0,gen:0,canSplit:false,canChain:false});},bossId);
 await page.waitForFunction(()=>__combatQA.game.effects.some(f=>f.type==='deflect'&&f.blocked));
 await page.screenshot({path:path.join(out,width+'-deflect.png')});
 // Ensure visual ghost and reward expire during the existing outcome clock.
 await page.evaluate(id=>{const g=__combatQA.game,e=g.enemies.find(e=>e.id===id);g.enemies=[e];e.bossPhase=3;e.hp=1;e.shield=false;e.wardIds=[];e.phaseGateUntil=0;g.bubbles.push({id:g.id++,x:e.x,y:e.y,r:10,life:1,damage:3,weapon:'star',kind:'normal',vx:1,vy:0,hit:[],pierce:0,bounces:0,gen:0,canSplit:false,canChain:false});},bossId);
 await page.waitForFunction(()=>__combatQA.view==='outcome');
 await page.screenshot({path:path.join(out,width+'-victory.png')});
 await page.waitForFunction(()=>__combatQA.view==='over',null,{timeout:10000});const reward=await page.evaluate(()=>localStorage.getItem('bubble-island.profile.v2'));await page.locator('[data-result-tab=build]').click();assert.equal(await page.locator('[data-result-panel=build]').isVisible(),true);await page.screenshot({path:path.join(out,width+'-result-build.png')});await page.locator('[data-result-tab=stats]').click();assert.equal(await page.locator('[data-result-panel=stats]').isVisible(),true);await page.screenshot({path:path.join(out,width+'-result-stats.png')});await page.locator('[data-result-tab=loot]').click();assert.equal(await page.locator('[data-result-panel=loot]').isVisible(),true);await page.screenshot({path:path.join(out,width+'-result-loot.png')});assert.equal(await page.evaluate(()=>localStorage.getItem('bubble-island.profile.v2')),reward,'tab does not settle twice');
 assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,post,confirmedDamage:true,windupPreserved:true,hop:true,phase2:true,deflect:true,won:true,errors,fails}));await b.close();b=null;
}
}finally{if(b)await b.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
