<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 14-15 浏览器性能、资源生命周期与前端安全编码

> 本切片由《现代前端开发手册（凌霄版）v1.0.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **15** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-PERF-001` | 【推荐】 | 14 | 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强 | 人工评审 |
| `FE-PERF-002` | 【参考】 | 14 | 使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化 | 人工评审 |
| `FE-PERF-003` | 【强制】 | 14 | 长生命周期事件监听器、定时器、Observer、对象 URL 与在途请求必须在卸载或作用域结束时对称释放 | 静态检查 + 人工评审（ESLint `lingxiao/no-anonymous-longlived-listener`） |
| `FE-PERF-004` | 【推荐】 | 14 | 让首屏关键资源尽早被发现，延后屏外开销 | 人工评审 |
| `FE-PERF-005` | 【参考】 | 14 | 把输入延迟追到长任务、列表渲染或模块加载 | 人工评审 |
| `FE-PERF-006` | 【推荐】 | 14 | 把长任务切成小片并让出主线程，yield 方式按浏览器可用性选 | 人工评审 |
| `FE-SEC-001` | 【强制】 | 15 | 不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点 | 静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-v-html`、eslint-plugin-vue `vue/no-restricted-syntax`、ESLint `no-eval`、ESLint `no-implied-eval`、ESLint `no-new-func`、eslint-plugin-svelte `svelte/no-at-html-tags`、eslint-plugin-svelte `no-restricted-syntax`） |
| `FE-SEC-002` | 【强制】 | 15 | 严禁在前端产物与公开环境变量中内嵌密钥，私有凭据只留服务端 | 静态检查 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-SEC-003` | 【强制】 | 15 | 把登录回跳和跳转参数限制在获准目标内 | 人工评审 |
| `FE-SEC-004` | 【强制】 | 15 | 区分登录凭据、跨站写入防护与资源授权 | 静态检查 + 人工评审（ESLint `no-restricted-syntax`） |
| `FE-SEC-005` | 【强制】 | 15 | 对文件接收、读取和预览分别设防 | 人工评审 |
| `FE-SEC-006` | 【推荐】 | 15 | 为第三方脚本限定权限、数据和退出路径 | 人工评审 |
| `FE-SEC-007` | 【推荐】 | 15 | 先以报告模式演练 CSP，再分阶段切换到强制模式 | 人工评审 |
| `FE-SEC-008` | 【推荐】 | 15 | 外部链接新窗口打开应显式声明 rel="noopener noreferrer" | 静态检查 + 人工评审（ESLint `lingxiao/no-blank-without-rel`、eslint-plugin-vue `vue/no-template-target-blank`） |
| `FE-SEC-009` | 【强制】 | 15 | 前端日志、错误上报与诊断输出严禁输出凭据原文 | 人工评审 |

## 第 14 章 浏览器兼容性、性能优化、资源与内存管理

<a id="fe-perf-001"></a>

### FE-PERF-001【推荐】依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强

- **English**: Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines
- **Summary**: Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.
- **适用作用域**：宿主：browser；阶段：authoring / build / client-runtime / delivery；语言：html / css / javascript / typescript；浏览器说明：以项目明确登记的目标浏览器基线与 Web Platform Baseline（Widely Available / Newly Available）口径为准；场景：引入现代 CSS 属性、DOM/Web API 或运行时能力前的兼容性判定；靠特性探测做渐进增强、轻量化回退与构建目标口径管理
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-AGT-001`、`FE-CSS-001`、`FE-ENG-002`、`FE-PERF-002`、`FE-PERF-006`

#### 正文规定

1. **以明确基线与 Web Baseline 指导特性选型**：
   - 项目应书面登记目标浏览器基线（例如所对标的 Web Platform Baseline 年份或具体引擎版本区间）；
   - 默认优先采用处于 **Baseline Widely Available** 阶段的 Web 平台特性；若业务需要引入 **Newly Available** 或部分引擎尚未普及的特性，必须先核对目标受众占比并提供可控回退方案。
2. **使用特性探测与渐进增强，避免 User-Agent 嗅探**：
   - CSS 层优先利用“先写基础回退声明、再写增强声明”的连续不同值回退（参见 `FE-CSS-001`）或 `@supports (...)` 条件规则实现渐进增强；
   - JavaScript/TypeScript 层应通过运行时特性探测（如 `typeof AbortSignal?.timeout === 'function'`、`'IntersectionObserver' in window`）决定是否启用新 API，严禁靠正则解析 `navigator.userAgent` 猜测引擎能力。例外仅限无探测手段的引擎 bug 规避与纯统计场景：须登记 bug 的引擎/版本范围、为何无法探测、以及何时移除该分支；统计用途不得反过来决定功能可用性。
3. **严禁将构建语法目标等同于运行期兼容与实机结论**：
   - `tsconfig.json` 的 `target` 与 Vite/esbuild/Babel 的 `build.target` 默认只控制语法降级，**不会自动补齐缺失的运行时 Web API 或 CSS 特性**；Babel preset-env `useBuiltIns`/core-js、Vite legacy 插件等确实能注入 polyfill，但须显式配置并逐项核对覆盖了哪些 API，未配置就不得假设已补齐；
   - 打包构建成功仅说明语法符合构建工具目标，严禁据此宣称已兼容目标列表中所有浏览器版本，必须与实际在对应引擎完成的测试范围严格区分。
4. **避免为极少数旧环境向全量用户下发重型垫片**：
   - 当某增强特性可通过轻量降级满足核心功能时，优先采用渐进增强而非无条件打包庞大的全局 polyfill，防止拖慢现代浏览器首屏解析与执行性能。

#### 原因与典型错误后果

前端生态更新迅速，如果缺少客观的能力判定基线，团队容易滑向两个极端：要么盲目在源码中引入最新实验 API 导致部分用户白屏报错，要么为了兼容模糊的“老浏览器”无差别引入大量冗余 polyfill 导致包体膨胀。同时，将 `build.target` 误当成兼容保证，是交付口径失真的高频根源。

常见违规后果包括：

- 仅因 `vite build` 配置了某个 `target` 且编译通过，便未加探测直接调用较新 Web API，导致在尚未覆盖该 API 的旧版 Safari 或内嵌 WebView 中抛出 `TypeError: ... is not a function`；
- 通过 `navigator.userAgent` 判断浏览器名称与版本号来切换逻辑，浏览器冻结 UA 字符串或出现同内核派生浏览器后逻辑瞬间失效；
- 将只在本地 Chromium 跑过的页面包装成“全浏览器兼容”，线上爆发跨引擎布局错位或接口不兼容。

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

/* @supports 只证明 container-type 声明可解析，是代理探测：支持该属性的引擎通常
   同批支持 @container，但它不证明查询条件本身能求值。目标引擎若有只支持其一的
   版本，须实测该版本或改用 JS 探测；不支持时上方 .card-grid 基础布局照常工作。 */
