# 当前工具链、检查覆盖边界与本地验证指南

本文记录《现代前端开发手册（凌霄版）》（`v1.0.1`）实际安装并验证的工具链组合、职责分工、正式规则映射覆盖边界以及本地可复现验证流程。五个隔离子项目的框架兼容详情另见 [`docs/framework-compatibility.md`](./framework-compatibility.md)。

---

## 1. 根目录技术基线与直接依赖清单

### 运行环境

- **Node.js 主验证版本**：`24.24.0` LTS（`package.json` 声明 `engines.node: "^24.15.0"`，满足 Stylelint 18.2、Vitest 5.1 与 Nuxt 4.7 的共同交集，不包含不受支持的 Node 25）。
- **npm 版本**：`11.21.3`（使用 `npm ci` 复现安装，严禁 `--force` 或 `--legacy-peer-deps`）。
- **锁文件策略**：根仓库与 5 个隔离子项目（`site/`、`examples/react-next/`、`examples/vue-nuxt/`、`examples/angular/`、`examples/svelte-kit/`）各自锁定独立 `package.json` 与 `package-lock.json`。各 `package.json` 声明 `private: true` 与 `license: "Apache-2.0"`，对应 lockfile 使用 lockfileVersion 3 并保持包名、版本和许可证元数据一致，彻底隔离 Vite 6/Vite 8 与各框架 CLI 的真实 peerDependencies 差异。

### 根目录直接开发依赖（精确版本锁定）

| 包名                        | 锁定版本           | 许可证     | 用途与对应规则                                                                                                  |
| :-------------------------- | :----------------- | :--------- | :-------------------------------------------------------------------------------------------------------------- |
| `typescript`                | `6.0.3`            | Apache-2.0 | 严格类型检查与 `typescript-eslint` 类型服务（满足 `<6.1` 约束，不升 7.x）                                       |
| `eslint`                    | `10.17.0`          | MIT        | Flat Config 静态检查器与 Node API 探针（映射 `FE-JS-001/002/005/008/009` 及多条选择器切片，见下）               |
| `@eslint/js`                | `10.0.1`           | MIT        | ESLint 官方 JS 推荐规则集底座                                                                                   |
| `typescript-eslint`         | `8.76.0`           | MIT        | TypeScript 解析与类型感知检查（映射 `FE-TS-001/002/003`、`FE-GEN-001`、`FE-JS-002` 的 only-throw-error）        |
| `eslint-plugin-react-hooks` | `7.1.1`            | MIT        | ESLint 10 原生兼容 React Hooks 静态检查（映射 `FE-REACT-001/002/003/007`）                                      |
| `eslint-plugin-vue`         | `10.13.0`          | MIT        | ESLint 10 原生兼容 Vue SFC 静态检查（映射 `FE-VUE-001/003`、`FE-HTML-001/004`、`FE-SEC-001/008`、`FE-CMP-003`） |
| `vue-eslint-parser`         | `10.5.1`           | MIT        | Vue `.vue` 单文件组件模板与 `<script lang="ts">` 联合解析器                                                     |
| `eslint-config-prettier`    | `10.2.0`           | MIT        | 关闭 ESLint 中与 Prettier 冲突的排版规则                                                                        |
| `globals`                   | `17.15.0`          | MIT        | browser / node / es2022 全局变量声明                                                                            |
| `stylelint`                 | `18.2.0`           | MIT        | CSS 声明质量静态检查（映射 `FE-CSS-001`、`FE-CSS-002`、`FE-CSS-008`）                                           |
| `prettier`                  | `3.10.3`           | MIT        | 全仓代码排版与只读格式检查                                                                                      |
| `vite`                      | `8.4.3`            | MIT        | Rule Explorer 开发服务器、生产构建与预览                                                                        |
| `vitest`                    | `5.1.2`            | MIT        | 规则校验、搜索、契约、Markdown 安全性与确定性异步单测                                                           |
| `@playwright/test`          | `1.66.0`           | Apache-2.0 | 真实 Chromium 浏览器测试（Rule Explorer、VitePress 文档站与四大框架样板）                                       |
| `ajv` / `ajv-formats`       | `8.20.0` / `3.0.1` | MIT        | JSON Schema Draft-07 校验引擎与标准格式校验                                                                     |
| `yaml`                      | `2.9.1`            | ISC        | 严格解析规则与 Skill Markdown 的 YAML Frontmatter                                                               |
| `@types/node`               | `24.19.5`          | MIT        | Node 24 LTS 类型声明                                                                                            |

