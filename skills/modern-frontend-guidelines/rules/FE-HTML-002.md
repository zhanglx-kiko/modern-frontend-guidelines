# FE-HTML-002 · Prefer native semantic interactive elements with programmatic names, roles and true states

**执行摘要** 交互控件优先使用原生语义标签，并给出可编程名称、角色与真实状态。

> v1.0.0 · 【强制】 · Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons. Give input controls a programmatic name, preferably an associated &lt;label&gt;; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states.

**适用** 宿主 browser；阶段 authoring/ssr/client-runtime；语言 html/typescript/javascript (HTML Living Standard)；浏览器 所有现代浏览器（基于 WHATWG HTML 4.10.4 与 W3C WCAG 2.2 基础语义）

**场景信号** 页面动作触发、工具栏按钮与链接跳转控件；搜索栏、筛选表单、登录与设置页表单输入控件

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-HTML-002 原条款](../references/01-foundations-html-css.md#fe-html-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-HTML-002`。

## 执行要求摘录

**先检查渲染结果。** `for` 按同一树中首个匹配 `id` 的元素解析。若首个匹配是普通 `div`，后面同名的输入框也不会被关联。列表中每行都写“编辑”会让读者难以判断对象。保留可见动作词，用行标题补足名称，例如“编辑 4 月报表”。多实例输入框要各有唯一的 `id`，不要让第二行的 `label` 指向首行。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、angular-eslint `@angular-eslint/template/click-events-have-key-events`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查模板与 JSX 中是否存在绑定 click 事件的 &lt;div&gt;、&lt;span&gt; 或 &lt;p&gt; 伪按钮，改为原生 &lt;button type="button|submit"&gt; 或 &lt;a href&gt;
- 核查每个需用户输入的 &lt;input&gt;、&lt;select&gt;、&lt;textarea&gt; 是否有可编程名称、优先关联 &lt;label&gt;（for/id 一一对应且同一树中 id 唯一，或显式包裹），未仅用 placeholder 充当标签；type=hidden 不标注，submit/button/reset/image 不加 label、名称来自 value/alt
- 核查纯图标按钮（如关闭、清除、复制图标）是否提供了可编程无障碍名称（aria-label 或视觉隐藏文本）

**例外** 原生 HTML 尚未提供等价语义的复杂复合控件允许采用自定义容器配合完整 WAI-ARIA APG 键盘与角色实现；紧邻明确上下文的极简输入允许使用视觉隐藏标签，但禁止缺失可编程无障碍名称。

**关联规则** [FE-HTML-001](./FE-HTML-001.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-UX-002](./FE-UX-002.md)、[FE-HTML-005](./FE-HTML-005.md)、[FE-CMP-003](./FE-CMP-003.md)、[FE-A11Y-006](./FE-A11Y-006.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
