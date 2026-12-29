---
id: FE-PERF-003
titleZh: 长生命周期事件监听器、定时器、Observer、对象 URL 与在途请求必须在卸载或作用域结束时对称释放
titleEn: Symmetrically dispose event listeners, timers, observers, object URLs, and in-flight requests on unmount or scope exit
summaryEn: Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope.
level: 强制
chapter: '14'
domain: PERF
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+
  browserBaseline: '支持 AbortController、AbortSignal 及 addEventListener signal 选项的现代浏览器与 Node.js 运行时'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - window/document 全局事件监听、定时器、ResizeObserver/IntersectionObserver/MutationObserver 生命周期管理
    - 组件卸载、路由切换与控制器销毁时的在途异步请求中止与僵尸回调防护
sources:
  - key: mdn-revoke
    basis: 对象 URL 结束使用后应撤销。
    boundary: 触发点击不证明下载消费者已经接管。
  - key: whatwg-dom-abortsignal
    basis: 'WHATWG DOM 标准定义了 AbortController 与 AbortSignal（含 aborted、reason 语义），可作为统一取消信号协同解除 addEventListener({ signal }) 事件监听并中止 fetch 等支持信号传播的异步操作。'
    boundary: 'DOM 标准提供取消信号原语，但不会在组件卸载或作用域退出时自动触发 abort()，也无法自动回收未绑定信号的定时器、Observer 或长连接；对称清理仍须由应用代码与框架清理钩子显式落实。'
  - key: lx-engineering-policy
    basis: '凌霄版将事件监听、定时器、Observer、长连接及在途请求的对称释放列为强制工程可靠性条款，用于消除单页应用长期运行后的内存泄漏、重复订阅累加与已销毁视图上的僵尸回调。'
    boundary: '本条为跨框架通用资源治理原则，具体清理入口应结合 React Effect cleanup、Vue onUnmounted/onWatcherCleanup、Angular DestroyRef 或 Svelte $effect teardown 等框架机制协同落地。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '本地自定义规则 lingxiao/no-anonymous-longlived-listener 查 window/document/globalThis 上匿名监听且没给 signal、不是 once:true 的写法，开应用源码、脚本、React 与 Vue script 段，测试块 off（e2e 会注入观测监听）；命名函数、signal、once、局部元素放行。定时器、Observer、对象 URL、在途请求的释放查不到，仍靠评审与卸载测试。'
  checkers:
    - tool: ESLint
      ruleKey: lingxiao/no-anonymous-longlived-listener
      configRef: eslint.config.mjs
      optionsSummary: "'error'（scripts/eslint-rules/ 本地规则；只开应用源码与脚本，测试块 off）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
      excludedScopes:
        - unit-test-ts
  fixtures:
    - fixtures/lint/compliant/fe-perf-003-named-listener.ts
    - fixtures/lint/violations/fe-perf-003-anonymous-listener.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听'
    - '核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑'
    - '核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM'
    - '核查重复挂载或往返切换路由（含开发期严格模式二次执行）不会叠加产生多份重复监听器与重复轮询定时器'
    - '核查对象 URL 是否指定了最后一个消费者，预览替换/清空/销毁时在解除引用后才 revokeObjectURL'
exceptions:
  allowed: true
  summary: '仅当资源明确与应用整个文档生命周期完全一致且具备防重复注册幂等保护时，可随页面整体卸载交由宿主回收。'
  conditions:
    - '应用入口只初始化一次且与整页生命周期严格共存的全局单例监控器（必须通过幂等守卫防止重复绑定）'
    - '绑定在局部短生命周期节点上且使用 { once: true } 的一次性事件监听（若该事件可能长期不触发且闭包持有大对象，仍应配合 signal 显式清理）'
  approvalAndVerification: '单例级常驻资源须在模块注释中注明生命周期归属与防重机制，并通过单元测试确认多次初始化不会叠加注册。'
relatedRules:
  - FE-API-008
  - FE-ASYNC-001
  - FE-REACT-003
  - FE-REACT-007
  - FE-VUE-002
  - FE-ANG-002
  - FE-SVELTE-002
  - FE-PERF-002
  - FE-SEC-005