---

## 2. 工具职责分离与正式规则映射边界

1. **格式归 Prettier，质量归 ESLint / Stylelint**：Prettier 独占排版职责，`eslint.config.mjs` 末尾加载 `eslint-config-prettier`，Stylelint 18 不启用纯排版规则，消除保存循环与冲突。
2. **静态检查覆盖 36 条正式规则（31 条【强制】、5 条【推荐】），涉及 54 个检查器键、154 份静态夹具（77 份正例、77 份反例）和 157 个生产目标路径。** 汇总各规则的 `verification.checkers` 共得 72 条检查器登记，按 `ruleKey` 完整值跨规则去重。同一键只计一次，`no-restricted-syntax` 在 16 条规则中登记 17 次，其中 `FE-SEC-001` 分别登记根仓和 Svelte 样板的配置。`FE-HTML-004` 和 `FE-SEC-001` 共用 `vue/no-restricted-syntax`，`FE-CMP-003` 和 `FE-VUE-003` 共用 `vue/require-v-for-key`。检查器只能覆盖每条规则的一部分，具体边界见 `coverageSummary`，其余部分靠评审和测试确认。`warn` 级诊断不拦 CI，需人工评审，下游项目可升为 `error`。
   - `FE-JS-001` -> ESLint `no-unsafe-finally`（`error`）；`FE-JS-008` -> `eqeqeq`（`['error', 'smart']`，按语法豁免 `null`、`typeof` 和同类型字面量比较，无法排除装箱值转换，`document.all` 要用严格双判）；`FE-JS-005` -> `no-loss-of-precision`（`error`）；`FE-JS-009` -> `no-async-promise-executor`（`error`）
   - `FE-JS-002` -> ESLint `no-empty`（`allowEmptyCatch: false` 显式写死）与 `.catch(() => {})` / `.catch(() => null)` 选择器查静默吞错（同开 Vue script 段）；`@typescript-eslint/only-throw-error`（`error`，只开应用源码，测试块 `off`）
   - `FE-TS-001` -> typescript-eslint 类型感知三键：`no-floating-promises`（`error`, `ignoreVoid: false`, `ignoreIIFE: false`）、`no-misused-promises`（`error` 默认配置）、`await-thenable`（`error`）；react-tsx/vue-sfc 块无类型信息不在射程
   - `FE-TS-002` -> `no-explicit-any`（`error`，含 `as any`）、双重断言选择器（`error`，只开应用源码）、`ban-ts-comment`（`error`，带说明的 `@ts-expect-error` 放行）、`switch-exhaustiveness-check`（`error`，只开应用源码）、`no-unsafe-assignment/call/member-access/argument/return`（`warn`，只开应用源码）
   - `FE-TS-003` -> `@typescript-eslint/no-non-null-assertion`（`error`，开应用源码与 Vue script 段，测试块 `off` 并在手册登记 `excludedScopes`）
   - `FE-GEN-001` -> `@typescript-eslint/prefer-nullish-coalescing`（`warn`，`ignorePrimitives: { string: true }` + `ignoreTernaryTests: true`）
   - `FE-CSS-001` -> Stylelint `declaration-block-no-duplicate-properties`（`ignore: ['consecutive-duplicates-with-different-values']`）；`FE-CSS-002` -> `declaration-block-no-shorthand-property-overrides`（`true`）；`FE-CSS-008` -> `declaration-no-important` / `selector-max-compound-selectors`（上限 3）/ `selector-max-id`（0），均为 `warning`，合法豁免带理由 `stylelint-disable` 登记
   - `FE-REACT-001` -> `eslint-plugin-react-hooks` 纯度五键 `purity` / `immutability` / `globals` / `set-state-in-render` / `static-components`（`error`）；`FE-REACT-002` -> `rules-of-hooks`（`error`）；`FE-REACT-003` -> `no-deriving-state-in-effects`（`warn`）；`FE-REACT-007` -> `exhaustive-deps`（`error`，与本条【强制】等级对齐、拦 CI）
   - `FE-VUE-001` -> `eslint-plugin-vue` `no-side-effects-in-computed-properties` / `no-mutating-props` / `no-async-in-computed-properties`（`error`）
   - 选择器切片（共用 ESLint `no-restricted-syntax` 一个键，诊断消息带规则 ID；没有 jsx-a11y，JSX 侧靠选择器，带 `{...spread}` 的元素放行；Vue script 段同开切片）：`FE-HTML-001` button 缺 `type` / `type` 字面量非法、`FE-HTML-002` `href="#"`、无 `href` 挂 `onClick`、div/span 挂 `onClick` 无 `role`、`FE-HTML-004` `img` 缺 `alt`、`FE-HTML-005` 链接/按钮内嵌交互控件、`FE-A11Y-001` 正数 `tabindex`、`FE-SEC-001` 危险 HTML 注入点绊线与 `javascript:` 字面量 href、`FE-SEC-002` 公开 env 密钥名、`FE-SEC-004` 令牌类键名入 `localStorage`、`FE-API-002` fetch 写请求缺 `signal`、`FE-JS-006` `new Date(日期-only)`、`FE-REACT-005` 受控 `value` 无 `onChange`/`readOnly`、`FE-CMP-003` JSX map 缺 `key` / 裸 Fragment、`FE-TEST-002` 测试 `.only`、`FE-AGT-003` 应用源码中为空或只调用 `console` 的 JSX 事件处理函数（测试桩除外）
   - `FE-SEC-001` eval 族 -> ESLint `no-eval` / `no-implied-eval` / `no-new-func`（`error`，测试块 `off`：正文示例运行器属受控设施；`no-script-url` 与 `javascript:` href 选择器双报故不启用）
   - Vue 模板切片：`FE-HTML-001` -> `vue/html-button-has-type`、`FE-SEC-001` -> `vue/no-v-html` 与 `vue/no-restricted-syntax`（静态 href 和绑定字符串字面量）、`FE-CMP-003`、`FE-VUE-003` -> `vue/require-v-for-key`、`FE-SEC-008` -> `vue/no-template-target-blank`（`warn`，与本条【推荐】等级对齐）、`FE-HTML-004` -> `vue/no-restricted-syntax` img alt 选择器（其余均为 `error`）
   - 本地自定义规则（`scripts/eslint-rules/`，下游包同名副本）：`FE-PERF-003` -> `lingxiao/no-anonymous-longlived-listener`（长生命周期目标匿名监听，测试块 `off`）；`FE-CMP-003` -> `lingxiao/no-index-key`（`warn`，key 直接用 map 下标）；`FE-SEC-008` -> `lingxiao/no-blank-without-rel`（`warn`，`_blank` 字面量缺 `rel` 的 `noopener`/`noreferrer`、缺哪个报哪个，spread 与动态 `rel` 放行）
   - `FE-ENG-001` -> 本地脚本 `scripts/check-engines-lockfile.mjs`（查 `engines.node` 非无上限、恰好一份锁文件、`scripts` 无 `--force`/`--legacy-peer-deps`；`verify:fixtures` 真跑脚本并核对退出码与诊断行数）