@supports (container-type: inline-size) {
  .card-shell {
    container-type: inline-size;
  }
  @container (min-width: 30rem) {
    .card-shell .card-title {
      font-size: 1.25rem;
    }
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

#### 依据与边界

- OFFICIAL · web.dev — Web Platform Baseline（2026-12-27）。Web Platform Baseline 定义了主流核心浏览器引擎（Chrome、Edge、Firefox、Safari）跨引擎支持状态：Newly Available 表示全部核心引擎最新稳定版已支持，Widely Available 表示进入全引擎支持后已稳定普及超过 30 个月，可用于客观评估 Web 平台特性的通用可用性。 Baseline 反映跨主流核心引擎的通用普及阶段，不能代替项目真实用户设备分布核查（如受控内网旧内核或嵌入式 WebView），且构建配置中的语法 target 并不等同于运行时 polyfill 覆盖或真机实测结果。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。AbortSignal.timeout 的可用性须运行时探测，不支持时以 AbortController 加定时器回退。 探测写法与回退策略为凌霄版工程要求。
- STANDARD · W3C CSS Values and Units Level 4（2026-12-27）。dvh 等动态视口单位须以 vh 回退声明打底，旧引擎忽略不认识的声明而保留回退值。 回退顺序与 @supports 探测范围为凌霄版工程要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版要求工程团队区分“编译/打包语法目标”“运行时 Web API 与 CSS 支持”及“实机浏览器验证结论”，禁止仅凭 build 通过就对外宣称多浏览器兼容。 本条为【推荐】级兼容治理实践；具体采用的 Baseline 年份或浏览器版本下限由各项目依据受众数据明确登记。

#### 人工评审要点

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码有没有靠 User-Agent 字符串猜浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

---

<a id="fe-perf-002"></a>

### FE-PERF-002【参考】使用 Core Web Vitals 区分现场数据与实验室测量并按量化瓶颈优化

- **English**: Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks
- **Summary**: Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.
- **适用作用域**：宿主：browser；阶段：authoring / build / ssr / client-runtime / delivery；语言：html / css / javascript / typescript；浏览器说明：支持 PerformanceObserver 与现代加载/渲染指标采集的浏览器；具体指标在各引擎中的支持深度须以实测为准；场景：首屏核心内容加载（LCP）、交互响应延迟（INP）与视觉布局稳定性（CLS）评估；线上 RUM 指标监控、本地实验室诊断与资源加载优先级优化
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-004`、`FE-PERF-005`、`FE-PERF-001`、`FE-PERF-003`、`FE-PERF-006`

#### 正文规定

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

#### 原因与典型错误后果

脱离测量盲目“微优化”（例如把清晰易读的循环手写成晦涩位运算），往往对真实用户体感毫无帮助，反而抬高维护成本；而忽视真实加载与主线程瓶颈，则会让页面在真实移动设备和弱网下表现糟糕：

- 给首屏 Hero 大图顺手加了 `loading="lazy"`，且未写 `width`/`height`，导致浏览器延迟发起图片请求（拉高 `LCP`），图片下载完后又把正文猛地往下推（引发严重 `CLS` 误触）；
- 在搜索框输入或筛选按钮点击回调里同步执行上万条数据的复杂排序与 DOM 重建，主线程阻塞超过数百毫秒，用户感觉点击无响应（`INP` 显著恶化）；
- 仅在高端桌面开发机跑一次本地 Lighthouse 看到高分就宣布“性能完美”，上线后真实中低端移动设备用户依然卡顿。

#### 正例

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

#### 依据与边界

- OFFICIAL · web.dev · Cumulative Layout Shift（2026-12-27）。CLS 取会话窗口中最大的意外布局偏移分数。 单次实验室记录不能推断现场分位数。
- OFFICIAL · web.dev — Web Vitals (LCP, INP, CLS)（2026-12-27）。web.dev Core Web Vitals 官方文档定义了三项核心用户体验指标：LCP（最大内容绘制，良好 &lt;= 2.5s）、INP（下次绘制交互延迟，良好 &lt;= 200ms，已正式取代旧指标 FID，取近最差值、交互较多时约每 50 次忽略 1 个最差）与 CLS（累积布局偏移，良好 &lt;= 0.1），并明确了真实用户现场数据（RUM / p75）与实验室测量（Lighthouse 等）的职责差异。 Core Web Vitals 是业界广泛采用的官方用户体验度量基准，而非 W3C 强制标准；实验室单次跑分不能反映真实用户的网络波动、低端设备性能以及完整页面生命周期交互（尤其是 INP）。
- OFFICIAL · web.dev · Optimize LCP（2026-12-27）。LCP 优化专项：资源发现与优先级决定 LCP 元素渲染时机，fetchpriority 用于纠正发现过晚或优先级被低估。 只支撑 LCP 发现与优先级口径；INP/CLS 定义见 webdev-core-web-vitals 登记。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将本条定为【参考】级实践，强调先量化再优化、优先解决真实瓶颈，杜绝脱离测量数据的盲目微优化或将本地高分当作线上性能承诺。 作为【参考】级条款，不得默认设为阻塞所有前端仓库合并的僵化跑分门禁；团队应结合业务形态设定切合实际的监控与预算。

#### 人工评审要点

- 核查性能评估报告是否严格区分真实用户现场数据（RUM / p75）与本地实验室测试（Lighthouse / DevTools Throttling），且已采用 INP 而非已淘汰的 FID 衡量交互响应
- 核查首屏 LCP 关键图片与主内容资源是否避免误加 loading="lazy"，并显式声明图片/媒体尺寸（width/height 或 CSS aspect-ratio）以降低 CLS 布局跳动
- 核查高频点击与输入处理路径是否避免超长同步主线程任务阻塞渲染，且每一项性能优化均可追溯到实测火焰图或指标瓶颈

---

<a id="fe-perf-003"></a>

### FE-PERF-003【强制】长生命周期事件监听器、定时器、Observer、对象 URL 与在途请求必须在卸载或作用域结束时对称释放

- **English**: Symmetrically dispose event listeners, timers, observers, object URLs, and in-flight requests on unmount or scope exit
- **Summary**: Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope.
- **适用作用域**：宿主：browser / universal；阶段：authoring / client-runtime / test；语言：typescript / javascript（ES2022+）；浏览器说明：支持 AbortController、AbortSignal 及 addEventListener signal 选项的现代浏览器与 Node.js 运行时；场景：window/document 全局事件监听、定时器、ResizeObserver/IntersectionObserver/MutationObserver 生命周期管理；组件卸载、路由切换与控制器销毁时的在途异步请求中止与僵尸回调防护
- **验证与门禁**：静态检查 + 人工评审（ESLint `lingxiao/no-anonymous-longlived-listener`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-008`、`FE-ASYNC-001`、`FE-REACT-003`、`FE-REACT-007`、`FE-VUE-002`、`FE-ANG-002`、`FE-SVELTE-002`、`FE-PERF-002`、`FE-SEC-005`

#### 正文规定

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

#### 原因与典型错误后果

单页应用（SPA）的页面会话往往持续数小时甚至全天。如果每次打开抽屉、切换标签页或往返路由都只“注册”不“释放”，宿主对象会持续持有回调函数闭包以及闭包引用的整棵组件状态与分离 DOM 节点（Detached DOM），垃圾回收器无法回收这些内存：

- 反复切换路由十余次后，单个 `resize` 或 `scroll` 事件会同时触发十几个旧回调，页面越来越卡顿甚至标签页内存溢出崩溃；
- 未关闭的 `setInterval` 轮询在页面离开后继续按秒向后端发请求，既浪费流量又在控制台不断刷出“操作已卸载节点”的异常；
- 旧视图在途请求的响应在组件销毁后返回，若未中止且未校验销毁状态，僵尸回调会错误弹窗或污染共享存储。

#### 正例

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
- 各主流组件框架的专用清理约定与静态检查边界另见 `FE-REACT-007`、`FE-VUE-002`、`FE-ANG-002` 与 `FE-SVELTE-002`。

连续打开、关闭再打开。每次触发同一操作，打开时只响应一次，关闭后零次。让旧异步回调迟到，确认它不会把新面板状态清空。

- **静态检查切片（`static`，`partial`）**：本地自定义规则 `lingxiao/no-anonymous-longlived-listener`（`scripts/eslint-rules/`）查 `window`/`document`/`globalThis` 上匿名监听且没给 `signal`、不是 `once: true` 的写法，只开应用源码与脚本，测试块关掉；命名函数、`signal`、`once`、局部元素放行，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：定时器、Observer、对象 URL、在途请求的释放跨函数跨生命周期，静态查不到，仍靠评审与运行期验证。
- **落地验收建议**：在组件和控制器单元测试中显式断言卸载或 `dispose()` 后监听器移除、定时器不再触发、`observer.disconnect()` 与 `signal.aborted === true`；在复杂 SPA 验收阶段结合浏览器 DevTools Memory 面板反复切换路由比对堆快照，排查分离 DOM（Detached DOM）与残留定时器。

#### 依据与边界

- OFFICIAL · MDN · URL.revokeObjectURL()（2026-12-27）。对象 URL 结束使用后应撤销。 触发点击不证明下载消费者已经接管。
- STANDARD · WHATWG DOM Living Standard — AbortSignal（2026-12-27）。WHATWG DOM 标准定义了 AbortController 与 AbortSignal（含 aborted、reason 语义），可作为统一取消信号协同解除 addEventListener({ signal }) 事件监听并中止 fetch 等支持信号传播的异步操作。 DOM 标准提供取消信号原语，但不会在组件卸载或作用域退出时自动触发 abort()，也无法自动回收未绑定信号的定时器、Observer 或长连接；对称清理仍须由应用代码与框架清理钩子显式落实。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将事件监听、定时器、Observer、长连接及在途请求的对称释放列为强制工程可靠性条款，用于消除单页应用长期运行后的内存泄漏、重复订阅累加与已销毁视图上的僵尸回调。 本条为跨框架通用资源治理原则，具体清理入口应结合 React Effect cleanup、Vue onUnmounted/onWatcherCleanup、Angular DestroyRef 或 Svelte $effect teardown 等框架机制协同落地。

#### 人工评审要点

- 核查所有挂载在 window、document 或长生命周期对象上的 addEventListener 是否通过 AbortController signal 或稳定引用配合 removeEventListener 释放，未留下无法解绑的匿名监听
- 核查所有 setInterval、长延时 setTimeout、requestAnimationFrame、ResizeObserver、IntersectionObserver、MutationObserver 及 WebSocket/EventSource 是否存在明确且幂等的清理逻辑
- 核查组件卸载或控制器 dispose() 时是否中止在途 fetch 请求，并阻断迟到回调继续修改已销毁状态或已脱离文档树的 DOM
- 核查重复挂载或往返切换路由（含开发期严格模式二次执行）不会叠加产生多份重复监听器与重复轮询定时器
- 核查对象 URL 是否指定了最后一个消费者，预览替换/清空/销毁时在解除引用后才 revokeObjectURL

---

<a id="fe-perf-004"></a>

### FE-PERF-004【推荐】让首屏关键资源尽早被发现，延后屏外开销

- **English**: Prioritize the actual first view
- **Summary**: Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime；语言：html / css / javascript / typescript；场景：商品详情、新闻封面和首屏含大图的活动页
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-002`、`FE-HTML-002`、`FE-SEC-006`

#### 正文规定

先从目标设备的性能记录确定最大内容元素。首屏主图让浏览器从初始 HTML 发现，提供尺寸和匹配布局的候选图。不要给它加 `loading="lazy"`。当实测发现 LCP 图发现过晚或优先级被低估时，用 `fetchpriority="high"` 提高优先级（与 `FE-PERF-002` 同一判据）；不要给多张图同时高优先级争用带宽。CSS 背景图作 LCP 时浏览器发现更晚，应改为初始 HTML 中的图片元素，或用带 `imagesrcset`/`imagesizes` 的 preload 提前发现。屏外图可以按接近视口的时间加载。

检查关键字体的发现时间、回退字体宽度和替换时的换行。字体预加载须写对 `crossorigin`（字体请求默认跨源模式，缺失会重复下载），`type` 为可选但建议写对（浏览器据此跳过不支持的格式，写错会让预加载被跳过），并用 `font-display` 与 `size-adjust` 等指标匹配控制替换跳动。预加载只给本页会用、请求参数匹配的关键资源。脚本按语义区分：`defer` 保序延后、`async` 不保序、模块脚本默认延后，阻塞脚本只留给真正首屏必需者；推迟无关统计与非首屏脚本，同时检查同意策略和初始化顺序。

#### 原因与典型错误后果

首图等脚本执行后才赋值，下载就排在脚本之后。给整套字体和每张缩略图同样的高优先级，又会让主图争用带宽。

#### 正例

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

#### 反例

```html
<!-- 这里的封面已被测为首屏最大内容元素 -->
<img loading="lazy" src="/cover-1440.webp" alt="竹编提篮的内部分隔" />
<link rel="preload" as="font" href="/unused-display.woff2" crossorigin />
```

#### 例外与检查边界

纯文本首屏不需要虚构关键图片。多语言站按实际字符集检查字形覆盖，带宽受限时可以优先系统字体。

对同一路由固定视口、像素比和限速，冷启动比较主图发现时间、重复下载与 LCP。阻断字体后检查价格、单位和购买按钮，再恢复字体检查布局偏移。

本仓未测下游页面的资源优先级和真实用户分布，需结合性能记录复核。

#### 依据与边界

- OFFICIAL · web.dev · Optimize LCP（2026-12-27）。LCP 图片等待脚本或懒加载会推迟资源请求；fetchpriority 可纠正已发现但优先级被低估的 LCP 图。 只有实际首屏候选才有优先加载的理由。
- OFFICIAL · web.dev · Best practices for fonts（2026-12-27）。字体发现和渲染策略会改变文本出现时间及布局。 字体回退与字宽匹配需要检查具体语言。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。用冷缓存请求瀑布决定优先级，单独验字体替换前后的阅读与布局。 纯文本首屏不需要虚构关键图片。

#### 人工评审要点

- 记录首屏元素、设备和请求瀑布，核对 LCP 资源发现时间与优先级，对照资源失败时的可读性。
- 核对字体预加载的 crossorigin 是否匹配实际请求、type（如写）是否与实际格式一致，替换前后布局是否跳动。
- 核对脚本 defer/async/module 选择与同意策略、初始化顺序是否一致，非首屏脚本是否已推迟。

---

<a id="fe-perf-005"></a>

### FE-PERF-005【参考】把输入延迟追到长任务、列表渲染或模块加载

- **English**: Locate the work behind delayed input
- **Summary**: Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime；语言：html / css / javascript / typescript；场景：导入预览、大列表筛选、低端机首次打开分析面板
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-002`、`FE-ASYNC-001`、`FE-CMP-003`、`FE-PERF-006`

#### 正文规定

用性能时间线拆开网络等待、脚本解析执行、数据处理、布局和绘制。重计算可分片让出主线程或评估 Worker 的传输成本：Worker 适合可结构化克隆或可转移对象（ArrayBuffer 等）的大块计算，频繁小消息与大对象克隆的序列化开销可能超过收益，须实测。连续 `await Promise.resolve()` 只排微任务，不能保证给输入和绘制留出机会。切片与 yield 的具体做法（时间预算、探测与回退、先反馈再干活）以 `FE-PERF-006` 为准，本条只管定位瓶颈与 Worker/虚拟化/拆包的取舍，正例中的 yield 实现与 006 是同一份，不要两处各维护一份。切片预算（如 8ms）是帧预算内给输入与绘制留余量的工程取值，与 50ms 长任务诊断线不是同一概念：单片远小于 50ms 仍可能因连续占用而拖慢交互。

如果瓶颈是 DOM 数量，先试分页。虚拟列表按业务 ID 保存选择和焦点，核验行高变化、键盘到达与读屏体验；虚拟列表在行本身是支持该属性的角色（如 `option`/`row`/`listitem`）时，用 `aria-setsize`/`aria-posinset` 告知读屏总行数与位置；普通 `div` 行上硬加是无效 ARIA，不要加，改用可见的总数/位置文本告知，并接受页内查找（Ctrl+F）找不到未渲染行的取舍，必要时提供站内搜索替代。若首包含很少使用的导出器，可按操作动态导入，保留加载失败后的恢复入口。

#### 原因与典型错误后果

把一次计算挪入微任务后，主线程仍可能处理完全部行才响应输入。拆包只减少初次下载时，用户第一次点导出可能才发现旧 chunk 已失效。

#### 正例

```js
// yieldToHost 参考实现：优先 scheduler.yield（须先探测，见 FE-PERF-001），回退 setTimeout 进入下一任务
function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function buildPreview(rows, isCurrent, formatRow, show, onError) {
  const result = [];
  let start = performance.now();
  try {
    for (const row of rows) {
      if (!isCurrent()) return;
      result.push(formatRow(row));
      if (performance.now() - start >= 8) {
        await yieldToHost();
        start = performance.now();
      }
    }
    if (isCurrent()) show(result);
  } catch (error) {
    // formatRow 与 show 的抛错都要有出口，不得变成未处理拒绝（与 FE-PERF-006 同口径）
    if (isCurrent()) onError(error);
  }
}
```

#### 反例

```js
async function buildPreview(rows, formatRow, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve();
    result.push(formatRow(row));
  }
  show(result); // 查询已切换也覆盖新预览
}
```

#### 例外与检查边界

短列表不必虚拟化，示例的 8 ms 只是试验起点。若单行本身很慢，行间让步仍无法切开单次计算。

同一批长行和短行分别录制筛选中继续打字、切换查询及跨屏键盘选择。比较最长任务、响应时间、首包与按需块传输量，模拟块加载失败后检查重试。

这些方案需按目标设备实测，本仓未给虚拟化或分片设统一性能门槛。

#### 依据与边界

- OFFICIAL · web.dev · Optimize long tasks（2026-12-27）。主线程上超过 50 ms 的任务属于长任务，任务间隙给其他工作提供机会。 50 ms 用于诊断，不能保证单次交互达标。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。分片要能丢弃过期结果，代码拆分要验首次使用和加载失败。 短列表不必虚拟化，示例的 8 ms 只是试验起点。

#### 人工评审要点

- 复核样本规模、冷暖缓存、焦点是否随回收行丢失及过期提交次数。

---

<a id="fe-perf-006"></a>

### FE-PERF-006【推荐】把长任务切成小片并让出主线程，yield 方式按浏览器可用性选

- **English**: Slice long tasks and yield to the main thread, choosing the yield mechanism by availability
- **Summary**: Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime / test；语言：javascript / typescript（ES2022+）；场景：点击筛选后要处理几万行数据，按钮按下后界面半天没反应；输入框边打字边做重计算校验或高亮，INP 居高不下
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-PERF-001`、`FE-PERF-002`、`FE-PERF-005`、`FE-JS-004`

#### 正文规定

场景很具体：用户点了「筛选」，要处理三万行数据，按钮按下去像没按一样，过半秒界面才动。INP 量的是从交互到下一次绘制的整段时间，中间分三段——等主线程空出来的输入延迟、事件处理本身的耗时、处理完到画上屏幕的呈现延迟。FE-PERF-005 讲怎么把延迟追到具体工作，本条讲追到之后、留在主线程上的活怎么切。切分和让出主要救前两段；呈现延迟若来自 DOM 太大、布局太重，让出再多次也没用，那是另一笔账。

1. **按时间切，不按条数切。** 每片给一个时间预算，片内逐项处理、超时就让出。预算取多少没有标准答案：50ms 是长任务的诊断线，单片贴着 50ms 切，输入照样要等近 50ms；实践中常从 8–16ms 起步再按低端机实测调整，这只是试验起点不是规范值。反过来也别逐项 yield——每让出一次都要排一个新任务，活没干多少，调度开销先把总时长撑长了。
2. **yield 方式先探测、必回退。** `scheduler.yield()` 是目前最顺手的让出方式：等它返回时后续代码已经排进后续任务，浏览器在这中间能先处理排队中的输入；它的续延任务还会排在同优先级普通任务前面，恢复得比 `setTimeout` 回退快。但它还不是 Baseline——核验时 Chrome/Edge 129+、Firefox 142+ 有，Safari 没有。直接裸调用 `scheduler.yield()` 在 Safari 上会当场抛错，所以必须先探测 `globalThis.scheduler?.yield`，没有就回退到 `setTimeout(resolve, 0)`，或用 `MessageChannel` 排宏任务（无定时器钳制，但端口用完要关，别靠 GC，Node 里不关会挂住进程）。回退路径排在任务队列尾部、嵌套定时器还可能被钳制到约 4ms，恢复慢一点是正常的，功能不能因此打折。两个常见误会要避开：`await Promise.resolve()` 只是排微任务，微任务会在浏览器处理输入和绘制之前被一口气跑完，等于没让；`requestAnimationFrame` 是等下一帧绘制前回调，页面隐藏时可能长期不触发，回调内同步重活仍会推迟该帧绘制，它不是通用的让出手段。分批请求（并发上限，见 `FE-JS-004`）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。
3. **优先级别想当然。** 普通事件处理里调用 `scheduler.yield()`，续延任务是默认的 `user-visible` 优先级；只有当代码本身跑在 `scheduler.postTask()` 的任务里时，yield 才继承那个任务的优先级和中止信号。想让后台批处理给交互让路，要么把批处理放进低优先级的 `postTask`，要么老老实实靠切片预算控制占用，别指望 yield 自动变聪明。可延后、可丢弃的活（预热缓存、埋点补发）可以用 `requestIdleCallback`，但要先探测 `typeof globalThis.requestIdleCallback === 'function'`——Safari 不支持它，裸调用当场抛错，和 `scheduler.yield` 一样先探测、必回退（无此 API 时用 `setTimeout` 兜底）；还要带 `timeout`，忙碌页面上空闲期可能迟迟不来。
4. **先反馈，再干活；恢复时先验明正身。** 点击后先把按下态、加载指示这类可见反馈画出来，再 yield 一次去做重活——顺序反了，用户看到的就是「点了没反应」。每片恢复执行前先检查：这个任务还是当前意图吗？查询已经切换、组件已经卸载、用户已经取消，就直接停，不要把过期结果提交上去。让出期间抛出的错误要有出口，不能变成未处理拒绝。

#### 原因与典型错误后果

最常见的假修复是把循环改成 `async` 再逐项 `await Promise.resolve()`，代码看起来异步了，主线程其实一口气跑完全部行才轮到输入，INP 纹丝不动。另一种是只在 Chrome 里测过就裸用 `scheduler.yield()`，上线后 Safari 用户点筛选直接报错，功能整个没了。还有一种更隐蔽：片切得极细、每行都让出，低端机上总时长翻倍，用户等得更久，还以为是数据变多了。

#### 正例

```js
// 探测在前、回退在后：Safari 没有 scheduler.yield，走 setTimeout 一样能让出
function yieldToMain() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// 可延后、可丢弃的活才用空闲回调；Safari 没有 requestIdleCallback，同样先探测再回退，
// 且必须带 timeout，不能无限期等空闲。
function scheduleIdle(work) {
  if (typeof globalThis.requestIdleCallback === 'function') {
    return globalThis.requestIdleCallback(work, { timeout: 2000 });
  }
  return setTimeout(() => work({ didTimeout: true, timeRemaining: () => 0 }), 0);
}

// budgetMs 是试验起点，按目标设备实测调整；isCurrent 由调用方提供，
// 查询切换或组件卸载后返回 false，过期切片直接停、不提交。
// 调用方漏传 isCurrent 时按“始终当前”处理，不要让校验本身抛错。
async function filterRows(rows, match, { budgetMs = 8, isCurrent, show, onError }) {
  const current = typeof isCurrent === 'function' ? isCurrent : () => true;
  const result = [];
  try {
    // 首片之前先让出一次：调用方刚画的按下态/加载指示要等主线程让出才可能上屏，
    // 同步跑完首片再 yield，反馈就被首片堵在后面了。
    await yieldToMain();
    if (!current()) return;
    let sliceStart = performance.now();
    for (const row of rows) {
      if (!current()) return;
      if (match(row)) result.push(row);
      if (performance.now() - sliceStart >= budgetMs) {
        await yieldToMain();
        if (!current()) return;
        sliceStart = performance.now();
      }
    }
    if (current()) show(result);
  } catch (error) {
    // 过期任务的错误不再报 onError，避免旧查询的错误覆盖新界面；需要遥测时在此另行记录。
    if (current()) onError(error);
  }
}
```

调用方先画反馈再启动重活：先改按钮按下态或加载指示，然后调用 `filterRows`；它在首片之前先 yield 一次，就是给这次反馈绘制留机会（让出不保证绘制一定发生，但不让出则反馈一定被首片堵住）。不要等三万行筛完才第一次更新界面。

#### 反例

```js
async function filterRows(rows, match, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve(); // 微任务不让出主线程，输入照样排队
    if (match(row)) result.push(row);
  }
  show(result);
}

async function refresh(rows, match, show) {
  await scheduler.yield(); // 未探测：Safari 上 scheduler 不存在，直接抛错
  show(rows.filter(match));
}
```

#### 例外与检查边界

单次不可分割的同步调用切不开，比如解析一个超大 JSON、一次昂贵的同步布局读取——在它前后 yield 只是摆样子。这类活要么移入 Worker（数据能结构化克隆或转移时），要么改成分段解析、流式处理。总耗时本就远低于一帧的工作不必切片。纯计算且量大的活优先评估 Worker，见 FE-PERF-005；本条只管决定留在主线程上的那部分。

在目标设备（或 CPU 限速）下录制筛选交互的性能时间线：最长任务应被切开，片间能看到输入被处理，总时长不因切片明显变长。再把探测分支关掉模拟无 `scheduler.yield` 的浏览器，同一交互应走回退路径正常完成。切片途中切换查询，旧结果不得覆盖新界面。

本仓未在真实设备上测 INP，切片预算、回退路径的恢复延迟与 Safari 实际表现须在目标应用验收；`scheduler.yield` 的兼容口径以核验日 MDN 记载为准，合并前建议复核。

#### 依据与边界

- OFFICIAL · MDN · Scheduler: yield() method（2026-12-27）。scheduler.yield() 返回一个 Promise，等待它会把后续代码排到后续任务里执行，期间浏览器可以先处理输入等待办工作；默认优先级为 user-visible 且续延任务进入同优先级的优先队列，只有在 scheduler.postTask() 任务内调用时才继承该任务的优先级与中止信号；MDN 要求用 globalThis.scheduler?.yield 做特性探测。 该 API 在 MDN 标为 Limited availability、非 Baseline，核验日兼容数据为 Chrome/Edge 129+、Firefox 142+，Safari 尚不支持；让出只给浏览器处理输入与绘制的机会，不保证某次绘制一定发生，也切不开单个不可分割的同步调用。
- OFFICIAL · web.dev · Optimize long tasks（2026-12-27）。主线程上超过 50 ms 的任务属于长任务，会推迟输入处理；把长任务拆开、在片间让出主线程，输入才有机会插进来。 50 ms 是诊断线不是切片预算；切片多细要按目标设备实测，片太细时调度开销本身会拖慢总时长。
- STANDARD · WHATWG HTML — Event loops（2026-12-27）。微任务检查点处理队列直到清空，渲染另有调度条件；await 已完成 Promise 只排微任务，不保证绘制或输入处理机会。 不能由一次 await 推断页面已绘制。MessageChannel/setTimeout/rAF 之间的选择口径为本条 LX 约定。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。切片须带时间预算与过期检查，让出后恢复时先确认任务仍是当前意图再继续或提交；先给用户可见反馈再做重活，反馈与重活不要挤在同一个同步块里。 纯计算且数据可转移时 Worker 往往更合适（见 FE-PERF-005）；本条管的是留在主线程上的工作怎么切、怎么让。

#### 人工评审要点

- 在无 scheduler.yield 的浏览器（或手动关掉探测分支）上跑同一交互，确认回退路径不报错且仍能让出；requestIdleCallback 同样先探测再回退，确认无此 API 时不抛错
- 录制性能时间线，确认最长任务被切开、输入能在片间得到处理，且总时长没有因切片过细明显变长
- 切片途中切换查询或离开页面，确认过期结果不提交、未处理拒绝不出现

---

## 第 15 章 前端安全编码

<a id="fe-sec-001"></a>

### FE-SEC-001【强制】不可信文本默认使用纯文本渲染，严禁未经白名单净化直接写入危险 HTML 注入点

- **English**: Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks
- **Summary**: Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.
- **适用作用域**：宿主：browser / universal；阶段：authoring / ssr / hydration / client-runtime；语言：html / javascript / typescript；浏览器说明：所有现代桌面与移动浏览器及主流前端模板渲染引擎（原生 DOM、React、Vue、Angular、Svelte）；场景：用户输入、URL 查询参数、API 响应文案与 Markdown 摘要渲染；受控富文本片段展示与动态外部链接 href 绑定
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-v-html`、eslint-plugin-vue `vue/no-restricted-syntax`、ESLint `no-eval`、ESLint `no-implied-eval`、ESLint `no-new-func`、eslint-plugin-svelte `svelte/no-at-html-tags`、eslint-plugin-svelte `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SEC-003`、`FE-SEC-005`、`FE-HTML-002`、`FE-API-001`、`FE-SEC-002`、`FE-SEC-007`

#### 正文规定

本条依据浏览器 DOM 安全语义及 **OWASP 业界安全工程参考（INDUSTRY，不冒充 W3C/WHATWG 开放标准）** 制定以下强制要求：

1. **不可信文本默认使用纯文本通道渲染**：
   - 凡来自用户输入、URL 查询参数、路由片段、服务端接口、第三方集成或本地存储的文本，默认必须视作**不可信数据**；
   - 原生 DOM 渲染必须使用 `textContent`、`document.createTextNode()` 与显式 `document.createElement()` 结构化组装节点；在 React、Vue、Angular、Svelte 等框架中使用默认文本插值，由框架自动转义。
2. **禁止未经白名单净化直接写入危险 HTML 注入点**：
   - 严禁将未经严格白名单净化的字符串写入 `innerHTML`、`outerHTML`、`insertAdjacentHTML`、`document.write`、React `dangerouslySetInnerHTML`、Vue `v-html`、Svelte `{@html}` 或 Angular `bypassSecurityTrustHtml` 及其同族 `bypassSecurityTrustUrl`、`bypassSecurityTrustResourceUrl`、`bypassSecurityTrustScript`、`bypassSecurityTrustStyle`（同族任一调用都须同等评审，不得只查 Html 一项）；
   - 即使接口数据“来自自家后端”，只要其中可能包含用户提交内容、历史导入数据或第三方同步文本，同样不得跳过净化直接注入 HTML。
3. **受控富文本必须采用集中式 DOM 级白名单净化**：
   - 业务确需渲染富文本时，必须通过经安全评审、持续维护的 DOM 解析级白名单净化器统一清洗；净化封装须登记并可审查其允许的标签集、属性集与 URL 协议配置（只暴露 `sanitize(string): string` 而配置不可见不算合规），并评估 Trusted Types（`require-trusted-types-for 'script'`）作为纵深（判据：启用后净化结果须经登记的 Trusted Types policy 产出 `TrustedHTML` 再写入注入点，普通字符串赋值会被浏览器拦截；未启用时至少保证注入点清单与净化封装一一对应，为启用留出迁移面）；净化后经 `template.innerHTML` 再解析存在上下文错配/mXSS 面，须以最终挂载上下文复测，不得把为一种上下文净化的结果拼入另一种上下文；
   - Markdown 转换、自动补链接或高亮等会改写 HTML 的步骤完成后，再按最终输出位置净化。禁止净化后重新拼入原始标签或不受控属性。库或策略升级后复测允许排版和拒绝项；
   - **严禁手写正则表达式黑名单**（例如试图用正则删除特定标签或属性）替代正规 HTML 净化器。
4. **动态链接与资源地址必须执行协议白名单校验**：
   - 动态地址清单统一为 `<a href>`、表单 `action`、`window.open` 目标、`<img src>` 及其他可导航/可加载属性，评审点与正文同此范围。赋值前必须通过 `new URL(...)` 解析并按上下文分级校验：可导航上下文（href/action/window.open）仅允许登记的 `https:`（`http:` 仅限明确登记的公开站外主页场景并记录取舍）或严格限定的站内相对路径，拒绝 `javascript:`/`data:` 等未登记协议与含 userinfo 的地址；资源加载上下文（img src 等）另核对来源域与混合内容。登录回跳等受限目标另按 FE-SEC-003 的允许集，不得借本条的公开主页口径放行内网/回跳地址。
5. **与服务端治理及安全响应头形成纵深防御**：
   - 前端输出编码与净化属于客户端关键防线，仍应与服务端校验、最小化敏感凭据暴露（如 `HttpOnly` 会话 Cookie）及内容安全策略（CSP）协同部署。

#### 原因与典型错误后果

当应用程序把不可信文本直接交由浏览器 HTML 解析器解析时，数据与可执行标记之间的边界就被打破了，跨站脚本（XSS）漏洞随之而来。OWASP 业界安全参考指出，一旦攻击者能够通过未转义输出点在受害者浏览器上下文中注入可执行代码，就可能窃取前端可读会话状态、伪造用户发起敏感写请求或篡改页面关键业务展示。

常见错误实现包括：

- 为了在提示语里加粗某个关键词，顺手把整条来自接口或搜索框的文案拼进模板字符串再赋给 `element.innerHTML`；
- 在 React/Vue/Svelte 卡片中直接把外部 Markdown 转换产物或接口描述字段塞进 `dangerouslySetInnerHTML`、`v-html` 或 `{@html}`，误以为“经过 Markdown 渲染就天然安全”；
- 用几行正则替换试图过滤危险标签，却被大小写混写、嵌套实体编码或非标准属性轻易绕过；
- 未校验外部个人主页链接的 URL 协议，直接写入 `<a href>` 导致点击触发非预期协议执行。

#### 正例

```ts
export interface CommentItem {
  authorName: string;
  bodyText: string;
  homepageUrl?: string;
}

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:']);

// 默认拒绝内网/回环/链路本地等非公开目标。这里只判字面主机名：
// 公开域名解析到内网地址（DNS rebinding）前端查不到，若服务端会抓取该地址，须在服务端解析后另行校验。
function isNonPublicHost(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 运营商级 NAT 共享地址
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    );
  }
  if (host.includes(':')) {
    // IPv6 字面量（URL 解析已规范化，如 ::ffff:127.0.0.1 会变成 ::ffff:7f00:1）
    if (host === '::' || host === '::1' || host.startsWith('2001:db8:') || host === '2001:db8::') {
      return true;
    }
    // 内嵌 IPv4 的形态一律拆出内嵌地址再判：v4 映射 ::ffff:a.b.c.d、v4 兼容
    // ::a.b.c.d（规范化后如 ::7f00:1）、NAT64 64:ff9b::/96 与 64:ff9b:1::/48、
    // 6to4 2002::/16（内嵌地址在第 2、3 组）
    const embedded =
      host.match(/^::(?:ffff:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/) ??
      host.match(/^64:ff9b:.*:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (embedded) {
      const hi = parseInt(embedded[1] ?? '0', 16);
      const lo = parseInt(embedded[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    if (host.startsWith('64:ff9b:')) return true; // 内嵌地址只剩一组时必为 0.x.x.x 段
    const sixToFour = host.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4})(?::|$)/);
    if (sixToFour) {
      const hi = parseInt(sixToFour[1] ?? '0', 16);
      const lo = parseInt(sixToFour[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    const first = parseInt(host.split(':')[0] || '0', 16);
    return (
      (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00
    );
  }
  // 无点单标签名（如 http://intranet/）只能靠内网 DNS 解析，公开主页场景按非公开处理
  return !host.includes('.');
}

/**
 * 显式协议白名单校验：评论区公开站外主页允许 https:/http:，但默认拒绝内网/回环等非公开目标
 * （确需内网主页的部署须单独登记并改判据，不得删掉检查放行全部）；登录回跳另按 FE-SEC-003
 * 限定目标，拒绝未知或不可信协议与含 userinfo 的地址。
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.username ||
      parsed.password ||
      !ALLOWED_LINK_PROTOCOLS.has(parsed.protocol) ||
      isNonPublicHost(parsed.hostname)
    ) {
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

export interface AllowlistSanitizerConfig {
  readonly allowedTags: readonly string[];
  readonly allowedAttributes: Readonly<Record<string, readonly string[]>>;
  readonly allowedProtocols: readonly string[];
}

/**
 * 净化配置与封装一起登记评审：改配置须走安全评审，并复测非白名单标签、
 * 内联事件属性与危险协议的拒绝样本。只暴露 sanitize(string) 而配置不可见不算合规。
 */
export const RICH_TEXT_SANITIZER_CONFIG: AllowlistSanitizerConfig = Object.freeze({
  allowedTags: Object.freeze([
    'p',
    'strong',
    'em',
    'ul',
    'ol',
    'li',
    'a',
    'code',
    'pre',
    'blockquote'
  ]),
  allowedAttributes: Object.freeze({ a: Object.freeze(['href', 'title']) }),
  // 富文本内链接可含 mailto:；评论主页链接走 normalizeSafeExternalUrl，不放行 mailto:
  allowedProtocols: Object.freeze(['https:', 'http:', 'mailto:'])
});

// 浏览器与 SSR 共用封装示例；消费项目须锁定并审计 DOMPurify 直接依赖及服务端 DOM 实现。
// 每个 DOM Window 使用独立实例，不修改库导出的共享单例；业务调用方不能注入替代实现。
// 升级依赖后，消费项目须在真实 DOM 环境运行下方回归样本。
import createDOMPurify from 'dompurify';

type RichTextSanitizer = ReturnType<typeof createDOMPurify>;
type DomWindow = Window & typeof globalThis;
const sanitizerInstances = new WeakMap<DomWindow, RichTextSanitizer>();
const allowedAttributesByTag = new Map(
  Object.entries(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).map(([tagName, attributes]) => [
    tagName.toLowerCase(),
    new Set(attributes.map((attribute) => attribute.toLowerCase()))
  ])
);
const allowedProtocolPattern = RICH_TEXT_SANITIZER_CONFIG.allowedProtocols
  .map((protocol) => protocol.replace(/:$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const allowedUriRegexp = new RegExp(
  `^(?:(?:${allowedProtocolPattern}):[^\\s]*|(?!(?:[A-Za-z][A-Za-z0-9+.-]*:|[/\\\\]{2}))[^\\s]*)$`,
  'i'
);

function normalizeSafeRichHref(raw: string, domWindow: DomWindow): string | null {
  const value = raw.trim();
  if (!value || /[\u0000-\u001F\u007F\\]/.test(value)) return null;
  if (/^mailto:/i.test(value)) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'mailto:' ? parsed.href : null;
    } catch {
      return null;
    }
  }
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    return normalizeSafeExternalUrl(value);
  }
  if (value.startsWith('//')) return null;
  try {
    const page = new URL(domWindow.location.href);
    if (
      page.origin === 'null' ||
      (page.protocol !== 'http:' && page.protocol !== 'https:') ||
      page.username ||
      page.password
    ) {
      return null;
    }
    const parsed = new URL(value, page);
    return parsed.origin === page.origin && !parsed.username && !parsed.password
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function createRichTextSanitizer(domWindow: DomWindow): RichTextSanitizer {
  const sanitizer = createDOMPurify(domWindow);
  if (!sanitizer.isSupported) throw new Error('当前 DOM 环境不支持富文本净化');
  sanitizer.addHook('uponSanitizeAttribute', (node, data) => {
    const allowedAttributes = allowedAttributesByTag.get(node.nodeName.toLowerCase());
    if (!allowedAttributes?.has(data.attrName.toLowerCase())) {
      data.keepAttr = false;
      return;
    }
    if (
      node.nodeName.toLowerCase() === 'a' &&
      data.attrName.toLowerCase() === 'href' &&
      normalizeSafeRichHref(data.attrValue, domWindow) === null
    ) {
      data.keepAttr = false;
      return;
    }
    if (node.nodeName.toLowerCase() === 'a' && data.attrName.toLowerCase() === 'href') {
      data.attrValue = normalizeSafeRichHref(data.attrValue, domWindow) ?? '';
    }
  });
  return sanitizer;
}

function sanitizeRichHtml(dirtyHtml: string, domWindow: DomWindow): DocumentFragment {
  let sanitizer = sanitizerInstances.get(domWindow);
  if (!sanitizer) {
    sanitizer = createRichTextSanitizer(domWindow);
    sanitizerInstances.set(domWindow, sanitizer);
  }
  return sanitizer.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [...RICH_TEXT_SANITIZER_CONFIG.allowedTags],
    ALLOWED_ATTR: [...new Set(Object.values(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).flat())],
    ALLOWED_URI_REGEXP: allowedUriRegexp,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: null,
      attributeNameCheck: null,
      allowCustomizedBuiltInElements: false
    },
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'svg', 'math'],
    FORBID_ATTR: ['style'],
    RETURN_TRUSTED_TYPE: false,
    RETURN_DOM_FRAGMENT: true
  }) as DocumentFragment;
}
/** 受控富文本唯一封装入口，不接受调用方传入净化器或配置。 */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string
): void {
  const domWindow = container.ownerDocument.defaultView;
  if (!domWindow) throw new Error('富文本容器缺少受支持的 DOM Window');
  const cleanFragment = sanitizeRichHtml(untrustedRichHtml, domWindow);
  container.replaceChildren(cleanFragment.cloneNode(true));
}

// 消费项目须在锁定 DOMPurify 依赖的浏览器/DOM 测试中实际调用此回归样本。
export function assertRichTextSanitizerRegression(domWindow: DomWindow): void {
  const head = domWindow.document.head;
  const page = new URL(domWindow.location.href);
  if (
    !head ||
    (page.protocol !== 'http:' && page.protocol !== 'https:') ||
    page.origin === 'null'
  ) {
    throw new Error('回归样本需要带 head 和 HTTP(S) 地址的 DOM 环境');
  }
  const dirty =
    '<img src=x onerror=alert(1)><a href="javascript:alert(1)">恶意脚本</a>' +
    '<a href="https://trusted.example@evil.example/x">userinfo</a>' +
    '<a href="//evil.example/x">protocol-relative</a><a href="\\evil.example/x">backslash</a>' +
    '<a href="http://127.0.0.1/">loopback</a><a href="/docs">站内</a>' +
    '<a href="mailto:help@example.test">邮件</a><strong>保留</strong>';
  const base = head.querySelector('base') ?? domWindow.document.createElement('base');
  const insertedBase = !base.isConnected;
  const previousBaseHref = base.getAttribute('href');
  if (insertedBase) head.prepend(base);
  base.setAttribute('href', 'https://evil.example/');
  try {
    const clean = sanitizeRichHtml(dirty, domWindow);
    const hrefs = [...clean.querySelectorAll('a[href]')].map(
      (link) => link.getAttribute('href') ?? ''
    );
    const expectedLocalHref = new URL('/docs', `${domWindow.location.origin}/`).href;
    if (
      clean.querySelector('img, [onerror]') ||
      hrefs.length !== 2 ||
      hrefs.some(
        (href) =>
          /^javascript:/i.test(href) ||
          href.includes('trusted.example@evil.example') ||
          href.startsWith('//') ||
          href.startsWith(String.fromCharCode(92)) ||
          /^http:\/\/127\.0\.0\.1(?:\/|$)/i.test(href)
      ) ||
      !hrefs.includes(expectedLocalHref) ||
      !hrefs.some((href) => /^mailto:/i.test(href)) ||
      !clean.querySelector('strong')?.textContent?.includes('保留')
    ) {
      throw new Error('富文本净化回归失败');
    }
  } finally {
    if (insertedBase) base.remove();
    else if (previousBaseHref === null) base.removeAttribute('href');
    else base.setAttribute('href', previousBaseHref);
  }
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

- **静态检查切片（`static`，`partial`）**：危险注入点是绊线式拦截——`innerHTML`/`outerHTML` 赋值、`insertAdjacentHTML`、`document.write`、`dangerouslySetInnerHTML` 由选择器查，Vue 模板 `v-html` 由 `vue/no-v-html` 查，JSX 和 Vue、Svelte 模板中的字面量 `javascript:` href 由模板 AST 选择器查，正反例夹具在 `fixtures/lint/`。净化后真要用，带理由 `eslint-disable` 登记豁免，正好对上本条“每处豁免登记”的要求。
- **人工评审边界（`manual`）**：Angular 模板和 `bypassSecurityTrust*` 调用须人工核对。净化器配置、动态拼接的链接协议、赋值形态 `location.href = 'javascript:...'` 查不到，仍应结合安全评审以及针对净化封装和协议白名单的单元测试落实防线。`javascript:` 字面量 `href`、Vue script 段注入点与 Svelte `{@html}` 已由选择器/`svelte/no-at-html-tags` 切片拦截，eval 族由 `no-eval`/`no-implied-eval`/`no-new-func` 拦截（测试块关掉）。
- **纵深边界说明**：客户端纯文本输出与净化策略不能替代服务端安全编码、权限校验与 HTTP 安全头（如 CSP）治理。

#### 依据与边界

- INDUSTRY · OWASP · Cross Site Scripting Prevention（2026-12-27）。OWASP Cross Site Scripting Prevention Cheat Sheet 的 Output Encoding、HTML Sanitization 与 Safe Sinks 章节分别规定按输出上下文编码、对确需富文本执行净化以及优先使用安全接收点。 仅允许明确定义的富文本子集，普通文本使用文本节点；OWASP 指南不替代框架专用 API 的额外评审。
- TOOL · DOMPurify — official README（2026-12-29）。DOMPurify 官方 README 的浏览器用法、配置项与 hook 说明用于实现集中绑定的 DOM 级净化封装，并将允许标签、属性与 URI 正则显式映射到实际 API。 DOMPurify 的 API 与默认策略随锁定版本变化；项目必须将其作为直接精确版本依赖并在升级后重跑回归样本，不能把示例当作仓库已安装的运行依赖。
- OFFICIAL · MDN Web Docs — Element.innerHTML (Security considerations)（2026-12-27）。MDN Element.innerHTML 安全说明指出：向 innerHTML 写入不可信字符串存在跨站脚本（XSS）安全风险，插入纯文本时应优先使用 textContent 或受控 DOM 节点构造 API。 MDN 文档描述浏览器 DOM API 行为与安全注意事项，不涵盖各组件框架专用 HTML 注入点（dangerouslySetInnerHTML、v-html、{@html}）的团队审批与净化治理规范。
- INDUSTRY · OWASP — Cross Site Scripting (XSS) Defense Reference（2026-12-27）。OWASP XSS 概览页用于说明 XSS 的攻击类别、常见注入上下文和防护入口，并引导读者使用专门的防护指南。 概览页不作为 Output Encoding、HTML Sanitization 或 Safe Sinks 具体章节的依据；这些要求以 owasp-html-sanitization 登记的防护指南为准。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“默认纯文本输出、禁止未净化直写 innerHTML / dangerouslySetInnerHTML / v-html / {@html}、显式校验动态链接协议白名单”确立为强制前端安全红线。 仅靠通用静态 lint 无法追踪所有跨模块变量拼接与自定义富文本净化配置，必须结合安全评审与针对性测试落地。

#### 人工评审要点

- 检索并逐处核查源码中所有 innerHTML、outerHTML、insertAdjacentHTML、document.write、dangerouslySetInnerHTML、v-html、{@html} 与 bypassSecurityTrustHtml/Url/ResourceUrl/Script/Style 调用点；Angular 模板与信任绕过调用须人工评审
- 核查用户输入、URL 参数、接口返回文本、错误消息与本地缓存是否默认经由 textContent 或框架默认转义插值输出，未通过拼接 HTML 字符串渲染普通文本
- 核查所有动态绑定至 <a href>、<img src> 等属性的外部地址是否通过 URL 解析执行显式协议白名单校验（如仅放行 https: / http: 或受控站内路径）
- 核查确需渲染富文本的豁免模块是否统一经过持续维护的 DOM 级白名单净化器，未手写正则黑名单替换过滤 HTML
- 消费项目须锁定 DOMPurify 与 SSR DOM 依赖，并在浏览器/真实 DOM 测试中执行正文的 sanitizer 回归样本；覆盖事件属性、javascript:、userinfo、协议相对地址、反斜杠、回环 HTTP 地址、站内路径与 mailto:，确认危险链接剔除且允许链接/标签保留

---

<a id="fe-sec-002"></a>

### FE-SEC-002【强制】严禁在前端产物与公开环境变量中内嵌密钥，私有凭据只留服务端

- **English**: Never embed secrets in frontend bundles or public env vars; keep private credentials server-side
- **Summary**: Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / client-runtime / delivery；语言：typescript / javascript / html；浏览器说明：所有现代桌面与移动浏览器及前端构建与元框架工具链（Vite、Next.js、Nuxt、SvelteKit 等）；场景：前端公开环境变量前缀划分、第三方私有密钥隔离与服务端 BFF 转发
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SEC-003`、`FE-SEC-004`、`FE-SEC-001`、`FE-SEC-005`、`FE-SEC-008`、`FE-SEC-009`、`FE-SSR-001`、`FE-SSR-002`、`FE-ENG-002`、`FE-SEC-006`

#### 正文规定

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码；纯后端服务自身的密钥托管不在本条范围，由后端规范管，不要把本条读成“服务端代码不许持有密钥”。外链新窗口边界见 `FE-SEC-008`，日志脱敏见 `FE-SEC-009`。

1. **前端构建产物与公开环境变量均视为公开只读**：
   - 所有下发至浏览器的 HTML、JavaScript、CSS、Source Map 及客户端可读配置均对任意终端用户透明，**严禁在前端源码或静态资源中硬编码或内联任何私有密钥、API Secret、签名私钥、数据库连接串或内部管理凭据**；
   - 构建工具与元框架向浏览器暴露的公开前缀环境变量（如 Vite `VITE_*`、Next.js `NEXT_PUBLIC_*`、Nuxt `NUXT_PUBLIC_*`、SvelteKit `PUBLIC_*`）**仅允许存放公开非敏感信息**（如站点标题、公开接口前缀、非敏感功能展示开关）。公开变量的下发时机按框架核对，别一概写成构建期内联：Vite `VITE_*` 和 Next.js `NEXT_PUBLIC_*` 在生产构建时替换进客户端资源；Nuxt 4 `runtimeConfig.public` 可在服务端运行时由 `NUXT_PUBLIC_*` 覆盖并随页面载荷公开，预渲染静态文件则在生成时固化；SvelteKit 3 用 `defineEnvVars` 声明 `public: true` 后从 `$app/env/public` 读取，`static: true` 构建时内联，默认动态变量运行时读取；**无论何时下发，只允许存放非敏感的公开配置**。
2. **私有凭据严格留存服务端**：
   - 凡需携带第三方私有密钥、OAuth Client Secret、支付签名密钥或内部服务令牌才能访问的能力，必须经由受控后端服务或元框架纯服务端路由（如 BFF / Server Route）代为调用，并在服务端完成用户身份认证与最小权限校验；
   - 服务端缺少必要配置时应明确报错失败，严禁在代码中写入硬编码默认凭据兜底；客户端读取公开配置缺失时同样显式报错，不默认回退到开发环境或占位值。

#### 原因与典型错误后果

前端代码运行在不受开发者物理控制的终端浏览器中，任何写入打包产物或由浏览器直接发送的静态密钥，都只需打开浏览器开发者工具的 Network / Sources 面板即可完整提取。常见安全事故是开发者为图省事，把需要保密的第三方服务密钥写入 `.env` 中的 `VITE_*` 或 `NEXT_PUBLIC_*` 变量并直接从浏览器发起 `fetch` 请求，上线数分钟即被自动化爬虫扫走导致盗刷与数据泄露。

#### 正例

这里只示范同源传输与公开配置读取。接口前缀来自受控部署，服务端按 `FE-SEC-004` 验证来源、会话和对象权限。调用方按 `FE-API-002` 处理防重、截止时间和结果未知。

```ts
// 1. 客户端仅读取明确公开的非敏感配置，通过同源 BFF 路由调用需要私有密钥的后端能力
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX;
if (!rawPrefix) throw new Error('VITE_PUBLIC_API_PREFIX 缺失');
// 前缀只允许登记过的站内 API 基址：先按当前源解析再校验。反斜杠（/\host）、协议相对
// （//host）、内嵌 tab/换行等绕过形态解析后都会暴露为异源，路径穿越（/api/../admin）
// 解析后不再是登记基址，一律拒绝，避免 credentials:'same-origin' 预期被静默改变。
const REGISTERED_API_BASES = new Set(['/api']);
function normalizeApiBase(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw, location.origin);
  } catch {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  if (
    parsed.origin !== location.origin ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !REGISTERED_API_BASES.has(pathname)
  ) {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  return pathname;
}
const PUBLIC_API_PREFIX = normalizeApiBase(rawPrefix);

export async function createCheckoutSession(orderId: string): Promise<Response> {
  return fetch(`${PUBLIC_API_PREFIX}/checkout/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ orderId })
  });
}
```

```ts
// 2. 清晰隔离客户端公开配置：缺失必需配置时显式报错，绝不硬编码私钥或敏感默认值
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiBaseUrl ?? '');
  } catch {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  if (
    (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  // appEnv 同为必需配置：缺失时显式报错，不默认 development——生产构建漏配时静默标成开发环境比报错更危险
  const rawEnv = env.VITE_APP_ENV?.trim();
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Missing or unsupported VITE_APP_ENV value: ${rawEnv ?? '(missing)'}`);
  }
  // 返回规范化值且去掉尾斜杠（URL.href 会给无路径的 base 补 '/'），调用方拼 `${apiBaseUrl}/orders` 不会出现双斜杠
  return { apiBaseUrl: parsedUrl.href.replace(/\/$/, ''), appEnv: rawEnv };
}
```

#### 反例

```ts
// 违规：将应仅留存服务端的私有凭据放入公开前端环境变量前缀，并在浏览器直发给第三方服务
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(payload: Record<string, unknown>) {
  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${exposedProviderSecret}`
    },
    body: JSON.stringify(payload)
  });
}
```

#### 例外与检查边界

- 私有密钥禁止进入客户端包体**不设业务豁免**；若发现任何真实凭据曾误入前端仓库、构建产物或公开文档，必须立即移除并执行密钥轮换。
- 第三方服务明确设计为公开嵌入浏览器的前端发布标识（如受来源域名白名单和服务端独立验签保护的公开站点标识）不属于私有密钥，但仍须在配置注释中显式标注其公开属性与权限边界。

- **静态检查切片（`static`，`partial`）**：选择器对公开前缀环境变量名做不区分大小写的子串匹配，拦截 `SECRET`、`PRIVATE`、`PASSWORD`、`PASSWD`、`TOKEN`、`API_KEY`、`ACCESS_KEY`、`CREDENTIAL` 和 `JWT`，也匹配 `APIKEY` 和 `ACCESSKEY`。正反例见 `fixtures/lint/`。
- **人工评审边界（`manual`）**：硬编码密钥本体（名字不带敏感词就漏）查不到，本仓也未内置针对任意业务仓库的秘密扫描器。站内 API 前缀校验须复测绕过样本：`/\host`、`//host`、含 tab/换行的前缀、`/api/../admin`、带查询串或 fragment 的前缀均应被拒绝。
- **落地验收建议**：在业务仓库中应将本地及 CI 秘密扫描（如 Gitleaks 等）与构建产物关键词排查（核查 `dist/` 中无私有配置键名或敏感值）纳入交付前检查，并结合 `FE-SSR-001`、`FE-SSR-002` 核查服务端向客户端序列化传参边界。

