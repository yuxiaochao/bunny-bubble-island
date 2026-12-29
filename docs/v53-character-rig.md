# V53：角色换装开发结构

## 原因
V51/V52 工坊使用注册过的独立图层，但战斗仍把背包图标按固定坐标叠在自带盾牌或魔杖的旧角色动作帧上，装备会漂浮、遮挡错误。四套装备的轮廓也太接近。

## 采用成熟 2D 换装原则
- [Spine Skins](https://esotericsoftware.com/spine-skins)：把可变外观对应到稳定插槽，动画驱动关节而不是某个道具图片；不同皮肤可组合。
- [Spine Runtime Skins](https://esotericsoftware.com/spine-runtime-skins)：同一角色动作可以复用于混合装备。
- [Phaser Container](https://docs.phaser.io/phaser/concepts/gameobjects/container)：父级坐标、旋转、缩放继承到子对象。现有 Phaser 项目内实现关节式装配，未集成商业 Spine 运行时。

## 实际实现
素体拆成头、躯干、左右手臂、左右腿；披风和翼在背后；头饰和头部共享锚点，左右袖甲与手臂共享枢轴、左右靴独立跟随腿，武器跟随握持手。原来的碰撞与伤害模型保持不变。战斗图集只加载当前角色的一张 WebP，装备换装不会重建动作模型。普通/稀有等既有玩法保持原有逻辑。

四个美术流派分别为厚毛绒冰霜冬装、锐利非对称闪电轻甲、柔软星月魔法袍、厚重森林叶甲。头饰、武器、靴子、翅膀、披风也采用不同轮廓。重新绘制的四张原画图集通过 `tools/render-v53-character-rig.py` 注册成可混搭的部件，战斗与工坊对应同一素材源。攻击、受击、弹跳、治疗、滑冰和胜利表情均为独立绘制。

## 美术交接
`art-source/v53/` 保留原画参考图集的优化版，分别是衣服、靴/头饰、翼/手持、表情。最终高质量部件和战斗贴图位于 `web/bubble-assets/`。修改原画时可用相同布局重新绘制图集，再执行注册脚本：
```bash
python tools/render-v53-character-rig.py art-source/v53/clothes.webp art-source/v53/boots-headgear.webp art-source/v53/wings-staffs.webp art-source/v53/faces.webp
python tools/render-v45-menu-art.py
npm run build
npm test
```
参考图集为便于版本管理的压缩副本，重导出不保证与第一次高清原画导出的哈希一致；正式游戏素材保留实际验收结果。

真实浏览器回归（隔离合成测试存档，不访问生产存档）：
```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium --only-shell
node tools/qa/character-rig-browser.cjs
node tools/qa/character-rig-terrain.cjs
```
两种竖屏尺寸对四套、混搭、裸装、觉醒分别开战；检查真实角色容器中的装配、武器与手臂和靴与腿的变换一致性、移动、翻转、无旧装备叠层。第二个脚本通过真实摇杆走到蘑菇弹床，检查角色弹起惊讶表情与装备关节。