3. **框架子项目检查器与边界**：React/Next 与 Vue/Nuxt 的 `.tsx`、`.vue` 静态检查由根仓 `eslint.config.mjs` 负责，两个隔离样板没有独立 `lint` 脚本；
   - `examples/angular/` 运行 `angular-eslint@22.8.0` 与 `strictTemplates: true`；已登记键：`FE-HTML-001` -> `@angular-eslint/template/button-has-type`（显式启用，templateAccessibility 不含）、`FE-HTML-004` -> `template/alt-text`、`FE-HTML-002` -> `template/click-events-have-key-events`（后两键在 templateAccessibility 内显式登记防上游改名漏检）；
   - `examples/svelte-kit/` 运行 `svelte-check@4.8.1` 与 `eslint-plugin-svelte@3.24.1`；已登记键：`FE-HTML-001` -> `svelte/button-has-type`（显式启用，recommended 不含）、`FE-SVELTE-003` -> `svelte/require-each-key`、`FE-SEC-001` -> `svelte/no-at-html-tags`（后两键在 recommended 内显式登记），另用 `no-restricted-syntax` 检查 `FE-SEC-001` 的静态 href 和绑定字符串字面量。
   - 子项目键的夹具本体在 `fixtures/lint/`，`verify:fixtures` 把内容以子项目 `src/` 下虚拟路径喂给子项目自己的 ESLint 实例真跑（不落盘），生产目标用子项目配置 `calculateConfigForFile` 核对严重度；下游配置包含 Angular/Svelte 段同口径镜像；
   - `examples/vue-nuxt/` 额外运行 `nuxt typecheck`（`vue-tsc@3.4.2`）。
   - `scripts/verify-examples.mjs` 对 Next、Nuxt、SvelteKit 执行并发 SSR 隔离与浏览器验收，Angular 只启动构建产物的静态预览并执行浏览器交互检查。