#### 依据与边界

- FRAMEWORK · Nuxt · Runtime Config（2026-12-27）。Nuxt 4 的 public 运行时配置对客户端可见，NUXT_PUBLIC_\* 可在服务端运行时覆盖已声明值并随页面载荷公开，预渲染静态文件则在生成时固化。 是否公开取决于最终下发范围；预渲染后客户端收到的公开值不能随静态文件部署环境自动改变。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“前端构建产物与公开环境变量均视为公开只读、私有密钥严禁进入客户端、缺配置明确报错不硬编码兜底”确立为强制安全红线。 属于跨框架与跨构建链的前端安全治理强制条款；仓库级秘密扫描工具、密钥轮换机制与后端秘密托管由项目安全基础设施配套实施。
- TOOL · Vite · Env Variables and Modes（2026-12-27）。Vite 以 VITE_ 前缀向客户端暴露环境变量，构建时替换进客户端源码，暴露即公开。 只支撑 Vite 前缀口径，其他框架前缀见各自来源。
- FRAMEWORK · Next.js · Environment Variables（2026-12-27）。Next.js 以 NEXT_PUBLIC_ 前缀把变量在 next build 时打包进浏览器产物，未带该前缀的变量只在服务端可用。 只支撑 Next.js 前缀口径，运行时服务端变量不得以此方式下发。
- FRAMEWORK · SvelteKit · Environment Variables（2026-12-27）。SvelteKit 3 用 @sveltejs/kit/env 的 defineEnvVars 显式声明变量，只有 public: true 的变量可通过 $app/env/public 读取；static: true 构建时内联，默认动态变量运行时读取。 适用于锁定的 SvelteKit 3.x；$env/static/public 与 $env/dynamic/public 在 SvelteKit 3 已弃用、在 SvelteKit 4 移除，不得作为 SvelteKit 3 的推荐路径。公开变量仍不得包含秘密。
- STANDARD · WHATWG Fetch Standard（2026-12-27）。本条仅借 Fetch 说明浏览器侧构造并发送的请求头对客户端可见：任何发送自浏览器的静态密钥头均对客户端完全可见。 Fetch 标准不提供隐藏私有密钥的能力；登记表 section 其余锚点不构成本条依据。