keywords:
  zh:
    - 内存泄漏
    - 对称释放
    - AbortController
    - 事件监听器清理
    - 定时器回收
    - Observer断开
    - 僵尸回调
  en:
    - memory leak
    - resource disposal
    - abortcontroller
    - event listener cleanup
    - timer cleanup
    - observer disconnect
    - zombie callback
---

## 正文规定

凡注册在长生命周期宿主对象（如 `window`、`document`、全局事件总线、定时调度器或网络层）上的资源，**在组件卸载、面板关闭、路由离开或控制器作用域结束时必须对称释放**：

1. **事件监听器对称解绑**：
   - 在 `window`、`document` 或共享 `EventTarget` 上调用 `addEventListener` 时，优先传入共享 `AbortController` 的 `{ signal }` 选项，卸载时一次集中解绑，或保留稳定函数引用并在清理阶段调用参数一致的 `removeEventListener`；注意旧引擎可能忽略 `signal` 选项而静默失效，基线未覆盖时须先探测（见 `FE-PERF-001`）或用 `removeEventListener` 兜底；
   - 严禁向长生命周期目标注册无法解绑的内联匿名监听器。
2. **定时器与动画帧显式取消**：
   - 所有 `setInterval`、跨视图存活的 `setTimeout` 与 `requestAnimationFrame` 必须保存句柄（短命局部定时器——作用域结束前必然触发且不持有跨视图引用——不在本条范围）并在销毁时调用 `clearInterval`、`clearTimeout`、`cancelAnimationFrame`；
   - 递归式 `setTimeout` 或帧循环在回调入口必须检查销毁/中止标记，防止清理调用后再次续排下一次任务。
3. **Observer 与长连接彻底断开**：
   - `ResizeObserver`、`IntersectionObserver`、`MutationObserver` 与 `PerformanceObserver` 在销毁时必须调用 `disconnect()`；
   - `WebSocket`、`EventSource`、`BroadcastChannel` 调用 `close()`；`Worker` 调用 `terminate()`（它没有 `close()`，那是 Worker 内部的 `self.close()`）；`SharedWorker` 关闭其 `port`（`port.close()`）。
4. **在途请求中止与僵尸回调防护**：
   - 离开当前作用域时必须调用 `AbortController.abort()` 请求取消支持该信号且不再需要的在途工作。取消不能证明服务端停止执行。对不支持取消的任务仍需拦住迟到回写；
   - 在异步回调与 `catch` / `finally` 分支中须先核对 `signal.aborted` 或销毁标记（配合 `FE-ASYNC-001` 的请求代次守卫），严禁向已销毁组件状态或已脱离文档树的 DOM 写入数据，也不得把主动卸载引发的中止误报为用户错误。
5. **清理逻辑必须幂等**：
   - 多次调用 `dispose()` / 清理函数不得抛出异常；组件重复挂载或框架开发期严格模式二次执行时，不得残留旧句柄导致监听器或轮询成倍叠加。

6. **为对象 URL 指定最后一个消费者**。预览替换、清空或面板销毁时，先解除旧资源引用，再调用 `URL.revokeObjectURL()`。预览和下载共用时要等所有消费者结束，不能仅凭触发点击就立即撤销。按 `FE-API-008` 验证实际文件内容与回收时机。

**明确资源属于哪次打开。** 面板每次打开创建独立的取消控制器。关闭时清理该次监听、观察器和定时器。重开时复用已中止的信号会让监听失效。应用级共享订阅应由所有者释放，单个视图只撤销自己的订阅。

## 原因与典型错误后果

单页应用（SPA）的页面会话往往持续数小时甚至全天。如果每次打开抽屉、切换标签页或往返路由都只“注册”不“释放”，宿主对象会持续持有回调函数闭包以及闭包引用的整棵组件状态与分离 DOM 节点（Detached DOM），垃圾回收器无法回收这些内存：

- 反复切换路由十余次后，单个 `resize` 或 `scroll` 事件会同时触发十几个旧回调，页面越来越卡顿甚至标签页内存溢出崩溃；
- 未关闭的 `setInterval` 轮询在页面离开后继续按秒向后端发请求，既浪费流量又在控制台不断刷出“操作已卸载节点”的异常；
- 旧视图在途请求的响应在组件销毁后返回，若未中止且未校验销毁状态，僵尸回调会错误弹窗或污染共享存储。

## 正例

