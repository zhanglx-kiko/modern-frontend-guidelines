<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 自动化检查与人工评审映射表（v0.1.0）

本表由 `handbook/rules/` 唯一事实源自动生成，严格区分**已映射正式手册条款的检查器**与**需测试/人工兜底的覆盖边界**。工具中额外开启的基础规则见 [`docs/tooling-and-coverage.md`](../docs/tooling-and-coverage.md)，不计入正式手册条款数量。

| 规则 ID | 等级 | 检查方式 | 覆盖程度 | 实际检查器与规则键 | 夹具与测试路径 | 覆盖边界说明 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前规则尚未绑定专用静态检查器或自动化夹具；判断是否应仅针对 null/undefined 回退还是针对空字符串/布尔假值回退依赖业务语义，须通过代码评审与边界值单元测试核对。 |
| `FE-GEN-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 命名语义准确度、常量抽象是否适度以及注释是否真实解释设计意图无法通过静态 linter 可靠判定，须由代码评审结合上下文把关。 |
| `FE-HTML-001` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts` | P1 阶段未启用独立 HTML 静态检查器；Playwright 浏览器测试实际验证样板表单中的非提交按钮不会触发表单提交，其余业务模板与组件需结合人工评审把关。 |
| `FE-HTML-002` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts` | Playwright 真实 Chromium 测试（tests/e2e/rule-explorer.real.spec.ts）通过 getByLabel 断言 Rule Explorer 检索框与 &lt;label&gt; 正确关联，并从页面入口通过 Tab/Space/Enter 验证全部筛选与规则卡片原生 &lt;button&gt; 键盘可达与激活；本仓未引入独立 HTML/模板静态检查器，其他业务页面的标签语义与 id 唯一性须由人工评审把关。 |
| `FE-CSS-001` | 【强制】 | `static`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | Stylelint: `declaration-block-no-duplicate-properties` (stylelint.config.mjs) | `fixtures/lint/compliant/fe-css-001-clean-and-fallback.css`<br>`fixtures/lint/violations/fe-css-001-duplicate-same-value.css`<br>`fixtures/lint/violations/fe-css-001-duplicate-nonconsecutive.css`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/handbook-validation.test.ts` | Stylelint 18.2.0 在普通 CSS 声明块中自动拦截同值重复与非连续重复；连续不同值回退的合理性、CSS 自定义属性覆写意图以及预处理器编译后产物需人工核对。 |
| `FE-CSS-002` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | Stylelint: `declaration-block-no-shorthand-property-overrides` (stylelint.config.mjs) | `fixtures/lint/compliant/fe-css-002-no-shorthand-override.css`<br>`fixtures/lint/violations/fe-css-002-shorthand-override.css`<br>`scripts/verify-fixtures.mjs`<br>`tests/e2e/rule-explorer.real.spec.ts` | Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides（static）自动拦截同块内后写简写覆盖前写长写，已绑定正反例夹具与生产 CSS 探针；Playwright 真实 Chromium 测试（tests/e2e/rule-explorer.real.spec.ts，browser）实测 Rule Explorer 在 1280px 与 320px 视口下无整页横向溢出；跨选择器级联覆盖与其他业务页面的响应式重排须结合人工评审补充核验（manual）。 |
| `FE-CSS-003` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 样式令牌语义分层是否合理、组件作用域边界是否清晰以及 !important 是否属于极少数合法豁免无法仅靠通用 linter 判定，须通过代码评审与主题切换实测验证。 |
| `FE-JS-001` | 【强制】 | `static`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `no-unsafe-finally` (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-001-safe-finally.js`<br>`fixtures/lint/violations/fe-js-001-unsafe-finally.js`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/rule-behaviors.test.ts` | ESLint 10.17.0 的 no-unsafe-finally 自动拦截 finally 中直接 return/throw 与逃出 finally 的 break/continue（同时会保守拦截内嵌 try/catch 中的 throw），但无法静态拦截清理函数在运行期抛出的异常；须结合行为单测与人工评审确保清理逻辑自身安全。 |
| `FE-JS-002` | 【强制】 | `static`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | ESLint: `eqeqeq` (eslint.config.mjs) | `fixtures/lint/compliant/fe-js-002-strict-equality.js`<br>`fixtures/lint/violations/fe-js-002-loose-equality.js`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/doc-examples.test.ts` | 生产 ESLint 10.17.0 的 eqeqeq smart 拦截普通变量宽松比较，但不能保证豁免表达式没有转换。Chromium 回归覆盖 document.all 和装箱字符串。Promise 选型及拒绝处理仍须评审。 |
| `FE-TS-001` | 【强制】 | `static`, `type`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/no-floating-promises` (eslint.config.mjs) | `fixtures/lint/compliant/fe-ts-001-handled-promises.ts`<br>`fixtures/lint/violations/fe-ts-001-floating-promises.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/handbook-validation.test.ts` | 通过 TypeScript strict 与 typescript-eslint 8.76.0 类型感知规则 @typescript-eslint/no-floating-promises（ignoreVoid: false）拦截未处理和仅 void 丢弃的 Promise；业务异常是否合理恢复、上报或呈现给用户仍需测试与人工评审。 |
| `FE-TS-002` | 【强制】 | `static`, `type`, `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | typescript-eslint: `@typescript-eslint/no-explicit-any` (eslint.config.mjs) | `fixtures/lint/compliant/fe-ts-002-unknown-narrowing.ts`<br>`fixtures/lint/violations/fe-ts-002-explicit-any.ts`<br>`scripts/verify-fixtures.mjs`<br>`tests/unit/contracts.test.ts` | typescript-eslint 8.76.0 的 @typescript-eslint/no-explicit-any（static）拦截显式 any 注解，已绑定正反例夹具与生产配置探针；TypeScript strict（type）拦截隐式 any 并要求消费 unknown 前收窄；单元测试（tests/unit/contracts.test.ts，unit）验证外部 unknown 载荷的运行期收窄；双重断言绕过与可辨识联合建模完整性仍须人工评审（manual）。 |
| `FE-CMP-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 判断某份状态是必要的权威源状态还是可由其他状态/输入派生的冗余副本依赖领域建模语义，静态工具无法通用识别，须通过架构与代码评审及状态联动单元测试核验。 |
| `FE-CMP-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 组件职责粒度是否合理、输入输出契约是否清晰以及是否重复造轮子无法通过静态工具通用判定，须通过架构设计与代码评审结合仓库现有组件盘点把关（Vue 单文件组件中直接修改 props 的静态拦截见专项条款 FE-VUE-001）。 |
| `FE-REACT-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工与运行期行为核验；下游 React 工程可结合 React StrictMode 开发态双重渲染与代码评审识别隐蔽原地变更及渲染期副作用。 |
| `FE-REACT-002` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/rules-of-hooks` (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-002-top-level-hooks.tsx`<br>`fixtures/lint/violations/fe-react-002-conditional-hook.tsx`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | 根仓 eslint.config.mjs 已接入 eslint-plugin-react-hooks 7.1.1 的 react-hooks/rules-of-hooks（error），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；React 19 use(promise) 的缓存与 Suspense/Error Boundary 边界仍须结合浏览器样板验证与人工评审把关。 |
| `FE-REACT-003` | 【推荐】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-react-hooks: `react-hooks/exhaustive-deps` (eslint.config.mjs) | `fixtures/lint/compliant/fe-react-003-exhaustive-deps.tsx`<br>`fixtures/lint/violations/fe-react-003-missing-dep.tsx`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | 根仓 eslint.config.mjs 已启用 eslint-plugin-react-hooks 7.1.1 的 react-hooks/exhaustive-deps（warn），并绑定正反例夹具与 examples/react-next/ 生产路径内存探针；是否滥用 Effect 同步派生值及异步清理的乱序保护仍须结合浏览器验证与人工评审核验。 |
| `FE-VUE-001` | 【强制】 | `static`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | eslint-plugin-vue: `vue/no-side-effects-in-computed-properties` (eslint.config.mjs)<br>eslint-plugin-vue: `vue/no-mutating-props` (eslint.config.mjs) | `fixtures/lint/compliant/fe-vue-001-pure-computed.vue`<br>`fixtures/lint/violations/fe-vue-001-computed-side-effect.vue`<br>`fixtures/lint/compliant/fe-vue-001-emit-instead-of-mutate.vue`<br>`fixtures/lint/violations/fe-vue-001-mutating-props.vue`<br>`scripts/verify-fixtures.mjs`<br>`scripts/verify-examples.mjs` | 根仓 eslint.config.mjs 已接入 eslint-plugin-vue 10.13.0 与 vue-eslint-parser 10.5.1，启用 vue/no-side-effects-in-computed-properties 与 vue/no-mutating-props（均为 error），并绑定两对正反例 .vue 夹具及 examples/vue-nuxt/ 生产路径探针；深层嵌套对象 props 间接修改与跨函数隐蔽副作用仍须测试与人工评审兜底。 |
| `FE-VUE-002` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`scripts/verify-examples.mjs` | 本仓通过 tests/unit/doc-examples.test.ts 直接提取并运行本条两个独立正例代码块（基于锁定 Vue 3.5.47），覆盖响应体延迟、A→B、A→B→A 乱序、畸形字段载荷、目标清空与 effectScope 销毁；同时在 examples/vue-nuxt/ 样板中通过 Chromium 验证 onWatcherCleanup 清理定时器。Vue 3.0-3.4 真实旧版运行环境未实测。 |
| `FE-ANG-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为验证；静态工具难以自动识别隐蔽跨服务调用链中在 effect() 内触发的间接状态写入，须通过代码评审与组件单元测试核查。 |
| `FE-ANG-002` | 【强制】 | `type`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `scripts/verify-examples.mjs` | 根仓隔离样板 examples/angular/ 已锁定 Angular 22.3.3、TypeScript 6.0.3、angular-eslint 22.8.0 与 strictTemplates: true，并在 scripts/verify-examples.mjs 中验证 DestroyRef/takeUntilDestroyed、构建与 Chromium 行为；静态工具仍无法自动发现所有遗漏的手动 .subscribe() 清理，须结合销毁单测与人工评审兜底。 |
| `FE-SVELTE-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为核验；下游 Svelte 5 工程应开启编译器 runes 模式校验与 svelte-check，同时结合评审确认 $derived.by 内部无隐蔽状态写入或外部副作用。 |
| `FE-SVELTE-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审与行为验收；静态规则难以判断某段 $effect 逻辑是否本可由 $derived 替代，也难以自动验证 await 之后的依赖追踪盲区与过期竞态保护，须通过单测与评审兜底。 |
| `FE-SSR-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工代码评审、并发压测与真实浏览器水合核验；跨请求内存串号与时区/视口导致的水合错配无法仅靠单文件静态 linter 穷尽检测。 |
| `FE-SSR-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工评审、构建产物分析与浏览器载荷核验；下游 Next.js 16 App Router 工程需结合构建检查、server-only 守卫与 RSC Payload 审计共同验证。 |
| `FE-SSR-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 当前手册基线将本条登记为人工评审与真实浏览器网络核验；下游 Nuxt 4 工程须通过浏览器 Network 抓包/Playwright 请求计数断言确认首屏水合不重复请求同一接口。 |
| `FE-SSR-004` | 【强制】 | `type`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`scripts/verify-examples.mjs` | 本仓一方面在隔离样板 examples/svelte-kit/（Svelte 5.61.1 + SvelteKit 3.5.2）中通过 svelte-check、eslint-plugin-svelte、构建与并发 SSR/Chromium 验收；另一方面通过 tests/unit/doc-examples.test.ts 直接提取本条正例三段源码在锁定 @sveltejs/kit@3.5.2 最小工程中执行真实 svelte-check（零告警）与 vite build。深层工具文件隐蔽模块写入仍须代码评审兜底。 |
| `FE-API-001` | 【强制】 | `type`, `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/contracts.test.ts`<br>`tests/unit/handbook-validation.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | TypeScript strict（type）防止未收窄的 unknown 直接消费；单元测试（unit）直接执行生产 loader.ts / contracts.ts，覆盖 Request 构造错误、AbortSignal 自定义 reason、fetch 传输拒绝、HTTP 500/204/205/304、流读取中断、非法 JSON、业务不变量与全部 16 个长度阈值字段位置（11 个详情位置 + 5 个索引位置）的 Ajv 8.20.0 Unicode 码点与非空白边界，同时提取编译本条正例验证阶段错误分类与上述 11 个详情字段位置，并在源/生成校验测试中验证向运行时的双向一致；真实 Chromium 测试（browser）包含无 Mock 真实生成文件加载（real.spec.ts），以及受控异常注入（async.spec.ts）——其中 Unicode 非法长度（"𠮷规则"/"😀😀"）在 320px/1280px 双视口验证拒绝与重试恢复，索引/详情 HTTP 500、重复 ID 索引与普通短标题在默认 1280×720 视口验证拒绝与重试恢复，额外字段详情、非法 JSON、HTTP 204、流读取中断与 ID 错配在默认视口验证错误分类与拒绝；跨服务全量接口契约完整性仍需人工评审（manual）。 |
| `FE-API-002` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/doc-examples.test.ts`<br>`tests/unit/contracts.test.ts`<br>`scripts/verify-examples.mjs` | 本仓通过 tests/unit/doc-examples.test.ts 直接提取并运行本条正例，覆盖 201、204、422、业务明确拒绝、503、不确定 5xx、连接断开、响应头超时、响应体慢读超时、调用方自定义 AbortSignal 取消、重复提交拦截、解锁、同键重试意图与恢复；同时在 Rule Explorer 与框架样板中对常规请求施加显式超时或防重入保护。服务端真实幂等实现与生产接口语义仍须跨端契约评审兜底。 |
| `FE-ASYNC-001` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/async-controller.test.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | Vitest 可控 Promise 测试覆盖全部 6 类乱序/清空/A-B-A 场景（含无法取消与迟到响应）；Playwright 在真实 Chromium 中拦截网络验证用户可见结果；其他业务页面的并发语义仍需按场景人工确认。 |
| `FE-A11Y-001` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts`<br>`tests/e2e/handbook-examples.spec.ts` | Playwright 在 Chromium 中验证 Rule Explorer 的键盘检索、筛选、详情与关联跳转、索引与详情失败重试、空结果恢复、清除选择和异步不抢焦点。另直接运行双按钮弹窗正例，验证可访问名称、初始聚焦取消、Tab 与 Shift+Tab 单次首尾循环、背景点击受阻、Escape 与取消还焦、确认移除后聚焦列表标题。整站和真实辅助技术仍需人工评估。 |
| `FE-A11Y-002` | 【强制】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | Playwright 在真实 Chromium 中核对结果计数、加载态、空结果与错误提示的 role='status'/role='alert'/aria-live 语义更新，并验证状态变化期间不抢占键盘焦点；未经真实读屏器软件实测，辅助技术听觉体验须由人工专项验证。 |
| `FE-A11Y-003` | 【推荐】 | `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/e2e/rule-explorer.real.spec.ts` | Playwright 在真实 Chromium 中验证 Rule Explorer 在 1280px 桌面宽度与 320px 窄屏宽度下无整页横向溢出（scrollWidth &lt;= innerWidth）且检索、详情查看与核心按钮均位于 320px 视口内；prefers-reduced-motion 动效降级、真实 400% 缩放与 Firefox/Safari/实体移动设备表现仍需专项测试与人工评审。 |
| `FE-UX-001` | 【推荐】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/async-controller.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts`<br>`tests/e2e/rule-explorer.async.spec.ts` | 单元测试与 Playwright E2E 验证 Rule Explorer 在详情加载失败时保留搜索词、筛选条件与选中规则，提供重试按钮且重试成功后清除错误，并区分空结果与请求失败；具体业务的重试安全与隐私保留策略需人工评审。 |
| `FE-UX-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 业务表单的错误文案清晰度、字段错误关联、首个错误焦点定位、提交防重锁及前后端校验协同强依赖具体业务流程，本仓未针对泛化业务表单配置静态检查器，须由人工评审与各业务工程的浏览器交互测试验收。 |
| `FE-PERF-001` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 打包器 target 配置仅约束语法转译范围，既不会自动验证所有浏览器运行时 API/CSS 支持度，也不等价于多引擎真机通过；需结合目标浏览器基线文档、特性探测代码评审及目标引擎实测共同验收。 |
| `FE-PERF-002` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 真实渲染性能取决于目标设备硬件、网络延迟、资源体量与实际用户交互序列，静态 linter 无法直接度量 LCP/INP/CLS；需结合线上 RUM 采样、本地 DevTools/Lighthouse 剖析与人工评审共同评估。 |
| `FE-PERF-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 跨函数与跨生命周期的监听器、定时器、Observer 及异步控制器是否对称释放，无法由单一通用静态规则完整判定；需结合人工代码评审、组件卸载单元测试以及浏览器堆快照与反复路由切换验证。 |
| `FE-SEC-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 危险 HTML 注入点的数据来源可信度、动态链接协议白名单及富文本净化器策略难以由本仓当前通用静态规则完整判定，须结合全仓关键词检索、人工安全评审及针对性单元测试共同验证。 |
| `FE-SEC-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 环境变量是否属于敏感凭据、构建产物及日志/遥测是否夹带密钥与认证头需结合业务语义与运行时边界判断，本仓未内置通用秘密扫描门禁，须通过人工安全评审、构建产物排查与项目 CI 秘密扫描工具协同验证。 |
| `FE-ENG-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | Node 版本范围是否与全部核心工具链支持矩阵取交集、仓库是否仅维护单一权威锁文件以及 CI 脚本是否绕过锁文件或滥用强装参数，需结合 package.json、锁文件列表、CI 工作流与依赖解析日志进行人工审查。 |
| `FE-ENG-002` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 构建配置与兼容性口径是否混淆、前端公开环境变量是否混入敏感凭据以及新增依赖的许可证和维护健康度评估，需结合构建配置、构建产物审查与依赖变更评审记录人工核验。 |
| `FE-ARCH-001` | 【推荐】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 本仓库当前未默认内置架构边界或循环依赖静态插件，领域模块归属、单向依赖方向与公共导出收敛需通过架构评审与代码 diff 人工核对（大型业务项目可按需接入依赖图门禁工具）。 |
| `FE-ARCH-002` | 【参考】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 单包、Workspace 与独立子工程隔离的拓扑取舍及存量迁移节奏属于架构权衡决策，无法由静态工具判定，需在技术方案评审（RFC/ADR）中对照复用成本、依赖冲突与回滚能力人工评估。 |
| `FE-TEST-001` | 【参考】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/deferred.ts`<br>`tests/unit/async-controller.test.ts` | tests/unit/deferred.ts 与 tests/unit/async-controller.test.ts 实际运行并验证全部 6 项确定性乱序与恢复场景；团队在具体测试中选用何种异步控制机制属于评审权衡项。 |
| `FE-TEST-002` | 【强制】 | `unit`, `browser`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/route-control.test.ts`<br>`tests/e2e/rule-explorer.real.spec.ts` | tests/unit/route-control.test.ts 验证受控 Playwright 路由拦截绝不吞掉文件读取失败、载荷构造报错或无客户端取消证据的异常；tests/e2e/rule-explorer.real.spec.ts 在真实 Chromium 中不依赖网络 Mock 验证全量同源 HTTP 加载、检索筛选与键盘焦点行为；具体业务测试的隔离性与替身边界声明仍需人工评审。 |
| `FE-AGT-001` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 交付口径的真实性无法通过静态代码 linter 自动判定，必须通过人工审核交付报告与复核实际命令日志、测试代码和工作区差异完成验证。 |
| `FE-AGT-002` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | AI 在改动前是否真实核对目标仓库配置文件、是否沿用既有包管理器与框架版本以及是否复用现有组件和设计变量，无法单靠静态语法检查器判定，必须通过核对 git diff、依赖清单与交付核查记录人工审查。 |
| `FE-AGT-003` | 【强制】 | `manual` | 仅人工评审 | 无静态检查器（运行期测试 / 人工评审） | 人工核对交付报告与工作区证据 | 按钮是否接入真实逻辑而非空回调、保存反馈是否基于真实异步结果、五态覆盖是否完整以及文案是否去装饰化，无法通过静态语法检查器判定，需通过代码评审结合真实浏览器交互走查与 E2E 断言逐项验证。 |
| `FE-GATE-001` | 【强制】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/handbook-validation.test.ts` | tests/unit/handbook-validation.test.ts 自动验证规则 Frontmatter 中 verification 结构的完整性、static 方法必须具备 checker 与夹具、manual-only 禁止宣称 checker、以及由事实源派生 gate-matrix.md 与规则字典的零漂移一致性；coverage 定级与 coverageSummary 表述是否忠实反映工具真实静态边界仍需人工评审。 |
| `FE-GATE-002` | 【强制】 | `unit`, `manual` | 部分自动覆盖（需辅以测试/人工评审） | 无静态检查器（运行期测试 / 人工评审） | `tests/unit/handbook-validation.test.ts` | tests/unit/handbook-validation.test.ts 通过独立子进程与副本篡改回归验证：降级规则为 warn、改坏关键选项、扩大 ignores 屏蔽生产路径、夹具多出意外诊断或缺失配置时，门禁均精准拦截并返回非零退出码；外部 CI 编排文件是否存在吞退出码写法仍需人工评审复核。 |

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

### FE-HTML-001（普通业务表单中的按钮必须明确声明操作类型）

- 核查 <form> 内部以及通过 form 属性关联到表单的全部 <button> 是否显式声明了 type="submit"、type="button" 或 type="reset"
- 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
- 核对动态渲染组件是否可能被复用在父级 <form> 内，若存在该可能则显式声明 type="button"

### FE-HTML-002（交互控件优先使用原生语义标签，表单输入必须关联明确 label）

- 核查模板与 JSX 中是否存在绑定 click 事件的 <div>、<span> 或 <p> 伪按钮，改为原生 <button type="button|submit"> 或 <a href>
- 核查每个 <input>、<select>、<textarea> 是否具有明确关联的 <label>（for/id 一一对应且同页 id 唯一，或显式包裹），未仅用 placeholder 充当标签
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）
- 核查页面跳转与页内动作语义是否清晰分离（带目标 URL 的导航用 <a href>，页内操作用 <button>）

### FE-CSS-001（避免无意义的重复普通属性声明）

- 确认放行的连续不同值声明确实对应真实浏览器降级或新旧单位回退，而非复制粘贴遗留的废弃值
- 核对自定义属性（--*）或预处理器（Sass/Less）变量展开后是否产生隐蔽覆盖
- 核对简写属性覆盖长写属性的风险（由正式规则 FE-CSS-002 与 Stylelint declaration-block-no-shorthand-property-overrides 协同检查）

### FE-CSS-002（禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排）

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
- 核查主容器与卡片网格是否避免硬编码大于 320px 的固定 width/min-width，并在 Flex/Grid 子项按需声明 min-width: 0 以防长文本或代码块撑破容器
- 核查宽表格、代码块等合法二维内容是否收敛于局部 overflow-x: auto 容器内，且 320px 视口下 documentElement.scrollWidth 不超过 window.innerWidth
- 核查极窄屏下长 URL、规则编号或连续无空格标识符是否配置了 overflow-wrap: anywhere 或合理的截断/滚动策略

### FE-CSS-003（使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器）

- 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
- 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类或 @layer），未向全局元素选择器（如 div、span、button）随意注入破坏性样式
- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
- 核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定

### FE-JS-001（防止 finally 中的控制流覆盖既有执行结果）

- 确认 finally 块仅执行幂等且有边界保护的清理操作（如释放句柄、标记状态收尾）
- 确认 finally 调用的清理辅助函数在运行期不会意外抛出未捕获异常覆盖 try/catch 的原始业务异常
- 理解 ESLint 10.17.0 对内嵌 try/catch 中 throw 的保守拦截行为，避免在 finally 内编写复杂嵌套异常流

### FE-JS-002（默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错）

- 检查判空输入是否可能包含 document.all，其余比较包括 typeof 均优先使用严格比较
- 核对并发任务选用 Promise.all（全成功原子语义）还是 Promise.allSettled（部分成功容错语义）是否与业务需求一致，且 Promise.all 失败时已评估是否需取消其余未完成请求
- 核对 Promise.allSettled 消费端是否遍历并处理了 status === "rejected" 的条目（上报、告警或界面降级提示），未只过滤 fulfilled 而静默丢弃错误
- 核对所有 try/catch 与 .catch(...) 分支是否存在空回调或无痕吞错，确认异常要么向上传播、要么进入可观测的降级恢复路径

### FE-TS-001（明确处理 Promise 的执行结果和拒绝）

- 核对 .catch(() => {}) 是否为空吞错，确认拒绝分支具备明确状态回滚、用户反馈或受控日志记录
- 核对 DOM 事件监听器（非 async 签名）调用异步流程时，是否在边界统一 catch 并更新界面错误状态
- 确认所有需受检的 TypeScript 文件确实纳入对应 tsconfig 项目，而非落入无类型信息的回退解析

### FE-TS-002（未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查）

- 核查业务源码、API 解析与测试断言中是否出现显式 any、Record<string, any> 或未经运行期校验的 as unknown as Target 双重断言
- 核查 JSON.parse、postMessage、localStorage、URL 参数与 catch (error: unknown) 边界是否统一以 unknown 进入并经运行期类型守卫收窄
- 核查自定义类型谓词（value is T）内部是否确实逐项校验了必填字段类型，未仅靠宽松 truthy 判断放行畸形对象
- 核查互斥业务状态（加载中/成功/失败、不同事件类型）是否采用带字面量判别字段的可辨识联合并配合 never 穷尽检查

### FE-CMP-001（坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本）

- 核查状态结构中是否同时存储了源集合与可计算副本（如同时存 items 与 filteredItems、filteredCount、selectedItem 整对象副本）
- 核查选中项是否仅保存唯一标识（selectedId）并在读取时从源集合实时查出，避免源列表刷新后详情展示过期副本
- 核查是否存在用 useEffect / watch / effect / $effect 监听某状态变更并立刻 setState 写入派生值的反模式
- 核查派生计算函数是否保持纯净无副作用，避免在 getter 或派生计算中修改源状态或发起请求

### FE-CMP-002（保持组件单一职责与单向数据流契约，优先复用既有基础组件）

- 核查组件是否存在直接修改父级传入 props 或原地修改父级对象嵌套字段（如 props.filter.level = ...）的行为
- 核查新增展示组件是否将远程请求、路由跳转或全局存储读写耦合进底层 UI 原语，导致组件无法独立测试与复用
- 核查新增按钮、输入框、筛选条、空态卡片或弹窗前，是否已检索仓库既有基础组件并优先复用，避免平行封装相似组件
- 核查组件对外接口（props/inputs 与 events/callbacks）是否精简明确、语义单一，避免透传含糊的万能 config 对象

### FE-REACT-001（保持 React 组件与自定义 Hook 渲染纯度）

- 核对组件函数体与自定义 Hook 顶层是否对 props、state 数组或对象调用 sort/reverse/splice/push 或直接属性赋值
- 核对渲染期间是否存在网络请求、DOM 读写、document.title 变更、定时器注册或模块级可变变量自增等外部副作用
- 核对是否在渲染期间读取或写入 ref.current 作为界面输出依据，导致并发中断重启或 StrictMode 双重渲染时输出不一致
- 核对开发环境下开启 <StrictMode> 时，同一批输入渲染两次是否得到完全一致的界面输出与状态

### FE-REACT-002（遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外）

- 核对所有传统 Hook（useState/useEffect/useMemo/useRef/useContext 及自定义 use* Hook）是否均位于组件或自定义 Hook 顶层，未出现在 if/else、早退 return 之后、循环、try/catch 或事件回调中
- 核对使用 React 19 use(resource) 时，是否仍位于 React 函数组件或自定义 Hook 内部，且未误将传统 Hook 一并放入条件分支
- 核对向 use(promise) 传入的 Promise 是否在渲染外部创建或缓存，且外层具备 <Suspense> 与 Error Boundary 承接挂起与拒绝
- 核对不调用任何 Hook 的普通工具函数是否避免了误用 use 前缀命名，以免误导静态检查器与协作者

### FE-REACT-003（仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数）

- 核对每个 useEffect 是否确实在同步外部系统；凡是在 Effect 内仅根据 props/state 调用 setState 生成派生值的代码，应改为渲染期直接计算或以 key 重置子树
- 核对依赖数组是否完整包含 Effect 体内读取的所有响应式值，严禁使用 eslint-disable 注释跳过 react-hooks/exhaustive-deps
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

### FE-ANG-001（使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态）

- 核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法
- 核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象
- 核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数
- 核对共享服务中的可写 signal 是否通过 .asReadonly() 对外暴露只读视图，写操作收敛在不可变更新方法中

### FE-ANG-002（通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查）

- 核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅
- 核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放
- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭
- 核对 Angular 22.x 工程的 package.json engines 与开发依赖是否符合官方兼容矩阵（Node ^22.22.3 || ^24.15.0 || ^26.0.0，TypeScript >=6.0.0 <6.1.0）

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

### FE-SSR-001（严格隔离服务端请求上下文与模块可变状态并保证水合输出一致）

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或按用户键入的无隔离缓存
- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配
- 核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告，且并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰

### FE-SSR-002（Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点）

- 核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS
- 核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component
- 核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数
- 核对含数据库连接、私有密钥或鉴权逻辑的纯服务端辅助模块是否引入 import 'server-only' 防止被客户端组件误导入

### FE-SSR-003（Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求）

- 核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求
- 核对 useAsyncData 与动态路由/查询参数的 useFetch 是否提供了包含动态参数的确定性 key（禁止静态死 key 覆盖动态参数或使用随机 key）
- 核对按钮点击、表单提交等客户端事件处理器是否直接使用 $fetch（而非误调用依赖组件 setup 上下文的 useFetch / useAsyncData）
- 核对返回大对象或含内部多余字段的接口是否使用 pick 或 transform 裁剪，避免将无关字段全量序列化进 SSR HTML Payload

### FE-SSR-004（SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态）

- 核对 src/lib/*.svelte.ts、*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据
- 核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象
- 核对 SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的 #lib 映射，未残留已移除的 $lib 默认导入
- 核对通过 setContext 注入的页面状态在同路由复用（如 URL 查询参数或 viewer 变化）时是否通过响应式 getter 或显式重置策略跟随新 data 更新，避免 state_referenced_locally 导致旧数据残留

### FE-API-001（使用外部响应数据前验证 HTTP 结果及数据契约）

- 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
- 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
- 确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验
- 确认源文档校验与生成器同步执行“trim 后至少 N 个非空白 Unicode 码点”等额外业务约束，不会产出客户端拒绝加载的派生 JSON
- 确认接口契约允许无响应体（如 204/205）时不会无条件解析 JSON，而要求 JSON 的接口显式拒绝 204/205/304

### FE-API-002（非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试）

- 核查所有非幂等写操作是否在首个 await 之前设置同步逻辑层在途锁（inFlight），且在 finally 中可靠释放，不只依赖延迟生效的按钮 disabled 样式
- 核查网络请求封装是否明确界定了响应头超时与整次请求/响应体读取超时范围，并在响应体读取结束的 finally 中释放定时器与外部 AbortSignal 监听器
- 核查无服务端幂等契约保障的 POST 遇到 503、其他 5xx、连接断开、超时或不符合接口契约的 204/畸形 2xx 时，是否归类为“结果未确认”并引导先核查状态，绝不误报为“确定已拒绝”或诱导盲重试
- 核查使用 Idempotency-Key 时是否以明确服务端幂等契约（而非仅凭存在请求头）作为重试前提，且同一意图复用同键、修改内容/新意图更换新键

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

### FE-A11Y-003（核心页面在 320px 宽度下应支持无二维滚动的响应式重排并尊重减少动效偏好）

- 核查核心页面在 320px 窄屏及桌面 400% 缩放下是否存在整页横向滚动条、内容被 overflow: hidden 裁剪或操作按钮超出可视区域
- 核查弹性/网格容器是否配合 min-width: 0、minmax(0, 1fr)、overflow-wrap: anywhere 以及代码块/数据表局部 overflow-x: auto，避免长词或宽元素撑破整页
- 核查所有 CSS transition、@keyframes、scroll-behavior: smooth 及 JS 驱动动画是否在 prefers-reduced-motion: reduce 下降级，且未在 viewport 元标签禁用用户缩放

### FE-UX-001（可恢复错误应尽量保留必要上下文并提供恢复入口）

- 确认请求失败不会清空用户已输入的搜索关键词、筛选条件或表单草稿
- 确认空结果文案与请求失败文案、恢复动作明确分离（空结果提供清空/放宽条件，失败提供重试）
- 确认不可重试或涉及凭据/敏感字段的场景未盲目保留敏感值或暴露危险重试按钮

### FE-UX-002（业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护）

- 核查每个输入控件是否均关联显式 <label for>（或等效可访问名称），校验失败时是否设置 aria-invalid="true" 并通过 aria-describedby 指向具体错误文案节点
- 核查校验错误是否明确指出错在哪一字段以及如何修正，未仅靠边框变红或笼统提示“参数错误”，且失败后未清空用户已填的非敏感内容
- 核查提交触发后是否立即进入受控提交态（给出可见与可编程状态反馈、拦截双击与回车连按重复提交、无论成功或失败均在 finally 释放提交锁）
- 核查表单是否能够承接并回显服务端返回的字段级与表单级错误，且非幂等写表单已协同服务端幂等防重机制

### FE-PERF-001（依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强）

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码是否避免基于 User-Agent 字符串脆弱判断浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

### FE-PERF-002（使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化）

- 核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应
- 核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动
- 核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈

### FE-PERF-003（事件监听器、定时器、Observer 与在途请求必须在卸载或作用域结束时对称释放）

- 核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听
- 核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑
- 核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM
- 核查重复挂载或往返切换路由（含开发期严格模式二次执行）不会叠加产生多份重复监听器与重复轮询定时器

### FE-SEC-001（不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点）

- 检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml 调用点
- 核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本
- 核查所有动态绑定至 <a href>、<img src> 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）
- 核查确需渲染富文本的豁免模块是否统一经过持续维护的 DOM 级白名单净化器，未手写正则黑名单替换过滤 HTML

### FE-SEC-002（严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界）

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口
- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）
- 核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数，且缺少配置时明确报错而非回退硬编码默认值

### FE-ENG-001（锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装）

- 核对 package.json 的 engines.node（及 .nvmrc / packageManager）限定在受支持的 Node.js LTS 主版本范围，未使用无上限的 >= 误放行不受支持的奇数或非 LTS 主版本
- 核对同一安装根目录仅提交一份权威锁文件（package-lock.json、pnpm-lock.yaml、yarn.lock 或 bun.lock 之一），不存在多套包管理器锁文件混存
- 核对 CI 配置与本地复现文档使用干净锁文件安装命令（如 npm ci、pnpm install --frozen-lockfile、yarn install --immutable），且严禁出现 --force 或 --legacy-peer-deps
- 核对新增或升级依赖后同步提交锁文件变更，且在干净环境执行锁文件安装时零 peerDependencies 冲突告警或报错

### FE-ENG-002（明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖）

- 核对构建配置（如 vite.config.ts 的 build.target、tsconfig.json 的 target/lib、browserslist）与对外文档口径，确认未将语法转译目标误述为多浏览器实机已验证或已自动补齐全部运行时 polyfill
- 核对使用尚未达到 Baseline Widely Available 的 Web API 时，是否实施特性检测、降级回退或显式 polyfill 决策
- 核对带客户端暴露前缀的环境变量（如 VITE_*、NEXT_PUBLIC_*、NUXT_PUBLIC_*、PUBLIC_*）仅包含可公开配置，不含密钥、私密令牌、数据库地址或内部签名凭据
- 核对新增第三方依赖均给出不可替代用途、开源许可证类型（与本项目许可兼容）、传递依赖与包体影响及近期维护状态评估

### FE-ARCH-001（明确领域模块边界、单向依赖与稳定公共导出入口）

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -> 业务领域层 -> 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -> B -> A），跨模块共享的数据模型与常量已下沉至独立的公共契约模块
- 核对公共入口优先采用显式具名导出且无意外顶层副作用，避免无节制 export * 暴露内部辅助实现或破坏 Tree-Shaking

### FE-ARCH-002（按真实依赖与复用边界选择仓型隔离策略并优先渐进演进）

- 核对引入 Workspace / Monorepo 编排前是否确实存在多应用高频复用共享包的诉求，避免为单一前端应用过早叠加多层构造成本
- 核对存在不可调和的框架大版本、TypeScript 主版本或构建工具冲突的子工程是否采用独立目录与独立锁文件隔离，未通过强装参数或关闭类型检查硬合依赖树
- 核对存量系统升级或架构改造方案是否拆分为可独立交付、可等价验证且支持回滚的渐进切片，而非无验证基线的长周期整体重写

### FE-TEST-001（使用可控 Promise 构造稳定的异步时序测试）

- 确认异步竞态测试将可控 Promise 真正接入了数据加载器并驱动生产控制器，而非声明未连接的孤立变量
- 确认测试记录并断言了真实的请求发出顺序与响应完成顺序，并在旧请求完全结算后再断言最终状态
- 确认在浏览器层通过 Playwright 路由拦截验证时，不把测试代码自身异常吞掉伪装为客户端取消

### FE-TEST-002（自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界）

- 核对测试断言聚焦用户可见文本、ARIA 角色、焦点落点、真实状态流转或真实数据契约，未紧耦合于私有内部字段或仅靠静态截图判定通过
- 核对每个测试用例独立初始化并回收全部副作用（临时目录、全局状态、监听器与拦截器），单跑、乱序或重复执行均稳定通过
- 核对真实浏览器 E2E 核心主流程走真实渲染与真实 HTTP 链路，使用 page.route() 或测试替身的故障注入用例已明确标注边界，未将 Mock 绿灯宣称为真实外部服务已联通
- 核对 Playwright 路由拦截回调未用宽泛 catch {} 吞掉夹具缺失、JSON 解析错误或载荷构造异常（仅当实际观测到客户端 requestfailed 且包含 ERR_ABORTED 证据时才视为客户端取消）

### FE-AGT-001（AI 交付必须区分已验证结果和未验证行为）

- 核对原问题编号、候选、独立预期、可观察终态、受影响回归和本阶段关闭证据
- 核对交付报告是否分别列出格式检查、静态检查、类型检查、单元测试、构建与浏览器 E2E 的实际命令和本轮实测数字
- 核对是否明确区分“已通过”“未通过”“未验证”“不适用”，没有把未运行项、跳过的用例、模板占位数字或计划中能力写成通过
- 核对宣称交互已验证时是否给出具体操作步骤与可观察断言，而非只附一张静态截图
- 核对是否把 Mock/拦截结果误写为真实外部后端已联通，或把构建目标误写为多浏览器实机兼容

### FE-AGT-002（AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系）

- 核对适用的产品兼容承诺、三项启用依据与交付包中的旧代码残留，另查数据操作授权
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
