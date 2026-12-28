/** Seed projects are permanent. Each facility has two meaningful upgrades,
 * unlocking additional starting-manual possibilities, not permanent damage. */
export const SEED_PROJECTS={
 workshop:{name:'泡泡工坊 II',art:'facility-workshop',cost:3,kind:'building',facility:'workshop',tier:2,detail:'双重泡泡手册',manual:'twin'},
 greenhouse:{name:'魔法温室 II',art:'facility-greenhouse',cost:3,kind:'building',facility:'greenhouse',tier:2,detail:'胖胖泡泡手册',manual:'wide'},
 academy:{name:'星光学院 II',art:'facility-academy',cost:4,kind:'building',facility:'academy',tier:2,detail:'呼呼泡泡手册',manual:'quick'},
 'workshop-3':{name:'泡泡工坊 III',art:'facility-workshop',cost:5,kind:'building',facility:'workshop',tier:3,requires:'workshop',detail:'穿穿星光手册',manual:'pierce'},
 'greenhouse-3':{name:'魔法温室 III',art:'facility-greenhouse',cost:5,kind:'building',facility:'greenhouse',tier:3,requires:'greenhouse',detail:'星星磁铁手册',manual:'magnet'},
 'academy-3':{name:'星光学院 III',art:'facility-academy',cost:6,kind:'building',facility:'academy',tier:3,requires:'academy',detail:'流星礼花手册',manual:'comet'},
 bear:{name:'熊熊营地',art:'bear',cost:4,kind:'hero',detail:'守护者伙伴'},
 cat:{name:'喵喵营地',art:'cat',cost:5,kind:'hero',detail:'疾风斥候伙伴'}
};
export function normalizeGardenProjects(raw){
 const ids=[...new Set((Array.isArray(raw.buildings)?raw.buildings:[]).filter(id=>Object.hasOwn(SEED_PROJECTS,id)&&SEED_PROJECTS[id].kind==='building'))];
 // Preserve any higher tier already saved, including its prerequisite.
 for(const id of [...ids]){const prev=SEED_PROJECTS[id].requires;if(prev&&!ids.includes(prev))ids.unshift(prev);}
 return {seeds:Math.max(0,Math.min(9999,Math.floor(Number(raw.seeds)||0))),buildings:ids};
}
export function projectOwned(p,id){if(!Object.hasOwn(SEED_PROJECTS,id))return false;const project=SEED_PROJECTS[id];return project.kind==='hero'?!!p.unlocked?.hero?.includes(id):!!p.buildings?.includes(id);}
export function canUnlockProject(p,id){if(!Object.hasOwn(SEED_PROJECTS,id))return false;const project=SEED_PROJECTS[id];return !projectOwned(p,id)&&(!project.requires||projectOwned(p,project.requires))&&Number.isFinite(p.seeds)&&p.seeds>=project.cost;}
export function unlockProject(p,id){if(!canUnlockProject(p,id))return false;const project=SEED_PROJECTS[id];if(project.kind==='hero'&&!Array.isArray(p.unlocked?.hero)||project.kind==='building'&&!Array.isArray(p.buildings))return false;p.seeds-=project.cost;if(project.kind==='hero')p.unlocked.hero.push(id);else p.buildings.push(id);return true;}
export const facilityRank=(p,id)=>projectOwned(p,id+'-3')?3:projectOwned(p,id)?2:1;
export const nextFacilityProject=(p,id)=>facilityRank(p,id)===1?id:facilityRank(p,id)===2?id+'-3':null;
