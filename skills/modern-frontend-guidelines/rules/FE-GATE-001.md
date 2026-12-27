# FE-GATE-001 · Drive automated checker mappings from the single source of truth with honest coverage labels

**执行摘要** 自动化检查器映射必须由唯一事实源驱动并如实标注覆盖程度。

> v1.0.0 · 【强制】 · Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.

**适用** 宿主 node/universal；阶段 build/test/delivery；语言 any

**场景信号** 规范手册唯一事实源向门禁矩阵、规则字典与夹具清单的确定性派生；团队质量门禁覆盖率核算与自动化/人工评审分工边界声明

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-GATE-001 原条款](../references/10-testing-ai-gates.md#fe-gate-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-GATE-001`。

## 验证方法

单元测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对每条启用静态检查器的规则均如实评定 full-for-scoped-condition 或 partial，未将仅覆盖局部语法/AST 模式的工具配置夸大为覆盖全部运行期或业务语义
- 核对所有 coverage 为 partial 或 manual-only 的规则均给出具体可执行的 manualReviewPoints，写清自动化漏检面及人工核查要点
- 核对工具基础预设附带启用的常规卫生规则未与正式手册映射条款混算入自动覆盖统计

**例外** 自动化检查器映射的唯一事实源原则与覆盖程度如实标注不设例外（allowed=false）；以下 conditions 不是豁免，而是唯一合规的如实标注方式。严禁虚标覆盖度或维护脱节的平行映射表。

**关联规则** [FE-GATE-002](./FE-GATE-002.md)、[FE-AGT-001](./FE-AGT-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
