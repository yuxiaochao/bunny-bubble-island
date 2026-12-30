const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),sp=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist'),out=process.env.QA_OUTPUT||'/tmp/v62-qa';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa62={get g(){return g},get view(){return view},get scene(){return scene}};');fs.createReadStream(f).pipe(res)});
const stages=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3'];
const cases=[[390,760,'4-1'],[320,568,'4-1'],[390,760,'3-1'],[320,568,'3-1'],[320,568,'4-1',true]];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [width,height,stage,fallback=false] of cases){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});try{
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('https://**/*',r=>r.abort());if(fallback)await c.route('**/enemy-v62-*.webp',r=>r.abort());
 await c.addInitScript(p=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(p));},{stars:3000,stageClears:stages,enemyIntroSeen:['mint','peach','plum','spitter','elite','coral-crab','coral-jelly','coral-elite','coral-puffer','boss-4-1','ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','boss-3-1'],selected:{hero:'hero',bubble:'star'}});
 const p=await c.newPage(),errs=[],fails=[],requests=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+': '+r.status())});p.on('request',r=>{if(r.url().includes('enemy-v62-'))requests.push(r.url().split('/').pop())});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V62');await p.locator('[data-action=map]').click();await p.locator('[data-island="'+stage[0]+'"]').click();await p.locator('[data-stage="'+stage+'"]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa62.view==='play',null,{timeout:40000});
 const ids=stage==='4-1'?['enemy-v62-crab','enemy-v62-jelly','enemy-v62-king','enemy-v62-king-phase2']:['enemy-v62-owl','enemy-v62-owl-phase2'];
 if(!fallback)await p.waitForFunction(ids=>ids.every(k=>__qa62.scene.textures.exists(k)),ids,{timeout:15000});
 // Use actual addEnemy and movement model, controlled placement and HP only.
 const kind=stage==='4-1'?'coral-crab':'boss',atlas=stage==='4-1'?'enemy-v62-crab':'enemy-v62-owl';
 const enemy=await p.evaluate(async kind=>{const {addEnemy}=await import('/bubble-model.mjs?v=620');const g=__qa62.g,p=g.player;g.enemies=[];g.bubbles=[];g.hazards=[];g.effects=[];g.nextSpawn=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];p.inv=100;p.x=325;p.y=g.height*.70;const e=addEnemy(g,80,g.height*.35,kind);e.timer=10;e.hp=e.max;if(kind==='boss'){g.bossId=e.id;g.bossSpawned=true;}return e.id;},kind);
 const get=()=>p.evaluate(id=>{const e=__qa62.g.enemies.find(e=>e.id===id),img=__qa62.scene.maps.enemy.get(id);return {t:__qa62.g.t,x:e?.x,y:e?.y,state:e?.state,hp:e?.hp,key:img?.texture.key,frame:img?.frame.name,phase:e?.bossPhase,visible:img?.visible};},enemy);
 if(fallback){await p.waitForFunction(id=>__qa62.scene.maps.enemy.get(id)?.texture.key==='coral-crab',enemy);assert.equal((await get()).key,'coral-crab');console.log(JSON.stringify({width,height,stage,fallback:true,requests,errs,fails}));assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);continue;}
 const first=await get();const motion=[];
 for(let k=0;k<9;k++){await p.waitForTimeout(110);motion.push(await get());}
 assert.ok(motion.some(q=>q.key===atlas&&q.frame==='motion-0'));assert.ok(motion.some(q=>q.key===atlas&&q.frame==='motion-1'));assert.ok(motion.some(q=>Math.hypot(q.x-first.x,q.y-first.y)>2));
 const capture=async (id,name,key,frame)=>{await p.waitForFunction(({id,key,frame})=>{const o=__qa62.scene.maps.enemy.get(id);return o?.texture.key===key&&(!frame||o.frame.name===frame);},{id,key,frame},{timeout:8000});await p.screenshot({path:path.join(out,width+'-'+stage+'-'+name+'.png')});};
 await capture(enemy,'move',atlas,'motion-0');
 if(kind==='coral-crab'){
  await p.evaluate(id=>{const g=__qa62.g,e=g.enemies.find(e=>e.id===id);g.player.x=e.x+110;g.player.y=e.y;e.timer=.01;},enemy);
  await capture(enemy,'crab-windup',atlas,'motion-2');await capture(enemy,'crab-attack',atlas,'motion-3');
  const jelly=await p.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs?v=620');const g=__qa62.g,p=g.player;g.enemies=[];g.hazards=[];const e=addEnemy(g,p.x-150,p.y,'coral-jelly');e.timer=.32;return e.id;});
  await capture(jelly,'jelly-cast','enemy-v62-jelly','motion-3');
 }
 const boss=stage==='4-1'?await p.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs?v=620');const g=__qa62.g,p=g.player;g.enemies=[];g.hazards=[];p.x=200;p.y=g.height*.72;const e=addEnemy(g,200,g.height*.30,'boss');g.bossId=e.id;g.bossSpawned=true;e.timer=.05;return e.id;}):enemy;
 if(kind==='boss')await p.evaluate(id=>{__qa62.g.enemies.find(e=>e.id===id).timer=.05;},boss);
 const bossAtlas=stage==='4-1'?'enemy-v62-king':'enemy-v62-owl',original=stage==='4-1'?'enemy-form-coral-king-2':'enemy-form-ice-owl-2';
 await capture(boss,'boss-charge',bossAtlas,'motion-2');await capture(boss,'boss-attack',bossAtlas,'motion-3');
 await p.evaluate(id=>{const g=__qa62.g,e=g.enemies.find(e=>e.id===id);e.hp=Math.floor(e.max*.5);e.phaseGateUntil=g.t+1.45;e.timer=1.55;},boss);
 await capture(boss,'phase-gate',original);
 // Model has actually advanced to phase 2. Let the guard expire and set up
 // a subsequent authentic attack cycle; phase2 cannot use phase1 art.
 await p.waitForFunction(id=>{const g=__qa62.g,e=g.enemies.find(e=>e.id===id);return e?.bossPhase===2&&g.t>e.phaseGateUntil&&!e.shield},boss,{timeout:8000});
 await p.evaluate(id=>{const e=__qa62.g.enemies.find(e=>e.id===id);e.state='chase';e.timer=.04;},boss);
 await capture(boss,'phase2-charge',bossAtlas+'-phase2','motion-2');await capture(boss,'phase2-attack',bossAtlas+'-phase2','motion-3');
 assert.equal(await p.locator('#bossbar').getAttribute('data-phases'),'2');assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);
 assert.ok(requests.every(r=>ids.includes(r.replace('.webp',''))));console.log(JSON.stringify({width,height,stage,motionFrames:[...new Set(motion.map(x=>x.frame))],charge:true,attack:true,phase2:true,requests:[...new Set(requests)],errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
