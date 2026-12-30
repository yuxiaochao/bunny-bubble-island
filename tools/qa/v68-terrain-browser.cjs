const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright'),sp=require(process.env.CHROMIUM_PATH||'@sparticuz/chromium');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist'),out=process.env.QA_OUTPUT||'/tmp/v68-terrain';fs.mkdirSync(out,{recursive:true});
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\nwindow.__qa68={get g(){return g},get view(){return view},get scene(){return scene}};');fs.createReadStream(f).pipe(res)});
const stages=['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{for(const [width,height] of [[390,760],[320,568]])for(const [stage,hero] of [['2-2','bear'],['3-2','cat'],['4-1','hero'],['4-2','hero']]){
 if(process.env.CASE_STAGE&&process.env.CASE_STAGE!==stage||process.env.CASE_WIDTH&&Number(process.env.CASE_WIDTH)!==width)continue;
 const b=await chromium.launch({executablePath:await (sp.default||sp).executablePath(),args:[...(sp.default||sp).args,'--enable-unsafe-swiftshader'],headless:true});try{
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('https://**/*',r=>r.abort());if(process.env.FALLBACK)await c.route('**/danger-v68-frost.webp*',r=>r.abort());
 await c.addInitScript(p=>{sessionStorage.setItem('bubble-cloud-skipped','1');localStorage.setItem('bubble-island.profile.v2',JSON.stringify(p));},{stars:3000,runs:20,stageClears:stages,unlocked:{hero:['hero','bear','cat']},selected:{hero,bubble:'star'},enemyIntroSeen:['mint','peach','plum','spitter','elite','hopper','splitter','protector','sporeling','mush-elite','ice-wisp','ice-armor','ice-skater','ice-flurry','ice-elite','coral-crab','coral-jelly','coral-puffer','coral-elite']});
 const p=await c.newPage(),errs=[],fails=[];p.on('pageerror',e=>errs.push(e.message));p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+': '+r.status())});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('.home-version').waitFor();assert.equal(await p.locator('.home-version').textContent(),'V68');await p.locator('[data-action=map]').click();await p.locator('[data-island="'+stage[0]+'"]').click();await p.locator('[data-stage="'+stage+'"]').click();await p.locator('[data-action=weapon-confirm]').click();
 await p.waitForFunction(()=>__qa68.view==='play'&&__qa68.scene.spineBear?.root.visible,null,{timeout:40000});
 assert.equal(await p.evaluate(()=>__qa68.g.hero),hero);
 if(!process.env.FALLBACK)await p.waitForFunction(stage=>__qa68.scene.textures.exists('danger-v68-'+({'2':'spore','3':'frost','4':'coral'}[stage[0]])),stage,{timeout:25000});
 await p.evaluate(()=>{const g=__qa68.g;g.enemies=[];g.bubbles=[];g.hazards=[];g.effects=[];g.nextSpawn=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];g.player.inv=100;});
 const capture=async(name,pred,arg)=>{try{await p.waitForFunction(pred,arg,{timeout:7000});}catch(e){console.log('capture failed',name,await p.evaluate(()=>({view:__qa68.view,t:__qa68.g.t,player:__qa68.g.player,props:__qa68.g.props,spine:__qa68.scene.spineBear?.action,effects:__qa68.g.effects})));throw e;}await p.evaluate(()=>__qa68.scene.game.loop.sleep());try{await p.screenshot({path:path.join(out,width+'-'+stage+'-'+name+'.png')});}finally{await p.evaluate(()=>__qa68.scene.game.loop.wake());}};
 const place=async(kind,changes={})=>p.evaluate(({kind,changes})=>{const g=__qa68.g,o=g.props.find(o=>o.kind===kind);if(!o)throw new Error(kind);g.effects=[];g.hazards=[];Object.assign(g.player,{x:o.x,y:o.y,dash:0,...changes});return {x:o.x,y:o.y};},{kind,changes});
 if(stage==='2-2'){
  await place('pad');await p.keyboard.down('ArrowRight');await capture('pad-spring',()=>__qa68.g.stats.pads>0&&__qa68.scene.spineBear.action==='spring'&&!!document.querySelector('.terrain-gain'));await p.keyboard.up('ArrowRight');
  await place('fountain',{hp:3});await capture('fountain-happy',()=>__qa68.g.stats.fountains>0&&__qa68.scene.spineBear.action==='happy'&&!!document.querySelector('.terrain-gain'));assert.equal(await p.evaluate(()=>__qa68.g.player.hp),4);
 }else if(stage==='3-2'){
  await place('rink');await p.keyboard.down('ArrowRight');await capture('rink-slide',()=>__qa68.g.player.onRink&&Math.abs(__qa68.g.player.iceVX)>.12&&__qa68.scene.spineBear.action==='ice');await p.keyboard.up('ArrowRight');
  await place('campfire',{hp:4,chill:2});await capture('campfire-warm',()=>__qa68.g.stats.campfires>0&&__qa68.g.effects.some(e=>e.type==='terrain-fountain'&&e.healed===false)&&__qa68.scene.spineBear.action==='happy'&&!!document.querySelector('.terrain-gain'));assert.equal(await p.evaluate(()=>__qa68.g.player.hp),4);
 }else if(stage==='4-1'){
  await place('tidepool');await p.keyboard.down('ArrowRight');await capture('tide-boost',()=>__qa68.g.stats.tides>0&&__qa68.g.player.windTime>0&&__qa68.scene.spineBear.action==='happy'&&!!document.querySelector('.terrain-gain'));await p.keyboard.up('ArrowRight');await p.waitForTimeout(800);
  if(await p.evaluate(()=>__qa68.view==='choice')){await p.waitForTimeout(1100);await p.locator('[data-card]:visible').first().click();await p.waitForFunction(()=>__qa68.view==='play',null,{timeout:9000});}
  await place('whirlpool');await p.keyboard.down('ArrowRight');await capture('whirlpool-current',()=>__qa68.g.player.inCurrent&&__qa68.scene.spineBear.action==='ice');await p.keyboard.up('ArrowRight');
 }else{
  await place('pearlshrine',{guard:0,hp:5});await capture('pearl-guard',()=>__qa68.g.stats.pearls>0&&__qa68.g.player.guard===1&&__qa68.g.effects.some(e=>e.type==='coral-pearl'&&e.healed===false&&e.guardGained===true)&&!!document.querySelector('.terrain-gain'));assert.equal(await p.evaluate(()=>__qa68.g.player.hp),5);
  const enemy=await p.evaluate(async()=>{const {addEnemy}=await import('/bubble-model.mjs?v=680');const g=__qa68.g,p=g.player;g.enemies=[];g.effects=[];g.hazards=[];const e=addEnemy(g,p.x+130,p.y,'coral-jelly');e.timer=.02;return e.id;});
  await capture('jelly-hostile',()=>__qa68.g.effects.some(e=>e.type==='coral-threat'));assert.equal(await p.evaluate(()=>__qa68.g.effects.some(e=>e.type==='coral-tide')),false);
 }
 // An exact-radius controlled warning is resolved by the normal simulation.
 await p.evaluate(stage=>{const g=__qa68.g;g.enemies=[];g.hazards=[];g.effects=[];g.player.x=200;g.player.y=g.height*.74;g.hazards.push({id:g.id++,kind:stage[0]==='3'?'freeze':stage[0]==='4'?'coral':'spore',x:200,y:g.height*.42,r:43,warn:1.3,age:.52,life:1.75,used:false});},stage);
 await capture('warning',()=>__qa68.g.hazards[0]?.age>=.7&&!__qa68.g.hazards[0]?.used);
 const material=await p.evaluate(()=>{const h=__qa68.g.hazards[0],img=__qa68.scene.maps.ground.get('hazard-'+h.id);return {key:img.texture.key,width:img.displayWidth,r:h.r};});assert.equal(material.key,process.env.FALLBACK?'danger-frost':'danger-v68-'+({'2':'spore','3':'frost','4':'coral'}[stage[0]]));assert.equal(material.width,2*material.r);
 await capture('impact',()=>__qa68.g.hazards[0]?.used);
 assert.deepEqual(errs,[]);assert.deepEqual(fails,[]);console.log(JSON.stringify({width,height,stage,hero,terrain:true,material,warning:true,impact:true,errs,fails}));
 }finally{await b.close();}
}}finally{server.close();}})().catch(e=>{console.error(e);server.close();process.exit(1)});
