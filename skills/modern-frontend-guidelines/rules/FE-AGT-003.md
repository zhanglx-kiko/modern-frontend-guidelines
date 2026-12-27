# FE-AGT-003 · AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy

**执行摘要** AI 生成前端界面必须补全真实交互、完整五态、键盘可用性与去装饰化文案。

> v1.0.0 · 【强制】 · Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.

**适用** 宿主 browser；阶段 authoring/client-runtime/delivery；语言 html/css/javascript/typescript

**场景信号** AI Coding Agent 生成或改造表单、列表、检索面板、配置页与弹窗界面；拦截“表面完整但点击无效”的空壳 UI、虚假保存提示与堆砌式装饰文案

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-AGT-003 原条款](../references/10-testing-ai-gates.md#fe-agt-003)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-AGT-003`。

## 验证方法

静态检查 + 浏览器测试 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 切断数据源后不得自动切换成未标注的样本，记录数据来源、验证范围和未接入部分
- 逐一验证界面上每一个可见按钮、筛选、提交、清空与关闭控件均绑定真实处理逻辑，不存在空回调、仅 console.log 或点击无反应的“死按钮”
- 核对保存/提交/删除等写操作严格等待真实请求或持久化成功后才提示成功，禁止用 setTimeout、硬编码 Toast 或静态布尔切换伪造“保存成功”

**例外** 纯静态只读信息页无需硬凑异步态；若需求方明确仅要求低保真静态布局草图，须显著声明其非可交互交付物，任何正式功能交付均严禁出现死按钮或虚假保存。

**关联规则** [FE-AGT-004](./FE-AGT-004.md)、[FE-AGT-005](./FE-AGT-005.md)、[FE-AGT-001](./FE-AGT-001.md)、[FE-AGT-002](./FE-AGT-002.md)、[FE-UX-001](./FE-UX-001.md)、[FE-UX-002](./FE-UX-002.md)、[FE-A11Y-001](./FE-A11Y-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
