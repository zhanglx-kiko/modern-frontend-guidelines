---
id: FE-PERF-004
titleZh: 让首屏关键资源尽早被发现，延后屏外开销
titleEn: Prioritize the actual first view
summaryEn: Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.
level: 推荐
chapter: '14'
domain: PERF
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
  languages:
    - html
    - css
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 商品详情、新闻封面和首屏含大图的活动页
sources:
  - key: webdev-lcp
    basis: LCP 图片等待脚本或懒加载会推迟资源请求；fetchpriority 可纠正已发现但优先级被低估的 LCP 图。
    boundary: 只有实际首屏候选才有优先加载的理由。
  - key: webdev-fonts
    basis: 字体发现和渲染策略会改变文本出现时间及布局。
    boundary: 字体回退与字宽匹配需要检查具体语言。
  - key: lx-engineering-policy
    basis: 用冷缓存请求瀑布决定优先级，单独验字体替换前后的阅读与布局。
    boundary: 纯文本首屏不需要虚构关键图片。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未测下游页面的资源优先级和真实用户分布，需结合性能记录复核。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 记录首屏元素、设备和请求瀑布，核对 LCP 资源发现时间与优先级，对照资源失败时的可读性。
    - 核对字体预加载的 crossorigin 是否匹配实际请求、type（如写）是否与实际格式一致，替换前后布局是否跳动。
    - 核对脚本 defer/async/module 选择与同意策略、初始化顺序是否一致，非首屏脚本是否已推迟。
exceptions:
  allowed: true
  summary: 纯文本首屏不需要虚构关键图片。
  conditions:
    - 多语言站按实际字符集检查字形覆盖，带宽受限时可以优先系统字体
  approvalAndVerification: 例外采用时留存冷启动请求瀑布与字体阻断检查结果，确认无关键图或改用系统字体时首屏仍可读、布局不跳。
relatedRules:
  - FE-PERF-002
  - FE-HTML-002
  - FE-SEC-006
keywords:
  zh:
    - 图片
    - 字体
    - 首屏
    - 懒加载
    - 预加载
    - 页面跳动
    - 图片撑开页面
    - 首屏慢
    - 白屏久
    - 首屏大图
    - 首页大图
    - 首屏主图
    - 首图加载
  en:
    - LCP image
    - font swap
    - lazy loading
    - resource priority
---

## 正文规定

先从目标设备的性能记录确定最大内容元素。首屏主图让浏览器从初始 HTML 发现，提供尺寸和匹配布局的候选图。不要给它加 `loading="lazy"`。当实测发现 LCP 图发现过晚或优先级被低估时，用 `fetchpriority="high"` 提高优先级（与 `FE-PERF-002` 同一判据）；不要给多张图同时高优先级争用带宽。CSS 背景图作 LCP 时浏览器发现更晚，应改为初始 HTML 中的图片元素，或用带 `imagesrcset`/`imagesizes` 的 preload 提前发现。屏外图可以按接近视口的时间加载。

检查关键字体的发现时间、回退字体宽度和替换时的换行。字体预加载须写对 `crossorigin`（字体请求默认跨源模式，缺失会重复下载），`type` 为可选但建议写对（浏览器据此跳过不支持的格式，写错会让预加载被跳过），并用 `font-display` 与 `size-adjust` 等指标匹配控制替换跳动。预加载只给本页会用、请求参数匹配的关键资源。脚本按语义区分：`defer` 保序延后、`async` 不保序、模块脚本默认延后，阻塞脚本只留给真正首屏必需者；推迟无关统计与非首屏脚本，同时检查同意策略和初始化顺序。

## 原因与典型错误后果

首图等脚本执行后才赋值，下载就排在脚本之后。给整套字体和每张缩略图同样的高优先级，又会让主图争用带宽。

## 正例

```html
<img
  src="/cover-720.webp"
  srcset="/cover-720.webp 720w, /cover-1440.webp 1440w"
  sizes="(max-width: 720px) 100vw, 720px"
  width="720"
  height="480"
  alt="竹编提篮的内部分隔"
/>
<!-- 下方是首屏以外的细节图 -->
<img loading="lazy" src="/handle.webp" width="360" height="240" alt="提手缝线" />
```

## 反例

```html
<!-- 这里的封面已被测为首屏最大内容元素 -->
<img loading="lazy" src="/cover-1440.webp" alt="竹编提篮的内部分隔" />
<link rel="preload" as="font" href="/unused-display.woff2" crossorigin />
```

## 例外与不适用条件

纯文本首屏不需要虚构关键图片。多语言站按实际字符集检查字形覆盖，带宽受限时可以优先系统字体。

## 检查方式与覆盖边界

对同一路由固定视口、像素比和限速，冷启动比较主图发现时间、重复下载与 LCP。阻断字体后检查价格、单位和购买按钮，再恢复字体检查布局偏移。

本仓未测下游页面的资源优先级和真实用户分布，需结合性能记录复核。
