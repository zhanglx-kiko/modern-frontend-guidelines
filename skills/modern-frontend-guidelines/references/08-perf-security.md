<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 14-15 浏览器性能、资源生命周期与前端安全编码

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **5** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-PERF-001` | 【推荐】 | 14 | 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强 | 人工评审 |
| `FE-PERF-002` | 【参考】 | 14 | 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化 | 人工评审 |
| `FE-PERF-003` | 【强制】 | 14 | 事件监听器、定时器、Observer 与在途请求必须在卸载或作用域结束时对称释放 | 人工评审 |
| `FE-SEC-001` | 【强制】 | 15 | 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点 | 人工评审 |
| `FE-SEC-002` | 【强制】 | 15 | 严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界 | 人工评审 |

## 第 14 章 浏览器兼容性、性能优化、资源与内存管理

### FE-PERF-001【推荐】依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强

- **English**: Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines
- **Summary**: Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime / delivery；语言：html / css / javascript / typescript；浏览器说明：以项目明确登记的目标浏览器基线与 Web Platform Baseline（Widely Available / Newly Available）口径为准；场景：引入现代 CSS 属性、DOM/Web API 或运行时能力前的兼容性判定；基于特性探测的渐进增强、轻量化回退与构建目标口径管理
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-CSS-001`、`FE-ENG-002`

#### 正文规定

1. **以明确基线与 Web Baseline 指导特性选型**：
   - 项目应书面登记目标浏览器基线（例如所对标的 Web Platform Baseline 年份或具体引擎版本区间）；
   - 默认优先采用处于 **Baseline Widely Available** 阶段的 Web 平台特性；若业务需要引入 **Newly Available** 或部分引擎尚未普及的特性，必须先核对目标受众占比并提供可控回退方案。
2. **使用特性探测与渐进增强，避免 User-Agent 嗅探**：
   - CSS 层优先利用“先写基础回退声明、再写增强声明”的连续不同值回退（参见 `FE-CSS-001`）或 `@supports (...)` 条件规则实现渐进增强；
   - JavaScript/TypeScript 层应通过运行时特性探测（如 `typeof AbortSignal?.timeout === 'function'`、`'IntersectionObserver' in window`）决定是否启用新 API，严禁靠正则解析 `navigator.userAgent` 猜测引擎能力。
3. **严禁将构建语法目标等同于运行期兼容与实机结论**：
   - `tsconfig.json` 的 `target` 与 Vite/esbuild/Babel 的 `build.target` 主要控制语法降级，**不会自动为旧浏览器补齐缺失的运行时 Web API 或 CSS 特性**；
   - 打包构建成功仅说明语法符合构建工具目标，严禁据此宣称已兼容目标列表中所有浏览器版本，必须与实际在对应引擎完成的测试范围严格区分。
4. **避免为极少数旧环境向全量用户下发重型垫片**：
   - 当某增强特性可通过轻量降级满足核心功能时，优先采用渐进增强而非无条件打包庞大的全局 polyfill，防止拖慢现代浏览器首屏解析与执行性能。

#### 正例

```css
/* CSS 渐进增强：先声明广泛支持的回退值，再声明新单位或使用 @supports 包裹增强布局 */
.page-shell {
  min-height: 100vh;
  min-height: 100dvh;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
}

@supports (container-type: inline-size) {
  .card-shell {
    container-type: inline-size;
  }
}
```

```ts
export interface TimeoutSignalHandle {
  signal: AbortSignal;
  cleanup: () => void;
}

/**
 * 运行时特性探测：优先采用原生 AbortSignal.timeout，不支持时平滑回退到 AbortController + setTimeout。
 */
export function createTimeoutSignal(timeoutMs: number): TimeoutSignalHandle {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return {
      signal: AbortSignal.timeout(timeoutMs),
      cleanup: () => {}
    };
  }

  const controller = new AbortController();
  const timerId = globalThis.setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      globalThis.clearTimeout(timerId);
    }
  };
}
```

#### 反例

```ts
// 违规一：使用脆弱的 User-Agent 字符串猜测浏览器是否支持特定 Web API
function isModernBrowserByUA(): boolean {
  return navigator.userAgent.includes('Chrome/12') || navigator.userAgent.includes('Safari/17');
}

// 违规二：误以为打包器 build.target 通过就代表目标浏览器全量具备运行期 API，未做特性探测与回退
export async function fetchWithUnsafeTimeout(url: string): Promise<Response> {
  if (!isModernBrowserByUA()) {
    throw new Error('请升级浏览器');
  }
  return fetch(url, { signal: AbortSignal.timeout(5000) });
}
```

