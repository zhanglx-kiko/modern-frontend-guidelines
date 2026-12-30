# FE-UX-004 · Protect unsaved edits when users cancel or leave

**执行摘要** 按草稿是否真正变化处理取消和离开。

> v1.0.1 · 【推荐】 · Compare the editable values with the last confirmed snapshot. Cover in-app navigation and dismissal paths, and use browser unload prompts only as a limited fallback.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript

**场景信号** 新增和编辑共用表单、路由跳转、抽屉取消及浏览器离开页面

## 正文规定

新增页用初始默认值，编辑页用已加载的权威记录，分别建立可编辑字段的比较基线。只按接口允许的等价语义比较。保存成功后用服务端确认的数据更新基线。提交后又改过的字段仍要保留。

在取消、抽屉关闭、浏览器后退、应用内跳转和切换对象时共用一套离开判断。存在可能丢失的修改时，说明将丢失哪个对象的内容，提供继续编辑和明确放弃的路径。选择继续编辑应留在原处且恢复焦点。保存结果未确认时，另行保留核对入口。

只在确有风险时注册 `beforeunload`。它可能不触发（移动端尤其不可靠，用户未与页面交互过时也可能不提示），提示文字也由浏览器控制。需要恢复的长表单应在允许时提前保存草稿，按用户和记录隔离，设置过期与清退策略。不得为方便恢复而保存口令等敏感值。

## 验证方法

人工评审 · 仅人工评审

- 改回原值还会重复提醒吗？
- 保存进行中继续编辑，旧回执会把新修改标成已保存吗？

**例外** 已确认自动保存的内容可以直接离开。

**关联规则** [FE-CMP-004](./FE-CMP-004.md)、[FE-API-002](./FE-API-002.md)、[FE-UX-002](./FE-UX-002.md)、[FE-A11Y-008](./FE-A11Y-008.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-004 原条款](../references/07-ux-a11y.md#fe-ux-004)，读到下一条规则前停止。