4. **工具基础配置不计入正式规则数**：`@eslint/js` / `typescript-eslint` recommended 其余条目与 `stylelint.config.mjs` 的基础语法规则仅作工具卫生保障，不充当正式手册条款计数。已升正式登记的 `ban-ts-comment` / `no-loss-of-precision` / `no-async-promise-executor` 在各源码块显式写死并补齐 tsx/vue 作用域，不再靠 recommended 间接生效。
5. **双向一致性与 `CI=true` 内存探针**：
   - `npm run verify:fixtures` 直接从 `handbook/` 读取静态检查器映射，校验 `manifest.json` 双向完整性、源码类别覆盖（`app-ts`、`unit-test-ts`、`node-js-scripts`、`app-css`、`react-tsx`、`vue-sfc`、`angular-ts`、`svelte-sfc`、`repo-root`，含切片检查器显式登记的 `excludedScopes`）、默认 `stylelint.config.mjs` 不得忽略合规 CSS 夹具，以及普通环境与 `CI=true` 下使用独立内存 `ts.Program` 的零落盘生产探针诊断。`warn` 级检查器按登记严重度核对：ESLint 诊断 severity 1，Stylelint 登记 `warn` 对应诊断 `warning`。
   - 2026-12-27 核对 [npm 发布记录](https://registry.npmjs.org/eslint-plugin-jsx-a11y/6.10.2)，最新版 `eslint-plugin-jsx-a11y@6.10.2` 声明的 ESLint peer 范围为 `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9`。本仓使用 ESLint 10.17.0，按 `FE-ENG-001` 保留现有 JSX 选择器。等上游支持 ESLint 10 后，先用正反例检查候选规则对 spread 属性的处理和重复诊断，再决定启用哪些规则。
   - 试跑后因误报或重复诊断暂未启用的检查有 `outline: none` 选择器、typescript-eslint `strict-boolean-expressions`、图标按钮选择器和 `no-script-url`（与 `javascript:` href 选择器双报）。根配置、夹具配置、各框架样板与下游基座均已启用 `exactOptionalPropertyTypes`。

---

## 3. 编译目标与实测边界

[`business-examples.spec.ts`](../tests/e2e/business-examples.spec.ts) 从生成的规则详情中读取代码块。运行 `npm run test:e2e` 可复核下列行为。实际覆盖随规则的 `verification` 字段进入门禁映射表，静态检查器数量单独统计。

| 规则           | Chromium 与本地 HTTP 可观察的结果                                              | 需要在业务环境复核         |
| -------------- | ------------------------------------------------------------------------------ | -------------------------- |
| `FE-UX-002`    | 字段无效时不请求，冲突后保留输入，写入后回执中断不重发。反例重复提交并清空输入 | 邮件投递、服务端跨设备幂等 |
| `FE-UX-005`    | 勾选后键盘排序，正例保持同一业务 ID，反例按位置错选                            | 跨页授权与批量写入终态     |
| `FE-REACT-001` | 冻结输入后排序，切换前后名称稳定，焦点移开后仍有“已选”标记                     | 其他组件的渲染副作用       |
| `FE-HTML-005`  | 文字、图标和键盘每次只触发一次收藏，忽略嵌套列表和无关按钮，标题链接正常导航   | 服务端写入与 Shadow DOM    |
| `FE-A11Y-005`  | 方向键只移动焦点，空格和回车手动激活，离组保留可见标记，再进入回到选中项       | 动态面板、读屏与慢响应     |
| `FE-API-008`   | 核对文件字节和旧对象 URL 的释放，反例误下载登录页并保留地址                    | 大文件、权限过期与预览隔离 |

- [手册浏览器测试](../tests/e2e/handbook-examples.spec.ts)执行 `FE-A11Y-004` 的菜单与组合框示例，核对双向 Tab、Escape 和候选恢复、重排、移除后的键盘选择。输入法和真实读屏仍需单独验证。
- [队列示例单测](../tests/unit/doc-examples.test.ts)检查 `FE-API-009` 的重试次数、终态、登录恢复、回执对账与账号过滤，持久化与服务端幂等需要在接入项目验证。
- [接口契约单测](../tests/unit/contracts.test.ts)执行 `FE-API-001` 的正反例，检查读取前拒绝不合约的媒体类型。[浏览器测试](../tests/e2e/rule-explorer.async.spec.ts)用可缓存的真实 HTTP 响应验证索引和详情失败后能重新请求。
- `FE-SSR-003` 的正文单测复现处理器签名差异，并执行首次载荷匹配与固定键刷新逻辑。Nuxt 4.2.0 的静态缓存行为按对应源码复现。锁定的 Nuxt 4.7.1 样板单独验证 `useFetch` 水合复用、超时和恢复。预渲染入口的客户端导航、分页、筛选和迟到响应需通过运行实际列表复核。
- [正文示例单测](../tests/unit/doc-examples.test.ts)另从 `FE-UX-008` 提取提示函数，核对有无筛选条件时的空首页、续查和后续空末页。真实分页服务和恢复按钮仍需联调。
- **TypeScript 与构建基线**：`target: "ES2022"`、`strict: true`、`noUncheckedIndexedAccess: true`；Vite 生产构建参考 Chrome 111、Edge 111、Firefox 114、Safari 16.4。
- **真实浏览器实测边界**：浏览器门禁使用 **Playwright Chromium**，其中 Rule Explorer 遍历 1280px 和 320px 下的全部规则；Firefox / Safari、真实移动设备、真实读屏器 均诚实列为未验证项。

---

## 4. 本地统一验证命令

```bash
# 首次干净安装根仓与全部 5 个隔离子项目依赖
# 从零依赖开始，安装入口仅依赖 Node 内置模块，无需先安装根包
npm run ci:all
npx playwright install chromium

# 一键全量验收（核心门禁 + 文档站 + 四大框架样板与 SSR/CSR 分层验证）
npm run verify:all

# 或分步执行（核心门禁同时支持普通环境与 CI=true）
npm run verify
npm run docs:build && npm run verify:docs
npm run verify:examples
```
