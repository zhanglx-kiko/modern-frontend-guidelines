---
id: FE-CMP-006
titleZh: 乐观更新要能撤回自己的改动，保留未知结果
titleEn: Reconcile optimistic changes by operation
summaryEn: Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 可逆的收藏、重命名和列表局部状态变更
sources:
  - key: react-optimistic-view
    basis: React useOptimistic 支持在 Action 期间从基础状态叠加临时更新派生乐观视图，Action 结束后自动回退，仅作概念参照。
    boundary: 本条正例是自维护的 settle 状态机（待确认意图可跨 Action 保留并标记待核对），不是 useOptimistic 的实现；客户端状态变化不能证明服务端写入或回滚。
  - key: lx-engineering-policy
    basis: 使用操作标识分离拒绝、确认和未知结果，按对象恢复。
    boundary: 服务端版本与幂等协议须由具体项目提供。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 示例只裁决单行回执，未执行查证请求；并发重应用只给了判定函数，未验证跨对象并发。本仓未自动验证业务回滚与跨对象并发。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。
exceptions:
  allowed: true
  summary: 不可逆动作可以只显示处理中。
  conditions:
    - 支付、发布等高后果场景优先等待明确回执，避免用乐观界面暗示业务完成。
  approvalAndVerification: 确认哪些结果代表明确拒绝，哪些必须查证。
relatedRules:
  - FE-CMP-005
  - FE-API-002
  - FE-ASYNC-001
  - FE-UX-001
  - FE-CMP-007
keywords:
  zh:
    - 乐观更新
    - 回滚覆盖
    - 结果未知
    - 失败恢复
    - 并发写入
    - 点赞撤回
    - 失败撤回
    - 收藏回滚
    - 失败恢复原值
    - 失败还原
    - 失败回滚
  en:
    - optimistic update
    - rollback
    - unknown outcome
    - reconciliation
---

## 正文规定

需要即时反馈且错误可恢复时，可以将待确认意图叠加到权威快照上。明确显示等待状态。确认时采用服务端回执，明确拒绝时只撤回对应操作。缺少决定性结果时标记待核对，查证前不要自行宣告失败或重复写入。回滚与冲突在界面上怎么呈现、怎么让用户抉择，见 `FE-CMP-007`。

同一对象的操作可串行处理。确需并发时，要约定顺序和冲突处理，基于新的确认快照重新应用仍有效的意图：最小判定规则是——意图的目标字段未被新确认值改动、且意图仍基于当前确认版本时可重应用；目标字段已被他人改动或版本已推进则停下让用户确认，不得自动重放。不能用较早请求的整份列表备份覆盖当前状态。

## 原因与典型错误后果

甲、乙同时改名，乙先成功，甲随后被拒。恢复旧列表会把乙也改回去。用户再刷新却发现乙已成功，容易重复执行原操作。

## 正例

```ts
// 同一行只有一个未决操作，调用方已核对行标识。
// confirmedName 固化前提：它始终是服务端已确认值，乐观值只存在于 pending 中
type Row = {
  confirmedName: string;
  pending?: { op: string; name: string; unknown: boolean };
};
type Result = { state: 'confirmed'; name: string } | { state: 'denied' | 'unknown' };

// 乐观显示 = 确认值叠加待确认意图；界面读这个派生值，不直接读 confirmedName。
// unknown 必须一并暴露给界面显示「待核对」，只返回名字会把未知结果显示成已确认
export function displayState(row: Row): { name: string; pending: boolean; unknown: boolean } {
  return {
    name: row.pending ? row.pending.name : row.confirmedName,
    pending: row.pending !== undefined,
    unknown: row.pending?.unknown ?? false
  };
}

// 回执裁决返回可判别结果：op 不匹配的迟到/串话回执显式标 ignored 供诊断，不静默丢弃
export type SettleOutcome =
  | { readonly kind: 'applied'; readonly row: Row }
  | { readonly kind: 'ignored'; readonly row: Row; readonly reason: 'no-pending' | 'op-mismatch' };

export function settle(row: Row, op: string, result: Result): SettleOutcome {
  if (!row.pending) return { kind: 'ignored', row, reason: 'no-pending' };
  if (row.pending.op !== op) return { kind: 'ignored', row, reason: 'op-mismatch' };
  if (result.state === 'confirmed') {
    return { kind: 'applied', row: { confirmedName: result.name } };
  }
  // 明确拒绝只撤回本操作，显示自动回到确认值，不动其他已确认写入
  if (result.state === 'denied') {
    return { kind: 'applied', row: { confirmedName: row.confirmedName } };
  }
  return { kind: 'applied', row: { ...row, pending: { ...row.pending, unknown: true } } };
}

// 并发重应用的最小判定：目标字段未被新确认值改动、且意图仍基于当前确认版本才可重应用
export function canReapply(
  intent: { readonly targetField: string; readonly baseVersion: number },
  current: { readonly version: number; readonly changedFields: ReadonlySet<string> }
): boolean {
  return intent.baseVersion === current.version && !current.changedFields.has(intent.targetField);
}
```

## 反例

```ts
function rejectOne<T>(list: { rows: T[] }, beforeAllWrites: T[]) {
  list.rows = beforeAllWrites; // 覆盖另一条已确认的成功写入
}
```

## 例外与不适用条件

不可逆动作可以只显示处理中。支付、发布等高后果场景优先等待明确回执，避免用乐观界面暗示业务完成。

## 检查方式与覆盖边界

让乙先成功、甲后拒绝，乙的新名称必须保留。将甲改为超时，应显示待核对且保留操作标识，查证确认后再消除标记。

示例只裁决单行回执，未执行查证请求；并发重应用只给了判定函数，未验证跨对象并发。本仓未自动验证业务回滚与跨对象并发。
