const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const expected=process.env.EXPECTED||'V68',dir=process.env.QA_OUTPUT||'/tmp/v68-cast';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,hero] of [[390,760,'hero'],[320,568,'bear'],[390,760,'cat'],[320,568,'hero'],[390,760,'bear'],[320,568,'cat']]){
 if(process.env.CASE_HERO&&hero!==process.env.CASE_HERO||process.env.CASE_WIDTH&&width!==Number(process.env.CASE_WIDTH))continue;
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(hero=>{sessionStorage.setItem('bubble-cloud-skipped','1');const slots=['helmet','armor','boots','cape','wings','focus'],families=['frost','thunder','star','guardian'];localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:3000,runs:20,adventurer:{xp:800,version:1},stageClears:['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'],unlocked:{hero:['hero','bear','cat'],bubble:['star','ice','crystal','giant','rainbow']},selected:{hero,bubble:'ice'},equipment:{starter:true,owned:families.flatMap(set=>slots.map(x=>set+'-'+x)),slots:Object.fromEntries(slots.map(x=>[x,'frost-'+x])),jobs:['frost'],job:'frost',hunt:'frost'},enemyIntroSeen:['mint','peach','plum','spitter','elite','coral-crab','coral-jelly','coral-puffer','coral-elite']}));},hero);
 const p=await c.newPage(),errs=[],fails=[],warns=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.text().includes('Spine bear rendering fallback'))warns.push(m.text());});p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),expected);await p.locator('[data-action=map]').first().click();await p.locator('[data-island="4"]').click();await p.locator('[data-stage="4-1"]').click();await p.locator('[data-weapon=ice]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.scene.spineBear?.root.visible,null,{timeout:60000});
 const audit=await p.evaluate(()=>{const g=__qa68.g,s=__qa68.scene,player=g.player,slots=['helmet','armor','boots','cape','wings','focus'];g.enemies=[];g.stars=[];g.bubbles=[];g.effects=[];g.hazards=[];g.nextSpawn=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.nextWave=Infinity;g.eliteSchedule=[];player.x=200;player.y=g.height/2;player.inv=100;const results=[];s.game.loop.sleep();
 for(const set of ['frost','thunder','star','guardian','mixed','bare'])for(const face of [1,-1])for(const moving of [false,true])for(let i=0;i<8;i++){
  g.equipmentBuild.slots=set==='bare'?{}:Object.fromEntries(slots.map((slot,j)=>[slot,(set==='mixed'?['frost','thunder','star','guardian'][j%4]:set)+'-'+slot]));
  player.face=face;player.cast=.18-i*.009;player.moving=moving;player.motion=i*.17;player.hurt=0;player.dash=0;g.t+=.016;s.draw();const r=s.spineBear,sk=r.root.skeleton,el=sk.findBone('R-elbow'),hand=sk.findBone('R-hand'),upper=sk.findBone('R-upper');results.push({set,face,moving,i,up:el.worldY-hand.worldY,forward:hand.worldX-el.worldX,len:Math.hypot(hand.worldX-el.worldX,hand.worldY-el.worldY),visible:r.root.visible,action:r.action});
 }
 return {count:results.length,minimum:Math.min(...results.map(x=>x.up)),downCount:results.filter(x=>x.up<0).length,contact:results.filter(x=>x.moving||x.i<5).every(x=>x.visible&&x.up>5&&x.forward>8),results:results.filter(x=>!x.visible||x.up<0).slice(0,5)};});
 if(expected==='V68'){assert.equal(audit.count,192);assert.ok(audit.contact,JSON.stringify(audit));}
 for(const moving of [false,true]){
  await p.evaluate(async moving=>{const g=__qa68.g,s=__qa68.scene,p=g.player;const slots=['helmet','armor','boots','cape','wings','focus'];g.equipmentBuild.slots=Object.fromEntries(slots.map(x=>[x,'frost-'+x]));p.face=1;p.moving=moving;p.motion=.18;p.cast=.16;p.inv=100;s.game.loop.wake();await new Promise(resolve=>s.game.events.once('postrender',()=>{s.game.loop.sleep();resolve()}));},moving);
  await p.screenshot({path:dir+'/'+width+'-'+hero+'-'+(moving?'run-cast':'cast')+'.png'});
 }
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);assert.deepEqual(warns,[]);console.log(JSON.stringify({width,height,hero,...audit,errs,fails,warns}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
