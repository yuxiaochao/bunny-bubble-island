/* Development-only UI lab. It serves the real dist, injects isolated synthetic
 * fixtures only on 127.0.0.1, and never connects to production saves/rankings. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../dist');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.atlas':'text/plain','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const F=[];const add=(name,view,params={})=>F.push({name,view,...params});
add('training-main','training');add('training-gear','training',{trainTab:'gear'});add('training-magic','training',{trainTab:'magic'});add('training-result','training-result',{trainResult:true});add('training-hud','play',{trainingHud:true});
add('home-new','home',{profile:'new'});add('home-veteran','home');add('home-large-count','home',{profile:'rich'});
for(const n of [1,2,3,4]){add('map-island-'+n,'map',{island:n});add('trials-island-'+n,'trials',{island:n});}
add('map-locked','map',{island:4,profile:'new'});add('settings','settings');add('cloud-local','cloud');add('cloud-offline','cloud',{cloud:'offline'});add('cloud-synced','cloud',{cloud:'synced'});add('cloud-conflict','cloud',{cloud:'conflict'});
for(const shopGroup of ['hero','wand','map'])add('shop-'+shopGroup,'shop',{group:shopGroup});
for(const weapon of ['star','crystal','giant','ice','rainbow']) add('weapon-'+weapon,'weapons',{weapon});
for(const set of ['frost','thunder','star','guardian']){add('gear-'+set,'equipment',{set});add('job-'+set,'equipment',{set,tab:'jobs'});}
add('gear-mixed','equipment',{set:'star',mixed:true});add('gear-detail-equipped','equipment',{set:'star',mixed:true,gearDetail:{type:'item',id:'star-armor'}});add('gear-detail-compare','equipment',{set:'star',mixed:true,gearDetail:{type:'item',id:'star-helmet'}});add('gear-detail-locked','equipment',{set:'guardian',profile:'limited',gearDetail:{type:'item',id:'guardian-focus'}});add('gear-detail-picker','equipment',{set:'star',mixed:true,gearDetail:{type:'slot',id:'helmet'}});add('gear-detail-set','equipment',{set:'star',mixed:true,gearDetail:{type:'set',id:'star'}});add('gear-locked','equipment',{set:'guardian',profile:'limited'});
for(const hero of ['hero','bear','cat']){add('awakening-'+hero,'hero-awakening',{hero});add('awakening-active-'+hero,'hero-awakening',{hero,awake:true});}
for(const node of ['home','workshop','greenhouse','academy','plaza','board'])add('garden-'+node,'garden',{node});
add('garden-locked','garden',{node:'workshop',profile:'garden'});
for(const facility of ['workshop','greenhouse','academy'])add('research-'+facility,'research',{facility});
for(const research of ['bounce','split','frost','rainbow','orbit','trail','rainstorm','twin','wide','quick','pierce','magnet','comet'])add('research-manual-'+research,'research',{research,researched:true});
add('research-locked','research',{facility:'workshop',research:'twin',profile:'limited'});add('research-unaffordable','research',{facility:'workshop',research:'bounce',profile:'limited'});
add('commissions','commissions');add('book','book');add('bestiary','bestiary');add('challenge','challenge');add('records-weapon','records',{group:'weapon'});add('records-hero','records',{group:'hero'});
for(const rank of ['empty','loading','error','one','full','long'])add('rank-'+rank,'leaderboard',{rank});
add('rank-trial','leaderboard',{rank:'full',group:'trial'});
add('expedition-select','expedition');add('expedition-route','expedition',{route:true});add('expedition-encounter','expedition',{route:true,encounter:true});add('expedition-retire','expedition',{route:true,retire:true});
add('loading-0','loading',{progress:0});add('loading-60','loading',{progress:.6});add('loading-retry','loading',{error:true});
add('choice-reported','choice',{cards:['trail','split'],active:'trail',aux:['split'],levels:{trail:1,split:1},choices:['rainbow','bounce','split']});
add('choice-common','choice',{choices:['quick','wide','magnet']});
add('choice-rare','choice',{choices:['bounce','rainbow','frost']});
add('choice-epic','choice',{choices:['branch-freeze','branch-burst','branch-pinball'],cards:['frost','split','bounce'],levels:{frost:2,split:2,bounce:2}});
for(const weapon of ['star','crystal','giant','ice','rainbow'])add('choice-evolution-'+weapon,'choice',{weapon,choices:['evo-weapon-'+weapon,'bounce','split'],cards:['bounce','split'],levels:{bounce:1,split:1}});
add('choice-chest','choice',{kind:'rare',choices:['chestGear','chestTempo','surgeGift']});
add('choice-treasure','choice',{kind:'treasure',choices:['heal','shieldGift','pulse']});
add('choice-market','choice',{kind:'market',choices:['bounce','twin','magnet']});
add('choice-forge','choice',{kind:'forge',choices:['evo-weapon-star','twin','quick']});
add('fusion','choice',{fusion:'combo:prism',choices:['bounce','split','quick']});
add('fusion-evolution','choice',{fusion:'evolution:weapon-star',choices:['evo-weapon-star','bounce','split']});
for(const enemy of ['mint','peach','plum','spitter','elite','hopper','splitter','sporeling','protector','mush-elite','ice-flurry','ice-skater','ice-wisp','ice-armor','ice-elite','coral-crab','coral-jelly','coral-puffer','coral-elite'])add('intro-'+enemy,'enemy-intro',{enemy});
for(const n of [1,2,3,4])for(const s of [1,2,3])add('intro-boss-'+n+'-'+s,'enemy-intro',{enemy:'boss-'+n+'-'+s});
add('pause','pause');add('quit-confirm','quit-confirm');add('outcome-win','outcome',{win:true});add('outcome-loss','outcome',{win:false});add('result-win','over',{win:true});for(const resultTab of ['loot','build','stats'])add('result-rich-'+resultTab,'over',{win:true,richResult:true,resultTab});add('result-loss','over',{win:false});add('growth-purchase','shop',{growth:'purchase',group:'hero'});add('growth-upgrade','garden',{growth:'upgrade',node:'workshop'});
add('play-hud','play');add('play-hud-boss','play',{boss:true});add('play-hud-challenge','play',{challenge:true});
const baseline={stars:3000,seeds:200,runs:20,wins:12,stageClears:['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3'],adventurer:{xp:900,version:1},selected:{hero:'hero',bubble:'star'},unlocked:{hero:['hero','bear','cat'],bubble:['star','crystal','giant','ice','rainbow']},equipment:{starter:true,owned:['frost','thunder','star','guardian'].flatMap(s=>['helmet','armor','boots','cape','wings','focus'].map(k=>s+'-'+k)),slots:{helmet:'thunder-helmet',armor:'star-armor',boots:'star-boots',cape:'star-cape',wings:'thunder-wings',focus:'thunder-focus'},jobs:['frost','thunder','star','guardian'],job:'thunder',hunt:'star'}};
const bootstrap='<script>sessionStorage.setItem("bubble-cloud-skipped","1");localStorage.setItem("bubble-island.profile.v2",JSON.stringify('+JSON.stringify(baseline)+'));localStorage.removeItem("bubble-island.cloud-guest.v1");const labFetch=window.fetch;window.fetch=(input,opts)=>{const u=new URL(typeof input==="string"?input:input.url||input,location.href);return u.origin===location.origin?labFetch(input,opts):Promise.reject(new Error("UI lab: external network disabled"))};</script>';
const digest=fs.readFileSync(path.join(root,'bubble.mjs'),'utf8').match(/bubble-model\.mjs\?v=(\d+)/)?.[1]||'681';
const hook=`
const UI_LAB_FIXTURES=${JSON.stringify(F)},UI_LAB_BASE=${JSON.stringify(baseline)};
let labBattleReady=false;
const labEnemy=await import('./bubble-enemy-intro.mjs?v=${digest}');
const labModel=await import('./bubble-model.mjs?v=${digest}');
const labVoyage=await import('./bubble-voyage.mjs?v=${digest}');
rankClient.load=async()=>{};
cloud.sync=async()=>{};
window.__uiLab={fixtures:UI_LAB_FIXTURES,get ready(){return ready},get view(){return view},get g(){return g},async show(name){
 const f=UI_LAB_FIXTURES.find(x=>x.name===name);if(!f)throw Error(name);
 clearTimeout(growthTimer);$('#growth-feedback')?.remove();clearChoiceTimers();introQueue.reset();
 const raw=structuredClone(UI_LAB_BASE);
 if(f.profile==='new')Object.assign(raw,{stars:0,seeds:0,runs:0,wins:0,stageClears:[],adventurer:{xp:0,version:1},equipment:{},unlocked:{hero:['hero'],bubble:['star']}});
 if(f.profile==='garden')raw.adventurer={xp:28,version:1};
 if(f.profile==='limited')Object.assign(raw,{stars:1,seeds:0,equipment:{},discovered:['bounce']});
 if(f.richResult)raw.adventurer={xp:760,version:1};if(f.profile==='rich'){raw.stars=123456789;raw.seeds=987654;}
 if(f.set&&!f.mixed&&f.profile!=='limited'){raw.equipment.slots=Object.fromEntries(['helmet','armor','boots','cape','wings','focus'].map(k=>[k,f.set+'-'+k]));raw.equipment.job=f.set;}
 if(f.hero)raw.selected.hero=f.hero;if(f.awake)raw.heroAwakening={version:1,owned:[f.hero],active:[f.hero]};if(f.researched){raw.research=[f.research];raw.technique=f.research;raw.buildings=['workshop','workshop-3','academy','academy-3','greenhouse','greenhouse-3'];}
 profile=normalizeProfile(raw);saveProfile(profile);cloud.record=null;cloud.conflict=null;cloud.status=f.cloud||'local';cloudSkipped=true;if(['synced','conflict'].includes(f.cloud)){cloud.record={nickname:'测试冒险家长昵称',token:'0'.repeat(64),revision:4,dirty:false};if(f.cloud==='conflict')cloud.conflict={nickname:'测试冒险家长昵称',revision:5,profile:normalizeProfile({...raw,stars:3010})};}
 shopGroup=f.group||'hero';equipmentSet=f.set||'star';equipmentTab=f.tab||'gear';equipmentDetail=f.gearDetail||null;heroAwakeSelected=f.hero||'hero';mapIsland=f.island||4;trialIsland=f.island||1;trialStage=selectTrialStage(profile,trialIsland);recordGroup=f.group||'weapon';gardenDraft=openGardenDraft(profile);if(f.node)gardenDraft=selectGardenNode(profile,gardenDraft,f.node);
 researchDraft=openResearchDraft(profile,f.facility);if(f.research)researchDraft=previewResearch(profile,researchDraft,f.research);
 weaponDraft=openLoadout(profile);if(f.weapon)weaponDraft=previewLoadout(weaponDraft,f.weapon,profile);pendingWeaponRun=null;
 routeRetire=!!f.retire;if(f.route){beginExpedition(profile,1,'ui-lab-route','v3');if(f.encounter){const v=profile.expedition?.voyage;const k=labVoyage.voyageOptions(v,profile.expedition.leg)[0];if(!pickEncounter(profile,k))throw Error('encounter fixture setup failed');}}
 if(f.encounter&&!profile.expedition?.voyage?.node)throw Error('encounter not selected');
 if(f.rank){const rows=Array.from({length:f.rank==='one'?1:['full','long'].includes(f.rank)?8:0},(_,i)=>({nickname:f.rank==='long'?'很长的冒险家名字123456789012345':('测试冒险家'+(i+1)),hero:['hero','bear','cat'][i%3],rank:i+1,clears:12-i,trialStars:35-i,duels:30-i,me:i===3}));Object.assign(rankClient,{entries:rows,stageTotal:12,board:f.group||'main',mine:null,joined:false,loading:f.rank==='loading',error:f.rank==='error'?'排行榜暂时无法连接，请重试。':''});}
 if(['choice','enemy-intro','pause','quit-confirm','outcome','over','play'].includes(f.view)&&!labBattleReady){scene.game.loop.wake();await start(false,'4-1');if(view!=='play')throw Error('full battle preview failed');labBattleReady=true;}
 if(f.view==='loading'){loadingRun=[false,'4-1'];loadingProgress=f.progress||0;loadingError=!!f.error;loadingBusy=false;}else{loadingBusy=false;loadingError=false;}
 g=createGame(113,false,{height:dims.height,stageId:'4-1',hero:profile.selected.hero,bubble:f.weapon||'star',profile});g.player.inv=99;g.nextSpawn=Infinity;g.nextWave=Infinity;g.nextShot=Infinity;g.nextEvent=Infinity;g.eliteSchedule=[];runSettled=true;runReward=f.win?128:17;runGear=null;runGarden=[];runChallenges=[];runDiscoveries=[];runRecordRewards=[];runAdventure=null;runFirst=false;runTrial=0;runDuel=null;runContract=null;runCommission=null;runExpedition=null;runMastery=false;
 if(f.view==='training'||f.trainResult||f.trainingHud){trainingDraft=openTraining(profile);trainingDraft=normalizeTraining({...trainingDraft,tab:f.trainTab||'main',active:'trail',aux:['frost','wide','bounce'],levels:{trail:2,frost:2,wide:1,bounce:1},evolutions:['snow']});if(f.trainResult||f.trainingHud){g=makeTrainingGame(profile,trainingDraft,dims.height);for(let i=0;i<180;i++)advanceTraining(g,{},1/60);if(f.trainResult)g.status='won';}}
 if(f.view==='choice'){Object.assign(g,{status:'choice',cards:f.cards||[],aux:f.aux||[],active:f.active||null,cardLevels:f.levels||{},choices:f.choices,choiceKind:f.kind||'level',rewardGearPreview:'thunder-helmet',combos:[]});}
 if(f.view==='enemy-intro')introQueue.active={...labEnemy.enemyIntroInfo(f.enemy),duration:999999};
 if(['outcome','over'].includes(f.view)){g.status=f.win?'won':'lost';g.bossCleared=!!f.win;g.t=142;g.stats.kills=50;outcomeElapsed=0;if(f.richResult){g.t=199;g.saved=428;g.stats.elites=2;g.technique='split';g.combos=['party','pinball','prism'];g.evolutions=['party','pinball','prism'];runReward=242;runGear={items:['star-wings','star-helmet'],jobs:['star'],source:'boss'};runAdventure={adventurerGain:26,adventurerLevelBefore:12,adventurerLevelAfter:12,adventurerUnlocked:[]};}}
 if(f.challenge){g.mastery=2;g.stageId='4-1';g.player.hp=3;}
 if(f.boss){profile.enemyIntroSeen=Object.keys(BESTIARY);const e=labModel.addEnemy(g,200,g.height*.23,'boss');g.bossId=e.id;g.bossSpawned=true;}
 setView(f.view);if(f.resultTab)overlay.querySelector('[data-result-tab='+f.resultTab+']')?.click();overlay.scrollTop=0;for(const el of overlay.querySelectorAll('*'))if(el.scrollTop)el.scrollTop=0;if(f.fusion){presentation={chosen:f.choices[0],events:[f.fusion],fusions:fusionSequence([f.fusion])};showFusionMoment(0);clearTimeout(choiceTimer);}
 if(f.growth){growthFeedback({stars:3000,seeds:200},{stars:f.growth==='purchase'?2972:3000,seeds:f.growth==='upgrade'?197:200},{title:f.growth==='purchase'?'伙伴加入':'升级成功',name:f.growth==='purchase'?'熊熊':'泡泡工坊',icon:f.growth==='purchase'?'bear':'facility-workshop',detail:f.growth==='upgrade'?'等级 1 → 2':'',major:true});}
 if(scene?.game?.loop){if(['choice','enemy-intro','pause','quit-confirm','outcome','over','play'].includes(f.view)){scene.bg.setTexture(g.map);scene.game.loop.wake();await new Promise(resolve=>scene.game.events.once('postrender',()=>{scene.game.loop.sleep();resolve()}));}else scene.game.loop.sleep();}
 return {name,requested:f.view,view,children:overlay.children.length};
}};
if(new URLSearchParams(location.search).has('fixture')){const boot=setInterval(()=>{if(ready){clearInterval(boot);window.__uiLab.show(new URLSearchParams(location.search).get('fixture'));}},50);}
`;
const labHtml=()=>`<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name=viewport content="width=device-width"><title>兔兔泡泡岛 UI 验收台</title><style>body{font:15px system-ui;margin:0;background:#eae3f4;color:#453857;display:grid;grid-template-columns:230px 1fr;height:100vh}nav{overflow:auto;background:#fff;padding:16px}button,select{font:inherit}nav button{display:block;width:100%;text-align:left;border:0;background:#f4f0f8;margin:4px 0;padding:8px;border-radius:8px}nav button:focus{outline:2px solid #9677ca}main{overflow:auto;text-align:center;padding:12px}iframe{border:1px solid #aaa;border-radius:12px;display:block;margin:12px auto;background:white;box-shadow:0 4px 20px #8b769c66}h2{margin:0 0 12px;font-size:18px}</style><nav><h2>UI 验收台</h2><small>真实游戏页面 · 测试数据<br>仅本地，不访问云存档</small><div id=list></div></nav><main><select id=size><option>393×760</option><option>320×568</option><option>360×640</option><option>430×860</option></select> <b id=label></b><iframe id=frame src="/game?fixture=home-new"></iframe></main><script>const F=${JSON.stringify(F)},frame=document.querySelector('#frame'),size=document.querySelector('#size');let current=F[0].name;function show(){let [w,h]=size.value.split('×');frame.width=w;frame.height=h;document.querySelector('#label').textContent=current;frame.src='/game?fixture='+current}for(const f of F){let b=document.createElement('button');b.textContent=f.name;b.onclick=()=>{current=f.name;show()};document.querySelector('#list').append(b)}size.onchange=show;show()</script></html>`;
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(labHtml());}const f=path.resolve(root,'.'+decodeURIComponent(u.pathname==='/game'?'/index.html':u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');if(f.endsWith('/index.html'))return res.end(fs.readFileSync(f,'utf8').replace('<head>','<head>'+bootstrap));if(f.endsWith('/bubble.mjs'))return res.end(fs.readFileSync(f,'utf8')+'\n'+hook);fs.createReadStream(f).pipe(res)});
module.exports={server,F,baseline};
if(require.main===module)server.listen(Number(process.env.PORT)||4178,'127.0.0.1',()=>console.log('UI lab http://127.0.0.1:'+server.address().port+' ('+F.length+' fixtures)'));
