# 发布准备检查清单（本地只读参考）

逐次核对拟发布的版本、提交与授权范围。打标签、创建 GitHub Release 需项目所有者授权。发布 npm 包或启用 GitHub Pages 需要单独授权。

## 1. 自动化只读预检

在仓库根目录运行只读预检脚本（不会修改任何文件、不会创建 tag、不会访问远端发布接口）：

```bash
npm run verify:repo
npm run verify:release-readiness
```

两项预检都核对来源登记及 Git 交付集合。无 `.git` 的源码包只验证磁盘文件，发布前还要在真实检出目录复核可见性。Git 查询出错时先修复环境，禁止改用归档结论代替。

## 2. 发布前必核项

1. **许可与版本边界**：
   - 确认根目录 `LICENSE` 为完整 Apache License 2.0，且根 `package.json` 与全部 5 个隔离子项目的 `package.json` 均声明 `"license": "Apache-2.0"` 及 `"private": true`；对应 `package-lock.json` 使用 lockfileVersion 3，并与包名、版本和许可证元数据一致。
   - 项目所有者授权后，在 `CHANGELOG.md` 填入实际发布日期，核对中英文入口、手册和站点版本。发布前确认远端验证所用的提交与候选一致。
2. **唯一事实源与派生产物零漂移**：
   - 运行 `npm run verify:rules` 与只读 `npm run check:generated` 全部退出 `0`。
   - 运行 `npm run verify:skills` 确认离线独立 Skill 在仓库外临时目录零断链。
   - 从[场景指南](../site/scenarios.md)进入规则和样板，按 [AI 指引](../ai/README.md)试一次只读审核。执行 `npm run docs:pdf`，按[打印说明](./print.md)复核中文、书签、跳转和分页。导出物只在本地保留。
3. **双环境全量门禁**：
   - 干净安装全部 6 套隔离依赖：`npm run ci:all`（退出 `0`）。
   - 普通环境运行 `npm run verify:all`（含 `verify`、`docs:build`、`verify:docs`、`verify:examples`，全部退出 `0`）。
   - `CI=true` 干净环境（不设置 `TSESTREE_SINGLE_RUN`）运行 `npm run verify`（退出 `0`）。
4. **安全与机密卫生**：
   - 运行 Gitleaks 或等效秘密扫描，确认零真实密钥、Token 或敏感路径泄露。
   - 核对 `.github/workflows/verify.yml` 不含未经授权的自动发布或 Pages 部署步骤。
5. **诚实披露未验证范围**：
   - 在 Release Note 中如实标注当前自动化仅实测 Playwright Chromium，未覆盖 Firefox/Safari 实机、真实读屏器。