#### 例外与检查边界

- 明确运行在单一受控客户端内核（如绑定固定版本 Chromium 的 Electron/Tauri 应用或内部统一终端）的工程，可直接以锁定引擎的实际能力矩阵作为判定基线，无需为外部未覆盖浏览器维护额外回退。
- 对于不影响信息获取与任务完成的纯视觉微增强（如细腻圆角、滚动条外观修饰），允许在不支持的浏览器中自然降级忽略，无需额外编写脚本模拟。

- **仅人工评审与目标环境实测（`manual-only`）**：本仓未配置浏览器兼容扫描插件，且打包构建工具不会替代跨引擎运行时核查。
- **验收要点**：代码评审时须核对项目浏览器基线文档、特性探测与回退路径，并在交付报告中如实区分“构建语法目标”与“已实际验证的浏览器引擎及版本”（参见 `FE-ENG-002` 与 `FE-AGT-001`）。

#### 人工评审要点

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码是否避免基于 User-Agent 字符串脆弱判断浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

---

### FE-PERF-002【参考】使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化

- **English**: Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks
- **Summary**: Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.
- **适用作用域**：宿主：browser；阶段：authoring / build / ssr / client-runtime / delivery；语言：html / css / javascript / typescript；浏览器说明：支持 PerformanceObserver 与现代加载/渲染指标采集的浏览器；具体指标在各引擎中的支持深度须以实测为准；场景：首屏核心内容加载（LCP）、交互响应延迟（INP）与视觉布局稳定性（CLS）评估；线上 RUM 指标监控、本地实验室诊断与资源加载优先级优化
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-001`、`FE-PERF-003`

#### 正文规定

1. **围绕 Core Web Vitals 建立结构化体验视角**：
   - **加载体验（LCP，Largest Contentful Paint）**：关注视口内最大可见内容元素渲染完成时间（官方良好阈值 `<= 2.5s`）；
   - **交互响应（INP，Interaction to Next Paint）**：关注用户整个页面停留周期内点击、轻触与按键交互到下一帧视觉绘制完成的延迟（官方良好阈值 `<= 200ms`；**`INP` 已正式取代历史指标 `FID`**，不再以仅测首次输入的 `FID` 作为交互响应主指标）；
   - **视觉稳定性（CLS，Cumulative Layout Shift）**：关注页面生命周期内意外布局偏移累积值（官方良好阈值 `<= 0.1`）。
2. **严格区分现场数据（RUM）与实验室测量（Lab）**：
   - **真实用户现场数据（Field Data / RUM）**采集自真实用户的设备、网络与完整交互路径，通常以第 75 百分位（`p75`）评估，是衡量线上真实体验的最终依据；
   - **实验室测量（Lab Data，如 Lighthouse、Chrome DevTools Performance 限速模拟）**运行在固定受控环境，适合在开发和回归阶段复现并剖析瓶颈，但受模拟脚本覆盖有限影响，无法完整反映真实多步交互下的 `INP` 与真实用户长尾网络表现；
   - 严禁把开发机上的一次 Lighthouse 高分等同于线上用户体验达标。
3. **按量化瓶颈优先优化渲染与资源加载**：
   - **优化 LCP**：确保首屏核心图片与关键样式可尽早发现，**不要给首屏 LCP 主图添加 `loading="lazy"`**，按需使用 `fetchpriority="high"` 与精简阻塞渲染脚本；
   - **优化 CLS**：为图片、视频、图表占位容器及异步加载卡片显式声明 `width` / `height` 或 CSS `aspect-ratio`，避免异步内容在已有文本上方无预留空间地突然插入；
   - **优化 INP**：拆解交互回调中的同步长任务、减少单次输入引发的同步强制回流（layout thrashing）和大面积无效重渲染，让关键视觉反馈尽早进入下一帧绘制。

#### 正例

```html
<!-- 首屏核心 LCP 图片：显式声明宽高防止 CLS，避免使用 loading="lazy"，并提升加载优先级 -->
<img
  src="/assets/handbook-hero.webp"
  alt="现代前端工程架构总览图"
  width="1200"
  height="630"
  decoding="async"
  fetchpriority="high"
