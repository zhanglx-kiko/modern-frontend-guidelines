# FE-PERF-003 · Symmetrically dispose event listeners, timers, observers, object URLs, and in-flight requests on unmount or scope exit

**执行摘要** 长生命周期事件监听器、定时器、Observer、对象 URL 与在途请求必须在卸载或作用域结束时对称释放。

> v1.0.1 · 【强制】 · Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime/test；语言 typescript/javascript (ES2022+)；浏览器 支持 AbortController、AbortSignal 及 addEventListener signal 选项的现代浏览器与 Node.js 运行时

**场景信号** window/document 全局事件监听、定时器、ResizeObserver/IntersectionObserver/MutationObserver 生命周期管理；组件卸载、路由切换与控制器销毁时的在途异步请求中止与僵尸回调防护

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-PERF-003 原条款](../references/08-perf-security.md#fe-perf-003)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-PERF-003`。

## 执行要求摘录

**明确资源属于哪次打开。** 面板每次打开创建独立的取消控制器。关闭时清理该次监听、观察器和定时器。重开时复用已中止的信号会让监听失效。应用级共享订阅应由所有者释放，单个视图只撤销自己的订阅。

## 验证方法

静态检查 + 人工评审（ESLint `lingxiao/no-anonymous-longlived-listener`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听
- 核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑
- 核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM

**例外** 仅当资源明确与应用整个文档生命周期完全一致且具备防重复注册幂等保护时，可随页面整体卸载交由宿主回收。

**关联规则** [FE-API-008](./FE-API-008.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-REACT-003](./FE-REACT-003.md)、[FE-REACT-007](./FE-REACT-007.md)、[FE-VUE-002](./FE-VUE-002.md)、[FE-ANG-002](./FE-ANG-002.md)、[FE-SVELTE-002](./FE-SVELTE-002.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-SEC-005](./FE-SEC-005.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
