<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 全量规则与可执行门禁离线速查字典（共 50 条）

> 自动生成自《现代前端开发手册（凌霄版）v0.1.0》唯一事实源（【强制】38、【推荐】9、【参考】3）。返回主入口见 [SKILL.md](../SKILL.md)。

| 规则 ID | 等级 | 章节 | 领域 | 中文标题 | 检查方式与规则键 | 覆盖程度 | 所属切片 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | 01 | `GEN` | 正确区分空值合并（??）与逻辑或（\|\|）避免误覆盖合法假值 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-GEN-002` | 【推荐】 | 01 | `GEN` | 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-HTML-001` | 【强制】 | 02 | `HTML` | 普通业务表单中的按钮必须明确声明操作类型 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-HTML-002` | 【强制】 | 02 | `HTML` | 交互控件优先使用原生语义标签，表单输入必须关联明确 label | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-CSS-001` | 【强制】 | 03 | `CSS` | 避免无意义的重复普通属性声明 | 静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`） | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-CSS-002` | 【强制】 | 03 | `CSS` | 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排 | 静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-CSS-003` | 【推荐】 | 03 | `CSS` | 使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md) |
| `FE-JS-001` | 【强制】 | 04 | `JS` | 防止 finally 中的控制流覆盖既有执行结果 | 静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md) |
| `FE-JS-002` | 【强制】 | 04 | `JS` | 默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错 | 静态检查 + 单元测试 + 人工评审（ESLint `eqeqeq`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md) |
| `FE-TS-001` | 【强制】 | 05 | `TS` | 明确处理 Promise 的执行结果和拒绝 | 静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md) |
| `FE-TS-002` | 【强制】 | 05 | `TS` | 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查 | 静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md) |
| `FE-CMP-001` | 【强制】 | 06 | `CMP` | 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md) |
| `FE-CMP-002` | 【推荐】 | 06 | `CMP` | 保持组件单一职责与单向数据流契约，优先复用既有基础组件 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md) |
| `FE-REACT-001` | 【强制】 | 07 | `REACT` | 保持 React 组件与自定义 Hook 渲染纯度 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md) |
| `FE-REACT-002` | 【强制】 | 07 | `REACT` | 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） | 部分自动覆盖（需辅以测试/人工评审） | [03-components-react.md](03-components-react.md) |
| `FE-REACT-003` | 【推荐】 | 07 | `REACT` | 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） | 部分自动覆盖（需辅以测试/人工评审） | [03-components-react.md](03-components-react.md) |
| `FE-VUE-001` | 【强制】 | 08 | `VUE` | 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`） | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-VUE-002` | 【强制】 | 08 | `VUE` | 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-ANG-001` | 【强制】 | 09 | `ANG` | 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-ANG-002` | 【强制】 | 09 | `ANG` | 通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查 | 类型检查 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-SVELTE-001` | 【强制】 | 10 | `SVELTE` | 在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $: | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-SVELTE-002` | 【强制】 | 10 | `SVELTE` | 仅在同步外部副作用时使用 $effect 并返回清理函数 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md) |
| `FE-SSR-001` | 【强制】 | 11 | `SSR` | 严格隔离服务端请求上下文与模块可变状态并保证水合输出一致 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md) |
| `FE-SSR-002` | 【强制】 | 11 | `SSR` | Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md) |
| `FE-SSR-003` | 【强制】 | 11 | `SSR` | Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md) |
| `FE-SSR-004` | 【强制】 | 11 | `SSR` | SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态 | 类型检查 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md) |
| `FE-API-001` | 【强制】 | 12 | `API` | 使用外部响应数据前验证 HTTP 结果及数据契约 | 类型检查 + 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md) |
| `FE-API-002` | 【强制】 | 12 | `API` | 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md) |
| `FE-ASYNC-001` | 【强制】 | 12 | `ASYNC` | 过期异步结果不得覆盖当前有效状态 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md) |
| `FE-A11Y-001` | 【强制】 | 13 | `A11Y` | 核心交互支持键盘及可见焦点 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md) |
| `FE-A11Y-002` | 【强制】 | 13 | `A11Y` | 已显示的重要状态消息必须能够被辅助技术识别 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md) |
| `FE-A11Y-003` | 【推荐】 | 13 | `A11Y` | 核心页面在 320px 宽度下应支持无二维滚动的响应式重排并尊重减少动效偏好 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md) |
| `FE-UX-001` | 【推荐】 | 13 | `UX` | 可恢复错误应尽量保留必要上下文并提供恢复入口 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md) |
| `FE-UX-002` | 【强制】 | 13 | `UX` | 业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md) |
| `FE-PERF-001` | 【推荐】 | 14 | `PERF` | 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md) |
| `FE-PERF-002` | 【参考】 | 14 | `PERF` | 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md) |
| `FE-PERF-003` | 【强制】 | 14 | `PERF` | 事件监听器、定时器、Observer 与在途请求必须在卸载或作用域结束时对称释放 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md) |
| `FE-SEC-001` | 【强制】 | 15 | `SEC` | 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md) |
| `FE-SEC-002` | 【强制】 | 15 | `SEC` | 严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md) |
| `FE-ENG-001` | 【强制】 | 16 | `ENG` | 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md) |
| `FE-ENG-002` | 【推荐】 | 16 | `ENG` | 明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md) |
| `FE-ARCH-001` | 【推荐】 | 17 | `ARCH` | 明确领域模块边界、单向依赖与稳定公共导出入口 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md) |
| `FE-ARCH-002` | 【参考】 | 17 | `ARCH` | 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md) |
| `FE-TEST-001` | 【参考】 | 18 | `TEST` | 使用可控 Promise 构造稳定的异步时序测试 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-TEST-002` | 【强制】 | 18 | `TEST` | 自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-AGT-001` | 【强制】 | 19 | `AGT` | AI 交付必须区分已验证结果和未验证行为 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-AGT-002` | 【强制】 | 19 | `AGT` | AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-AGT-003` | 【强制】 | 19 | `AGT` | AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-GATE-001` | 【强制】 | 20 | `GATE` | 自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
| `FE-GATE-002` | 【强制】 | 20 | `GATE` | 质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md) |
