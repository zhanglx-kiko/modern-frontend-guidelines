# FE-PERF-001 · Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines

**执行摘要** 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强。

> v0.1.0 · 【推荐】 · Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.

**适用** 宿主 browser；阶段 authoring/build/client-runtime/delivery；语言 html/css/javascript/typescript；浏览器 以项目明确登记的目标浏览器基线与 Web Platform Baseline（Widely Available / Newly Available）口径为准

**场景信号** 引入现代 CSS 属性、DOM/Web API 或运行时能力前的兼容性判定；基于特性探测的渐进增强、轻量化回退与构建目标口径管理

## 正文规定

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

## 验证方法

人工评审 · 仅人工评审

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码是否避免基于 User-Agent 字符串脆弱判断浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

**例外** 运行在单一受控内核的专用应用，或纯装饰性视觉增强特性，可按实际宿主版本或自然忽略原则放宽通用 Baseline 约束。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-ENG-002](./FE-ENG-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-001 原条款](../references/08-perf-security.md#fe-perf-001)，读到下一条规则前停止。
