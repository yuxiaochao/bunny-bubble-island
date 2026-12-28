/** Permanent achievements are earned by specific play, not purchases or time gates. */
export const GARDEN=[
 {id:'seed',name:'第一朵魔法花',art:'garden-seed',goal:'组成任意一套魔法组合',target:1,metric:'recipes',reward:5},
 {id:'windmill',name:'彩虹风车',art:'garden-windmill',goal:'发现任意史诗分支',target:1,metric:'branches',reward:8,magic:'branchMaster'},
 {id:'pond',name:'星光喷泉',art:'garden-pond',goal:'发现任意传说进化',target:1,metric:'legends',reward:12,magic:'legendMaster'},
 {id:'tree',name:'许愿星树',art:'garden-tree',goal:'发现 4 种魔法组合',target:4,metric:'recipes',reward:12},
 {id:'crown',name:'星光王冠',art:'garden-crown',goal:'完成任意关卡星光挑战',target:1,metric:'mastery',reward:16},
 {id:'island',name:'庆典纪念塔',art:'garden-island',goal:'通关首章三关',target:3,metric:'clears',reward:12}
];
export function journeyCount(p,metric){return ({recipes:p.recipes,branches:p.discovered?.filter(x=>x.startsWith('branch-')),legends:p.discovered?.filter(x=>x.startsWith('evo-')),mastery:p.masteryClears,clears:p.stageClears}[metric]||[]).length;}
export const nextGoal=p=>GARDEN.find(item=>!p.garden?.includes(item.id));
export const journeyMagic=p=>[...(p.challenges||[]),...GARDEN.filter(i=>i.magic&&p.garden?.includes(i.id)).map(i=>i.magic)];
export const uniqueStrings=arr=>Array.isArray(arr)?[...new Set(arr.filter(x=>typeof x==='string'&&/^[a-zA-Z0-9-]{1,40}$/.test(x)))].slice(0,100):[];
