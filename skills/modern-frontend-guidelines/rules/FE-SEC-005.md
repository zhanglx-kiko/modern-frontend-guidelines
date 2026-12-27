# FE-SEC-005 · Authorize file access and isolate previews

**执行摘要** 对文件接收、读取和预览分别设防。

> v0.1.0 · 【强制】 · Treat type hints as untrusted, check access on each read and isolate active content from the application origin.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 工单附件、文档预览和受限下载

## 正文规定

文件选择器中的 `accept`、扩展名、声明类型和大小提示用于尽早反馈。服务端还要校验上传权限、大小和实际格式，按风险隔离待检文件。不得把“已传输”显示为“可安全查看”。

读取原件、缩略图和预览都要核对主体、租户、版本与授权。对来源不明的 HTML、SVG 等活动内容优先使用可信转换后的静态结果；需要原件时采用受控下载或经过评审的隔离源和沙箱。禁止把原始文件写入同源页面或将长期可分享的访问地址记入日志。

## 验证方法

人工评审 · 仅人工评审

- 检查下载是否重新授权，短期访问地址的有效期与撤销能力是否符合业务约定。

**例外** 明确公开的静态资源可以按公开缓存策略读取。

**关联规则** [FE-API-007](./FE-API-007.md)、[FE-API-008](./FE-API-008.md)、[FE-SEC-001](./FE-SEC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-005 原条款](../references/08-perf-security.md#fe-sec-005)，读到下一条规则前停止。
