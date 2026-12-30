const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const expected=process.env.EXPECTED||'V68.1',dir=process.env.QA_OUTPUT||'/tmp/v681-headgear';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,hero] of [[393,760,'hero'],[320,568,'hero']]){
 if(process.env.CASE_HERO&&hero!==process.env.CASE_HERO||process.env.CASE_WIDTH&&width!==Number(process.env.CASE_WIDTH))continue;
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(hero=>{sessionStorage.setItem('bubble-cloud-skipped','1');const slots=['helmet','armor','boots','cape','wings','focus'],families=['frost','thunder','star','guardian'];localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:3000,runs:20,adventurer:{xp:800,version:1},stageClears:['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'],unlocked:{hero:['hero','bear','cat'],bubble:['star','ice','crystal','giant','rainbow']},selected:{hero,bubble:'ice'},equipment:{starter:true,owned:families.flatMap(set=>slots.map(x=>set+'-'+x)),slots:Object.fromEntries(slots.map(x=>[x,(['helmet','wings','focus'].includes(x)?'thunder':'star')+'-'+x])),jobs:['thunder'],job:'thunder',hunt:'star'},enemyIntroSeen:['mint','peach','plum','spitter','elite','coral-crab','coral-jelly','coral-puffer','coral-elite']}));},hero);
 const p=await c.newPage(),errs=[],fails=[],warns=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.text().includes('Spine bear rendering fallback'))warns.push(m.text());});p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),expected);await p.locator('[data-action=equipment]').first().click();await p.waitForFunction(()=>!!document.querySelector('[data-fitted-art=thunder-helmet]'));await p.waitForTimeout(500);await p.screenshot({path:dir+'/'+width+'-mixed-workshop.png'});await p.locator('[data-action=equipment-back]').click();await p.locator('[data-action=map]').first().click();await p.locator('[data-island="4"]').click();await p.locator('[data-stage="4-1"]').click();await p.locator('[data-weapon=ice]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.scene.spineBear?.root.visible,null,{timeout:60000});
 const results=[];
 for(const set of ['frost','thunder','star','guardian']){
  const audit=await p.evaluate(set=>{const g=__qa68.g,s=__qa68.scene,p=g.player;g.enemies=[];g.stars=[];g.bubbles=[];g.effects=[];g.hazards=[];g.nextSpawn=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.nextWave=Infinity;g.eliteSchedule=[];p.x=200;p.y=g.height/2;p.inv=100;s.game.loop.sleep();g.equipmentBuild.slots={helmet:set+'-helmet',armor:'star-armor',boots:'star-boots',cape:'star-cape',wings:'thunder-wings',focus:'thunder-focus'};let stats=[];
  for(const face of [-1,1])for(const action of ['idle','run','cast','hurt']){p.face=face;p.cast=action==='cast'?.16:0;p.hurt=action==='hurt'?.15:0;p.moving=action==='run';p.motion=.4;g.t+=.016;s.draw();const sk=s.spineBear.root.skeleton,slot=sk.findSlot('helmet'),a=slot.getAttachment();stats.push({face,action,head:slot.bone.data.name,mesh:a.worldVerticesLength,active:s.spineBear.root.visible});}
  p.face=1;p.cast=.16;p.hurt=0;p.moving=false;s.draw();return stats;},set);
  assert.ok(audit.every(x=>x.active&&x.head==='head'&&x.mesh===238));results.push({set,poses:audit.length});await p.screenshot({path:dir+'/'+width+'-'+set+'-cast.png'});
 }
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);assert.deepEqual(warns,[]);console.log(JSON.stringify({width,height,hero,results,errs,fails,warns}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
