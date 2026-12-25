---
id: FE-SEC-003
titleZh: 把登录回跳和跳转参数限制在获准目标内
titleEn: Restrict return destinations
summaryEn: Map untrusted return keys to approved destinations and reauthorize the resolved resource.
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: 0.1.0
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
    - 登录后回跳、通知深链、跨系统导航
sources:
  - key: owasp-redirects
    basis: 使用短标识映射受信目标能避免直接信任输入 URL。
    boundary: 客户端映射只约束界面入口，服务端重定向也要执行自己的校验。
  - key: lx-engineering-policy
    basis: 跳转目标与访问权限分别校验，限制转发参数。
    boundary: 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓不具备业务路由白名单，需在项目回调链上核验。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 审查每次跳转的解析基址、允许参数和目标授权结果。
exceptions:
  allowed: true
  summary: 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。
  conditions:
    - 身份协议的回调 URI 按已注册契约匹配，不能借用通用书签逻辑
  approvalAndVerification: 审查每次跳转的解析基址、允许参数和目标授权结果。
relatedRules:
  - FE-SEC-001
  - FE-SEC-002
  - FE-API-005
keywords:
  zh:
    - 登录回跳
    - 开放重定向
    - 外链
    - 白名单
  en:
    - return URL
    - open redirect
    - deep link
---

## 正文规定

优先传目的地标识，由接收方映射固定路由。必须接收 URL 时，基于可信基址解析，核对允许的协议、完整源、路径与参数，按通过的字段重新构造目的地。禁止只比较域名片段、路径前缀或协议。未知目标回到站内安全入口。

登录完成后按新身份重新鉴权。只带必要的业务标识，禁止把凭据、上一次查询的完整地址或任意嵌套跳转继续转发。

## 原因与典型错误后果

站外地址也可能使用 HTTPS。同源回跳也可能落到会继续转发的中间页，或者把用户带回前一账号的详情。

## 正例

```js
const destinations = new Map([
  ['orders', '/orders'],
  ['profile', '/account']
]);
function returnPath(query) {
  const keys = query.getAll('returnTo');
  return keys.length === 1 ? (destinations.get(keys[0]) ?? '/') : '/';
}
```

## 反例

```js
function returnPath(query) {
  const target = query.get('returnTo');
  return target?.startsWith('https:') ? target : '/';
}
```

## 例外与不适用条件

开放互联网书签允许用户自主选择站外地址，需明确显示目的地。身份协议的回调 URI 按已注册契约匹配，不能借用通用书签逻辑。

## 检查方式与覆盖边界

对照合法键、重复键、未登记键和身份已变的合法键。记录最终路径，拒绝目标不得进入历史或继续转发，受限详情仍由服务端拒绝。

本仓不具备业务路由白名单，需在项目回调链上核验。
