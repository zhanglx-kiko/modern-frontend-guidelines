---
id: FE-AGT-004
titleZh: 逐个追踪真实动作、数据来源和完成凭据
titleEn: Trace controls to actual effects
summaryEn: Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes.
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - universal
    - browser
    - node
  phases:
    - authoring
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 验收 AI 生成的后台页面、上传、导出、删除及保存操作
sources:
  - key: pw-api-testing
    basis: 浏览器操作后可以通过独立 API 核对服务端后置条件。
    boundary: 不能把测试客户端返回值或样本当成真实生产数据。
  - key: lx-engineering-policy
    basis: 按操作承诺选择可独立核实的结果，区分静态证据、运行结论和人工判断。
    boundary: 纯客户端导出以实际文件内容为准，无需强造服务器任务。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 自动检查无法推断产品承诺和数据权威性，须对照需求与实际结果。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 逐项比对操作承诺与实际终态
    - 标出只能证明发起或受理、不能证明完成的分支
exceptions:
  allowed: true
  summary: 纯客户端导出以实际文件内容为准，无需强造服务器任务。
  conditions:
    - 授权原型显著标明模拟范围，不能作为真实联调结果交付
  approvalAndVerification: 例外须经评审确认承诺范围，待核项在交付报告中单列，不得以发起证据替代终态。
relatedRules:
  - FE-AGT-003
  - FE-API-001
  - FE-API-002
  - FE-API-007
  - FE-API-008
  - FE-TEST-004
keywords:
  zh:
    - 假保存
    - 假上传
    - 假删除
    - 假导出
    - 假数据
    - 无效按钮
    - 业务结果
  en:
    - fake save
    - fake upload
    - fake export
    - dead button
    - mock data
    - false success
---

## 正文规定

与相邻条的分工：`FE-AGT-003` 管界面五态与死按钮，`FE-TEST-004` 管写入终态的测试验收，本条管交付时逐项核对操作承诺是否真有结果。先列这次承诺的操作、数据来源及完成条件。沿可见控件追到表单默认行为、委托处理器或框架动作，再到项目客户端、接口契约、结果分支与可见反馈。标记样本、缓存、实时数据及其切换条件。缺接口时不要用样本填平故障。

- 静态可证。完整路径只有本地成功提示、常量列表或硬编码文件名，且任务要求持久化或真实导出，可直接定位缺失环节。仅看按钮没有点击属性不能判死按钮。
- 运行核验。保存后重新读目标版本，删除后核对正确对象与邻项，上传查附件归属和可用状态，导出读实际文件核对筛选范围、表头和行值。补测业务拒绝与结果未知。
- 人工裁决。核对界面承诺的是发起、受理还是完成，确认样本标识是否足以避免用户误用。缺证时保留待核项。

## 原因与典型错误后果

点击下载生成一个空文件也会触发浏览器下载事件。导出任务进入队列后仍可能失败。把这两种信号都写成完成，会让用户拿到缺行的报表。

## 正例

```text
订单导出：筛选已支付，夹具含已支付 A、未支付 B
选择导出 → 取得任务号 → 观察完成 → 读取文件
预期：指定表头、只含 A，金额和单位一致
失败对照：任务拒绝时保留条件，无空文件或成功提示
```

## 反例

```text
按钮设置 exporting，计时器结束后显示“导出成功”
证据：按钮已恢复、下载图标存在、截图通过
未读取任务状态或文件内容
```

## 例外与不适用条件

纯客户端导出以实际文件内容为准，无需强造服务器任务。授权原型显著标明模拟范围，不能作为真实联调结果交付。

## 检查方式与覆盖边界

逐项记录角色、操作、请求或本地动作、证据位置、失败后的下一步。换一个相同名称但不同 ID 的对象重测，确认结果随选择变化。

自动检查无法推断产品承诺和数据权威性，须对照需求与实际结果。
