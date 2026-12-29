---
id: FE-TEST-004
titleZh: 用独立读回验证写入和重复副作用
titleEn: Check writes through independent observations
summaryEn: Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts.
level: 强制
chapter: '18'
domain: TEST
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
    - browser
  phases:
    - test
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 新增、删除、审批、异步导出和操作回执丢失
sources:
  - key: pw-api-testing
    basis: APIRequestContext 可用于核对浏览器操作后的服务端状态。
    boundary: 能读接口不代表有权在任意环境写入或读取底层数据。
  - key: lx-engineering-policy
    basis: 写入验收要求独立预期，分别核对对象、版本和业务副作用。
    boundary: 纯前端样板可以验证按钮、请求次数与恢复状态。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有业务审批与通知服务，需由接入方提供隔离环境的终态证据。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核对数据基线与授权环境对应
    - 核对独立读回结果与写入终态对应
    - 核对副作用计数（如重复提交次数）与预期对应
exceptions:
  allowed: true
  summary: 纯前端样板可以验证按钮、请求次数与恢复状态。
  conditions:
    - 没有服务端或业务授权时限于报告已观察的局部结果
  approvalAndVerification: 例外须经评审确认授权环境与数据处理方式，终态证据随交付报告留存。
relatedRules:
  - FE-API-002
  - FE-API-006
  - FE-TEST-002
  - FE-AGT-004
keywords:
  zh:
    - 真实写入
    - 业务终态
    - 回执丢失
    - 副作用
  en:
    - postcondition
    - read back
    - lost receipt
    - side effect
---

## 正文规定

先在授权隔离环境建立可区分的前置状态和无关对象。按需求独立写出预期，记录主体、资源、操作标识和旧版本。通过真实入口提交，再从可信读接口、新会话或获准的业务记录核对状态及关联影响。不得把提交参数原样当作期望回执，也不要只查同一份前端缓存。

分别覆盖明确拒绝、重复触发和已生效但回执丢失。操作标识（幂等键）由谁生成、重试时是否复用同一标识，须按接口契约在用例中写明并断言：同一提交意图重试复用原标识、新意图换新标识（协同 `FE-API-002`）。异步任务要区分受理、执行和终态，在约定窗口内等待可观察条件。未取得终态时只报告已观察阶段。测试结束仅按授权处理自己的数据。

## 原因与典型错误后果

按钮只禁用了一次，服务端却可能收到重试。订单状态看似正确，仍有重复通知或重复扣减的风险。

## 正例

```text
隔离样本：A 待审 v4，B 待审 v8。约定批准递增一版且只发一份通知
重复点击批准 A → 确认服务已完成，测试代理中断回执
重新进入 → A 已批准 v5，B 仍待审 v8
按操作标识查审计与通知 → 一次批准、一份通知
```

## 反例

```text
拦截批准并返回成功 → 等待绿色提示 → 断言请求发出
结论：服务端仅批准一次，通知已经送达
```

## 例外与不适用条件

纯前端样板可以验证按钮、请求次数与恢复状态。没有服务端或业务授权时限于报告已观察的局部结果。

## 检查方式与覆盖边界

让真实测试服务返回已受理但最终拒绝的样本，另做一次正常批准。若两者都被测试判定批准，检查是否只读了提交响应或乐观缓存。

本仓没有业务审批与通知服务，需由接入方提供隔离环境的终态证据。