/>

<!-- 非首屏折叠区下方图片：保留显式尺寸占位，使用原生懒加载节约首屏带宽 -->
<img
  src="/assets/workflow-diagram.webp"
  alt="质量门禁工作流示意图"
  width="960"
  height="540"
  loading="lazy"
  decoding="async"
/>
```

```ts
/**
 * 拆解大列表筛选后的非紧急批量工作，先让当前交互状态绘制到下一帧，降低主线程长阻塞对 INP 的影响。
 */
export function scheduleDeferredWork<T>(
  items: readonly T[],
  batchSize: number,
  processItem: (item: T) => void,
  signal: AbortSignal
): void {
  let index = 0;

  const runChunk = (): void => {
    if (signal.aborted) return;
    const end = Math.min(index + batchSize, items.length);
    for (; index < end; index += 1) {
      const current = items[index];
      if (current !== undefined) {
        processItem(current);
      }
    }
    if (index < items.length) {
      globalThis.setTimeout(runChunk, 0);
    }
  };

  globalThis.requestAnimationFrame(() => {
    if (!signal.aborted) {
      runChunk();
    }
  });
}
```

#### 反例

```html
<!-- 违规：首屏主图错误添加 loading="lazy" 延迟 LCP，且缺失尺寸属性导致加载后剧烈 CLS 跳动 -->
<img src="/assets/handbook-hero.webp" alt="现代前端工程架构总览图" loading="lazy" />
```

```ts
// 违规：在点击交互中同步执行高耗时重排与密集计算，阻塞主线程导致下一帧绘制明显卡顿（INP 恶化）
export function handleUnsafeFilterClick(rows: readonly HTMLElement[], keyword: string): number {
  let visibleCount = 0;
  for (const row of rows) {
    const matched = row.textContent?.includes(keyword) ?? false;
    row.style.display = matched ? 'block' : 'none';
    // 紧接写入后同步读取布局几何属性，在循环中反复触发强制同步回流
    if (row.getBoundingClientRect().height > 0) {
      visibleCount += 1;
    }
  }
  return visibleCount;
}
```

#### 例外与检查边界

- 本条为【参考】级条款，**不得默认配置为所有项目的强制阻断 CI 门槛**。
- 面向内网固定高性能设备的内部工具、本地文档预览或无公网用户流量的项目，不必强行引入复杂第三方 RUM 平台，可按需使用浏览器 DevTools Performance 面板定位具体慢路径。
- 重度交互画布、实时音视频或三维可视化页面应结合帧率、内存峰值与主线程任务分布评估体验，而非机械套用文档型页面的 `LCP`/`CLS` 阈值。

- **仅人工评估与性能剖析（`manual-only`）**：静态检查无法替代真实渲染测量。
- **验证口径要求**：发布性能结论时须明确区分实验室配置（设备、CPU/网络节流、冷/热缓存）与真实用户现场数据（采样口径、`p75` 周期与覆盖浏览器范围），不将开发机跑分宣传为线上承诺。

#### 人工评审要点

- 核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应
- 核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动
- 核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈

---

### FE-PERF-003【强制】事件监听器、定时器、Observer 与在途请求必须在卸载或作用域结束时对称释放

- **English**: Symmetrically dispose event listeners, timers, observers, and in-flight requests on unmount or scope exit
- **Summary**: Require every global or cross-node event listener, timer, Web Observer, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：typescript / javascript（ES2022+）；浏览器说明：支持 AbortController、AbortSignal 及 addEventListener signal 选项的现代浏览器与 Node.js 运行时；场景：window/document 全局事件监听、定时器、ResizeObserver/IntersectionObserver/MutationObserver 生命周期管理；组件卸载、路由切换与控制器销毁时的在途异步请求中止与僵尸回调防护
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ASYNC-001`、`FE-REACT-003`、`FE-VUE-002`、`FE-ANG-002`、`FE-SVELTE-002`

#### 正文规定

凡注册在长生命周期宿主对象（如 `window`、`document`、全局事件总线、定时调度器或网络层）上的资源，**在组件卸载、面板关闭、路由离开或控制器作用域结束时必须对称释放**：

