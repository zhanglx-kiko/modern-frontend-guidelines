# FE-VUE-005 · Pause view-owned work when a Vue KeepAlive instance deactivates

**执行摘要** 在 KeepAlive 停用时暂停仅属于可见页的工作。

> v1.0.1 · 【推荐】 · Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5.x

**场景信号** 缓存监控页保留筛选条件，但切走后不应继续刷新或监听窗口

## 正文规定

被 `<KeepAlive>` 缓存的页面，区分组件仍在内存与页面仍可见。只服务当前可见页的监听、轮询和订阅应随 `onActivated` 启动，随 `onDeactivated` 停止。`onDeactivated` 在缓存淘汰/组件卸载时亦会调用，故同一释放逻辑同时覆盖停用与移除，无需再在卸载钩子重复释放同一资源（释放须幂等）。启动和释放都要能重复调用，不要同时在挂载和激活时各建一份。

若订阅会发起请求，停用时还要让旧批次失效：每次激活递增代次计数，响应提交前核对代次未变。再次激活后即使筛选条件相同，也不能仅凭 `active === true` 接收上次的迟到结果。

## 验证方法

人工评审 · 仅人工评审

- 重新激活会不会叠加监听，停用期间的结果能否在恢复后误写？

**例外** 任务必须跨页面继续时，将其交给寿命更长的拥有者。

**关联规则** [FE-VUE-002](./FE-VUE-002.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-VUE-005 原条款](../references/04-vue-angular-svelte.md#fe-vue-005)，读到下一条规则前停止。
