# FE-SVELTE-002 · Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state

**执行摘要** 仅在同步外部副作用时使用 $effect 并返回清理函数。

> v1.0.0 · 【强制】 · Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Svelte 5.x

**场景信号** Svelte 5 组件同步原生 DOM、Canvas、观察者、定时器或第三方外部库实例；根据 Rune 状态变化触发可取消的客户端外部请求并释放资源

## 正文规定

1. **仅在同步外部系统时使用 `$effect`**：`$effect` 仅在浏览器端运行（SSR 不执行），**必须仅用于**将响应式状态同步到 Svelte 之外的外部系统（原生 DOM 节点/Canvas、`ResizeObserver`/`IntersectionObserver`、定时器、浏览器事件监听、第三方图表/编辑器实例、基于参数变化的客户端异步拉取）。
2. **严禁用 `$effect` 同步可由 `$derived` 表达的状态**：
   - 不得声明一个多余的 `$state` 再在 `$effect` 中根据其他 `$state`/`$props` 赋值更新；
   - 由用户点击、输入提交等显式交互引发的业务操作（如提交表单、保存设置）应直接放在事件处理函数中执行，不得通过改写标记状态再由 `$effect` 间接监听触发。
   - 界定：异步请求的加载/结果/错误状态是外部系统同步的结果，可在 `$effect` 内写入（如正例的 `detail`/`loading`/`errorMessage`）；能由现有状态同步推导的值仍必须用 `$derived`，不得借此把派生镜像塞进 `$effect`。
3. **始终返回对称清理（Teardown）函数**：凡在 `$effect` 内部注册事件监听、定时器、观察者、第三方外部实例或发起异步请求，**必须**在 `$effect` 回调末尾 `return () => { ... }` 释放对应资源并中止未完成请求。Svelte 会在依赖变更重新运行 `$effect` 之前以及组件销毁时自动调用该清理函数。
4. **在同步执行阶段显式读取全部依赖**：`$effect` 只自动追踪**同步执行期间**读取的 Rune 状态；位于 `await` 之后或 `setTimeout`/事件回调内部首次读取的 `$state` 不会被注册为依赖。异步型 `$effect` 必须在函数体顶部同步捕获所需依赖，并在清理函数与提交点结合 `AbortController` 与局部 `cancelled` 标志防乱序写回（参见 `FE-ASYNC-001`）。

## 验证方法

人工评审 · 仅人工评审

- 核对所有 $effect 是否确实在同步外部系统，不存在“在 $effect 中读取状态 A 再写入可由 $derived 直接计算的状态 B”的反模式
- 核对每个创建监听器、定时器、Observer、第三方实例或发起请求的 $effect 是否均返回对称清理函数（teardown）
- 核对异步请求型 $effect 是否在同步主体顶部读取了所有依赖 Rune（未把首次读取藏在 await 或 setTimeout 之后导致依赖丢失）

**例外** 需要在 DOM 更新前读取布局信息时可使用 $effect.pre，仅做一次性无句柄外部同步时可不返回清理函数，但禁止借此把派生计算塞入 $effect。

**关联规则** [FE-SVELTE-001](./FE-SVELTE-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SVELTE-002 原条款](../references/04-vue-angular-svelte.md#fe-svelte-002)，读到下一条规则前停止。
