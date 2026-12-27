# FE-TEST-004 · Check writes through independent observations

**执行摘要** 用独立读回验证写入和重复副作用。

> v1.0.0 · 【强制】 · Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts.

**适用** 宿主 node/browser；阶段 test；语言 any

**场景信号** 新增、删除、审批、异步导出和操作回执丢失

## 正文规定

先在授权隔离环境建立可区分的前置状态和无关对象。按需求独立写出预期，记录主体、资源、操作标识和旧版本。通过真实入口提交，再从可信读接口、新会话或获准的业务记录核对状态及关联影响。不得把提交参数原样当作期望回执，也不要只查同一份前端缓存。

分别覆盖明确拒绝、重复触发和已生效但回执丢失。操作标识（幂等键）由谁生成、重试时是否复用同一标识，须按接口契约在用例中写明并断言：同一提交意图重试复用原标识、新意图换新标识（协同 `FE-API-002`）。异步任务要区分受理、执行和终态，在约定窗口内等待可观察条件。未取得终态时只报告已观察阶段。测试结束仅按授权处理自己的数据。

## 验证方法

人工评审 · 仅人工评审

- 核对数据基线、授权环境、独立读回和副作用计数是否相互对应。

**例外** 按原条款逐项核对适用条件和审批要求。

**关联规则** [FE-API-002](./FE-API-002.md)、[FE-API-006](./FE-API-006.md)、[FE-TEST-002](./FE-TEST-002.md)、[FE-AGT-004](./FE-AGT-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TEST-004 原条款](../references/10-testing-ai-gates.md#fe-test-004)，读到下一条规则前停止。
