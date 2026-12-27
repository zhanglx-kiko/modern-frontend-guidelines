---
id: FE-SEC-002
titleZh: 严禁在前端产物与公开环境变量中内嵌密钥，并守住外部链接与日志脱敏边界
titleEn: Never embed secrets in frontend bundles or public env vars, and enforce external link and log redaction boundaries
summaryEn: 'Treat frontend build artifacts and public environment variables (such as VITE_*, NEXT_PUBLIC_*, NUXT_PUBLIC_*) as public read-only data, keep private secrets strictly server-side, protect external target="_blank" links with rel="noopener noreferrer", and redact Authorization/Cookie credentials from client logs.'
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
    - delivery
  languages:
    - typescript
    - javascript
    - html
  browserBaseline: '所有现代桌面与移动浏览器及前端构建与元框架工具链（Vite、Next.js、Nuxt、SvelteKit 等）'
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 前端公开环境变量前缀划分、第三方私有密钥隔离与服务端 BFF 转发
    - 外部链接新窗口打开（target="_blank"）与前端日志/错误遥测敏感头脱敏
sources:
  - key: html-noopener
    basis: HTML 区分新窗口 opener 和来源信息的传递。
    boundary: 显式同时设置两项属于本手册的外链策略。
  - key: nuxt-runtime-config
    basis: Nuxt 4 的 public 运行时配置对客户端可见。
    boundary: 是否公开取决于最终下发范围。
  - key: lx-engineering-policy
    basis: '凌霄版将“前端构建产物与公开环境变量均视为公开只读、私有密钥严禁进入客户端、新窗口外链显式标注 rel="noopener noreferrer"、前端日志与遥测强制脱敏 Authorization/Cookie 等凭据”确立为强制安全红线。'
    boundary: '属于跨框架与跨构建链的前端安全治理强制条款；仓库级秘密扫描工具、密钥轮换机制与后端秘密托管由项目安全基础设施配套实施。'
  - key: vite-env
    basis: Vite 以 VITE_ 前缀向客户端暴露环境变量，暴露即公开。
    boundary: 只支撑 Vite 前缀口径，其他框架前缀见各自来源。
  - key: nextjs-environment-variables
    basis: Next.js 以 NEXT_PUBLIC_ 前缀把变量打包进浏览器产物。
    boundary: 只支撑 Next.js 前缀口径，运行时服务端变量不得以此方式下发。
  - key: sveltekit-public-env
    basis: SvelteKit 的 PUBLIC_ 变量为公开变量，可进入客户端。
    boundary: 只支撑 SvelteKit 前缀口径，私有变量须走服务端模块。
  - key: whatwg-fetch-standard
    basis: '本条仅借 Fetch 说明浏览器侧构造并发送的请求头对客户端可见：任何发送自浏览器的静态密钥头均对客户端完全可见。'
    boundary: 'Fetch 标准不提供隐藏私有密钥的能力；登记表 section 其余锚点不构成本条依据。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器查公开前缀 env 名带 SECRET/PRIVATE/PASSWORD/TOKEN、以及 target="_blank" 缺 noopener/noreferrer（缺哪个报哪个）；硬编码密钥本体（名字不带敏感词就漏）、日志脱敏、构建产物排查查不到，仍靠安全评审与 CI 秘密扫描。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（诊断消息带规则 ID；带 spread 的元素放行）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - node-js-scripts
        - react-tsx
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
  fixtures:
    - fixtures/lint/compliant/fe-sec-002-public-env-and-blank.tsx
    - fixtures/lint/violations/fe-sec-002-env-and-blank.tsx
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体'
    - '核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口'
    - '核查所有使用 target="_blank" 打开外部站点的链接及 window.open 外链调用是否显式配置 rel="noopener noreferrer"（或 noopener,noreferrer 特性参数）'
    - '核查客户端日志工具、全局错误拦截、埋点与排障导出是否统一剔除或脱敏 Authorization、Cookie、Set-Cookie、API Key 及敏感查询参数，且缺少配置时明确报错而非回退硬编码默认值'
exceptions:
  allowed: true
  summary: '私有密钥禁止进入前端产物及前端日志脱敏红线不允许豁免；仅明确设计为公开分发的前端站点标识或受控同源协作弹窗存在适用界定说明。'
  conditions:
    - '第三方厂商明确界定为可公开嵌入客户端的非私密发布标识（如配合域名白名单与服务端独立校验的公开站点 Key 或匿名埋点测量 ID），须在配置文档注明其公开属性与服务端校验边界'
    - '确需通过 window.opener 建立双向通信的严格同源弹窗，经安全评审并实施严格 origin 校验后可按同源协作方案处理；跨站外部链接仍须保持 rel="noopener noreferrer"'
  approvalAndVerification: '涉及公开客户端标识或同源协作窗口时，须在安全评审记录中写明权限边界，并通过检查打包产物与抓包日志确认未泄露任何私有凭据或认证头。'
