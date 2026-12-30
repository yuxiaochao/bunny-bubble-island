/** Bounded startup stages. A timed-out promise cannot open the battle later. */
export function entryDeadline(work,ms,phase){
 let timer;return Promise.race([Promise.resolve(work),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(phase+' timeout')),ms);})]).finally(()=>clearTimeout(timer));
}
/** Wait on the engine's actual renderer rather than a fake fixed delay. */
export function firstBattleFrame(scene,{timeout=5000,hidden=()=>document.hidden}={}){
 if(hidden())return Promise.resolve();
 const events=scene?.game?.events;if(!events)return Promise.reject(new Error('renderer unavailable'));
 return new Promise((resolve,reject)=>{
  let timer;const cleanup=()=>{clearTimeout(timer);events.off('postrender',render);};
  const render=renderer=>{if(!renderer&&!hidden())return;cleanup();resolve();};
  timer=setTimeout(()=>{cleanup();hidden()?resolve():reject(new Error('battle frame timeout'));},timeout);events.on('postrender',render);
 });
}
