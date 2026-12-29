---
id: FE-SEC-003
titleZh: 把登录回跳和跳转参数限制在获准目标内
titleEn: Restrict return destinations
summaryEn: Map untrusted return keys to approved destinations and reauthorize the resolved resource.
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
    - 登录后回跳、通知深链、跨系统导航
sources:
  - key: owasp-redirects
    basis: 使用短标识映射受信目标能避免直接信任输入 URL。
    boundary: 客户端映射只约束界面入口，服务端重定向也要执行自己的校验。
  - key: whatwg-url
    basis: WHATWG URL 标准定义 URL 解析与规范化：以可信基址解析后，scheme、userinfo（username/password）、host、port 是校验依据，不得用字符串前缀猜测。
    boundary: 标准只定义解析与序列化；哪些 scheme/origin 放行、允许集如何登记与重构目标，仍是本条 LX 工程清单。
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
    - 核对允许集登记：协议、完整源（含端口）、路径模板、参数名与值域、fragment 策略逐项有登记，未登记即拒绝
    - 用绕过样本复测：协议相对地址、反斜杠、控制字符/空白、userinfo、非默认端口、双重编码、编码穿越、javascript:/data:、嵌套跳转参数与中间转发页均被拒绝且不进入历史
    - 确认解析后按通过字段重构目的地（不透传原始字符串），登录后按新身份重新鉴权，书签例外与登录回跳分开表述并显式显示站外目的地
exceptions:
  allowed: true
  summary: 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。
  conditions:
    - 身份协议的回调 URI 按已注册契约匹配，不能借用通用书签逻辑
  approvalAndVerification: 按正文清单逐项复测合法键、重复键、未登记键与编码绕过样本，记录拒绝类别（不记录完整目标地址）。
relatedRules:
  - FE-SEC-001
  - FE-SEC-002
  - FE-SEC-009
  - FE-API-005
keywords:
  zh:
    - 登录回跳
    - 开放重定向
    - 外链
    - 白名单
    - 外站地址
    - 被带走
  en:
    - return URL
    - open redirect
    - deep link
---

## 正文规定

优先传目的地标识，由接收方映射固定路由。必须接收 URL 时，按以下清单逐项判定，任一项不合规即回到站内安全入口（不透传、不进历史、不继续转发），禁止只比较域名片段、路径前缀或协议：

1. **允许集先登记**：协议（站内相对路径，或登记的 `https:`）、完整源（scheme+host+端口，含 IDN 的 punycode 形式）、路径模板、允许的参数名与值域、fragment 策略逐项登记；fragment 默认拒绝/丢弃，例外须登记具体形态（如站内锚点 `#section` 的允许模式），不得携带嵌套跳转目标；未登记的源、路径或参数即拒绝。
2. **解析与重构**：以可信基址 `new URL(input, trustedBase)` 解析后，只取通过校验的 `pathname` 与允许参数重新构造目的地：重构的 origin 取自允许集登记值（站内为当前源、跨源为登记的 `https:` 源），不得取自输入本身；禁止把原始字符串直接赋给 `location`/`href`；参数重复出现、缺失或多值与契约不符时拒绝。
3. **绕过形态一律拒绝**：协议相对地址（`//host/...`）、反斜杠（`\\host`、路径内单个反斜杠）、前导/内嵌控制字符与空白、`userinfo`（`https://expected@evil/`）、非默认或未登记端口、与登记源不一致的 IDN/同形异义主机、双重编码（如 `%252f`）与编码穿越（`%2e%2e%2f`）、`javascript:`/`data:` 等未登记协议、把回跳地址再嵌进参数的嵌套跳转（`returnTo` 内再带 `returnTo`/`next`/`url`）、以及不在允许集内的中间转发页（同源但会继续转发的路径同样拒绝）。
4. **授权与转发**：登录完成后按新身份重新鉴权目标资源；只带必要的业务标识，禁止把凭据、上一次查询的完整地址或任意嵌套跳转继续转发。拒绝时只记录拒绝类别，不把完整目标地址写入日志（见 FE-SEC-009）。

开放互联网书签与登录回跳分开处理：书签是用户自主选择并显式确认的站外地址，不得借书签逻辑放行登录回跳参数。

## 原因与典型错误后果

站外地址也可能使用 HTTPS。同源回跳也可能落到会继续转发的中间页，或者把用户带回前一账号的详情。

## 正例

```js
const destinations = new Map([
  ['orders', '/orders'],
  ['profile', '/account']
]);
/** @param {URLSearchParams} query @returns {string} 仅返回登记的站内路径 */
function returnPath(query) {
  const keys = query.getAll('returnTo');
  const key = keys.length === 1 ? keys[0] : undefined;
  return (key !== undefined && destinations.get(key)) || '/';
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

开放互联网书签允许用户自主选择站外地址，须与登录回跳分开表述、明确显示目的地并经用户显式确认，不得借书签逻辑放行回跳参数。身份协议的回调 URI 按已注册契约精确匹配，不能借用通用书签逻辑。

## 检查方式与覆盖边界

对照合法键、重复键、未登记键、身份已变的合法键，并逐项复测正文清单的绕过样本（协议相对、反斜杠、控制字符、userinfo、非默认端口、双重编码、编码穿越、未登记协议、嵌套跳转参数、中间转发页）。记录最终路径与拒绝类别，拒绝目标不得进入历史或继续转发，受限详情仍由服务端拒绝。

本仓不具备业务路由白名单，需在项目回调链上核验。
