# VS Code 配套指南

本目录提供与《现代前端开发手册（凌霄版）》工具链对齐的 VS Code 工作区配置模板。所有扩展 ID 均已于 `2026-12-16` 对照 Visual Studio Marketplace 公开页面核验。

## 1. 已核验扩展清单

### 核心推荐扩展（`extensions.json`）

| 扩展 ID                      | 名称                        | 对应工具与职责                                                                                     |
| ---------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------- |
| `dbaeumer.vscode-eslint`     | ESLint                      | 实时加载项目根目录 `eslint.config.mjs`（ESLint 10 Flat Config）及 `typescript-eslint` 类型感知规则 |
| `stylelint.vscode-stylelint` | Stylelint                   | 实时加载 `stylelint.config.mjs`（Stylelint 18），检查 `FE-CSS-001` / `FE-CSS-002` 等样式规则       |
| `esbenp.prettier-vscode`     | Prettier - Code formatter   | 统一执行 `prettier.config.mjs` 代码排版，与 ESLint/Stylelint 职责分离                              |
| `EditorConfig.EditorConfig`  | EditorConfig for VS Code    | 强制遵循 `.editorconfig`（UTF-8、LF、2 空格缩进、末尾换行）                                        |
| `ms-playwright.playwright`   | Playwright Test for VS Code | 官方 Playwright 扩展，在编辑器内调试 `tests/e2e/` 真实 Chromium 用例                               |

> [!NOTE]
>
> - `ms-playwright.playwright` 为 Microsoft 官方 Playwright 扩展，**不需要**额外安装第三方同名 “Playwright Test Runner” 扩展，避免侧边栏测试发现重复与冲突。
> - 若项目维护者本机已安装核心扩展（ESLint、Stylelint、Prettier、EditorConfig、Playwright、Vue），缺失可选框架扩展（如 `Angular.ng-template`、`svelte.svelte-vscode`）**不阻塞** CLI 构建、类型检查、单元测试与浏览器门禁（`npm run verify:all`）。

### 框架按需扩展（`extensions.frameworks.json`，可选）

仅在开发或维护对应框架示例/业务项目时按需安装；未安装这些扩展**不影响**命令行构建、静态检查、单元测试或 E2E 验证：

| 扩展 ID                | 名称                     | 适用子项目 / 场景                                                       |
| ---------------------- | ------------------------ | ----------------------------------------------------------------------- |
| `Vue.volar`            | Vue (Official)           | `examples/vue-nuxt/` 及所有 Vue 3 / Nuxt 4 `.vue` 单文件组件            |
| `Angular.ng-template`  | Angular Language Service | `examples/angular/` 及所有 Angular 22 模板类型检查与 Signals 补全       |
| `svelte.svelte-vscode` | Svelte for VS Code       | `examples/svelte-kit/` 及所有 Svelte 5 Runes / SvelteKit `.svelte` 组件 |

## 2. 接入步骤

1. 在目标业务项目根目录创建 `.vscode/`，将 [`extensions.json`](./extensions.json) 与 [`settings.json`](./settings.json) 复制进去（如使用 Vue/Angular/Svelte，可将 [`extensions.frameworks.json`](./extensions.frameworks.json) 中的对应项合并进 `recommendations`）。
2. 在 VS Code 中打开工作区，按提示安装推荐扩展。
3. 打开任意 `.ts` 文件，点击右下角 TypeScript 版本号，确认选择 **Use Workspace Version（6.0.3）**（由 `typescript.tsdk` 指向 `node_modules/typescript/lib`）。
4. 确认 Prettier 与 ESLint/Stylelint 无保存循环：
   - 格式化完全交由 `esbenp.prettier-vscode`；
   - `eslint.config.mjs` 末尾加载 `eslint-config-prettier`；
   - `css.validate: false` 关闭 VS Code 内置 CSS 检查器，避免与 Stylelint 18 报错重复或误报现代语法；
   - `editor.codeActionsOnSave` 显式设为 `"explicit"`，仅在手动保存时执行安全自动修复。

## 3. 可复现的正反例诊断核验路径

由于默认 `eslint.config.mjs` 与 `stylelint.config.mjs` 会忽略 `fixtures/lint/violations/**`（避免教学违规样本阻断日常 `npm run lint`），验证 IDE 实时诊断时请按以下两步操作：

1. **命令行夹具真实验证（自动化已覆盖）**：运行 `npm run verify:fixtures`，确认所有正例零诊断、所有违规夹具精准命中对应规则且生产路径探针通过。
2. **编辑器内实时红线验证（人工在工作区临时验证后撤销）**：
   - 打开合规文件 [`fixtures/lint/compliant/fe-ts-001-handled-promises.ts`](../../fixtures/lint/compliant/fe-ts-001-handled-promises.ts)，确认零 ESLint/TS 报错；
   - 在任意受检业务文件（如 `examples/rule-explorer/src/main.ts`）临时加入一行 `void Promise.resolve(1);`（`FE-TS-001`）或 `const x: any = 1;`（`FE-TS-002`），确认 ESLint 立即标红并显示精确规则键；
   - 在 `examples/rule-explorer/src/styles.css` 临时加入同块重复属性（`FE-CSS-001`）或先 `padding-left` 后 `padding`（`FE-CSS-002`），确认 Stylelint 立即标红；
   - 确认完毕后**撤销上述临时改动**，保持工作区干净。

## 4. 人工验收清单（本轮未在 VS Code 桌面 GUI 实测）

- [ ] **未自动化实测**：已验证 VS Code 右下角显示工作区 TypeScript `6.0.3` 而非内置版本。
- [ ] **未自动化实测**：已验证 ESLint 扩展无 Flat Config 加载报错，Output 面板显示 `eslint.config.mjs` 生效。
- [ ] **未自动化实测**：已验证 Stylelint 扩展正常检查 `examples/rule-explorer/src/styles.css` 且无内置 CSS 重复告警。
- [ ] **未自动化实测**：已验证保存 `.ts` / `.css` / `.md` 文件时 Prettier 自动排版且不与 ESLint 发生二次改写循环。
- [ ] **未自动化实测**：已验证 `ms-playwright.playwright` 扩展能发现并调试 `tests/e2e/` 用例。