1. **事件监听器对称解绑**：
   - 在 `window`、`document` 或共享 `EventTarget` 上调用 `addEventListener` 时，优先传入共享 `AbortController` 的 `{ signal }` 选项以便一次性集中解绑，或保留稳定函数引用并在清理阶段调用参数一致的 `removeEventListener`；
   - 严禁向长生命周期目标注册无法解绑的内联匿名监听器。
2. **定时器与动画帧显式取消**：
   - 所有 `setInterval`、跨视图存活的 `setTimeout` 与 `requestAnimationFrame` 必须保存句柄并在销毁时调用 `clearInterval`、`clearTimeout`、`cancelAnimationFrame`；
   - 递归式 `setTimeout` 或帧循环在回调入口必须检查销毁/中止标记，防止清理调用后再次续排下一次任务。
3. **Observer 与长连接彻底断开**：
   - `ResizeObserver`、`IntersectionObserver`、`MutationObserver` 与 `PerformanceObserver` 在销毁时必须调用 `disconnect()`；
   - `WebSocket`、`EventSource`、`BroadcastChannel` 与 `Worker` 必须调用 `close()` 或 `terminate()`。
4. **在途请求中止与僵尸回调防护**：
   - 离开当前作用域时必须调用 `AbortController.abort()` 取消不再需要的在途网络请求，释放浏览器并发连接与带宽；
   - 在异步回调与 `catch` / `finally` 分支中须先核对 `signal.aborted` 或销毁标记（配合 `FE-ASYNC-001` 的请求代次守卫），严禁向已销毁组件状态或已脱离文档树的 DOM 写入数据，也不得把主动卸载引发的中止误报为用户错误。
5. **清理逻辑必须幂等**：
   - 多次调用 `dispose()` / 清理函数不得抛出异常；组件重复挂载或框架开发期严格模式二次执行时，不得残留旧句柄导致监听器或轮询成倍叠加。

**明确资源属于哪次打开。** 面板每次打开创建独立的取消控制器。关闭时清理该次监听、观察器和定时器。重开时复用已中止的信号会让监听失效。应用级共享订阅应由所有者释放，单个视图只撤销自己的订阅。

#### 正例

```ts
export interface LiveMonitorOptions {
  target: HTMLElement;
  endpoint: string;
  pollIntervalMs: number;
  onResize: (width: number) => void;
  onData: (payload: unknown) => void;
}

/**
 * 统一托管事件监听、ResizeObserver、轮询定时器与在途请求，返回幂等的 dispose 清理函数。
 */
export function mountLiveMonitor(options: LiveMonitorOptions): () => void {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let disposed = false;

  const refresh = async (): Promise<void> => {
    if (signal.aborted) return;
    try {
      const response = await fetch(options.endpoint, { signal });
      if (!response.ok || signal.aborted) return;
      const payload: unknown = await response.json();
      if (!signal.aborted) {
        options.onData(payload);
      }
    } catch {
      if (signal.aborted) return;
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

#### 反例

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

#### 例外与检查边界

- 应用初始化阶段仅绑定一次且明确随整个文档生命周期共存的顶层全局错误收集器，可不单独卸载，但必须通过单例标记保证不会因热更新或多次入口调用重复绑定。
- 挂载在局部短期 DOM 节点上且设置 `{ once: true }` 的一次性事件监听在触发后会自动移除；但若事件可能长期不触发且闭包持有大对象，仍应配合 `AbortSignal` 显式清理。
- 各主流组件框架的专用清理约定与静态检查边界另见 `FE-REACT-003`、`FE-VUE-002`、`FE-ANG-002` 与 `FE-SVELTE-002`。

连续打开、关闭再打开。每次触发同一操作，打开时只响应一次，关闭后零次。让旧异步回调迟到，确认它不会把新面板状态清空。

- **仅人工评审与项目运行期验证（`manual-only`）**：通用脚本中的资源申请与释放往往跨越函数和类方法边界，通用静态检查器无法可靠保证配对释放。
- **落地验收建议**：在组件和控制器单元测试中显式断言卸载或 `dispose()` 后监听器移除、定时器不再触发、`observer.disconnect()` 与 `signal.aborted === true`；在复杂 SPA 验收阶段结合浏览器 DevTools Memory 面板反复切换路由比对堆快照，排查分离 DOM（Detached DOM）与残留定时器。

#### 人工评审要点

- 核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听
- 核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑
- 核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM
- 核查重复挂载或往返切换路由（含开发期严格模式二次执行）不会叠加产生多份重复监听器与重复轮询定时器

---

## 第 15 章 前端安全编码

### FE-SEC-001【强制】不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点

- **English**: Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks
- **Summary**: Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / hydration / client-runtime；语言：html / javascript / typescript；浏览器说明：所有现代桌面与移动浏览器及主流前端模板渲染引擎（原生 DOM、React、Vue、Angular、Svelte）；场景：用户输入、URL 查询参数、API 响应文案与 Markdown 摘要渲染；受控富文本片段展示与动态外部链接 href 绑定
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-HTML-002`、`FE-API-001`、`FE-SEC-002`

