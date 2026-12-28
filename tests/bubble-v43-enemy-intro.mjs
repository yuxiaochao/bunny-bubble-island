import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {BESTIARY,CHAPTERS,STAGE} from '../web/bubble-chapters.mjs';
import {EnemyIntroQueue,ENEMY_INTRO_KEYS,ENEMY_INTRO_GAP,normalizeEnemyIntroSeen,rememberEnemyIntro,enemyIntroKey,enemyIntroInfo,enemyIntroDuration,enemyIntroArt,renderEnemyIntro} from '../web/bubble-enemy-intro.mjs';
const e=kind=>({kind,hp:10});
const game=(enemies=[],overrides={})=>({runId:'run-a',t:0,stage:STAGE('1-1'),status:'play',enemies:enemies.map(e),...overrides});
test('all bestiary archetypes have a safe unique ID, an illustrated art, tier and actionable hint',()=>{
 assert.deepEqual(ENEMY_INTRO_KEYS,Object.keys(BESTIARY));
 for(const id of ENEMY_INTRO_KEYS){const a=enemyIntroInfo(id);assert.equal(a.id,id);assert.equal(a.art,BESTIARY[id].art);assert.ok(a.name&&a.desc&&a.tip);assert.ok(['normal','elite','boss'].includes(a.tier));}
 assert.equal(enemyIntroInfo('__proto__'),null);assert.equal(enemyIntroInfo('unknown'),null);
 for(const s of CHAPTERS)assert.equal(enemyIntroKey(e('boss'),{stage:s}),'boss-'+s.id);
 assert.equal(enemyIntroKey(e('boss'),{map:'candy'}),'boss-1-2');
 assert.equal(enemyIntroKey(e('unknown')),null);
 assert.ok(enemyIntroDuration('boss')>enemyIntroDuration('elite'));
 assert.ok(enemyIntroDuration('elite')>enemyIntroDuration('normal'));
 assert.ok(enemyIntroDuration('boss',true)<enemyIntroDuration('boss',false));
});
test('profile field has stable bounded canonical serialization and retains all other fields',()=>{
 const raw=['boss-1-1','mint','mint','__proto__',true,{},'unknown'];
 assert.deepEqual(normalizeEnemyIntroSeen(raw),['mint','boss-1-1']);
 const p={stars:9,enemyIntroSeen:raw};const next=rememberEnemyIntro(p,'peach');
 assert.equal(next.stars,9);assert.notEqual(p,next);assert.deepEqual(next.enemyIntroSeen,['mint','peach','boss-1-1']);
 assert.deepEqual(normalizeEnemyIntroSeen(JSON.parse(JSON.stringify(next)).enemyIntroSeen),next.enemyIntroSeen);
 assert.deepEqual(normalizeEnemyIntroSeen(null),[]);assert.deepEqual(rememberEnemyIntro({},'invalid').enemyIntroSeen,[]);
});
test('simultaneous new enemies prioritize boss, elite, then ordinary with a simulation-time gap',()=>{
 const q=new EnemyIntroQueue(),g=game(['mint','mint','elite','boss','peach']);
 assert.equal(q.begin(g).id,'boss-1-1');assert.equal(q.begin(g),null);assert.equal(q.pending.size,3);
 assert.equal(q.skip(g.t).id,'boss-1-1');assert.equal(q.begin(g),null);
 g.t=ENEMY_INTRO_GAP;assert.equal(q.begin(g).id,'elite');q.skip(g.t);
 g.t+=ENEMY_INTRO_GAP;assert.equal(q.begin(g).id,'mint');q.skip(g.t);
 g.t+=ENEMY_INTRO_GAP;assert.equal(q.begin(g).id,'peach');q.skip(g.t);
 g.t+=ENEMY_INTRO_GAP;assert.equal(q.begin(g),null);
});
test('boss receives urgent priority after ordinary reveal but cannot overlay active presentation',()=>{
 const q=new EnemyIntroQueue(),g=game(['mint']);assert.equal(q.begin(g).id,'mint');
 g.enemies.push(e('boss'));assert.equal(q.begin(g),null);q.skip(g.t);
 assert.equal(q.begin(g).id,'boss-1-1');q.skip(g.t);
});
test('choice/loading and hidden gating retain discoveries without opening any introduction',()=>{
 const q=new EnemyIntroQueue(),g=game(['mint'],{status:'choice'});
 assert.equal(q.begin(g),null);assert.equal(q.pending.size,1);
 g.status='play';assert.equal(q.begin(g,[],{allow:false}),null);
 assert.equal(q.begin(g,[],{allow:true}).id,'mint');
});
test('visible frame clock automatically closes; hidden/stalled frame cannot consume duration; skip clears immediately',()=>{
 const q=new EnemyIntroQueue(),g=game(['mint']);const active=q.begin(g,[],{reduced:true});
 assert.equal(active.duration,enemyIntroDuration('normal',true));
 assert.equal(q.tick(999999,{visible:false,t:g.t}),null);assert.equal(q.elapsed,0);
 assert.equal(q.tick(999999,{visible:true,t:g.t}),null);assert.equal(q.elapsed,250);
 for(let i=0;i<4;i++)assert.equal(q.tick(250,{visible:true,t:g.t}),null);
 assert.equal(q.tick(250,{visible:true,t:g.t}).id,'mint');assert.equal(q.active,null);
});
test('dead/unknown enemies are ignored, old dead pending expires, cloud seen prevents duplicate after new run',()=>{
 const q=new EnemyIntroQueue(),g=game(['mint','unknown']);g.enemies.push({kind:'peach',hp:0});
 const intro=q.begin(g);assert.equal(intro.id,'mint');assert.equal(q.pending.size,0);
 let p=rememberEnemyIntro({},intro.id);q.skip(g.t);g.t=20;g.runId='new';assert.equal(q.begin(g,p.enemyIntroSeen),null);
 g.enemies=[e('elite')];assert.equal(q.begin(g,p.enemyIntroSeen,{allow:false}),null);g.t+=16;g.enemies=[];
 assert.equal(q.begin(g,p.enemyIntroSeen),null);assert.equal(q.pending.size,0);
 g.enemies=[e('elite')];assert.equal(q.begin(g,p.enemyIntroSeen).id,'elite');
});
test('preload covers voyage chapter crossing enemy types; practice excludes boss; seen is omitted',()=>{
 assert.ok(enemyIntroArt('2-1').includes(BESTIARY.mint.art));assert.ok(enemyIntroArt('3-1').includes(BESTIARY.mint.art));
 assert.ok(enemyIntroArt('2-3').includes(BESTIARY['boss-2-3'].art));assert.ok(!enemyIntroArt('2-3',['boss-2-3']).includes(BESTIARY['boss-2-3'].art));
 assert.ok(!enemyIntroArt('1-1',[],true).includes(BESTIARY['boss-1-1'].art));
});
test('accessible horizontal banner uses supplied full-art resolver and can skip; stylesheet preserves illustrated edges and motion preferences',()=>{
 const info={...enemyIntroInfo('boss-1-1'),reduced:true};const s=renderEnemyIntro(info,{uiAsset:id=>'/ui-safe/'+id+'.webp'});
 assert.match(s,/role="alertdialog"/);assert.match(s,/enemy-intro--boss reduced/);assert.match(s,/src="\/ui-safe\/angry-boss.webp"/);assert.match(s,/data-action="enemy-intro-skip"/);
 assert.match(s,/enemy-intro-description/);assert.match(s,/enemy-intro-tip/);assert.match(s,/enemy-intro-copy/);
 const css=fs.readFileSync(new URL('../web/bubble-enemy-intro.css',import.meta.url),'utf8');
 assert.match(css,/object-fit:contain/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/enemy-intro-overlay/);
});
