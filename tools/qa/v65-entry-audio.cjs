const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa65={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [width,height,fail] of [[390,760,false],[320,568,true]]){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});let mapBlocked=fail,musicBlocked=fail;const musicRequests=[];
 await c.route('**/*',async r=>{const u=r.request().url();if(!u.startsWith(url))return r.abort();if(u.includes('/music/')){musicRequests.push(u.split('/').at(-1));if(musicBlocked&&u.includes('/coral.mp3'))return r.abort();}
 if(u.includes('/coral-shore.webp')){if(mapBlocked)return r.abort();await new Promise(r=>setTimeout(r,900));}return r.continue();});
 await c.addInitScript(()=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:3000,runs:20,stageClears:['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'],unlocked:{hero:['hero','bear','cat']},selected:{hero:'hero',bubble:'ice'},enemyIntroSeen:['mint','peach','plum','spitter','elite','coral-crab','coral-jelly','coral-puffer','coral-elite']}));});
 const p=await c.newPage(),errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V65');
 await p.locator('[data-action=map]').click();await p.locator('[data-island="4"]').click();await p.locator('[data-stage="4-1"]').click();
 // Exercise asynchronous profile/menu refresh between down and up, not artificial direct button activation.
 const q=await p.locator('[data-action=weapon-confirm]').boundingBox();await p.mouse.move(q.x+q.width/2,q.y+q.height/2);await p.mouse.down();await p.evaluate(()=>__qa65.refresh());await p.mouse.up();
 await p.waitForFunction(()=>__qa65.view==='loading'||__qa65.view==='play',null,{timeout:3000});
 if(await p.evaluate(()=>__qa65.busy))assert.equal(await p.evaluate(()=>__qa65.music?.wanted),'harbor');
 if(fail){await p.locator('[data-action=load-retry]').waitFor({timeout:60000});assert.equal(await p.evaluate(()=>__qa65.music?.wanted),'harbor');mapBlocked=false;await p.locator('[data-action=load-retry]').click();}
 await p.waitForFunction(()=>__qa65.view==='play'&&!__qa65.busy&&__qa65.scene.spineBear?.root.visible,null,{timeout:60000});
 await p.waitForFunction(()=>__qa65.music?.status()==='playing'&&__qa65.music.current?.track==='coral',null,{timeout:20000});
 const audio=await p.evaluate(()=>{const m=__qa65.music,b=m.current.source.buffer,channel=b.getChannelData(0);let sum=0;for(let i=0;i<channel.length;i+=100)sum+=channel[i]**2;return {track:m.current.track,sourceTrack:m.current.sourceTrack,rms:Math.sqrt(sum/Math.ceil(channel.length/100)),state:m.ctx.state,gain:m.out.gain.value,loop:m.current.source.loop,seconds:b.duration};});
 assert.equal(audio.sourceTrack,fail?'adventure':'coral');assert.equal(audio.state,'running');assert.ok(audio.rms>.01&&audio.gain>.2&&audio.loop);
 // Trigger actual XP choice and verify score ducks without restarting its selected source.
 await p.evaluate(async()=>{const {xpRange}=await import('/bubble-model.mjs?v=650');const g=__qa65.g;g.enemies=[];g.nextSpawn=Infinity;g.nextShot=Infinity;g.nextWave=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];g.xp=xpRange(g)[1];});
 await p.waitForFunction(()=>__qa65.view==='choice'&&__qa65.music.duck===.42);await p.waitForTimeout(1100);await p.locator('[data-card]:visible').first().click();await p.waitForFunction(()=>__qa65.view==='play'&&__qa65.music.duck===1,null,{timeout:10000});
 await p.locator('#pause').click();await p.locator('[data-action=settings]').click();await p.locator('[data-action=settings-music]').click();await p.waitForFunction(()=>__qa65.music.status()==='off');await p.locator('[data-action=settings-music]').click();await p.waitForFunction(()=>__qa65.music.status()==='playing',null,{timeout:20000});
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);assert.ok(!musicRequests.some(f=>f.includes('snow')||f.includes('mushroom')));console.log(JSON.stringify({width,height,failRecovered:fail,audio,musicRequests,errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
