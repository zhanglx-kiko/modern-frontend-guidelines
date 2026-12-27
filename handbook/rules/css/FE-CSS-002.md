---
id: FE-CSS-002
titleZh: 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排
titleEn: Disallow shorthand properties overriding longhand properties in the same block and ensure 320px responsive reflow
summaryEn: Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling.
level: 强制
chapter: '03'
domain: CSS
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - build
    - client-runtime
  languages:
    - css
  languageVersion: CSS Cascading and Inheritance Level 5
  browserBaseline: '所有现代浏览器（支持 Flexbox / CSS Grid 及 320 CSS 像素窄屏重排）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 普通 CSS 声明块简写与长写属性顺序编排
    - 移动端窄屏、400% 缩放与含长标识/代码块的响应式布局重排
sources:
  - key: w3c-css-cascade-5
    basis: 'W3C CSS Cascading and Inheritance Level 5 规定：简写属性（shorthand）会展开并重置其涵盖的全部长写子属性（未显式给出的子属性恢复初始值），同块中后写且优先级相同的简写会按源码顺序覆盖此前声明的相关长写。'
    boundary: 'CSS 语法层面并不禁止在长写之后书写简写属性；禁止同块简写覆盖前序长写属于工程防误覆盖规范，不得把该约定误述为 CSS 语法错误。'
  - key: w3c-flex-sizing
    basis: 主轴自动最小尺寸在满足条件时会受内容影响。
    boundary: 不必给每个子项强制设置零最小尺寸。
  - key: w3c-grid-layout
    basis: 网格项目自动最小尺寸还取决于所跨轨道。
    boundary: 应结合实际轨道和内容核对。
  - key: stylelint-no-shorthand-overrides
    basis: 'Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides 规则可在普通声明块中识别后写简写（如 padding、margin、background、border）覆盖同块前写长写（如 padding-left、background-color）的问题。'
    boundary: '该工具规则仅检查同一声明块内的直接覆盖，无法检测跨选择器、跨媒体查询或经预处理器动态混入后的级联覆盖，也无法验证页面级响应式重排效果。'
  - key: w3c-wcag22-reflow
    basis: 'W3C WAI Understanding Success Criterion 1.4.10: Reflow 解释了纵向滚动内容应在 320 CSS 像素宽度（对应 1280px 视口放大 400%）下正常重排，横向滚动内容则看 256 CSS 像素高度，不丢失信息与功能且不出现页面级二维滚动。'
    boundary: '该来源是 WCAG 2.2 SC 1.4.10 的官方理解与实施指导文档（非独立新增规范），且明确豁免因内容含义必须保持二维空间布局的局部区域（如宽数据表、代码块、地图等，须局部横向滚动而非撑破整页）。'
verification:
  methods:
    - static
    - browser
    - manual
  coverage: partial
  coverageSummary: 'Stylelint 18.2.0 的 declaration-block-no-shorthand-property-overrides（static）自动拦截同块内后写简写覆盖前写长写，已绑定正反例夹具与生产 CSS 探针；Playwright 真实 Chromium 测试（tests/e2e/rule-explorer.real.spec.ts，browser）实测 Rule Explorer 在 1280px 与 320px 视口下无整页横向溢出；跨选择器级联覆盖与其他业务页面的响应式重排须结合人工评审补充核验（manual）。'
  checkers:
    - tool: Stylelint
      ruleKey: declaration-block-no-shorthand-property-overrides
      configRef: stylelint.config.mjs
      optionsSummary: 'true（禁止同块后写简写覆盖前写长写属性，覆盖生产 CSS 与合规夹具）'
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-css
      targetPaths:
        - examples/rule-explorer/src/styles.css
  fixtures:
    - fixtures/lint/compliant/fe-css-002-no-shorthand-override.css
    - fixtures/lint/violations/fe-css-002-shorthand-override.css
  tests:
    - scripts/verify-fixtures.mjs
    - tests/e2e/rule-explorer.real.spec.ts
  manualReviewPoints:
    - 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
    - '核查主容器与卡片网格是否避免硬编码大于 320px 的固定 width/min-width，并在 Flex/Grid 子项按需声明 min-width: 0 以防长文本或代码块撑破容器'
    - '核查宽表格、代码块等合法二维内容是否收敛于局部 overflow-x: auto 容器内，且 320px 视口下 documentElement.scrollWidth 不超过 documentElement.clientWidth（innerWidth 含经典滚动条宽度，不得替代此判据），焦点与核心操作完整可见'
    - '核查极窄屏下长 URL、规则编号或连续无空格标识符是否配置了 overflow-wrap: anywhere 或合理的截断/滚动策略'
