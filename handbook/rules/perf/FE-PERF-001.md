---
id: FE-PERF-001
titleZh: 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强
titleEn: Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines
summaryEn: Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.
level: 推荐
chapter: '14'
domain: PERF
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
    - client-runtime
    - delivery
  languages:
    - html
    - css
    - javascript
    - typescript
  browserBaseline: '以项目明确登记的目标浏览器基线与 Web Platform Baseline（Widely Available / Newly Available）口径为准'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 引入现代 CSS 属性、DOM/Web API 或运行时能力前的兼容性判定
    - 基于特性探测的渐进增强、轻量化回退与构建目标口径管理
sources:
  - key: webdev-baseline
    basis: 'Web Platform Baseline 定义了主流核心浏览器引擎（Chrome、Edge、Firefox、Safari）跨引擎支持状态：Newly Available 表示全部核心引擎最新稳定版已支持，Widely Available 表示进入全引擎支持后已稳定普及超过 30 个月，可用于客观评估 Web 平台特性的通用可用性。'
    boundary: 'Baseline 反映跨主流核心引擎的通用普及阶段，不能代替项目真实用户设备分布核查（如受控内网旧内核或嵌入式 WebView），且构建配置中的语法 target 并不等同于运行时 polyfill 覆盖或真机实测结果。'
  - key: whatwg-dom-abortsignal
    basis: 'AbortSignal.timeout 的可用性须运行时探测，不支持时以 AbortController 加定时器回退。'
    boundary: '探测写法与回退策略为凌霄版工程要求。'
  - key: w3c-css-viewports
    basis: 'dvh 等动态视口单位须以 vh 回退声明打底，旧引擎忽略不认识的声明而保留回退值。'
    boundary: '回退顺序与 @supports 探测范围为凌霄版工程要求。'
  - key: lx-engineering-policy
    basis: '凌霄版要求工程团队区分“编译/打包语法目标”“运行时 Web API 与 CSS 支持”及“实机浏览器验证结论”，禁止仅凭 build 通过就对外宣称多浏览器兼容。'
    boundary: '本条为【推荐】级兼容治理实践；具体采用的 Baseline 年份或浏览器版本下限由各项目依据受众数据明确登记。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '打包器 target 配置仅约束语法转译范围，既不会自动验证所有浏览器运行时 API/CSS 支持度，也不等价于多引擎真机通过；需结合目标浏览器基线文档、特性探测代码评审及目标引擎实测共同验收。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退'
    - '核查源码是否避免基于 User-Agent 字符串脆弱判断浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用'
    - '核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容'
exceptions:
  allowed: true
  summary: '运行在单一受控内核的专用应用，或纯装饰性视觉增强特性，可按实际宿主版本或自然忽略原则放宽通用 Baseline 约束。'
  conditions:
    - '运行于锁定引擎版本的受控宿主（如内部 Electron/Tauri 桌面端或专用终端浏览器），可依据实际锁定引擎支持矩阵直接评估特性'
    - '纯视觉装饰性 CSS 增强在不支持的浏览器中被自然忽略且不影响内容可读性与交互完成时，无需为旧引擎注入重型 JS polyfill'
  approvalAndVerification: '在项目架构文档或发布说明中记录受控宿主版本范围及降级表现，并在目标引擎中实测主流程可用。'
relatedRules:
  - FE-AGT-001
  - FE-CSS-001
  - FE-ENG-002
  - FE-PERF-002
  - FE-PERF-006
keywords:
  zh:
    - Web Baseline
    - 浏览器兼容性
    - 渐进增强
    - 特性探测
    - 构建目标
    - 兼容性边界
  en:
    - web baseline
    - browser compatibility
    - progressive enhancement
    - feature detection
    - build target
    - widely available
---

## 正文规定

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

## 原因与典型错误后果

前端生态更新迅速，如果缺少客观的能力判定基线，团队容易滑向两个极端：要么盲目在源码中引入最新实验 API 导致部分用户白屏报错，要么为了兼容模糊的“老浏览器”无差别引入大量冗余 polyfill 导致包体膨胀。同时，将 `build.target` 误当成兼容保证，是交付口径失真的高频根源。

常见违规后果包括：

- 仅因 `vite build` 配置了某个 `target` 且编译通过，便未加探测直接调用较新 Web API，导致在尚未覆盖该 API 的旧版 Safari 或内嵌 WebView 中抛出 `TypeError: ... is not a function`；
- 通过 `navigator.userAgent` 判断浏览器名称与版本号来切换逻辑，浏览器冻结 UA 字符串或出现同内核派生浏览器后逻辑瞬间失效；
- 将只在本地 Chromium 跑过的页面包装成“全浏览器兼容”，线上爆发跨引擎布局错位或接口不兼容。

## 正例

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

## 反例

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

## 例外与不适用条件

- 明确运行在单一受控客户端内核（如绑定固定版本 Chromium 的 Electron/Tauri 应用或内部统一终端）的工程，可直接以锁定引擎的实际能力矩阵作为判定基线，无需为外部未覆盖浏览器维护额外回退。
- 对于不影响信息获取与任务完成的纯视觉微增强（如细腻圆角、滚动条外观修饰），允许在不支持的浏览器中自然降级忽略，无需额外编写脚本模拟。

## 检查方式与覆盖边界

- **仅人工评审与目标环境实测（`manual-only`）**：本仓未配置浏览器兼容扫描插件，且打包构建工具不会替代跨引擎运行时核查。
- **验收要点**：代码评审时须核对项目浏览器基线文档、特性探测与回退路径，并在交付报告中如实区分“构建语法目标”与“已实际验证的浏览器引擎及版本”（参见 `FE-ENG-002` 与 `FE-AGT-001`）。
