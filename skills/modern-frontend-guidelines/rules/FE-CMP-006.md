# FE-CMP-006 · Reconcile optimistic changes by operation

**执行摘要** 乐观更新要能撤回自己的改动，保留未知结果。

> v1.0.0 · 【推荐】 · Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 可逆的收藏、重命名和列表局部状态变更

## 正文规定

需要即时反馈且错误可恢复时，可以将待确认意图叠加到权威快照上。明确显示等待状态。确认时采用服务端回执，明确拒绝时只撤回对应操作。缺少决定性结果时标记待核对，查证前不要自行宣告失败或重复写入。回滚与冲突在界面上怎么呈现、怎么让用户抉择，见 `FE-CMP-007`。

同一对象的操作可串行处理。确需并发时，要约定顺序和冲突处理，基于新的确认快照重新应用仍有效的意图：最小判定规则是——意图的目标字段未被新确认值改动、且意图仍基于当前确认版本时可重应用；目标字段已被他人改动或版本已推进则停下让用户确认，不得自动重放。不能用较早请求的整份列表备份覆盖当前状态。

## 验证方法

人工评审 · 仅人工评审

- 让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。

**例外** 不可逆动作可以只显示处理中。

**关联规则** [FE-CMP-005](./FE-CMP-005.md)、[FE-API-002](./FE-API-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-UX-001](./FE-UX-001.md)、[FE-CMP-007](./FE-CMP-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-006 原条款](../references/03-components-react.md#fe-cmp-006)，读到下一条规则前停止。
