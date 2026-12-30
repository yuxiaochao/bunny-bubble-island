import {makeCloudRPC,validToken} from './bubble-cloud.mjs?v=542';
import {uiAsset as asset} from './bubble-assets-plan.mjs?v=542';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const boards=['main','trial'];
const num=(v,max)=>Number.isInteger(v)?Math.max(0,Math.min(max,v)):0;
export function rankEntry(row,stageTotal=9){
 stageTotal=stageTotal===12?12:9;
 if(!row||typeof row.nickname!=='string'||![...row.nickname].length||[...row.nickname].length>24)return null;
 return {nickname:row.nickname,hero:['hero','bear','cat'].includes(row.hero)?row.hero:'hero',clears:num(row.clears,stageTotal),trialStars:num(row.trialStars,stageTotal*3),duels:num(row.duels,stageTotal*5),rank:num(row.rank,50),me:row.me===true};
}
export class Leaderboard {
 constructor({config,getToken=()=>'',rpc,notify=()=>{},now=()=>Date.now()}){
  this.rpc=rpc||makeCloudRPC(config);this.getToken=getToken;this.notify=notify;this.now=now;
  this.board='main';this.stageTotal=9;this.entries=[];this.mine=null;this.joined=false;this.loading=false;this.error='';this.memberBusy=false;
  this.sequence=0;this.syncing=false;this.checkedToken='';this.lastSyncAt=-Infinity;
 }
 token(){const t=this.getToken();return validToken(t)?t:''}
 emit(){this.notify(this)}
 async load(board=this.board){
  if(!boards.includes(board))board='main';
  const changed=this.board!==board;this.board=board;const seq=++this.sequence,token=this.token();
  if(changed)this.entries=[];
  this.loading=true;this.error='';this.emit();
  try{
   const r=await this.rpc('bubble_rank_list',{p_board:board,...(token?{p_token:token}:{})});
   if(seq!==this.sequence||token!==this.token())return;
   if(r.status!=='ok'||r.board!==board||!Array.isArray(r.entries))throw Error('bad-list');
   this.stageTotal=r.stageTotal===12?12:9;this.entries=r.entries.slice(0,50).map(row=>rankEntry(row,this.stageTotal)).filter(x=>x&&x.rank>0);this.mine=rankEntry(r.mine,this.stageTotal);this.joined=!!this.mine;
   this.checkedToken=token;
  }catch{if(seq===this.sequence)this.error='排行榜暂时无法连接，请重试。';}
  finally{if(seq===this.sequence){this.loading=false;this.emit()}}
 }
 async membership(action,{prepare=async()=>true}={}){
  const token=this.token();
  if(!token||this.memberBusy||!['join','leave'].includes(action))return false;
  this.memberBusy=true;this.error='';this.emit();
  try{
   if(action==='join'&&!await prepare())throw Error('save-required');
   if(token!==this.token())return false;
   const r=await this.rpc('bubble_rank_member',{p_action:action,p_token:token});
   if(token!==this.token())return false;
   if(r.status!=='ok')throw Error(r.status||'member');
   this.joined=r.joined===true;this.mine=rankEntry(r.mine,this.stageTotal);this.checkedToken=token;
   await this.load(this.board);return true;
  }catch(e){this.error=e.message==='save-required'?'请先让云存档同步成功。':e.message==='nickname-invalid'?'这个昵称不能上榜，请更换昵称。':'操作暂未完成，请稍后重试。';return false}
  finally{this.memberBusy=false;this.emit()}
 }
 /** Sync only when the private save is confirmed. A server refresh cannot opt in. */
 async sync(){
  const token=this.token();
  if(!token||this.syncing||this.memberBusy)return;
  if(this.checkedToken===token&&!this.joined)return;
  this.syncing=true;
  try{
   if(this.checkedToken!==token){
    const r=await this.rpc('bubble_rank_member',{p_action:'status',p_token:token});
    if(token!==this.token()||r.status!=='ok')return;
    this.checkedToken=token;this.joined=r.joined===true;this.mine=rankEntry(r.mine,this.stageTotal);
   }
   if(!this.joined)return;
   const r=await this.rpc('bubble_rank_member',{p_action:'refresh',p_token:token});
   if(token!==this.token()||r.status!=='ok')return;
   this.joined=r.joined===true;this.mine=rankEntry(r.mine,this.stageTotal);this.lastSyncAt=this.now();this.emit();
  }catch{/* A stale or unavailable ranking must not affect game saves. */}
  finally{this.syncing=false}
 }
}
const art=(id,cls='')=>`<img ${cls?'class="'+cls+'"':''} src="${asset(id)}" alt="" draggable="false">`;
const score=(r,board,n=9)=>board==='trial'?`${r.trialStars}<small>/${n*3}</small>`:`${r.clears}<small>/${n}</small>`;
const badge=(r,board,n=9)=>board==='trial'?`擂台 ${r.duels}/${n*5}`:`试炼 ${r.trialStars}/${n*3}`;
function podiumCard(r,board,n){
 const tier=r.rank===1?'gold':r.rank===2?'silver':'bronze';
 return `<div class="rank-podium-player ${tier} ${r.me?'rank-me':''}"><span class="rank-medal">${r.rank}</span><div class="rank-avatar">${art(r.hero)}</div><b class="rank-nickname">${esc(r.nickname)}${r.me?'<i class="rank-self-tag">我</i>':''}</b><strong>${score(r,board,n)}</strong><small>${badge(r,board,n)}</small></div>`;
}
function rowCard(r,board,n){
 return `<div class="rank-list-row ${r.me?'rank-me':''}"><span class="rank-position">${r.rank}</span>${art(r.hero,'rank-row-avatar')}<div><b>${esc(r.nickname)}${r.me?'<i class="rank-self-tag">我</i>':''}</b><small>${badge(r,board,n)}</small></div><strong>${score(r,board,n)}</strong></div>`;
}
export function renderLeaderboard(state,{hasGuest=false}={}){
 const n=state.stageTotal===12?12:9,board=boards.includes(state.board)?state.board:'main',rows=(state.entries||[]).map(row=>rankEntry(row,n)).filter(Boolean);
 // Podium contains real players only, even when the board has fewer than three.
 const podium=rows.slice(0,3),other=rows.slice(3),self=state.mine&&rankEntry(state.mine,n),disabled=state.memberBusy?'disabled':'';
 const ordered=podium.length===3?[podium[1],podium[0],podium[2]]:podium;
 const content=rows.length?`<div class="rank-podium rank-count-${podium.length}" aria-label="榜单前三">${ordered.map(r=>podiumCard(r,board,n)).join('')}</div>${other.length?`<div class="rank-list">${other.map(r=>rowCard(r,board,n)).join('')}</div>`:''}`:
 state.loading?`<div class="rank-empty">${art('ui-v42-rank')}<b>正在查询榜单</b></div>`:
 `<div class="rank-empty">${art('ui-v42-rank')}<b>${state.error?esc(state.error):'等待第一位冒险家'}</b>${state.error?'<button class="secondary" data-action="rank-retry">重新连接</button>':''}</div>`;
 return `<section class="shop-panel rank-panel"><header class="shop-head"><button class="shop-back" data-action="home" aria-label="返回">${art('ui-v41-back')}</button><h2>排行榜</h2><div class="rank-heading-icon">${art('ui-v42-rank')}</div></header>
 <div class="rank-tabs" aria-label="选择榜单">${[['main',n===9?'前三岛主线':'主线进度','star'],['trial',n===9?'前三岛试炼':'星光试炼','garden-crown']].map(([id,name,icon])=>`<button data-rank-board="${id}" class="${board===id?'selected':''}" aria-pressed="${board===id}">${art(icon)}<b>${name}</b></button>`).join('')}</div>
 <div class="rank-scroll" tabindex="0" aria-label="排名前50">${content}</div>
 <div class="rank-bottom">${state.error&&rows.length?`<small class="rank-error">${esc(state.error)}</small>`:''}${state.joined&&self?`<div class="rank-own">${art(self.hero)}<span><b>${esc(self.nickname)} · 我</b><small>${rows.find(r=>r.me)?'当前第 '+rows.find(r=>r.me).rank+' 名':'我的成绩'}</small></span><strong>${score(self,board,n)}</strong></div><button class="secondary rank-leave" data-action="rank-leave" ${disabled}>退出排行榜</button>`:`<div class="rank-privacy">仅公开昵称、角色和通关成绩，可随时退出。</div>${state.error&&!rows.length?'':state.error?`<small class="rank-error">${esc(state.error)}</small>`:''}<button class="primary" data-action="${hasGuest?'rank-join':'rank-name'}" ${disabled}>${state.memberBusy?'处理中…':hasGuest?'参加排行榜':'设置昵称后参加'}</button>`}</div></section>`;
}
