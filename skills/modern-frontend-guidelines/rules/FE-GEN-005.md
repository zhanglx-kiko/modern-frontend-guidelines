# FE-GEN-005 · Stop when a required decision is missing

**执行摘要** 关键前置条件缺失时停止操作并区分原因。

> v1.0.1 · 【强制】 · Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 审批、删除和批量操作所需前置条件可能迟到或缺失

## 正文规定

决定能否删除、发布或扣减的必需数据缺失时，必须停止对应写入。区分尚未加载、加载失败、明确拒绝和允许，为可恢复状态提供重新获取入口。结论属于其他对象时单独算过期，别混进加载中或重试。禁止用 `?.`、宽松的否定条件或非空断言把未知当作成功。

操作入口再次核对当前对象与状态。权限来自已校验且与当前会话匹配的响应，服务端仍须检查请求本身。

## 验证方法

人工评审 · 仅人工评审

- 依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。

**例外** 非关键展示信息可以缺省。

**关联规则** [FE-GEN-001](./FE-GEN-001.md)、[FE-TS-002](./FE-TS-002.md)、[FE-API-001](./FE-API-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GEN-005 原条款](../references/01-foundations-html-css.md#fe-gen-005)，读到下一条规则前停止。
