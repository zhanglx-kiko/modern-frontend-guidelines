# FE-PERF-002 · Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks

**执行摘要** 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化。

> v1.0.0 · 【参考】 · Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.

**适用** 宿主 browser；阶段 authoring/build/ssr/client-runtime/delivery；语言 html/css/javascript/typescript；浏览器 支持 PerformanceObserver 与现代加载/渲染指标采集的浏览器；具体指标在各引擎中的支持深度须以实测为准

**场景信号** 首屏核心内容加载（LCP）、交互响应延迟（INP）与视觉布局稳定性（CLS）评估；线上 RUM 指标监控、本地实验室诊断与资源加载优先级优化

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-PERF-002 原条款](../references/08-perf-security.md#fe-perf-002)，不要仅凭本卡摘录作出结论。

## 验证方法

人工评审 · 仅人工评审

- 核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应
- 核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动
- 核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈

**例外** 本条为【参考】级实践；离线工具、低流量内网管理台或重度画布渲染应用可按实际体验瓶颈选用更贴切的度量体系。

**关联规则** [FE-PERF-004](./FE-PERF-004.md)、[FE-PERF-005](./FE-PERF-005.md)、[FE-PERF-001](./FE-PERF-001.md)、[FE-PERF-003](./FE-PERF-003.md)、[FE-PERF-006](./FE-PERF-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-002 原条款](../references/08-perf-security.md#fe-perf-002)，读到下一条规则前停止。
