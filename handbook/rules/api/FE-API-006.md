---
id: FE-API-006
titleZh: 批量写入逐项核对，单独恢复失败项
titleEn: Reconcile batch writes against the submitted IDs
summaryEn: Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: 0.1.0
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 审批、批量导入与逐项返回处理结果的任务
sources:
  - key: rfc-9110-http-semantics
    basis: RFC 9110 §15.3.3 的 202 表示已接受处理，处理可能尚未完成。
    boundary: 批量项的分组、状态、事务性与查询入口由接口定义。
  - key: lx-engineering-policy
    basis: 提交时保存操作与实体的对应关系，按原提交清单对账。
    boundary: 只对允许部分成功的接口逐项结算，原子接口按整体回执判断。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 仓库未接入批量处理服务，须核对回执与实际写入明细。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 重复、无关、缺少的条目能否引发对账提示？
    - 恢复请求是否错误地包含成功或结果未确认项？
exceptions:
  allowed: true
  summary: 原子批量写入以整体事务结果为准。
  conditions:
    - 服务端保证全部成功或全部拒绝时，按单一结果核对。
  approvalAndVerification: 用中途失败验证原子性后，方可展示整体结果。
relatedRules:
  - FE-UX-005
  - FE-API-002
  - FE-API-001
keywords:
  zh:
    - 批量操作
    - 部分成功
    - 批量审批
    - 失败重试
    - 结果未知
    - 批量导入
  en:
    - partial success
    - batch update
    - item reconciliation
    - pending job
    - failed rows
---

## 正文规定

发送前冻结业务 ID、操作类型、版本和本次请求标识。一个实体可在同一批次出现多次时，为每项分配独立操作标识。响应按原标识配对，禁止依赖数组顺序、当前页或仍勾选的记录推断结果。

1. 明确成功的项更新为权威状态并退出待操作集合。明确未执行的项展示原因，修正后再按权限重试。
2. 受理中的项保留任务号及查询入口。结果缺失、同项回执冲突、传输中断都要保留核对入口，不得归入可盲重试的失败项。发现无关标识时拒绝用它更新当前数据并报告契约异常。
3. 汇总数必须能对上原提交数。返回列表或刷新后仍应能依任务标识查到结果，不能只弹一个瞬时的“处理成功”。

## 原因与典型错误后果

审批十项，八项完成、一项拒绝、一项仍在队列中。若页面仅判断 HTTP 成功，用户会漏掉待办。若给出“重试全部”，又可能重复执行已完成的八项。

## 正例

下例只处理已校验类型、状态枚举和任务归属的回执，`ids` 为本次不重复的项标识。重复回执一律转人工或服务端核对。

```js
function reconcile(ids, receipts) {
  const result = new Map(ids.map((id) => [id, 'unknown']));
  const seen = new Set();
  for (const { id, status } of receipts) {
    if (!result.has(id)) throw new Error('回执包含本批次之外的记录，请核对任务');
    result.set(id, seen.has(id) ? 'unknown' : status);
    seen.add(id);
  }
  return result;
}
```

## 反例

```js
// 回执顺序与列表不同，而且缺少的回执被当作失败，可能导致重复审批。
const retry = visibleRows.filter((row, i) => !results[i]?.success);
await approveAgain(retry);
```

## 例外与不适用条件

真正全有或全无的事务可按整批确认。若仅返回任务号或成功总数，不能猜测某一行是否成功，应获取明细或刷新有权威状态的记录后再允许后续操作。

## 检查方式与覆盖边界

提交甲、乙、丙，依次返回丙成功、甲明确拒绝并漏掉乙。应仅允许修正甲，乙待核实，丙不再发送。再让两份甲回执冲突，检查甲也转入核实。联调时对照最终记录与实际副作用次数。
