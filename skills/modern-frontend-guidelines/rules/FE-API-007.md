# FE-API-007 · Track uploads through transfer, processing and availability

**执行摘要** 上传按文件跟踪，区分传输、处理与可用。

> v1.0.0 · 【强制】 · Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 html/javascript/typescript

**场景信号** 多附件编辑、同名重传、分片合并和异步扫描

## 正文规定

为每个待传文件分配本地项标识和当前尝试标识。展示排队、传输、服务端处理和可用状态。传输进度实现手段须写明：`fetch` 上传进度支持有限，需要真实进度时用 `XMLHttpRequest` 的 upload progress 或流式请求体（并探测支持）；不支持时降级为不确定进度指示，不得伪造百分比。失败分清可修正、可续传与需核实。禁止用文件名作为唯一键，也不能把读完本地文件或发送进度到达 100% 当成已可用。

- 对浏览器原生 `FormData` 直交 `fetch` 的请求，让浏览器生成包含边界的 `Content-Type`。复用 JSON 请求封装时检查它没有强制写入默认 JSON 请求头。
- 仅凭 `202` 或已收齐分片不能确认入库。保存任务号，按截止时间、退避和取消约定查询，直到取得匹配的文件标识与可用状态。提交业务表单时重新核对附件归属。
- 移除或重传只使对应尝试失效。中止本地等待后核实远端是否仍在处理，按协议取消任务或回收未关联文件。文件内容和授权检查见 `FE-SEC-005`。

## 验证方法

人工评审 · 仅人工评审

- 同名文件并行或取消重传时，旧响应是否串到新行？
- 业务保存是否只关联满足契约的文件标识？

**例外** 直传、流式和分片协议按服务端约定构造请求。

**关联规则** [FE-API-006](./FE-API-006.md)、[FE-API-002](./FE-API-002.md)、[FE-SEC-005](./FE-SEC-005.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-007 原条款](../references/06-api-async.md#fe-api-007)，读到下一条规则前停止。