#### 正文规定

本条依据浏览器 DOM 安全语义及 **OWASP 业界安全工程参考（INDUSTRY，不冒充 W3C/WHATWG 开放标准）** 制定以下强制要求：

1. **不可信文本默认使用纯文本通道渲染**：
   - 凡来自用户输入、URL 查询参数、路由片段、服务端接口、第三方集成或本地存储的文本，默认必须视作**不可信数据**；
   - 原生 DOM 渲染必须使用 `textContent`、`document.createTextNode()` 与显式 `document.createElement()` 结构化组装节点；在 React、Vue、Angular、Svelte 等框架中使用默认文本插值，由框架自动转义。
2. **禁止未经白名单净化直接写入危险 HTML 注入点**：
   - 严禁将未经严格白名单净化的字符串写入 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`、React `dangerouslySetInnerHTML`、Vue `v-html`、Svelte `{@html}` 或 Angular `bypassSecurityTrustHtml`；
   - 即使接口数据“来自自家后端”，只要其中可能包含用户提交内容、历史导入数据或第三方同步文本，同样不得跳过净化直接注入 HTML。
3. **受控富文本必须采用集中式 DOM 级白名单净化**：
   - 业务确需渲染富文本时，必须通过经安全评审、持续维护的 DOM 解析级白名单净化器统一清洗，明确收敛允许的标签集、属性集与 URL 协议；
   - **严禁手写正则表达式黑名单**（例如试图用正则删除特定标签或属性）替代正规 HTML 净化器。
4. **动态链接与资源地址必须执行协议白名单校验**：
   - 将不可信字符串赋值给 `<a>` 的 `href`、表单 `action` 或 `window.open` 目标地址前，必须通过 `new URL(...)` 解析并校验 `protocol` 处于受控白名单内（例如仅允许 `https:` 与 `http:`，或严格限定的站内相对路径），拒绝未登记协议。
5. **与服务端治理及安全响应头形成纵深防御**：
   - 前端输出编码与净化属于客户端关键防线，仍应与服务端校验、最小化敏感凭据暴露（如 `HttpOnly` 会话 Cookie）及内容安全策略（CSP）协同部署。

#### 正例

```ts
export interface CommentItem {
  authorName: string;
  bodyText: string;
  homepageUrl?: string;
}

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:']);

/**
 * 显式协议白名单校验：仅允许受控 https/http 外部链接，拒绝未知或不可信协议。
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (!ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * 默认纯文本通道：使用 DOM 节点 API 与 textContent 组装视图，不向 innerHTML 写入不可信文本。
 */
export function renderCommentCard(item: CommentItem): HTMLElement {
  const article = document.createElement('article');
  article.className = 'comment-card';

  const authorEl = document.createElement('strong');
  authorEl.textContent = item.authorName;

  const bodyEl = document.createElement('p');
  bodyEl.textContent = item.bodyText;

  article.append(authorEl, bodyEl);

  if (typeof item.homepageUrl === 'string' && item.homepageUrl.trim().length > 0) {
    const safeHref = normalizeSafeExternalUrl(item.homepageUrl);
    if (safeHref !== null) {
      const link = document.createElement('a');
      link.href = safeHref;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '访问作者主页';
      article.append(link);
    }
  }

  return article;
}

export interface AllowlistHtmlSanitizer {
  sanitize(dirtyHtml: string): string;
}

/**
 * 受控富文本唯一封装入口：必须注入经过安全审计的白名单净化器，再将净化结果挂载至容器。
 */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string,
  sanitizer: AllowlistHtmlSanitizer
): void {
  const cleanHtml = sanitizer.sanitize(untrustedRichHtml);
  const template = document.createElement('template');
  template.innerHTML = cleanHtml;
  container.replaceChildren(template.content.cloneNode(true));
}
```

#### 反例

```ts
interface UnsafeCommentItem {
  authorName: string;
  bodyHtml: string;
  homepageUrl: string;
}