exceptions:
  allowed: true
  summary: '简写在前、长写在后的精准微调顺序完全合规；因语义必须保持二维布局的数据表、代码块、图表等区域允许局部横向滚动，但不得导致整页溢出。'
  conditions:
    - '在同一声明块内先声明简写属性初始化基准值，再于其后使用长写属性覆写单个方向或子项（例如先 padding: 1rem; 后 padding-inline-start: 1.5rem;）属于规范写法，不违反本条'
    - '符合 WCAG 2.2 SC 1.4.10 豁免条件的二维内容（复杂多列表格、等宽代码块、地图、甘特图或画布）允许在自身局部容器设置 overflow-x: auto; max-width: 100%; 提供可控局部滚动'
  approvalAndVerification: '任何在 320px 下需要局部横向滚动的区域必须以真实浏览器 320px 视口验证整页无横向溢出且核心操作按钮完整可见可点。'
relatedRules:
  - FE-CSS-001
  - FE-A11Y-003
  - FE-CSS-004
  - FE-CSS-007
keywords:
  zh:
    - 简写覆盖长写
    - 响应式重排
    - 320px视口
    - 横向溢出
    - 现代布局
    - 'min-width: 0'
  en:
    - shorthand override
    - responsive reflow
    - 320px viewport
    - horizontal overflow
    - css grid flexbox
    - wcag reflow
---

## 正文规定

本条双主题须逐项核对：简写覆盖靠静态检查，320px 重排靠浏览器实测，命中一半别漏另一半。

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。
2. **现代流式布局与 320px 响应式重排**：
   - 顶层与内容区布局优先使用 CSS Grid、Flexbox、百分比、`minmax(0, 1fr)`、`min(100%, ...)` 与流式断行（`flex-wrap: wrap`），禁止在页面主体或常规卡片容器上硬编码超出 `320px` 的固定像素宽度或无保护的 `min-width`；
   - 若 Flex/Grid 子项因自动最小尺寸被长文本、连续标识或 `<pre>` 代码块撑宽，应允许其收缩（例如 `min-width: 0`），并配合 `overflow-wrap: anywhere` 或局部 `overflow-x: auto; max-width: 100%;` 控制溢出；
   - 纵向滚动页面在 `320px` CSS 宽度下（等同 `1280px` 视口放大 `400%`）不得产生整页级横向滚动条，判据为 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`（`window.innerWidth` 含经典滚动条宽度，用它作分母可能放过实际横向滚动/裁切，不得替代；可用 `visualViewport` 辅助核对缩放态）。该数值判据通过仍须另查焦点可见、核心操作可达与金额/文本未被 `overflow: hidden` 裁切。横向滚动的页面同理，1.4.10 看的是 256 CSS 像素高度，别只查宽度方向。

**窄屏下先找出谁撑宽了页面。** 用最长文件名、长译文和失败重试区替换短样例。网格子项需要时允许 `min-inline-size: 0`，连续文本可用 `overflow-wrap: anywhere`。保留表格行列对应所需的局部横向滚动，筛选、分页和错误恢复仍要在可用宽度内折行。

## 原因与典型错误后果

根据 W3C CSS Cascading and Inheritance Level 5，简写属性并不是“仅更新提到的那一项”，而是会一次性展开其包含的**全部长写子属性**，把未列出的子属性重置为规范初始值：

- 开发者先写 `background-color: #f6f8fa;`，随后追加 `background: url('/grid.svg') no-repeat;`，后写的 `background` 简写会把 `background-color` 静默重置为 `transparent`；
- 先写 `padding-left: 1.5rem;` 再写 `padding: 0.75rem;`，左侧留白直接失效，且因为不是语法错误，排障极耗时间。