relatedRules:
  - FE-SEC-003
  - FE-SEC-004
  - FE-SEC-001
  - FE-SEC-005
  - FE-SSR-001
  - FE-SSR-002
  - FE-ENG-002
  - FE-SEC-006
keywords:
  zh:
    - 前端密钥安全
    - 公开环境变量
    - 构建产物边界
    - noopener noreferrer
    - 日志脱敏
    - 凭据保护
    - 前端安全
  en:
    - frontend secrets
    - public env vars
    - bundle exposure
    - noopener noreferrer
    - log redaction
    - credential boundary
    - frontend security
---

## 正文规定

1. **前端构建产物与公开环境变量均视为公开只读**：
   - 所有下发至浏览器的 HTML、JavaScript、CSS、Source Map 及客户端可读配置均对任意终端用户透明，**严禁在前端源码或静态资源中硬编码或内联任何私有密钥、API Secret、签名私钥、数据库连接串或内部管理凭据**；
   - 构建工具与元框架向浏览器暴露的公开前缀环境变量（如 Vite `VITE_*`、Next.js `NEXT_PUBLIC_*`、Nuxt `NUXT_PUBLIC_*`、SvelteKit `PUBLIC_*`）可能在构建时被替换，也可能作为运行时公开配置随页面下发，**仅允许存放公开非敏感信息**（如站点标题、公开接口前缀、非敏感功能展示开关）。
2. **私有凭据严格留存服务端**：
   - 凡需携带第三方私有密钥、OAuth Client Secret、支付签名密钥或内部服务令牌才能访问的能力，必须经由受控后端服务或元框架纯服务端路由（如 BFF / Server Route）代为调用，并在服务端完成用户身份认证与最小权限校验；
   - 服务端缺少必要配置时应明确报错失败，严禁在代码中写入硬编码默认凭据兜底。
3. **守住外部链接新窗口边界**：
   - 现代 HTML 链接的 `_blank` 在通常情况下已有隐式 `noopener` 行为。为明确旧宿主策略并控制来源传递，本手册采用更严格的显式约定。
   - 所有使用 `target="_blank"` 打开外部站点的 `<a>` 链接，必须显式声明 `rel="noopener noreferrer"`；
   - 使用 `window.open(url, '_blank', 'noopener,noreferrer')` 打开外部地址时同样必须显式传入 `noopener,noreferrer`，既防止旧宿主环境下外站通过 `window.opener` 操纵来源页，也避免通过 `Referer` 泄露当前页面路径或查询参数中的潜在敏感信息。注意带 `noopener` 时 `window.open` 返回 `null`、调用方拿不到新窗口句柄，不得据此判断打开失败或再写 `opener` 协作逻辑。
4. **前端日志、错误上报与诊断输出强制脱敏**：
   - 浏览器控制台日志、全局异常监控遥测、网络拦截器诊断日志及测试导出产物，**严禁输出或上报 `Authorization`、`Cookie`、`Set-Cookie`、`Proxy-Authorization`、私有 API Key、密码、一次性令牌原文及含凭据的完整 URL 查询串**；
   - 诊断输出仅保留脱敏后的字段名、来源位置或状态码摘要（例如将敏感请求头统一替换为 `'[REDACTED]'`）。分面执行：浏览器面中 `Cookie`/`Set-Cookie` 本为禁读/禁写头，脱敏重点是 `Authorization`、API Key 与含凭据的 URL；服务端/BFF 日志面则须同时脱敏 `Cookie`、`Set-Cookie` 与上游凭据，不得把服务端日志原样转发到客户端遥测。

**故障证据也有数据边界。** 表单失败只记录允许的错误码、字段名和可公开的追踪标识。直接复制请求体、带签名的下载地址、整条异常或预览截图，可能把输入内容带入工单和持久日志。

## 原因与典型错误后果

前端代码运行在不受开发者物理控制的终端浏览器中，任何写入打包产物或由浏览器直接发送的静态密钥，都只需打开浏览器开发者工具的 Network / Sources 面板即可完整提取。常见安全事故包括：

