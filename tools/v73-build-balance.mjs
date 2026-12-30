import {normalizeProfile} from '../dist/bubble-progress.mjs';
import {BUILD_CONTRACTS,BUILD_CONTRACT_IDS,buildQuota} from '../dist/bubble-contracts.mjs';
import {CHAPTERS} from '../dist/bubble-chapters.mjs';
import {playRoute} from '../tests/helpers/route-sim.mjs';
import {playGuardian} from '../tests/helpers/guardian-sim.mjs';
const slots=['helmet','armor','boots','cape','wings','focus'];
for(const stageId of ['1-3','2-3','3-3','4-3'])for(const id of BUILD_CONTRACT_IDS.slice(4)){const d=BUILD_CONTRACTS[id],job=d.job;
 const p=normalizeProfile({stageClears:CHAPTERS.map(s=>s.id),adventurer:{xp:1970,version:1},equipment:{jobs:[job],job,paths:{[job]:d.path},owned:slots.map(s=>job+'-'+s),slots:Object.fromEntries(slots.map(s=>[s,job+'-'+s]))}});
 for(const bubble of [d.weapon])for(const seed of [77,82]){const g=(job==='guardian'?playGuardian:playRoute)({stageId,path:null,hero:'bear',bubble,profile:p,contractId:id,seed});console.log(JSON.stringify({id,stageId,bubble,seed,status:g.status,count:g.stats[d.counter],quota:buildQuota(stageId,id),t:g.t,damage:g.stats.damage}));}
}
