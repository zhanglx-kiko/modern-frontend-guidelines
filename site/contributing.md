---
title: 参与贡献与治理流程
description: 现代前端开发手册（凌霄版）的规则编写规范、来源核验要求、正反例同步与本地验证门禁。
---

# 参与贡献与治理流程

本手册以仓库中的 `handbook/` 为唯一正式规则事实源，以 Apache License 2.0 协议开源。所有规则新增、修订与工具映射均须经过来源核验、正反例夹具与完整自动化验证。

## 核心维护铁律

1. **只改唯一事实源**：所有正式规则位于 `handbook/rules/<domain>/FE-XXX-NNN.md`，章节与领域注册在 `handbook/chapters.json`，来源登记在 `handbook/sources.json`。
2. **禁止手改派生产物**：修改 `handbook/` 后必须运行 `npm run generate`，再运行只读 `npm run check:generated` 确认零漂移与零多余文件。受管派生产物涵盖根目录中文手册、`generated/`、`skills/modern-frontend-guidelines/references/`、`site/guide/` 与 `site/en/rule-reference.md`。
3. **一手来源真实核验**：每条规范引用都必须实际打开一手官方规范、MDN 或框架/工具官方文档，如实填写 URL、章节定位、适用版本、核验日期与覆盖边界；自主工程决策必须使用 `type: "LX"` 且 `url: null`，严禁伪造官方出处。
4. **工具配置与夹具双向闭环**：修改 ESLint / Stylelint / TypeScript 配置时，必须同步维护 `fixtures/lint/` 正反例与 `manifest.json`，并运行 `npm run verify:fixtures` 验证生产配置探针与正反例精确命中。
5. **退役规则永不复用**：删除或替代旧规则时，将其编号加入 `handbook/chapters.json` 的 `retiredIds`，永久禁止复用。

完整规则编写语法（受控 Markdown 子集、Frontmatter Schema 与评审清单）请查阅仓库根目录的 `CONTRIBUTING.md`。
