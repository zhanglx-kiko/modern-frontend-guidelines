# FE-API-005 · Distinguish authentication failures from denied access

**执行摘要** 区分认证失效与权限拒绝，阻止跨身份重放。

> v1.0.0 · 【强制】 · Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 typescript/javascript

**场景信号** 会话到期、并发刷新、账号或租户切换时的请求恢复

## 正文规定

遇到 `401`，先按认证挑战与业务契约决定能否续期。允许续期时，同一会话的并发失败共享一次进行中的刷新，给刷新设置截止时间，刷新接口本身不得进入同一重试流程。失败时结束所有等待，集中引导登录。续期成功只对仍属原会话、契约允许且尚未重放的请求进行有界恢复。

`403` 表示服务端理解但拒绝履行。给出可行的返回路径或经确认的申请入口，禁止用相同凭据不停重试。例外：契约明确标识为 CSRF 令牌过期、step-up 重新认证等情形时，按契约走重新认证/刷新令牌流程，而不是当作最终拒绝；无明确标识时不得自行猜测。切换账号、角色范围或租户时立即撤销旧会话的显示和重放资格，刷新结果本身也要重新核对会话。敏感页面按安全策略撤下已无权展示的内容。

不得把网络断开、跨域阻断或隐藏资源存在性的 `404` 一律当作登录失效。写操作转 `FE-API-002` 核对结果，不能在换号后代替前一用户重发。

## 验证方法

人工评审 · 仅人工评审

- 刷新失败后排队请求是否全部结束等待？
- 旧身份的响应能否覆盖新身份或将旧写入带给新用户？

**例外** 公开匿名页、代理认证和其他认证协议按其契约处理。

**关联规则** [FE-API-002](./FE-API-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-SEC-004](./FE-SEC-004.md)、[FE-UX-001](./FE-UX-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-API-005 原条款](../references/06-api-async.md#fe-api-005)，读到下一条规则前停止。