#### 人工评审要点

- 核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体
- 核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口

---

<a id="fe-sec-003"></a>

### FE-SEC-003【强制】把登录回跳和跳转参数限制在获准目标内

- **English**: Restrict return destinations
- **Summary**: Map untrusted return keys to approved destinations and reauthorize the resolved resource.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / client-runtime / ssr / delivery；语言：any；场景：登录后回跳、通知深链、跨系统导航
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SEC-001`、`FE-SEC-002`、`FE-SEC-009`、`FE-API-005`

#### 正文规定

优先传目的地标识，由接收方映射固定路由。必须接收 URL 时，按以下清单逐项判定，任一项不合规即回到站内安全入口（不透传、不进历史、不继续转发），禁止只比较域名片段、路径前缀或协议：

1. **允许集先登记**：协议（站内相对路径，或登记的 `https:`）、完整源（scheme+host+端口，含 IDN 的 punycode 形式）、路径模板、允许的参数名与值域、fragment 策略逐项登记；fragment 默认拒绝/丢弃，例外须登记具体形态（如站内锚点 `#section` 的允许模式），不得携带嵌套跳转目标；未登记的源、路径或参数即拒绝。
2. **解析与重构**：以可信基址 `new URL(input, trustedBase)` 解析后，只取通过校验的 `pathname` 与允许参数重新构造目的地：重构的 origin 取自允许集登记值（站内为当前源、跨源为登记的 `https:` 源），不得取自输入本身；禁止把原始字符串直接赋给 `location`/`href`；参数重复出现、缺失或多值与契约不符时拒绝。
3. **绕过形态一律拒绝**：协议相对地址（`//host/...`）、反斜杠（`\\host`、路径内单个反斜杠）、前导/内嵌控制字符与空白、`userinfo`（`https://expected@evil/`）、非默认或未登记端口、与登记源不一致的 IDN/同形异义主机、双重编码（如 `%252f`）与编码穿越（`%2e%2e%2f`）、`javascript:`/`data:` 等未登记协议、把回跳地址再嵌进参数的嵌套跳转（`returnTo` 内再带 `returnTo`/`next`/`url`）、以及不在允许集内的中间转发页（同源但会继续转发的路径同样拒绝）。
4. **授权与转发**：登录完成后按新身份重新鉴权目标资源；只带必要的业务标识，禁止把凭据、上一次查询的完整地址或任意嵌套跳转继续转发。拒绝时只记录拒绝类别，不把完整目标地址写入日志（见 FE-SEC-009）。

