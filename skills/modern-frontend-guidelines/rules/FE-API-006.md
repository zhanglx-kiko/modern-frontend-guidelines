# FE-API-006 · Reconcile batch writes against the submitted IDs

**执行摘要** 批量写入逐项核对，单独恢复失败项。

> v1.0.1 · 【强制】 · Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript

**场景信号** 审批、批量导入与逐项返回处理结果的任务

## 正文规定

发送前冻结业务 ID、操作类型、版本和本次请求标识。一个实体可在同一批次出现多次时，为每项分配独立操作标识。响应按原标识配对，禁止依赖数组顺序、当前页或仍勾选的记录推断结果。

1. 明确成功的项更新为权威状态并退出待操作集合。明确未执行的项展示原因，修正后再按权限重试。
2. 受理中的项保留任务号及查询入口。结果缺失、同项回执冲突、传输中断都要保留核对入口，不得归入可盲重试的失败项。发现无关标识时拒绝用它更新当前数据并报告契约异常。
3. 汇总数必须能对上原提交数。返回列表或刷新后仍应能依任务标识查到结果，不能只弹一个瞬时的“处理成功”。

## 验证方法

人工评审 · 仅人工评审

- 重复、无关、缺少的条目能否引发对账提示？
- 恢复请求是否错误地包含成功或结果未确认项？

**例外** 原子批量写入以整体事务结果为准。

**关联规则** [FE-UX-005](./FE-UX-005.md)、[FE-API-002](./FE-API-002.md)、[FE-API-001](./FE-API-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-006 原条款](../references/06-api-async.md#fe-api-006)，读到下一条规则前停止。
