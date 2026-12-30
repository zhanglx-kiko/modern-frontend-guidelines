---
id: FE-SEC-002
titleZh: 严禁在前端产物与公开环境变量中内嵌密钥，私有凭据只留服务端
titleEn: Never embed secrets in frontend bundles or public env vars; keep private credentials server-side
summaryEn: 'Treat frontend build artifacts and public environment variables (such as VITE_*, NEXT_PUBLIC_*, NUXT_PUBLIC_*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes.'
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
sources:
  - key: nuxt-runtime-config
    basis: Nuxt 4 的 public 运行时配置对客户端可见，NUXT_PUBLIC_* 可在服务端运行时覆盖已声明值并随页面载荷公开，预渲染静态文件则在生成时固化。
    boundary: 是否公开取决于最终下发范围；预渲染后客户端收到的公开值不能随静态文件部署环境自动改变。
  - key: lx-engineering-policy
    basis: '凌霄版将“前端构建产物与公开环境变量均视为公开只读、私有密钥严禁进入客户端、缺配置明确报错不硬编码兜底”确立为强制安全红线。'
    boundary: '属于跨框架与跨构建链的前端安全治理强制条款；仓库级秘密扫描工具、密钥轮换机制与后端秘密托管由项目安全基础设施配套实施。'
  - key: vite-env
    basis: Vite 以 VITE_ 前缀向客户端暴露环境变量，构建时替换进客户端源码，暴露即公开。
    boundary: 只支撑 Vite 前缀口径，其他框架前缀见各自来源。
  - key: nextjs-environment-variables
    basis: Next.js 以 NEXT_PUBLIC_ 前缀把变量在 next build 时打包进浏览器产物，未带该前缀的变量只在服务端可用。
    boundary: 只支撑 Next.js 前缀口径，运行时服务端变量不得以此方式下发。
  - key: sveltekit-public-env
    basis: 'SvelteKit 3 用 @sveltejs/kit/env 的 defineEnvVars 显式声明变量，只有 public: true 的变量可通过 $app/env/public 读取；static: true 构建时内联，默认动态变量运行时读取。'
    boundary: '适用于锁定的 SvelteKit 3.x；$env/static/public 与 $env/dynamic/public 在 SvelteKit 3 已弃用、在 SvelteKit 4 移除，不得作为 SvelteKit 3 的推荐路径。公开变量仍不得包含秘密。'
  - key: whatwg-fetch-standard
    basis: '本条仅借 Fetch 说明浏览器侧构造并发送的请求头对客户端可见：任何发送自浏览器的静态密钥头均对客户端完全可见。'
    boundary: 'Fetch 标准不提供隐藏私有密钥的能力；登记表 section 其余锚点不构成本条依据。'
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器忽略大小写检查公开前缀 env 名中的 SECRET/PRIVATE/PASSWORD/PASSWD/TOKEN/API_KEY/ACCESS_KEY/CREDENTIAL/JWT 子串，APIKEY 与 ACCESSKEY 也会匹配；无法发现任意命名的密钥值或检查构建产物，仍须安全评审与 CI 秘密扫描。外链 rel 切片见 FE-SEC-008，日志脱敏见 FE-SEC-009。'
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
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-sec-002-public-env.tsx
    - fixtures/lint/violations/fe-sec-002-env-secret.tsx
  tests:
    - scripts/verify-fixtures.mjs
    - tests/unit/doc-examples.test.ts
  manualReviewPoints:
    - '核查 .env 模板、构建配置与客户端源码中带公开前缀（如 VITE_、NEXT_PUBLIC_、NUXT_PUBLIC_、PUBLIC_）的变量是否仅含非敏感公开配置，确认私有密钥严格留存服务端且未内联进浏览器包体'
    - '核查依赖私有密钥或高权限令牌的第三方 API 调用是否已收敛至受控后端或服务端路由（BFF），浏览器仅调用经认证鉴权的自有接口'
exceptions:
  allowed: true
  summary: '私有密钥禁止进入前端产物不允许豁免；仅明确设计为公开分发的前端站点标识存在适用界定说明。'
  conditions:
    - '第三方厂商明确界定为可公开嵌入客户端的非私密发布标识（如配合域名白名单与服务端独立校验的公开站点 Key 或匿名埋点测量 ID），须在配置文档注明其公开属性与服务端校验边界'
  approvalAndVerification: '涉及公开客户端标识时，须在安全评审记录中写明权限边界，并通过检查打包产物确认未泄露任何私有凭据。'
relatedRules:
  - FE-SEC-003
  - FE-SEC-004
  - FE-SEC-001
  - FE-SEC-005
  - FE-SEC-008
  - FE-SEC-009
  - FE-SSR-001
  - FE-SSR-002
  - FE-ENG-002
  - FE-SEC-006
keywords:
  zh:
    - 前端密钥安全
    - 公开环境变量
    - 构建产物边界
    - 环境变量边界
    - 凭据保护
    - 前端安全
  en:
    - frontend secrets
    - public env vars
    - bundle exposure
    - env variable boundary
    - credential boundary
    - frontend security
---

## 正文规定

本条的 Node 面只覆盖随前端交付的 BFF/服务端路由代码；纯后端服务自身的密钥托管不在本条范围，由后端规范管，不要把本条读成“服务端代码不许持有密钥”。外链新窗口边界见 `FE-SEC-008`，日志脱敏见 `FE-SEC-009`。

