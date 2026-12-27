# FE-HTML-002 · Prefer native semantic interactive elements and associate every form control with an explicit label

**执行摘要** 交互控件优先使用原生语义标签，表单输入必须关联明确 label。

> v1.0.0 · 【强制】 · Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons, and programmatically associate every form input with a clear &lt;label&gt; rather than relying on placeholder alone.

**适用** 宿主 browser；阶段 authoring/ssr/client-runtime；语言 html/typescript/javascript (HTML Living Standard)；浏览器 所有现代浏览器（基于 WHATWG HTML 4.10.4 与 W3C WCAG 2.2 基础语义）

**场景信号** 页面动作触发、工具栏按钮与链接跳转控件；搜索栏、筛选表单、登录与设置页表单输入控件

## 正文规定

1. **交互控件优先采用原生语义元素，禁止使用无语义 `<div>`/`<span>` 充当伪按钮或伪链接**：
   - 执行页内状态变更、提交、弹窗开关、筛选切换或复制等**动作**，必须使用原生 `<button>`（并在表单上下文中按 `FE-HTML-001` 显式声明 `type`）；
   - 执行跳转到目标 URL、锚点定位或支持右键“在新标签页打开”的**导航**，必须使用带合法 `href` 的 `<a href="...">`，不得使用 `<a href="#">` 或无 `href` 的 `<a>` 充当按钮；
   - 选择、输入、开关等表单交互优先使用原生 `<input>`、`<select>`、`<textarea>` 及 `<fieldset>`/`<legend>` 组合。
2. **表单输入控件必须与 `<label>` 建立可编程关联**：
   - 优先使用显式关联（`<label for="field-id">` 搭配同一树中唯一 `id="field-id"`）或隐式包裹（`<label>字段名 <input ... /></label>`）；
   - 同一组件在页面中多次渲染（例如多行列表表单或微前端/SSR 复数实例）时，必须生成唯一 `id`（如框架 `useId` 或作用域前缀），防止 `for`/`id` 冲突导致点击第二行标签却聚焦第一行输入框；
   - **禁止仅使用 `placeholder` 替代 `<label>`**；纯图标按钮必须提供可编程无障碍名称（如 `aria-label` 或视觉隐藏 `.sr-only` 文本）。

**先检查渲染结果。** `for` 按同一树中首个匹配 `id` 的元素解析。若首个匹配是普通 `div`，后面同名的输入框也不会被关联。列表中每行都写“编辑”会让读者难以判断对象。保留可见动作词，用行标题补足名称，例如“编辑 4 月报表”。多实例输入框要各有唯一的 `id`，不要让第二行的 `label` 指向首行。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查模板与 JSX 中是否存在绑定 click 事件的 &lt;div&gt;、&lt;span&gt; 或 &lt;p&gt; 伪按钮，改为原生 &lt;button type="button|submit"&gt; 或 &lt;a href&gt;
- 核查每个 &lt;input&gt;、&lt;select&gt;、&lt;textarea&gt; 是否具有明确关联的 &lt;label&gt;（for/id 一一对应且同一树中 id 唯一，或显式包裹），未仅用 placeholder 充当标签
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）

**例外** 原生 HTML 尚未提供等价语义的复杂复合控件允许采用自定义容器配合完整 WAI-ARIA APG 键盘与角色实现；紧邻明确上下文的极简输入允许使用视觉隐藏标签，但禁止缺失可编程无障碍名称。

**关联规则** [FE-HTML-001](./FE-HTML-001.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-UX-002](./FE-UX-002.md)、[FE-HTML-005](./FE-HTML-005.md)、[FE-CMP-003](./FE-CMP-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-002 原条款](../references/01-foundations-html-css.md#fe-html-002)，读到下一条规则前停止。
