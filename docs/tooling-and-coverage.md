# 当前工具链、检查覆盖边界与本地验证指南

本文记录《现代前端开发手册（凌霄版）》（`v0.1.0` 首版完整基线）实际安装并验证的工具链组合、职责分工、正式规则映射覆盖边界以及本地可复现验证流程。五个隔离子项目的框架兼容详情另见 [`docs/framework-compatibility.md`](./framework-compatibility.md)。

---

## 1. 根目录技术基线与直接依赖清单

### 运行环境

- **Node.js 主验证版本**：`24.24.0` LTS（`package.json` 声明 `engines.node: "^24.15.0"`，满足 Stylelint 18.2、Vitest 5.1 与 Nuxt 4.7 的共同交集，不包含不受支持的 Node 25）。
- **npm 版本**：`11.21.3`（使用 `npm ci` 复现安装，严禁 `--force` 或 `--legacy-peer-deps`）。
- **锁文件策略**：根仓库与 5 个隔离子项目（`site/`、`examples/react-next/`、`examples/vue-nuxt/`、`examples/angular/`、`examples/svelte-kit/`）各自锁定独立 `package.json` 与 `package-lock.json`（均为 `private: true`、`license: "Apache-2.0"`），彻底隔离 Vite 5/Vite 8 与各框架 CLI 的真实 peerDependencies 差异。

### 根目录直接开发依赖（精确版本锁定）

| 包名                        | 锁定版本           | 许可证     | 用途与对应规则                                                                 |
| :-------------------------- | :----------------- | :--------- | :----------------------------------------------------------------------------- |
| `typescript`                | `6.0.3`            | Apache-2.0 | 严格类型检查与 `typescript-eslint` 类型服务（满足 `<6.1` 约束，不升 7.x）      |
| `eslint`                    | `10.17.0`          | MIT        | Flat Config 静态检查器与 Node API 探针（映射 `FE-JS-001`、`FE-JS-002`）        |
| `@eslint/js`                | `10.0.1`           | MIT        | ESLint 官方 JS 推荐规则集底座                                                  |
| `typescript-eslint`         | `8.76.0`           | MIT        | TypeScript 解析与类型感知检查（映射 `FE-TS-001`、`FE-TS-002`）                 |
| `eslint-plugin-react-hooks` | `7.1.1`            | MIT        | ESLint 10 原生兼容 React Hooks 静态检查（映射 `FE-REACT-002`、`FE-REACT-003`） |
| `eslint-plugin-vue`         | `10.13.0`          | MIT        | ESLint 10 原生兼容 Vue SFC 静态检查（映射 `FE-VUE-001`）                       |
| `vue-eslint-parser`         | `10.5.1`           | MIT        | Vue `.vue` 单文件组件模板与 `<script lang="ts">` 联合解析器                    |
| `eslint-config-prettier`    | `10.2.0`           | MIT        | 关闭 ESLint 中与 Prettier 冲突的排版规则                                       |
| `globals`                   | `17.15.0`          | MIT        | browser / node / es2022 全局变量声明                                           |
| `stylelint`                 | `18.2.0`           | MIT        | CSS 声明质量静态检查（映射 `FE-CSS-001`、`FE-CSS-002`）                        |
| `prettier`                  | `3.10.3`           | MIT        | 全仓代码排版与只读格式检查                                                     |
| `vite`                      | `8.4.3`            | MIT        | Rule Explorer 开发服务器、生产构建与预览                                       |
| `vitest`                    | `5.1.2`            | MIT        | 规则校验、搜索、契约、Markdown 安全性与确定性异步单测                          |
| `@playwright/test`          | `1.66.0`           | Apache-2.0 | 真实 Chromium 浏览器测试（Rule Explorer、VitePress 文档站与四大框架样板）      |
| `ajv` / `ajv-formats`       | `8.20.0` / `3.0.1` | MIT        | JSON Schema Draft-07 校验引擎与标准格式校验                                    |
| `yaml`                      | `2.9.1`            | ISC        | 严格解析规则与 Skill Markdown 的 YAML Frontmatter                              |
| `@types/node`               | `24.19.5`          | MIT        | Node 24 LTS 类型声明                                                           |

