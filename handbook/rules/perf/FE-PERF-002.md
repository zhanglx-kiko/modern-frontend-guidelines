---
id: FE-PERF-002
titleZh: 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化
titleEn: Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks
summaryEn: Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.
level: 参考
chapter: '14'
domain: PERF
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
    - delivery
  languages:
    - html
    - css
    - javascript
    - typescript
  browserBaseline: '支持 PerformanceObserver 与现代加载/渲染指标采集的浏览器；具体指标在各引擎中的支持深度须以实测为准'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 首屏核心内容加载（LCP）、交互响应延迟（INP）与视觉布局稳定性（CLS）评估
    - 线上 RUM 指标监控、本地实验室诊断与资源加载优先级优化
sources:
  - key: webdev-cls
    basis: CLS 取会话窗口中最大的意外布局偏移分数。
    boundary: 单次实验室记录不能推断现场分位数。
  - key: webdev-core-web-vitals
    basis: 'web.dev Core Web Vitals 官方文档定义了三项核心用户体验指标：LCP（最大内容绘制，良好 <= 2.5s）、INP（下次绘制交互延迟，良好 <= 200ms，已正式取代旧指标 FID，取近最差值、交互较多时约每 50 次忽略 1 个最差）与 CLS（累积布局偏移，良好 <= 0.1），并明确了真实用户现场数据（RUM / p75）与实验室测量（Lighthouse 等）的职责差异。'
    boundary: 'Core Web Vitals 是业界广泛采用的官方用户体验度量基准，而非 W3C 强制标准；实验室单次跑分不能反映真实用户的网络波动、低端设备性能以及完整页面生命周期交互（尤其是 INP）。'
  - key: webdev-lcp
    basis: 'LCP 优化专项：资源发现与优先级决定 LCP 元素渲染时机，fetchpriority 用于纠正发现过晚或优先级被低估。'
    boundary: '只支撑 LCP 发现与优先级口径；INP/CLS 定义见 webdev-core-web-vitals 登记。'
  - key: lx-engineering-policy
    basis: '凌霄版将本条定为【参考】级实践，强调先量化再优化、优先解决真实瓶颈，杜绝脱离测量数据的盲目微优化或将本地高分当作线上性能承诺。'
    boundary: '作为【参考】级条款，不得默认设为阻塞所有前端仓库合并的僵化跑分门禁；团队应结合业务形态设定切合实际的监控与预算。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '真实渲染性能取决于目标设备硬件、网络延迟、资源体量与实际用户交互序列，静态 linter 无法直接度量 LCP/INP/CLS；需结合线上 RUM 采样、本地 DevTools/Lighthouse 剖析与人工评审共同评估。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应'
    - '核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动'
    - '核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈'
exceptions:
  allowed: true
  summary: '本条为【参考】级实践；离线工具、低流量内网管理台或重度画布渲染应用可按实际体验瓶颈选用更贴切的度量体系。'
  conditions:
    - '无公网真实用户流量的本地工具或内部小规模后台，可聚焦具体交互耗时与主线程卡顿，无需强制搭建完整外部 RUM 采集平台'
    - '以 WebGL/Canvas 实时交互为主的图形或音视频工作台，应补充帧率、输入延迟与内存占用等专项指标，而非仅看传统文档流 LCP/CLS'
  approvalAndVerification: '在性能报告或评审记录中如实披露测量方式（现场 RUM 或实验室环境参数）、设备/网络前提以及未采集的指标范围。'
relatedRules:
  - FE-PERF-004
  - FE-PERF-005
  - FE-PERF-001
  - FE-PERF-003
  - FE-PERF-006
keywords:
  zh:
    - Core Web Vitals
    - LCP
    - INP
    - CLS
    - 现场数据
    - RUM
    - 实验室测量
    - 性能优化
    - 页面跳动
    - 布局偏移
    - 内容跳来跳去
    - 打字卡
  en:
    - core web vitals
    - lcp
    - inp
    - cls
    - rum field data
    - lab measurement
    - lighthouse
    - performance
---

## 正文规定

1. **围绕 Core Web Vitals 建立结构化体验视角**：
   - **加载体验（LCP，Largest Contentful Paint）**：关注视口内最大可见内容元素渲染完成时间（官方良好阈值 `<= 2.5s`）；
   - **交互响应（INP，Interaction to Next Paint）**：关注用户整个页面停留周期内点击、轻触与按键交互到下一帧视觉绘制完成的延迟，取近最差值（交互较多时约每 50 次交互忽略 1 个最差值，而非简单取最大值；官方良好阈值 `<= 200ms`；**`INP` 已正式取代历史指标 `FID`**，不再以仅测首次输入的 `FID` 作为交互响应主指标）；
   - **视觉稳定性（CLS，Cumulative Layout Shift）**：取意外布局偏移得分最高的会话窗口。相邻偏移间隔小于 1 秒，窗口最长 5 秒（官方良好阈值 `<= 0.1`）。
