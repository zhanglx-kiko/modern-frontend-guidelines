<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 自动化检查与人工评审映射表（v1.0.0）

本表由 `handbook/rules/` 唯一事实源自动生成，严格区分**已映射正式手册条款的检查器**与**需测试/人工兜底的覆盖边界**。工具中额外开启的基础规则见 [`docs/tooling-and-coverage.md`](../docs/tooling-and-coverage.md)，不计入正式手册条款数量。

| 规则 ID | 等级 | 检查方式 | 覆盖程度 | 实际检查器与规则键 | 夹具与测试路径 | 覆盖边界说明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/prefer-nullish-coalescing` (warn) (eslint.config.mjs) | `fixtures/lint/compliant/fe-gen-001-prefer-nullish.ts`<br>`fixtures/lint/violations/fe-gen-001-prefer-nullish.ts`<br>`scripts/verify-fixtures.mjs` | prefer-nullish-coalescing 以 warn 提醒数值/布尔的 \|\| 回退（ignorePrimitives string 放行有意空串回退、ignoreTernaryTests 放行三元测试），覆盖 app 与 tests 的 TS 块及夹具；是否应针对空串/布尔假值回退仍依赖业务语义，warn 命中靠评审逐条确认，不拦 CI。 |
| `FE-GEN-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 命名语义准确度、常量抽象是否适度以及注释是否真实解释设计意图无法通过静态 linter 可靠判定，须由代码评审结合上下文把关。 |
| `FE-GEN-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未自动判定业务函数是否会写入，需追踪调用方和实际副作用。 |
| `FE-GEN-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 重复度工具不能判断规则是否同源，本仓依赖场景评审。 |
| `FE-GEN-005` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未连接业务权限服务，需要人工核实状态与请求记录。 |
| `FE-HTML-001` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/html-button-has-type` (error) (eslint.config.mjs)<br>angular-eslint: `@angular-eslint/template/button-has-type` (error) (examples/angular/eslint.config.mjs)<br>eslint-plugin-svelte: `svelte/button-has-type` (error) (examples/svelte-kit/eslint.config.mjs) | `fixtures/lint/compliant/fe-html-001-button-type.tsx`<br>`fixtures/lint/violations/fe-html-001-button-type.tsx`<br>`fixtures/lint/compliant/fe-html-001-button-type.vue`<br>`fixtures/lint/violations/fe-html-001-button-type.vue`<br>`fixtures/lint/compliant/fe-html-001-button-type.html`<br>`fixtures/lint/violations/fe-html-001-button-type.html`<br>`fixtures/lint/compliant/fe-html-001-button-type.svelte`<br>`fixtures/lint/violations/fe-html-001-button-type.svelte`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`scripts/verify-fixtures.mjs` | ESLint 选择器查 JSX 原生 button 缺 type 与 type 字面量非法（command/commandfor、spread 放行），Vue 模板由 vue/html-button-has-type、Angular 模板由 @angular-eslint/template/button-has-type、Svelte 模板由 svelte/button-has-type 查；自定义 Button 组件、纯 HTML 模板、type={变量} 的实际值查不到，表单归属与隐式提交仍靠浏览器测试和评审。 |
| `FE-HTML-002` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>angular-eslint: `@angular-eslint/template/click-events-have-key-events` (error) (examples/angular/eslint.config.mjs) | `fixtures/lint/compliant/fe-html-002-anchor.tsx`<br>`fixtures/lint/violations/fe-html-002-anchor.tsx`<br>`fixtures/lint/compliant/fe-html-002-div-onclick.tsx`<br>`fixtures/lint/violations/fe-html-002-div-onclick.tsx`<br>`fixtures/lint/compliant/fe-html-002-click-key-events.html`<br>`fixtures/lint/violations/fe-html-002-click-key-events.html`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`scripts/verify-fixtures.mjs` | 选择器查 href="#" / href="" 占位、无 href 的 a 挂 onClick、div/span 挂 onClick 无 role 充当按钮（带 role 的写法放行给评审判键盘路径），Angular 模板由 click-events-have-key-events 查 click 无键盘事件；label 关联、图标按钮无障碍名查不到，仍靠浏览器测试与评审。 |
| `FE-HTML-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有自动判断内容从属关系的检查器，需对照文案和无障碍树。 |
| `FE-HTML-004` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-restricted-syntax` (error) (eslint.config.mjs)<br>angular-eslint: `@angular-eslint/template/alt-text` (error) (examples/angular/eslint.config.mjs) | `fixtures/lint/compliant/fe-html-004-img-alt.tsx`<br>`fixtures/lint/violations/fe-html-004-img-alt.tsx`<br>`fixtures/lint/compliant/fe-html-004-img-alt.vue`<br>`fixtures/lint/violations/fe-html-004-img-alt.vue`<br>`fixtures/lint/compliant/fe-html-004-alt-text.html`<br>`fixtures/lint/violations/fe-html-004-alt-text.html`<br>`scripts/verify-fixtures.mjs` | JSX 选择器、Vue 模板选择器（vue/no-restricted-syntax）与 Angular 模板 alt-text 查 img 缺 alt（alt="" 装饰图、:alt 与 v-bind 展开放行，只查属性存在）；alt 写得对不对、视频字幕与 Svelte 模板 img 查不到，媒体等价信息仍靠评审。 |
| `FE-HTML-005` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-html-005-nested.tsx`<br>`fixtures/lint/violations/fe-html-005-nested.tsx`<br>`tests/e2e/business-examples.spec.ts`<br>`scripts/verify-fixtures.mjs` | 选择器查 JSX 里 a/button 内嵌 button/a/input/select/textarea；事件传播与默认行为那半、跨组件嵌套查不到，仍靠浏览器测试与评审。 |
| `FE-HTML-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 已有非提交按钮测试不覆盖此处的多入口提交，需要在业务页核验。 |
| `FE-CSS-001` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | Stylelint: `declaration-block-no-duplicate-properties` (error) (stylelint.config.mjs) | `fixtures/lint/compliant/fe-css-001-clean-and-fallback.css`<br>`fixtures/lint/violations/fe-css-001-duplicate-same-value.css`<br>`fixtures/lint/violations/fe-css-001-duplicate-nonconsecutive.css`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/handbook-validation.test.ts` | Stylelint 18.2.0 在普通 CSS 声明块中自动拦截同值重复与非连续重复；连续不同值回退的合理性、CSS 自定义属性覆写意图以及预处理器编译后产物需人工核对。 |
| `FE-CSS-002` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | Stylelint: `declaration-block-no-shorthand-property-overrides` (error) (stylelint.config.mjs) | `fixtures/lint/compliant/fe-css-002-no-shorthand-override.css`<br>`fixtures/lint/violations/fe-css-002-shorthand-override.css`<br>`scripts/verify-fixtures.mjs` | Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides（static）自动拦截同块内后写简写覆盖前写长写，已绑定正反例夹具与生产 CSS 探针；跨选择器、跨媒体查询的级联覆盖须结合人工评审补充核验（manual）。320px 重排实测见 FE-A11Y-003。 |
| `FE-CSS-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样式令牌语义分层是否合理、组件作用域边界是否清晰无法仅靠通用 linter 判定，须通过代码评审与主题切换实测验证。 |
| `FE-CSS-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓样板的宽度断言不能证明其他页面信息完整，需要人工检查。 |
| `FE-CSS-005` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 示例仅展示绘制关系。锚点定位、碰撞避让和键盘行为需要实际页面验证。 |
| `FE-CSS-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有业务主题状态矩阵的自动截图或读屏验证，需评审实际控件。 |
| `FE-CSS-007` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 桌面模拟窄屏不能替代实机软键盘、刘海和系统手势区域验证，本仓未覆盖这些设备。 |
| `FE-CSS-008` | 【推荐】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | Stylelint: `declaration-no-important` (warn) (stylelint.config.mjs)<br>Stylelint: `selector-max-compound-selectors` (warn) (stylelint.config.mjs)<br>Stylelint: `selector-max-id` (warn) (stylelint.config.mjs) | `fixtures/lint/compliant/fe-css-008-no-important.css`<br>`fixtures/lint/violations/fe-css-008-no-important.css`<br>`fixtures/lint/compliant/fe-css-008-compound-selectors.css`<br>`fixtures/lint/violations/fe-css-008-compound-selectors.css`<br>`fixtures/lint/compliant/fe-css-008-id-selector.css`<br>`fixtures/lint/violations/fe-css-008-id-selector.css`<br>`scripts/verify-fixtures.mjs` | Stylelint 三键以 warning 提醒：declaration-no-important 查 !important、selector-max-compound-selectors 上限 3 层复合、selector-max-id 禁 #id 选择器；合法豁免（如 [hidden] 兜底）须带理由 stylelint-disable 登记，warning 靠评审确认不拦 CI。@layer 顺序与覆盖合理性仍靠评审与主题切换实测。 |
| `FE-JS-001` | 【强制】 | `static`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-unsafe-finally` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-001-safe-finally.js`<br>`fixtures/lint/violations/fe-js-001-unsafe-finally.js`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/rule-behaviors.test.ts` | ESLint 10.17.0 的 no-unsafe-finally 自动拦截 finally 中直接 return/throw 与逃出 finally 的 break/continue（同时会保守拦截内嵌 try/catch 中的 throw），但无法静态拦截清理函数在运行期抛出的异常；须结合行为单测与人工评审确保清理逻辑自身安全。 |
| `FE-JS-002` | 【强制】 | `static`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-empty` (error) (eslint.config.mjs)<br>ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/only-throw-error` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-002-handled-catch.ts`<br>`fixtures/lint/violations/fe-js-002-swallow-catch.ts`<br>`fixtures/lint/compliant/fe-js-002-nonempty-catch.ts`<br>`fixtures/lint/violations/fe-js-002-empty-catch.ts`<br>`fixtures/lint/compliant/fe-js-002-only-throw-error.ts`<br>`fixtures/lint/violations/fe-js-002-only-throw-error.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/doc-examples.test.ts` | no-empty（allowEmptyCatch: false）查空 catch、选择器查 .catch(() =&gt; {}) 与 .catch(() =&gt; null) 静默吞错，两键同开 Vue script 段；only-throw-error 只开应用源码查 throw 非 Error（测试块 off，throw 字符串多是夹具前提）。只写注释的空 catch、.catch(具名空函数)、降级是否可观测仍须评审与测试。 |
| `FE-JS-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有通用引用分析，需核对实际调用顺序和对象共享关系。 |
| `FE-JS-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未自动采集业务峰值，需用可控任务验证启动数。 |
| `FE-JS-005` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-loss-of-precision` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-005-no-loss-of-precision.ts`<br>`fixtures/lint/violations/fe-js-005-no-loss-of-precision.ts`<br>`scripts/verify-fixtures.mjs` | no-loss-of-precision 拦截转换为 JavaScript Number 时会丢失精度的数字字面量，不按是否超过 Number.MAX_SAFE_INTEGER 一概判断；覆盖 JS/TS/TSX/Vue script 与夹具。金额精度策略、大编号字符串往返与后端精度协商仍靠评审与测试，本仓未验证支付实现。 |
| `FE-JS-006` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-006-new-date.ts`<br>`fixtures/lint/violations/fe-js-006-new-date.ts`<br>`scripts/verify-fixtures.mjs` | 选择器拦截 new Date(日期-only 字符串)（按 UTC 午夜解析、本地差一天），覆盖 JS/TS/TSX/Vue script 与夹具；日历日期与时刻的建模、业务时区换算仍靠评审，本仓未跨时区运行实际预约流程。 |
| `FE-JS-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有自动检测任意导入链副作用的工具，需在目标宿主核验。 |
| `FE-JS-008` | 【强制】 | `static`, `browser`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `eqeqeq` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-008-strict-equality.js`<br>`fixtures/lint/violations/fe-js-008-loose-equality.js`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/doc-examples.test.ts` | 生产 ESLint 10.17.0 的 eqeqeq smart 拦截普通变量宽松比较，但不能保证豁免表达式没有转换；typeof 与同类型字面量比较被 smart 放行，仍须评审改严格比较。Chromium 回归覆盖 document.all 和装箱字符串。 |
| `FE-JS-009` | 【强制】 | `static`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-async-promise-executor` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-009-no-async-promise-executor.js`<br>`fixtures/lint/violations/fe-js-009-no-async-promise-executor.js`<br>`tests/unit/doc-examples.test.ts`<br>`scripts/verify-fixtures.mjs` | no-async-promise-executor 拦截 async executor（拒绝无人接收、Promise 永不 settle），覆盖 JS/TS/TSX/Vue script 与夹具；Promise 组合选型、中止联动与 rejected 条目处理无法靠静态检查判定，须靠异步失败分支单元测试与评审，空 catch 等静默吞错由 FE-JS-002 切片覆盖。 |
| `FE-TS-001` | 【强制】 | `static`, `type`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/no-floating-promises` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-misused-promises` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/await-thenable` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-ts-001-handled-promises.ts`<br>`fixtures/lint/violations/fe-ts-001-floating-promises.ts`<br>`fixtures/lint/compliant/fe-ts-001-misused-promises.ts`<br>`fixtures/lint/violations/fe-ts-001-misused-promises.ts`<br>`fixtures/lint/compliant/fe-ts-001-await-thenable.ts`<br>`fixtures/lint/violations/fe-ts-001-await-thenable.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/handbook-validation.test.ts` | typescript-eslint 8.76.0 类型感知三键：no-floating-promises（ignoreVoid/ignoreIIFE 均为 false）查悬空 Promise，no-misused-promises（默认配置）查把 Promise 交给 void 上下文（async 监听器、async forEach 等），await-thenable 查 await 非 thenable；三键覆盖 app 与 tests 的 TS 块及夹具，react-tsx 与 vue-sfc 块无类型信息不在射程。then/catch 处理器自身抛错的下游拒绝、业务异常是否合理恢复仍靠测试与评审。 |
| `FE-TS-002` | 【强制】 | `static`, `type`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/no-explicit-any` (error) (eslint.config.mjs)<br>ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/ban-ts-comment` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/switch-exhaustiveness-check` (error) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-unsafe-assignment` (warn) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-unsafe-call` (warn) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-unsafe-member-access` (warn) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-unsafe-argument` (warn) (eslint.config.mjs)<br>typescript-eslint: `@typescript-eslint/no-unsafe-return` (warn) (eslint.config.mjs) | `fixtures/lint/compliant/fe-ts-002-unknown-narrowing.ts`<br>`fixtures/lint/violations/fe-ts-002-explicit-any.ts`<br>`fixtures/lint/compliant/fe-ts-002-double-assertion.ts`<br>`fixtures/lint/violations/fe-ts-002-double-assertion.ts`<br>`fixtures/lint/compliant/fe-ts-002-ban-ts-comment.ts`<br>`fixtures/lint/violations/fe-ts-002-ban-ts-comment.ts`<br>`fixtures/lint/compliant/fe-ts-002-switch-exhaustiveness.ts`<br>`fixtures/lint/violations/fe-ts-002-switch-exhaustiveness.ts`<br>`fixtures/lint/compliant/fe-ts-002-unsafe-assignment.ts`<br>`fixtures/lint/violations/fe-ts-002-unsafe-assignment.ts`<br>`fixtures/lint/compliant/fe-ts-002-unsafe-call.ts`<br>`fixtures/lint/violations/fe-ts-002-unsafe-call.ts`<br>`fixtures/lint/compliant/fe-ts-002-unsafe-member-access.ts`<br>`fixtures/lint/violations/fe-ts-002-unsafe-member-access.ts`<br>`fixtures/lint/compliant/fe-ts-002-unsafe-argument.ts`<br>`fixtures/lint/violations/fe-ts-002-unsafe-argument.ts`<br>`fixtures/lint/compliant/fe-ts-002-unsafe-return.ts`<br>`fixtures/lint/violations/fe-ts-002-unsafe-return.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/contracts.test.ts` | no-explicit-any 拦截显式 any（含 as any）；选择器查双重断言 as unknown as X（只开应用源码，测试块 off）；ban-ts-comment 查 @ts-ignore/@ts-nocheck（带说明的 @ts-expect-error 放行，覆盖 TS/TSX/Vue script）；switch-exhaustiveness-check 只开应用源码查可辨识联合 switch 漏分支；no-unsafe-\* 五键 warn 只开应用源码提醒 any 扩散（赋值/调用/成员访问/传参/返回）。隐式 any 与 unknown 收窄靠 strict 与单测；可辨识联合建模完整性、warn 命中是否真缺陷仍靠评审。 |
| `FE-TS-003` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/no-non-null-assertion` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-ts-003-narrowed.ts`<br>`fixtures/lint/violations/fe-ts-003-non-null.ts`<br>`fixtures/lint/compliant/fe-ts-003-non-null.vue`<br>`fixtures/lint/violations/fe-ts-003-non-null.vue`<br>`scripts/verify-fixtures.mjs` | @typescript-eslint/no-non-null-assertion 开应用源码（rule-explorer、react-next、Vue script 段与夹具），测试块明确 off——tests/ 里非空断言多是夹具前提，开了只会刷屏。确有可核对前提时带理由 eslint-disable 登记。as 断言（as const 等合规用法太多，禁了误报）、tsconfig 覆盖范围查不到，断言前提仍靠评审。 |
| `FE-TS-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未对接真实备注服务，类型检查无法验证远端更新语义。 |
| `FE-TS-005` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 通用复杂度指标判断不了 API 好不好读，本仓未设置泛型层数门禁。 |
| `FE-CMP-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 判断某份状态是必要的权威源状态还是可由其他状态/输入派生的冗余副本依赖领域建模语义，静态工具无法通用识别，须通过架构与代码评审及状态联动单元测试核验。 |
| `FE-CMP-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 组件职责粒度是否合理、输入输出契约是否清晰无法通过静态工具通用判定，须通过架构设计与代码评审把关（Vue 单文件组件中直接修改 props 的静态拦截见专项条款 FE-VUE-001）。 |
| `FE-CMP-003` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-vue: `vue/require-v-for-key` (error) (eslint.config.mjs)<br>ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>ESLint: `lingxiao/no-index-key` (warn) (eslint.config.mjs) | `fixtures/lint/compliant/fe-cmp-003-v-for-key.vue`<br>`fixtures/lint/violations/fe-cmp-003-v-for-key.vue`<br>`fixtures/lint/compliant/fe-cmp-003-map-key.tsx`<br>`fixtures/lint/violations/fe-cmp-003-map-key.tsx`<br>`fixtures/lint/compliant/fe-cmp-003-index-key.tsx`<br>`fixtures/lint/violations/fe-cmp-003-index-key.tsx`<br>`scripts/verify-fixtures.mjs` | vue/require-v-for-key 查 Vue 模板 v-for 缺 key；选择器查 JSX map 直接返回无 key 元素与裸 Fragment（条件/逻辑表达式返回、先存变量再渲染查不到）；本地规则 lingxiao/no-index-key 以 warn 提醒 key 直接用 map 下标（复合键放行，固定静态列表靠评审确认）。key 用得对不对、选中项跟不跟业务对象仍靠评审与测试。 |
| `FE-CMP-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本例只处理一条刷新通知：冲突状态包含在返回类型中（kind 为 conflict 并携带新版），调用方保存该结果直至用户明确选择保留草稿或采用新版；dirty 为保守标记，是否报冲突以草稿与基准快照 baseName 的内容比较为准，改回原值不报冲突。版本冲突机制为凌霄版工程约定，React 来源只支撑受控/非受控区分。本仓未自动验证业务表单生命周期。 |
| `FE-CMP-005` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未安装示例所述查询库，键和前缀为设计示例，匹配和重取行为需对照实际实现；切账号时迟到请求是否回填缓存尤其要按所用库版本实测。 |
| `FE-CMP-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 示例只裁决单行回执，未执行查证请求；并发重应用只给了判定函数，未验证跨对象并发。本仓未自动验证业务回滚与跨对象并发。 |
| `FE-CMP-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未自动验证冲突呈现与回滚保留输入，须在目标应用用双账号并发改同一记录实测。 |
| `FE-REACT-001` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/purity` (error) (eslint.config.mjs)<br>eslint-plugin-react-hooks: `react-hooks/immutability` (error) (eslint.config.mjs)<br>eslint-plugin-react-hooks: `react-hooks/globals` (error) (eslint.config.mjs)<br>eslint-plugin-react-hooks: `react-hooks/set-state-in-render` (error) (eslint.config.mjs)<br>eslint-plugin-react-hooks: `react-hooks/static-components` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-001-purity.tsx`<br>`fixtures/lint/violations/fe-react-001-purity.tsx`<br>`fixtures/lint/compliant/fe-react-001-immutability.tsx`<br>`fixtures/lint/violations/fe-react-001-immutability.tsx`<br>`fixtures/lint/compliant/fe-react-001-globals.tsx`<br>`fixtures/lint/violations/fe-react-001-globals.tsx`<br>`fixtures/lint/compliant/fe-react-001-set-state-in-render.tsx`<br>`fixtures/lint/violations/fe-react-001-set-state-in-render.tsx`<br>`fixtures/lint/compliant/fe-react-001-static-components.tsx`<br>`fixtures/lint/violations/fe-react-001-static-components.tsx`<br>`tests/e2e/business-examples.spec.ts`<br>`scripts/verify-fixtures.mjs` | eslint-plugin-react-hooks 7.1.1 渲染纯度五键（purity/immutability/globals/set-state-in-render/static-components，均为 error）覆盖 react-tsx 与夹具；Chromium 用冻结输入执行正例核对排序、切换与焦点标记。条件式渲染期调整 state（React 官方允许形态）规则放行；ref 读写、StrictMode 双渲染一致性等其余副作用仍靠浏览器测试与评审。 |
| `FE-REACT-002` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/rules-of-hooks` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-002-top-level-hooks.tsx`<br>`fixtures/lint/violations/fe-react-002-conditional-hook.tsx`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | 根仓 eslint.config.mjs 已接入 eslint-plugin-react-hooks 7.1.1 的 react-hooks/rules-of-hooks（error），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；React 19 use(promise) 的缓存与 Suspense/Error Boundary 边界仍须结合浏览器样板验证与人工评审把关。 |
| `FE-REACT-003` | 【推荐】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/no-deriving-state-in-effects` (warn) (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-003-no-deriving-state.tsx`<br>`fixtures/lint/violations/fe-react-003-no-deriving-state.tsx`<br>`scripts/verify-fixtures.mjs` | react-hooks/no-deriving-state-in-effects 以 warn 提醒把 props/state 派生值经 Effect 同步进 state 的写法，覆盖 react-tsx 与夹具，warn 命中靠评审确认（改渲染期派生或 key 重置）；事件绕道状态等其余 Effect 滥用仍靠人工评审，依赖完整性由 FE-REACT-007 的 exhaustive-deps 切片覆盖。 |
| `FE-REACT-004` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 目录样板有带键列表，没有覆盖带局部草稿的插入、重排与移除。 |
| `FE-REACT-005` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-005-controlled-input.tsx`<br>`fixtures/lint/violations/fe-react-005-controlled-input.tsx`<br>`scripts/verify-fixtures.mjs` | 选择器拦截受控 value 无 onChange 又无 readOnly 的 input/textarea/select（输入被锁死，spread 放行），覆盖 JSX 与夹具；父组件异步回填、输入模式切换与草稿寿命仍靠评审与测试，现有筛选样板未覆盖。 |
| `FE-REACT-006` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 没有固定设备或数据集可替代应用自身的渲染成本测量。 |
| `FE-REACT-007` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/exhaustive-deps` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-007-exhaustive-deps.tsx`<br>`fixtures/lint/violations/fe-react-007-missing-dep.tsx`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | 根仓 eslint.config.mjs 已启用 eslint-plugin-react-hooks 7.1.1 的 react-hooks/exhaustive-deps（error，拦 CI，与本条【强制】等级对齐），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；异步清理的乱序保护仍须结合浏览器验证与人工评审核验。 |
| `FE-VUE-001` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-vue: `vue/no-side-effects-in-computed-properties` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-mutating-props` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-async-in-computed-properties` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-vue-001-pure-computed.vue`<br>`fixtures/lint/violations/fe-vue-001-computed-side-effect.vue`<br>`fixtures/lint/compliant/fe-vue-001-emit-instead-of-mutate.vue`<br>`fixtures/lint/violations/fe-vue-001-mutating-props.vue`<br>`fixtures/lint/compliant/fe-vue-001-async-computed.vue`<br>`fixtures/lint/violations/fe-vue-001-async-computed.vue`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | eslint-plugin-vue 10.13.0 三键（no-side-effects-in-computed-properties、no-mutating-props、no-async-in-computed-properties，均为 error）覆盖 vue-sfc 与夹具；深层嵌套对象 props 间接修改、跨函数隐蔽副作用与 async computed 之外的异步派生仍须测试与人工评审兜底。 |
| `FE-VUE-002` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`scripts/verify-examples.mjs` | 本仓通过 tests/unit/doc-examples.test.ts 直接提取并运行本条两个独立正例代码块（基于锁定 Vue 3.5.47），覆盖响应体延迟、A→B、A→B→A 乱序、畸形字段载荷、目标清空与 effectScope 销毁；同时在 examples/vue-nuxt/ 样板中通过 Chromium 验证 onWatcherCleanup 清理定时器。Vue 3.0-3.4 真实旧版运行环境未实测。 |
| `FE-VUE-003` | 【推荐】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-vue: `vue/require-v-for-key` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-vue-003-template-v-for-key.vue`<br>`fixtures/lint/violations/fe-vue-003-template-v-for-key.vue`<br>`scripts/verify-fixtures.mjs` | vue/require-v-for-key 已在 eslint 配置启用（与 FE-CMP-003 同一切片），只查模板 v-for 缺 key；键用得对不对、多节点重排与焦点保留仍靠评审与测试，样板使用单节点列表、尚未自动验证。 |
| `FE-VUE-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样板演示显式 emits，未自动验证本条宏展开后的默认值场景。 |
| `FE-VUE-005` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | Nuxt 目录未配置此类缓存切换。需要使用目标路由的真实缓存策略验证。 |
| `FE-ANG-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为验证；静态工具难以自动识别隐蔽跨服务调用链中在 effect() 内触发的间接状态写入，须通过代码评审与组件单元测试核查。 |
| `FE-ANG-002` | 【强制】 | `type`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `scripts/verify-examples.mjs` | 根仓隔离样板 examples/angular/ 已锁定 Angular 22.3.3、TypeScript 6.0.3 与 angular-eslint 22.8.0，并在 scripts/verify-examples.mjs 中验证 DestroyRef/takeUntilDestroyed、构建与 Chromium 行为；静态工具仍无法自动发现所有遗漏的手动 .subscribe() 清理，须结合销毁单测与人工评审兜底。 |
| `FE-ANG-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样板只按规则 ID 跟踪，未自动覆盖临时 ID、复制行和回填。 |
| `FE-ANG-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样板使用显式 input 与 output。尚无自动化覆盖本例的双向模型。 |
| `FE-ANG-005` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 现有样板只验证本地去抖查询。此处切换和恢复需带可控 HTTP 响应的组件测试。 |
| `FE-ANG-006` | 【强制】 | `type`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `scripts/verify-examples.mjs` | 根仓隔离样板 examples/angular/ 已锁定 Angular 22.3.3、TypeScript 6.0.3 与 strictTemplates: true，并在 scripts/verify-examples.mjs 中验证构建；下游工程是否关闭严格检查须核对 tsconfig 人工评审。 |
| `FE-SVELTE-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为核验；下游 Svelte 5 工程应开启编译器 runes 模式校验与 svelte-check，同时结合评审确认 $derived.by 内部无隐蔽状态写入或外部副作用。 |
| `FE-SVELTE-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为验收；静态规则难以判断某段 $effect 逻辑是否本可由 $derived 替代，也难以自动验证 await 之后的依赖追踪盲区与过期竞态保护，须通过单测与评审兜底。 |
| `FE-SVELTE-003` | 【推荐】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-svelte: `svelte/require-each-key` (error) (examples/svelte-kit/eslint.config.mjs) | `fixtures/lint/compliant/fe-svelte-003-each-key.svelte`<br>`fixtures/lint/violations/fe-svelte-003-each-key.svelte`<br>`scripts/verify-fixtures.mjs` | svelte/require-each-key（examples/svelte-kit 子项目配置，recommended 内显式登记）查 each 缺键；键用得对不对、预览器重建与行内草稿保留仍靠评审与测试，样板只覆盖带键清单。 |
| `FE-SVELTE-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 现有样板使用原生 input 绑定，没有自动覆盖此处的组件绑定与取消。 |
| `FE-SVELTE-005` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 没有以目标报表规模测量代理或整体复制的成本。 |
| `FE-SSR-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与并发压测核验；跨请求内存串号与下发数据越界无法仅靠单文件静态 linter 穷尽检测。 |
| `FE-SSR-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工评审、构建产物分析与浏览器载荷核验；下游 Next.js 16 App Router 工程需结合构建检查、server-only 守卫与 RSC Payload 审计共同验证。 |
| `FE-SSR-003` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`scripts/verify-examples.mjs`<br>`scripts/lib/example-network-checks.mjs` | 正文单测核对处理器签名、首次载荷匹配及刷新跳过缓存。Nuxt 4.7.1 样板验证 useFetch 水合复用、超时和重试。实际部署的预渲染入口、查询组合和同键消费者需按业务复核。 |
| `FE-SSR-004` | 【强制】 | `type`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`scripts/verify-examples.mjs` | 本仓一方面在隔离样板 examples/svelte-kit/（Svelte 5.61.1 + SvelteKit 3.5.2）中通过 svelte-check、eslint-plugin-svelte、构建与并发 SSR/Chromium 验收；另一方面通过 tests/unit/doc-examples.test.ts 直接提取本条正例三段源码在锁定 @sveltejs/kit@3.5.2 最小工程中执行真实 svelte-check（零告警）与 vite build。深层工具文件隐蔽模块写入仍须代码评审兜底。 |
| `FE-SSR-005` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 直接请求样板可核对演示身份，不能证明真实反向代理、边缘节点或浏览器返回路径已隔离。 |
| `FE-SSR-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样板读取异步查询，但没有多路由慢导航和页码异常输入的完整测试。 |
| `FE-SSR-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样板的服务端清单校验无持久化写入，不能证明业务写入和跨页刷新。 |
| `FE-SSR-008` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | `scripts/verify-examples.mjs` | 时区/视口导致的水合错配无法仅靠单文件静态 linter 穷尽检测，须靠真实浏览器水合核验与人工评审；本仓三个隔离 SSR 样板通过 scripts/verify-examples.mjs 执行 Chromium 水合验收。 |
| `FE-API-001` | 【强制】 | `type`, `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/contracts.test.ts`<br>`tests/unit/handbook-validation.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | TypeScript strict（type）防止未收窄的 unknown 直接消费；单元测试（unit）直接执行生产 loader.ts / contracts.ts，覆盖 Request 构造错误、AbortSignal 自定义 reason、fetch 传输拒绝、HTTP 500/204/205/304、读体前的媒体类型核验、流读取中断、非法 JSON、业务不变量与全部 16 个长度阈值字段位置（11 个详情位置 + 5 个索引位置）的 Ajv 8.20.0 Unicode 码点与非空白边界，同时提取编译本条正例验证阶段错误分类与上述 11 个详情字段位置，并在源/生成校验测试中验证向运行时的双向一致；真实 Chromium 测试（browser）包含无 Mock 真实生成文件加载（real.spec.ts）、真实 HTTP 索引与详情媒体类型拒绝和重试（async.spec.ts），以及受控异常注入（async.spec.ts）——其中 Unicode 非法长度（"𠮷规则"/"😀😀"）在 320px/1280px 双视口验证拒绝与重试恢复，索引/详情 HTTP 500、重复 ID 索引与普通短标题在默认 1280×720 视口验证拒绝与重试恢复，额外字段详情、非法 JSON、HTTP 204、流读取中断与 ID 错配在默认视口验证错误分类与拒绝；跨服务全量接口契约完整性仍需人工评审（manual）。 |
| `FE-API-002` | 【强制】 | `static`, `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-api-002-fetch-signal.ts`<br>`fixtures/lint/violations/fe-api-002-fetch-signal.ts`<br>`tests/unit/doc-examples.test.ts`<br>`tests/unit/contracts.test.ts`<br>`scripts/verify-examples.mjs`<br>`scripts/verify-fixtures.mjs` | 选择器拦截字面量写请求（POST/PUT/PATCH/DELETE）选项缺 signal（spread 选项放行、GET 不查），覆盖 JS/TS/TSX/Vue script 与夹具；单测提取正例覆盖 201/204/422/503/超时/取消/防重入等契约，服务端真实幂等实现与生产接口语义仍须跨端契约评审兜底。 |
| `FE-API-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 手工核对请求序列、实际响应与列表记录，仓库未接入分页服务。 |
| `FE-API-004` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 依赖真实接口输入、回显与保存后的服务端权威记录比对。 |
| `FE-API-005` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需在隔离的身份服务上观察挑战、刷新次数及重放主体。 |
| `FE-API-006` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 仓库未接入批量处理服务，须核对回执与实际写入明细。 |
| `FE-API-007` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需在授权的隔离文件服务核对上传对象、临时分片、关联状态和访问控制。 |
| `FE-API-008` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/business-examples.spec.ts` | Chromium 执行正文正反例，核对协议异常、真实下载内容、替换和清理后的对象 URL。生产权限与大文件传输另验。 |
| `FE-API-009` | 【推荐】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts` | 单测执行冲刷正例，检查重试上限、终态、登录恢复、对账顺序和账号过滤。持久化、退避调度与服务端幂等须在目标应用联调。 |
| `FE-ASYNC-001` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/async-controller.test.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | Vitest 可控 Promise 测试覆盖全部 6 类乱序/清空/A-B-A 场景（含无法取消与迟到响应）；Playwright 在真实 Chromium 中拦截网络验证用户可见结果；其他业务页面的并发语义仍需按场景人工确认。 |
| `FE-A11Y-001` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-a11y-001-tabindex.tsx`<br>`fixtures/lint/violations/fe-a11y-001-tabindex.tsx`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts`<br>`tests/e2e/handbook-examples.spec.ts`<br>`scripts/verify-fixtures.mjs` | 选择器查正数 tabIndex/tabindex（表达式与字符串两种字面量写法）；焦点可见、键盘陷阱查不到（outline:none 禁令会误报带替代焦点样式的合规写法，未启用），核心键盘流程仍靠浏览器测试与评审。 |
| `FE-A11Y-002` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | Playwright 在真实 Chromium 中核对结果计数、加载态、空结果与错误提示的 role='status'/role='alert'/aria-live 语义更新，并验证状态变化期间不抢占键盘焦点；未经真实读屏器软件实测，辅助技术听觉体验须由人工专项验证。 |
| `FE-A11Y-003` | 【推荐】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts` | Playwright 在真实 Chromium 中验证 Rule Explorer 在 1280px 桌面宽度与 320px 窄屏宽度下无整页横向溢出（scrollWidth &lt;= clientWidth）且检索、详情查看与核心按钮均位于 320px 视口内；真实 400% 缩放与 Firefox/Safari/实体移动设备表现仍需专项测试与人工评审。 |
| `FE-A11Y-004` | 【推荐】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/handbook-examples.spec.ts` | Chromium 执行菜单和组合框正例，检查双向 Tab、Escape、方向键和候选清空、重排、移除后的选择。输入法与读屏反馈仍需人工复核。 |
| `FE-A11Y-005` | 【推荐】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/business-examples.spec.ts` | Chromium 执行固定面板正例，验证焦点轮廓、可见选中标记、名称、手动激活、键盘回绕和再次进入。慢响应、动态删除与读屏需另验。 |
| `FE-A11Y-006` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 每个主题的实际渲染和状态变化都需结合页面复核；对比度数值可自动测量。 |
| `FE-A11Y-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 依赖设备、软键盘和实际任务。桌面浏览器视口模拟不能证明真机可用。 |
| `FE-A11Y-008` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓双按钮模态样例只覆盖 FE-A11Y-001，抽屉断点切换和业务草稿另行验收。 |
| `FE-A11Y-009` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓样板未引入位移动画，prefers-reduced-motion 降级未被现有 E2E 覆盖；含动效的业务页面须补 reducedMotion: reduce 浏览器用例与人工走查。 |
| `FE-UX-001` | 【推荐】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/async-controller.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | 单元测试与 Playwright E2E 验证 Rule Explorer 在详情加载失败时保留搜索词、筛选条件与选中规则，提供重试按钮且重试成功后清除错误，并区分空结果与请求失败；具体业务的重试安全与隐私保留策略需人工评审。 |
| `FE-UX-002` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/business-examples.spec.ts` | Chromium 直接运行邀请表单正反例，检查字段关联、校验定位、防重入、拒绝后恢复与结果未知。实际发信、跨设备去重和读屏体验需另验。 |
| `FE-UX-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 人工用业务任务走查信息顺序、操作可辨识度与误操作风险。 |
| `FE-UX-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需人工结合路由、草稿存储与实际浏览器核验丢失风险。 |
| `FE-UX-005` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/business-examples.spec.ts` | Chromium 运行正文正反例，核对键盘排序前后的勾选项与清单。跨页和服务端批量执行需业务验收。 |
| `FE-UX-006` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 实际撤销、权限变化和恢复时限须由业务联调确认。 |
| `FE-UX-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需对真实翻译、文本方向、主题和输入状态组合人工走查。 |
| `FE-UX-008` | 【推荐】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts` | 单测从正例提取列表提示函数，覆盖筛选、空首末页、续查和失败。恢复动作与数据终态仍需按实际业务核对。 |
| `FE-UX-009` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未内置滚动恢复样板，需要在目标项目按后退、前进、刷新三条路径人工核对。 |
| `FE-PERF-001` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 打包器 target 配置仅约束语法转译范围，既不会自动验证所有浏览器运行时 API/CSS 支持度，也不等价于多引擎真机通过；需结合目标浏览器基线文档、特性探测代码评审及目标引擎实测共同验收。 |
| `FE-PERF-002` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 真实渲染性能取决于目标设备硬件、网络延迟、资源体量与实际用户交互序列，静态 linter 无法直接度量 LCP/INP/CLS；需结合线上 RUM 采样、本地 DevTools/Lighthouse 剖析与人工评审共同评估。 |
| `FE-PERF-003` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `lingxiao/no-anonymous-longlived-listener` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-perf-003-named-listener.ts`<br>`fixtures/lint/violations/fe-perf-003-anonymous-listener.ts`<br>`scripts/verify-fixtures.mjs` | 本地自定义规则 lingxiao/no-anonymous-longlived-listener 查 window/document/globalThis 上匿名监听且没给 signal、不是 once:true 的写法，开应用源码、脚本、React 与 Vue script 段，测试块 off（e2e 会注入观测监听）；命名函数、signal、once、局部元素放行。定时器、Observer、对象 URL、在途请求的释放查不到，仍靠评审与卸载测试。 |
| `FE-PERF-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未测下游页面的资源优先级和真实用户分布，需结合性能记录复核。 |
| `FE-PERF-005` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 这些方案需按目标设备实测，本仓未给虚拟化或分片设统一性能门槛。 |
| `FE-PERF-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未在真实设备上测 INP 切片效果，切片预算与 yield 回退的实际收益须在目标应用用性能记录与现场数据验收。 |
| `FE-SEC-001` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-v-html` (error) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-restricted-syntax` (error) (eslint.config.mjs)<br>ESLint: `no-eval` (error) (eslint.config.mjs)<br>ESLint: `no-implied-eval` (error) (eslint.config.mjs)<br>ESLint: `no-new-func` (error) (eslint.config.mjs)<br>eslint-plugin-svelte: `svelte/no-at-html-tags` (error) (examples/svelte-kit/eslint.config.mjs)<br>eslint-plugin-svelte: `no-restricted-syntax` (error) (examples/svelte-kit/eslint.config.mjs) | `fixtures/lint/compliant/fe-sec-001-text-content.ts`<br>`fixtures/lint/violations/fe-sec-001-sinks.tsx`<br>`fixtures/lint/compliant/fe-sec-001-no-v-html.vue`<br>`fixtures/lint/violations/fe-sec-001-v-html.vue`<br>`fixtures/lint/compliant/fe-sec-001-javascript-href.tsx`<br>`fixtures/lint/violations/fe-sec-001-javascript-href.tsx`<br>`fixtures/lint/compliant/fe-sec-001-vue-script-sink.vue`<br>`fixtures/lint/violations/fe-sec-001-vue-script-sink.vue`<br>`fixtures/lint/compliant/fe-sec-001-no-javascript-href.vue`<br>`fixtures/lint/violations/fe-sec-001-javascript-href.vue`<br>`fixtures/lint/compliant/fe-sec-001-no-eval.ts`<br>`fixtures/lint/violations/fe-sec-001-no-eval.ts`<br>`fixtures/lint/compliant/fe-sec-001-no-implied-eval.ts`<br>`fixtures/lint/violations/fe-sec-001-no-implied-eval.ts`<br>`fixtures/lint/compliant/fe-sec-001-no-new-func.ts`<br>`fixtures/lint/violations/fe-sec-001-no-new-func.ts`<br>`fixtures/lint/compliant/fe-sec-001-no-at-html.svelte`<br>`fixtures/lint/violations/fe-sec-001-no-at-html.svelte`<br>`fixtures/lint/compliant/fe-sec-001-no-javascript-href.svelte`<br>`fixtures/lint/violations/fe-sec-001-javascript-href.svelte`<br>`scripts/verify-fixtures.mjs` | 选择器检查 innerHTML/outerHTML 赋值、insertAdjacentHTML、document.write、dangerouslySetInnerHTML 与 JSX 字面量 javascript: href；Vue 模板由 vue/no-v-html 与 vue/no-restricted-syntax 查，Svelte 模板由 svelte/no-at-html-tags 与 no-restricted-syntax 查，Vue script 段同开选择器切片；no-eval/no-implied-eval/no-new-func 查 eval 族（测试块 off，正文示例运行器属受控设施；no-script-url 与 href 选择器双报故不启用）。Angular bypassSecurityTrust\* 调用须人工评审；净化后真要用须带理由 eslint-disable 登记。净化器配置、动态拼接协议与赋值形态 location.href= 查不到；消费项目须锁定 DOMPurify 与 SSR DOM 依赖，在浏览器/真实 DOM 测试中执行正文回归样本。本仓不安装 DOMPurify，也不声称已运行该样例。 |
| `FE-SEC-002` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-sec-002-public-env.tsx`<br>`fixtures/lint/violations/fe-sec-002-env-secret.tsx`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/doc-examples.test.ts` | 选择器忽略大小写检查公开前缀 env 名中的 SECRET/PRIVATE/PASSWORD/PASSWD/TOKEN/API_KEY/ACCESS_KEY/CREDENTIAL/JWT 子串，APIKEY 与 ACCESSKEY 也会匹配；无法发现任意命名的密钥值或检查构建产物，仍须安全评审与 CI 秘密扫描。外链 rel 切片见 FE-SEC-008，日志脱敏见 FE-SEC-009。 |
| `FE-SEC-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓不具备业务路由白名单，需在项目回调链上核验。 |
| `FE-SEC-004` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-sec-004-token-storage.ts`<br>`fixtures/lint/violations/fe-sec-004-token-storage.ts`<br>`scripts/verify-fixtures.mjs` | 选择器仅检查直接 localStorage.setItem 调用的字符串字面量键名是否含 token/jwt/session，覆盖 JS/TS/TSX/Vue script 与夹具；动态键、window.localStorage.setItem、直接属性写入及不含这些敏感词的令牌存储未被检查。Cookie 属性、CSRF 与 CORS 策略必须核验服务端配置和实际数据，本仓页面测试不能证明会话安全。 |
| `FE-SEC-005` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需要存储与鉴权服务配合，前端资源回收测试仅能证明本地行为。 |
| `FE-SEC-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有接入第三方采集服务，实际授权与网络行为需在目标应用验收。 |
| `FE-SEC-007` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓无生产站点与报告收集端点，报告到达、分类与切换效果须在目标应用以真实响应头和真实流量验收。 |
| `FE-SEC-008` | 【推荐】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `lingxiao/no-blank-without-rel` (warn) (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-template-target-blank` (warn) (eslint.config.mjs) | `fixtures/lint/compliant/fe-sec-008-blank-rel.tsx`<br>`fixtures/lint/compliant/fe-sec-008-blank-dynamic-rel.tsx`<br>`fixtures/lint/violations/fe-sec-008-blank-no-rel.tsx`<br>`fixtures/lint/compliant/fe-sec-008-template-target-blank.vue`<br>`fixtures/lint/violations/fe-sec-008-template-target-blank.vue`<br>`scripts/verify-fixtures.mjs` | 本地规则 lingxiao/no-blank-without-rel 查 JSX target="_blank" 字面量缺 noopener/noreferrer（缺哪个报哪个，spread 与动态 rel 放行），Vue 模板由 vue/no-template-target-blank 查；window.open 特性参数与动态拼接 rel 查不到，仍靠评审。两键均以 warn 提醒、不拦 CI，与本条【推荐】等级对齐，命中靠评审确认。 |
| `FE-SEC-009` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 日志脱敏无法靠静态选择器判定，靠安全评审与日志脱敏单元测试；用可识别的虚构标记填充查询参数和表单使请求失败，核对控制台、遥测载荷与导出报告中标记不出现在未授权位置。 |
| `FE-ENG-001` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | node-script: `check-engines-lockfile` (error) (scripts/check-engines-lockfile.mjs) | `fixtures/lint/compliant/fe-eng-001-engines-ok`<br>`fixtures/lint/violations/fe-eng-001-engines-bad`<br>`scripts/verify-fixtures.mjs` | scripts/check-engines-lockfile.mjs 查三件能机械判定的事：engines.node 已声明且不是无上限 &gt;=、同目录恰好一份锁文件、scripts 里没有 --force/--legacy-peer-deps，并对仓根真跑；它查不到 engines 范围的完整语义（如 \*、含 &gt;= 的并集、&lt;99 一类过宽上限、已 EOL 的主版本）、engines.npm 上限、.npmrc/CI/README 中的强装参数，也查不到版本范围与工具链的真实交集和 CI 是否干净安装，这些仍靠评审。 |
| `FE-ENG-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 构建配置与兼容性口径是否混淆，需结合构建配置与真实浏览器测试范围人工核验。 |
| `FE-ENG-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓锁对账只能验证仓内清单，项目取舍、维护状态和许可需单独审查。 |
| `FE-ENG-004` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 需要目标流水线与静态托管的实物，类型检查不能验证 CDN 或映射访问权限。 |
| `FE-ARCH-001` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓库当前未默认内置架构边界或循环依赖静态插件，领域模块归属、单向依赖方向与公共导出收敛需通过架构评审与代码 diff 人工核对（大型业务项目可按需接入依赖图门禁工具）。 |
| `FE-ARCH-002` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 单包、Workspace 与独立子工程隔离的拓扑取舍及存量迁移节奏属于架构权衡决策，无法由静态工具判定，需在技术方案评审（RFC/ADR）中对照复用成本、依赖冲突与回滚能力人工评估。 |
| `FE-ARCH-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有通用路由分层检查器，架构取舍要结合入口与导航记录判断。 |
| `FE-ARCH-004` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 组件快照不能证明各入口的焦点、权限与恢复，需结合消费者走查。 |
| `FE-TEST-001` | 【参考】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/deferred.ts`<br>`tests/unit/async-controller.test.ts` | tests/unit/deferred.ts 与 tests/unit/async-controller.test.ts 实际运行并验证全部 7 项确定性乱序与恢复场景；团队在具体测试中选用何种异步控制机制属于评审权衡项。 |
| `FE-TEST-002` | 【强制】 | `static`, `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-test-002-no-only.test.ts`<br>`fixtures/lint/violations/fe-test-002-only.test.ts`<br>`tests/unit/route-control.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`scripts/verify-fixtures.mjs` | 选择器查 it/test/describe .only（含 test.describe.only），提交进仓会被拦；Mock 边界、断言质量、测试隔离性查不到，仍靠评审与既有 unit/e2e 证据。 |
| `FE-TEST-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓样板不覆盖下游的分层设计与辅助技术体验，需核对项目用例及运行记录。 |
| `FE-TEST-004` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓没有业务审批与通知服务，需由接入方提供隔离环境的终态证据。 |
| `FE-TEST-005` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 此处是测试设计片段，未在仓内接入带防抖契约的业务页面，片段不可直接运行，接入时须补齐时钟安装、探针注入与页面前置状态。 |
| `FE-TEST-006` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未建视觉回归基线，基线生成环境、评审流程与阈值口径须在目标项目以真实 CI 运行验收。 |
| `FE-AGT-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 交付口径的真实性无法通过静态代码 linter 自动判定，必须通过人工审核交付报告与复核实际命令日志、测试代码和工作区差异完成验证。 |
| `FE-AGT-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | AI 在改动前是否真实核对目标仓库配置文件、是否沿用既有包管理器与框架版本以及是否复用现有组件和设计变量，无法单靠静态语法检查器判定，必须通过核对 git diff、依赖清单与交付核查记录人工审查。 |
| `FE-AGT-003` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-restricted-syntax` (error) (eslint.config.mjs) | `fixtures/lint/compliant/fe-agt-003-real-handler.tsx`<br>`fixtures/lint/violations/fe-agt-003-dead-button.tsx`<br>`tests/e2e/handbook-examples.spec.ts`<br>`scripts/verify-fixtures.mjs` | 应用源码选择器查 JSX 事件处理函数为空、或只打 console 的死按钮切片，测试块关闭这两个选择器；五态齐不齐、假保存、文案质量查不到，仍靠浏览器测试与评审。 |
| `FE-AGT-004` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 自动检查无法推断产品承诺和数据权威性，须对照需求与实际结果。 |
| `FE-AGT-005` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 代码相似度与截图均不足以决定复用价值，需结合真实调用链和任务优先级审查。 |
| `FE-AGT-006` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 审核独立性和授权范围需要核对实际过程，工具退出码无法判定。 |
| `FE-AGT-007` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 三项启用依据是否逐项确认、旧代码残留是否清净、数据操作是否另获授权，无法靠静态检查判定，须核对确认记录与交付包人工审查。 |
| `FE-GATE-001` | 【强制】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/handbook-validation.test.ts` | tests/unit/handbook-validation.test.ts 自动验证规则 Frontmatter 中 verification 结构的完整性、static 方法必须具备 checker 与夹具、manual-only 禁止宣称 checker、以及由事实源派生 gate-matrix.md 与规则字典的零漂移一致性；coverage 定级与 coverageSummary 表述是否忠实反映工具真实静态边界仍需人工评审。 |
| `FE-GATE-002` | 【强制】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/handbook-validation.test.ts` | tests/unit/handbook-validation.test.ts 通过独立子进程与副本篡改回归验证：降级规则为 warn、改坏关键选项、扩大 ignores 屏蔽生产路径、夹具多出意外诊断或缺失配置时，门禁均精准拦截并返回非零退出码；外部 CI 编排文件是否存在吞退出码写法仍需人工评审复核。 |
| `FE-GATE-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓未替外部 CI 核对分片完整性，命令退出状态和覆盖声明需人工对账。 |

## 人工评审要点汇总

### FE-GEN-001（正确区分空值合并（??）与逻辑或（||）避免误覆盖合法假值）

- 核对数值（如 0 页码、0 延迟、0 折扣）、布尔开关（false）与允许清空的文本字段是否误用 || 导致被默认值覆盖
- 核对使用 ?? 兜底经 parseInt/Number 解析后的数值时，是否先用 Number.isFinite() 处理了 NaN（?? 不会对 NaN 回退）
- 确认评审中未机械禁止 ||，布尔条件组合与明确要求空串回退的文案逻辑保持清晰表达
- 确认 ?? 与 || / && 组合使用时已用括号明确求值优先级

### FE-GEN-002（保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界）

- 核对布尔值、函数与领域类型命名是否直接表达业务含义与单位，避免无意义缩写（如 data2、flag、tmp）
- 核对重复出现或承载业务/协议阈值的字面量（超时毫秒数、字节上限、状态码）是否已收敛为带单位后缀的具名常量
- 核对存在多层嵌套 if/else 的函数是否可通过卫语句（早返回）或拆分子函数降低认知负担
- 核对注释是否说明“为什么这样做”与关键边界条件，而非机械翻译代码语法或残留已过时的注释

### FE-GEN-003（让判断可重复执行，把写入留给明确的操作入口）

- 连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。

### FE-GEN-004（按变化原因复用逻辑，避免无意义包装）

- 仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。

### FE-GEN-005（关键前置条件缺失时停止操作并区分原因）

- 依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。

### FE-HTML-001（普通业务表单中的按钮必须明确声明操作类型）

- 核查 <form> 内部以及通过 form 属性关联到表单的全部 <button> 是否显式声明了 type="submit"、type="button" 或 type="reset"
- 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
- 核对动态渲染组件是否可能被复用在父级 <form> 内，若存在该可能则显式声明 type="button"

### FE-HTML-002（交互控件优先使用原生语义标签，并给出可编程名称、角色与真实状态）

- 核查模板与 JSX 中是否存在绑定 click 事件的 <div>、<span> 或 <p> 伪按钮，改为原生 <button type="button|submit"> 或 <a href>
- 核查每个需用户输入的 <input>、<select>、<textarea> 是否有可编程名称、优先关联 <label>（for/id 一一对应且同一树中 id 唯一，或显式包裹），未仅用 placeholder 充当标签；type=hidden 不标注，submit/button/reset/image 不加 label、名称来自 value/alt
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）
- 核查页面跳转与页内动作语义是否清晰分离（带目标 URL 的导航用 <a href>，页内操作用 <button>）
- 核查有可见文字的控件可访问名称是否包含可见文字且以其开头（Label in Name），重复行名称是否补充对象，装饰图标是否 aria-hidden 不重复朗读
- 核查选中、展开、无效等状态是否以原生属性或 ARIA 状态真实暴露，而非只改样式类名

### FE-HTML-003（按内容层次组织标题，让页面可以按结构阅读）

- 只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。

### FE-HTML-004（按图片用途和媒体内容提供等价信息）

- 关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。

### FE-HTML-005（把行导航与独立操作分开，区分事件传播和默认行为）

- 检查动作标识和所属行。点击文字、图标或用键盘激活时，只有目标按钮切换一次，焦点离开后仍能辨认状态。

### FE-HTML-006（让鼠标、回车和外部提交按钮共用表单入口）

- 空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。

### FE-CSS-001（避免无意义的重复普通属性声明）

- 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
- 核对自定义属性（--*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
- 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）

### FE-CSS-002（禁止简写属性覆盖同块长写属性）

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖

### FE-CSS-003（使用语义化 CSS 自定义属性与受控样式作用域）

- 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
- 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类），未向全局元素选择器（如 div、span、button）随意注入破坏性样式

### FE-CSS-004（按内容选择 Flex 或 Grid，先验证最长的那一行）

- 并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。

### FE-CSS-005（先找浮层的层叠上下文和裁剪祖先）

- 在首行和末行打开浮层，滚动并缩放。浮层应重新对准目标或按设计关闭。检查可见项能否点击，关闭后焦点是否回到调用点。

### FE-CSS-006（让交互状态在换肤、触控和减少动效时仍可辨认）

- 在深浅主题下先核对按钮同时获得焦点和选中状态的样子，再禁用，核对焦点去向和选中边框是否还在。关闭动画后仅用键盘重做流程，核对焦点与真实动作次数。

### FE-CSS-007（移动端按视口变化与安全区域布置底部操作）

- 在横竖屏分别聚焦最后一项，呼出键盘并触发两行错误，再收起工具栏。确认能看到错误、改值并提交，且底部没有重复留白。

### FE-CSS-008（用级联层管理层叠顺序，避免滥用 !important 与深层选择器）

- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
- 核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定
- 核查 @layer 顺序是否与预期层叠一致，未把层名当作选择器命名空间

### FE-JS-001（防止 finally 中的控制流覆盖既有执行结果）

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

### FE-JS-002（禁止静默吞错，捕获的异常必须重抛、进入可观测错误态或受控上报）

- 核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径

### FE-JS-003（明确闭包读取的时点和共享对象的修改权）

- 给第二行更小的排序值，生成回调后把它的数量由 2 改为 5。第一个回调仍应返回该行和 2，原数组顺序保持不变。

### FE-JS-004（限制同时启动的任务数，别先全部启动再分组等待）

- 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。

### FE-JS-005（按约定精度处理金额，守住安全整数边界）

- 检查 29 分乘 3 得到 87 分，最大安全整数乘 2 被拒绝。让相邻大编号往返一次，确认字符串逐位一致。

### FE-JS-006（区分日历日期、时间点和带时区的业务时间）

- 让客户端时区分别为 UTC 和洛杉矶，生日始终为 1 月 1 日，示例的上海业务日也应是 2026 年 1 月 1 日。

### FE-JS-007（由使用方启动和释放模块资源）

- 无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。

### FE-JS-008（默认使用严格相等，判空只对普通业务值用 == null）

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较

### FE-JS-009（按业务语义选择 Promise 并发组合并显式处理每项拒绝）

- 核对并发任务选用 Promise.all（全部成功才采用结果，不能回滚）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误

### FE-TS-001（明确处理 Promise 的执行结果和拒绝）

- 核对 .catch(() => {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
- 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
- 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析
- 核查 lint 放行形态：.then(a, b) / .catch(h) 的处理器自身抛错、async DOM 事件监听器、React/Vue 样板中的悬空 Promise，确认下游拒绝有人接

### FE-TS-002（未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查）

- 核查显式 any 与未经运行期校验的双重断言（checker 已拦，豁免须登记）
- 核查 JSON.parse、postMessage、localStorage、URL 参数与 catch 边界是否以 unknown 进入并收窄
- 核查类型谓词（value is T）内部是否逐项校验必填字段，未靠 truthy 放行畸形对象
- 核查互斥业务状态（加载中/成功/失败、不同事件类型）是否采用带字面量判别字段的可辨识联合并配合 never 穷尽检查

### FE-TS-003（用真实工程检查空值，断言必须有可核对的前提）

- 用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

### FE-TS-004（用可选属性表达更新意图，区分省略、清空和赋值）

- 分别保持原值、恢复模板、清空、输入新文案。核对发送对象依次缺少 note、含 null、含空串、含新文本，刷新后仍保留各自效果。

### FE-TS-005（让泛型表达调用者需要的类型关系）

- 用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。

### FE-CMP-001（坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本）

- 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
- 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
- 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式
- 核查派生计算函数是否保持纯净无副作用，避免在 getter 或派生计算中修改源状态或发起请求

### FE-CMP-002（保持组件单一职责与单向数据流契约）

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象

### FE-CMP-003（让列表状态跟随业务对象，拒绝按行号提交）

- 在 A、B 中选 B 并填写草稿，倒序后检查草稿和选中仍属于 B。筛掉 B 后批量目标为空、选中集合默认保留，恢复筛选后自动复选；详情是否保留另见 FE-CMP-001。

### FE-CMP-004（区分受控值、初始值和带版本的编辑草稿）

- 编辑甲的版本 3 并输入新名称，再推送版本 4。检查名称和基准版本 3 都保留，同时提示冲突。未修改的对照组应显示版本 4。

### FE-CMP-005（缓存键覆盖结果依赖，写入后按影响范围刷新）

- 相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

### FE-CMP-006（乐观更新要能撤回自己的改动，保留未知结果）

- 让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。

### FE-CMP-007（乐观更新的回滚与冲突须显式呈现并由用户抉择）

- 甲乙同改一字段，乙先保存成功，甲保存收到冲突后能看到自己的值与乙的值，并能分别选择保留哪一版
- 乐观值被拒绝回滚时，用户在等待期间新输入的内容与焦点不丢失
- 仅用键盘与读屏走一遍回滚与冲突提示，确认不靠颜色也能感知发生了什么
- 核对冲突弹窗打开时焦点移入、关闭后还焦到触发处，关掉后仍有常驻入口可重新进入抉择；aria-live 区域在播报前已存在于 DOM

### FE-REACT-001（保持 React 组件与自定义 Hook 渲染纯度）

- 核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值
- 核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用
- 核对渲染期间是否调用 Date.now()/Math.random() 等非确定输入决定输出（幂等要求），此类值应由 props 传入或在事件/Effect 中取得
- 核对是否在渲染期间读取或写入 ref.current 作为界面输出依据，导致并发中断重启或 StrictMode 双重渲染时输出不一致
- 核对开发环境下开启 <StrictMode> 时，同一批输入渲染两次是否得到完全一致的界面输出与状态

### FE-REACT-002（遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外）

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，外层具备 <Suspense>（Promise 可能拒绝时另有 Error Boundary），且 use() 未被包在 try/catch/finally 中
- 核对不调用任何 Hook 的普通工具函数是否避免了误用 use 前缀命名，以免误导静态检查器与协作者

### FE-REACT-003（仅在同步外部系统时使用 useEffect，不用它替代派生计算或事件响应）

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树

### FE-REACT-004（用组件类型和同级 key 界定 React 草稿的寿命）

- 行组件是否在父组件外定义，键是否在显示顺序变化时保持稳定？
- 草稿随行消失、上提还是用 Activity 保留，约定是否写明？过滤掉再恢复时按约定清空还是找回？

### FE-REACT-005（React 受控输入同步回写，耗时结果单独更新）

- 状态拥有者是否在输入事件内更新？是否从接口默认值覆盖了用户已改动的字段？

### FE-REACT-006（为慢组件使用 memo 前核对重新渲染的原因）

- 比较函数放过权限、回调、币种或地区变化时，渲染和点击结果还正确吗？

### FE-REACT-007（useEffect 必须声明完整依赖并返回对称清理函数）

- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值（抽为 useEffectEvent 的非响应式逻辑除外，且 Effect Event 本身不得列入依赖），严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
- 核对监听、定时器、第三方实例与异步请求类 Effect 是否均返回对称清理函数（含 AbortController 或局部 ignore 过期保护标志）
- 核对在 React StrictMode 下挂载 -> 清理 -> 重挂载循环中，不会出现重复监听器、泄露定时器或过期响应覆盖新状态

### FE-VUE-001（保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约）

- 核对所有 computed() getter 内部是否仅做纯计算，无异步请求、DOM 操作、其他 ref/reactive 写入，也无 .sort()/.reverse()/.splice() 等原地变更
- 核对子组件是否修改了 props 的顶层字段或嵌套对象/数组字段（含 v-model 直接绑定到 props.xxx 属性的隐蔽违规）
- 核对所有子向父通信是否通过显式类型化 defineEmits<{ ... }>()（或受控表单场景下的 defineModel()）声明，无未声明事件名
- 核对可写 computed（含 get/set）是否仅修改其明确归属的源状态，不存在跨模块隐蔽联动写入

### FE-VUE-002（在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点）

- 核对侦听器创建时的归属。组件卸载后再改变共享输入，确认没有新请求，已有请求的迟到结果也不能再提交。
- 核对 Vue 3.5+ 模块中调用 onWatcherCleanup() 是否位于侦听器回调函数体的第一个 await 之前（同步阶段），未在异步恢复后或嵌套微任务中调用
- 核对需兼容 Vue 3.0-3.4 的公共包或组件是否位于独立模块且仅使用回调参数 onCleanup，未静态导入 Vue 3.5 专属 API onWatcherCleanup
- 核对异步请求类侦听器是否在 fetch 之后与 res.json() 之后等全部异步提交点均检查 active 失效标志，且对 unknown 载荷执行运行期结构及 ID 匹配校验，未使用 unchecked as 断言
- 核对 catch、finally、目标置空及组件/effectScope 销毁分支均能正确清理资源、避免过期错误覆盖新视图或提前关闭新加载态

### FE-VUE-003（为 Vue 的整组行节点设置键，按行传递变化的属性）

- 一个记录对应几个兄弟节点？用户编辑的值和展开按钮能否跟着记录一起移动？

### FE-VUE-004（Vue 命名模型由父级初始化，保持回填、清空与提交一致）

- 首次不编辑直接提交与清空后提交的父级值分别是什么？

### FE-VUE-005（在 KeepAlive 停用时暂停仅属于可见页的工作）

- 重新激活会不会叠加监听，停用期间的结果能否在恢复后误写？

### FE-ANG-001（使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态）

- 核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法
- 核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象
- 核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数
- 核对共享服务中的可写 signal 是否通过 .asReadonly() 对外暴露只读视图，写操作收敛在不可变更新方法中

### FE-ANG-002（通过依赖注入与 DestroyRef 管理订阅与资源释放）

- 核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅
- 核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放

### FE-ANG-003（Angular 的 @for 按行身份跟踪，显式处理编辑器重置）

- 草稿行保存后是否换了键？复制行能否得到独立的行标识？
- 父级以同 lineKey 换新对象（服务端回填、列表重构）时，编辑中的草稿与校验是否被误重置？$index 例外是否只用于固定集合？

### FE-ANG-004（Angular 控件用 model 回传值，确认动作单独发出）

- 一次增减是否引起重复请求？父级程序化重置是否也误发了确认操作？

### FE-ANG-005（Angular 查询流切换到最新请求，单次失败后仍可继续）

- 输入清空能否立刻解除旧订阅？一次 HTTP 失败后同一输入框还能继续查吗？

### FE-ANG-006（Angular 工程必须开启严格模板类型检查）

- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭

### FE-SVELTE-001（在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $:）

- 核对所有新建及已迁移 Svelte 5 组件是否统一使用 $props()、$state 与 $derived/$derived.by，未与 export let、$: 或 $$props 混用
- 核对每个 $derived 与 $derived.by 回调是否纯净无副作用，无修改外部 $state、无网络请求、无 DOM 变更，也未原地排序源数组
- 核对大体积只读或整体替换型数据结构（如大列表、不可变表格快照）是否按需使用 $state.raw 避免不必要的深层代理开销
- 核对存量 Svelte 4 迁移 PR 是否做到单组件完整迁移，不存在半迁移状态或遗留失效 $: 块

### FE-SVELTE-002（仅在同步外部副作用时使用 $effect 并返回清理函数）

- 核对所有 $effect 是否确实在同步外部系统，不存在“在 $effect 中读取状态 A 再写入可由 $derived 直接计算的状态 B”的反模式
- 核对每个创建监听器、定时器、Observer、第三方实例或发起请求的 $effect 是否均返回对称清理函数（teardown）
- 核对异步请求型 $effect 是否在同步主体顶部读取了所有依赖 Rune（未把首次读取藏在 await 或 setTimeout 之后导致依赖丢失）
- 核对异步 $effect 的清理函数是否同时执行 controller.abort() 与局部失效标记置位，保护数据与加载态不被过期响应覆盖

### FE-SVELTE-003（Svelte 用带键 each 保留行实例，用 key 块限定重建区域）

- 预览目标改变时，哪些组件应释放资源？哪些输入必须保留？

### FE-SVELTE-004（只给允许父子同步编辑的 Svelte 属性声明 $bindable）

- 上层绑定的是草稿字段还是已保存记录？取消后谁负责恢复？

### FE-SVELTE-005（大批只读数据可用 $state.raw 并整体替换）

- 是否仍有代码依赖原地 push 或深层字段赋值自动刷新界面？

### FE-SSR-001（严格隔离服务端请求上下文与模块可变状态，并核查下发浏览器的数据边界）

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或无隔离缓存；公共缓存须逐项核对上限、TTL 与键不含用户维度
- 核对并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰，且下发载荷不含未授权或客户端不需要的字段

### FE-SSR-002（Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点）

- 核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS
- 核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component
- 核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数
- 核对含数据库连接、私有密钥或鉴权逻辑的纯服务端辅助模块是否引入 import 'server-only' 防止被客户端组件误导入

### FE-SSR-003（Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求）

- 核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求
- 独立结果是否按所有影响结果的公开参数分键？单列表使用固定键时，是否监听全部相关参数并刷新，拒绝迟到结果？
- 从另一条路由进入预渲染页时，固定键是否只复用匹配当前查询的首次载荷？分别改页码和筛选，核对每次新请求、最终结果和失败重试。
- 同键调用是否确实要共享状态，处理器和处理选项是否一致？并排打开两项后，只刷新其中一项验证隔离。
- 使用处理器第二参 signal 和 timeout 的 useAsyncData 示例要求 Nuxt 4.2.0 起。两端是否支持 AbortSignal.timeout，旧版请求层能否取消并限制等待时间？
- 核对按钮点击和提交回调是否复用请求层或触发既有读取实例，避免临时创建 useFetch / useAsyncData 实例。
- 核对接口是否先在服务端完成字段授权，再由处理器或 pick、transform 裁剪展示字段。检查切换路由时不能显示上一个目标。

### FE-SSR-004（SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态）

- 核对 src/lib/*.svelte.ts、*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据
- 核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象
- 核对通过 setContext 注入的页面状态在同路由复用（如 URL 查询参数或 viewer 变化）时是否通过响应式 getter 或显式重置策略跟随新 data 更新，避免 state_referenced_locally 导致旧数据残留

### FE-SSR-005（区分请求内复用、共享缓存与浏览器保留的个性化页面）

- 同一路径在第二个会话访问时，首次 HTML、水合状态、预取和导航响应会分别命中哪份缓存？
- 双会话交错访问（先 A 后 B、再交换顺序）时，响应头、CDN/代理命中记录与 HTML 中是否出现对方专属标记？
- 退出后换人登录、浏览器后退、放行退出前在途的旧响应时，旧身份标记是否仍不出现？
- 每层缓存的键是否包含身份维度（或已声明 private/no-store），Vary 是否覆盖 Cookie/Authorization 等实际区分维度？
- 框架数据缓存、预渲染输出与浏览器路由/预取缓存分别由什么机制失效，权限收回时是否已触发？

### FE-SSR-006（Next.js 页面按异步参数解析导航目标，加载期间保留退路）

- 重复、空、非法和过大页码是否在直接访问和站内导航中使用同一策略？

### FE-SSR-007（写入确认后按数据依赖刷新列表、详情与汇总）

- 哪些路由或异步键展示同一笔写入？写已确认但读回失败时，恢复入口会不会重复写入？

### FE-SSR-008（SSR 首屏与客户端首次水合输出必须确定性一致）

- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配
- 核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告

### FE-API-001（使用外部响应数据前验证 HTTP 结果及数据契约）

- 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
- 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
- 确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验
- 确认源文档校验与生成器同步执行“trim 后至少 N 个非空白 Unicode 码点”等额外业务约束，不会产出客户端拒绝加载的派生 JSON
- 核对状态通过后、读取前是否校验 Content-Type。用合法字节配错类型或缺头，确认拒绝展示，修复后能绕过错误缓存重试。
- 确认接口契约允许无响应体（如 204/205）时不会无条件解析 JSON，而要求 JSON 的接口显式拒绝 204/205/304

### FE-API-002（非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试）

- 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
- 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
- 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试
- 核查使用 Idempotency-Key 时是否以明确服务端幂等契约（而非仅凭存在请求头）作为重试前提，且同一意图复用同键、修改内容/新意图更换新键，重试不顺延首次登记的过期时间、过期后同键不得再发

### FE-API-003（让筛选、排序与翻页共用同一查询条件）

- 切换条件后的第一个请求是否仍携带旧游标？
- 空页有下一页标记时，用户能否继续？

### FE-API-004（往返保留标识、金额、枚举和空值的业务含义）

- 是否在 JSON 解析之前就约定长 ID 的无损编码？
- 未修改、主动清空、合法零值和未知枚举能否分别识别？

### FE-API-005（区分认证失效与权限拒绝，阻止跨身份重放）

- 刷新失败后排队请求是否全部结束等待？
- 旧身份的响应能否覆盖新身份或将旧写入带给新用户？

### FE-API-006（批量写入逐项核对，单独恢复失败项）

- 重复、无关、缺少的条目能否引发对账提示？
- 恢复请求是否错误地包含成功或结果未确认项？

### FE-API-007（上传按文件跟踪，区分传输、处理与可用）

- 同名文件并行或取消重传时，旧响应是否串到新行？
- 业务保存是否只关联满足契约的文件标识？

### FE-API-008（交付下载前核对响应，移除入口时回收对象 URL）

- 文件流、错误页与告知用户的状态是否一致？
- 预览、下载共享同一地址时，是否确认最后一个消费者已释放？

### FE-API-009（离线写操作先入持久队列，重连后逐项对账再清队）

- 断网录入后杀掉页面重开，队列条目仍在且状态为待同步，界面没有宣称已保存
- 服务端已落库但回执丢失时重连，靠操作标识对账确认已生效，不产生第二条记录
- 队列中途登录过期或切换账号，发送暂停且不以新身份重放旧条目
- 制造版本冲突、连续暂时性失败与多标签页同时冲刷：冲突转冲突态不覆盖、重试有上限与退避、同一条目不被两个页面同时发出

### FE-ASYNC-001（过期异步结果不得覆盖当前有效状态）

- 确认状态更新前同时核对请求序号或等效的独立代次令牌，而非仅比较实体 ID（防止 A -> B -> A 连续切换时早期 A 冒充新 A）
- 确认 catch 与 finally 分支同样受当前请求代次守卫，避免旧请求失败覆盖新成功结果或错误关闭新请求的加载态
- 确认用户清空选择、关闭面板或切换路由时使旧令牌失效并取消在途请求，阻断迟到响应回填

### FE-A11Y-001（核心交互支持键盘及可见焦点）

- 确认弹窗具备可访问名称、合理初始焦点、双向 Tab 与键盘关闭路径，触发项被移除后仍能继续操作
- 核查是否优先使用原生 <button>、<a href>、<input>、<select>，未用无键盘支持的 <div onClick> 替代按钮
- 核查 CSS 未无条件写 outline: none 导致键盘焦点消失（若隐藏默认轮廓，须通过 :focus-visible 提供明确替代指示）
- 核查动态按钮消失或隐藏后（如重试成功、关联规则切换、清除当前选择）焦点未落入 document.body，且用户主动移开焦点后异步完成不会抢回焦点

### FE-A11Y-002（已显示的重要状态消息必须能够被辅助技术识别）

- 确认状态消息容器在页面初始化时已挂载稳定 DOM 节点，而非每次报错才临时连带 live 属性一起插入后又立刻销毁
- 确认普通结果计数/加载提示使用礼貌播报（role='status' 或 aria-live='polite'），阻断性错误使用 role='alert'，避免滥用 assertive 打断用户
- 确认没有在同一个文本更新上嵌套多层 live region 造成重复播报，且未通过强行 focus() 制造状态提示

### FE-A11Y-003（核心页面在 320px 宽度下应支持无二维滚动的响应式重排）

- 核查核心页面在 320px 窄屏及桌面 400% 缩放下是否存在整页横向滚动条、内容被 overflow: hidden 裁剪或操作按钮超出可视区域
- 核查弹性/网格容器是否配合 min-width: 0、minmax(0, 1fr)、overflow-wrap: anywhere 以及代码块/数据表局部 overflow-x: auto，避免长词或宽元素撑破整页
- 核查未在 viewport 元标签禁用用户缩放（user-scalable=no / maximum-scale=1），且极窄屏下长 URL、规则编号或连续无空格标识符配置了 overflow-wrap: anywhere 或合理的截断/滚动策略

### FE-A11Y-004（按任务选择菜单、下拉选择或可编辑组合框）

- 按 Escape 会触发不应提交的业务值吗？
- 活动建议被新结果替换时辅助技术是否仍指向已移除的 ID？

### FE-A11Y-005（选项卡分开处理键盘焦点、激活与内容加载）

- 焦点移到未选项或离开整组后，能否不靠颜色判断当前项？
- 向右移动焦点时是否误提交或反复发起昂贵请求？
- 已隐藏面板的控件是否仍在键盘顺序中？

### FE-A11Y-006（状态不只靠颜色区分，对比度在不同主题下都可辨）

- 去掉颜色后能否区分选中、无效与正常？

### FE-A11Y-007（让触控目标可命中，软键盘出现后仍能完成任务）

- 软键盘出现后，当前错误与下一步操作还能滚动到吗？
- 不用拖动能否完成同一业务变化？

### FE-A11Y-008（按背景是否可操作决定抽屉焦点与关闭行为）

- 视觉收起后是否还有隐藏的可聚焦项？
- 切换布局时是否残留遮罩、背景锁或重复控件？

### FE-A11Y-009（尊重减少动效偏好，非必要动画应可降级）

- 核查所有 CSS transition、@keyframes、scroll-behavior: smooth 及 JS 驱动动画是否在 prefers-reduced-motion: reduce 下降级

### FE-UX-001（可恢复错误应尽量保留必要上下文并提供恢复入口）

- 确认请求失败不会清空用户已输入的搜索关键词、筛选条件或表单草稿
- 确认空结果文案与请求失败文案、恢复动作明确分离（空结果提供清空/放宽条件，失败提供重试）
- 确认不可重试或涉及凭据/敏感字段的场景未盲目保留敏感值或暴露危险重试按钮

### FE-UX-002（业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护）

- 核查每个输入控件是否均关联显式 <label for>（或等效可访问名称），校验失败时是否设置 aria-invalid="true" 并通过 aria-describedby 指向具体错误文案节点
- 核查校验错误是否明确指出错在哪一字段以及如何修正，未仅靠边框变红或笼统提示“参数错误”，且失败后未清空用户已填的非敏感内容
- 核查提交触发后是否立即进入受控提交态（给出可见与可编程状态反馈、拦截双击与回车连按重复提交、无论成功或失败均在 finally 释放提交锁）
- 核查表单是否能够承接并回显服务端返回的字段级与表单级错误，且非幂等写表单已协同服务端幂等防重机制

### FE-UX-003（让页面层级和操作名称服务当前任务）

- 隐藏装饰后，用户能否说清当前对象和操作后果？
- 不同作用域中同名的保存操作是否可区分？

### FE-UX-004（按草稿是否真正变化处理取消和离开）

- 改回原值还会重复提醒吗？
- 保存进行中继续编辑，旧回执会把新修改标成已保存吗？

### FE-UX-005（让表格选中项跟随业务记录，明确批量操作范围）

- 筛选、翻页或权限改变后，用户能否看清实际影响范围？
- 批量执行请求中的标识是否与确认时的清单一致？

### FE-UX-006（按后果设计确认、撤销和最终反馈）

- 操作对象在确认期间改变后能否被误操作？
- 超时或撤销被拒后，原状态和正确恢复入口是否可见？

### FE-UX-007（让翻译、方向与主题变化保留操作含义）

- 双向文本中的编号、负号和标点是否仍对应正确对象？
- 主题或语言改变时草稿、焦点与已选项是否保留？

### FE-UX-008（按当前任务区分等待、空结果、失败和完成）

- 尚未查询和查询为空是否被混为一谈？
- 任务受理、已完成与可交付是否各有准确提示和入口？

### FE-UX-009（返回列表时恢复滚动位置，新导航回到顶部）

- 列表滚到中段进详情再后退，是否回到离开时的位置且不闪跳；前进到新页面是否回顶部或锚点。
- 筛选条件变化后是否回到顶部，旧位置没有被套到新结果上。
- 数据异步加载时恢复是否等内容高度足够，没有被钳制到顶部后停在那里。

### FE-PERF-001（依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强）

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码有没有靠 User-Agent 字符串猜浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

### FE-PERF-002（使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化）

- 核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应
- 核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动
- 核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈

### FE-PERF-003（长生命周期事件监听器、定时器、Observer、对象 URL 与在途请求必须在卸载或作用域结束时对称释放）

- 核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听
- 核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑
- 核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM
- 核查重复挂载或往返切换路由（含开发期严格模式二次执行）不会叠加产生多份重复监听器与重复轮询定时器
- 核查对象 URL 是否指定了最后一个消费者，预览替换/清空/销毁时在解除引用后才 revokeObjectURL

### FE-PERF-004（让首屏关键资源尽早被发现，延后屏外开销）

- 记录首屏元素、设备和请求瀑布，核对 LCP 资源发现时间与优先级，对照资源失败时的可读性。
- 核对字体预加载的 crossorigin 是否匹配实际请求、type（如写）是否与实际格式一致，替换前后布局是否跳动。
- 核对脚本 defer/async/module 选择与同意策略、初始化顺序是否一致，非首屏脚本是否已推迟。

### FE-PERF-005（把输入延迟追到长任务、列表渲染或模块加载）

- 复核样本规模、冷暖缓存、焦点是否随回收行丢失及过期提交次数。

### FE-PERF-006（把长任务切成小片并让出主线程，yield 方式按浏览器可用性选）

- 在无 scheduler.yield 的浏览器（或手动关掉探测分支）上跑同一交互，确认回退路径不报错且仍能让出；requestIdleCallback 同样先探测再回退，确认无此 API 时不抛错
- 录制性能时间线，确认最长任务被切开、输入能在片间得到处理，且总时长没有因切片过细明显变长
- 切片途中切换查询或离开页面，确认过期结果不提交、未处理拒绝不出现

### FE-SEC-001（不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点）

- 检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml/Url/ResourceUrl/Script/Style 调用点；Angular 模板与信任绕过调用须人工评审
- 核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本
- 核查所有动态绑定至 <a href>、<img src> 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）
- 核查确需渲染富文本的豁免模块是否统一经过持续维护的 DOM 级白名单净化器，未手写正则黑名单替换过滤 HTML
- 消费项目须锁定 DOMPurify 与 SSR DOM 依赖，并在浏览器/真实 DOM 测试中执行正文的 sanitizer 回归样本；覆盖事件属性、javascript:、userinfo、协议相对地址、反斜杠、回环 HTTP 地址、站内路径与 mailto:，确认危险链接剔除且允许链接/标签保留

### FE-SEC-002（严禁在前端产物与公开环境变量中内嵌密钥，私有凭据只留服务端）

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口

### FE-SEC-003（把登录回跳和跳转参数限制在获准目标内）

- 核对允许集登记：协议、完整源（含端口）、路径模板、参数名与值域、fragment 策略逐项有登记，未登记即拒绝
- 用绕过样本复测：协议相对地址、反斜杠、控制字符/空白、userinfo、非默认端口、双重编码、编码穿越、javascript:/data:、嵌套跳转参数与中间转发页均被拒绝且不进入历史
- 确认解析后按通过字段重构目的地（不透传原始字符串），登录后按新身份重新鉴权，书签例外与登录回跳分开表述并显式显示站外目的地

### FE-SEC-004（区分登录凭据、跨站写入防护与资源授权）

- 逐项核对 Cookie 属性：Secure、HttpOnly、SameSite 取值判据、__Host- 前缀条件、Path/Domain 最小作用范围、过期与登录/提权轮换、注销服务端失效
- 核对 CSRF 最低组合：令牌绑定会话并在每个状态改变请求校验，Origin/Referer/Fetch Metadata 缺失或不符时对 Cookie 鉴权写请求 fail closed，GET 不改状态
- 核对 CORS：精确受信源、无通配符携凭据、Vary: Origin、预检不等于授权；拒绝分支零业务副作用，证据中去掉真实凭据

### FE-SEC-005（对文件接收、读取和预览分别设防）

- 核对服务端校验清单：实际格式（魔数/解析解码）、大小与解压上限、恶意文件扫描与隔离、文件名路径穿越、随机存储键与 Web 根外存放
- 核对响应头与沙箱形态：服务端定 Content-Type、nosniff、原件 Content-Disposition、预览 CSP sandbox 与 iframe sandbox 属性、隔离源无应用 Cookie
- 检查原件/缩略图/预览分别重新授权，短期地址绑定主体/租户/版本/用途且可撤销，日志不记完整地址，对象 URL 按 FE-PERF-003 回收

### FE-SEC-006（为第三方脚本限定权限、数据和退出路径）

- 查明谁能改脚本、隔离形态（同页/跨源沙箱/最小字段转发）与 CSP script-src 配置
- 复测拒绝与撤回：停采、清队列与监听器、必要时刷新后才算撤回生效，授权带时效

### FE-SEC-007（先以报告模式演练 CSP，再分阶段切换到强制模式）

- 用 curl 或浏览器网络面板核对每个 HTML 响应同时带 Reporting-Endpoints 与报告模式头，且端点为 HTTPS、能收到测试违规报告
- 抽查违规报告的分类记录：自有漏配已修代码或补最小来源，扩展噪声未被写进策略白名单
- 切换强制后复测登录、支付/提交、第三方组件等关键链路，并演练一次回退到报告模式或上一版强制策略

### FE-SEC-008（外部链接新窗口打开应显式声明 rel="noopener noreferrer"）

- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）

### FE-SEC-009（前端日志、错误上报与诊断输出严禁输出凭据原文）

- 核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数

### FE-ENG-001（锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装）

- 核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 >= 误放行不受支持的奇数或非 LTS 主版本
- 核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存
- 核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps
- 核对 .npmrc 未写 legacy-peer-deps=true 一类静默开启强装的配置，engines.npm（及等效约束）带主版本上限，engines.node 范围不是 *、含 >= 的并集或已 EOL 主版本（检查器查不到这些形态）
- 核对包管理器版本锁定方式与所选工具匹配：pnpm/yarn 经 Corepack 按 packageManager 取用，npm 靠锁定 Node 版本并校验 npm --version，未误用 corepack enable 锁 npm
- 核对新增或升级依赖后同步提交锁文件变更，且在干净环境执行锁文件安装时零 peerDependencies 冲突告警或报错
- 核对 Angular 22.x 工程的 package.json engines 与开发依赖是否符合官方兼容矩阵（Node ^22.22.3 || ^24.15.0 || ^26.0.0，TypeScript >=6.0.0 <6.1.0，RxJS ^6.5.3 || ^7.4.0）；其他框架查各自官方矩阵

### FE-ENG-002（明确构建编译目标、运行时能力与实测范围）

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对新增第三方依赖已按主条 FE-ENG-003 完成评估留痕（本条不重复核查其细项）

### FE-ENG-003（按实际安装边界评估依赖和升级）

- 核对必要性：现有平台能力/已装包为何不够，候选的官方来源与可替代性
- 核对许可与分发：许可证类型、传递依赖许可、随产物交付的代码/图标/字体义务
- 核对维护与安全：维护活跃度、安全公告响应、安装脚本、运行时与同伴依赖
- 核对影响与退出：传递依赖深度、增量包体、锁文件 diff 逐项解释、可恢复的已知可用组合
- 核对框架导入别名：SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的

### FE-ENG-004（从最终部署清单核对环境值和源码映射）

- 逐项核对公开清单与私有映射清单是否按分发策略分开
- 核对私有映射与实际构建标识的对应关系
- 核对旧缓存与直接访问私有映射的结果
- 核对 sourcesContent 是否夹带未获准分发的源码

### FE-ARCH-001（明确领域模块边界、单向依赖与稳定公共导出入口）

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -> 业务领域层 -> 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -> B -> A）；纯 import type 双向循环须标明且无值导入混入，共享数据模型与常量已下沉至独立的公共契约模块
- 核对公共入口优先采用显式具名导出且无意外顶层副作用，避免无节制 export * 暴露内部辅助实现或破坏 Tree-Shaking

### FE-ARCH-002（按真实依赖与复用边界选择仓型隔离策略并优先渐进演进）

- 核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本
- 核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树
- 核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写

### FE-ARCH-003（把地址、请求和页面状态的裁决分开）

- 画出地址/请求/页面状态各自的裁决方
- 复测直接打开与刷新后状态一致
- 复测后退恢复不触发重置写回
- 复测旧请求失效、不覆盖当前结果

### FE-ARCH-004（以消费者行为约束设计系统的变更）

- 全量盘点消费者，含依赖默认值的调用方
- 对照常规与异常入口验证焦点落点与还焦
- 验证可访问名称与状态语义在各入口一致

### FE-TEST-001（使用可控 Promise 构造稳定的异步时序测试）

- 确认异步竞态测试将可控 Promise 真正接入了数据加载器并驱动生产控制器，而非声明未连接的孤立变量
- 确认测试记录并断言了真实的请求发出顺序与响应完成顺序，并在旧请求完全结算后再断言最终状态
- 确认在浏览器层通过 Playwright 路由拦截验证时，不把测试代码自身异常吞掉伪装为客户端取消

### FE-TEST-002（自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界）

- 核对测试断言聚焦用户可见文本、ARIA 角色、焦点落点、真实状态流转或真实数据契约，未紧耦合于私有内部字段或仅靠静态截图判定通过
- 核对每个测试用例独立初始化并回收全部副作用（临时目录、全局状态、监听器与拦截器），单跑、乱序或重复执行均稳定通过
- 核对真实浏览器 E2E 核心主流程走真实渲染与真实 HTTP 链路，使用 page.route() 或测试替身的故障注入用例已明确标注边界，未将 Mock 绿灯宣称为真实外部服务已联通
- 核对 Playwright 路由拦截回调未用宽泛 catch {} 吞掉夹具缺失、JSON 解析错误或载荷构造异常（仅当实际观测到客户端 requestfailed 且包含 ERR_ABORTED 证据时才视为客户端取消）

### FE-TEST-003（按可能出错的位置选择测试层次）

- 逐个核实每条断言能观察到哪种错误
- 补查真实设备上未覆盖的行为
- 补查辅助技术（读屏等）的验证空白并明示未验证部分

### FE-TEST-004（用独立读回验证写入和重复副作用）

- 核对数据基线与授权环境对应
- 核对独立读回结果与写入终态对应
- 核对副作用计数（如重复提交次数）与预期对应

### FE-TEST-005（分开控制页面时钟和请求完成顺序）

- 检查时钟覆盖的宿主、测试隔离及证明确实发生的事件。

### FE-TEST-006（视觉回归基线当代码一样治理：同环境生成、逐张审、禁止在 CI 里自动更新）

- 故意改一处全局样式，确认对应基线用例失败且 diff 图能看出改动位置
- 检查最近一次基线更新的评审记录：更新范围是否只含受影响用例、每张图是否有人看过
- 在与 CI 不同的操作系统上跑同一用例，确认团队清楚基线按平台区分、不会拿本地生成的图覆盖 CI 基线

### FE-AGT-001（AI 交付必须区分已验证结果和未验证行为）

- 核对原问题编号、候选、独立预期、可观察终态、受影响回归和本阶段关闭证据
- 核对适用验证范围是否按变更影响确定，列出对应实际命令与结果，且未把所有检查写成每轮必跑
- 核对是否明确区分“已通过”“未通过”“未验证”“不适用”，没有把未运行项、跳过的用例、模板占位数字或计划中能力写成通过
- 核对宣称交互已验证时是否给出具体操作步骤与可观察断言，而非只附一张静态截图
- 核对是否把 Mock/拦截结果误写为真实外部后端已联通，或把构建目标误写为多浏览器实机兼容

### FE-AGT-002（AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系）

- 核对变更未擅自更换目标仓库既有包管理器或生成第二份冲突锁文件，也未未经批准新增冗余第三方 UI 库或样式依赖
- 核对新增与修改代码匹配目标仓库实际锁定的框架主版本、TypeScript 严格配置与渲染模式（CSR / SSR / SSG），未混入其他框架惯用法或未支持的语法
- 核对界面改动优先复用了既有基础组件、请求封装与 CSS 设计变量（design tokens），未在局部硬编码平行色板、间距或另起第二套样式体系
- 核对改动严格限定在任务范围内，未顺手覆盖、回滚或格式化无关模块与他人的未提交工作区内容

### FE-AGT-003（AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案）

- 切断数据源后不得自动切换成未标注的样本，记录数据来源、验证范围和未接入部分
- 逐一验证界面上每一个可见按钮、筛选、提交、清空与关闭控件均绑定真实处理逻辑，不存在空回调、仅 console.log 或点击无反应的“死按钮”
- 核对保存/提交/删除等写操作严格等待真实请求或持久化成功后才提示成功，禁止用 setTimeout、硬编码 Toast 或静态布尔切换伪造“保存成功”
- 核对数据驱动视图完整实现加载中、正常展示、空结果、请求失败与恢复入口（重试或重置条件）五种状态，且不将请求失败混写成“暂无数据”
- 核对交互控件优先采用原生语义元素（button/a/label/input），可通过 Tab、Enter、Space 完成核心操作且焦点清晰可见；界面文案仅服务任务、状态与错误恢复，无空洞宣传语或重复装饰说明

### FE-AGT-004（逐个追踪真实动作、数据来源和完成凭据）

- 逐项比对操作承诺与实际终态
- 标出只能证明发起或受理、不能证明完成的分支

### FE-AGT-005（先查复用和影响范围，再接受生成的改动）

- 核对每处扩大范围的理由、用户授权和受影响入口的回归结果。

### FE-AGT-006（让独立审核、授权修复与复验各有依据）

- 检查初审候选能否追溯到原始证据
- 检查修复差异与初审问题逐项对应
- 检查复验记录绑定候选与环境
- 检查未验证项未被误报为已通过

### FE-AGT-007（未投用项目经逐项确认后只维护当前基线，不保留旧版兼容）

- 核对适用的产品兼容承诺、三项启用依据与交付包中的旧代码残留，另查数据操作授权

### FE-GATE-001（自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度）

- 核对门禁矩阵文档、夹具校验脚本与规则字典中的自动化映射均直接由 handbook/ 唯一事实源派生，仓库中不存在手工维护的第二套平行静态规则列表
- 核对每条启用静态检查器的规则均如实评定 full-for-scoped-condition 或 partial，未将仅覆盖局部语法/AST 模式的工具配置夸大为覆盖全部运行期或业务语义
- 核对所有 coverage 为 partial 或 manual-only 的规则均给出具体可执行的 manualReviewPoints，写清自动化漏检面及人工核查要点
- 核对工具基础预设附带启用的常规卫生规则未与正式手册映射条款混算入自动覆盖统计

### FE-GATE-002（质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪）

- 核对每条纳入自动化静态门禁的规则均配有成对正例（零诊断）与反例（精确命中预期规则键、严重级别、命中次数且零额外意外诊断）夹具
- 核对默认生产配置在真实应用源码、脚本、测试与样式路径上的有效配置（Effective Config）已真实启用目标规则、严重级别与必需选项，未被后续预设覆盖或被 ignores 静默跳过
- 核对 package.json 脚本、验证入口与 CI 流水线中不存在 || true、滥用 continue-on-error: true 或静默吞异常后以退出码 0 结束的假通过写法
- 核对修复门禁报错时未通过关闭规则、将 error 降级为 warn、扩大忽略路径或删减断言来绕过检查

### FE-GATE-003（把检查结果绑定到候选、范围和执行条件）

- 比对候选与实际产物一致
- 比对执行范围与交付声明一致
- 核对首轮失败的处置记录，未被重试掩盖
