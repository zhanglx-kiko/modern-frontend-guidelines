# FE-UX-002 · Business form submissions must provide understandable validation, field-error association, in-flight feedback, and duplicate submission protection

**执行摘要** 业务表单提交必须提供可理解校验、错误定位关联、提交中状态反馈与重复提交防护。

> v1.0.0 · 【强制】 · Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/typescript/javascript/css；浏览器 现代桌面与移动浏览器（基于原生 HTML 表单语义与 WAI-ARIA 状态消息约定）

**场景信号** 登录、注册、资料编辑、订单创建与配置保存等业务表单提交；客户端即时校验、服务端字段错误回填与提交防重控制

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-UX-002 原条款](../references/07-ux-a11y.md#fe-ux-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-UX-002`。

## 执行要求摘录

首次填写先说明格式和必填条件。邮箱、证件号等需输入完整才有意义的值，在离开字段或尝试提交时提示。修正已有错误时可即时反馈。异步校验只写回仍对应当前值的结果，提交时重新核对整组字段和跨字段约束。

## 验证方法

浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核查每个输入控件是否均关联显式 &lt;label for&gt;（或等效可访问名称），校验失败时是否设置 aria-invalid="true" 并通过 aria-describedby 指向具体错误文案节点
- 核查校验错误是否明确指出错在哪一字段以及如何修正，未仅靠边框变红或笼统提示“参数错误”，且失败后未清空用户已填的非敏感内容
- 核查提交触发后是否立即进入受控提交态（给出可见与可编程状态反馈、拦截双击与回车连按重复提交、无论成功或失败均在 finally 释放提交锁）

**例外** 仅对无写副作用的纯即时筛选栏，或安全策略要求校验失败后立即清零的敏感凭据字段，可按场景调整防重锁与输入保留规则。

**关联规则** [FE-HTML-001](./FE-HTML-001.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-API-002](./FE-API-002.md)、[FE-UX-001](./FE-UX-001.md)、[FE-A11Y-002](./FE-A11Y-002.md)、[FE-A11Y-007](./FE-A11Y-007.md)、[FE-UX-004](./FE-UX-004.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
