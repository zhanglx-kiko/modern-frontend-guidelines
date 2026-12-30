# FE-CSS-002 · Disallow shorthand properties overriding longhand properties in the same block

**执行摘要** 禁止简写属性覆盖同块长写属性。

> v1.0.1 · 【强制】 · Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003.

**适用** 宿主 browser；阶段 authoring/build/client-runtime；语言 css (CSS Cascading and Inheritance Level 5)；浏览器 所有现代浏览器

**场景信号** 普通 CSS 声明块简写与长写属性顺序编排

## 正文规定

320px 响应式重排见主条 `FE-A11Y-003`，本条只管声明块内的简写覆盖。

1. **禁止同块简写覆盖长写**：在同一个 CSS 声明块中，**严禁在长写属性之后书写涵盖该长写的简写属性**（例如先写 `padding-left` / `background-color` / `border-top-width`，后写 `padding` / `background` / `border`）。如需统一设定基准值并微调单项，**必须将简写属性写在前面、长写属性写在后面**。

## 验证方法

静态检查 + 人工评审（Stylelint `declaration-block-no-shorthand-property-overrides`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查同一声明块内是否存在先写长写属性（如 padding-left、background-color、border-top）再写对应简写属性（padding、background、border）的静默覆盖

**例外** 简写在前、长写在后的精准微调顺序完全合规。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-A11Y-003](./FE-A11Y-003.md)、[FE-CSS-004](./FE-CSS-004.md)、[FE-CSS-007](./FE-CSS-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-002 原条款](../references/01-foundations-html-css.md#fe-css-002)，读到下一条规则前停止。