---

## 2. 工具职责分离与正式规则映射边界

1. **格式归 Prettier，质量归 ESLint / Stylelint**：Prettier 独占排版职责，`eslint.config.mjs` 末尾加载 `eslint-config-prettier`，Stylelint 18 不启用纯排版规则，消除保存循环与冲突。
2. **根仓已映射正式手册条款（9 条正式规则、10 个检查器键、21 份成对夹具）**：
   - `FE-JS-001` -> ESLint `no-unsafe-finally`（`error`）
   - `FE-JS-002` -> ESLint `eqeqeq`（`['error', 'smart']`，按语法豁免 `null`、`typeof` 和同类型字面量比较，无法排除装箱值转换。`document.all` 要用严格双判）
   - `FE-TS-001` -> typescript-eslint `@typescript-eslint/no-floating-promises`（`error`, `ignoreVoid: false`, `ignoreIIFE: false`）
   - `FE-TS-002` -> typescript-eslint `@typescript-eslint/no-explicit-any`（`error`）
   - `FE-CSS-001` -> Stylelint `declaration-block-no-duplicate-properties`（`ignore: ['consecutive-duplicates-with-different-values']`）
   - `FE-CSS-002` -> Stylelint `declaration-block-no-shorthand-property-overrides`（`true`）
   - `FE-REACT-002` -> `eslint-plugin-react-hooks` `react-hooks/rules-of-hooks`（`error`）
   - `FE-REACT-003` -> `eslint-plugin-react-hooks` `react-hooks/exhaustive-deps`（`warn`，匹配【推荐】等级）
   - `FE-VUE-001` -> `eslint-plugin-vue` `vue/no-side-effects-in-computed-properties`（`error`）与 `vue/no-mutating-props`（`error`）
3. **框架子项目独立检查器**：
   - `examples/angular/` 运行 `angular-eslint@22.8.0`（含模板无障碍规则）与 `strictTemplates: true`；
   - `examples/svelte-kit/` 运行 `svelte-check@4.8.1` 与 `eslint-plugin-svelte@3.24.1`；
   - `examples/vue-nuxt/` 额外运行 `nuxt typecheck`（`vue-tsc@3.4.2`）。
4. **工具基础配置不计入正式规则数**：`@eslint/js` / `typescript-eslint` recommended 其余条目与 `stylelint.config.mjs` 的基础语法规则仅作工具卫生保障，不充当正式手册条款计数。
5. **双向一致性与 `CI=true` 内存探针**：
   - `npm run verify:fixtures` 直接从 `handbook/` 读取静态检查器映射，校验 `manifest.json` 双向完整性、源码类别覆盖（`app-ts`、`unit-test-ts`、`node-js-scripts`、`app-css`、`react-tsx`、`vue-sfc`）、默认 `stylelint.config.mjs` 不得忽略合规 CSS 夹具，以及普通环境与 `CI=true` 下使用独立内存 `ts.Program` 的零落盘生产探针诊断。

---

## 3. 编译目标与实测边界

- **TypeScript 与构建基线**：`target: "ES2022"`、`strict: true`、`noUncheckedIndexedAccess: true`；Vite 生产构建参考 Chrome 111、Edge 111、Firefox 114、Safari 16.4。
- **真实浏览器实测边界**：所有 E2E（Rule Explorer、VitePress 文档站与四大框架/SSR 样板）均在 **Playwright Chromium（1280px 与 320px）** 中实测；Firefox / Safari、真实移动设备、真实读屏器与 VS Code / WebStorm 桌面 GUI 均诚实列为未验证项。

---

## 4. 本地统一验证命令

```bash
# 首次干净安装根仓与全部 5 个隔离子项目依赖
# 从零依赖开始，安装入口仅依赖 Node 内置模块，无需先安装根包
npm run ci:all

# 一键全量验收（核心门禁 + 文档站 + 四大框架/SSR 样板）
npm run verify:all

# 或分步执行（核心门禁同时支持普通环境与 CI=true）
npm run verify
npm run docs:build && npm run verify:docs
npm run verify:examples
```
