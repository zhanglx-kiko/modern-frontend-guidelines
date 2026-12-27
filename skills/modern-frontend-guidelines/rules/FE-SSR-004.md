# FE-SSR-004 · Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context

**执行摘要** SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态。

> v1.0.0 · 【强制】 · Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions, use valid relative or configured #lib imports (since $lib is removed), and share reactive tree state via Svelte Context without stale initial-prop capture.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x；元框架 SvelteKit 3.x

**场景信号** SvelteKit 服务端 load（+page.server.ts / +layout.server.ts）与通用 load 数据隔离；Svelte 5 组件树内使用 Context（setContext / getContext）管理请求级响应式状态及路由复用同步

## 正文规定

**服务端共享模块不得保存用户或请求状态。** 模块级 `let`、`writable` 或 `$state` 在复用同一进程或运行时实例的请求之间可能共享。无论从钩子、加载函数还是 SSR 组件写入，都不能让下一个请求读到当前人的会话、筛选条件或私有查询结果。

1. **按请求读取。** 数据库、私有服务或 `locals` 身份的读取留在服务端：在 `+page.server.ts`/`+layout.server.ts` 的 `load` 里调已授权服务，只返回页面需要的可序列化字段，不写全局状态。服务端端点同样隔离请求。
2. **按组件树共享。** 层级较浅可直接传入页面数据。需要多层共享可写状态时，在组件同步初始化期间为当前渲染树创建实例，使用 `setContext` 注入，后代用 `getContext` 读取。组件可能在同路由导航时复用，向容器传递 `() => data.viewer` 等 getter，让读取跟随当前页面数据。
3. **决定哪些状态值得保留。** 可分享的筛选、排序、分页放 URL。短期草稿要随后退恢复的，先核对敏感性和用户边界再定存放位置，不得默认落模块级变量。本例只保留本批数据内的临时筛选，收到新数据对象后重新使用页面初值。
4. **核对导入路径。** SvelteKit 3.x 不再默认提供 `$lib`。未另配别名时继续导入会触发 `module_removed_lib`。可使用相对路径，或确认 `package.json` 已含 `"imports": { "#lib/*": "./src/lib/*" }` 后使用 `#lib/*`，且导入必须带文件扩展名、源文件是 `.ts` 也写 `.js`（如 `#lib/server/rules-service.js`）：省掉扩展名时 `vite build` 能过、`svelte-check` 会报找不到模块。脚手架可代为配置，不能假定所有项目都有映射。

## 验证方法

类型检查 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对 src/lib/\*.svelte.ts、\*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据
- 核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象
- 核对 SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的 #lib 映射，未残留已移除的 $lib 默认导入

**例外** 服务端模块顶层严禁保存任何用户态或请求态，不设豁免（allowed=false）；以下 conditions 不是豁免，而是本就不属于服务端用户态的情形。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SVELTE-001](./FE-SVELTE-001.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-API-001](./FE-API-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-004 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-004)，读到下一条规则前停止。
