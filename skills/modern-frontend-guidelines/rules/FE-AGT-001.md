# FE-AGT-001 · AI deliverables must clearly separate verified outcomes from unverified behaviors

**执行摘要** AI 交付必须区分已验证结果和未验证行为。

> v1.0.1 · 【强制】 · Require AI coding agents to choose and report applicable verification according to actual change impact, disclose failed, unexecuted and not-applicable items, and never use screenshots or mocks as proof of unverified runtime or external behavior. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage.

**适用** 宿主 universal；阶段 delivery/test；语言 any

**场景信号** AI Coding Agent 代码变更交付、缺陷修复与自检报告；独立技术审核交接与回归验收

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-AGT-001 原条款](../references/10-testing-ai-gates.md#fe-agt-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-AGT-001`。

## 执行要求摘录

按受影响路径选择验证等级。T0 只改非行为文字或文档，核对差异、格式和相关链接。T1 只影响内部计算或类型，做相关单测和静态、类型检查。T2 改变可见状态、样式、语义、交互或请求，补相关测试和真实浏览器操作。T3 涉及权限、安全、文件、并发、支付、非幂等或持久写入，在适用检查上补隔离依赖或独立回读。多项命中取最高等级，项目已有门禁继续生效。

AI Coding Agent 在交付前端改动时，**必须如实区分已验证结果与未验证行为**。

## 验证方法

人工评审 · 仅人工评审

- 核对原问题编号、候选、独立预期、可观察终态、受影响回归和本阶段关闭证据
- 核对适用验证范围是否按变更影响确定，列出对应实际命令与结果，且未把所有检查写成每轮必跑
- 核对是否明确区分“已通过”“未通过”“未验证”“不适用”，没有把未运行项、跳过的用例、模板占位数字或计划中能力写成通过

**例外** AI 交付真实性披露不设例外（allowed=false）；以下 conditions 不是豁免，而是唯一合规的如实标注方式。即使受限于环境无法运行某项检查，也必须如实标注为“未验证”并说明限制原因。

**关联规则** [FE-TEST-001](./FE-TEST-001.md)、[FE-A11Y-002](./FE-A11Y-002.md)、[FE-AGT-006](./FE-AGT-006.md)、[FE-GATE-003](./FE-GATE-003.md)、[FE-TEST-004](./FE-TEST-004.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
