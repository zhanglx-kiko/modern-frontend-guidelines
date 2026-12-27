# FE-CSS-002 · Disallow shorthand properties overriding longhand properties in the same block and ensure 320px responsive reflow

**执行摘要** 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排。

> v1.0.0 · 【强制】 · Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling.

**适用** 宿主 browser；阶段 authoring/build/client-runtime；语言 css (CSS Cascading and Inheritance Level 5)；浏览器 所有现代浏览器（支持 Flexbox / CSS Grid 及 320 CSS 像素窄屏重排）

**场景信号** 普通 CSS 声明块简写与长写属性顺序编排；移动端窄屏、400% 缩放与含长标识/代码块的响应式布局重排

## 正文规定

本条双主题须逐项核对。

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。
2. **现代流式布局与 320px 响应式重排**：
   - 顶层与内容区布局优先使用 CSS Grid、Flexbox、百分比、`minmax(0, 1fr)`、`min(100%, ...)` 与流式断行（`flex-wrap: wrap`），禁止在页面主体或常规卡片容器上硬编码超出 `320px` 的固定像素宽度或无保护的 `min-width`；
   - 若 Flex/Grid 子项因自动最小尺寸被长文本、连续标识或 `<pre>` 代码块撑宽，应允许其收缩（例如 `min-width: 0`），并配合 `overflow-wrap: anywhere` 或局部 `overflow-x: auto; max-width: 100%;` 控制溢出；
   - 纵向滚动页面在 `320px` CSS 宽度下（等同 `1280px` 视口放大 `400%`）不得产生整页级横向滚动条，判据为 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`（`window.innerWidth` 含经典滚动条宽度，用它作分母可能放过实际横向滚动/裁切，不得替代；可用 `visualViewport` 辅助核对缩放态）。该数值判据通过仍须另查焦点可见、核心操作可达与金额/文本未被 `overflow: hidden` 裁切。

**窄屏下先找出谁撑宽了页面。** 用最长文件名、长译文和失败重试区替换短样例。网格子项需要时允许 `min-inline-size: 0`，连续文本可用 `overflow-wrap: anywhere`。保留表格行列对应所需的局部横向滚动，筛选、分页和错误恢复仍要在可用宽度内折行。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
- 核查主容器与卡片网格是否避免硬编码大于 320px 的固定 width/min-width，并在 Flex/Grid 子项按需声明 min-width: 0 以防长文本或代码块撑破容器
- 核查宽表格、代码块等合法二维内容是否收敛于局部 overflow-x: auto 容器内，且 320px 视口下 documentElement.scrollWidth 不超过 documentElement.clientWidth（innerWidth 含经典滚动条宽度，不得替代此判据），焦点与核心操作完整可见

**例外** 简写在前、长写在后的精准微调顺序完全合规；因语义必须保持二维布局的数据表、代码块、图表等区域允许局部横向滚动，但不得导致整页溢出。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-A11Y-003](./FE-A11Y-003.md)、[FE-CSS-004](./FE-CSS-004.md)、[FE-CSS-007](./FE-CSS-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-002 原条款](../references/01-foundations-html-css.md#fe-css-002)，读到下一条规则前停止。
