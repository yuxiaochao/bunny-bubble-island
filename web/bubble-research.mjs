/** Research is a route choice, not unlimited permanent stats: exactly one 
    starting skill replaces the first XP card and occupies its usual slot. */
export const FACILITIES=[
 {id:'workshop',name:'泡泡工坊',art:'facility-workshop',desc:'研究不同的弹道'},
 {id:'greenhouse',name:'魔法温室',art:'facility-greenhouse',desc:'研究范围与控制'},
 {id:'academy',name:'星光学院',art:'facility-academy',desc:'研究主动魔法'}
];
export const RESEARCH={
 bounce:{facility:'workshop',art:'bounce',name:'弹珠手册',desc:'开局获得弹弹泡泡',goal:'发现弹弹泡泡',need:'bounce',price:25},
 split:{facility:'workshop',art:'split',name:'分身手册',desc:'开局获得分身泡泡',goal:'发现分身泡泡',need:'split',price:25},
 frost:{facility:'greenhouse',art:'frost',name:'冰晶手册',desc:'开局获得冰冰泡泡',goal:'发现冰冰泡泡',need:'frost',price:30},
 rainbow:{facility:'greenhouse',art:'rainbow',name:'虹光手册',desc:'开局获得彩虹回响',goal:'发现彩虹回响',need:'rainbow',price:35},
 orbit:{facility:'academy',art:'orbit',name:'星环手册',desc:'开局获得星环护卫',goal:'发现星环护卫',need:'orbit',price:35,active:true},
 trail:{facility:'academy',art:'frost',name:'冰河手册',desc:'开局获得冰花足迹',goal:'发现冰花足迹',need:'trail',price:40,active:true},
 rainstorm:{facility:'academy',art:'rainstorm',name:'星雨手册',desc:'开局获得彩虹星雨',goal:'发现彩虹星雨',need:'rainstorm',price:40,active:true},
 twin:{facility:'workshop',art:'twin',name:'双子手册',desc:'开局获得双重泡泡',goal:'工坊 II · 发现双重泡泡',need:'twin',price:0,seeds:2,building:'workshop'},
 wide:{facility:'greenhouse',art:'wide',name:'胖胖手册',desc:'开局获得胖胖泡泡',goal:'温室 II · 发现胖胖泡泡',need:'wide',price:0,seeds:2,building:'greenhouse'},
 quick:{facility:'academy',art:'quick',name:'疾风手册',desc:'开局获得呼呼泡泡',goal:'学院 II · 发现呼呼泡泡',need:'quick',price:0,seeds:2,building:'academy'},
 pierce:{facility:'workshop',art:'pierce',name:'穿星手册',desc:'泡泡穿过一个果冻继续飞',goal:'工坊 III · 发现穿穿星光',need:'pierce',price:0,seeds:3,building:'workshop-3'},
 magnet:{facility:'greenhouse',art:'magnet',name:'引星手册',desc:'更远的星星飞向伙伴',goal:'温室 III · 发现星星磁铁',need:'magnet',price:0,seeds:3,building:'greenhouse-3'},
 comet:{facility:'academy',art:'rainbow',name:'流星手册',desc:'定时向射程内较远的果冻送出高速流星',goal:'学院 III · 发现流星礼花',need:'comet',price:0,seeds:3,building:'academy-3',active:true}
};
export function researchState(p,id){const r=RESEARCH[id];if(!r)return 'invalid';if(p.research?.includes(id))return 'owned';if(r.building&&!p.buildings?.includes(r.building))return 'locked';return p.discovered?.includes(r.need)||p.recipes?.some(x=>({bounce:['pinball','snow','prism'],split:['bloom','party','prism'],frost:['snow','glacier'],rainbow:['bloom'],trail:['glacier']}[id]||[]).includes(x))?'available':'locked'}
export function facilityLevel(p,id){return Object.keys(RESEARCH).filter(k=>RESEARCH[k].facility===id&&p.research?.includes(k)).length;}
export function availableResearch(p){return Object.keys(RESEARCH).filter(id=>researchState(p,id)==='available');}
export function normalizeResearch(raw){const research=[...new Set(Array.isArray(raw.research)?raw.research.filter(id=>Object.hasOwn(RESEARCH,id)):[])];return {research,technique:research.includes(raw.technique)?raw.technique:null};}
export const COMMISSION_GROUPS={
 rescue:{name:'救援委托',art:'mint',tasks:[
  {label:'救出 25 个伙伴',goal:25,key:'saved',reward:9},
  {label:'救出 45 个伙伴',goal:45,key:'saved',reward:12},
  {label:'救出 65 个伙伴',goal:65,key:'saved',reward:15},
  {label:'救出 90 个伙伴',goal:90,key:'saved',reward:18}]},
 magic:{name:'魔法委托',art:'fusion-bloom',tasks:[
  {label:'组合 1 套魔法',goal:1,key:'combos',reward:10},
  {label:'发现 1 个史诗分支',goal:1,key:'branches',reward:13},
  {label:'觉醒 1 个融合魔法',goal:1,key:'evolutions',reward:17},
  {label:'组合 2 套魔法',goal:2,key:'combos',reward:19}]},
 explore:{name:'冒险委托',art:'ui-v40-commission',tasks:[
  {label:'救出 1 个精英',goal:1,key:'elites',reward:10},
  {label:'击败任意首领',goal:1,key:'boss',reward:14},
  {label:'闪避 10 次且受击不超过 3 次',goal:10,key:'dashes',maxDamage:3,reward:16},
  {label:'取得星光挑战胜利',goal:1,key:'mastery',reward:19}]}
};
const clampCount=x=>Math.max(0,Math.min(100000,Math.floor(Number(x)||0)));
export function normalizeCommissions(raw){const counts={};for(const id of Object.keys(COMMISSION_GROUPS))counts[id]=clampCount(raw.commissions?.counts?.[id]);return {counts,selected:Object.hasOwn(COMMISSION_GROUPS,raw.commissions?.selected)?raw.commissions.selected:null};}
export function commissionFor(p,id=p.commissions?.selected){const group=COMMISSION_GROUPS[id];if(!group)return null;const index=p.commissions?.counts?.[id]||0;return {...group.tasks[index%group.tasks.length],group:id,index,name:group.name,art:group.art};}
export function commissionProgress(g,c){if(!c)return 0;return ({saved:g.saved,combos:g.combos?.length,branches:Object.keys(g.branches||{}).length,evolutions:g.evolutions?.length,elites:g.stats?.elites,boss:g.bossCleared&&g.status==='won'?1:0,dashes:g.stats?.dashes,mastery:g.mastery&&g.bossCleared&&g.status==='won'?1:0}[c.key]||0);}
export function commissionMet(g,c){return !!c&&!g.practice&&g.stageId&&commissionProgress(g,c)>=c.goal&&(c.maxDamage==null||(g.stats?.damage||0)<=c.maxDamage);}

export const canResearch=(p,id)=>researchState(p,id)==='available'&&(p.stars>=RESEARCH[id].price)&&(p.seeds||0)>=(RESEARCH[id].seeds||0);
