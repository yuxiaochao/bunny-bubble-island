/* Browser matrix and visual evidence for every fixture in the local UI lab.
 * Usage: node tools/qa/ui-lab-audit.cjs; optional QA_WIDTH/QA_FILTER. */
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');const pkg=process.env.CHROMIUM_PATH?require(process.env.CHROMIUM_PATH):null,sp=pkg&&(pkg.default||pkg);
const {server,F}=require('./ui-lab.cjs'),fs=require('node:fs'),path=require('node:path');
const smoke=process.argv.includes('--smoke');const out=process.env.QA_OUTPUT||path.resolve('ui-lab-report');fs.mkdirSync(out,{recursive:true});
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port,all=[],allHttp=[];
try{
 for(const [width,height] of (smoke?[[393,760],[320,568]]:[[393,760],[320,568],[360,640],[430,860]])){
  if(process.env.QA_WIDTH&&width!==Number(process.env.QA_WIDTH))continue;
  const b=await chromium.launch({...(sp?{executablePath:await sp.executablePath(),args:[...sp.args,'--enable-unsafe-swiftshader']}:{args:['--enable-unsafe-swiftshader']}),headless:true});
  try{const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const p=await c.newPage(),errors=[],failures=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))failures.push(r.url())});
  await p.goto(url+'/game',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__uiLab?.ready,null,{timeout:50000});
  for(const f of F){
   if(process.env.QA_FILTER&&!new RegExp(process.env.QA_FILTER).test(f.name))continue;if(smoke&&!/^(home-new|gear-mixed|gear-detail-compare|gear-detail-set|gear-detail-picker|map-island-4|expedition-encounter|rank-long|choice-reported|choice-evolution-star|choice-chest|intro-mint|intro-boss-4-3|cloud-conflict|growth-upgrade|result-win|result-rich-loot|result-rich-build|result-rich-stats|play-hud-boss|training-main|training-gear|training-magic|training-result|training-hud|adventure-level12|adventure-max|training-presets|expedition-scout|job-path-frost|job-path-thunder|job-path-star|job-path-guardian|build-star-new|build-guardian-new|training-career-path|build-ready|build-earned|build-result|adventure-level18)$/.test(f.name))continue;
   const invalidBefore=errors.length;let render=null,report={name:f.name,width,height,issues:[],notes:[]};
   try{render=await p.evaluate(name=>window.__uiLab.show(name),f.name);if(render.view!==f.view)report.issues.push('not rendered: '+JSON.stringify(render));if(f.view!=='play'&&!render.children)report.issues.push('empty overlay');
   await p.evaluate(async()=>{await document.fonts.ready;const at=document.querySelector('#overlay'),root=document.querySelector('#app');const visible=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'};const list=[...(at.hidden?root:at).querySelectorAll('img')].filter(visible);const imgs=[...list,...[...root.querySelectorAll('.fitted-preview-part,.fitted-portrait i')].filter(visible).map(e=>{const x=new Image();x.src=getComputedStyle(e).backgroundImage.replace(/^url\(["']?|["']?\)$/g,'');return x;})];await Promise.race([Promise.all(imgs.map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,1200))]);});
   await p.waitForTimeout(45);
   const scan=await p.evaluate(()=>{
    const over=document.querySelector('#overlay'),root=over.hidden?document.querySelector('#app'):over,issues=[],notes=[];const rect=e=>e.getBoundingClientRect(),visible=e=>{const r=rect(e),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&Number(s.opacity)>0&&!e.closest('[hidden]')};
    const label=e=>e.className?.baseVal||String(e.className||e.tagName).split(' ').slice(0,3).join('.')+(e.dataset.card?':'+e.dataset.card:'');
    const inside=(a,b,t=2)=>a.left>=b.left-t&&a.right<=b.right+t&&a.top>=b.top-t&&a.bottom<=b.bottom+t;
    const inViewport=e=>{let r=rect(e);return r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight};
    const scrolling=e=>{const s=getComputedStyle(e);return ['auto','scroll'].includes(s.overflowY)&&e.scrollHeight>e.clientHeight+3};
    const panel=root===over?(over.querySelector('.gear-detail-pop')||over.firstElementChild):root;
    if(!panel)return {issues:['empty panel'],notes};
    const pr=rect(panel);if(pr.left<-2||pr.right>innerWidth+2)issues.push('panel horizontal overflow '+label(panel));
    for(const sc of [root,...root.querySelectorAll('*')])if(visible(sc)&&scrolling(sc)&&sc.clientHeight>25)notes.push('vertical scroll '+label(sc));
    for(const e of root.querySelectorAll('button,input,select,textarea')){
     if(!visible(e)||!inViewport(e)||e.matches('.gear-detail-backdrop')||e.closest('[inert]'))continue;const r=rect(e);if(r.left<pr.left-2||r.right>pr.right+2)issues.push('control outside panel '+label(e));
     if(e.scrollWidth>e.clientWidth+4&&!['auto','scroll'].includes(getComputedStyle(e).overflowX))issues.push('control content width '+label(e)+' '+e.scrollWidth+'/'+e.clientWidth);
    }
    for(const e of root.querySelectorAll('img')){
     if(!visible(e))continue;if(e.complete&&!e.naturalWidth)issues.push('broken image '+e.getAttribute('src'));
     const par=e.parentElement;if(!par||!visible(par))continue;
     if(par.matches('.card-art,.formula-icon,.formula-output,.gear-slot,.weapon-tile,.enemy-intro-art,.rank-avatar,.job-card .job-art,.rank-row-avatar'))if(!inside(rect(e),rect(par)))issues.push('image outside frame '+label(par));
    }
    for(const e of root.querySelectorAll('.card-details,.card-formula-row,.formula-icon,.formula-output,.rarity-gem,.gear-slot,.rank-nickname,.tier-node,.job-select,.lab-commit,.card-title,.card-desc,.enemy-intro-copy,.enemy-intro-tip')){
     if(!visible(e))continue;const cs=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+4&&cs.overflowX!=='auto'&&cs.textOverflow!=='ellipsis')issues.push('component horizontal overflow '+label(e)+' '+e.scrollWidth+'/'+e.clientWidth);
    }
    for(const card of root.querySelectorAll('.deck-v67 .card')){
     const a=card.querySelector('.card-art'),d=card.querySelector('.card-details'),f=card.querySelector('.card-formula-row');if(a&&d&&rect(a).bottom>rect(d).top+1&&rect(a).right>rect(d).left+1)issues.push('art/text overlap '+label(card));if(f&&!inside(rect(f),rect(card)))issues.push('formula outside card '+label(card));
    }
    const route=root.querySelector('.voyage-cart');if(route){const n=route.querySelector('.voyage-nodes'),end=route.querySelector('.voyage-end'),start=route.querySelector('.voyage-start');if(n&&end&&rect(n).bottom>rect(end).top-1)issues.push('route options overlap destination');if(n&&start&&rect(n).top<rect(start).bottom+1)issues.push('route options overlap start');}
    return {issues:[...new Set(issues)],notes:[...new Set(notes)]};
   });report.issues.push(...scan.issues);report.notes=scan.notes;
   await p.screenshot({path:path.join(out,width+'-'+f.name+'.png'),animations:'disabled'});report.image=width+'-'+f.name+'.png';
   }catch(e){report.issues.push('fixture failed: '+e.message);}
   if(errors.length>invalidBefore)report.issues.push(...errors.slice(invalidBefore).map(x=>'page error '+x));
   if(report.image&&report.notes.some(n=>n.startsWith('vertical scroll'))){
    // Check the scrolled end as well as the first viewport. This catches
    // cut-off list rows and bottom actions that appear offscreen at rest.
    const end=await p.evaluate(()=>{const root=document.querySelector('#overlay'),regions=[root,...root.querySelectorAll('*')].filter(e=>e.clientHeight>25&&e.scrollHeight>e.clientHeight+3&&['auto','scroll'].includes(getComputedStyle(e).overflowY));return regions.map(e=>{e.scrollTop=e.scrollHeight;return {className:String(e.className),remaining:e.scrollHeight-e.clientHeight-e.scrollTop};});});
    if(end.some(x=>x.remaining>3))report.issues.push('scroll end unreachable '+JSON.stringify(end));
    await p.screenshot({path:path.join(out,width+'-'+f.name+'-end.png'),animations:'disabled'});report.scrollImage=width+'-'+f.name+'-end.png';
   }
   all.push(report);console.log(JSON.stringify({name:f.name,width,issues:report.issues,notes:report.notes}));
   fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(all,null,2));
  }
  allHttp.push(...failures);console.log('HTTP failures:',JSON.stringify([...new Set(failures)]));if(failures.length)fs.writeFileSync(path.join(out,width+'-http-fails.json'),JSON.stringify([...new Set(failures)],null,2));
  }finally{await b.close();}
 }
}finally{server.close();}
const gallery='<!doctype html><html lang="zh-CN"><meta charset=utf-8><title>UI验收证据</title><style>body{font:14px system-ui;background:#eee;color:#443a50}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}article{padding:8px;background:white;border-radius:8px;min-width:0}article.bad{outline:2px solid #d44}img{width:100%;height:390px;object-fit:contain;background:#f6f3f7}small{display:block;overflow-wrap:anywhere}</style><h1>真实页面截图 · '+all.length+' 项</h1><p>红框为自动发现候选问题；正常纵向滚动只记录，不等同于错误。</p><main>'+all.map(x=>'<article class="'+(x.issues.length?'bad':'')+'"><b>'+esc(x.name)+' '+x.width+'×'+x.height+'</b><small>'+esc(x.issues.join('；')||'OK')+'</small>'+(x.image?'<a href="'+x.image+'"><img loading=lazy src="'+x.image+'"></a>':'')+(x.scrollImage?'<a href="'+x.scrollImage+'">滚动末端截图</a>':'')+'</article>').join('')+'</main></html>';fs.writeFileSync(path.join(out,'index.html'),gallery);
console.log('SUMMARY',JSON.stringify({total:all.length,issues:all.filter(x=>x.issues.length).length,httpFailures:[...new Set(allHttp)].length}));if(!all.length||all.some(x=>x.issues.length)||allHttp.length){if(process.env.QA_REPORT_ONLY!=='1')process.exitCode=1;}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
