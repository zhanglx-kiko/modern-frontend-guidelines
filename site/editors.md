---
title: 编辑器与 IDE 配套
description: VS Code 与 JetBrains WebStorm 工作区配置模板、已核验扩展清单与防冲突说明。
---

# 编辑器与 IDE 配套（VS Code / WebStorm）

仓库 `editors/` 目录提供面向 **VS Code** 与 **JetBrains WebStorm** 的工作区配置模板，均不修改本机全局 IDE 设置。

> **诚实边界**：当前自动化验证覆盖命令行工具链与无头 Chromium 浏览器测试，**未在 VS Code 或 WebStorm 桌面 GUI 中运行自动化插件测试**。业务项目接入后请按对应 README 中的人工验收清单完成确认。

## VS Code（`editors/vscode/`）

- **核心推荐扩展**（均已于 `2026-12-16` 核验 Marketplace ID）：
  - `dbaeumer.vscode-eslint`（ESLint 10 Flat Config）
  - `stylelint.vscode-stylelint`（Stylelint 18）
  - `esbenp.prettier-vscode`（Prettier 3，统一负责代码排版）
  - `EditorConfig.EditorConfig`（UTF-8 / LF / 2 空格）
  - `ms-playwright.playwright`（Microsoft 官方 Playwright 扩展，无需重复安装非官方 Playwright Test Runner）
- **框架按需扩展**（`extensions.frameworks.json`，仅在编辑对应框架代码时安装，缺失不影响 CLI 门禁）：
  - `Vue.volar`、`Angular.ng-template`、`svelte.svelte-vscode`
- **关键防冲突设置**：`typescript.tsdk` 指向工作区 `node_modules/typescript/lib`（6.0.3）；`css.validate: false` 避免内置 CSS 检查器与 Stylelint 重复告警；`eslint.useFlatConfig: true`；Prettier 独占格式化职责。

## JetBrains WebStorm（`editors/webstorm/`）

- 将项目 Node interpreter 绑定至 `^24.15.0`（基线 `24.24.0 LTS`），TypeScript 指向本地 `node_modules/typescript`。
- 开启 **Automatic ESLint configuration**（Flat Config）、本地 **Stylelint** 与 **Prettier on save**，并在 Code Style 中开启 EditorConfig 支持。
- 目录内附带不含绝对路径的 `idea-templates/*.xml` 片段模板，可按需复制到业务项目的精确 `.idea/` 子路径：`jsLinters/eslint.xml`、`jsLinters/stylelint.xml`、`prettier.xml`、`codeStyles/codeStyleConfig.xml`。
