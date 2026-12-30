const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist')),out=process.env.QA_OUTPUT||'/tmp/v63-terrain';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa63={get g(){return g},get view(){return view},get scene(){return scene}};');fs.createReadStream(f).pipe(res)});
const stages=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [width,height] of [[390,760],[320,568]])for(const [stage,hero] of [['4-1','hero']]){
 if(process.env.CASE_STAGE&&process.env.CASE_STAGE!==stage||process.env.CASE_WIDTH&&Number(process.env.CASE_WIDTH)!==width)continue;
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});try{
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('https://**/*',r=>r.abort());
 await c.addInitScript(p=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(p));},{stars:3000,runs:20,stageClears:stages,unlocked:{hero:['hero','bear','cat']},selected:{hero,bubble:'star'},enemyIntroSeen:['mint','peach','plum','spitter','elite','hopper','splitter','protector','sporeling','mush-elite','ice-wisp','ice-armor','ice-skater','ice-flurry','ice-elite','coral-crab','coral-jelly','coral-puffer','coral-elite']});
 const p=await c.newPage(),errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+': '+r.status())});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.ok(['V63','V64'].includes(await p.locator('.home-version').textContent()));await p.locator('[data-action=map]').click();await p.locator('[data-island="'+stage[0]+'"]').click();await p.locator('[data-stage="'+stage+'"]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa63.view==='play'&&__qa63.scene.spineBear?.root.visible,null,{timeout:40000});
 assert.equal(await p.evaluate(()=>__qa63.g.hero),hero);
 await p.evaluate(()=>{const g=__qa63.g;g.enemies=[];g.bubbles=[];g.hazards=[];g.effects=[];g.nextSpawn=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];g.player.inv=100;});

 const result=await p.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs');const g=__qa63.g,s=__qa63.scene;g.enemies=[];g.bubbles=[];g.effects=[];g.stars=[];g.hazards=[];g.nextSpawn=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];g.player.inv=100;const before=[];s.game.loop.sleep();try{
 for(let i=0;i<52;i++)addEnemy(g,35+(i%8)*45,70+Math.floor(i/8)*65,'coral-crab');
 for(let i=0;i<74;i++)g.bubbles.push({id:g.id++,x:15+(i%10)*39,y:90+Math.floor(i/10)*45,vx:80,vy:50,r:9,age:.2,life:1,weapon:'ice',kind:'normal',hit:[]});
 for(let i=0;i<82;i++)g.stars.push({id:g.id++,x:20+(i%10)*38,y:95+Math.floor(i/10)*40,age:.2,value:1});
 for(let i=0;i<25;i++)g.hazards.push({id:g.id++,x:30+(i%5)*80,y:110+Math.floor(i/5)*90,r:25,kind:'coral',age:.2,warn:1,life:1.65,used:false});
 for(let i=0;i<100;i++)g.effects.push({type:i%10===0?'gear-frost':'hit',kind:'ice',x:20+(i%10)*38,y:100+Math.floor(i/10)*32,damage:1,ttl:.3,max:.5,dx:1,dy:0});
 s.draw();const counts=Object.fromEntries(['warning','effects','tracer','landing'].map(k=>[k,s[k].commandBuffer.length]));return {counts,total:Object.values(counts).reduce((a,b)=>a+b,0),objects:{enemies:g.enemies.length,bubbles:g.bubbles.length,stars:g.stars.length,hazards:g.hazards.length}};
 }finally{s.game.loop.wake();}});
 console.log(JSON.stringify({width,height,...result,errs,fails}));assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