开放互联网书签与登录回跳分开处理：书签是用户自主选择并显式确认的站外地址，不得借书签逻辑放行登录回跳参数。

#### 原因与典型错误后果

站外地址也可能使用 HTTPS。同源回跳也可能落到会继续转发的中间页，或者把用户带回前一账号的详情。

#### 正例

```js
const destinations = new Map([
  ['orders', '/orders'],
  ['profile', '/account']
]);
/** @param {URLSearchParams} query @returns {string} 仅返回登记的站内路径 */
function returnPath(query) {
  const keys = query.getAll('returnTo');
  const key = keys.length === 1 ? keys[0] : undefined;
  return (key !== undefined && destinations.get(key)) || '/';
}
```

#### 反例

```js
function returnPath(query) {
  const target = query.get('returnTo');
  return target?.startsWith('https:') ? target : '/';
}
```

#### 例外与检查边界

开放互联网书签允许用户自主选择站外地址，须与登录回跳分开表述、明确显示目的地并经用户显式确认，不得借书签逻辑放行回跳参数。身份协议的回调 URI 按已注册契约精确匹配，不能借用通用书签逻辑。

对照合法键、重复键、未登记键、身份已变的合法键，并逐项复测正文清单的绕过样本（协议相对、反斜杠、控制字符、userinfo、非默认端口、双重编码、编码穿越、未登记协议、嵌套跳转参数、中间转发页）。记录最终路径与拒绝类别，拒绝目标不得进入历史或继续转发，受限详情仍由服务端拒绝。

