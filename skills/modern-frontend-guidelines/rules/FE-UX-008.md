# FE-UX-008 · Make loading, empty, failed and completed states unambiguous

**执行摘要** 按当前任务区分等待、空结果、失败和完成。

> v1.0.0 · 【推荐】 · Tie feedback to a task and a verified outcome. Distinguish first use from empty filters and temporary failures, then provide an action that can actually help.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript/html

**场景信号** 搜索结果、异步报表、任务列表和局部刷新

## 正文规定

从当前任务和已确认的事实决定反馈。用户第一次进入、等待返回、收到有效结果、结果为空、加载失败与重试恢复可能都显示零行，但允许的下一步不同。

- 尚未发起查询时，提示必要条件。首次无记录时只向有权限的用户提供可用的新建或导入入口。筛选无结果时保留条件并提供调整或清空。
- 等待期间让用户知道哪个区域在更新，保留无关操作。进度不可测时不要虚构百分比。局部失败只影响相应区域，必要的失败信息保持可见直到用户采取措施或恢复。
- 成功时让用户找到新增记录、变更字段或可用文件。后台任务刚受理时提供查看进度的路径，禁止宣告已经完成。恢复后清除过期错误、忙碌状态和失效操作，不抢回用户已经移走的焦点。

## 验证方法

单元测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 尚未查询和查询为空是否被混为一谈？
- 任务受理、已完成与可交付是否各有准确提示和入口？

**例外** 不涉及异步或筛选的页面不需要全部状态。

**关联规则** [FE-UX-001](./FE-UX-001.md)、[FE-A11Y-002](./FE-A11Y-002.md)、[FE-API-003](./FE-API-003.md)、[FE-API-002](./FE-API-002.md)、[FE-AGT-003](./FE-AGT-003.md)、[FE-A11Y-005](./FE-A11Y-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-008 原条款](../references/07-ux-a11y.md#fe-ux-008)，读到下一条规则前停止。