- 开发者为图省事，把需要保密的第三方服务密钥写入 `.env` 中的 `VITE_*` 或 `NEXT_PUBLIC_*` 变量并直接从浏览器发起 `fetch` 请求，上线数分钟即被自动化爬虫扫走导致盗刷与数据泄露；
- 外部站点链接漏写 `rel="noopener noreferrer"`，导致来源页 URL 中可能附带的业务上下文经 `Referer` 外泄，或在旧嵌入式 WebView 中引发反向标签页劫持（reverse tabnabbing）；
- 封装请求错误上报时直接把整个 `Request` / `headers` 对象序列化发往第三方监控平台，导致大量线上用户的 `Authorization` Bearer 令牌与 `Cookie` 明文落盘在日志系统中。

## 正例

这里只示范同源传输与日志投影。接口前缀来自受控部署，服务端按 `FE-SEC-004` 验证来源、会话和对象权限。调用方按 `FE-API-002` 处理防重、截止时间和结果未知。

```ts
// 1. 客户端仅读取明确公开的非敏感配置，通过同源 BFF 路由调用需要私有密钥的后端能力
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX ?? '/api';
// 前缀只允许登记过的站内 API 基址：先按当前源解析再校验。反斜杠（/\host）、协议相对
// （//host）、内嵌 tab/换行等绕过形态解析后都会暴露为异源，路径穿越（/api/../admin）
// 解析后不再是登记基址，一律拒绝，避免 credentials:'same-origin' 预期被静默改变。
const REGISTERED_API_BASES = new Set(['/api']);
function normalizeApiBase(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw, location.origin);
  } catch {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  if (
    parsed.origin !== location.origin ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !REGISTERED_API_BASES.has(pathname)
  ) {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  return pathname;
}
const PUBLIC_API_PREFIX = normalizeApiBase(rawPrefix);

export async function createCheckoutSession(orderId: string): Promise<Response> {
  return fetch(`${PUBLIC_API_PREFIX}/checkout/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ orderId })
  });
}

// 2. 只记录允许的动作和状态码，不复制请求头、原始错误或响应体。
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}
```

```html
<!-- 3. 外部站点新窗口链接显式声明 rel="noopener noreferrer" -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

## 反例

```ts
// 违规一：将应仅留存服务端的私有凭据放入公开前端环境变量前缀，并在浏览器直发给第三方服务
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(
  requestHeaders: Headers,
  payload: Record<string, unknown>
): Promise<Response> {
  requestHeaders.set('Authorization', `Bearer ${exposedProviderSecret}`);

  // 违规二：直接将包含 Authorization / Cookie 的原始请求头输出到控制台或远端错误日志
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));

  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: requestHeaders,
    body: JSON.stringify(payload)
  });
}
```

```html
<!-- 违规三：外部新窗口链接未显式声明 rel="noopener noreferrer" -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

## 例外与不适用条件

- 私有密钥禁止进入客户端包体、以及前端日志与遥测禁止输出认证凭据原文均**不设业务豁免**；若发现任何真实凭据曾误入前端仓库、构建产物、日志或公开文档，必须立即移除并执行密钥轮换。
- 第三方服务明确设计为公开嵌入浏览器的前端发布标识（如受来源域名白名单和服务端独立验签保护的公开站点标识）不属于私有密钥，但仍须在配置注释中显式标注其公开属性与权限边界。
- 仅在明确需要 `window.opener` 双向通信且严格校验同源 `origin` 的站内弹窗场景下，可经安全评审豁免 `noopener`；所有跨站外部链接均不得省略 `rel="noopener noreferrer"`。

## 检查方式与覆盖边界

用可识别的虚构标记填充查询参数和表单，使请求失败。核对控制台、遥测载荷与导出的错误报告，标记不应出现在未授权位置。测试样本不得取自真实用户。

- **静态检查切片（`static`，`partial`）**：公开前缀 env 名带 `SECRET`/`PRIVATE`/`PASSWORD`/`TOKEN`、以及 `target="_blank"` 缺 `noopener`/`noreferrer`（缺哪个报哪个），由选择器拦截，正反例夹具在 `fixtures/lint/`。
- **人工评审边界（`manual`）**：硬编码密钥本体（名字不带敏感词就漏）、日志脱敏查不到，本仓也未内置针对任意业务仓库的秘密扫描器。站内 API 前缀校验须复测绕过样本：`/\host`、`//host`、含 tab/换行的前缀、`/api/../admin`、带查询串或 fragment 的前缀均应被拒绝。
- **落地验收建议**：在业务仓库中应将本地及 CI 秘密扫描（如 Gitleaks 等）、构建产物关键词排查（核查 `dist/` 中无私有配置键名或敏感值）与客户端日志脱敏单元测试纳入交付前检查，并结合 `FE-SSR-001`、`FE-SSR-002` 核查服务端向客户端序列化传参边界。
