---
id: FE-SEC-009
titleZh: 前端日志、错误上报与诊断输出严禁输出凭据原文
titleEn: Never emit credential material in frontend logs, error reports, or diagnostics
summaryEn: 'Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers.'
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - delivery
  languages:
    - typescript
    - javascript
  browserBaseline: '所有现代桌面与移动浏览器及随前端交付的 BFF/服务端路由'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 前端日志、全局错误拦截、埋点与排障导出脱敏
sources:
  - key: lx-engineering-policy
    basis: '凌霄版将“前端日志与遥测强制脱敏 Authorization/Cookie 等凭据，只记录允许的错误码、字段名与可公开追踪标识”确立为强制安全红线。'
    boundary: '本条覆盖随前端交付的浏览器面与 BFF/服务端路由日志面；纯后端服务自身的日志治理由后端规范管。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '日志脱敏无法靠静态选择器判定，靠安全评审与日志脱敏单元测试；用可识别的虚构标记填充查询参数和表单使请求失败，核对控制台、遥测载荷与导出报告中标记不出现在未授权位置。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数'
exceptions:
  allowed: false
  summary: '前端日志与遥测禁止输出认证凭据原文，不设业务豁免。'
  conditions:
    - '非豁免情形：只记录允许的错误码、字段名、来源位置、状态码摘要与可公开追踪标识，敏感请求头统一替换为 [REDACTED]'
  approvalAndVerification: '若发现真实凭据曾误入日志或遥测，必须立即移除并执行密钥轮换；通过检查抓包日志与遥测载荷确认未泄露认证头。'
relatedRules:
  - FE-SEC-002
  - FE-SEC-008
  - FE-SEC-003
  - FE-SEC-005
  - FE-SEC-007
keywords:
  zh:
    - 日志脱敏
    - 错误上报脱敏
    - Authorization脱敏
    - 凭据保护
    - 遥测边界
    - token打到日志
    - token打出来
    - 日志里有token
    - token原文
    - 打印token
    - 明文令牌
    - 上报令牌
    - 日志泄露
    - 日志明文
  en:
    - log redaction
    - telemetry redaction
    - authorization header
    - credential boundary
    - diagnostic output
---

## 正文规定

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码及其日志面；纯后端服务自身的日志治理不在本条范围，由后端规范管。

1. **前端日志、错误上报与诊断输出强制脱敏**：
   - 浏览器控制台日志、全局异常监控遥测、网络拦截器诊断日志及测试导出产物，**严禁输出或上报 `Authorization`、`Cookie`、`Set-Cookie`、`Proxy-Authorization`、私有 API Key、密码、一次性令牌原文及含凭据的完整 URL 查询串**；
   - 诊断输出仅保留脱敏后的字段名、来源位置或状态码摘要（例如将敏感请求头统一替换为 `'[REDACTED]'`）。真要保留请求头形状排障，走白名单：只有明确允许的头名保留原值，其余一律 `[REDACTED]`——黑名单迟早漏掉 `x-api-key`、`x-auth-token` 这类没列进去的凭据头。分面执行：浏览器面中 `Cookie`/`Set-Cookie` 本为禁读/禁写头，脱敏重点是 `Authorization`、API Key 与含凭据的 URL；服务端/BFF 日志面则须同时脱敏 `Cookie`、`Set-Cookie` 与上游凭据，不得把服务端日志原样转发到客户端遥测。

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

## 原因与典型错误后果

封装请求错误上报时直接把整个 `Request` / `headers` 对象序列化发往第三方监控平台，会导致大量线上用户的 `Authorization` Bearer 令牌与 `Cookie` 明文落盘在日志系统中；日志的访问面通常比生产数据库宽得多，一次日志泄露等于批量凭据泄露，且事后只能靠轮换补救。

## 正例

```ts
// 只记录允许的动作和状态码，不复制请求头、原始错误或响应体。
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}

// 需要保留请求头形状排障时走白名单：只有明确允许的头保留原值，其余一律 [REDACTED]。
// 黑名单迟早漏掉 x-api-key、x-auth-token 这类没列进去的凭据头，白名单不会。
const ALLOWED_HEADERS = new Set(['content-type', 'accept', 'cache-control']);
export function redactedHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, name) => {
    out[name] = ALLOWED_HEADERS.has(name.toLowerCase()) ? value : '[REDACTED]';
  });
  return out;
}
```

## 反例

```ts
export function reportOutboundFailure(requestHeaders: Headers): void {
  // 违规：直接将包含 Authorization / Cookie 的原始请求头输出到控制台或远端错误日志
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));
}
```

## 例外与不适用条件

- 前端日志与遥测禁止输出认证凭据原文**不设业务豁免**；若发现任何真实凭据曾误入日志、遥测或公开文档，必须立即移除并执行密钥轮换。
- 只记录错误码、字段名与可公开追踪标识不属于豁免，而是本条要求的正常形态。

## 检查方式与覆盖边界

用可识别的虚构标记填充查询参数和表单，使请求失败。核对控制台、遥测载荷与导出的错误报告，标记不应出现在未授权位置。测试样本不得取自真实用户。

- **人工评审边界（`manual-only`）**：日志脱敏查不到静态检查器，本仓也未内置针对任意业务仓库的秘密扫描器。
- **落地验收建议**：在业务仓库中应将客户端日志脱敏单元测试与 CI 秘密扫描纳入交付前检查。