本仓不具备业务路由白名单，需在项目回调链上核验。

#### 依据与边界

- INDUSTRY · OWASP · Unvalidated Redirects and Forwards（2026-12-27）。使用短标识映射受信目标能避免直接信任输入 URL。 客户端映射只约束界面入口，服务端重定向也要执行自己的校验。
- STANDARD · WHATWG URL Living Standard — URL parsing（2026-12-27）。WHATWG URL 标准定义 URL 解析与规范化：以可信基址解析后，scheme、userinfo（username/password）、host、port 是校验依据，不得用字符串前缀猜测。 标准只定义解析与序列化；哪些 scheme/origin 放行、允许集如何登记与重构目标，仍是本条 LX 工程清单。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。跳转目标与访问权限分别校验，限制转发参数。 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。

#### 人工评审要点

- 核对允许集登记：协议、完整源（含端口）、路径模板、参数名与值域、fragment 策略逐项有登记，未登记即拒绝
- 用绕过样本复测：协议相对地址、反斜杠、控制字符/空白、userinfo、非默认端口、双重编码、编码穿越、javascript:/data:、嵌套跳转参数与中间转发页均被拒绝且不进入历史
- 确认解析后按通过字段重构目的地（不透传原始字符串），登录后按新身份重新鉴权，书签例外与登录回跳分开表述并显式显示站外目的地

---

<a id="fe-sec-004"></a>

### FE-SEC-004【强制】区分登录凭据、跨站写入防护与资源授权

- **English**: Separate session transport, CSRF and authorization
- **Summary**: Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / client-runtime / ssr / delivery；语言：any；场景：使用 Cookie 会话的管理站点、跨源 API 和权限切换
- **验证与门禁**：静态检查 + 人工评审（ESLint `no-restricted-syntax`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-API-005`、`FE-SEC-002`、`FE-SSR-001`

#### 正文规定

会话标识不要写入 `localStorage`。使用服务端会话 Cookie 时逐项满足以下判据，任一不满足即不合规：

- **属性**：`Secure` + `HttpOnly` 必设；`SameSite=Lax` 为默认，仅同站使用的高敏感会话用 `Strict`，确需跨站携带才用 `None` 且必须同时 `Secure` 并落实下方令牌校验；优先 `__Host-` 前缀（须 `Secure`、`Path=/`、不设 `Domain`）；不设 `Domain` 或只设最小必要域，禁止放宽到父域共享给子域；`Path` 取最小作用范围（用 `__Host-` 时为 `/`，靠路径隔离的取舍须记录）。
- **生命周期**：设空闲与绝对过期上限；登录、提权、切换身份时轮换会话标识并清除旧权限、草稿与在途结果；注销须服务端失效会话，不能只删客户端 Cookie。HttpOnly 只限制脚本读取，浏览器仍可能携带 Cookie 发起请求。

对自动附带凭据的写操作，CSRF 防护最低组合为：同步令牌（或等效的会话绑定令牌）由服务端签发、绑定当前会话、每个状态改变请求都校验，令牌不得经 GET 传递；`Origin`/`Referer` 与 Fetch Metadata（`Sec-Fetch-Site`）作为纵深信号校验，信号缺失或不符时对 Cookie 鉴权的写请求 fail closed（拒绝），除非令牌校验已通过且契约明示该信号可缺失的客户端范围。禁止用 GET 改状态。仅靠 SameSite、仅靠 CORS 或仅靠自定义请求头存在，都不算完成 CSRF 防护。

CORS 只控制响应共享：跨源携带凭据时精确列出受信源并显式 `Access-Control-Allow-Credentials: true`，禁止 `Access-Control-Allow-Origin: *` 与凭据并用，响应须带 `Vary: Origin`（及预检相关的 `Vary: Access-Control-Request-Headers/Method`），预检通过不等于已授权。菜单显隐只服务交互，服务端仍要逐次校验当前主体、动作与目标对象。

显式授权头方案为例外而非默认：须写明令牌存放位置（优先内存、短期有效，禁止长期存 `localStorage`）、XSS 一旦发生即可窃取/冒用的暴露面、轮换与撤销方式，并独立检查资源访问权限。

#### 原因与典型错误后果

即使浏览器不给脚本读取响应，写入也可能生效。只有角色标记而没有对象级检查，会把同一角色的不同业务范围混在一起。

#### 正例

```text
Set-Cookie: __Host-session=<opaque>; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=<空闲上限秒数>（虚构样例；绝对过期另在服务端判定）
取消预约 R7
浏览器 → 同源 POST，携带会话 Cookie 与绑定该会话的防伪令牌（请求头）
服务端 → 校验会话、令牌绑定、Origin/Sec-Fetch-Site、R7 归属和当前可取消状态
缺少/不匹配令牌、来源信号不符或对象不在授权范围 → 拒绝，预约与通知均保持不变
跨源读取 → 仅精确受信源 + Allow-Credentials + Vary: Origin，预检通过仍须逐次授权
```

#### 反例

```text
登录后把会话标识和角色长期存入 localStorage
页面隐藏取消按钮 → 接口仅凭传入的角色执行取消
前端读不到跨域回执 → 直接判定取消未执行
```

#### 例外与检查边界

无登录态的公开只读页无需生成会话令牌。显式授权头方案须写明令牌存放（优先内存、短期有效，不长期存 `localStorage`）、XSS 暴露面与轮换/撤销，仍须独立检查资源访问权限。

在隔离服务对比合法写入、缺少防伪证明、超出对象权限三个用例，查业务记录和通知次数。另设跨源读取样本，单独记录浏览器读取结果。

选择器只静态检查直接 `localStorage.setItem(...)` 调用的字符串字面量首参数是否包含 `token`、`jwt` 或 `session`，正反例夹具在 `fixtures/lint/`。动态键、`window.localStorage.setItem`、直接属性写入以及不含这些字样的键名均查不到。必须核验服务端策略和实际数据，本仓页面测试不能证明会话安全。

#### 依据与边界

- INDUSTRY · OWASP · Cross-Site Request Forgery Prevention（2026-12-27）。本条仅引用 SameSite Cookie 属性与同步令牌（Synchronizer Token）两部分：会话写入可采用服务端校验的同步令牌，SameSite 能提供额外防护。 令牌模式依赖会话契约，不要求所有认证方案使用同一机制。Origin/Fetch Metadata 与 CORS 细节为本条 LX 工程清单，不冒充 OWASP CORS 指南原文。
- INDUSTRY · OWASP Cheat Sheet Series — Session Management（2026-12-27）。OWASP Session Management：会话 ID 须足够熵、无语义；Cookie 设 Secure、HttpOnly、显式 SameSite 与名称前缀绑定，登录等信任变化时轮换 ID，注销须服务端失效。 SameSite 取值判据、Path/Domain 最小作用范围与过期上限是本条在该口径上的工程收紧；令牌模式与具体会话契约仍由项目定义。
- INDUSTRY · OWASP · HTML5 Security（2026-12-27）。同源脚本能读本地存储中的会话标识。 可读性与服务端授予权限是两件事。
- STANDARD · WHATWG Fetch Standard（2026-12-27）。请求凭据模式和跨源响应共享是不同判断。 浏览器限制脚本读取响应，不能据此认定服务端没有收到写入。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。隔离用户态，禁止把按钮显隐或本地声明当成授权。 无登录态的公开只读页无需生成会话令牌。

#### 人工评审要点

- 逐项核对 Cookie 属性：Secure、HttpOnly、SameSite 取值判据、__Host- 前缀条件、Path/Domain 最小作用范围、过期与登录/提权轮换、注销服务端失效
- 核对 CSRF 最低组合：令牌绑定会话并在每个状态改变请求校验，Origin/Referer/Fetch Metadata 缺失或不符时对 Cookie 鉴权写请求 fail closed，GET 不改状态
- 核对 CORS：精确受信源、无通配符携凭据、Vary: Origin、预检不等于授权；拒绝分支零业务副作用，证据中去掉真实凭据

---

<a id="fe-sec-005"></a>

### FE-SEC-005【强制】对文件接收、读取和预览分别设防

- **English**: Authorize file access and isolate previews
- **Summary**: Treat type hints as untrusted, check access on each read and isolate active content from the application origin.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / client-runtime / ssr / delivery；语言：any；场景：工单附件、文档预览和受限下载
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-API-007`、`FE-API-008`、`FE-SEC-001`、`FE-SEC-002`、`FE-SEC-009`、`FE-PERF-003`

