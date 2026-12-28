import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAudio,saveAudio,normalizeAudio,musicScene,MusicDirector,MUSIC_TRACKS} from '../web/bubble-music.mjs';
const storage=()=>({m:new Map(),getItem(k){return this.m.get(k)??null;},setItem(k,v){this.m.set(k,v);}});
const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(n){this.value=n;},setValueAtTime(n){this.value=n;}});
function fake(){
 const nodes=[],ctx={currentTime:2,createGain(){return {gain:param(),connect(){return this;},disconnect(){}};},createBufferSource(){const node={connect(){return this;},start(){this.started=true;},stop(){this.stopped=true;},disconnect(){}};nodes.push(node);return node;},decodeAudioData:async a=>a};
 return {ctx,nodes,director:new MusicDirector(ctx,{}, {fetcher:async url=>({ok:true,arrayBuffer:async()=>url.pathname})})};
}
const prefs=normalizeAudio(null);
test('audio preferences migrate legacy mute and persist independent settings',()=>{
 const s=storage();s.setItem('bubble-island.sound.v1','0');assert.equal(loadAudio(s).master,false);
 saveAudio({master:true,music:false,effects:true,volume:.35},s);
 assert.deepEqual(loadAudio(s),{master:true,music:false,effects:true,volume:.35});
 assert.equal(normalizeAudio({volume:2}).volume,1);assert.equal(normalizeAudio({volume:-1}).volume,0);
});
test('context-aware music selects harbor, adventure and boss, ducks without restarting',()=>{
 assert.deepEqual(musicScene('home',{}),{track:'harbor',duck:1});
 assert.equal(musicScene('play',{}).track,'adventure');
 assert.deepEqual(musicScene('choice',{bossSpawned:true}),{track:'boss',duck:.42});
 assert.deepEqual(musicScene('settings',{bossSpawned:true},'pause'),{track:'boss',duck:.27});
 assert.equal(musicScene('over',{bossSpawned:true}).track,'harbor');
});
test('crossfade and duck retain source; mute and background stop playback',async()=>{
 const {nodes,director:d}=fake();
 await d.setScene(musicScene('home',{}),prefs);assert.equal(nodes.length,1);assert.equal(nodes[0].loop,true);
 await d.setScene(musicScene('play',{}),prefs);assert.equal(nodes.length,2);assert.equal(nodes[0].stopped,true);
 await d.setScene(musicScene('choice',{}),prefs);assert.equal(nodes.length,2);assert.ok(d.out.gain.value<.30);
 await d.setScene(musicScene('play',{bossSpawned:true}),prefs);assert.equal(nodes.length,3);assert.equal(nodes[1].stopped,true);
 await d.setScene(musicScene('play',{bossSpawned:true}),prefs,true);assert.equal(d.out.gain.value,0);assert.equal(nodes[2].stopped,true);
 await d.setScene(musicScene('pause',{bossSpawned:true}),prefs);assert.equal(nodes.length,4);
 await d.setScene(musicScene('pause',{bossSpawned:true}),{...prefs,music:false});assert.equal(nodes[3].stopped,true);
});
test('slow previous track may not take over after scene switch or mute',async()=>{
 const {ctx,nodes}=fake();const resolve={};
 const d=new MusicDirector(ctx,{}, {fetcher:url=>new Promise(r=>{resolve[url.pathname.split('/').at(-1)]=()=>r({ok:true,arrayBuffer:async()=>url.pathname});})});
 const a=d.setScene(musicScene('home',{}),prefs);await Promise.resolve();
 const b=d.setScene(musicScene('play',{}),prefs);await Promise.resolve();
 resolve['adventure.mp3']();await b;resolve['harbor.mp3']();await a;
 assert.equal(d.current.track,'adventure');assert.equal(nodes.length,1);
});
test('all tracks are packaged as compact non-empty MP3 files',()=>{
 for(const filename of Object.values(MUSIC_TRACKS)){const bytes=readFileSync(new URL('../web/bubble-assets/music/'+filename,import.meta.url));assert.ok(bytes.length>100000&&bytes.length<350000);assert.ok(bytes[0]===0xff||bytes.subarray(0,3).toString()==='ID3');}
});
test('browser fetch receiver is preserved and music reports actual loading / playing',async()=>{
 const {ctx}=fake();ctx.state='running';
 const original=globalThis.fetch,states=[];
 try{
  globalThis.fetch=function(url){assert.equal(this,globalThis,'native fetch must run with its global receiver');return Promise.resolve({ok:true,arrayBuffer:async()=>String(url)});};
  const d=new MusicDirector(ctx,{}, {onStatus:s=>states.push(s)});
  await d.setScene(musicScene('home',{}),prefs);
  assert.equal(d.status(),'playing');assert.ok(states.includes('loading'));
  assert.ok(d.out.gain.value>.5,'music should be audible at default volume');
 }finally{globalThis.fetch=original;}
});
test('failed score load reports error, next interaction retries and clears failure',async()=>{
 const {ctx}=fake();ctx.state='running';let calls=0;
 const d=new MusicDirector(ctx,{}, {fetcher:async()=>{if(++calls===1)throw new Error('offline');return {ok:true,arrayBuffer:async()=>new ArrayBuffer(2)};}});
 const scene=musicScene('home',{});
 await d.setScene(scene,prefs);assert.equal(d.status(),'error');assert.equal(d.wanted,null);
 await d.setScene(scene,prefs);assert.equal(d.status(),'playing');assert.equal(calls,2);
 await d.setScene(scene,{...prefs,music:false});assert.equal(d.status(),'off');
});
