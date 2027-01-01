/* Local-only real entry QA: real UI and real simulation, synthetic isolated save.
 * The HTTP shim exposes rendering diagnostics only on 127.0.0.1 for this test;
 * it never modifies the production entry or credentials. */
const {chromium}=require('playwright'),sp=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist'),out=process.env.QA_OUTPUT||'/tmp/v75-boss-qa';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa75={get g(){return g},get view(){return view},get scene(){return scene}};');fs.createReadStream(f).pipe(res)});
const stages=Array.from({length:4},(_,i)=>[1,2,3].map(n=>(i+1)+'-'+n)).flat(),enemyIntroSeen=['mint','peach','plum','spitter','elite','hopper','splitter','protector','sporeling','mush-elite','ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','coral-crab','coral-jelly','coral-elite','coral-puffer',...stages.map(id=>'boss-'+id)];
const checks=[{stage:'1-1',w:320,h:568},{stage:'2-3',w:390,h:760,phase:3},{stage:'3-1',w:320,h:568,phase:2},{stage:'3-3',w:390,h:760,phase:2},{stage:'4-1',w:320,h:568},{stage:'4-2',w:320,h:568,phase:2}];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const item of checks.filter(c=>!process.env.QA_STAGE||process.env.QA_STAGE.split(",").includes(c.stage))){
  const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
  const {stage,w,h,phase=1}=item,c=await b.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  try{await c.route('https://**/*',r=>r.abort());await c.addInitScript(profile=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(profile));},{stars:3000,stageClears:stages,enemyIntroSeen,selected:{hero:'hero',bubble:'star'}});
   const p=await c.newPage(),errors=[],fails=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+': '+r.status())});
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();await p.locator('[data-action=map]').click();await p.locator('[data-island="'+stage[0]+'"]').click();await p.locator('[data-stage="'+stage+'"]').click();await p.locator('[data-action=weapon-confirm]').click();
   await p.waitForFunction(()=>window.__qa75?.view==='play',null,{timeout:40000});
   const id=await p.evaluate(async phase=>{
    const {addEnemy}=await import('/bubble-model.mjs?v=542'),g=__qa75.g;g.enemies=[];g.bubbles=[];g.hazards=[];g.effects=[];g.nextSpawn=g.nextWave=g.nextShot=g.nextEvent=Infinity;g.eliteSchedule=[];g.player.inv=100;g.player.x=200;g.player.y=g.height*.76;
    const e=addEnemy(g,g.world?g.player.x+100:200,g.world?g.player.y-100:g.height*.28,'boss');g.bossSpawned=true;g.bossId=e.id;e.timer=.25;
    if(phase===2){e.bossPhase=2;e.hp=Math.floor(e.max*(g.stage.bossPhases===3?.6:.48));}
    if(phase===3){e.bossPhase=3;e.hp=Math.floor(e.max*.28);}
    return e.id;
   },phase);
   const pose=async()=>p.evaluate(id=>{const g=__qa75.g,e=g.enemies.find(x=>x.id===id),img=__qa75.scene.maps.enemy.get(id),cast=e?.visualCast;return {t:g.t,key:img?.texture.key,frame:img?.frame.name,phase:e?.bossPhase,state:e?.state,first:cast?.first,last:cast?.last,end:cast?.end,hazards:g.hazards.filter(h=>cast?.impacts.some(i=>i.id===h.id)).map(h=>({warn:h.warn,used:h.used,age:h.age})),visible:img?.visible};},id);
   const wait=predicate=>p.waitForFunction(predicate,id,{timeout:12000});
   await wait(id=>{const e=__qa75.g.enemies.find(x=>x.id===id),i=__qa75.scene.maps.enemy.get(id);return e?.visualCast&&__qa75.g.t<e.visualCast.first&&(i?.texture.key?.endsWith('-charge')||i?.frame.name==='motion-2');});
   const charge=await pose();assert.ok(charge.visible);assert.ok(charge.hazards.every(a=>!a.used));await p.screenshot({path:path.join(out,stage+'-p'+phase+'-'+w+'-charge.png')});
   await wait(id=>{const e=__qa75.g.enemies.find(x=>x.id===id),g=__qa75.g,i=__qa75.scene.maps.enemy.get(id);return e?.visualCast&&g.hazards.some(h=>h.used&&e.visualCast.impacts.some(x=>x.id===h.id))&&(i?.texture.key?.endsWith('-release')||i?.frame.name==='motion-3');});
   const release=await pose();assert.ok(release.visible);assert.ok(release.hazards.some(a=>a.used));assert.notEqual(charge.key+':'+charge.frame,release.key+':'+release.frame);await p.screenshot({path:path.join(out,stage+'-p'+phase+'-'+w+'-release.png')});
   await wait(id=>{const e=__qa75.g.enemies.find(x=>x.id===id),g=__qa75.g,i=__qa75.scene.maps.enemy.get(id);return e?.visualCast&&g.t>e.visualCast.last+.36&&g.t<e.visualCast.end&&!i?.texture.key?.endsWith('-release')&&i?.frame.name!=='motion-3';});
   const recover=await pose();assert.notEqual(recover.key+':'+recover.frame,release.key+':'+release.frame);await p.screenshot({path:path.join(out,stage+'-p'+phase+'-'+w+'-recover.png')});
   assert.equal(await p.locator('#bossbar').isVisible(),true);assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);
   console.log(JSON.stringify({stage,phase,w,h,charge,release,recover,errors,fails}));
  }finally{await b.close();}
 }}finally{server.close();}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
