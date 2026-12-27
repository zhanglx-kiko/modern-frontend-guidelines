# FE-AGT-007 · For projects not yet in production, maintain only the current baseline after item-by-item confirmation

**执行摘要** 未投用项目经逐项确认后只维护当前基线，不保留旧版兼容。

> v1.0.0 · 【强制】 · Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.

**适用** 宿主 universal；阶段 authoring/delivery；语言 any

**场景信号** 项目尚未正式投用、原有数据可舍弃且无需支持旧版本时的破坏性调整

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-AGT-007 原条款](../references/10-testing-ai-gates.md#fe-agt-007)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-AGT-007`。

## 执行要求摘录

**未投用项目只维护当前基线（与 Step-0 分开的触发式约定，Step-0 见 `FE-AGT-002`）。** 启用前必须走确认流程：向项目所有者逐项确认尚未正式投用、原有数据可舍弃、无需支持旧版本，并记录确认结论；任一项未确认或答复含糊时不启用，遵守已有支持承诺与渐进演进（见 `FE-ARCH-002`）。误触发会删掉仍需保留的兼容与迁移路径，代价高，禁止凭“看起来还没上线”自行启用。正式投用、数据须保留或新增外部承诺时重新确认支持和保护范围。在确认前保护数据，不自行增加兼容。

前端按业务版本判断。例如，淘汰一个未投用的表单字段时，核对表单、请求、生成客户端、模拟数据与最终构建包。浏览器支持范围、无障碍要求和仍在使用的离线数据须单独核对。

## 验证方法

人工评审 · 仅人工评审

- 核对适用的产品兼容承诺、三项启用依据与交付包中的旧代码残留，另查数据操作授权

**例外** 本条是触发式约定，不是默认例外：未确认时不启用。

**关联规则** [FE-AGT-002](./FE-AGT-002.md)、[FE-ARCH-002](./FE-ARCH-002.md)、[FE-AGT-001](./FE-AGT-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
