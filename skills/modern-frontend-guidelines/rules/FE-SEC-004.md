# FE-SEC-004 · Separate session transport, CSRF and authorization

**执行摘要** 区分登录凭据、跨站写入防护与资源授权。

> v1.0.0 · 【强制】 · Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 使用 Cookie 会话的管理站点、跨源 API 和权限切换

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SEC-004 原条款](../references/08-perf-security.md#fe-sec-004)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SEC-004`。

## 执行要求摘录

对自动附带凭据的写操作，CSRF 防护最低组合为：同步令牌（或等效的会话绑定令牌）由服务端签发、绑定当前会话、每个状态改变请求都校验，令牌不得经 GET 传递；`Origin`/`Referer` 与 Fetch Metadata（`Sec-Fetch-Site`）作为纵深信号校验，信号缺失或不符时对 Cookie 鉴权的写请求 fail closed（拒绝），除非令牌校验已通过且契约明示该信号可缺失的客户端范围。禁止用 GET 改状态。仅靠 SameSite、仅靠 CORS 或仅靠自定义请求头存在，都不算完成 CSRF 防护。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 逐项核对 Cookie 属性：Secure、HttpOnly、SameSite 取值判据、__Host- 前缀条件、Path/Domain 最小作用范围、过期与登录/提权轮换、注销服务端失效
- 核对 CSRF 最低组合：令牌绑定会话并在每个状态改变请求校验，Origin/Referer/Fetch Metadata 缺失或不符时对 Cookie 鉴权写请求 fail closed，GET 不改状态
- 核对 CORS：精确受信源、无通配符携凭据、Vary: Origin、预检不等于授权；拒绝分支零业务副作用，证据中去掉真实凭据

**例外** 无登录态的公开只读页无需生成会话令牌。

**关联规则** [FE-API-005](./FE-API-005.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
