# FE-PERF-001 · Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines

**执行摘要** 依据 Web Baseline 与目标浏览器基线做特性判定与渐进增强。

> v1.0.0 · 【推荐】 · Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.

**适用** 宿主 browser；阶段 authoring/build/client-runtime/delivery；语言 html/css/javascript/typescript；浏览器 以项目明确登记的目标浏览器基线与 Web Platform Baseline（Widely Available / Newly Available）口径为准

**场景信号** 引入现代 CSS 属性、DOM/Web API 或运行时能力前的兼容性判定；基于特性探测的渐进增强、轻量化回退与构建目标口径管理

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-PERF-001 原条款](../references/08-perf-security.md#fe-perf-001)，不要仅凭本卡摘录作出结论。

## 验证方法

人工评审 · 仅人工评审

- 核查项目文档或配置中是否明确登记目标浏览器基线（或 Baseline 口径），使用 Newly Available 或有限支持特性时是否提供了 CSS 层叠/@supports 或 JS 运行时能力探测回退
- 核查源码是否避免基于 User-Agent 字符串脆弱判断浏览器能力，且核心主流程在不支持增强特性的基线环境中仍可完整使用
- 核查构建说明与交付报告是否严格区分构建语法目标（如 tsconfig target / Vite build.target）与实际测试过的浏览器引擎范围，未把构建成功夸大为多浏览器实机兼容

**例外** 运行在单一受控内核的专用应用，或纯装饰性视觉增强特性，可按实际宿主版本或自然忽略原则放宽通用 Baseline 约束。

**关联规则** [FE-AGT-001](./FE-AGT-001.md)、[FE-CSS-001](./FE-CSS-001.md)、[FE-ENG-002](./FE-ENG-002.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-PERF-006](./FE-PERF-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-001 原条款](../references/08-perf-security.md#fe-perf-001)，读到下一条规则前停止。
