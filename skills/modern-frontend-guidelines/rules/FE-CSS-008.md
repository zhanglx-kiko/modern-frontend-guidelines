# FE-CSS-008 · Order the cascade with cascade layers; avoid !important abuse and deeply nested selectors

**执行摘要** 用级联层管理层叠顺序，避免滥用 !important 与深层选择器。

> v1.0.1 · 【推荐】 · Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors.

**适用** 宿主 browser；阶段 authoring/build/client-runtime；语言 css (CSS Cascade Level 5)；浏览器 所有现代浏览器（采用 @layer 时核对目标浏览器基线）

**场景信号** 组件库样式隔离、级联优先级治理与可维护 CSS 架构

## 正文规定

1. **用级联层排定层叠顺序**：
   - `@layer` 排定级联优先级，不会缩小选择器的匹配范围。例如在 `@layer orders` 中写 `button { ... }` 仍会命中订单区外的按钮。把层名当作命名空间会污染其他页面；选择器作用域隔离见 `FE-CSS-003`。
2. **避免滥用 `!important` 与高耦合深层选择器**：
   - 不要靠添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器优先用扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

## 验证方法

静态检查 + 人工评审（Stylelint `declaration-no-important`、Stylelint `selector-max-compound-selectors`、Stylelint `selector-max-id`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突
- 核查选择器是否保持扁平（常规不超过 3 层复合嵌套、避免用 #id 选择器写样式），不与具体深层 DOM 标签结构强绑定
- 核查 @layer 顺序是否与预期层叠一致，未把层名当作选择器命名空间

**例外** 无障碍强制降级规则、单职责状态工具类以及隔离覆盖第三方遗留组件内联 style 时，允许有限度使用 !important 并注明原因与边界。

**关联规则** [FE-CSS-003](./FE-CSS-003.md)、[FE-CSS-001](./FE-CSS-001.md)、[FE-CSS-002](./FE-CSS-002.md)、[FE-CSS-005](./FE-CSS-005.md)、[FE-A11Y-009](./FE-A11Y-009.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-008 原条款](../references/01-foundations-html-css.md#fe-css-008)，读到下一条规则前停止。
