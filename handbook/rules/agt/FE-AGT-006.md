---
id: FE-AGT-006
titleZh: 让独立审核、授权修复与复验各有依据
titleEn: Keep independent review distinct from repair
summaryEn: Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations.
level: 强制
chapter: '19'
domain: AGT
status: active
introducedIn: '1.0.0'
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
    - AI 代码独立审核、缺陷整改和发布前复核
sources:
  - key: lx-engineering-policy
    basis: 先固定候选与独立预期，按根因集中反馈，避免改动候选后反推初审结果。
    boundary: 已授权的开发自查可以边查边修。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 审核独立性和授权范围需要核对实际过程，工具退出码无法判定。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 检查初审候选能否追溯到原始证据
    - 检查修复差异与初审问题逐项对应
    - 检查复验记录绑定候选与环境
    - 检查未验证项未被误报为已通过
exceptions:
  allowed: true
  summary: 已授权的开发自查可以边查边修。
  conditions:
    - 结论须标明自查范围，不把作者验证写成独立复核
  approvalAndVerification: 例外须经评审确认自查范围，初审与复验记录分别留存，方便追溯。
relatedRules:
  - FE-AGT-001
  - FE-TEST-003
  - FE-TEST-004
  - FE-GATE-003
keywords:
  zh:
    - 独立审核
    - 只读
    - 复验
    - 关闭条件
    - 弱化断言
    - 虚假通过
  en:
    - read-only review
    - retest
    - weakened assertions
    - evidence
---

## 正文规定

本条是审核流程的唯一出处（`FE-AGT-001` 只负责分级与披露并引用本条）。审核默认只读，先确认基线、候选差异、支持范围、必过条件及授权环境。依据需求和已确认契约独立写预期，从真实入口设计一个正常对照和一个可推翻实现的反例。不要用当前函数算期望值。

按根因编号，附触发、位置、实际、预期、影响和关闭条件。区分实测缺陷、静态可证偏差、缺证与建议。尤其核对跳过用例、降低诊断、移除断言和未运行浏览器的声明。明确获准后再修，保留原例，回归原差异与影响入口。通过项只有在证据失效、相关变更或新反例出现时才重开。

## 原因与典型错误后果

在审核中直接修改候选，后续无法说明原始行为。看到缺少读屏记录就判定读屏失败，也会把验收缺口误报为产品缺陷。

## 正例

```text
R1 · 候选 B · 列表恢复处理器
对照：当前查询失败时可重试。反例：先查甲再查乙，乙成功后甲失败
实测：乙被错误覆盖。预期：保留乙且没有过期提示
关闭：绑定候选 B 与复验环境（浏览器/数据版本写明），重放两种顺序及甲乙甲，连同详情入口复验；候选或环境变更后原关闭结论失效。未测读屏单列
```

## 反例

```text
审核时直接改了处理器，把断言改为“列表存在”
未运行原用例，依据新构建成功宣称全部浏览器通过
```

## 例外与不适用条件

已授权的开发自查可以边查边修。结论须标明自查范围，不把作者验证写成独立复核。

## 检查方式与覆盖边界

抽一项结论，按报告从原候选重放，确认失败原因一致。缺环境时说明还能静态证明什么，列出最小补证条件。

审核独立性和授权范围需要核对实际过程，工具退出码无法判定。
