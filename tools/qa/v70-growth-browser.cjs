const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const dir=process.env.QA_OUTPUT||'/tmp/v70-growth';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,xp,cap] of [[390,760,760,3],[320,568,2550,5]]){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(xp=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:7,seeds:2,runs:10,stageClears:['1-1','1-2','1-3'],adventurer:{xp,version:1},selected:{hero:'hero',bubble:'star'},unlocked:{hero:['hero'],bubble:['star']}}));},xp);
 const p=await c.newPage(),errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V70');
 const before=await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2'));
 await p.locator('[data-action=adventure]').click();await p.locator('[data-adventure-level="12"]').click();await p.screenshot({path:dir+'/'+width+'-adventure.png'});await p.locator('[data-action=training-presets]').click();assert.equal(await p.locator('.preset-card').count(),cap);
 await p.locator('[data-preset-save="0"]').click();assert.equal(await p.locator('.preset-card.filled').count(),1);await p.locator('[data-preset-load="0"]').click();
 const select=async(field,value)=>p.locator('[data-training-field="'+field+'"][data-training-value="'+value+'"]').first().click();
 await select('hero','bear');await select('weapon','ice');await p.locator('[data-action=training-presets]').click();await p.locator('[data-preset-save="1"]').click();await p.screenshot({path:dir+'/'+width+'-presets.png'});await p.locator('[data-preset-load="0"]').click();
 await p.locator('[data-action=training-launch]').click();await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.g.training,null,{timeout:60000});assert.equal(await p.evaluate(()=>__qa68.g.hero),'hero');assert.equal(await p.evaluate(()=>__qa68.g.weapon),'star');await p.locator('#pause').click();await p.locator('[data-action=training-config]').click();await p.locator('[data-action=training-presets]').click();await p.locator('[data-preset-load="1"]').click();
 await p.locator('[data-action=training-launch]').click();await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.g.training,null,{timeout:60000});assert.equal(await p.evaluate(()=>__qa68.g.hero),'bear');assert.equal(await p.evaluate(()=>__qa68.g.weapon),'ice');await p.locator('#pause').click();await p.locator('[data-action=home]').click();assert.equal(await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2')),before);
 await p.locator('[data-action=expedition]').first().click();await p.locator('[data-trip="1"]').click();const scout=p.locator('.voyage-scout');if(cap===5){await scout.waitFor();await scout.locator('summary').click();assert.ok(await scout.locator('div img').count()>0);await p.screenshot({path:dir+'/'+width+'-scout.png'});}else assert.equal(await scout.count(),0);
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,cap,actualPresetBuilds:['hero/star','bear/ice'],saveUnchanged:true,scout:cap===5,errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
