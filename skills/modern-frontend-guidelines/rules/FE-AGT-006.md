# FE-AGT-006 · Keep independent review distinct from repair

**执行摘要** 让独立审核、授权修复与复验各有依据。

> v1.0.0 · 【强制】 · Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations.

**适用** 宿主 universal/browser/node；阶段 authoring/test/delivery；语言 any

**场景信号** AI 代码独立审核、缺陷整改和发布前复核

## 正文规定

本条是审核流程的唯一出处（`FE-AGT-001` 只负责分级与披露并引用本条）。审核默认只读，先确认基线、候选差异、支持范围、必过条件及授权环境。依据需求和已确认契约独立写预期，从真实入口设计一个正常对照和一个可推翻实现的反例。不要用当前函数算期望值。

按根因编号，附触发、位置、实际、预期、影响和关闭条件。区分实测缺陷、静态可证偏差、缺证与建议。尤其核对跳过用例、降低诊断、移除断言和未运行浏览器的声明。明确获准后再修，保留原例，回归原差异与影响入口。通过项只有在证据失效、相关变更或新反例出现时才重开。

## 验证方法

人工评审 · 仅人工评审

- 检查初审候选能否追溯到原始证据
- 检查修复差异与初审问题逐项对应
- 检查复验记录绑定候选与环境

**例外** 已授权的开发自查可以边查边修。

**关联规则** [FE-AGT-001](./FE-AGT-001.md)、[FE-TEST-003](./FE-TEST-003.md)、[FE-TEST-004](./FE-TEST-004.md)、[FE-GATE-003](./FE-GATE-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-AGT-006 原条款](../references/10-testing-ai-gates.md#fe-agt-006)，读到下一条规则前停止。