#### 正文规定

文件选择器中的 `accept`、扩展名、声明类型和大小提示只用于尽早反馈，服务端按以下清单逐项校验，任一不满足即隔离/拒绝，不得把“已传输”显示为“可安全查看”：

- **实际格式**：以魔数与解析/解码结果判定真实类型（如图片须能解码、文档须能被受控解析器打开），与扩展名/声明类型不符即拒绝；校验上传权限、单文件与总量大小、文件个数。
- **解压与恶意内容**：压缩包限制条目数、解压后总大小与压缩比（防解压炸弹），条目路径拒绝 `../` 与绝对路径；按风险做恶意文件扫描，未通过/待检文件隔离存放、不可预览下载。
- **存储**：文件名只作展示元数据（清洗路径分隔符与控制字符，防路径穿越），落盘用随机存储键、置于 Web 根之外，不以用户文件名拼路径或 URL。

读取原件、缩略图和预览都要分别核对主体、租户、版本与授权，检查结果绑定具体版本字节。响应与呈现须满足：

- **响应头**：`Content-Type` 由服务端按校验结果确定并带 `X-Content-Type-Options: nosniff`；原件与活动内容下载带 `Content-Disposition: attachment`（文件名经编码清洗）；预览文档响应带 CSP 沙箱，两种形态不等效、按预览内容选：只加沙箱限制用 `Content-Security-Policy: sandbox`（不限制子资源加载）；转换后预览不需要任何子资源时用 `default-src 'none'; sandbox`（额外禁一切子资源，含图片/样式的预览会被打空，不要无脑套用）。禁止以应用源的 `text/html` 内联呈现不可信内容。
- **沙箱形态**：HTML、SVG 等活动内容优先可信转换后的静态结果；确需内嵌预览时用隔离源（独立域名/子域，不携带应用 Cookie、不与应用同源）加 `<iframe sandbox>`：脚本确需运行时按需单给 `allow-scripts`，但不得与 `allow-same-origin` 同给（同源内容两者齐备时可自行移除沙箱），逐项评审并记录。禁止把原始文件写入同源页面（`innerHTML`/`document.write` 等，见 FE-SEC-001）。
- **短期访问地址**：绑定主体、租户、文件版本与单一用途，设短有效期、可撤销、授权撤销即失效；禁止长期可分享地址，完整地址不得记入日志/遥测（见 FE-SEC-009）。本地预览的对象 URL 在最后消费者释放时回收（见 FE-PERF-003）。

#### 原因与典型错误后果

附件替换后，旧检查结果可能被套在新字节上。即使详情接口拒绝访问，无鉴权的预览地址也可能继续暴露文件。

#### 正例

```text
附件 D 第 3 版 → 待检（隔离存放），仅显示进度
第 3 版通过 → 有权限者取得该版本静态预览：服务端定 Content-Type + nosniff + CSP sandbox
原件下载 → 重新授权 + Content-Disposition: attachment；短期地址绑定主体/版本/用途、可撤销
替换为第 4 版 → 退回待检，迟到的第 3 版回执不解锁预览，旧短期地址失效
```

#### 反例

```text
选择器只允许图片 → 上传完成即视为可信
沿用文件名命中上次检查 → 在应用页面直接内嵌原件
```

#### 例外与检查边界

明确公开的静态资源可以按公开缓存策略读取。公开分发仍要约束发布主体和活动内容的执行环境。

用无害样本覆盖类型不符（魔数与声明不一致）、超限、解压条目穿越、检查中替换和授权撤销。分别核对原件、缩略图和预览的响应头（Content-Type/nosniff/Content-Disposition/CSP sandbox）与沙箱形态，关闭面板后确认不再接收迟到结果、对象 URL 已回收。

需要存储与鉴权服务配合，前端资源回收测试仅能证明本地行为。

#### 依据与边界

- INDUSTRY · OWASP · File Upload（2026-12-27）。文件声明类型可被伪造，存放位置与用户权限需要单独控制。 具体白名单、检查服务和隔离域由部署设计决定。CSP sandbox、iframe sandbox 与隔离源的组合形态为本条 LX 工程清单，不冒充 MDN/OWASP 指南原文。
- OFFICIAL · MDN · X-Content-Type-Options header（2026-12-27）。MDN 说明 nosniff 两重效果：script/style 目标 MIME 不符时阻断请求；其他响应按声明的 Content-Type 原样使用、不嗅探推断。 前提是服务端 Content-Type 本身声明正确，nosniff 不替错误声明纠错。
- OFFICIAL · MDN · Content-Disposition header（2026-12-27）。MDN 说明 attachment 使浏览器下载而非内联呈现，filename/filename\* 给保存名且两者同在时 filename\* 优先，路径分隔符会被浏览器变换。 原件下载带 attachment 是本条对不可信内容的工程要求；文件名仍须服务端编码清洗，不得原样回显用户输入。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。预览必须消费获准版本，不得直接以应用权限呈现不可信活动内容。 明确公开的静态资源可以按公开缓存策略读取。

#### 人工评审要点

- 核对服务端校验清单：实际格式（魔数/解析解码）、大小与解压上限、恶意文件扫描与隔离、文件名路径穿越、随机存储键与 Web 根外存放
- 核对响应头与沙箱形态：服务端定 Content-Type、nosniff、原件 Content-Disposition、预览 CSP sandbox 与 iframe sandbox 属性、隔离源无应用 Cookie
- 检查原件/缩略图/预览分别重新授权，短期地址绑定主体/租户/版本/用途且可撤销，日志不记完整地址，对象 URL 按 FE-PERF-003 回收

---

<a id="fe-sec-006"></a>

### FE-SEC-006【推荐】为第三方脚本限定权限、数据和退出路径

- **English**: Bound third-party script privileges
- **Summary**: Review vendor code, data flows and failure behavior before loading it in a privileged page.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / client-runtime / ssr / delivery；语言：any；场景：埋点、客服窗口、图表 CDN 与标签管理器
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-ENG-003`、`FE-SEC-002`、`FE-PERF-004`、`FE-SEC-007`

#### 正文规定

先列脚本能读取的页面、存储和网络，核实是否可改为最小字段事件或受限框架。同页加载的第三方脚本与自有脚本同权限：可读 DOM、存储并以页面源发请求，「限定权限」不能靠约定实现，须靠隔离手段——优先最小字段事件转发，其次跨源 `iframe sandbox`（脚本确需运行时按需单给 `allow-scripts`，但不得与 `allow-same-origin` 同给：同源内容两者齐备时可自行移除沙箱）；权限策略（Permissions Policy）只能在 iframe 嵌入场景补充收窄强大功能（如摄像头、定位），收窄不了同页第三方脚本读 DOM、存储和发请求的能力，不得把它当作同页脚本的隔离手段。确需同页脚本时按同源代码同等评审。按授权策略延迟加载，拒绝或撤回时停止采集与转发。明确实际执行的下游脚本来源。

撤回授权后已加载脚本无法真正卸载：须停采、清队列与监听器、按厂商 API 删除/停用，无法确认停净时要求刷新页面后才算撤回生效，并记录残留处置。CSP `script-src`（含 nonce/严格动态）与 Trusted Types 作为纵深，限制可执行来源与危险接收点。

对可固定内容的外部资源评估版本锁定和 SRI，跨源资源同时核对 CORS。频繁变化的服务不能靠一个失效摘要维持安全，需检查变更通知、来源策略、隔离和停用方式。可选脚本拒载不得阻塞主流程。

#### 原因与典型错误后果

把订单对象原样传给分析服务会把后加的字段一起送出。页面即使删掉入口，已经注册的监听器仍可能继续采集。

#### 正例

```js
function recordCheckout(consent, track, itemCount) {
  // consent 须带时效：未授权、已撤回、缺 expiresAt 或已过期的授权一律不得上报。
  // 注意 expiresAt 缺失时 undefined <= Date.now() 为 false，只写过期比较会放行无时效授权。
  if (
    consent?.granted !== true ||
    !Number.isFinite(consent.expiresAt) ||
    consent.expiresAt <= Date.now()
  )
    return;
  if (!Number.isSafeInteger(itemCount) || itemCount < 1) return;
  track('checkout', { size: itemCount > 5 ? 'large' : 'small' });
}
```

#### 反例

```js
function recordCheckout(track, order) {
  track('checkout', { ...order, url: location.href });
}
```

#### 例外与检查边界

支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。仅在策略允许的页面和时机采集获准字段。

在测试环境拒绝加载脚本、撤销授权并重复进出页面，检查请求、队列、监听器与主流程。新增订单字段后复查实际外发体。

本仓没有接入第三方采集服务，实际授权与网络行为需在目标应用验收。

#### 依据与边界

- INDUSTRY · OWASP · Third Party JavaScript Management（2026-12-27）。页面内第三方脚本可接触页面数据，完整性校验和隔离有不同作用。 子资源完整性只核验指定资源的内容，不能审查运行时数据用途。SRI/CSP/Trusted Types 的具体语法为本条 LX 纵深要求，不冒充 MDN 文档原文。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。对可选脚本记录负责人、触发条件和停用后的核心链路。 支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。

#### 人工评审要点

- 查明谁能改脚本、隔离形态（同页/跨源沙箱/最小字段转发）与 CSP script-src 配置
- 复测拒绝与撤回：停采、清队列与监听器、必要时刷新后才算撤回生效，授权带时效

---

<a id="fe-sec-007"></a>

### FE-SEC-007【推荐】先以报告模式演练 CSP，再分阶段切换到强制模式

- **English**: Rehearse CSP in report-only mode before enforcing it
- **Summary**: Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / delivery / client-runtime；语言：any；场景：存量站点首次引入 CSP，或收紧既有 script-src/connect-src 等指令；含第三方脚本、内联脚本或多模板页面的站点评估强制 CSP 的破坏面
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SEC-001`、`FE-SEC-006`、`FE-ENG-003`、`FE-SEC-009`

#### 正文规定

场景：存量站点首次引入 CSP，或要收紧既有策略。直接强制的风险是把自家脚本、字体、接口与第三方组件一起拦下，且破坏面要等用户报错才知道；因此先演练、后强制，分四步走。

1. **先上报告模式，且报告必须真的送得出去。** 用响应头 `Content-Security-Policy-Report-Only` 下发候选策略，并同时声明报告去向：以 `Reporting-Endpoints` 头定义端点名、策略内用 `report-to <端点名>` 引用；过渡期可再带已弃用的 `report-uri <URL>` 覆盖尚不支持 `report-to` 的浏览器（支持 `report-to` 的浏览器会忽略 `report-uri`，两个端点收到的报文格式不同，收集端须都能解析）。没有报告指令的报告模式等于没装：不拦截、也不上报。报告模式头不能写在 `<meta>` 里；`sandbox` 指令在报告模式下被忽略（连报告都不产生），不能靠它演练沙箱效果；`frame-ancestors` 在报告期只上报不拦截，切换当天才真正拦嵌入，这两条都要在切换时单独对待（见第 3 步）。报告端点本身也要治理：限流防刷，报告里的 `documentURL`/`blockedURL` 可能带敏感查询串，收集端按 `FE-SEC-009` 脱敏并设保留期，且不得据报告自动加白。报告模式不提供任何保护，对外口径不得宣称站点「已启用 CSP 防护」。
2. **观察期按覆盖面而非天数验收。** 观察须覆盖主要页面模板、登录后链路与低频但关键的流程（如支付、找回密码、文件上传），低流量站点靠自然流量凑不齐覆盖时，须用自动化巡检或人工走查补齐。报告按来源分类处置：自有资源漏配就修代码或补最小来源；第三方合法依赖按 FE-SEC-006 评审后给最小指令；浏览器扩展、注入型工具产生的噪声只登记过滤，**严禁为消音把噪声来源写进白名单，更严禁加 `'unsafe-inline'`、`'unsafe-eval'` 或 `*` 让报告清零**——那等于把策略改成不设防。疑似真实注入的报告（陌生域名脚本、异常 `blockedURL`）按安全事件处理，不等观察期结束。
3. **切换强制时策略字符串不变，只换头名。** 观察结论成立后，把同一份策略从 `Content-Security-Policy-Report-Only` 移到 `Content-Security-Policy`，报告指令保留，强制后继续收集违规（报告中 `disposition` 由 `report` 变为 `enforce`，可据此区分阶段）。切换前预备并演练回退：能在一次发布内退回报告模式或上一版强制策略。禁止在切换同一次发布里顺手改指令——出问题时将分不清是强制本身还是新指令造成的。例外是报告期演练不到的指令：含 `sandbox` 的策略不得只换头名直接全量生效——沙箱限制在报告期被忽略、从未演练，切换当天才第一次作用到页面，须先在预发以强制模式验证沙箱对预览/插件的影响，或分阶段切换（先强制不含 `sandbox` 的版本，再单独一轮加 `sandbox`）；`frame-ancestors` 同理，切换前确认合法嵌入方清单。
4. **收紧靠下一轮报告模式迭代。** 已强制的策略保持不动，把更严的候选策略（如去掉某个 CDN 来源、改 nonce + `'strict-dynamic'`）以报告模式与强制头并行下发，重复第 2、3 步。多个策略并存时浏览器逐条独立评估，强制头拦截、报告头只上报，正适合这种渐进收紧。nonce 方案中 nonce 须每响应随机生成且不可复用或写死在模板里，写死的 nonce 等同没有。

