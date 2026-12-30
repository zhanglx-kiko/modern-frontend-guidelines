# FE-SEC-006 · Bound third-party script privileges

**执行摘要** 为第三方脚本限定权限、数据和退出路径。

> v1.0.1 · 【推荐】 · Review vendor code, data flows and failure behavior before loading it in a privileged page.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 埋点、客服窗口、图表 CDN 与标签管理器

## 正文规定

先列脚本能读取的页面、存储和网络，核实是否可改为最小字段事件或受限框架。同页加载的第三方脚本与自有脚本同权限：可读 DOM、存储并以页面源发请求，「限定权限」不能靠约定实现，须靠隔离手段——优先最小字段事件转发，其次跨源 `iframe sandbox`（脚本确需运行时按需单给 `allow-scripts`，但不得与 `allow-same-origin` 同给：同源内容两者齐备时可自行移除沙箱）；权限策略（Permissions Policy）只能在 iframe 嵌入场景补充收窄强大功能（如摄像头、定位），收窄不了同页第三方脚本读 DOM、存储和发请求的能力，不得把它当作同页脚本的隔离手段。确需同页脚本时按同源代码同等评审。按授权策略延迟加载，拒绝或撤回时停止采集与转发。明确实际执行的下游脚本来源。

撤回授权后已加载脚本无法真正卸载：须停采、清队列与监听器、按厂商 API 删除/停用，无法确认停净时要求刷新页面后才算撤回生效，并记录残留处置。CSP `script-src`（含 nonce/严格动态）与 Trusted Types 作为纵深，限制可执行来源与危险接收点。

对可固定内容的外部资源评估版本锁定和 SRI，跨源资源同时核对 CORS。频繁变化的服务不能靠一个失效摘要维持安全，需检查变更通知、来源策略、隔离和停用方式。可选脚本拒载不得阻塞主流程。

## 验证方法

人工评审 · 仅人工评审

- 查明谁能改脚本、隔离形态（同页/跨源沙箱/最小字段转发）与 CSP script-src 配置
- 复测拒绝与撤回：停采、清队列与监听器、必要时刷新后才算撤回生效，授权带时效

**例外** 支付等必需服务不可用时应明确阻止依赖它的步骤，保留恢复入口。

**关联规则** [FE-ENG-003](./FE-ENG-003.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-PERF-004](./FE-PERF-004.md)、[FE-SEC-007](./FE-SEC-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-006 原条款](../references/08-perf-security.md#fe-sec-006)，读到下一条规则前停止。