// 违规一：将不可信用户/接口文本直接拼接到 HTML 字符串并写入 innerHTML（同理禁止直写 dangerouslySetInnerHTML / v-html / {@html}）
export function renderUnsafeComment(container: HTMLElement, item: UnsafeCommentItem): void {
  container.innerHTML =
    `<article>` +
    `<strong>${item.authorName}</strong>` +
    `<p>${item.bodyHtml}</p>` +
    `<a href="${item.homepageUrl}">访问作者主页</a>` +
    `</article>`;
}

// 违规二：依赖脆弱正则黑名单充当“净化器”，仍直接写入 HTML 注入点
export function renderWithBrokenRegexFilter(container: HTMLElement, rawHtml: string): void {
  const superficiallyStripped = rawHtml.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  container.innerHTML = superficiallyStripped;
}
```

#### 例外与检查边界

- 仅当业务明确需要保留有限富文本排版（如受控帮助中心正文、公告编辑器输出）时，允许通过集中封装、经安全评审的 DOM 级白名单净化器渲染受控 HTML，并须同步收敛允许标签、属性与安全协议。
- 完全由仓库内受审源代码在构建期静态生成、且不包含任何运行期外部输入插值的静态只读片段（如内置静态图标模板），经评审确认无外部数据流入后可按静态资源管理。

- **仅人工评审与项目安全测试（`manual-only`）**：本仓未启用覆盖多框架模板的通用安全静态分析规则；工程中应结合源码扫描（检索 `innerHTML`、`insertAdjacentHTML`、`dangerouslySetInnerHTML`、`v-html`、`{@html}`）、安全评审以及针对净化封装和协议白名单的单元测试落实防线。
- **纵深边界说明**：客户端纯文本输出与净化策略不能替代服务端安全编码、权限校验与 HTTP 安全头（如 CSP）治理。

#### 人工评审要点

- 检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml 调用点
- 核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本
- 核查所有动态绑定至 <a href>、<img src> 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）
- 核查确需渲染富文本的豁免模块是否统一经过持续维护的 DOM 级白名单净化器，未手写正则黑名单替换过滤 HTML

---

### FE-SEC-002【强制】严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界

- **English**: Never embed secrets in frontend bundles or public env vars, and enforce external link and log redaction boundaries
- **Summary**: Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data, keep private secrets strictly server-side, protect external target="_blank" links with rel="noopener noreferrer", and redact Authorization/Cookie credentials from client logs.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / client-runtime / delivery；语言：typescript / javascript / html；浏览器说明：所有现代桌面与移动浏览器及前端构建与元框架工具链（Vite、Next.js、Nuxt、SvelteKit 等）；场景：前端公开环境变量前缀划分、第三方私有密钥隔离与服务端 BFF 转发；外部链接新窗口打开（target="_blank"）与前端日志/错误遥测敏感头脱敏
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SEC-001`、`FE-SSR-001`、`FE-SSR-002`、`FE-ENG-002`

#### 正文规定

1. **前端构建产物与公开环境变量均视为公开只读**：
   - 所有下发至浏览器的 HTML、JavaScript、CSS、Source Map 及客户端可读配置均对任意终端用户透明，**严禁在前端源码或静态资源中硬编码或内联任何私有密钥、API Secret、签名私钥、数据库连接串或内部管理凭据**；
   - 构建工具与元框架向浏览器暴露的公开前缀环境变量（如 Vite `VITE_*`、Next.js `NEXT_PUBLIC_*`、Nuxt `NUXT_PUBLIC_*`、SvelteKit `PUBLIC_*`）在构建期会被静态替换或注入至客户端包体，**仅允许存放公开非敏感信息**（如站点标题、公开接口前缀、非敏感功能展示开关）。
2. **私有凭据严格留存服务端**：
   - 凡需携带第三方私有密钥、OAuth Client Secret、支付签名密钥或内部服务令牌才能访问的能力，必须经由受控后端服务或元框架纯服务端路由（如 BFF / Server Route）代为调用，并在服务端完成用户身份认证与最小权限校验；
   - 服务端缺少必要配置时应明确报错失败，严禁在代码中写入硬编码默认凭据兜底。
