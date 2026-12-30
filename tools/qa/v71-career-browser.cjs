const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const dir=process.env.QA_OUTPUT||'/tmp/v71-career';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,job,path] of [[390,760,'frost','shatter'],[320,568,'thunder','charge']]){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(job=>{sessionStorage.setItem('bubble-cloud-skipped','1');const slots=['helmet','armor','boots','cape','wings','focus'];localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:700,runs:10,stageClears:['1-1','1-2','1-3'],adventurer:{xp:800,version:1},selected:{hero:'hero',bubble:'star'},equipment:{jobs:['frost','thunder'],job,owned:slots.map(s=>job+'-'+s),slots:Object.fromEntries(slots.map(s=>[s,job+'-'+s])),starter:true},unlocked:{hero:['hero'],bubble:['star','ice','crystal']}}));},job);
 const p=await c.newPage(),errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V71');
 await p.locator('[data-action=equipment]').click();await p.locator('[data-equipment-tab=jobs]').click();await p.locator('[data-equipment-path-menu='+job+']').click();await p.locator('.career-path-grid').waitFor();await p.screenshot({path:dir+'/'+width+'-choices.png'});
 await p.locator('[data-equipment-career-path="'+job+'|'+path+'"]').click();await p.locator('#growth-feedback').waitFor();assert.equal(await p.evaluate(job=>JSON.parse(localStorage.getItem('bubble-island.profile.v2')).equipment.paths[job],job),path);await p.screenshot({path:dir+'/'+width+'-success.png'});
 await p.locator('#growth-feedback button').click();await p.locator('#growth-feedback').waitFor({state:'detached'});await p.locator('[data-action=equipment-back]').click();
 const before=await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2'));await p.locator('[data-action=practice]').click();const select=async(f,v)=>p.locator('[data-training-field="'+f+'"][data-training-value="'+v+'"]').first().click();
 await select('weapon',job==='frost'?'ice':'star');await select('tab','gear');await p.locator('[data-training-field=career-path][data-training-value='+path+']').waitFor();assert.equal(await p.locator('[data-training-field=career-path][data-training-value='+path+']').getAttribute('aria-pressed'),'true');
 await p.locator('[data-action=training-launch]').click();await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.g.training,null,{timeout:60000});assert.equal(await p.evaluate(()=>__qa68.g.equipmentBuild.path),path);
 // actual engine damage and unique proc; keep the same target within the auto-fire area
 await p.waitForFunction(()=>__qa68.g.stats.equipmentFrost>1||__qa68.g.stats.equipmentThunder>0,null,{timeout:25000});
 const result=await p.evaluate(()=>({path:__qa68.g.equipmentBuild.path,hits:__qa68.g.stats.weaponHits,procs:__qa68.g.stats.equipmentFrost+__qa68.g.stats.equipmentThunder,total:__qa68.g.training.total}));assert.ok(result.total>0&&result.procs>0);await p.screenshot({path:dir+'/'+width+'-battle.png'});
 await p.locator('#pause').click();await p.locator('[data-action=home]').click();assert.equal(await p.evaluate(()=>localStorage.getItem('bubble-island.profile.v2')),before);
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,job,path,result,saveUnchanged:true,errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
