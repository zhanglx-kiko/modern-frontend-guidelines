# 编辑器与 IDE 配套指南（VS Code / WebStorm）

本目录提供《现代前端开发手册（凌霄版）》面向 **VS Code** 与 **JetBrains WebStorm** 的项目级模板配置与接入说明，帮助团队在本地编码阶段即与仓库门禁（ESLint 10 Flat Config、typescript-eslint 8.76、Stylelint 18、Prettier 3、TypeScript 6.0.3、Vitest、Playwright）保持一致。

> [!IMPORTANT]
> 本目录下的配置均为**仓库内可复用模板**，不会自动修改开发者本机全局 IDE 设置。同时，本仓库当前自动化门禁仅在 CLI 与无头 Chromium 中运行，**尚未在真实 VS Code / WebStorm 桌面 GUI 中执行自动化截图或插件实测**；接入后请按各子目录的人工验收清单完成本地确认。

## 目录结构

- [`editors/vscode/`](./vscode/README.md)
  - [`extensions.json`](./vscode/extensions.json)：核心推荐扩展清单（ESLint、Stylelint、Prettier、EditorConfig、Playwright）。
  - [`extensions.frameworks.json`](./vscode/extensions.frameworks.json)：按需安装的框架专项扩展清单（Vue Official、Angular Language Service、Svelte for VS Code）。
  - [`settings.json`](./vscode/settings.json)：工作区设置模板（绑定项目本地 TypeScript 6.0.3、ESLint Flat Config、Stylelint、Prettier 排版职责分离与 UTF-8/LF）。
- [`editors/webstorm/`](./webstorm/README.md)
  - [`README.md`](./webstorm/README.md)：WebStorm 完整配置指南（本地 Node 24 / TS 6.0.3、ESLint 10 Flat Config、Stylelint 18、Prettier 3、Vitest/Playwright 运行配置与人工验收清单）。
  - [`idea-templates/`](./webstorm/idea-templates/prettier.xml)：不含本机绝对路径的可复用 `.idea` XML 片段模板。

## 职责边界与防冲突原则

1. **排版归 Prettier**：所有缩进、分号、引号、尾逗号、行宽均由根目录 [`prettier.config.mjs`](../prettier.config.mjs) 与 Prettier 负责，ESLint 通过 `eslint-config-prettier` 关闭冲突格式化规则，Stylelint 不启用纯排版规则。
2. **质量与语法归 ESLint / Stylelint / TypeScript**：IDE 仅调用仓库已安装的本地版本，禁止依赖编辑器全局内置旧版本 TypeScript 或 ESLint。
3. **不修改全局 IDE 配置**：业务项目复制对应模板到自身项目的 `.vscode/` 或 `.idea/` 目录中，并在团队评审后按自身目录结构微调。
4. **子项目依赖隔离感知**：本仓 `examples/react-next/`、`examples/vue-nuxt/`、`examples/angular/`、`examples/svelte-kit/` 与 `site/` 各自持有独立 `package.json` 与 `tsconfig.json`，在 IDE 中打开对应子目录或配置工作区自动目录检测即可准确解析依赖。
