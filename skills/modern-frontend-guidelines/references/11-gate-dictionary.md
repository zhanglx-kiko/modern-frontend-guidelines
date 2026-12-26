<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 全量规则与可执行门禁离线速查字典（共 122 条）

> 自动生成自《现代前端开发手册（凌霄版）v0.1.0》唯一事实源（【强制】67、【推荐】47、【参考】8）。返回主入口见 [SKILL.md](../SKILL.md)。

| 规则 ID | 等级 | 章节 | 领域 | 中文标题 | 检查方式与规则键 | 覆盖程度 | 所属切片 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FE-GEN-001` | 【强制】 | 01 | `GEN` | 正确区分空值合并（??）与逻辑或（\|\|）避免误覆盖合法假值 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-gen-001) |
| `FE-GEN-002` | 【推荐】 | 01 | `GEN` | 保持语义化命名、收敛魔法常量与分支嵌套，注释说明意图与边界 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-gen-002) |
| `FE-GEN-003` | 【推荐】 | 01 | `GEN` | 让判断可重复执行，把写入留给明确的操作入口 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-gen-003) |
| `FE-GEN-004` | 【推荐】 | 01 | `GEN` | 按变化原因复用逻辑，避免无意义包装 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-gen-004) |
| `FE-GEN-005` | 【强制】 | 01 | `GEN` | 关键前置条件缺失时停止操作并区分原因 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-gen-005) |
| `FE-HTML-001` | 【强制】 | 02 | `HTML` | 普通业务表单中的按钮必须明确声明操作类型 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-001) |
| `FE-HTML-002` | 【强制】 | 02 | `HTML` | 交互控件优先使用原生语义标签，表单输入必须关联明确 label | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-002) |
| `FE-HTML-003` | 【推荐】 | 02 | `HTML` | 按内容层次组织标题，让页面可以按结构阅读 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-003) |
| `FE-HTML-004` | 【强制】 | 02 | `HTML` | 按图片用途和媒体内容提供等价信息 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-004) |
| `FE-HTML-005` | 【强制】 | 02 | `HTML` | 把行导航与独立操作分开，区分事件传播和默认行为 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-005) |
| `FE-HTML-006` | 【推荐】 | 02 | `HTML` | 让鼠标、回车和外部提交按钮共用表单入口 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-html-006) |
| `FE-CSS-001` | 【强制】 | 03 | `CSS` | 避免无意义的重复普通属性声明 | 静态检查 + 人工评审（Stylelint `declaration-block-no-duplicate-properties`） | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-001) |
| `FE-CSS-002` | 【强制】 | 03 | `CSS` | 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排 | 静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） | 部分自动覆盖（需辅以测试/人工评审） | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-002) |
| `FE-CSS-003` | 【推荐】 | 03 | `CSS` | 使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-003) |
| `FE-CSS-004` | 【推荐】 | 03 | `CSS` | 按内容选择 Flex 或 Grid，先验证最长的那一行 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-004) |
| `FE-CSS-005` | 【推荐】 | 03 | `CSS` | 先找浮层的层叠上下文和裁剪祖先 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-005) |
| `FE-CSS-006` | 【推荐】 | 03 | `CSS` | 让交互状态在换肤、触控和减少动效时仍可辨认 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-006) |
| `FE-CSS-007` | 【参考】 | 03 | `CSS` | 移动端按视口变化与安全区域布置底部操作 | 人工评审 | 仅人工评审 | [01-foundations-html-css.md](01-foundations-html-css.md#fe-css-007) |
| `FE-JS-001` | 【强制】 | 04 | `JS` | 防止 finally 中的控制流覆盖既有执行结果 | 静态检查 + 单元测试 + 人工评审（ESLint `no-unsafe-finally`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-001) |
| `FE-JS-002` | 【强制】 | 04 | `JS` | 默认使用严格相等并规范 Promise 并发与拒绝处理，禁止静默吞错 | 静态检查 + 浏览器测试 + 单元测试 + 人工评审（ESLint `eqeqeq`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-002) |
| `FE-JS-003` | 【强制】 | 04 | `JS` | 明确闭包读取的时点和共享对象的修改权 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-003) |
| `FE-JS-004` | 【推荐】 | 04 | `JS` | 按任务边界控制并发，别用微任务等待画面刷新 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-004) |
| `FE-JS-005` | 【强制】 | 04 | `JS` | 按约定精度处理金额，守住安全整数边界 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-005) |
| `FE-JS-006` | 【强制】 | 04 | `JS` | 区分日历日期、时间点和带时区的业务时间 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-006) |
| `FE-JS-007` | 【推荐】 | 04 | `JS` | 由使用方启动和释放模块资源 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-js-007) |
| `FE-TS-001` | 【强制】 | 05 | `TS` | 明确处理 Promise 的执行结果和拒绝 | 静态检查 + 类型检查 + 人工评审（typescript-eslint `@typescript-eslint/no-floating-promises`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md#fe-ts-001) |
| `FE-TS-002` | 【强制】 | 05 | `TS` | 未知数据使用 unknown 与可辨识联合收窄，禁止显式 any 逃逸检查 | 静态检查 + 类型检查 + 单元测试 + 人工评审（typescript-eslint `@typescript-eslint/no-explicit-any`） | 部分自动覆盖（需辅以测试/人工评审） | [02-javascript-typescript.md](02-javascript-typescript.md#fe-ts-002) |
| `FE-TS-003` | 【强制】 | 05 | `TS` | 用真实工程检查空值，断言必须有可核对的前提 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-ts-003) |
| `FE-TS-004` | 【推荐】 | 05 | `TS` | 用可选属性表达更新意图，区分省略、清空和赋值 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-ts-004) |
| `FE-TS-005` | 【推荐】 | 05 | `TS` | 让泛型表达调用者需要的类型关系 | 人工评审 | 仅人工评审 | [02-javascript-typescript.md](02-javascript-typescript.md#fe-ts-005) |
| `FE-CMP-001` | 【强制】 | 06 | `CMP` | 坚持单一权威状态源，可计算数据必须实时派生而非维护冗余副本 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-001) |
| `FE-CMP-002` | 【推荐】 | 06 | `CMP` | 保持组件单一职责与单向数据流契约，优先复用既有基础组件 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-002) |
| `FE-CMP-003` | 【强制】 | 06 | `CMP` | 让列表状态跟随业务对象，拒绝按行号提交 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-003) |
| `FE-CMP-004` | 【推荐】 | 06 | `CMP` | 区分受控值、初始值和带版本的编辑草稿 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-004) |
| `FE-CMP-005` | 【推荐】 | 06 | `CMP` | 缓存键覆盖结果依赖，写入后按影响范围刷新 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-005) |
| `FE-CMP-006` | 【推荐】 | 06 | `CMP` | 乐观更新要能撤回自己的改动，保留未知结果 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-cmp-006) |
| `FE-REACT-001` | 【强制】 | 07 | `REACT` | 保持 React 组件与自定义 Hook 渲染纯度 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [03-components-react.md](03-components-react.md#fe-react-001) |
| `FE-REACT-002` | 【强制】 | 07 | `REACT` | 遵守 React Hooks 调用位置规则并准确区分 React 19 use() 例外 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/rules-of-hooks`） | 部分自动覆盖（需辅以测试/人工评审） | [03-components-react.md](03-components-react.md#fe-react-002) |
| `FE-REACT-003` | 【推荐】 | 07 | `REACT` | 仅在同步外部系统时使用 useEffect 并声明完整依赖与清理函数 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-react-hooks `react-hooks/exhaustive-deps`） | 部分自动覆盖（需辅以测试/人工评审） | [03-components-react.md](03-components-react.md#fe-react-003) |
| `FE-REACT-004` | 【强制】 | 07 | `REACT` | 用组件类型和同级 key 界定 React 草稿的寿命 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-react-004) |
| `FE-REACT-005` | 【强制】 | 07 | `REACT` | React 受控输入同步回写，耗时结果单独更新 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-react-005) |
| `FE-REACT-006` | 【参考】 | 07 | `REACT` | 为慢组件使用 memo 前核对重新渲染的原因 | 人工评审 | 仅人工评审 | [03-components-react.md](03-components-react.md#fe-react-006) |
| `FE-VUE-001` | 【强制】 | 08 | `VUE` | 保持 Vue computed 纯净无副作用并遵循单向 Props 与显式 Emits 契约 | 静态检查 + 浏览器测试 + 人工评审（eslint-plugin-vue `vue/no-side-effects-in-computed-properties`、eslint-plugin-vue `vue/no-mutating-props`） | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-vue-001) |
| `FE-VUE-002` | 【强制】 | 08 | `VUE` | 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-vue-002) |
| `FE-VUE-003` | 【推荐】 | 08 | `VUE` | 为 Vue 的整组行节点设置键，按行传递变化的属性 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-vue-003) |
| `FE-VUE-004` | 【推荐】 | 08 | `VUE` | Vue 命名模型由父级初始化，保持回填、清空与提交一致 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-vue-004) |
| `FE-VUE-005` | 【推荐】 | 08 | `VUE` | 在 KeepAlive 停用时暂停仅属于可见页的工作 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-vue-005) |
| `FE-ANG-001` | 【强制】 | 09 | `ANG` | 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-ang-001) |
| `FE-ANG-002` | 【强制】 | 09 | `ANG` | 通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查 | 类型检查 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-ang-002) |
| `FE-ANG-003` | 【推荐】 | 09 | `ANG` | Angular 的 @for 按行身份跟踪，显式处理编辑器重置 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-ang-003) |
| `FE-ANG-004` | 【推荐】 | 09 | `ANG` | Angular 控件用 model 回传值，确认动作单独发出 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-ang-004) |
| `FE-ANG-005` | 【推荐】 | 09 | `ANG` | Angular 查询流切换到最新请求，单次失败后仍可继续 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-ang-005) |
| `FE-SVELTE-001` | 【强制】 | 10 | `SVELTE` | 在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $: | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-svelte-001) |
| `FE-SVELTE-002` | 【强制】 | 10 | `SVELTE` | 仅在同步外部副作用时使用 $effect 并返回清理函数 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-svelte-002) |
| `FE-SVELTE-003` | 【推荐】 | 10 | `SVELTE` | Svelte 用带键 each 保留行实例，用 key 块限定重建区域 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-svelte-003) |
| `FE-SVELTE-004` | 【推荐】 | 10 | `SVELTE` | 只给允许父子同步编辑的 Svelte 属性声明 $bindable | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-svelte-004) |
| `FE-SVELTE-005` | 【参考】 | 10 | `SVELTE` | 大批只读数据可用 $state.raw 并整体替换 | 人工评审 | 仅人工评审 | [04-vue-angular-svelte.md](04-vue-angular-svelte.md#fe-svelte-005) |
| `FE-SSR-001` | 【强制】 | 11 | `SSR` | 严格隔离服务端请求上下文与模块可变状态并保证水合输出一致 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-001) |
| `FE-SSR-002` | 【强制】 | 11 | `SSR` | Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-002) |
| `FE-SSR-003` | 【强制】 | 11 | `SSR` | Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-003) |
| `FE-SSR-004` | 【强制】 | 11 | `SSR` | SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态 | 类型检查 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-004) |
| `FE-SSR-005` | 【强制】 | 11 | `SSR` | 区分请求内复用、共享缓存与浏览器保留的个性化页面 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-005) |
| `FE-SSR-006` | 【推荐】 | 11 | `SSR` | Next.js 页面按异步参数解析导航目标，加载期间保留退路 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-006) |
| `FE-SSR-007` | 【推荐】 | 11 | `SSR` | 写入确认后按数据依赖刷新列表、详情与汇总 | 人工评审 | 仅人工评审 | [05-ssr-meta-frameworks.md](05-ssr-meta-frameworks.md#fe-ssr-007) |
| `FE-API-001` | 【强制】 | 12 | `API` | 使用外部响应数据前验证 HTTP 结果及数据契约 | 类型检查 + 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md#fe-api-001) |
| `FE-API-002` | 【强制】 | 12 | `API` | 非幂等写操作必须防护重复提交、显式设置超时边界并严禁盲重试 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md#fe-api-002) |
| `FE-API-003` | 【强制】 | 12 | `API` | 让筛选、排序与翻页共用同一查询条件 | 人工评审 | 仅人工评审 | [06-api-async.md](06-api-async.md#fe-api-003) |
| `FE-API-004` | 【强制】 | 12 | `API` | 往返保留标识、金额、枚举和空值的业务含义 | 人工评审 | 仅人工评审 | [06-api-async.md](06-api-async.md#fe-api-004) |
| `FE-API-005` | 【强制】 | 12 | `API` | 区分认证失效与权限拒绝，阻止跨身份重放 | 人工评审 | 仅人工评审 | [06-api-async.md](06-api-async.md#fe-api-005) |
| `FE-API-006` | 【强制】 | 12 | `API` | 批量写入逐项核对，单独恢复失败项 | 人工评审 | 仅人工评审 | [06-api-async.md](06-api-async.md#fe-api-006) |
| `FE-API-007` | 【强制】 | 12 | `API` | 上传按文件跟踪，区分传输、处理与可用 | 人工评审 | 仅人工评审 | [06-api-async.md](06-api-async.md#fe-api-007) |
| `FE-API-008` | 【强制】 | 12 | `API` | 交付下载前核对响应，移除入口时回收对象 URL | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md#fe-api-008) |
| `FE-ASYNC-001` | 【强制】 | 12 | `ASYNC` | 过期异步结果不得覆盖当前有效状态 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [06-api-async.md](06-api-async.md#fe-async-001) |
| `FE-A11Y-001` | 【强制】 | 13 | `A11Y` | 核心交互支持键盘及可见焦点 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-001) |
| `FE-A11Y-002` | 【强制】 | 13 | `A11Y` | 已显示的重要状态消息必须能够被辅助技术识别 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-002) |
| `FE-A11Y-003` | 【推荐】 | 13 | `A11Y` | 核心页面在 320px 宽度下应支持无二维滚动的响应式重排并尊重减少动效偏好 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-003) |
| `FE-A11Y-004` | 【推荐】 | 13 | `A11Y` | 按任务选择菜单、下拉选择或可编辑组合框 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-004) |
| `FE-A11Y-005` | 【推荐】 | 13 | `A11Y` | 选项卡分开处理键盘焦点、激活与内容加载 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-005) |
| `FE-A11Y-006` | 【强制】 | 13 | `A11Y` | 让名称、状态与对比度在不同主题下都可辨 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-006) |
| `FE-A11Y-007` | 【推荐】 | 13 | `A11Y` | 让触控目标可命中，软键盘出现后仍能完成任务 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-007) |
| `FE-A11Y-008` | 【推荐】 | 13 | `A11Y` | 按背景是否可操作决定抽屉焦点与关闭行为 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-a11y-008) |
| `FE-UX-001` | 【推荐】 | 13 | `UX` | 可恢复错误应尽量保留必要上下文并提供恢复入口 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-001) |
| `FE-UX-002` | 【强制】 | 13 | `UX` | 业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-002) |
| `FE-UX-003` | 【推荐】 | 13 | `UX` | 让页面层级和操作名称服务当前任务 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-003) |
| `FE-UX-004` | 【推荐】 | 13 | `UX` | 按草稿是否真正变化处理取消和离开 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-004) |
| `FE-UX-005` | 【强制】 | 13 | `UX` | 让表格选中项跟随业务记录，明确批量操作范围 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-005) |
| `FE-UX-006` | 【强制】 | 13 | `UX` | 按后果设计确认、撤销和最终反馈 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-006) |
| `FE-UX-007` | 【推荐】 | 13 | `UX` | 让翻译、方向与主题变化保留操作含义 | 人工评审 | 仅人工评审 | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-007) |
| `FE-UX-008` | 【推荐】 | 13 | `UX` | 按当前任务区分等待、空结果、失败和完成 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [07-ux-a11y.md](07-ux-a11y.md#fe-ux-008) |
| `FE-PERF-001` | 【推荐】 | 14 | `PERF` | 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-perf-001) |
| `FE-PERF-002` | 【参考】 | 14 | `PERF` | 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-perf-002) |
| `FE-PERF-003` | 【强制】 | 14 | `PERF` | 事件监听器、定时器、Observer 与在途请求必须在卸载或作用域结束时对称释放 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-perf-003) |
| `FE-PERF-004` | 【推荐】 | 14 | `PERF` | 让首屏关键资源尽早被发现，延后屏外开销 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-perf-004) |
| `FE-PERF-005` | 【参考】 | 14 | `PERF` | 把输入延迟追到长任务、列表渲染或模块加载 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-perf-005) |
| `FE-SEC-001` | 【强制】 | 15 | `SEC` | 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-001) |
| `FE-SEC-002` | 【强制】 | 15 | `SEC` | 严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-002) |
| `FE-SEC-003` | 【强制】 | 15 | `SEC` | 把登录回跳和跳转参数限制在获准目标内 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-003) |
| `FE-SEC-004` | 【强制】 | 15 | `SEC` | 区分登录凭据、跨站写入防护与资源授权 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-004) |
| `FE-SEC-005` | 【强制】 | 15 | `SEC` | 对文件接收、读取和预览分别设防 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-005) |
| `FE-SEC-006` | 【推荐】 | 15 | `SEC` | 为第三方脚本限定权限、数据和退出路径 | 人工评审 | 仅人工评审 | [08-perf-security.md](08-perf-security.md#fe-sec-006) |
| `FE-ENG-001` | 【强制】 | 16 | `ENG` | 锁定受支持的 Node LTS 与包管理器范围并通过单一锁文件保障可复现安装 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-eng-001) |
| `FE-ENG-002` | 【推荐】 | 16 | `ENG` | 明确构建编译目标、运行时能力与环境变量边界并审慎引入第三方依赖 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-eng-002) |
| `FE-ENG-003` | 【推荐】 | 16 | `ENG` | 按实际安装边界评估依赖和升级 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-eng-003) |
| `FE-ENG-004` | 【强制】 | 16 | `ENG` | 从最终部署清单核对环境值和源码映射 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-eng-004) |
| `FE-ARCH-001` | 【推荐】 | 17 | `ARCH` | 明确领域模块边界、单向依赖与稳定公共导出入口 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-arch-001) |
| `FE-ARCH-002` | 【参考】 | 17 | `ARCH` | 按真实依赖与复用边界选择仓型隔离策略并优先渐进演进 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-arch-002) |
| `FE-ARCH-003` | 【推荐】 | 17 | `ARCH` | 把地址、请求和页面状态的裁决分开 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-arch-003) |
| `FE-ARCH-004` | 【推荐】 | 17 | `ARCH` | 以消费者行为约束设计系统的变更 | 人工评审 | 仅人工评审 | [09-engineering-architecture.md](09-engineering-architecture.md#fe-arch-004) |
| `FE-TEST-001` | 【参考】 | 18 | `TEST` | 使用可控 Promise 构造稳定的异步时序测试 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-test-001) |
| `FE-TEST-002` | 【强制】 | 18 | `TEST` | 自动化测试围绕用户可见行为与真实契约断言并严守 Mock 边界 | 单元测试 + 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-test-002) |
| `FE-TEST-003` | 【推荐】 | 18 | `TEST` | 按可能出错的位置选择测试层次 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-test-003) |
| `FE-TEST-004` | 【强制】 | 18 | `TEST` | 用独立读回验证写入和重复副作用 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-test-004) |
| `FE-TEST-005` | 【参考】 | 18 | `TEST` | 分开控制页面时钟和请求完成顺序 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-test-005) |
| `FE-AGT-001` | 【强制】 | 19 | `AGT` | AI 交付必须区分已验证结果和未验证行为 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-001) |
| `FE-AGT-002` | 【强制】 | 19 | `AGT` | AI 编写或修改前端代码前必须核对目标工程技术栈与既有设计体系 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-002) |
| `FE-AGT-003` | 【强制】 | 19 | `AGT` | AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案 | 浏览器测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-003) |
| `FE-AGT-004` | 【强制】 | 19 | `AGT` | 逐个追踪真实动作、数据来源和完成凭据 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-004) |
| `FE-AGT-005` | 【强制】 | 19 | `AGT` | 先查复用和影响范围，再接受生成的改动 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-005) |
| `FE-AGT-006` | 【强制】 | 19 | `AGT` | 让独立审核、授权修复与复验各有依据 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-agt-006) |
| `FE-GATE-001` | 【强制】 | 20 | `GATE` | 自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-gate-001) |
| `FE-GATE-002` | 【强制】 | 20 | `GATE` | 质量门禁必须通过正反例夹具、有效配置探针与真实非零退出码防伪 | 单元测试 + 人工评审 | 部分自动覆盖（需辅以测试/人工评审） | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-gate-002) |
| `FE-GATE-003` | 【强制】 | 20 | `GATE` | 把检查结果绑定到候选、范围和执行条件 | 人工评审 | 仅人工评审 | [10-testing-ai-gates.md](10-testing-ai-gates.md#fe-gate-003) |

## 按业务词查找 / Find by keyword

- [FE-GEN-001](01-foundations-html-css.md#fe-gen-001) · 空值合并 · 逻辑或 · 假值覆盖 · 默认值回退 · nullish · 零值丢失 · nullish coalescing · logical or · falsy fallback · default value · zero value bug
- [FE-GEN-002](01-foundations-html-css.md#fe-gen-002) · 语义化命名 · 魔法常量 · 卫语句 · 嵌套复杂度 · 意图注释 · 可读性 · semantic naming · magic constants · guard clause · nesting depth · intent comments · maintainability
- [FE-GEN-003](01-foundations-html-css.md#fe-gen-003) · 函数职责 · 纯函数 · 副作用 · 重复执行 · 刷新失败 · pure function · side effect · command · failed refresh
- [FE-GEN-004](01-foundations-html-css.md#fe-gen-004) · 重复逻辑 · 过度抽象 · 无意义包装 · 重复造轮子 · duplicate logic · overengineering · wrapper · shared policy
- [FE-GEN-005](01-foundations-html-css.md#fe-gen-005) · 防御性编程 · 可选链 · 权限未加载 · 缺失字段 · 默认放行 · defensive programming · optional chaining · missing permission · fail closed
- [FE-HTML-001](01-foundations-html-css.md#fe-html-001) · 按钮类型 · 表单提交 · 意外提交 · Auto状态 · 非提交按钮 · button type · form submit · accidental submission · auto state · html button
- [FE-HTML-002](01-foundations-html-css.md#fe-html-002) · 语义化HTML · 原生按钮 · 表单label · 重复ID · 标签关联错误 · 伪按钮 · 可访问名称 · placeholder陷阱 · semantic html · native button · form label · duplicate id · div button antipattern · accessible name · placeholder
- [FE-HTML-003](01-foundations-html-css.md#fe-html-003) · 标题层级 · 页面大纲 · 文档结构 · 阅读顺序 · heading hierarchy · document outline · reading order
- [FE-HTML-004](01-foundations-html-css.md#fe-html-004) · 替代文本 · 装饰图 · 图片链接 · 图表 · 视频字幕 · 音频文字稿 · alt text · decorative image · chart data · captions · audio description
- [FE-HTML-005](01-foundations-html-css.md#fe-html-005) · 交互嵌套 · 事件冒泡 · 事件委托 · 默认行为 · 整行点击 · nested interactive elements · event delegation · stopPropagation · preventDefault
- [FE-HTML-006](01-foundations-html-css.md#fe-html-006) · 原生表单 · 回车提交 · 表单归属 · 外置按钮 · 提交者 · form owner · implicit submission · requestSubmit · submitter · native validation
- [FE-CSS-001](01-foundations-html-css.md#fe-css-001) · 重复属性 · 样式覆盖 · 浏览器回退 · Stylelint · 声明块 · duplicate properties · css fallback · stylelint · cascade · declaration block
- [FE-CSS-002](01-foundations-html-css.md#fe-css-002) · 简写覆盖长写 · 响应式重排 · 320px视口 · 横向溢出 · 现代布局 · min-width: 0 · shorthand override · responsive reflow · 320px viewport · horizontal overflow · css grid flexbox · wcag reflow
- [FE-CSS-003](01-foundations-html-css.md#fe-css-003) · CSS自定义属性 · 语义令牌 · 样式作用域 · 禁止滥用important · 选择器特异度 · 级联层 · css custom properties · design tokens · style scoping · css specificity · important abuse · cascade layers
- [FE-CSS-004](01-foundations-html-css.md#fe-css-004) · 弹性布局 · 网格 · 长译文 · 长文本截断 · 溢出 · 文件名 · flex wrap · grid tracks · long translation · ellipsis · overflow
- [FE-CSS-005](01-foundations-html-css.md#fe-css-005) · 浮层遮挡 · 层叠上下文 · 弹层被裁剪 · 定位 · 层级 · stacking context · z-index · top layer · clipping · overlay
- [FE-CSS-006](01-foundations-html-css.md#fe-css-006) · 主题切换 · 禁用状态 · 悬停 · 聚焦 · 减少动效 · 深浅主题 · dark mode · disabled state · focus visible · hover · reduced motion
- [FE-CSS-007](01-foundations-html-css.md#fe-css-007) · 动态视口 · 安全区域 · 软键盘遮挡 · 底部按钮 · 移动端布局 · dynamic viewport · safe area · virtual keyboard · dvh · sticky footer
- [FE-JS-001](02-javascript-typescript.md#fe-js-001) · finally控制流 · 吞掉异常 · 覆盖返回值 · no-unsafe-finally · 完成记录 · 错误传播 · unsafe finally · control flow · swallowed exception · no-unsafe-finally · completion record · try finally
- [FE-JS-002](02-javascript-typescript.md#fe-js-002) · 严格相等 · eqeqeq · 隐式类型转换 · Promise并发 · Promise.allSettled · 静默吞错 · strict equality · eqeqeq smart · type coercion · promise concurrency · promise allSettled · swallowed error
- [FE-JS-003](02-javascript-typescript.md#fe-js-003) · 闭包 · 作用域 · 引用语义 · 原地排序 · 浅拷贝 · 快照 · closure · lexical scope · mutation · shallow copy · sort in place
- [FE-JS-004](02-javascript-typescript.md#fe-js-004) · 微任务 · 事件循环 · 并发上限 · 批量加载 · 卡顿 · event loop · microtask · bounded concurrency · yielding
- [FE-JS-005](02-javascript-typescript.md#fe-js-005) · 金额精度 · 浮点误差 · 大整数 · 舍入 · 分转元 · 订单号 · currency precision · floating point · safe integer · rounding · large ID
- [FE-JS-006](02-javascript-typescript.md#fe-js-006) · 时区 · 日期偏移 · 跨日 · 夏令时 · 时间戳 · 日期筛选 · date-only · time zone · timestamp · daylight saving · calendar day
- [FE-JS-007](02-javascript-typescript.md#fe-js-007) · 模块副作用 · 初始化 · 导入即执行 · 监听器泄漏 · 卸载清理 · module side effects · initialization · import time · dispose · subscription
- [FE-TS-001](02-javascript-typescript.md#fe-ts-001) · 悬空Promise · 未处理拒绝 · ignoreVoid · 异步错误处理 · 类型感知检查 · floating promises · unhandled rejection · no-floating-promises · ignoreVoid · typescript-eslint
- [FE-TS-002](02-javascript-typescript.md#fe-ts-002) · unknown类型 · 禁止any · 类型收窄 · 可辨识联合 · 穷尽性检查 · 类型谓词 · unknown type · no-explicit-any · type narrowing · discriminated union · exhaustiveness check · type predicate
- [FE-TS-003](02-javascript-typescript.md#fe-ts-003) · 严格模式 · 非空断言 · 类型断言 · 索引越界 · 配置未命中 · strict mode · non-null assertion · strictNullChecks · noUncheckedIndexedAccess · tsconfig
- [FE-TS-004](02-javascript-typescript.md#fe-ts-004) · 可选属性 · 清空字段 · 增量更新 · 空字符串 · 字段缺失 · optional property · partial update · exactOptionalPropertyTypes · omitted field · null vs undefined
- [FE-TS-005](02-javascript-typescript.md#fe-ts-005) · 泛型推导 · 类型体操 · 泛型滥用 · 接口解码 · generic inference · type parameter · type gymnastics · decoder
- [FE-CMP-001](03-components-react.md#fe-cmp-001) · 单一权威状态源 · 派生状态 · 冗余状态 · 状态漂移 · computed · 单向状态模型 · single source of truth · derived state · redundant state · state drift · computed state · minimal state
- [FE-CMP-002](03-components-react.md#fe-cmp-002) · 单一职责 · 单向数据流 · 组件契约 · 公共组件API · 禁止修改props · 组件复用 · 避免平行封装 · single responsibility · unidirectional data flow · component contract · immutable props · component reuse · avoid parallel wrappers
- [FE-CMP-003](03-components-react.md#fe-cmp-003) · 列表稳定身份 · 行号错位 · 批量选择 · 分页勾选 · 虚拟列表 · stable key · row identity · bulk selection · selection drift · virtual list
- [FE-CMP-004](03-components-react.md#fe-cmp-004) · 受控组件 · 非受控 · 未保存草稿 · 表单回填 · 编辑冲突 · controlled input · uncontrolled · default value · dirty draft · background refresh
- [FE-CMP-005](03-components-react.md#fe-cmp-005) · 缓存失效 · 查询键 · 切换账号 · 列表刷新 · 脏数据 · cache invalidation · query key · refetch · stale count · account switch
- [FE-CMP-006](03-components-react.md#fe-cmp-006) · 乐观更新 · 回滚覆盖 · 结果未知 · 失败恢复 · 并发写入 · optimistic update · rollback · unknown outcome · reconciliation
- [FE-REACT-001](03-components-react.md#fe-react-001) · React渲染纯度 · 幂等渲染 · 不可变Props · 不可变State · 渲染副作用 · StrictMode · react render purity · idempotent render · immutable props · immutable state · side effects in render · local mutation
- [FE-REACT-002](03-components-react.md#fe-react-002) · Rules of Hooks · Hooks顶层调用 · React 19 use API · 条件调用例外 · 自定义Hook命名 · Suspense边界 · rules of hooks · top-level hooks · react 19 use api · conditional use exception · custom hooks · suspense boundary
- [FE-REACT-003](03-components-react.md#fe-react-003) · useEffect边界 · 外部系统同步 · 依赖数组完整 · 清理函数 · 避免多余Effect · 过期请求防护 · useEffect · external system sync · exhaustive deps · effect cleanup · derived state · abort controller
- [FE-REACT-004](03-components-react.md#fe-react-004) · React列表错位 · 行内编辑 · 草稿丢失 · 组件重挂载 · react row identity · preserve draft · key reset · nested component
- [FE-REACT-005](03-components-react.md#fe-react-005) · React受控输入 · 输入回跳 · 复选框 · 异步回填 · controlled input · uncontrolled input · caret jump · checked · useDeferredValue
- [FE-REACT-006](03-components-react.md#fe-react-006) · React表格卡顿 · 闭包过期 · 自定义比较 · 重复渲染 · React memo · stale callback · custom comparator · render profiling
- [FE-VUE-001](04-vue-angular-svelte.md#fe-vue-001) · Vue计算属性纯净 · 禁止修改Props · 单向数据流 · defineEmits · defineModel · 无副作用派生 · vue computed purity · no mutating props · unidirectional data flow · defineEmits · defineModel · side-effect free getter
- [FE-VUE-002](04-vue-angular-svelte.md#fe-vue-002) · Vue侦听器清理 · onWatcherCleanup · onCleanup · 同步注册清理 · 过期请求取消 · Vue 3.5 · vue watcher cleanup · onWatcherCleanup · onCleanup · synchronous cleanup registration · abort stale request · watchEffect teardown
- [FE-VUE-003](04-vue-angular-svelte.md#fe-vue-003) · Vue列表错位 · 分组行 · 列表重排 · 属性稳定 · template v-for · keyed fragments · Vue props stability
- [FE-VUE-004](04-vue-angular-svelte.md#fe-vue-004) · Vue双向绑定 · 首次提交为空 · 默认值不同步 · 命名模型 · defineModel · named v-model · model default desync · update event
- [FE-VUE-005](04-vue-angular-svelte.md#fe-vue-005) · Vue页面缓存 · 停用不卸载 · 后台轮询 · 重复监听 · KeepAlive · onActivated · onDeactivated · cached instance
- [FE-ANG-001](04-vue-angular-svelte.md#fe-ang-001) · Angular Signals · computed纯派生 · effect副作用边界 · 禁止级联写状态 · linkedSignal · asReadonly · angular signals · computed signal · effect side effects · cascading signal writes · linkedSignal · asReadonly
- [FE-ANG-002](04-vue-angular-svelte.md#fe-ang-002) · DestroyRef · takeUntilDestroyed · 依赖注入上下文 · strictTemplates · Angular 22版本矩阵 · 订阅泄漏防护 · DestroyRef · takeUntilDestroyed · injection context · strictTemplates · angular 22 compatibility · subscription teardown
- [FE-ANG-003](04-vue-angular-svelte.md#fe-ang-003) · Angular列表复用 · 订单明细 · 重复商品 · 跟踪键 · Angular @for track · duplicate keys · view reuse · line identity
- [FE-ANG-004](04-vue-angular-svelte.md#fe-ang-004) · Angular双向绑定 · 模型输入 · 重复提交 · 父子通信 · Angular model input · two-way binding · valueChange · writable signal
- [FE-ANG-005](04-vue-angular-svelte.md#fe-ang-005) · Angular搜索失效 · 清空后回显 · 切换请求 · 错误后重试 · switchMap · catchError · RxJS cancellation · HttpClient · search after error
- [FE-SVELTE-001](04-vue-angular-svelte.md#fe-svelte-001) · Svelte 5 Runes · $state响应式状态 · $derived纯净派生 · 禁止混用$: · 存量迁移边界 · state_unsafe_mutation · svelte 5 runes · $state · $derived · legacy reactive statements · runes mode boundary · pure derivation
- [FE-SVELTE-002](04-vue-angular-svelte.md#fe-svelte-002) · Svelte $effect · 清理函数teardown · 禁止同步派生状态 · 同步依赖追踪 · 外部副作用 · 过期请求防护 · svelte $effect · effect teardown · no derived state in effect · synchronous dependency tracking · external side effects · abort controller
- [FE-SVELTE-003](04-vue-angular-svelte.md#fe-svelte-003) · Svelte附件排序 · 重建预览 · 局部重置 · keyed each · Svelte key block · remount preview
- [FE-SVELTE-004](04-vue-angular-svelte.md#fe-svelte-004) · Svelte表单取消 · 双向绑定 · 组件回调 · 误改父级 · $bindable · Svelte callback props · cancel edit · prop ownership
- [FE-SVELTE-005](04-vue-angular-svelte.md#fe-svelte-005) · Svelte大表格 · 原地修改不刷新 · 深层代理 · $state.raw · replace snapshot · Svelte deep reactivity
- [FE-SSR-001](05-ssr-meta-frameworks.md#fe-ssr-001) · SSR请求隔离 · 禁止模块级用户态 · 水合一致性 · Hydration Mismatch · 确定性渲染 · 跨用户串号防护 · ssr request isolation · server module global state · hydration mismatch · deterministic rendering · cross-user data leak · universal rendering
- [FE-SSR-002](05-ssr-meta-frameworks.md#fe-ssr-002) · Next.js App Router · Server Components · use client边界 · 跨边界序列化 · DTO最小投影 · Pages Router区分 · nextjs app router · react server components · use client boundary · props serialization · server-only guard · pages router distinction
- [FE-SSR-003](05-ssr-meta-frameworks.md#fe-ssr-003) · Nuxt 4数据获取 · useFetch · useAsyncData · SSR Payload复用 · 避免重复请求 · 固定键 · 监听刷新 · $fetch边界 · nuxt 4 data fetching · useFetch · useAsyncData · ssr payload reuse · double fetching · shared state · reactive keys · $fetch boundary
- [FE-SSR-004](05-ssr-meta-frameworks.md#fe-ssr-004) · SvelteKit状态管理 · 禁止服务端模块共享状态 · load请求隔离 · Svelte Context · setContext与getContext · Svelte 5 Runes隔离 · sveltekit state management · no shared server state · load function isolation · svelte context · setContext getContext · svelte 5 runes ssr
- [FE-SSR-005](05-ssr-meta-frameworks.md#fe-ssr-005) · SSR缓存串号 · 切换账号 · 个性化页面 · 私有缓存 · 共享缓存 · SSR cache isolation · cross-user data · private cache · no-store · account switch
- [FE-SSR-006](05-ssr-meta-frameworks.md#fe-ssr-006) · Next路由参数 · 重复页码 · 页面加载 · 站内导航 · Next.js searchParams · loading.tsx · route segment · interruptible navigation
- [FE-SSR-007](05-ssr-meta-frameworks.md#fe-ssr-007) · 保存后列表没更新 · 缓存失效 · 汇总过期 · 写后回读 · stale list after save · invalidate · refreshNuxtData · revalidatePath · read after write
- [FE-API-001](06-api-async.md#fe-api-001) · 数据契约 · 运行时校验 · HTTP状态码 · 媒体类型 · 请求构造 · 响应体读取 · AbortSignal · 类型收窄 · 非法JSON · 类型断言 · data contract · runtime validation · fetch response · Content-Type · media type · request construction · abort reason · body read error · type narrowing · invalid json · type assertion
- [FE-API-002](06-api-async.md#fe-api-002) · 防重复提交 · 非幂等写操作 · 请求超时 · 响应体超时 · 禁止盲重试 · 幂等键 · 结果未确认 · AbortSignal · duplicate submission guard · non-idempotent mutation · request timeout · body read timeout · no blind retry · idempotency key · outcome uncertain · abortsignal
- [FE-API-003](06-api-async.md#fe-api-003) · 游标分页 · 空页续查 · 列表筛选 · 稳定排序 · 清空筛选 · 末页 · 分页查询 · cursor pagination · query filters · sort order · page token · empty page
- [FE-API-004](06-api-async.md#fe-api-004) · 前后端契约 · 金额精度 · 长整型 · 空值 · 枚举 · 部分更新 · 字段映射 · integer precision · wire contract · unknown enum · patch semantics · missing fields
- [FE-API-005](06-api-async.md#fe-api-005) · 登录失效 · 会话过期 · 权限拒绝 · 并发刷新 · 权限不足 · 401 · 403 · session expiry · unauthorized · forbidden · token refresh · permission denied
- [FE-API-006](06-api-async.md#fe-api-006) · 批量操作 · 部分成功 · 批量审批 · 失败重试 · 结果未知 · 批量导入 · partial success · batch update · item reconciliation · pending job · failed rows
- [FE-API-007](06-api-async.md#fe-api-007) · 文件上传 · 分片上传 · 上传失败 · 上传进度 · 附件 · 取消上传 · file upload · multipart boundary · attachment · upload cancellation · resumable upload
- [FE-API-008](06-api-async.md#fe-api-008) · 文件下载 · 下载失败 · 导出报表 · 对象URL · 资源释放 · 文件预览 · file download · export report · blob URL · revokeObjectURL · file preview
- [FE-ASYNC-001](06-api-async.md#fe-async-001) · 竞态条件 · 过期请求 · 乱序响应 · AbortController · 请求代次 · 加载态保护 · race condition · stale response · out-of-order async · abort controller · request sequence · loading state
- [FE-A11Y-001](07-ux-a11y.md#fe-a11y-001) · 弹窗焦点恢复 · 键盘导航 · 可见焦点 · 焦点恢复 · 无障碍 · focus-visible · 键盘陷阱 · WCAG · modal dialog · keyboard navigation · focus visible · focus management · accessibility · wcag 2.2 · keyboard trap · native controls
- [FE-A11Y-002](07-ux-a11y.md#fe-a11y-002) · 状态消息 · 辅助技术 · aria-live · role=status · role=alert · 无障碍播报 · status messages · assistive technology · aria-live · role status · role alert · wcag 4.1.3
- [FE-A11Y-003](07-ux-a11y.md#fe-a11y-003) · 响应式重排 · 320px · 二维滚动 · 减少动效 · prefers-reduced-motion · WCAG 1.4.10 · 窄屏可用性 · reflow · 320px viewport · two-dimensional scrolling · prefers-reduced-motion · reduced motion · wcag 1.4.10 · responsive accessibility
- [FE-A11Y-004](07-ux-a11y.md#fe-a11y-004) · 下拉框 · 菜单按钮 · 组合框 · 搜索建议 · 键盘操作 · 下拉菜单 · menu button · dropdown · combobox · autocomplete · keyboard navigation
- [FE-A11Y-005](07-ux-a11y.md#fe-a11y-005) · 选项卡 · 标签页 · 方向键 · 键盘焦点 · 面板切换 · tabs · tablist · manual activation · arrow keys · tabpanel
- [FE-A11Y-006](07-ux-a11y.md#fe-a11y-006) · 可访问名称 · 对比度 · 深色模式 · 颜色 · 图标按钮 · 读屏 · accessible name · contrast ratio · dark mode · label in name · icon button
- [FE-A11Y-007](07-ux-a11y.md#fe-a11y-007) · 触控目标 · 移动端适配 · 软键盘 · 窄屏 · 底部操作栏 · 拖拽排序 · touch target · virtual keyboard · mobile form · dragging alternative · sticky footer
- [FE-A11Y-008](07-ux-a11y.md#fe-a11y-008) · 抽屉 · 焦点接续 · 侧栏 · 弹窗 · 模态与非模态 · 还焦 · drawer · focus restoration · non-modal panel · modal dialog · breakpoint
- [FE-UX-001](07-ux-a11y.md#fe-ux-001) · 错误恢复 · 保留上下文 · 重试入口 · 空状态区分 · 交互体验 · error recovery · preserve context · retry action · empty state · user experience
- [FE-UX-002](07-ux-a11y.md#fe-ux-002) · 表单校验 · 错误定位 · 提交中状态 · 重复提交防护 · aria-describedby · aria-invalid · 业务表单 · form validation · error association · submitting state · duplicate submission guard · aria-describedby · aria-invalid · business form
- [FE-UX-003](07-ux-a11y.md#fe-ux-003) · 信息层级 · 主次操作 · 按钮文案 · 冗余说明 · 卡片 · 视觉干扰 · visual hierarchy · primary action · button copy · clutter · dashboard
- [FE-UX-004](07-ux-a11y.md#fe-ux-004) · 未保存离开 · 取消编辑 · 草稿恢复 · 离开提醒 · 返回拦截 · unsaved changes · dirty form · discard draft · beforeunload · navigation guard
- [FE-UX-005](07-ux-a11y.md#fe-ux-005) · 批量选择 · 表格排序 · 列表稳定身份 · 跨页全选 · 勾选错位 · 批量操作 · bulk selection · sortable table · select all · row identity · cross-page selection
- [FE-UX-006](07-ux-a11y.md#fe-ux-006) · 危险操作 · 删除确认 · 撤销 · 成功反馈 · 二次确认 · 不可逆 · destructive action · undo · confirmation · delete record · irreversible
- [FE-UX-007](07-ux-a11y.md#fe-ux-007) · 国际化 · 多语言 · 双向文本 · 长译文 · 主题切换 · 长文本 · internationalization · localization · RTL · bidirectional text · long translation · theme switching
- [FE-UX-008](07-ux-a11y.md#fe-ux-008) · 加载状态 · 空状态 · 首次使用 · 无结果 · 任务进度 · 操作反馈 · 失败恢复 · empty state · loading state · success feedback · progress · error recovery
- [FE-PERF-001](08-perf-security.md#fe-perf-001) · Web Baseline · 浏览器兼容性 · 渐进增强 · 特性探测 · 构建目标 · 兼容性边界 · web baseline · browser compatibility · progressive enhancement · feature detection · build target · widely available
- [FE-PERF-002](08-perf-security.md#fe-perf-002) · Core Web Vitals · LCP · INP · CLS · 现场数据 · RUM · 实验室测量 · 性能优化 · core web vitals · lcp · inp · cls · rum field data · lab measurement · lighthouse · performance
- [FE-PERF-003](08-perf-security.md#fe-perf-003) · 内存泄漏 · 对称释放 · AbortController · 事件监听器清理 · 定时器回收 · Observer断开 · 僵尸回调 · memory leak · resource disposal · abortcontroller · event listener cleanup · timer cleanup · observer disconnect · zombie callback
- [FE-PERF-004](08-perf-security.md#fe-perf-004) · 图片 · 字体 · 首屏 · 懒加载 · 预加载 · LCP image · font swap · lazy loading · resource priority
- [FE-PERF-005](08-perf-security.md#fe-perf-005) · 长任务 · 大列表 · 虚拟滚动 · 代码拆分 · 包体积 · long task · virtual list · code splitting · bundle size
- [FE-SEC-001](08-perf-security.md#fe-sec-001) · XSS防护 · 纯文本渲染 · textContent · innerHTML · dangerouslySetInnerHTML · v-html · 白名单净化 · xss prevention · plain text rendering · textcontent · innerhtml · dangerouslysetinnerhtml · html sanitization · allowlist
- [FE-SEC-002](08-perf-security.md#fe-sec-002) · 前端密钥安全 · 公开环境变量 · 构建产物边界 · noopener noreferrer · 日志脱敏 · 凭据保护 · 前端安全 · frontend secrets · public env vars · bundle exposure · noopener noreferrer · log redaction · credential boundary · frontend security
- [FE-SEC-003](08-perf-security.md#fe-sec-003) · 登录回跳 · 开放重定向 · 外链 · 白名单 · return URL · open redirect · deep link
- [FE-SEC-004](08-perf-security.md#fe-sec-004) · 会话 · 跨域 · 权限 · 本地存储 · 跨站请求 · CSRF · CORS · HttpOnly · session cookie · localStorage
- [FE-SEC-005](08-perf-security.md#fe-sec-005) · 附件 · 文件预览 · 下载授权 · 上传安全 · file preview · attachment · content type · upload security
- [FE-SEC-006](08-perf-security.md#fe-sec-006) · 第三方脚本 · 埋点 · 供应链 · 完整性 · third party script · analytics · SRI · CSP
- [FE-ENG-001](09-engineering-architecture.md#fe-eng-001) · Node LTS · 锁文件 · npm ci · 可复现构建 · 包管理器 · 禁止强装 · node lts · lockfile · npm ci · reproducible build · package manager · no legacy peer deps
- [FE-ENG-002](09-engineering-architecture.md#fe-eng-002) · 构建目标 · 运行时能力 · Baseline · 环境变量边界 · 第三方依赖治理 · 开源许可证 · build target · runtime capability · web platform baseline · env variable boundary · dependency governance · license compliance
- [FE-ENG-003](09-engineering-architecture.md#fe-eng-003) · 依赖治理 · 许可证 · 升级 · 锁文件 · dependency review · license · peer dependencies · upgrade
- [FE-ENG-004](09-engineering-architecture.md#fe-eng-004) · 环境变量 · 源码映射 · 生产构建 · 产物 · source map · sourcemap · production build · environment variable
- [FE-ARCH-001](09-engineering-architecture.md#fe-arch-001) · 模块边界 · 单向依赖 · 公共导出入口 · 深层导入 · 循环依赖 · 架构分层 · module boundary · unidirectional dependency · public exports · deep internal import · circular dependency · layered architecture
- [FE-ARCH-002](09-engineering-architecture.md#fe-arch-002) · Monorepo · Workspace · 独立子工程隔离 · 渐进演进 · 存量迁移 · 仓库拓扑 · monorepo · workspace · subproject isolation · incremental evolution · legacy migration · repository topology
- [FE-ARCH-003](09-engineering-architecture.md#fe-arch-003) · 路由 · 页面组织 · 请求层 · 状态层 · 历史回退 · routing · request layer · view state · browser history
- [FE-ARCH-004](09-engineering-architecture.md#fe-arch-004) · 设计系统 · 公共组件 · 跨入口 · 回归 · design system · shared component · consumer regression
- [FE-TEST-001](10-testing-ai-gates.md#fe-test-001) · 可控Promise · 异步时序测试 · Deferred · 确定性测试 · 乱序验证 · Vitest · controllable promise · deferred promise · deterministic async test · race condition testing · vitest · playwright route
- [FE-TEST-002](10-testing-ai-gates.md#fe-test-002) · 用户可见行为断言 · 测试隔离 · Mock边界 · 真实浏览器E2E · 禁止路由吞错 · Playwright · user-visible assertions · test isolation · mock boundary · real browser e2e · route error handling · playwright
- [FE-TEST-003](10-testing-ai-gates.md#fe-test-003) · 测试分层 · 组件测试 · 集成测试 · 焦点循环 · 窄屏 · test pyramid · component test · integration test · focus trap
- [FE-TEST-004](10-testing-ai-gates.md#fe-test-004) · 真实写入 · 业务终态 · 回执丢失 · 副作用 · postcondition · read back · lost receipt · side effect
- [FE-TEST-005](10-testing-ai-gates.md#fe-test-005) · 防抖 · 时钟 · 固定等待 · 乱序 · debounce · fake timers · clock · race condition
- [FE-AGT-001](10-testing-ai-gates.md#fe-agt-001) · AI交付 · 验证证据 · 未验证披露 · 禁止夸大 · 独立审核 · 真实性红线 · ai delivery · verification evidence · unverified disclosure · honesty guardrail · auditability
- [FE-AGT-002](10-testing-ai-gates.md#fe-agt-002) · AI协同 · 环境核对 · Step-0 · 禁止猜测技术栈 · 复用设计变量 · 禁止平行体系 · ai collaboration · preflight verification · stack detection · design tokens reuse · no parallel ui system · agentskills
- [FE-AGT-003](10-testing-ai-gates.md#fe-agt-003) · AI生成界面 · 完整五态 · 禁止死按钮 · 禁止虚假保存 · 键盘可访问性 · 去装饰化文案 · ai generated ui · five ui states · no dead buttons · no fake save · keyboard operability · concise ui copy
- [FE-AGT-004](10-testing-ai-gates.md#fe-agt-004) · 假保存 · 假上传 · 假删除 · 假导出 · 假数据 · 无效按钮 · 业务结果 · fake save · fake upload · fake export · dead button · mock data · false success
- [FE-AGT-005](10-testing-ai-gates.md#fe-agt-005) · 重复封装 · 内联样式 · 过度重构 · 裁剪页面 · 徽章 · 版本错配 · scope creep · duplicate client · inline style · clipping · design tokens
- [FE-AGT-006](10-testing-ai-gates.md#fe-agt-006) · 独立审核 · 只读 · 复验 · 关闭条件 · 弱化断言 · 虚假通过 · read-only review · retest · weakened assertions · evidence
- [FE-GATE-001](10-testing-ai-gates.md#fe-gate-001) · 唯一事实源 · 检查器映射 · 覆盖程度标注 · 门禁矩阵 · 禁止夸大覆盖 · 人工评审边界 · single source of truth · checker mapping · coverage honesty · gate matrix · no coverage overclaiming · manual review boundary
- [FE-GATE-002](10-testing-ai-gates.md#fe-gate-002) · 质量门禁防伪 · 正反例夹具 · 有效配置探针 · 非零退出码 · 禁止假通过 · 禁止降级忽略 · quality gate anti-falsification · paired fixtures · effective config probe · non-zero exit code · no false green · no silent ignore
- [FE-GATE-003](10-testing-ai-gates.md#fe-gate-003) · 质量门禁 · 选择性测试 · 跳过 · 断言弱化 · 假通过 · test filtering · false green · test discovery · quality gate
