# FE-SVELTE-001 · Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax

**执行摘要** 在 Svelte 5 Runes 模式下使用 $state 与纯净 $derived 建模并禁止混用旧版 $:。

> v1.0.1 · 【强制】 · Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.

**适用** 宿主 browser/node/universal；阶段 authoring/build/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x

**场景信号** Svelte 5 Runes 模式组件的本地响应式状态、属性与派生值声明；跨组件共享响应式模块（.svelte.ts / .svelte.js）及从 Svelte 4 渐进迁移

## 正文规定

1. **统一采用 Svelte 5 Runes 建模状态与派生**：
   - 新建与已迁移的 Svelte 5 组件用 `$props()` 声明输入。组件与 `.svelte.ts` / `.svelte.js` 响应式模块使用 `$state` 或 `$state.raw` 管理源状态，用 `$derived(expr)` 或 `$derived.by(() => { ... })` 表达派生值。普通模块不能调用组件专属的 `$props()`。
2. **保持 `$derived` / `$derived.by` 纯净无副作用**：
   - `$derived` 与 `$derived.by` 内部**严禁**修改任何其他 `$state` 变量（Svelte 5 运行期会主动抛出 `state_unsafe_mutation` 错误）、发起异步请求、修改 DOM 或原地变更上游数组/对象（如 `items.sort()`）；
   - 需要排序、反转或分组时，必须先基于副本（如 `[...items].sort(...)`）计算并返回新派生值。
3. **严格区分 Runes 模式与旧版模式边界，禁止混用**：
   - 在 Svelte 5 中，一旦组件使用了任意 Rune（`$state`、`$derived`、`$props`、`$effect` 等）或在工程配置开启 `compilerOptions: { runes: true }`（SvelteKit 3 已移除 `svelte.config.js`，写在 `vite.config` 的 `sveltekit()` 插件选项里；非 Kit 的纯 Vite 项目写在 `svelte.config.js` 或 `svelte()` 插件选项里，不要把 Kit 3 项目引向已失效的配置文件），该组件即进入 **Runes 模式**；
   - **严禁**在同一组件内混用 Runes 与 Svelte 4 旧版语法（`export let`、`$: ...` 反应式语句、`$$props`、`$$restProps`）。`createEventDispatcher` 在 Svelte 5 已弃用，凌霄版新组件使用回调属性。这项选择与编译器禁止 `$:` 的性质不同。
   - 对存量 Svelte 4 组件执行渐进迁移时，必须以**单组件完整迁移**为最小交付单位，禁止半迁移混写。

## 验证方法

人工评审 · 仅人工评审

- 核对所有新建及已迁移 Svelte 5 组件是否统一使用 $props()、$state 与 $derived/$derived.by，未与 export let、$: 或 $$props 混用
- 核对每个 $derived 与 $derived.by 回调是否纯净无副作用，无修改外部 $state、无网络请求、无 DOM 变更，也未原地排序源数组
- 核对大体积只读或整体替换型数据结构（如大列表、不可变表格快照）是否按需使用 $state.raw 避免不必要的深层代理开销

**例外** 存量未迁移的 Svelte 4 组件允许在过渡期整文件维持旧模式，但严禁在同一组件内混用 Runes 与旧版语法，也严禁在 $derived 中执行状态写入。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-SVELTE-002](./FE-SVELTE-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SVELTE-001 原条款](../references/04-vue-angular-svelte.md#fe-svelte-001)，读到下一条规则前停止。
