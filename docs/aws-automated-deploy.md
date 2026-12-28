# AWS 自动部署（一次配置）

目标：GitHub 的 `yuxiaochao/bunny-bubble-island` 仓库 main 分支通过临时 OIDC 凭证发布到现有 AWS 东京 Amplify Gen 3 游戏应用。不存储访问密钥，不创建新应用，不修改存档与排行后端。

## 只需要一次管理员授权

使用你已经登录的 AWS IAM 管理员或 SSO CLI profile，在项目根目录执行：

```powershell
python tools/setup_amplify_oidc.py --plan
python tools/setup_amplify_oidc.py --apply --profile <已有管理员profile>
```

脚本会验证账号、现有应用和权限范围；如同名角色设置不匹配则停止，绝不覆盖别的项目。脚本不接收密钥，不使用 Root 访问密钥。它创建或复用 GitHub OIDC provider，并创建 `BunnyBubbleIslandGitHubDeploy` 专用角色。

### 验证和启用

使用已经登录 GitHub 的 `gh` CLI 或仓库 Actions 页面，先验证预览：

```powershell
gh workflow run amplify-deploy.yml --repo yuxiaochao/bunny-bubble-island --ref main -f target=preview
```

预览成功且手机检查通过后发布生产版本：

```powershell
gh workflow run amplify-deploy.yml --repo yuxiaochao/bunny-bubble-island --ref main -f target=production
gh variable set AMPLIFY_AUTO_DEPLOY --repo yuxiaochao/bunny-bubble-island --body true
```

从此 main 的每次更新都会先构建和测试，才使用短期凭证发布。若需暂停自动发布，删除 `AMPLIFY_AUTO_DEPLOY` 变量；手动预览和发布仍可使用。CI 使用预建的 `dist` 静态目录，不触碰 DynamoDB、Lambda、IAM、数据库、其它应用，也不授予删除应用和部署的权限。上传暂存 API 不支持资源 ARN 限制，因此其两项权限按东京区域限制；实际部署仍只允许指定游戏和 preview/production 环境。

参考：[AWS 官方 Amplify Gen 3 GitHub Actions 部署文档](https://docs.aws.amazon.com/amplify/latest/userguide/build-with-amplifygen3-github-actions.html)、[AWS IAM GitHub OIDC 角色](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html)、[AWS Amplify Gen 3 权限表](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplifygen3.html)。
