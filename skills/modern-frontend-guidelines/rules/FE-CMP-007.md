# FE-CMP-007 · Surface optimistic rollback and conflicts for the user to resolve instead of silently reverting

**执行摘要** 乐观更新的回滚与冲突须显式呈现并由用户抉择。

> v1.0.0 · 【推荐】 · Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 两人同时改同一条记录，一方保存时发现版本已被对方推进；列表里改名、改状态先上屏，服务端拒绝后界面要退回且不能吞掉用户新输入

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-CMP-007 原条款](../references/03-components-react.md#fe-cmp-007)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

FE-CMP-006 讲的是状态机：确认值与待确认意图分开、拒绝只撤自己的操作、结果未知先核对。本条接着讲用户看得见的那一半——回滚和冲突发生时，界面怎么交代、怎么让用户抉择。最伤人的不是保存失败，而是界面悄悄把值改回去，用户还以为自己改成功了，过两天才发现数据是旧的。

## 验证方法

人工评审 · 仅人工评审

- 甲乙同改一字段，乙先保存成功，甲保存收到冲突后能看到自己的值与乙的值，并能分别选择保留哪一版
- 乐观值被拒绝回滚时，用户在等待期间新输入的内容与焦点不丢失
- 仅用键盘与读屏走一遍回滚与冲突提示，确认不靠颜色也能感知发生了什么

**例外** 点赞、收藏这类低后果可逆操作可自动退回并提示，不必弹冲突抉择。

**关联规则** [FE-CMP-004](./FE-CMP-004.md)、[FE-CMP-005](./FE-CMP-005.md)、[FE-CMP-006](./FE-CMP-006.md)、[FE-UX-001](./FE-UX-001.md)、[FE-API-002](./FE-API-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-A11Y-002](./FE-A11Y-002.md)、[FE-A11Y-008](./FE-A11Y-008.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-007 原条款](../references/03-components-react.md#fe-cmp-007)，读到下一条规则前停止。
