# FE-SEC-004 · Separate session transport, CSRF and authorization

**执行摘要** 区分登录凭据、跨站写入防护与资源授权。

> v0.1.0 · 【强制】 · Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 使用 Cookie 会话的管理站点、跨源 API 和权限切换

## 正文规定

会话标识不要写入 `localStorage`。使用服务端会话 Cookie 时按部署设置 Secure、HttpOnly、合适的 SameSite 和最小作用范围。HttpOnly 限制脚本读取，浏览器仍可能携带 Cookie 请求。切换身份要清除旧权限、草稿与在途结果。

对自动附带凭据的写操作落实服务端跨站防护。按契约校验令牌或来源等信号，禁止用 GET 改状态。跨源携带凭据时精确允许受信源并显式允许凭据。CORS 控制响应共享，菜单显隐服务交互，服务端仍要逐次校验当前主体、动作与目标对象。

## 验证方法

人工评审 · 仅人工评审

- 核验登录切换、拒绝分支零业务副作用和 Cookie 属性，证据中去掉真实凭据。

**例外** 无登录态的公开只读页无需生成会话令牌。

**关联规则** [FE-API-005](./FE-API-005.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-004 原条款](../references/08-perf-security.md#fe-sec-004)，读到下一条规则前停止。
