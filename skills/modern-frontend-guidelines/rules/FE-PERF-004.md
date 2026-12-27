# FE-PERF-004 · Prioritize the actual first view

**执行摘要** 让首屏关键资源尽早被发现，延后屏外开销。

> v0.1.0 · 【推荐】 · Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.

**适用** 宿主 browser；阶段 authoring/client-runtime；语言 html/css/javascript/typescript

**场景信号** 商品详情、新闻封面和首屏含大图的活动页

## 正文规定

先从目标设备的性能记录确定最大内容元素。首屏主图让浏览器从初始 HTML 发现，提供尺寸和匹配布局的候选图。不要给它加 `loading="lazy"`。只有请求确实被延迟时再提高优先级。屏外图可以按接近视口的时间加载。

检查关键字重的发现时间、回退字体宽度和替换时的换行。预加载只给本页会用、请求参数匹配的关键资源。推迟无关统计与非首屏脚本，同时检查同意策略和初始化顺序。

## 验证方法

人工评审 · 仅人工评审

- 记录首屏元素、设备和请求瀑布，对照资源失败时的可读性。

**例外** 纯文本首屏不需要虚构关键图片。

**关联规则** [FE-PERF-002](./FE-PERF-002.md)、[FE-HTML-002](./FE-HTML-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-004 原条款](../references/08-perf-security.md#fe-perf-004)，读到下一条规则前停止。
