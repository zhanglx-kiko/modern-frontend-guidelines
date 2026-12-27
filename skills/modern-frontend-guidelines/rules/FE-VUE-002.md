# FE-VUE-002 · Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect

**执行摘要** 在 Vue watch 与 watchEffect 异步副作用中同步注册清理回调并守护状态提交点。

> v0.1.0 · 【强制】 · Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5+ (Vue 3.0-3.4 uses onCleanup parameter)

**场景信号** Vue watch / watchEffect 监听路由参数、查询关键词或选中 ID 发起异步数据拉取；在侦听器中管理定时器、事件监听、WebSocket 或第三方实例清理

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-VUE-002 原条款](../references/04-vue-angular-svelte.md#fe-vue-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-VUE-002`。

## 验证方法

单元测试 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对侦听器创建时的归属。组件卸载后再改变共享输入，确认没有新请求，已有请求的迟到结果也不能再提交。
- 核对 Vue 3.5+ 模块中调用 onWatcherCleanup() 是否位于侦听器回调函数体的第一个 await 之前（同步阶段），未在异步恢复后或嵌套微任务中调用
- 核对需兼容 Vue 3.0-3.4 的公共包或组件是否位于独立模块且仅使用回调参数 onCleanup，未静态导入 Vue 3.5 专属 API onWatcherCleanup

**例外** 仅当侦听器内部执行纯同步、无持久外部资源分配的一次性动作（如写入同步日志或一次性焦点移动）时，无需注册清理回调。

**关联规则** [FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-API-001](./FE-API-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-VUE-001](./FE-VUE-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
