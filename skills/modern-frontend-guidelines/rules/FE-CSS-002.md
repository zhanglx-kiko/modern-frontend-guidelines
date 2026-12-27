# FE-CSS-002 · Disallow shorthand properties overriding longhand properties in the same block and ensure 320px responsive reflow

**执行摘要** 禁止简写属性覆盖同块长写属性，并保障 320px 响应式重排。

> v1.0.0 · 【强制】 · Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling.

**适用** 宿主 browser；阶段 authoring/build/client-runtime；语言 css (CSS Cascading and Inheritance Level 5)；浏览器 所有现代浏览器（支持 Flexbox / CSS Grid 及 320 CSS 像素窄屏重排）

**场景信号** 普通 CSS 声明块简写与长写属性顺序编排；移动端窄屏、400% 缩放与含长标识/代码块的响应式布局重排

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-CSS-002 原条款](../references/01-foundations-html-css.md#fe-css-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-CSS-002`。

## 执行要求摘录

本条双主题须逐项核对：简写覆盖靠静态检查，320px 重排靠浏览器实测，命中一半别漏另一半。

**窄屏下先找出谁撑宽了页面。** 用最长文件名、长译文和失败重试区替换短样例。网格子项需要时允许 `min-inline-size: 0`，连续文本可用 `overflow-wrap: anywhere`。保留表格行列对应所需的局部横向滚动，筛选、分页和错误恢复仍要在可用宽度内折行。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖
- 核查主容器与卡片网格是否避免硬编码大于 320px 的固定 width/min-width，并在 Flex/Grid 子项按需声明 min-width: 0 以防长文本或代码块撑破容器
- 核查宽表格、代码块等合法二维内容是否收敛于局部 overflow-x: auto 容器内，且 320px 视口下 documentElement.scrollWidth 不超过 documentElement.clientWidth（innerWidth 含经典滚动条宽度，不得替代此判据），焦点与核心操作完整可见

**例外** 简写在前、长写在后的精准微调顺序完全合规；因语义必须保持二维布局的数据表、代码块、图表等区域允许局部横向滚动，但不得导致整页溢出。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-A11Y-003](./FE-A11Y-003.md)、[FE-CSS-004](./FE-CSS-004.md)、[FE-CSS-007](./FE-CSS-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
