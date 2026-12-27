# FE-CSS-003 · Use semantic CSS custom properties and controlled style scoping; avoid !important abuse and deeply nested selectors

**执行摘要** 使用语义化 CSS 自定义属性与受控作用域，禁止滥用 !important 与深层选择器。

> v0.1.0 · 【推荐】 · Express theme and design tokens via semantic CSS custom properties (--\*), scope component selectors and order cascade layers separately, and avoid escalating specificity with !important or fragile deeply nested selectors.

**适用** 宿主 browser；阶段 authoring/build/client-runtime；语言 css (CSS Custom Properties Level 1 / CSS Cascade Level 5)；浏览器 所有现代浏览器（支持 CSS Custom Properties，采用 @layer 时核对目标浏览器基线）

**场景信号** 设计令牌、浅暗主题与高对比度样式切换；组件库样式隔离、级联优先级治理与可维护 CSS 架构

## 正文规定

1. **采用语义化 CSS 自定义属性（`--*`）管理设计令牌**：
   - 将颜色、表面层级、文字对比色、边框、间距、圆角、阴影与焦点环等可复用视觉属性定义为语义化自定义属性（例如 `--color-surface`、`--color-text-primary`、`--color-border-subtle`、`--color-focus-ring`、`--space-md`）；
   - 推荐区分**基础色板变量**（如 `--palette-slate-900`）与**语义令牌变量**（如 `--color-text-primary: var(--palette-slate-900)`），组件样式只消费语义令牌，使暗色模式、高对比度或品牌换肤只需覆写根节点或容器子树上的语义令牌。
2. **使用受控样式作用域管理层叠顺序**：
   - 组件样式必须通过明确机制隔离作用域（如 CSS Modules、框架 SFC `<style scoped>`、统一组件类名前缀），严禁在局部业务样式中无约束地改写全局裸元素（如 `button {}`、`a {}`、`ul {}`）影响其他模块。
   - `@layer` 排定级联优先级，不会缩小选择器的匹配范围。例如在 `@layer orders` 中写 `button { ... }` 仍会命中订单区外的按钮。把层名当作命名空间会污染其他页面。
3. **禁止滥用 `!important` 与高耦合深层选择器**：
   - 严禁通过添加 `!important` 掩盖自家样式表内部的选择器权重冲突；遇到样式覆盖失败时，应优先降低选择器特异度或理顺层叠顺序（而非不断加高权重）；
   - 选择器应优先基于扁平语义类名（常规复合层级不超过 3 层），**避免使用 `#id` 选择器编写外观样式**，也避免书写依赖具体 DOM 嵌套路径的长链路选择器（如 `.page .sidebar div > ul li a span`）。

**复用前核对语义和状态。** 危险按钮和校验错误可能恰好同色。先复用组件已有的危险操作变体，避免用错误文本颜色给它上色。缺少变体时在组件边界补齐默认、悬停、禁用和焦点表现，再检查暗色主题。

## 验证方法

人工评审 · 仅人工评审

- 核查组件样式是否消费语义化自定义属性（如 --color-surface、--color-focus-ring）而非在各处硬编码散落色值或仅用物理色名（--blue-500）耦合暗色主题
- 核查组件样式是否具备清晰的作用域隔离（CSS Modules、SFC scoped、组件前缀类），未向全局元素选择器（如 div、span、button）随意注入破坏性样式
- 核查新增的 !important 是否属于无障碍兜底、工具状态类或第三方内联覆盖的明确豁免并附带注释，杜绝通过 !important 解决自家选择器权重冲突

**例外** 无障碍强制降级规则、单职责状态工具类以及隔离覆盖第三方遗留组件内联 style 时，允许有限度使用 !important 并注明原因与边界。

**关联规则** [FE-CSS-001](./FE-CSS-001.md)、[FE-CSS-002](./FE-CSS-002.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-CSS-005](./FE-CSS-005.md)、[FE-CSS-006](./FE-CSS-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-003 原条款](../references/01-foundations-html-css.md#fe-css-003)，读到下一条规则前停止。
