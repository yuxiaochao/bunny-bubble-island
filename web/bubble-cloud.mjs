/** Passwordless guests: nickname is just a label, a generated secret is the capability.
 * All gameplay remains local-first. Conditional revisions protect cloud state from stale devices. */
export const GUEST_KEY='bubble-island.cloud-guest.v1';
export const BACKUP_KEY='bubble-island.cloud-backup.v1';
export const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
export const validName=n=>typeof n==='string'&&n.trim().length>0&&[...n.trim()].length<=24&&!/[\u0000-\u001f\u007f]/.test(n);
const signature=p=>JSON.stringify(p);
function read(storage,key){try{return JSON.parse(storage?.getItem(key)||'null')}catch{return null;}}
function write(storage,key,v){try{if(!storage||typeof storage.setItem!=='function')return false;storage.setItem(key,JSON.stringify(v));return true}catch{return false;}}
export function makeGuestToken(crypto=globalThis.crypto){const a=new Uint8Array(32);crypto.getRandomValues(a);return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');}
export function guestRecord(raw){if(!raw||!validToken(raw.token)||!validName(raw.nickname)||!Number.isInteger(raw.revision)||raw.revision<0||raw.revision>=2147483646)return null;return {token:raw.token,nickname:raw.nickname.trim(),revision:raw.revision,dirty:!!raw.dirty,baseline:typeof raw.baseline==='string'?raw.baseline:'',asked:true};}
export function makeCloudRPC(config,fetcher=(...a)=>globalThis.fetch(...a)){
 return async (name,params)=>{
  if(!config?.url?.startsWith('https://')||!config?.key)throw Error('Cloud unavailable');
  const ac=new AbortController(), timer=setTimeout(()=>ac.abort(),12000);
  try{const res=await fetcher(config.url.replace(/\/$/,'')+'/rest/rpc/'+name,{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json'},body:JSON.stringify(params),cache:'no-store',signal:ac.signal});if(!res.ok)throw Error('HTTP '+res.status);let data=await res.json();if(Array.isArray(data)&&data.length===1)data=data[0];if(!data||typeof data.status!=='string')throw Error('Invalid response');return data;}finally{clearTimeout(timer);}
 };
}
export class GuestCloud {
 constructor({config,storage,getProfile,applyProfile,normalize=x=>x,hasLocalProfile=()=>true,notify=()=>{},rpc,crypto=globalThis.crypto,delay=800}){
  this.enabled=!!(config?.url?.startsWith('https://')&&config?.key);this.storage=storage;this.getProfile=getProfile;this.applyProfile=applyProfile;this.normalize=normalize;this.hasLocalProfile=hasLocalProfile;this.notify=notify;this.rpc=rpc||makeCloudRPC(config);this.crypto=crypto;this.delay=delay;this.record=guestRecord(read(storage,GUEST_KEY));this.status=this.enabled?this.record?'checking':'guest':'local';this.conflict=null;this.timer=0;this.busy=null;this.epoch=0;this.applying=false;
 }
 persist(){return !!this.record&&write(this.storage,GUEST_KEY,this.record);}
 setStatus(s){this.status=s;this.notify(this);}
 get name(){return this.record?.nickname||'';}
 get token(){return this.record?.token||'';}
 get dirty(){return !!this.record?.dirty;}
 async start(){
  if(!this.enabled||!this.record)return;
  if(this.busy)return this.busy;
  if(!this.hasLocalProfile()&&this.record.dirty){this.record.dirty=false;this.persist();}
  if(this.hasLocalProfile()&&(this.record.dirty||this.record.baseline!==signature(this.getProfile()))){this.record.dirty=true;this.persist();return this.flush();}
  const epoch=this.epoch;
  this.busy=(async()=>{try{
    this.setStatus('checking');const r=await this.rpc('bubble_guest_load',{p_token:this.token});if(epoch!==this.epoch)return;
    if(r.status==='missing'){if(this.record.revision>0&&!this.hasLocalProfile()){this.setStatus('offline');return;}this.record.revision=0;this.record.dirty=true;this.persist();this.setStatus('pending');return;}
    if(r.status!=='ok'||!Number.isInteger(r.revision)||!r.profile||!validName(r.nickname))throw Error('Invalid save');
    if(this.record.dirty&&this.hasLocalProfile()){if(r.revision!==this.record.revision){this.conflict=r;this.setStatus('conflict');}else this.setStatus('pending');return;}
    this.acceptRemote(r);
   }catch{if(epoch===this.epoch)this.setStatus('offline');}finally{this.busy=null;if(this.dirty&&!this.conflict&&this.status!=='offline')this.schedule();}})();
  return this.busy;
 }
 acceptRemote(r){const profile=this.normalize(r.profile);this.record.nickname=r.nickname;this.record.revision=r.revision;this.record.dirty=false;this.record.baseline=signature(profile);this.persist();this.applying=true;try{this.applyProfile(profile);}finally{this.applying=false;}this.conflict=null;this.setStatus('synced');}
 async register(name){
  if(!this.enabled||!validName(name)||this.record||this.busy)return false;
  this.record={token:makeGuestToken(this.crypto),nickname:name.trim(),revision:0,dirty:true,baseline:'',asked:true};if(!this.persist()){this.record=null;this.setStatus('local');return false;}this.setStatus('pending');await this.flush();return true;
 }
 rename(name){if(!this.record||!validName(name)||this.record.nickname===name.trim())return false;this.record.nickname=name.trim();this.markDirty(true);return true;}
 markDirty(force=false){if(!this.enabled||!this.record||this.applying)return;const now=signature(this.getProfile());if(!force&&now===this.record.baseline&&!this.record.dirty)return;this.record.dirty=true;this.persist();if(!this.conflict){this.setStatus('pending');this.schedule();}}
 schedule(){clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=0;void this.flush();},this.delay);}
 async flush(){
  clearTimeout(this.timer);this.timer=0;
  if(this.busy)return this.busy;
  if(!this.enabled||!this.record||!this.record.dirty||this.conflict)return;
  const epoch=this.epoch,p=this.getProfile(),snapshot=signature(p),nickname=this.name,revision=this.record.revision;
  this.busy=(async()=>{try{
    this.setStatus('saving');const r=await this.rpc('bubble_guest_save',{p_token:this.token,p_nickname:nickname,p_profile:p,p_revision:revision});if(epoch!==this.epoch)return;
    if(r.status==='saved'&&Number.isInteger(r.revision)){this.record.revision=r.revision;this.record.baseline=snapshot;this.record.dirty=signature(this.getProfile())!==snapshot||this.name!==nickname;this.persist();this.setStatus(this.dirty?'pending':'synced');}
    else if(r.status==='conflict'){if(r.profile&&signature(this.normalize(r.profile))===snapshot&&r.nickname===nickname){this.record.revision=r.revision;this.record.baseline=snapshot;this.record.dirty=signature(this.getProfile())!==snapshot||this.name!==nickname;this.persist();this.setStatus(this.dirty?'pending':'synced');}else{this.conflict=r;this.setStatus('conflict');}}
    else if(r.status==='missing'&&revision>0){this.conflict={status:'missing',nickname,revision:0,profile:null};this.setStatus('conflict');}
    else throw Error('Invalid save');
   }catch{if(epoch===this.epoch)this.setStatus('offline');}finally{this.busy=null;if(this.dirty&&!this.conflict&&this.status==='pending')this.schedule();}})();return this.busy;
 }
 async retry(){if(!this.enabled||!this.record)return false;if(this.conflict)return false;return this.dirty?this.flush():this.start();}
 async resolve(choice){
  if(!this.conflict||this.busy)return false;const r=this.conflict;
  if(choice==='remote'&&r.profile){write(this.storage,BACKUP_KEY,{profile:this.getProfile(),record:this.record});this.acceptRemote(r);return true;}
  if(choice==='local'){if(r.profile)write(this.storage,BACKUP_KEY,{profile:r.profile,record:{...this.record,nickname:r.nickname,revision:r.revision}});this.record.revision=r.revision;this.record.dirty=true;this.conflict=null;this.persist();await this.flush();return true;}return false;
 }
 async migrate(code){
  const token=String(code||'').trim().toLowerCase();if(!this.enabled||!validToken(token)||this.busy)return false;
  if(token===this.token)return true;
  this.setStatus('checking');
  const task=(async()=>{try{const r=await this.rpc('bubble_guest_load',{p_token:token});if(r.status!=='ok'||!r.profile||!validName(r.nickname)||!Number.isInteger(r.revision)){this.setStatus(this.record?'offline':'guest');return false;}
   if(this.record||this.getProfile()){write(this.storage,BACKUP_KEY,{profile:this.getProfile(),record:this.record});}
   this.epoch++;this.record={token,nickname:r.nickname,revision:r.revision,dirty:false,baseline:'',asked:true};this.acceptRemote(r);return true;
  }catch{this.setStatus('offline');return false;}finally{this.busy=null;if(this.dirty&&!this.conflict&&this.status!=='offline')this.schedule();}})();this.busy=task;return task;
 }
}
