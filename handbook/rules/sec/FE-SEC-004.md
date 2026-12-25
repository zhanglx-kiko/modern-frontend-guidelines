---
id: FE-SEC-004
titleZh: 区分登录凭据、跨站写入防护与资源授权
titleEn: Separate session transport, CSRF and authorization
summaryEn: Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.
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
    - 使用 Cookie 会话的管理站点、跨源 API 和权限切换
sources:
  - key: owasp-csrf
    basis: 会话写入可采用服务端校验的同步令牌，SameSite 能提供额外防护。
    boundary: 令牌模式依赖会话契约，不要求所有认证方案使用同一机制。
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
    - manual
  coverage: manual-only
  coverageSummary: 必须核验服务端策略和实际数据，本仓页面测试不能证明会话安全。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核验登录切换、拒绝分支零业务副作用和 Cookie 属性，证据中去掉真实凭据。
exceptions:
  allowed: true
  summary: 无登录态的公开只读页无需生成会话令牌。
  conditions:
    - 显式授权头方案应按凭据来源评估跨站风险，仍须独立检查资源访问权限
  approvalAndVerification: 核验登录切换、拒绝分支零业务副作用和 Cookie 属性，证据中去掉真实凭据。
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

会话标识不要写入 `localStorage`。使用服务端会话 Cookie 时按部署设置 Secure、HttpOnly、合适的 SameSite 和最小作用范围。HttpOnly 限制脚本读取，浏览器仍可能携带 Cookie 请求。切换身份要清除旧权限、草稿与在途结果。

对自动附带凭据的写操作落实服务端跨站防护。按契约校验令牌或来源等信号，禁止用 GET 改状态。跨源携带凭据时精确允许受信源并显式允许凭据。CORS 控制响应共享，菜单显隐服务交互，服务端仍要逐次校验当前主体、动作与目标对象。

## 原因与典型错误后果

即使浏览器不给脚本读取响应，写入也可能生效。只有角色标记而没有对象级检查，会把同一角色的不同业务范围混在一起。

## 正例

```text
取消预约 R7
浏览器 → 同源 POST，携带会话和该会话的防伪令牌
服务端 → 校验会话、防伪令牌、R7 归属和当前可取消状态
缺少令牌或对象不在授权范围 → 拒绝，预约与通知均保持不变
```

## 反例

```text
登录后把会话标识和角色长期存入 localStorage
页面隐藏取消按钮 → 接口仅凭传入的角色执行取消
前端读不到跨域回执 → 直接判定取消未执行
```

## 例外与不适用条件

无登录态的公开只读页无需生成会话令牌。显式授权头方案应按凭据来源评估跨站风险，仍须独立检查资源访问权限。

## 检查方式与覆盖边界

在隔离服务对比合法写入、缺少防伪证明、超出对象权限三个用例，查业务记录和通知次数。另设跨源读取样本，单独记录浏览器读取结果。

必须核验服务端策略和实际数据，本仓页面测试不能证明会话安全。
