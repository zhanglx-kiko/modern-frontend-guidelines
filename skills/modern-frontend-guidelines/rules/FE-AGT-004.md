# FE-AGT-004 · Trace controls to actual effects

**执行摘要** 逐个追踪真实动作、数据来源和完成凭据。

> v1.0.1 · 【强制】 · Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes.

**适用** 宿主 universal/browser/node；阶段 authoring/test/delivery；语言 any

**场景信号** 验收 AI 生成的后台页面、上传、导出、删除及保存操作

## 正文规定

与相邻条的分工：`FE-AGT-003` 管界面五态与死按钮，`FE-TEST-004` 管写入终态的测试验收，本条管交付时逐项核对操作承诺是否真有结果。先列这次承诺的操作、数据来源及完成条件。沿可见控件追到表单默认行为、委托处理器或框架动作，再到项目客户端、接口契约、结果分支与可见反馈。标记样本、缓存、实时数据及其切换条件。缺接口时不要用样本填平故障。

- 静态可证。完整路径只有本地成功提示、常量列表或硬编码文件名，且任务要求持久化或真实导出，可直接定位缺失环节。仅看按钮没有点击属性不能判死按钮。
- 运行核验。保存后重新读目标版本，删除后核对正确对象与邻项，上传查附件归属和可用状态，导出读实际文件核对筛选范围、表头和行值。补测业务拒绝与结果未知。
- 人工裁决。核对界面承诺的是发起、受理还是完成，确认样本标识是否足以避免用户误用。缺证时保留待核项。

## 验证方法

人工评审 · 仅人工评审

- 逐项比对操作承诺与实际终态
- 标出只能证明发起或受理、不能证明完成的分支

**例外** 纯客户端导出以实际文件内容为准，无需强造服务器任务。

**关联规则** [FE-AGT-003](./FE-AGT-003.md)、[FE-API-001](./FE-API-001.md)、[FE-API-002](./FE-API-002.md)、[FE-API-007](./FE-API-007.md)、[FE-API-008](./FE-API-008.md)、[FE-TEST-004](./FE-TEST-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-AGT-004 原条款](../references/10-testing-ai-gates.md#fe-agt-004)，读到下一条规则前停止。
