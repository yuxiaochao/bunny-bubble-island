const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist'),out=process.env.QA_OUTPUT||'/tmp/v67-ui';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const stages=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [width,height] of [[390,760],[320,568]]){
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});try{
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('https://**/*',r=>r.abort());
 await c.addInitScript(p=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(p));},{stars:3000,seeds:200,runs:20,wins:12,stageClears:stages,adventurer:{xp:900,version:1},selected:{hero:'hero',bubble:'star'},heroAwakening:{owned:['hero'],active:[]},equipment:{jobs:['frost'],job:'frost',owned:['frost-helmet','frost-armor','frost-focus','star-boots','star-wings'],slots:{helmet:'frost-helmet',armor:'frost-armor',focus:'frost-focus'},starter:true}});
 const p=await c.newPage(),errs=[],fails=[],metrics=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+': '+r.status())});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();
 async function click(q){await p.locator(q+':visible').first().click({timeout:6000})}
 async function snap(name){await p.waitForTimeout(250);await p.evaluate(()=>Promise.race([Promise.all([...document.querySelectorAll('#overlay img')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,1300))]));await p.screenshot({path:path.join(out,width+'-'+name+'.png')});
 const m=await p.evaluate(()=>{const over=document.querySelector('#overlay'),s=over.firstElementChild,box=s.getBoundingClientRect();const sc=[...s.querySelectorAll('*')].filter(x=>x.clientHeight>30&&x.scrollHeight>x.clientHeight+5&&['auto','scroll'].includes(getComputedStyle(x).overflowY)).map(x=>({cls:x.className,client:x.clientHeight,scroll:x.scrollHeight}));const clipped=[...s.querySelectorAll('button:not([disabled])')].filter(x=>x.offsetWidth>0).map(x=>({t:x.innerText.trim().slice(0,30),r:x.getBoundingClientRect(),x})).filter(({r,x})=>(r.left<box.left-3||r.right>box.right+3)&&!x.closest('.shop-tabs,.archive-tabs')).map(x=>x.t);return {panel:s.className,uiHeight:box.height,scroll:sc,clipped}});metrics.push({name,...m});}
 await snap('home');await click('[data-action=shop]');await snap('shop');const buy=p.locator('[data-shop-id=bear]');if(await buy.count()){await buy.click();await p.locator('#growth-feedback.major').waitFor({timeout:3000});await snap('purchase');assert.ok((await p.locator('#growth-feedback').textContent()).includes('3000 → 2972'));await p.locator('#growth-feedback button').click();}await click('[data-action=shop-back]');
 await click('[data-action=map]');await snap('map');
 await click('[data-island="1"]');await snap('map-first');
 await click('[data-action=trials]');await snap('trials');
 await click('[data-action=map]');await click('[data-action=home]');
 await click('[data-action=equipment]');await snap('equipment');await click('[data-equipment-tab=jobs]');await snap('job-frost');await click('[data-equipment-set=thunder]');await snap('job-thunder');assert.equal(await p.locator('[data-equipment-job=thunder]').isDisabled(),true);await click('[data-action=hero-awakening]');await snap('awakening');await click('[data-action=hero-awake-back]');await click('[data-action=equipment-back]');
 await click('[data-action=weapons]');await snap('weapons');await click('[data-action=weapon-back]');
 await click('[data-action=garden]');await snap('garden');await click('[data-garden-node=workshop]');await snap('garden-workshop');
 await click('[data-facility=workshop]');await snap('research');
 if(await p.locator('.lab-next[data-action=map]').count()){
  await click('.lab-next[data-action=map]');assert.equal(await p.locator('.cart-panel').count(),1);await click('[data-action=home]');await click('[data-action=garden]');await click('[data-garden-node=workshop]');await click('[data-facility=workshop]');
  await click('[data-research-preview=twin]');await snap('research-locked-facility');assert.equal(await p.locator('.lab-requirements>span').count(),2);
  await click('[data-research-garden=workshop]');assert.equal(await p.locator('[data-garden-node=workshop][aria-pressed=true]').count(),1);
 }else await click('[data-action=prep-back]');
 if(await p.locator('.garden-world-panel').count()){await click('[data-garden-node=workshop]');const upgrade=p.locator('[data-garden-upgrade]:visible').first();if(await upgrade.count()&&!(await upgrade.isDisabled())){await upgrade.click();await p.locator('#growth-feedback.major').waitFor();assert.ok((await p.locator('#growth-feedback').textContent()).includes('等级 1 → 2'));await snap('facility-upgrade');await p.locator('#growth-feedback button').click();}}
 await click('[data-action=home]');
 await click('[data-action=expedition]');await snap('expedition');await click('[data-action=map]');await click('[data-action=home]');await click('[data-action=settings]');await snap('settings');
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,metrics,errs,fails}));fs.writeFileSync(path.join(out,width+'-metrics.json'),JSON.stringify(metrics,null,2));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
