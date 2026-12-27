# FE-HTML-006 · Route submission through the form

**执行摘要** 让鼠标、回车和外部提交按钮共用表单入口。

> v1.0.0 · 【推荐】 · Use a shared submit handler and preserve the submitter and native validation when submitting from another control.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 html/javascript/typescript (HTML Living Standard)

**场景信号** 含多个提交动作、外置页脚或快捷提交的编辑表单

## 正文规定

把提交逻辑放在表单 `submit` 入口。能直接关联时优先使用原生提交按钮，放在表单外则指定 `form`。脚本确需代为提交时，优先使用 `requestSubmit(submitButton)` 保留校验、提交事件与按钮语义。传了参数，它就必须是归属本表单的提交按钮：不是提交按钮抛 `TypeError`，归属别的表单抛 `NotFoundError`。

同一表单有多个动作时核对 `event.submitter` 及其可能为空的情形。若手动组装请求，检查按钮的名称和值是否按契约送出。先决定是否接管导航，再开始异步工作。

## 验证方法

人工评审 · 仅人工评审

- 空值单击应被原生校验拦下。填入 A17 后分别单击、在支持隐式提交的浏览器按回车和调用带按钮的 requestSubmit，每次只发出一次含正确动作的请求。

**例外** 保存不完整草稿时可只给草稿按钮加 formnovalidate 跳过校验。

**关联规则** [FE-HTML-001](./FE-HTML-001.md)、[FE-UX-002](./FE-UX-002.md)、[FE-API-002](./FE-API-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-006 原条款](../references/01-foundations-html-css.md#fe-html-006)，读到下一条规则前停止。
