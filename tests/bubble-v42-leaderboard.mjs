import test from 'node:test';import assert from 'node:assert/strict';
import {Leaderboard,renderLeaderboard,rankEntry} from '../web/bubble-leaderboard.mjs';
const token='a'.repeat(64),row={nickname:'测试兔',hero:'hero',clears:4,trialStars:3,duels:2,rank:1,me:true};
test('榜单只呈现真实服务器条目，昵称安全转义，无虚假玩家',()=>{
 const s={board:'main',entries:[],mine:null,joined:false};
 assert.match(renderLeaderboard(s),/等待第一位冒险家/);assert.doesNotMatch(renderLeaderboard(s),/rank-podium-player/);
 s.entries=[{...row,nickname:'<b>兔</b>'}];assert.match(renderLeaderboard(s),/&lt;b&gt;兔&lt;\/b&gt;/);assert.doesNotMatch(renderLeaderboard(s),/<b>兔<\/b>/);
 assert.equal(rankEntry({...row,hero:'unknown'}).hero,'hero');
});
test('参与需要主动授权，后台刷新不静默加入，退出不再刷数据',async()=>{
 let joined=false,calls=[];const rpc=async (route,p)=>{calls.push(p.p_action||p.p_board);if(route==='bubble_rank_list')return {status:'ok',board:p.p_board,entries:joined?[row]:[],mine:joined?row:null};if(p.p_action==='join')joined=true;if(p.p_action==='leave')joined=false;return {status:'ok',joined,mine:joined?row:null}};
 const c=new Leaderboard({config:{},getToken:()=>token,rpc});await c.sync();assert.deepEqual(calls,['status']);assert.equal(c.joined,false);
 assert.equal(await c.membership('join',{prepare:async()=>false}),false);assert.equal(joined,false);
 assert.equal(await c.membership('join'),true);await c.load('trial');assert.equal(c.board,'trial');assert.equal(c.entries.length,1);await c.sync();assert.ok(calls.includes('refresh'));
 assert.equal(await c.membership('leave'),true);let n=calls.length;await c.sync();assert.equal(calls.length,n);assert.equal(c.entries.length,0);
});