2. **严格区分现场数据（RUM）与实验室测量（Lab）**：
   - **真实用户现场数据（Field Data / RUM）**采集自真实用户的设备、网络与完整交互路径，按移动端、桌面端分别以第 75 百分位（`p75`）评估，是衡量线上真实体验的最终依据；
   - **实验室测量（Lab Data，如 Lighthouse、Chrome DevTools Performance 限速模拟）**运行在固定受控环境，适合在开发和回归阶段复现并剖析瓶颈，但受模拟脚本覆盖有限影响，无法完整反映真实多步交互下的 `INP` 与真实用户长尾网络表现；
   - 严禁把开发机上的一次 Lighthouse 高分等同于线上用户体验达标。
3. **按量化瓶颈优先优化渲染与资源加载**：
   - **优化 LCP**：确保首屏核心图片与关键样式可尽早发现，**不要给首屏 LCP 主图添加 `loading="lazy"`**，当实测发现 LCP 图发现过晚或优先级被低估时使用 `fetchpriority="high"`（与 `FE-PERF-004` 同一判据），并精简阻塞渲染脚本；
   - **优化 CLS**：为图片、视频、图表占位容器及异步加载卡片显式声明 `width` / `height` 或 CSS `aspect-ratio`，避免异步内容在已有文本上方无预留空间地突然插入；
   - **优化 INP**：拆解交互回调中的同步长任务、减少单次输入引发的同步强制回流（layout thrashing）和大面积无效重渲染，让关键视觉反馈尽早进入下一帧绘制。

## 原因与典型错误后果

脱离测量盲目“微优化”（例如把清晰易读的循环手写成晦涩位运算），往往对真实用户体感毫无帮助，反而抬高维护成本；而忽视真实加载与主线程瓶颈，则会让页面在真实移动设备和弱网下表现糟糕：

- 给首屏 Hero 大图顺手加了 `loading="lazy"`，且未写 `width`/`height`，导致浏览器延迟发起图片请求（拉高 `LCP`），图片下载完后又把正文猛地往下推（引发严重 `CLS` 误触）；
- 在搜索框输入或筛选按钮点击回调里同步执行上万条数据的复杂排序与 DOM 重建，主线程阻塞超过数百毫秒，用户感觉点击无响应（`INP` 显著恶化）；
- 仅在高端桌面开发机跑一次本地 Lighthouse 看到高分就宣布“性能完美”，上线后真实中低端移动设备用户依然卡顿。

## 正例

```html
<!-- 首屏核心 LCP 图片：显式声明宽高防止 CLS，避免使用 loading="lazy"，并提升加载优先级 -->
<img
  src="/assets/handbook-hero.webp"
  alt="现代前端工程架构总览图"
  width="1200"
  height="630"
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
  processItem: (item: T) => void,
  signal: AbortSignal,
  budgetMs = 8,
  onError: (error: unknown) => void = () => {}
): void {
  let index = 0;

  const runChunk = (): void => {
    if (signal.aborted) return;
    try {
      // 按时间预算切分而非条数：单条再慢也只超出一项，不会因 batchSize 过大形成长任务
      const deadline = performance.now() + budgetMs;
      while (index < items.length && performance.now() < deadline) {
        const current = items[index];
        index += 1;
        if (current !== undefined) {
          processItem(current);
        }
      }
    } catch (error) {
      onError(error); // 单项抛错要有出口并停下后续分片，不要静默中断或变成未处理异常
      return;
    }
    if (index < items.length && !signal.aborted) {
      globalThis.setTimeout(runChunk, 0);
    }
  };

  if (document.hidden) {
    // 隐藏页 rAF 可能长期不触发，等它等于无限期停摆：直接走定时器分片
    globalThis.setTimeout(runChunk, 0);
    return;
  }
  // 双 rAF：单个 rAF 回调在绘制前执行，同步跑首批恰恰推迟这一帧；
  // 等第二帧回调时上一帧状态已绘制，再开始分片（或用 scheduler.yield/setTimeout 让出，见 FE-PERF-006）
  globalThis.requestAnimationFrame(() => {
    globalThis.requestAnimationFrame(() => {
      if (!signal.aborted) {
        runChunk();
      }
    });
  });
}
```

## 反例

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

## 例外与不适用条件

- 本条为【参考】级条款，**不得默认配置为所有项目的强制阻断 CI 门槛**。
- 面向内网固定高性能设备的内部工具、本地文档预览或无公网用户流量的项目，不必强行引入复杂第三方 RUM 平台，可按需使用浏览器 DevTools Performance 面板定位具体慢路径。
- 重度交互画布、实时音视频或三维可视化页面应结合帧率、内存峰值与主线程任务分布评估体验，而非机械套用文档型页面的 `LCP`/`CLS` 阈值。

## 检查方式与覆盖边界

- **仅人工评估与性能剖析（`manual-only`）**：静态检查无法替代真实渲染测量。
- **验证口径要求**：发布性能结论时须明确区分实验室配置（设备、CPU/网络节流、冷/热缓存）与真实用户现场数据（采样口径、`p75` 周期与覆盖浏览器范围），不将开发机跑分宣传为线上承诺。
