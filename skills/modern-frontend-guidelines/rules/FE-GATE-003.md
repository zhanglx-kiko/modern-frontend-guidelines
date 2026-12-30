# FE-GATE-003 · Tie each gate result to the candidate and scope

**执行摘要** 把检查结果绑定到候选、范围和执行条件。

> v1.0.1 · 【强制】 · Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed.

**适用** 宿主 node/universal；阶段 test/delivery；语言 any

**场景信号** 本地自检、增量回归、CI 分片与发布候选复核

## 正文规定

记录实际候选（包括未提交差异）、运行目录、环境、命令、退出码及产物。核对发现的项目和用例、筛选器、独占标记、跳过、重试与分片汇总。缺少必跑任务或没有命中预期样本时，不能将整项标为通过。

审查配置和测试差异，追到被删断言原来保护的后果。禁止通过放宽断言、扩大忽略范围、改写退出码或换候选消除失败。修复后重跑原反例和正常对照。仅在变更或环境影响证据时重验对应范围。

## 验证方法

人工评审 · 仅人工评审

- 比对候选与实际产物一致
- 比对执行范围与交付声明一致
- 核对首轮失败的处置记录，未被重试掩盖

**例外** 排障时允许定向选择。

**关联规则** [FE-GATE-001](./FE-GATE-001.md)、[FE-GATE-002](./FE-GATE-002.md)、[FE-TEST-004](./FE-TEST-004.md)、[FE-AGT-001](./FE-AGT-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GATE-003 原条款](../references/10-testing-ai-gates.md#fe-gate-003)，读到下一条规则前停止。