在响应式布局中，常见的 320px 重排破坏来自两类隐蔽问题：

- 给侧栏或详情容器硬编码 `width: 720px` 或 `grid-template-columns: 320px 1fr` 却未在窄屏媒体查询中折叠为单列；
- 忘记 Grid/Flex 子项的默认最小尺寸是 `min-width: auto`，导致一段稍长的代码块 `<pre>` 或长英文标题把整个 `1fr` 轨道撑宽到 `480px`，触发整页横向滚动条，移动端与低视力放大用户必须频繁左右拖屏才能阅读每一行文字。

## 正例

```css
/* 合规一：简写属性在前初始化基准，长写属性在后精准微调，无静默覆盖 */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}

/* 合规二：桌面双栏 + 窄屏单栏重排，且通过 min-width: 0 与局部滚动守卫 320px 视口 */
.explorer-layout {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 1rem;
  max-width: 100%;
}

.explorer-main {
  min-width: 0;
  overflow-wrap: anywhere;
}

.explorer-code-block {
  max-width: 100%;
  overflow-x: auto;
}

@media (max-width: 48rem) {
  .explorer-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

## 反例

```css
/* 违规一：后写 padding 与 background 简写，静默覆盖前面的 padding-left 与 background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}

/* 违规二：固定双列像素宽度、缺失 min-width: 0，在 320px 视口触发整页横向溢出；代码块未限宽，祖先再不约束也会跟着撑宽 */
.explorer-layout-bad {
  display: grid;
  grid-template-columns: 320px 640px;
  width: 980px;
}

.explorer-code-block-bad {
  white-space: pre;
}
```

## 例外与不适用条件

- 简写在前、长写在后的声明顺序（例如先 `margin: 0;` 后 `margin-block-end: 1rem;`）符合层叠预期，完全合法。
- 依照 WCAG 2.2 SC 1.4.10 Reflow 豁免条款，宽数据表、源代码块、地图、流程图等因表达二维关系而不可强行折行的局部元素，允许在**自身容器内**提供局部横向滚动（`overflow-x: auto; max-width: 100%;`），但页面其余正文、导航与操作栏仍须在 `320px` 宽度下正常重排。

## 检查方式与覆盖边界

在 320 CSS 像素用键盘到达末列操作和表外下一页。整页裁剪后宽度即使“通过”，看不见的焦点、截断的金额和点不到的重试仍要记录。

- **静态检查（`static`）**：本仓在 `stylelint.config.mjs` 启用 `declaration-block-no-shorthand-property-overrides: true`，并通过 `fixtures/lint/` 正反例夹具与 `scripts/verify-fixtures.mjs` 生产样式路径探针持续验证。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.real.spec.ts` 在真实 Chromium 中分别于 `1280×800` 与 `320×640` 视口加载 `Rule Explorer` 与规则详情，判据须为 `document.documentElement.scrollWidth <= document.documentElement.clientWidth` 且表单按钮右边界不超过 `320px`、焦点与核心操作完整可见（若现有测试仍以 `window.innerWidth` 断言，须同步改为 `clientWidth` 后才算覆盖本判据）。
- **人工评审边界（`manual`）**：静态规则仅能拦截同一声明块内的简写覆盖，跨选择器层叠冲突、400% 缩放与其他业务页面的视觉重排完整度仍须由浏览器实测与人工评审补充核验。
