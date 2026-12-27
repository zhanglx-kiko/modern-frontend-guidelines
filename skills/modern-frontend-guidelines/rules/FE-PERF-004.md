# FE-PERF-004 · Prioritize the actual first view

**执行摘要** 让首屏关键资源尽早被发现，延后屏外开销。

> v1.0.0 · 【推荐】 · Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.

**适用** 宿主 browser；阶段 authoring/client-runtime；语言 html/css/javascript/typescript

**场景信号** 商品详情、新闻封面和首屏含大图的活动页

## 正文规定

先从目标设备的性能记录确定最大内容元素。首屏主图让浏览器从初始 HTML 发现，提供尺寸和匹配布局的候选图。不要给它加 `loading="lazy"`。当实测发现 LCP 图发现过晚或优先级被低估时，用 `fetchpriority="high"` 提高优先级（与 `FE-PERF-002` 同一判据）；不要给多张图同时高优先级争用带宽。CSS 背景图作 LCP 时浏览器发现更晚，应改为初始 HTML 中的图片元素，或用带 `imagesrcset`/`imagesizes` 的 preload 提前发现。屏外图可以按接近视口的时间加载。

检查关键字体的发现时间、回退字体宽度和替换时的换行。字体预加载须写对 `crossorigin`（字体请求默认跨源模式，缺失会重复下载），`type` 为可选但建议写对（浏览器据此跳过不支持的格式，写错会让预加载被跳过），并用 `font-display` 与 `size-adjust` 等指标匹配控制替换跳动。预加载只给本页会用、请求参数匹配的关键资源。脚本按语义区分：`defer` 保序延后、`async` 不保序、模块脚本默认延后，阻塞脚本只留给真正首屏必需者；推迟无关统计与非首屏脚本，同时检查同意策略和初始化顺序。

## 验证方法

人工评审 · 仅人工评审

- 记录首屏元素、设备和请求瀑布，核对 LCP 资源发现时间与优先级，对照资源失败时的可读性。
- 核对字体预加载的 crossorigin 是否匹配实际请求、type（如写）是否与实际格式一致，替换前后布局是否跳动。
- 核对脚本 defer/async/module 选择与同意策略、初始化顺序是否一致，非首屏脚本是否已推迟。

**例外** 纯文本首屏不需要虚构关键图片。

**关联规则** [FE-PERF-002](./FE-PERF-002.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-SEC-006](./FE-SEC-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-004 原条款](../references/08-perf-security.md#fe-perf-004)，读到下一条规则前停止。