3. **守住外部链接新窗口边界**：
   - 所有使用 `target="_blank"` 打开外部站点的 `<a>` 链接，必须显式声明 `rel="noopener noreferrer"`；
   - 使用 `window.open(url, '_blank', 'noopener,noreferrer')` 打开外部地址时同样必须显式传入 `noopener,noreferrer`，既防止旧宿主环境下外站通过 `window.opener` 操纵来源页，也避免通过 `Referer` 泄露当前页面路径或查询参数中的潜在敏感信息。
4. **前端日志、错误上报与诊断输出强制脱敏**：
   - 浏览器控制台日志、全局异常监控遥测、网络拦截器诊断日志及测试导出产物，**严禁输出或上报 `Authorization`、`Cookie`、`Set-Cookie`、`Proxy-Authorization`、私有 API Key、密码、一次性令牌原文及含凭据的完整 URL 查询串**；
   - 诊断输出仅保留脱敏后的字段名、来源位置或状态码摘要（例如将敏感请求头统一替换为 `'[REDACTED]'`）。

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

#### 正例

```ts
// 1. 客户端仅读取明确公开的非敏感配置，通过同源 BFF 路由调用需要私有密钥的后端能力
const PUBLIC_API_PREFIX = import.meta.env.VITE_PUBLIC_API_PREFIX ?? '/api';

export async function createCheckoutSession(orderId: string): Promise<Response> {
  return fetch(`${PUBLIC_API_PREFIX}/checkout/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ orderId })
  });
}

// 2. 客户端日志与错误遥测统一脱敏敏感请求头，绝不输出 Authorization / Cookie 原文
const SENSITIVE_HEADER_NAMES = new Set([
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key'
]);

export function redactHeadersForLog(headers: Headers): Record<string, string> {
  const safeRecord: Record<string, string> = {};
  headers.forEach((value, key) => {
    const normalized = key.toLowerCase();
    safeRecord[key] = SENSITIVE_HEADER_NAMES.has(normalized) ? '[REDACTED]' : value;
  });
  return safeRecord;
}
```

```html
<!-- 3. 外部站点新窗口链接显式声明 rel="noopener noreferrer" -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

#### 反例

```ts
// 违规一：将应仅留存服务端的私有凭据放入公开前端环境变量前缀，并在浏览器直发给第三方服务
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(
  requestHeaders: Headers,
  payload: Record<string, unknown>
): Promise<Response> {
  requestHeaders.set('Authorization', `Bearer ${exposedProviderSecret}`);

  // 违规二：直接将包含 Authorization / Cookie 的原始请求头输出到控制台或远端错误日志
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));

  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: requestHeaders,
    body: JSON.stringify(payload)
  });
}
```

```html
<!-- 违规三：外部新窗口链接未显式声明 rel="noopener noreferrer" -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

#### 例外与检查边界

- 私有密钥禁止进入客户端包体、以及前端日志与遥测禁止输出认证凭据原文均**不设业务豁免**；若发现任何真实凭据曾误入前端仓库、构建产物、日志或公开文档，必须立即移除并执行密钥轮换。
- 第三方服务明确设计为公开嵌入浏览器的前端发布标识（如受来源域名白名单和服务端独立验签保护的公开站点标识）不属于私有密钥，但仍须在配置注释中显式标注其公开属性与权限边界。
- 仅在明确需要 `window.opener` 双向通信且严格校验同源 `origin` 的站内弹窗场景下，可经安全评审豁免 `noopener`；所有跨站外部链接均不得省略 `rel="noopener noreferrer"`。

用可识别的虚构标记填充查询参数和表单，使请求失败。核对控制台、遥测载荷与导出的错误报告，标记不应出现在未授权位置。测试样本不得取自真实用户。

- **仅人工评审与项目安全门禁（`manual-only`）**：本仓未内置针对任意业务仓库的秘密扫描器，也无法通过单一语法 lint 判断某环境变量是否属于敏感凭据。
- **落地验收建议**：在业务仓库中应将本地及 CI 秘密扫描（如 Gitleaks 等）、构建产物关键词排查（核查 `dist/` 中无私有配置键名或敏感值）与客户端日志脱敏单元测试纳入交付前检查，并结合 `FE-SSR-001`、`FE-SSR-002` 核查服务端向客户端序列化传参边界。

#### 人工评审要点

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口
- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）
- 核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数，且缺少配置时明确报错而非回退硬编码默认值

---
