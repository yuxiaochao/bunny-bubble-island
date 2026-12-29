const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../web'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const qaOutput=process.env.QA_OUTPUT||path.join(require('node:os').tmpdir(),'bubble-rig-qa');fs.mkdirSync(qaOutput,{recursive:true});
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1'),f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)});
const slots=['helmet','armor','boots','cape','wings','focus'],sets=['frost','thunder','star','guardian'];const owned=sets.flatMap(s=>slots.map(k=>s+'-'+k));const full=s=>Object.fromEntries(slots.map(k=>[k,s+'-'+k]));
const advanced={stars:999,seeds:90,stageClears:['1-1','1-2','1-3'],enemyIntroSeen:['mint','peach','plum','spitter','elite','hopper','splitter','sporeling','protector','mush-elite','boss-2-1'],adventurer:{version:1,xp:1200,legacy:true,settled:[]},unlocked:{hero:['hero','bear','cat']},equipment:{owned,starter:true,hunt:'frost',jobs:sets}};
const cases=[{hero:'bear',set:'frost',slots:{helmet:'frost-helmet',armor:'frost-armor',focus:'frost-focus'}},{hero:'bear',set:'thunder',slots:full('thunder')},{hero:'cat',set:'star',slots:full('star')},{hero:'hero',set:'guardian',slots:full('guardian')},{hero:'cat',set:'mixed',slots:{helmet:'frost-helmet',armor:'star-armor',boots:'guardian-boots',cape:'thunder-cape',focus:'thunder-focus'}},{hero:'hero',set:'bare',slots:{}}];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [width,height] of [[390,760]])for(const cse of [cases[0]]){
 const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route('https://*.execute-api.ap-northeast-1.amazonaws.com/**',r=>r.abort());await c.addInitScript(p=>{sessionStorage.setItem('bubble-cloud-skipped','1');if(!localStorage.getItem('bubble-island.profile.v2'))localStorage.setItem('bubble-island.profile.v2',JSON.stringify(p));},{...advanced,selected:{hero:cse.hero,bubble:'star'},equipment:{...advanced.equipment,slots:cse.slots},heroAwakening:(cse.set==='guardian'||cse.set==='star')?{owned:[cse.hero],active:[cse.hero]}:undefined});
 const page=await c.newPage(),errors=[],fails=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)fails.push(r.url()+' '+r.status())});await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('.home-version').waitFor();assert.match(await page.locator('.home-version').textContent(),/^V(?:5[3-9]|[6-9]\d|\d{3,})$/);
 // Observe the actual Phaser container via a test-only hook, not a production
 // debug interface. The game itself constructs and animates every attachment.
 await page.evaluate(()=>{const p=Phaser.GameObjects.Container.prototype,orig=p.setVisible;p.setVisible=function(v){if(this.name==='character-rig')window.__qaRig=this;return orig.call(this,v)};});
 if(cse.hero==='bear'&&cse.set==='frost'){
  await page.locator('[data-action=garden]:visible').first().click();await page.locator('[data-garden-node=workshop]').click();await page.locator('[data-action=equipment]').click();
  assert.match(await page.locator('[data-wear-slot=armor]').getAttribute('src'),/wear-v53-frost-armor-bear/);
  await page.locator('[data-equipment-unequip=armor]').click();assert.equal(await page.locator('[data-wear-slot=armor]').count(),0);
  await page.locator('[data-equipment-equip=frost-armor]').click();assert.match(await page.locator('[data-wear-slot=armor]').getAttribute('src'),/wear-v53-frost-armor-bear/);
  await page.locator('[data-action=equipment-back]').click();await page.locator('[data-action=home]').first().click();
 }
 await page.locator('[data-action=map]:visible').first().click();await page.locator('[data-stage="2-1"]:visible').first().click();const confirm=page.locator('[data-action=weapon-confirm]:visible');if(await confirm.count())await confirm.click();
 await page.waitForFunction(()=>window.__qaRig?.visible,{timeout:30000});
 const skip=page.locator('[data-action=enemy-intro-skip]:visible');if(await skip.count())await skip.click();await page.waitForTimeout(250);
 const state=()=>page.evaluate(()=>{const r=window.__qaRig;return{x:r.x,y:r.y,flip:r.scaleX,visible:r.visible,parts:Object.fromEntries(r.list.map(i=>[i.name,{visible:i.visible,frame:i.frame.name,rotation:i.rotation,x:i.x,y:i.y,width:i.displayWidth}])),legacy:r.scene.hero.visible,legacyEquipment:[...(r.scene.equipmentLayer||new Map()).values()].filter(x=>x.visible).length,awakeMantle:!!r.scene.heroAwakeMantle?.visible,awakeAura:!!r.scene.heroAwakeAura}});
 let a=await state();assert.equal(a.legacy,false);assert.equal(a.legacyEquipment,0);assert.ok(a.visible);if(cse.set==='guardian'||cse.set==='star'){assert.equal(a.awakeMantle,false);assert.equal(a.awakeAura,true);}
 const expected={helmet:cse.slots.helmet,'armor-body':cse.slots.armor+'-body','armor-l':cse.slots.armor+'-l','armor-r':cse.slots.armor+'-r','boot-l':cse.slots.boots+'-l','boot-r':cse.slots.boots+'-r',cape:cse.slots.cape,wings:cse.slots.wings,focus:cse.slots.focus};
 for(const [slot,key] of Object.entries(expected)){const p=a.parts['rig-'+slot];const equipped=key&&!key.startsWith('undefined');assert.equal(p.visible,!!equipped,slot+' '+cse.set);if(equipped)assert.equal(p.frame,key,slot);}
 const assertAttached=s=>{for(const [a,b] of [['helmet','head'],['armor-l','arm-l'],['armor-r','arm-r'],['focus','arm-r'],['boot-l','leg-l'],['boot-r','leg-r']]){const x=s.parts['rig-'+a],y=s.parts['rig-'+b];if(x.visible){assert.equal(x.rotation,y.rotation,a+' rotation');assert.equal(x.x,y.x,a+' x');assert.equal(x.y,y.y,a+' y');}}};assertAttached(a);
 // Actually walk onto a real map spring, observing the sprite while physics
 // and terrain effects run normally. Joystick is held on screen, not game state.
 let props=await page.evaluate(()=>[...window.__qaRig.scene.maps.prop.values()].map(i=>({key:i.texture.key,x:i.x,y:i.y})));
 const pad=props.find(p=>p.key==='prop-pad');assert.ok(pad,JSON.stringify(props));
 const box=await page.locator('canvas').boundingBox(),sx=box.x+box.width*.5,sy=box.y+box.height*.55;
 await page.mouse.move(sx,sy);await page.mouse.down();
 let spring=false;
 for(let t=0;t<100;t++){
  const v=await state();const dx=pad.x-v.x,dy=pad.y-(v.y-13),length=Math.hypot(dx,dy)||1;
  if(v.parts['rig-head'].frame==='head-spring'){spring=true;assertAttached(v);await page.screenshot({path:path.join(qaOutput,'v53-bear-frost-real-spring.png')});break;}
  await page.mouse.move(sx+dx/length*54,sy+dy/length*54);await page.waitForTimeout(65);
 }
 await page.mouse.up();assert.ok(spring,'did not trigger spring; real props '+JSON.stringify(props));
 await page.locator('#pause').click();assert.deepEqual(errors,[]);assert.deepEqual(fails,[]);
 console.log(JSON.stringify({width,height,hero:cse.hero,set:cse.set,parts:Object.values(a.parts).filter(p=>p.visible).length,spring:true,errors,fails}));await c.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exit(1)});
