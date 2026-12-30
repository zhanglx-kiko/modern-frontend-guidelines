# FE-API-001 · Validate HTTP outcomes and runtime data contracts before consuming external responses

**执行摘要** 使用外部响应数据前验证 HTTP 结果及数据契约。

> v1.0.1 · 【强制】 · Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.

**适用** 宿主 browser/node/worker/universal；阶段 ssr/client-runtime/test；语言 typescript/javascript (ES2022+ / TypeScript 6.0 (strict))

**场景信号** Fetch API 与外部 JSON 接口响应消费；同源静态索引与按需详情 JSON 读取

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-API-001 原条款](../references/06-api-async.md#fe-api-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-API-001`。

## 执行要求摘录

先核对端点允许的 HTTP 状态、媒体类型和空体约定，再解析载荷、校验业务字段及其关系。把解析后的业务结果交给页面。`200` 可能携带业务拒绝，`202` 可能只表示任务已受理。清单为空、校验不通过、暂未完成和明确成功，必须有各自的判定依据。下载按 `FE-API-008` 处理。

## 验证方法

类型检查 + 单元测试 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 确认 fetch 封装通过显式 new Request(url, init) 阶段而非浏览器/Node 英文错误消息正则区分请求构造错误与传输拒绝
- 确认传入自定义 AbortSignal.abort(reason) 时原样保留 reason，不会误报为网络中断或非法请求
- 确认运行时解析器按 Unicode 码点（与 Ajv 8.20.0 minLength 一致，不用 String.length UTF-16 码元计数）拒绝正式 JSON Schema 判为无效的数据（含 minLength、additionalProperties: false 与嵌套字段），且未用 response.json() as DomainType 绕过校验

**例外** 对不返回 JSON 响应体的接口（如 204 No Content、205 Reset Content、HEAD、二进制流下载）按其实际内容类型与状态契约校验，不套用 JSON 解析流程。

**关联规则** [FE-TS-001](./FE-TS-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-UX-001](./FE-UX-001.md)、[FE-API-004](./FE-API-004.md)、[FE-API-005](./FE-API-005.md)、[FE-API-008](./FE-API-008.md)、[FE-API-002](./FE-API-002.md)、[FE-JS-001](./FE-JS-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
