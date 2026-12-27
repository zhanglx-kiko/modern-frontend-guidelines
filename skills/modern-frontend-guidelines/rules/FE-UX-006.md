# FE-UX-006 · Choose confirmation or undo according to the actual consequences

**执行摘要** 按后果设计确认、撤销和最终反馈。

> v1.0.0 · 【强制】 · Show the affected records and irreversible effects before committing. Offer undo only when the original outcome can really be reversed and confirm the final state.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/javascript

**场景信号** 删除数据、撤销权限、批量送审和产生法律或资金承诺的操作

## 正文规定

不可逆或影响他人的操作在执行前必须让用户核对对象、数量和影响。显示可区分的名称及必要标识，明确是否可恢复。确认后提交核对过的对象与版本，发生范围或版本变化时停止并重新确认。禁止把点击、受理或结果未知显示为已完成。

如果承诺“撤销”，必须能在声明期限内恢复业务结果。期限长短参考 WCAG 2.2.1（时限可调整/可延长）评估——撤销窗口是否属其管辖有争议且该准则有 essential 等例外，不要把 2.2.1 当作撤销期限的直接判据；工程上不得给过短且不可延长的撤销窗口。让用户通过键盘找到入口，给出足够的操作机会，必要时在历史记录中保留入口。撤销也可能失败，失败后保留权威状态、解释原因和后续办法。无法挽回的外部通知、付款或权限后果要提前说明。

按 WCAG 2.2 AA 验收时，对 3.3.4 涵盖的提交至少提供可逆、检查并可纠正输入错误，或最终提交前复核、确认并可修改中的一种保障。

## 验证方法

人工评审 · 仅人工评审

- 操作对象在确认期间改变后能否被误操作？
- 超时或撤销被拒后，原状态和正确恢复入口是否可见？

**例外** 以真实可撤销能力替代额外确认。

**关联规则** [FE-UX-005](./FE-UX-005.md)、[FE-API-002](./FE-API-002.md)、[FE-A11Y-001](./FE-A11Y-001.md)、[FE-UX-003](./FE-UX-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-UX-006 原条款](../references/07-ux-a11y.md#fe-ux-006)，读到下一条规则前停止。
