# FE-UX-003 · Make the current task, object and next action easy to identify

**执行摘要** 让页面层级和操作名称服务当前任务。

> v1.0.1 · 【推荐】 · Name the object and effect of each action. Keep required conditions and consequences visible and remove decoration that obscures the decision.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/css

**场景信号** 审批页、工作台、详情页与具有多个操作区域的编辑页

## 正文规定

先标出用户正在处理的对象、当前状态和下一步可做的事。把影响决策的金额、范围、限制和后果放在对应动作附近。区分页面、分组、单行三种操作范围，避免同时出现多个无法辨认目标的“确定”。

- 主操作用业务动词，例如“提交复核”。保存草稿、取消和删除分别说明后果，不让危险操作与最常用操作难以区分。
- 保留字段标签、单位、必填与失败恢复提示。删除复述按钮的句子、无状态含义的徽章和把连续内容拆散的装饰性分组。指标、卡片和徽章有比较、分组或状态识别价值时可以保留。
- 审核时区分任务缺陷、可访问性问题、设计系统约定和个人喜好。指出“两个保存按钮无法分辨会提交哪些订单”及复现路径；偏好圆角或某种配色不能单独定为缺陷。

## 验证方法

人工评审 · 仅人工评审

- 隐藏装饰后，用户能否说清当前对象和操作后果？
- 不同作用域中同名的保存操作是否可区分？

**例外** 多任务工作台可以呈现多个独立操作组。

**关联规则** [FE-A11Y-006](./FE-A11Y-006.md)、[FE-HTML-002](./FE-HTML-002.md)、[FE-UX-006](./FE-UX-006.md)、[FE-AGT-003](./FE-AGT-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-003 原条款](../references/07-ux-a11y.md#fe-ux-003)，读到下一条规则前停止。
