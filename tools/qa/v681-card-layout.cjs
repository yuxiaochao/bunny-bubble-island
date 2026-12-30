const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),pkg=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium'),sp=pkg.default||pkg;
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(process.env.BUILD_ROOT||path.resolve(__dirname,'../../dist'));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get music(){return music},get busy(){return loadingBusy},get scene(){return scene},setView,refresh:refreshExternalMenu};');fs.createReadStream(f).pipe(res)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;


const expected=process.env.EXPECTED||'V68.1',dir=process.env.QA_OUTPUT||'/tmp/v681-cards';fs.mkdirSync(dir,{recursive:true});
try{for(const [width,height,hero] of [[393,760,'hero'],[320,568,'hero'],[360,640,'hero'],[430,860,'hero']]){
 if(process.env.CASE_HERO&&hero!==process.env.CASE_HERO||process.env.CASE_WIDTH&&width!==Number(process.env.CASE_WIDTH))continue;
 const b=await chromium.launch({executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader'],headless:true});
 try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await c.addInitScript(hero=>{sessionStorage.setItem('bubble-cloud-skipped','1');const slots=['helmet','armor','boots','cape','wings','focus'],families=['frost','thunder','star','guardian'];localStorage.setItem('bubble-island.profile.v2',JSON.stringify({stars:3000,runs:20,adventurer:{xp:800,version:1},stageClears:['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'],unlocked:{hero:['hero','bear','cat'],bubble:['star','ice','crystal','giant','rainbow']},selected:{hero,bubble:'ice'},equipment:{starter:true,owned:families.flatMap(set=>slots.map(x=>set+'-'+x)),slots:Object.fromEntries(slots.map(x=>[x,'frost-'+x])),jobs:['frost'],job:'frost',hunt:'frost'},enemyIntroSeen:['mint','peach','plum','spitter','elite','coral-crab','coral-jelly','coral-puffer','coral-elite']}));},hero);
 const p=await c.newPage(),errs=[],fails=[],warns=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.text().includes('Spine bear rendering fallback'))warns.push(m.text());});p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))fails.push(r.url());});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),expected);await p.locator('[data-action=map]').first().click();await p.locator('[data-island="4"]').click();await p.locator('[data-stage="4-1"]').click();await p.locator('[data-weapon=ice]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa68.view==='play'&&!__qa68.busy&&__qa68.scene.spineBear?.root.visible,null,{timeout:60000});
 const cases=[
 {name:'reported',cards:['trail','split'],active:'trail',aux:['split'],cardLevels:{trail:1,split:1},choices:['rainbow','bounce','split'],weapon:'star',combos:[]},
 {name:'three-input',cards:['quick','twin'],active:null,aux:['quick','twin'],cardLevels:{quick:1,twin:1},choices:['evo-weapon-star','bounce','twin'],weapon:'star',combos:['weapon-star']},
 {name:'ordinary',cards:[],active:null,aux:[],cardLevels:{},choices:['quick','wide','magnet'],weapon:'star',combos:[]},
 {name:'three-formulas',cards:['split','frost','twin'],active:null,aux:['split','frost','twin'],cardLevels:{split:1,frost:1,twin:1},choices:['bounce','rainbow','twin'],weapon:'star',combos:[]}
 ];
 const results=[];
 for(const fixture of cases){
  await p.evaluate(f=>{const g=__qa68.g;Object.assign(g,f,{status:'choice',choiceKind:'level',evolutions:[],branches:{}});__qa68.setView('choice');},fixture);
  await p.waitForFunction(()=>document.querySelector('.deck-v67')?.getAttribute('aria-busy')==='false');
  await p.waitForTimeout(100);
  const result=await p.evaluate(()=>{const cards=[...document.querySelectorAll('.deck-v67 .card')],issues=[];let count=0;const rect=e=>e.getBoundingClientRect(),inside=(a,b)=>a.left>=b.left-1&&a.top>=b.top-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1;
   for(const card of cards){const id=card.dataset.card,art=card.querySelector('.card-art'),img=art.querySelector('img'),details=card.querySelector('.card-details'),formula=card.querySelector('.card-formula-row');if(!inside(rect(img),rect(art)))issues.push(id+': art out of bounds '+JSON.stringify({image:[rect(img).width,rect(img).height],box:[rect(art).width,rect(art).height]}));if(rect(art).bottom>rect(details).top+1&&rect(art).right>rect(details).left+1)issues.push(id+': art/details overlap');
    for(const icon of card.querySelectorAll('.formula-icon,.formula-output')){count++;if(!inside(rect(icon.querySelector('img')),rect(icon)))issues.push(id+': formula image overflow');if(!inside(rect(icon),rect(formula)))issues.push(id+': formula icon overflow');}if(formula&&!inside(rect(formula),rect(card)))issues.push(id+': formula row overflow');
    if(!inside(rect(details),rect(card)))issues.push(id+': details overflow');
   }return {issues,count,feature:!!document.querySelector('.deck-feature'),cards:cards.length};});
  await p.screenshot({path:dir+'/'+width+'-'+fixture.name+'.png'});
  if(expected==='V68.1'){assert.equal(result.cards,3);assert.deepEqual(result.issues,[],JSON.stringify(result));}
  results.push({name:fixture.name,...result});
 }
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);assert.deepEqual(warns,[]);console.log(JSON.stringify({width,height,hero,results,errs,fails,warns}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
