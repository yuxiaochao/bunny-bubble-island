// All five starting weapons are free to try; previously bought wands remain independent modifiers.
export const WEAPONS={
 star:{name:'星光泡泡',art:'weapon-star',price:0,desc:'轻快连发 · 均衡易上手',tag:'连发',color:0x70bdf9,interval:.69,speed:265,r:8,damage:1,pierce:0,recipe:['quick','twin'],evoName:'彗星花火',evoDesc:'星光泡泡连发更快，再多一颗彗星弹',evoArt:'weapon-evo-star'},
 crystal:{name:'水晶泡泡',art:'weapon-crystal',price:0,desc:'高速穿透 · 一条线清理果冻',tag:'穿透',color:0x5da6e7,interval:.80,speed:355,r:8,damage:2,pierce:2,recipe:['bounce','wide'],evoName:'棱镜穿星',evoDesc:'多穿透两个目标，第一次命中向两侧折射水晶',evoArt:'weapon-evo-crystal'},
 giant:{name:'巨型泡泡',art:'weapon-giant',price:0,desc:'蓄力重击 · 大泡泡破裂冲击周围',tag:'爆裂',color:0xf6a353,interval:1.03,speed:202,r:16,damage:3,pierce:0,recipe:['wide','split'],evoName:'奶油星爆',evoDesc:'冲击圈更大，近处果冻受到双重震荡',evoArt:'weapon-evo-giant'},
 ice:{name:'寒冰泡泡',art:'weapon-ice',price:0,desc:'冰结控场 · 减速目标再次命中更强',tag:'冰冻',color:0x6cdbea,interval:.63,speed:244,r:9,damage:2,pierce:0,recipe:['frost','wide'],evoName:'雪晶王冠',evoDesc:'冰晶覆盖更广，冻结时间更长',evoArt:'weapon-evo-ice'},
 rainbow:{name:'彩虹泡泡',art:'weapon-rainbow',price:0,desc:'分身接力 · 命中洒出小彩虹',tag:'连锁',color:0xd67cd6,interval:.78,speed:247,r:9,damage:1,pierce:0,recipe:['rainbow','bounce'],evoName:'七彩流光',evoDesc:'命中额外分裂，彩虹泡泡自动寻找附近目标',evoArt:'weapon-evo-rainbow'}
};
export const weaponDef=id=>WEAPONS[id]||WEAPONS.star;
export const weaponRecipe=id=>'weapon-'+id;
export function weaponCadence(g,lvl=0){const w=weaponDef(g.weapon),quick=lvl?Math.max(.56,1-lvl*.138):1;return (g.weapon==='star'&&lvl?Math.max(.39,.69-lvl*.095):w.interval*quick)*(g.wand==='fan'?1.11:1)*(g.evolutions?.includes(weaponRecipe(g.weapon))&&g.weapon==='star'?.78:1);}
