# FE-HTML-001 · Explicitly declare the type attribute on buttons inside ordinary business forms

**执行摘要** 普通业务表单中的按钮必须明确声明操作类型。

> v1.0.0 · 【强制】 · Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.

**适用** 宿主 browser；阶段 authoring/ssr/client-runtime；语言 html/typescript/javascript (HTML Living Standard)；浏览器 所有现代浏览器（基于 WHATWG HTML 4.10.6 标准行为）；command/commandfor 与可定制 select 例外须核对目标引擎是否已实现

**场景信号** 普通业务表单提交与重置；表单内清空、取消、筛选切换与展开等非提交操作

## 正文规定

1. 位于 `<form>` 元素内部，或通过 `form="<form-id>"` 属性与表单建立归属关系的 `<button>`，**必须显式声明合法的 `type` 属性**：
   - 执行表单提交的主动作按钮声明 `type="submit"`；
   - 执行清空条件、取消操作、切换筛选、折叠面板、重试请求等非提交动作的按钮声明 `type="button"`；
   - 仅当业务明确需要浏览器原生表单重置语义时，才声明 `type="reset"`（并评估误触风险）。
2. 会被复用到表单容器内部的可复用 UI 按钮组件（如筛选标签、清除图标按钮、密码显隐开关）在默认渲染时必须显式输出 `type="button"`，避免组件嵌入 `<form>` 后默认变为提交动作。
3. 严禁依赖浏览器对缺失或非法 `type` 属性值的隐式 `Auto` 状态推断来充当提交按钮。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/html-button-has-type`、angular-eslint `@angular-eslint/template/button-has-type`、eslint-plugin-svelte `svelte/button-has-type`） · 部分自动覆盖（需辅以测试/人工评审）

- 核查 &lt;form&gt; 内部以及通过 form 属性关联到表单的全部 &lt;button&gt; 是否显式声明了 type="submit"、type="button" 或 type="reset"
- 确认“清空”“取消”“关闭”“切换筛选”等非提交动作使用 type="button"，避免按 Enter 或点击时意外提交表单
- 核对动态渲染组件是否可能被复用在父级 &lt;form&gt; 内，若存在该可能则显式声明 type="button"

**例外** 仅当按钮明确不具备表单归属或使用标准 command/commandfor 声明式命令机制且不用于表单提交时，可按标准语义豁免，但仍建议保持显式表达。

**关联规则** [FE-A11Y-001](./FE-A11Y-001.md)、[FE-UX-001](./FE-UX-001.md)、[FE-HTML-006](./FE-HTML-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-001 原条款](../references/01-foundations-html-css.md#fe-html-001)，读到下一条规则前停止。