#### 原因与典型错误后果

直接强制一份没演练过的策略，常见后果是登录页脚本被拦、支付组件白屏，而团队只能靠用户投诉定位；为快速恢复又把策略改成 `'unsafe-inline' *`，从此 CSP 形同虚设。反过来，只上报告模式却没配报告端点，或配了端点从不看报告，几个月后「观察期结束」切换强制，破坏面与第一天直接强制没有区别。把扩展噪声当合法来源加白，则是把攻击面亲手写进策略。

#### 正例

自有资源为主的站点，候选策略先以报告模式下发（端点与策略同响应返回）：

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy-Report-Only: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

观察覆盖主要模板与登录后链路、违规分类处置完毕后，同一字符串切换为强制头，报告保留：

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

图片、字体、接口若有跨源来源，应在观察期按报告逐项补最小来源（如 `img-src 'self' https://cdn.example.com`），而不是预先放宽到 `https:` 或 `*`。预期报告量也要先有数：`base-uri 'none'` 会打掉合法的 `<base>` 元素，`default-src 'self'` 会对内联脚本/样式与 `data:` 图片逐条上报，观察期先分类处置，不要被报告量吓得直接放宽。

#### 反例

```html
<!-- 报告模式写进 meta 不生效：既不拦截也不上报，团队却以为在观察 -->
<meta http-equiv="Content-Security-Policy-Report-Only" content="default-src 'self'" />
```

```http
# 未经演练直接强制，且为消音加了 unsafe-inline 与通配来源，策略不设防
Content-Security-Policy: default-src * 'unsafe-inline' 'unsafe-eval'
```

#### 例外与检查边界

正在遭受利用中的注入攻击时，可跳过完整观察期直接强制止血，但须同时开启报告收集、预备回退，并在事后补做违规分类与收紧。无法控制响应头的静态托管只能用 `<meta>` 交付强制策略：`frame-ancestors`、`report-uri`、`sandbox` 与报告模式在 meta 中均被忽略、不可用（`report-to` 在 meta 中可用，但它引用的端点须由 `Reporting-Endpoints` 响应头声明，控制不了响应头时同样送不出去），须明示保护范围小于响应头方案，不得宣称等效。新站若资源来源完全自控且已在预发环境以强制模式完整走查，可缩短生产观察期，但报告收集仍应保留。

在预发或生产抽查各模板的 HTML 响应头，确认报告端点为 HTTPS 且能收到主动触发的测试违规（如临时加载一个策略外图片）；核对违规分类记录与策略变更一一对应、无噪声加白；切换强制后走查登录、提交、第三方组件链路，并实际演练一次回退。

本仓无生产站点与报告收集端点，报告到达率、浏览器差异与切换效果须在目标应用验收；本条未实测各浏览器 `report-to` 的实际支持面，兼容口径以 MDN 核验日记载为准。

#### 依据与边界

- OFFICIAL · MDN · Content-Security-Policy-Report-Only header（2026-12-27）。Content-Security-Policy-Report-Only 只监测违规而不强制执行，可在正式启用 Content-Security-Policy 前测试或修复违规；无 report-to（或旧 report-uri）时报告无处可送、基本不起作用；report-to 须先用 Reporting-Endpoints 响应头声明端点；该头不支持写在 meta 元素中，且 report-only 下 sandbox 指令被忽略。 MDN 说明的是机制与语法，不规定观察期长短、违规分类口径与切换门槛；report-to 尚非全浏览器支持，MDN 建议过渡期同时声明已弃用的 report-uri，支持 report-to 的浏览器会忽略 report-uri。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。报告须按「自有资源漏配 / 第三方合法依赖 / 浏览器扩展等噪声 / 真实注入迹象」分类处置，噪声不得靠放宽策略消音；切换强制前须覆盖主要模板与登录后链路，并预备回退到上一版策略的发布路径。 观察期与违规清零口径由项目按流量与页面覆盖自定，本条不给统一天数；报告模式本身不提供任何拦截保护，不得对外宣称已受 CSP 保护。

#### 人工评审要点

- 用 curl 或浏览器网络面板核对每个 HTML 响应同时带 Reporting-Endpoints 与报告模式头，且端点为 HTTPS、能收到测试违规报告
- 抽查违规报告的分类记录：自有漏配已修代码或补最小来源，扩展噪声未被写进策略白名单
- 切换强制后复测登录、支付/提交、第三方组件等关键链路，并演练一次回退到报告模式或上一版强制策略

---

<a id="fe-sec-008"></a>

### FE-SEC-008【推荐】外部链接新窗口打开应显式声明 rel="noopener noreferrer"

- **English**: Explicitly declare rel="noopener noreferrer" when opening external links in a new window
- **Summary**: Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults.
- **适用作用域**：宿主：browser；阶段：authoring / client-runtime；语言：html / typescript / javascript；浏览器说明：所有现代桌面与移动浏览器；场景：外部链接新窗口打开（target="_blank"）与 window.open 外链调用
- **验证与门禁**：静态检查 + 人工评审（ESLint `lingxiao/no-blank-without-rel`、eslint-plugin-vue `vue/no-template-target-blank`）（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SEC-002`、`FE-SEC-009`、`FE-HTML-005`

#### 正文规定

1. **守住外部链接新窗口边界**：
   - 现代 HTML 链接的 `_blank` 在通常情况下已有隐式 `noopener` 行为。为明确旧宿主策略并控制来源传递，本手册采用更严格的显式约定。
   - 所有使用 `target="_blank"` 打开外部站点的 `<a>` 链接，应显式声明 `rel="noopener noreferrer"`；
   - 使用 `window.open(url, '_blank', 'noopener,noreferrer')` 打开外部地址时同样应显式传入 `noopener,noreferrer`，既防止旧宿主环境下外站通过 `window.opener` 操纵来源页，也避免通过 `Referer` 泄露当前页面路径或查询参数中的潜在敏感信息。注意带 `noopener` 时 `window.open` 返回 `null`、调用方拿不到新窗口句柄，不得据此判断打开失败或再写 `opener` 协作逻辑。

#### 原因与典型错误后果

外部站点链接漏写 `rel="noopener noreferrer"`，会导致来源页 URL 中可能附带的业务上下文经 `Referer` 外泄，或在旧嵌入式 WebView 中引发反向标签页劫持（reverse tabnabbing）：外站通过 `window.opener` 把来源页导航到仿冒登录页，用户回到原标签时难以察觉。

#### 正例

```html
<!-- 外部站点新窗口链接显式声明 rel="noopener noreferrer" -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

```ts
// window.open 同样显式传入特性参数；带 noopener 时返回 null，不得据此判失败
export function openExternalReference(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
```

#### 反例

```html
<!-- 违规：外部新窗口链接未显式声明 rel="noopener noreferrer" -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

#### 例外与检查边界

- 仅在明确需要 `window.opener` 双向通信且严格校验同源 `origin` 的站内弹窗场景下，可经安全评审豁免 `noopener`；所有跨站外部链接均不应省略 `rel="noopener noreferrer"`。
- 同源站内链接新窗口打开不强制 `noreferrer`，但显式声明无副作用，统一写法更易评审。

- **静态检查切片（`static`，`partial`，`warn`）**：`target="_blank"` 字面量缺 `noopener`/`noreferrer`（缺哪个报哪个）由本地规则 `lingxiao/no-blank-without-rel` 以 `warn` 提醒，Vue 模板由 `vue/no-template-target-blank`（同为 `warn`）查，正反例夹具在 `fixtures/lint/`；带 `{...spread}` 的元素与动态 `rel` 放行。`warn` 不拦 CI，与本条【推荐】等级对齐，命中靠评审确认。
- **人工评审边界（`manual`）**：`window.open` 特性参数、动态拼接的 `rel` 与同源协作豁免的 `origin` 校验查不到，须评审兜底。

#### 依据与边界

- STANDARD · WHATWG HTML · Link types（2026-12-27）。HTML 区分新窗口 opener 和来源信息的传递。 显式同时设置两项属于本手册的外链策略。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“新窗口外链显式标注 rel="noopener noreferrer"”确立为推荐级外链策略：现代浏览器对 _blank 已有隐式 noopener，显式声明主要为旧宿主策略明确与控制 Referer 来源传递。 本条为【推荐】级；跨站外部链接仍应保持显式声明，同源协作弹窗的豁免见例外条件。

#### 人工评审要点

- 核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）

---

<a id="fe-sec-009"></a>

### FE-SEC-009【强制】前端日志、错误上报与诊断输出严禁输出凭据原文

- **English**: Never emit credential material in frontend logs, error reports, or diagnostics
- **Summary**: Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / client-runtime / delivery；语言：typescript / javascript；浏览器说明：所有现代桌面与移动浏览器及随前端交付的 BFF/服务端路由；场景：前端日志、全局错误拦截、埋点与排障导出脱敏
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SEC-002`、`FE-SEC-008`、`FE-SEC-003`、`FE-SEC-005`、`FE-SEC-007`

#### 正文规定

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码及其日志面；纯后端服务自身的日志治理不在本条范围，由后端规范管。

1. **前端日志、错误上报与诊断输出强制脱敏**：
   - 浏览器控制台日志、全局异常监控遥测、网络拦截器诊断日志及测试导出产物，**严禁输出或上报 `Authorization`、`Cookie`、`Set-Cookie`、`Proxy-Authorization`、私有 API Key、密码、一次性令牌原文及含凭据的完整 URL 查询串**；
   - 诊断输出仅保留脱敏后的字段名、来源位置或状态码摘要（例如将敏感请求头统一替换为 `'[REDACTED]'`）。真要保留请求头形状排障，走白名单：只有明确允许的头名保留原值，其余一律 `[REDACTED]`——黑名单迟早漏掉 `x-api-key`、`x-auth-token` 这类没列进去的凭据头。分面执行：浏览器面中 `Cookie`/`Set-Cookie` 本为禁读/禁写头，脱敏重点是 `Authorization`、API Key 与含凭据的 URL；服务端/BFF 日志面则须同时脱敏 `Cookie`、`Set-Cookie` 与上游凭据，不得把服务端日志原样转发到客户端遥测。

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

#### 原因与典型错误后果

封装请求错误上报时直接把整个 `Request` / `headers` 对象序列化发往第三方监控平台，会导致大量线上用户的 `Authorization` Bearer 令牌与 `Cookie` 明文落盘在日志系统中；日志的访问面通常比生产数据库宽得多，一次日志泄露等于批量凭据泄露，且事后只能靠轮换补救。

#### 正例

```ts
// 只记录允许的动作和状态码，不复制请求头、原始错误或响应体。
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}

// 需要保留请求头形状排障时走白名单：只有明确允许的头保留原值，其余一律 [REDACTED]。
// 黑名单迟早漏掉 x-api-key、x-auth-token 这类没列进去的凭据头，白名单不会。
const ALLOWED_HEADERS = new Set(['content-type', 'accept', 'cache-control']);
export function redactedHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, name) => {
    out[name] = ALLOWED_HEADERS.has(name.toLowerCase()) ? value : '[REDACTED]';
  });
  return out;
}
```

#### 反例

```ts
export function reportOutboundFailure(requestHeaders: Headers): void {
  // 违规：直接将包含 Authorization / Cookie 的原始请求头输出到控制台或远端错误日志
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));
}
```

#### 例外与检查边界

- 前端日志与遥测禁止输出认证凭据原文**不设业务豁免**；若发现任何真实凭据曾误入日志、遥测或公开文档，必须立即移除并执行密钥轮换。
- 只记录错误码、字段名与可公开追踪标识不属于豁免，而是本条要求的正常形态。

用可识别的虚构标记填充查询参数和表单，使请求失败。核对控制台、遥测载荷与导出的错误报告，标记不应出现在未授权位置。测试样本不得取自真实用户。

- **人工评审边界（`manual-only`）**：日志脱敏查不到静态检查器，本仓也未内置针对任意业务仓库的秘密扫描器。
- **落地验收建议**：在业务仓库中应将客户端日志脱敏单元测试与 CI 秘密扫描纳入交付前检查。

#### 依据与边界

- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“前端日志与遥测强制脱敏 Authorization/Cookie 等凭据，只记录允许的错误码、字段名与可公开追踪标识”确立为强制安全红线。 本条覆盖随前端交付的浏览器面与 BFF/服务端路由日志面；纯后端服务自身的日志治理由后端规范管。

#### 人工评审要点

- 核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数

---
