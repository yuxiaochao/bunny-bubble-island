import {playRoute} from '../tests/helpers/route-sim.mjs';
const jobs={frost:'ice',guardian:'giant',star:'star',thunder:'crystal'};
const slots=['helmet','armor','boots','cape','wings','focus'];
for(const stageId of ['1-1','2-3','4-3'])for(const hero of ['hero','bear','cat'])for(const bubble of Object.values({...jobs,rainbow:'rainbow'})){
 const g=playRoute({stageId,bubble,hero,path:null,seed:99});console.log(JSON.stringify({stageId,hero,bubble,win:g.status==='won',damage:g.stats.damage,saved:g.saved,time:g.t}));
}
for(const [job,bubble] of Object.entries(jobs))for(const hero of ['hero','bear','cat'])for(const seed of [99,100]){
 const owned=slots.map(s=>job+'-'+s),equipment={owned,slots:Object.fromEntries(slots.map(s=>[s,job+'-'+s])),jobs:[job],job,hunt:job};
 const g=playRoute({stageId:'4-3',hero,bubble,seed,path:null,profile:{equipment}});console.log(JSON.stringify({stageId:'4-3',job,hero,bubble,seed,win:g.status==='won',damage:g.stats.damage,saved:g.saved,time:g.t}));
}
for(const bubble of Object.values({...jobs,rainbow:'rainbow'})){const g=playRoute({stageId:'1-1',bubble,hero:'hero',path:null,seed:99,active:false});console.log(JSON.stringify({idle:true,bubble,win:g.status==='won',damage:g.stats.damage,saved:g.saved,time:g.t}));}
