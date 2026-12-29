---
id: FE-SEC-004
titleZh: 区分登录凭据、跨站写入防护与资源授权
titleEn: Separate session transport, CSRF and authorization
summaryEn: Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.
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
    - client-runtime
    - ssr
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 使用 Cookie 会话的管理站点、跨源 API 和权限切换
sources:
  - key: owasp-csrf
    basis: 本条仅引用 SameSite Cookie 属性与同步令牌（Synchronizer Token）两部分：会话写入可采用服务端校验的同步令牌，SameSite 能提供额外防护。
    boundary: 令牌模式依赖会话契约，不要求所有认证方案使用同一机制。Origin/Fetch Metadata 与 CORS 细节为本条 LX 工程清单，不冒充 OWASP CORS 指南原文。
  - key: owasp-session-management
    basis: OWASP Session Management：会话 ID 须足够熵、无语义；Cookie 设 Secure、HttpOnly、显式 SameSite 与名称前缀绑定，登录等信任变化时轮换 ID，注销须服务端失效。
    boundary: SameSite 取值判据、Path/Domain 最小作用范围与过期上限是本条在该口径上的工程收紧；令牌模式与具体会话契约仍由项目定义。
  - key: owasp-storage
    basis: 同源脚本能读本地存储中的会话标识。
    boundary: 可读性与服务端授予权限是两件事。
  - key: whatwg-fetch-standard
    basis: 请求凭据模式和跨源响应共享是不同判断。
    boundary: 浏览器限制脚本读取响应，不能据此认定服务端没有收到写入。
  - key: lx-engineering-policy
    basis: 隔离用户态，禁止把按钮显隐或本地声明当成授权。
    boundary: 无登录态的公开只读页无需生成会话令牌。
verification:
  methods:
    - static
    - manual
  coverage: partial
  coverageSummary: '选择器仅检查直接 localStorage.setItem 调用的字符串字面量键名是否含 token/jwt/session，覆盖 JS/TS/TSX/Vue script 与夹具；动态键、window.localStorage.setItem、直接属性写入及不含这些敏感词的令牌存储未被检查。Cookie 属性、CSRF 与 CORS 策略必须核验服务端配置和实际数据，本仓页面测试不能证明会话安全。'
  checkers:
    - tool: ESLint
      ruleKey: no-restricted-syntax
      configRef: eslint.config.mjs
      optionsSummary: "'error' 选择器切片（直接 localStorage.setItem 的字符串字面量键名含 token/jwt/session；诊断消息带规则 ID）"
      severity: error
      requireTypeInfo: false
      targetScopes:
        - app-ts
        - unit-test-ts
        - node-js-scripts
        - react-tsx
        - vue-sfc
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
        - scripts/generate.mjs
        - examples/react-next/src/components/RuleChecklistClient.tsx
        - examples/vue-nuxt/app/app.vue
  fixtures:
    - fixtures/lint/compliant/fe-sec-004-token-storage.ts
    - fixtures/lint/violations/fe-sec-004-token-storage.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - 逐项核对 Cookie 属性：Secure、HttpOnly、SameSite 取值判据、__Host- 前缀条件、Path/Domain 最小作用范围、过期与登录/提权轮换、注销服务端失效
    - 核对 CSRF 最低组合：令牌绑定会话并在每个状态改变请求校验，Origin/Referer/Fetch Metadata 缺失或不符时对 Cookie 鉴权写请求 fail closed，GET 不改状态
    - '核对 CORS：精确受信源、无通配符携凭据、Vary: Origin、预检不等于授权；拒绝分支零业务副作用，证据中去掉真实凭据'
exceptions:
  allowed: true
  summary: 无登录态的公开只读页无需生成会话令牌。
  conditions:
    - 显式授权头方案须写明令牌存放（优先内存、短期有效，不长期存 localStorage）、XSS 暴露面与轮换/撤销，并仍独立检查资源访问权限；不得以此绕过对象授权
  approvalAndVerification: 按正文 Cookie/CSRF/CORS 清单逐项核验并复测拒绝分支零副作用，证据中去掉真实凭据。
relatedRules:
  - FE-API-005
  - FE-SEC-002
  - FE-SSR-001
