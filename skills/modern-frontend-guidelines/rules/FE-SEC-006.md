# FE-SEC-006 · Bound third-party script privileges

**执行摘要** 为第三方脚本限定权限、数据和退出路径。

> v0.1.0 · 【推荐】 · Review vendor code, data flows and failure behavior before loading it in a privileged page.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 埋点、客服窗口、图表 CDN 与标签管理器

## 正文规定

先列脚本能读取的页面、存储和网络，核实是否可改为最小字段事件或受限框架。按授权策略延迟加载，拒绝或撤回时停止采集与转发。明确实际执行的下游脚本来源。

对可固定内容的外部资源评估版本锁定和 SRI，跨源资源同时核对 CORS。频繁变化的服务不能靠一个失效摘要维持安全，需检查变更通知、来源策略、隔离和停用方式。可选脚本拒载不得阻塞主流程。

## 验证方法

人工评审 · 仅人工评审

- 查明谁能改脚本、如何停用及停用后哪些步骤仍能完成。

**例外** 支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。

**关联规则** [FE-ENG-003](./FE-ENG-003.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-PERF-004](./FE-PERF-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-006 原条款](../references/08-perf-security.md#fe-sec-006)，读到下一条规则前停止。
