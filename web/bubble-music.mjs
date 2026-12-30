/** Game score playback; separate from short battle cues. */
export const MUSIC_TRACKS=Object.freeze({
 harbor:'harbor.mp3',adventure:'adventure.mp3',mushroom:'mushroom.mp3',snow:'snow.mp3',coral:'coral.mp3',boss:'boss.mp3'
});
const KEY='bubble-island.audio.v2';
export function normalizeAudio(raw,legacy=true){
 const n=Number(raw?.volume);
 return {master:typeof raw?.master==='boolean'?raw.master:legacy,music:raw?.music!==false,effects:raw?.effects!==false,volume:raw?.volume!=null&&Number.isFinite(n)?Math.max(0,Math.min(1,n)):.55};
}
export function loadAudio(storage){
 try{return normalizeAudio(JSON.parse(storage?.getItem(KEY)??'null'),storage?.getItem('bubble-island.sound.v1')!=='0');}catch{return normalizeAudio(null);}
}
export function saveAudio(next,storage){const p=normalizeAudio(next);try{storage?.setItem(KEY,JSON.stringify(p));storage?.setItem('bubble-island.sound.v1',p.master?'1':'0');}catch{}return p;}
export const islandTrack=chapter=>({2:'mushroom',3:'snow',4:'coral'}[chapter]||'adventure');
export function musicScene(view,game,settingsReturn='home'){
 const combat=['play','choice','pause','quit-confirm','enemy-intro','outcome'].includes(view)||view==='settings'&&settingsReturn==='pause';
 return combat?{track:game?.bossSpawned&&!game?.bossCleared?'boss':islandTrack(game?.practice?1:game?.stage?.chapter),duck:view==='play'?1:view==='choice'?.42:.27}:{track:'harbor',duck:view==='over'?.63:1};
}
const gainTo=(param,value,t,seconds)=>{param.cancelScheduledValues(t);param.setTargetAtTime(value,t,seconds);};
export class MusicDirector{
 constructor(context,output,{fetcher=(...args)=>globalThis.fetch(...args),onStatus=()=>{}}={}){
  this.ctx=context;this.out=context.createGain();this.out.gain.value=0;this.out.connect(output);
  this.fetcher=fetcher;this.onStatus=onStatus;this.lastError=null;this.buffers=new Map();this.current=null;this.wanted=null;this.revision=0;this.volume=.55;this.duck=1;this.enabled=false;this.hidden=false;
  context.addEventListener?.('statechange',()=>this.notify());
 }
 status(){if(!this.enabled||!this.volume)return 'off';if(this.hidden)return 'waiting';if(this.lastError)return 'error';if(this.ctx.state&&this.ctx.state!=='running')return 'waiting';if(this.current?.track===this.wanted&&this.current)return 'playing';return this.wanted?'loading':'waiting';}
 notify(){this.onStatus(this.status());}
 load(track){
  if(!MUSIC_TRACKS[track])return Promise.reject(new Error('Unknown score'));
  if(!this.buffers.has(track)){
   const pending=Promise.resolve().then(()=>this.fetcher(new URL('./bubble-assets/music/'+MUSIC_TRACKS[track],import.meta.url))).then(r=>{if(!r.ok)throw new Error('Music fetch '+r.status);return r.arrayBuffer();}).then(bytes=>this.ctx.decodeAudioData(bytes)).catch(e=>{this.buffers.delete(track);throw e;});
   this.buffers.set(track,pending);
  }
  return this.buffers.get(track);
 }
 prefetch(tracks=Object.keys(MUSIC_TRACKS)){for(const id of tracks)this.load(id).catch(()=>{});}
 level(){gainTo(this.out.gain,this.enabled&&!this.hidden?Math.min(1,this.volume*1.12)*this.duck:0,this.ctx.currentTime,.09);}
 async setScene({track,duck=1},prefs,hidden=false){
  this.enabled=!!(prefs.master&&prefs.music);this.hidden=hidden;this.volume=prefs.volume;this.duck=duck;this.level();
  const target=this.enabled&&!hidden?track:null;
  if(target===this.wanted){this.notify();return;}
  this.wanted=target;this.lastError=null;const revision=++this.revision;this.notify();
  if(!target){this.fadeCurrent();this.notify();return;}
  try{
   let sourceTrack=target,buffer;try{buffer=await this.load(target);}catch(error){if(!['mushroom','snow','coral'].includes(target))throw error;if(revision!==this.revision||this.wanted!==target)return;sourceTrack='adventure';buffer=await this.load(sourceTrack);}
   if(revision!==this.revision||this.wanted!==target)return;
   if(this.current?.track===target){this.notify();return;}
   const now=this.ctx.currentTime,source=this.ctx.createBufferSource(),gain=this.ctx.createGain();
   source.buffer=buffer;source.loop=true;gain.gain.setValueAtTime(0,now);source.connect(gain).connect(this.out);source.start(now);
   this.fadeCurrent();this.current={track:target,sourceTrack,source,gain};gainTo(gain.gain,1,now,.25);this.notify();
  }catch(error){if(revision===this.revision){this.wanted=null;this.lastError=error;this.notify();console.warn('BGM loading failed:',error?.message||error);}}
 }
 fadeCurrent(){
  const old=this.current;if(!old)return;this.current=null;
  const t=this.ctx.currentTime;gainTo(old.gain.gain,0,t,.19);
  try{old.source.stop(t+1.05);}catch{}
  old.source.onended=()=>{try{old.source.disconnect();old.gain.disconnect();}catch{}};
 }
}
