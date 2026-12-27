# FE-ARCH-001 · Define domain module boundaries, unidirectional dependencies, and stable public exports

**执行摘要** 明确领域模块边界、单向依赖与稳定公共导出入口。

> v1.0.0 · 【推荐】 · Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.

**适用** 宿主 browser/node/universal；阶段 authoring/build；语言 typescript/javascript (ES2022+ / TypeScript 6.0)

**场景信号** 中大型前端应用的目录分层与业务领域模块组织；共享基础包与业务特性模块的公共导出契约治理

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-ARCH-001 原条款](../references/09-engineering-architecture.md#fe-arch-001)，不要仅凭本卡摘录作出结论。

## 验证方法

人工评审 · 仅人工评审

- 核对跨领域模块的 import 路径仅指向目标模块的稳定公共入口（如模块 index 导出或 package.json 的 exports 子路径），未穿透访问对方 internal/、private/ 或深层内部文件
- 核对依赖方向保持单向（应用装配层 -&gt; 业务领域层 -&gt; 共享基础/契约层），共享基础层不存在反向导入特定业务领域代码的情况
- 核对模块之间不存在运行期循环引用（A -&gt; B -&gt; A）；纯 import type 双向循环须标明且无值导入混入，共享数据模型与常量已下沉至独立的公共契约模块

**例外** 存量耦合代码渐进拆解过渡期或同模块内部单元测试允许受控例外，但须标注退出条件并持续收敛。

**关联规则** [FE-CMP-002](./FE-CMP-002.md)、[FE-ARCH-002](./FE-ARCH-002.md)、[FE-GEN-002](./FE-GEN-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ARCH-001 原条款](../references/09-engineering-architecture.md#fe-arch-001)，读到下一条规则前停止。
