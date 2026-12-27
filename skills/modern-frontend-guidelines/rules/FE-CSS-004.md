# FE-CSS-004 · Choose layout from content constraints

**执行摘要** 按内容选择 Flex 或 Grid，先验证最长的那一行。

> v1.0.0 · 【推荐】 · Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime/test；语言 css (Flexbox 1 / Grid 2)；浏览器 示例使用 CSS min() 与逻辑尺寸属性，须核对目标浏览器

**场景信号** 工具栏、可变字段列、长译文和无空格标识符

## 正文规定

一组可独立换行的操作优先考虑 Flex。需要各行共用列宽时，考虑 Grid。用内容开始挤压的宽度决定何时换行或减少列数，确认放进窄抽屉后仍能使用。

让可伸缩子项在必要时收缩，并为连续文本提供断行机会。文件扩展名、金额单位或订单尾号决定用户选择时，保留区别。摘要需要省略时，提供可经键盘与触控到达的完整内容，不能只靠悬停。

## 验证方法

人工评审 · 仅人工评审

- 并列两个只有尾号不同的文件，换成两倍长度的按钮译文。从宽屏连续缩到 320 CSS 像素，确认能分辨并打开正确文件。

**例外** 上下顺排的简单文档可以直接使用普通流。

**关联规则** [FE-CSS-002](./FE-CSS-002.md)、[FE-HTML-003](./FE-HTML-003.md)、[FE-A11Y-003](./FE-A11Y-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CSS-004 原条款](../references/01-foundations-html-css.md#fe-css-004)，读到下一条规则前停止。
