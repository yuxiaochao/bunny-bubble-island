const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get audio(){return audio},get sfxTimes(){return sfxTimes},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const dir=process.env.QA_OUTPUT||'/tmp/v73-live-training';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,job,path,weapon,proc,sfx] of [[390,760,'star','nova','star','careerNova','gear-nova'],[320,568,'guardian','ward','giant','careerWard','gear-ward']]){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(()=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:17,adventurer:{xp:0,version:1},selected:{hero:'hero',bubble:'star'},unlocked:{hero:['hero'],bubble:['star']}}));});
 const p=await c.newPage();p.setDefaultTimeout(90000);const errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V73');
 const before=await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2'));await p.locator('[data-action=practice]').click();
 const select=async(f,v)=>p.locator('[data-training-field="'+f+'"][data-training-value="'+v+'"]').first().click();
 await select('hero','bear');await select('weapon',weapon);await select('mode','wave');await select('tab','gear');await select('set',job);await select('job',job);await select('career-path',path);await p.locator('[data-action=training-launch]').click();
 await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.g.training,null,{timeout:90000});
 assert.equal(await p.evaluate(()=>__qa68.g.equipmentBuild.path),path);
 // The actual interactive engine supplies these counters and plays SFX via the real frame loop.
 await p.waitForFunction(({proc,sfx})=>__qa68.g.stats[proc]>0&&__qa68.sfxTimes.has(sfx),{proc,sfx},{timeout:45000});
 const result=await p.evaluate(({proc,sfx})=>({proc:__qa68.g.stats[proc],path:__qa68.g.equipmentBuild.path,sfxTimestamp:__qa68.sfxTimes.get(sfx),audio:__qa68.audio?.state,total:__qa68.g.training.total}),{proc,sfx});
 assert.ok(result.proc>0);assert.equal(result.audio,'running');assert.ok(Number.isFinite(result.sfxTimestamp));await p.screenshot({timeout:90000,path:dir+'/'+width+'-live.png'});
 await p.locator('#pause').click();await p.locator('[data-action=home]').click();assert.equal(await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2')),before);
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,job,path,result,saveUnchanged:true,errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