keywords:
  zh:
    - 会话
    - 跨域
    - 权限
    - 本地存储
    - 跨站请求
  en:
    - CSRF
    - CORS
    - HttpOnly
    - session cookie
    - localStorage
---

## 正文规定

会话标识不要写入 `localStorage`。使用服务端会话 Cookie 时逐项满足以下判据，任一不满足即不合规：

- **属性**：`Secure` + `HttpOnly` 必设；`SameSite=Lax` 为默认，仅同站使用的高敏感会话用 `Strict`，确需跨站携带才用 `None` 且必须同时 `Secure` 并落实下方令牌校验；优先 `__Host-` 前缀（须 `Secure`、`Path=/`、不设 `Domain`）；不设 `Domain` 或只设最小必要域，禁止放宽到父域共享给子域；`Path` 取最小作用范围（用 `__Host-` 时为 `/`，靠路径隔离的取舍须记录）。
- **生命周期**：设空闲与绝对过期上限；登录、提权、切换身份时轮换会话标识并清除旧权限、草稿与在途结果；注销须服务端失效会话，不能只删客户端 Cookie。HttpOnly 只限制脚本读取，浏览器仍可能携带 Cookie 发起请求。

对自动附带凭据的写操作，CSRF 防护最低组合为：同步令牌（或等效的会话绑定令牌）由服务端签发、绑定当前会话、每个状态改变请求都校验，令牌不得经 GET 传递；`Origin`/`Referer` 与 Fetch Metadata（`Sec-Fetch-Site`）作为纵深信号校验，信号缺失或不符时对 Cookie 鉴权的写请求 fail closed（拒绝），除非令牌校验已通过且契约明示该信号可缺失的客户端范围。禁止用 GET 改状态。仅靠 SameSite、仅靠 CORS 或仅靠自定义请求头存在，都不算完成 CSRF 防护。

CORS 只控制响应共享：跨源携带凭据时精确列出受信源并显式 `Access-Control-Allow-Credentials: true`，禁止 `Access-Control-Allow-Origin: *` 与凭据并用，响应须带 `Vary: Origin`（及预检相关的 `Vary: Access-Control-Request-Headers/Method`），预检通过不等于已授权。菜单显隐只服务交互，服务端仍要逐次校验当前主体、动作与目标对象。

显式授权头方案为例外而非默认：须写明令牌存放位置（优先内存、短期有效，禁止长期存 `localStorage`）、XSS 一旦发生即可窃取/冒用的暴露面、轮换与撤销方式，并独立检查资源访问权限。

## 原因与典型错误后果

即使浏览器不给脚本读取响应，写入也可能生效。只有角色标记而没有对象级检查，会把同一角色的不同业务范围混在一起。

## 正例

```text
Set-Cookie: __Host-session=<opaque>; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=<空闲上限秒数>（虚构样例；绝对过期另在服务端判定）
取消预约 R7
浏览器 → 同源 POST，携带会话 Cookie 与绑定该会话的防伪令牌（请求头）
服务端 → 校验会话、令牌绑定、Origin/Sec-Fetch-Site、R7 归属和当前可取消状态
缺少/不匹配令牌、来源信号不符或对象不在授权范围 → 拒绝，预约与通知均保持不变
跨源读取 → 仅精确受信源 + Allow-Credentials + Vary: Origin，预检通过仍须逐次授权
```

## 反例

```text
登录后把会话标识和角色长期存入 localStorage
页面隐藏取消按钮 → 接口仅凭传入的角色执行取消
前端读不到跨域回执 → 直接判定取消未执行
```

## 例外与不适用条件

无登录态的公开只读页无需生成会话令牌。显式授权头方案须写明令牌存放（优先内存、短期有效，不长期存 `localStorage`）、XSS 暴露面与轮换/撤销，仍须独立检查资源访问权限。

## 检查方式与覆盖边界

在隔离服务对比合法写入、缺少防伪证明、超出对象权限三个用例，查业务记录和通知次数。另设跨源读取样本，单独记录浏览器读取结果。

选择器只静态检查直接 `localStorage.setItem(...)` 调用的字符串字面量首参数是否包含 `token`、`jwt` 或 `session`，正反例夹具在 `fixtures/lint/`。动态键、`window.localStorage.setItem`、直接属性写入以及不含这些字样的键名均查不到。必须核验服务端策略和实际数据，本仓页面测试不能证明会话安全。
