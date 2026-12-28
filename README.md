# 兔兔泡泡岛 · AWS Amplify Gen 3
V25，与原 ChatGPT Site 同一游戏版本（源提交 c6a1f4fdab3ef98df7ea65ab0aede2dd6d27088e）。

- 参考 zhengzhengClockin 的 amplify.jsonc：npm ci → npm run build → dist。
- 目标区域 ap-northeast-1（东京，与参考仓库的部署区域一致）。
- 静态游戏，无服务器依赖、无后端配置、无 secret。不要覆盖或连接已有打卡应用，不共享数据库/用户。
- 本地验证：npm ci；npm run build；npm test。
- 后续 Git 持续部署：使用独立的 GitHub 仓库，将本目录中 web/、tests/、package*.json、build.mjs、amplify.jsonc 与本 README 提交 main，在 AWS Amplify 控制台新建独立应用并授权该仓库；不要上传 dist/（构建生成）。
- 本地已构建的静态内容可用 AWS CLI `aws amplifygen3 deploy --prebuilt <zip> --env production --region ap-northeast-1`；首次部署确认账户、应用名、当前费用方案和生效 URL。也可通过 AWS 控制台直接上传。
- 现有浏览器存档按域名隔离。原站仍保留；AWS 新域名无法自动读取旧站本地存档。需在原站导出、在新站导入或另行做跨设备云存档。

## 项目边界
本仓库仅包含当前可玩的 2D 兔兔泡泡岛（Phaser、ES modules、原创游戏素材、Phaser 许可及对应回归测试）。历史 3D 实验室的未使用模型、代码与测试继续保留在原项目，不进入游戏仓库。

## V26 界面原则
优先用位置、插画、状态颜色、进度节点与动效传达信息；必要的技能效果和选择代价保留精简文字，辅助说明不重复显示。首页、武器选择、路线地图、抽卡、研究与委托使用同一视觉层级。游戏规则与存档结构未变。
