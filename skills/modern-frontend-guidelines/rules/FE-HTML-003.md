# FE-HTML-003 · Use headings to expose the page structure

**执行摘要** 按内容层次组织标题，让页面可以按结构阅读。

> v1.0.1 · 【推荐】 · Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 html/javascript/typescript (HTML Living Standard)

**场景信号** 多栏详情、嵌套区块和可复用页面片段

## 正文规定

先写一份不看布局也读得懂的目录。业务页用 `main` 标出主体，主标题交代正在处理的对象，同级区域使用同级标题，展开子主题时逐级深入。用 CSS 调整字号，避免按外观选择标题等级。

复用“付款记录”区块时，由页面提供合适的标题元素或级别。窄屏把摘要移到表格前，应一并核查 DOM 顺序与键盘路径。

## 验证方法

人工评审 · 仅人工评审

- 只读标题和级别，确认“首次付款”属于“付款记录”。收起付款区再展开，检查“配送地址”仍与付款区平级。

**例外** 纯布局容器无需人为补标题。

**关联规则** [FE-HTML-002](./FE-HTML-002.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-CSS-004](./FE-CSS-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-003 原条款](../references/01-foundations-html-css.md#fe-html-003)，读到下一条规则前停止。