1. **前端构建产物与公开环境变量均视为公开只读**：
   - 所有下发至浏览器的 HTML、JavaScript、CSS、Source Map 及客户端可读配置均对任意终端用户透明，**严禁在前端源码或静态资源中硬编码或内联任何私有密钥、API Secret、签名私钥、数据库连接串或内部管理凭据**；
   - 构建工具与元框架向浏览器暴露的公开前缀环境变量（如 Vite `VITE_*`、Next.js `NEXT_PUBLIC_*`、Nuxt `NUXT_PUBLIC_*`、SvelteKit `PUBLIC_*`）**仅允许存放公开非敏感信息**（如站点标题、公开接口前缀、非敏感功能展示开关）。公开变量的下发时机按框架核对，别一概写成构建期内联：Vite `VITE_*` 和 Next.js `NEXT_PUBLIC_*` 在生产构建时替换进客户端资源；Nuxt 4 `runtimeConfig.public` 可在服务端运行时由 `NUXT_PUBLIC_*` 覆盖并随页面载荷公开，预渲染静态文件则在生成时固化；SvelteKit 3 用 `defineEnvVars` 声明 `public: true` 后从 `$app/env/public` 读取，`static: true` 构建时内联，默认动态变量运行时读取；**无论何时下发，只允许存放非敏感的公开配置**。
2. **私有凭据严格留存服务端**：
   - 凡需携带第三方私有密钥、OAuth Client Secret、支付签名密钥或内部服务令牌才能访问的能力，必须经由受控后端服务或元框架纯服务端路由（如 BFF / Server Route）代为调用，并在服务端完成用户身份认证与最小权限校验；
   - 服务端缺少必要配置时应明确报错失败，严禁在代码中写入硬编码默认凭据兜底；客户端读取公开配置缺失时同样显式报错，不默认回退到开发环境或占位值。

## 原因与典型错误后果

前端代码运行在不受开发者物理控制的终端浏览器中，任何写入打包产物或由浏览器直接发送的静态密钥，都只需打开浏览器开发者工具的 Network / Sources 面板即可完整提取。常见安全事故是开发者为图省事，把需要保密的第三方服务密钥写入 `.env` 中的 `VITE_*` 或 `NEXT_PUBLIC_*` 变量并直接从浏览器发起 `fetch` 请求，上线数分钟即被自动化爬虫扫走导致盗刷与数据泄露。

## 正例

这里只示范同源传输与公开配置读取。接口前缀来自受控部署，服务端按 `FE-SEC-004` 验证来源、会话和对象权限。调用方按 `FE-API-002` 处理防重、截止时间和结果未知。

```ts
// 1. 客户端仅读取明确公开的非敏感配置，通过同源 BFF 路由调用需要私有密钥的后端能力
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX;
if (!rawPrefix) throw new Error('VITE_PUBLIC_API_PREFIX 缺失');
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
```

```ts
// 2. 清晰隔离客户端公开配置：缺失必需配置时显式报错，绝不硬编码私钥或敏感默认值
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiBaseUrl ?? '');
  } catch {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  if (
    (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  // appEnv 同为必需配置：缺失时显式报错，不默认 development——生产构建漏配时静默标成开发环境比报错更危险
  const rawEnv = env.VITE_APP_ENV?.trim();
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Missing or unsupported VITE_APP_ENV value: ${rawEnv ?? '(missing)'}`);
  }
  // 返回规范化值且去掉尾斜杠（URL.href 会给无路径的 base 补 '/'），调用方拼 `${apiBaseUrl}/orders` 不会出现双斜杠
  return { apiBaseUrl: parsedUrl.href.replace(/\/$/, ''), appEnv: rawEnv };
}
```

## 反例

```ts
// 违规：将应仅留存服务端的私有凭据放入公开前端环境变量前缀，并在浏览器直发给第三方服务
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(payload: Record<string, unknown>) {
  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${exposedProviderSecret}`
    },
    body: JSON.stringify(payload)
  });
}
```

## 例外与不适用条件

- 私有密钥禁止进入客户端包体**不设业务豁免**；若发现任何真实凭据曾误入前端仓库、构建产物或公开文档，必须立即移除并执行密钥轮换。
- 第三方服务明确设计为公开嵌入浏览器的前端发布标识（如受来源域名白名单和服务端独立验签保护的公开站点标识）不属于私有密钥，但仍须在配置注释中显式标注其公开属性与权限边界。

## 检查方式与覆盖边界

- **静态检查切片（`static`，`partial`）**：选择器对公开前缀环境变量名做不区分大小写的子串匹配，拦截 `SECRET`、`PRIVATE`、`PASSWORD`、`PASSWD`、`TOKEN`、`API_KEY`、`ACCESS_KEY`、`CREDENTIAL` 和 `JWT`，也匹配 `APIKEY` 和 `ACCESSKEY`。正反例见 `fixtures/lint/`。
- **人工评审边界（`manual`）**：硬编码密钥本体（名字不带敏感词就漏）查不到，本仓也未内置针对任意业务仓库的秘密扫描器。站内 API 前缀校验须复测绕过样本：`/\host`、`//host`、含 tab/换行的前缀、`/api/../admin`、带查询串或 fragment 的前缀均应被拒绝。
- **落地验收建议**：在业务仓库中应将本地及 CI 秘密扫描（如 Gitleaks 等）与构建产物关键词排查（核查 `dist/` 中无私有配置键名或敏感值）纳入交付前检查，并结合 `FE-SSR-001`、`FE-SSR-002` 核查服务端向客户端序列化传参边界。
