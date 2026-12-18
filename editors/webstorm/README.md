# JetBrains WebStorm 配套指南

本目录提供与《现代前端开发手册（凌霄版）》一致的 **JetBrains WebStorm**（及支持 Web 开发的 IntelliJ IDEA Ultimate）配置指引与不含本机绝对路径的 `.idea` XML 片段模板。

> [!IMPORTANT]
> 本仓库不修改开发者本机全局 IDE 配置，且当前自动化验证未在 WebStorm 桌面 GUI 中运行。请按下方步骤配置并完成文末的人工验收清单。

## 1. 推荐配置步骤

### 1.1 Node.js 与 TypeScript 语言服务

1. 打开 **Settings → Languages & Frameworks → Node.js**：
   - 将 **Node interpreter** 指向符合 `package.json` `engines.node`（`^24.15.0`，主验证基线 `24.24.0 LTS`）的本地 Node 可执行文件；
   - 将 **Package manager** 设为与该 Node 配套的 `npm`（基线 `11.21.3`）。
2. 打开 **Settings → Languages & Frameworks → TypeScript**：
   - 将 **TypeScript** 路径设为项目本地 `node_modules/typescript`（基线 `6.0.3`）；
   - 勾选 **TypeScript Language Service** 与 **Show project errors**；
   - 编辑子项目（`examples/react-next/`、`examples/vue-nuxt/`、`examples/angular/`、`examples/svelte-kit/`）时，WebStorm 会就近读取各自目录的 `tsconfig.json`。

### 1.2 ESLint 10 Flat Config 与 Stylelint 18

1. 打开 **Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint**：
   - 选择 **Automatic ESLint configuration**（自动识别项目根目录 `eslint.config.mjs` 与本地 `node_modules/eslint`）；
   - 如需在保存时自动修复，仅勾选安全修复，**不要**启用与 Prettier 冲突的内置 JS 格式化规则。
2. 打开 **Settings → Languages & Frameworks → Style Sheets → Stylelint**：
   - 勾选 **Enable**；
   - 将 **Stylelint package** 指向项目本地 `node_modules/stylelint`（基线 `18.2.0`）；
   - 配置文件自动识别根目录 `stylelint.config.mjs`，检查后缀设为 `{css}`。

### 1.3 Prettier 3 排版与防冲突

1. 打开 **Settings → Languages & Frameworks → JavaScript → Prettier**：
   - 选择 **Automatic Prettier configuration**（或手动指定本地 `node_modules/prettier`）；
   - 勾选 **Run on 'Reformat Code' action** 与 **Run on save**；
   - 覆盖扩展名保持 `{**/*,*}.{js,mjs,cjs,ts,tsx,jsx,vue,svelte,css,html,json,md,yml,yaml}`，排除路径遵循根目录 `.prettierignore`。
2. 打开 **Settings → Editor → Code Style**：
   - 勾选 **Enable EditorConfig support**，自动对齐 `.editorconfig` 中的 UTF-8、LF 与 2 空格缩进。

### 1.4 框架与测试运行器

- **Vue / Angular / Svelte**：WebStorm 内置 Vue 与 Angular 支持；编辑 `examples/svelte-kit/` 时可在 JetBrains Marketplace 按需安装官方 **Svelte** 插件（不影响 CLI 验证）。
- **Vitest**：右键 `tests/unit/*.test.ts` 可直接创建 Vitest Run Configuration，或通过 npm 工具窗口运行 `test:unit`。
- **Playwright**：可通过 npm 工具窗口运行 `test:e2e`，或在 Run Configuration 中调用 `npx playwright test`。

## 2. 可复用 `.idea` XML 模板（`idea-templates/`）与精确目标路径

`idea-templates/` 提供不包含任何本机绝对路径的最小项目级配置片段，业务项目可按需复制到自身 `.idea/` 下的对应精确路径：

| 模板文件                                                                     | 目标项目 `.idea/` 精确落盘路径         | 作用说明                                                      |
| ---------------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------- |
| [`idea-templates/eslint.xml`](./idea-templates/eslint.xml)                   | `.idea/jsLinters/eslint.xml`           | 启用 Automatic ESLint configuration（Flat Config）            |
| [`idea-templates/stylelint.xml`](./idea-templates/stylelint.xml)             | `.idea/jsLinters/stylelint.xml`        | 启用本地 `$PROJECT_DIR$/node_modules/stylelint`               |
| [`idea-templates/prettier.xml`](./idea-templates/prettier.xml)               | `.idea/prettier.xml`                   | 启用本地 `$PROJECT_DIR$/node_modules/prettier` 与保存时格式化 |
| [`idea-templates/codeStyleConfig.xml`](./idea-templates/codeStyleConfig.xml) | `.idea/codeStyles/codeStyleConfig.xml` | 启用项目级代码风格并尊重 `.editorconfig`                      |

## 3. 人工验收清单（本轮未在 WebStorm 桌面 GUI 实测）

- [ ] **未自动化实测**：已确认 WebStorm 使用 Node 24（`^24.15.0`）与本地 TypeScript `6.0.3`。
- [ ] **未自动化实测**：已确认 `examples/rule-explorer/src/main.ts` 中临时写入 `void Promise.resolve(1);` 会立即标红 `@typescript-eslint/no-floating-promises`（确认后撤销）。
- [ ] **未自动化实测**：已确认 `examples/rule-explorer/src/styles.css` 中临时写入同块重复属性会立即标红 `declaration-block-no-duplicate-properties`（确认后撤销）。
- [ ] **未自动化实测**：已确认保存文件时 Prettier 排版与 ESLint/Stylelint 不产生反复覆写。
- [ ] **未自动化实测**：已确认从 IDE 内置测试运行器可执行 `tests/unit/` 与 `npm run verify`。
