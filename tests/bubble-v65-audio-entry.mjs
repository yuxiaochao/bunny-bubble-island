import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {firstBattleFrame,entryDeadline} from '../web/bubble-battle-entry.mjs';
import {musicScene,MusicDirector,normalizeAudio} from '../web/bubble-music.mjs';
test('each island has its own music and practice uses meadow',()=>{
 for(const [chapter,track] of [[1,'adventure'],[2,'mushroom'],[3,'snow'],[4,'coral']])assert.equal(musicScene('play',{stage:{chapter}}).track,track);
 assert.equal(musicScene('play',{practice:true,stage:{chapter:4}}).track,'adventure');
 assert.equal(musicScene('loading',{stage:{chapter:4}}).track,'harbor');
});
test('missing island score falls back to the existing original battle music',async()=>{
 const param=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(n){this.value=n;},setValueAtTime(n){this.value=n;}});
 const ctx={state:'running',currentTime:1,createGain(){return {gain:param(),connect(){return this;},disconnect(){}}},createBufferSource(){return {connect(){return this;},start(){this.started=true;},stop(){},disconnect(){}}},decodeAudioData:async a=>a};
 const asked=[];const d=new MusicDirector(ctx,{}, {fetcher:async url=>{const f=url.pathname.split('/').pop();asked.push(f);if(f==='snow.mp3')throw Error('offline');return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};}});
 await d.setScene(musicScene('play',{stage:{chapter:3}}),normalizeAudio(null));assert.deepEqual(asked,['snow.mp3','adventure.mp3']);assert.equal(d.current.sourceTrack,'adventure');assert.equal(d.status(),'playing');
});
test('entry waits for an actual renderer frame and rejects a stalled renderer',async()=>{
 const events=new EventEmitter();let settled=false;
 const frame=firstBattleFrame({game:{events}},{timeout:100,hidden:()=>false}).then(()=>settled=true);
 events.emit('postrender',null);await Promise.resolve();assert.equal(settled,false);events.emit('postrender',{});await frame;assert.equal(settled,true);assert.equal(events.listenerCount('postrender'),0);
 await assert.rejects(firstBattleFrame({game:{events}},{timeout:5,hidden:()=>false}),/frame timeout/);assert.equal(events.listenerCount('postrender'),0);
 await assert.rejects(entryDeadline(new Promise(()=>{}),5,'asset'),/asset timeout/);
});
