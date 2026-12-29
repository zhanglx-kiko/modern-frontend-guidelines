---
id: FE-GATE-003
titleZh: 把检查结果绑定到候选、范围和执行条件
titleEn: Tie each gate result to the candidate and scope
summaryEn: Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed.
level: 强制
chapter: '20'
domain: GATE
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
    - universal
  phases:
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 本地自检、增量回归、CI 分片与发布候选复核
sources:
  - key: pw-cli
    basis: Playwright 支持列出测试、选择项目、按模式筛选及拒绝独占标记。
    boundary: 选项能力不等于项目已经开启，也不能用列举代替执行。
  - key: eslint-debug
    basis: 按文件打印计算后的配置有助于排查目标路径漏检。
    boundary: 还需能触发预期诊断的反例。
  - key: lx-engineering-policy
    basis: 报告检查范围和遗漏，证据失效时重跑受影响部分。
    boundary: 排障时允许定向选择。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未替外部 CI 核对分片完整性，命令退出状态和覆盖声明需人工对账。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 比对候选与实际产物一致
    - 比对执行范围与交付声明一致
    - 核对首轮失败的处置记录，未被重试掩盖
exceptions:
  allowed: true
  summary: 排障时允许定向选择。
  conditions:
    - 若交付条件明确只要求该子集，仍须说明范围，不推断其他浏览器和环境
  approvalAndVerification: 例外须经评审确认证据绑定方式，候选与产物标识随交付记录留存。
relatedRules:
  - FE-GATE-001
  - FE-GATE-002
  - FE-TEST-004
  - FE-AGT-001
keywords:
  zh:
    - 质量门禁
    - 选择性测试
    - 跳过
    - 断言弱化
    - 假通过
  en:
    - test filtering
    - false green
    - test discovery
    - quality gate
---

## 正文规定

记录实际候选（包括未提交差异）、运行目录、环境、命令、退出码及产物。核对发现的项目和用例、筛选器、独占标记、跳过、重试与分片汇总。缺少必跑任务或没有命中预期样本时，不能将整项标为通过。

审查配置和测试差异，追到被删断言原来保护的后果。禁止通过放宽断言、扩大忽略范围、改写退出码或换候选消除失败。修复后重跑原反例和正常对照。仅在变更或环境影响证据时重验对应范围。

## 原因与典型错误后果

命令退出零可能只运行了一个项目。重试后变绿也可能掩盖一次真实竞态。用旧构建测试新源码，结论无法归到待交付版本。

## 正例

```text
候选含未提交表单改动，使用本次构建
定向运行 Chromium 表单用例，首次失败，重试成功
结论：检测到不稳定，保留首次失败分支；其余项目未运行
复核：恢复缺失的拒绝断言，重放迟到回执，再跑受影响入口
```

## 反例

```text
只选成功用例，删除操作次数断言
复用上次的静态包，列表显示用例已发现
结论：全量端到端与生产发布通过
```

## 例外与不适用条件

排障时允许定向选择。若交付条件明确只要求该子集，仍须说明范围，不推断其他浏览器和环境。

## 检查方式与覆盖边界

在隔离副本引入只运行单例的标记，比较用例发现、实际执行与应跑集合。另让关键断言失败，核对执行器、包装命令和汇总层均能暴露失败。

本仓未替外部 CI 核对分片完整性，命令退出状态和覆盖声明需人工对账。