```ts
export interface LiveMonitorOptions {
  target: HTMLElement;
  endpoint: string;
  pollIntervalMs: number;
  onResize: (width: number) => void;
  onData: (payload: unknown) => void;
  onError: (error: unknown) => void;
}

/**
 * 统一托管事件监听、ResizeObserver、轮询定时器与在途请求，返回幂等的 dispose 清理函数。
 */
export function mountLiveMonitor(options: LiveMonitorOptions): () => void {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let disposed = false;

  // 请求代次守卫（FE-ASYNC-001）：只允许最新一轮写回，旧响应不得覆盖新数据；
  // 在途防重入：上一轮没回来时跳过本轮轮询，慢响应下不叠加请求（下一轮定时器会再试）。
  let generation = 0;
  let inFlight = false;
  const refresh = async (): Promise<void> => {
    if (signal.aborted || inFlight) return;
    inFlight = true;
    const mine = ++generation;
    try {
      const response = await fetch(options.endpoint, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      if (!signal.aborted && mine === generation) {
        options.onData(payload);
      }
    } catch (error) {
      // 非中止错误必须有出口，禁止吞掉后让界面停在旧数据且无提示
      if (!signal.aborted && mine === generation) {
        options.onError(error);
      }
    } finally {
      inFlight = false;
    }
  };

  const handleOnline = (): void => {
    void refresh();
  };
  window.addEventListener('online', handleOnline, { signal });

  const observer = new ResizeObserver((entries) => {
    if (signal.aborted) return;
    const width = entries[0]?.contentRect.width;
    if (typeof width === 'number') {
      options.onResize(width);
    }
  });
  observer.observe(options.target);

  const timerId = globalThis.setInterval(() => {
    void refresh();
  }, options.pollIntervalMs);

  void refresh();

  return () => {
    if (disposed) return;
    disposed = true;
    lifecycle.abort();
    observer.disconnect();
    globalThis.clearInterval(timerId);
  };
}
```

## 反例

```ts
// 违规：匿名全局监听、ResizeObserver、setInterval 与在途 fetch 均无清理出口，反复挂载将叠加泄漏
export function mountLeakyMonitor(target: HTMLElement, endpoint: string): void {
  window.addEventListener('resize', () => {
    target.dataset.viewport = String(window.innerWidth);
  });

  const observer = new ResizeObserver(() => {
    target.dataset.observed = 'true';
  });
  observer.observe(target);

  globalThis.setInterval(() => {
    void fetch(endpoint)
      .then((res) => res.json())
      .then((data: unknown) => {
        target.textContent = JSON.stringify(data);
      });
  }, 5000);
}
```

## 例外与不适用条件

- 应用初始化阶段仅绑定一次且明确随整个文档生命周期共存的顶层全局错误收集器，可不单独卸载，但必须通过单例标记保证不会因热更新或多次入口调用重复绑定。
- 挂载在局部短期 DOM 节点上且设置 `{ once: true }` 的一次性事件监听在触发后会自动移除；但若事件可能长期不触发且闭包持有大对象，仍应配合 `AbortSignal` 显式清理。
- 各主流组件框架的专用清理约定与静态检查边界另见 `FE-REACT-007`、`FE-VUE-002`、`FE-ANG-002` 与 `FE-SVELTE-002`。

## 检查方式与覆盖边界

连续打开、关闭再打开。每次触发同一操作，打开时只响应一次，关闭后零次。让旧异步回调迟到，确认它不会把新面板状态清空。

- **静态检查切片（`static`，`partial`）**：本地自定义规则 `lingxiao/no-anonymous-longlived-listener`（`scripts/eslint-rules/`）查 `window`/`document`/`globalThis` 上匿名监听且没给 `signal`、不是 `once: true` 的写法，只开应用源码与脚本，测试块关掉；命名函数、`signal`、`once`、局部元素放行，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：定时器、Observer、对象 URL、在途请求的释放跨函数跨生命周期，静态查不到，仍靠评审与运行期验证。
- **落地验收建议**：在组件和控制器单元测试中显式断言卸载或 `dispose()` 后监听器移除、定时器不再触发、`observer.disconnect()` 与 `signal.aborted === true`；在复杂 SPA 验收阶段结合浏览器 DevTools Memory 面板反复切换路由比对堆快照，排查分离 DOM（Detached DOM）与残留定时器。
