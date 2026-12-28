export const SEED_PROJECTS={
 workshop:{name:'泡泡工坊 II',art:'facility-workshop',cost:3,kind:'building',detail:'双重泡泡手册'},
 greenhouse:{name:'魔法温室 II',art:'facility-greenhouse',cost:3,kind:'building',detail:'胖胖泡泡手册'},
 academy:{name:'星光学院 II',art:'facility-academy',cost:4,kind:'building',detail:'呼呼泡泡手册'},
 bear:{name:'熊熊营地',art:'bear',cost:4,kind:'hero',detail:'守护者伙伴'},
 cat:{name:'喵喵营地',art:'cat',cost:5,kind:'hero',detail:'疾风斥候伙伴'}
};
export function normalizeGardenProjects(raw){return {seeds:Math.max(0,Math.min(9999,Math.floor(Number(raw.seeds)||0))),buildings:[...new Set((Array.isArray(raw.buildings)?raw.buildings:[]).filter(id=>SEED_PROJECTS[id]?.kind==='building'))]};}
export function projectOwned(p,id){const project=SEED_PROJECTS[id];return project?.kind==='hero'?p.unlocked.hero.includes(id):p.buildings.includes(id);}
export function unlockProject(p,id){const project=SEED_PROJECTS[id];if(!project||projectOwned(p,id)||p.seeds<project.cost)return false;p.seeds-=project.cost;if(project.kind==='hero')p.unlocked.hero.push(id);else p.buildings.push(id);return true;}
