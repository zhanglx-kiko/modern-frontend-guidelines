# FE-SEC-003 · Restrict return destinations

**执行摘要** 把登录回跳和跳转参数限制在获准目标内。

> v0.1.0 · 【强制】 · Map untrusted return keys to approved destinations and reauthorize the resolved resource.

**适用** 宿主 browser/node/universal；阶段 authoring/client-runtime/ssr/delivery；语言 any

**场景信号** 登录后回跳、通知深链、跨系统导航

## 正文规定

优先传目的地标识，由接收方映射固定路由。必须接收 URL 时，基于可信基址解析，核对允许的协议、完整源、路径与参数，按通过的字段重新构造目的地。禁止只比较域名片段、路径前缀或协议。未知目标回到站内安全入口。

登录完成后按新身份重新鉴权。只带必要的业务标识，禁止把凭据、上一次查询的完整地址或任意嵌套跳转继续转发。

## 验证方法

人工评审 · 仅人工评审

- 审查每次跳转的解析基址、允许参数和目标授权结果。

**例外** 开放互联网书签允许用户自主选择站外地址，需明确显示目的地。

**关联规则** [FE-SEC-001](./FE-SEC-001.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-API-005](./FE-API-005.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SEC-003 原条款](../references/08-perf-security.md#fe-sec-003)，读到下一条规则前停止。
