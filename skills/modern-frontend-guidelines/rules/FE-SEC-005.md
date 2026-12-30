# FE-SEC-005 · Authorize file access and isolate previews

**执行摘要** 对文件接收、读取和预览分别设防。

> v1.0.1 · 【强制】 · Treat type hints as untrusted, check access on each read and isolate active content from the application origin.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 工单附件、文档预览和受限下载

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-005 原条款](../references/08-perf-security.md#fe-sec-005)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-005`。

## 验证方法

人工评审 · 仅人工评审

- 核对服务端校验清单：实际格式（魔数/解析解码）、大小与解压上限、恶意文件扫描与隔离、文件名路径穿越、随机存储键与 Web 根外存放
- 核对响应头与沙箱形态：服务端定 Content-Type、nosniff、原件 Content-Disposition、预览 CSP sandbox 与 iframe sandbox 属性、隔离源无应用 Cookie
- 检查原件/缩略图/预览分别重新授权，短期地址绑定主体/租户/版本/用途且可撤销，日志不记完整地址，对象 URL 按 FE-PERF-003 回收

**例外** 明确公开的静态资源可以按公开缓存策略读取。

**关联规则** [FE-API-007](./FE-API-007.md)、[FE-API-008](./FE-API-008.md)、[FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SEC-009](./FE-SEC-009.md)、[FE-PERF-003](./FE-PERF-003.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
