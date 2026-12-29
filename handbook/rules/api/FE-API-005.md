---
id: FE-API-005
titleZh: 区分认证失效与权限拒绝，阻止跨身份重放
titleEn: Distinguish authentication failures from denied access
summaryEn: Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 会话到期、并发刷新、账号或租户切换时的请求恢复
sources:
  - key: rfc-9110-http-semantics
    basis: RFC 9110 §15.5.2 至 §15.5.5 区分缺少有效认证、拒绝履行和资源未找到，403 可与凭据无关。
    boundary: 状态码不能单独推导令牌是否可刷新，也不能证明用户可申请某项权限。
  - key: lx-engineering-policy
    basis: 刷新任务、重放队列和可见数据按会话隔离，退出或切换主体即使旧代失效。
    boundary: 是否启用续期由身份系统决定，前端不得自行发明刷新协议。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需在隔离的身份服务上观察挑战、刷新次数及重放主体。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 刷新失败后排队请求是否全部结束等待？
    - 旧身份的响应能否覆盖新身份或将旧写入带给新用户？
exceptions:
  allowed: true
  summary: 公开匿名页、代理认证和其他认证协议按其契约处理。
  conditions:
    - 无需续期的体系可以直接引导重新登录。
  approvalAndVerification: 核对身份服务挑战与界面恢复流程，验证旧请求失效。
relatedRules:
  - FE-API-002
  - FE-ASYNC-001
  - FE-SEC-004
  - FE-UX-001
keywords:
  zh:
    - 登录失效
    - 会话过期
    - 权限拒绝
    - 并发刷新
    - 权限不足
    - '401'
    - '403'
    - 登录过期
    - 掉线
    - 被踢下线
    - 重新登录
    - 登录超时
    - 没有访问权限
    - 无权访问
    - 会话失效
  en:
    - session expiry
    - unauthorized
    - forbidden
    - token refresh
    - permission denied
---

## 正文规定

遇到 `401`，先按认证挑战与业务契约决定能否续期。允许续期时，同一会话的并发失败共享一次进行中的刷新，给刷新设置截止时间，刷新接口本身不得进入同一重试流程。失败时结束所有等待，集中引导登录。续期成功只对仍属原会话、契约允许且尚未重放的请求进行有界恢复。

`403` 表示服务端理解但拒绝履行。给出可行的返回路径或经确认的申请入口，禁止用相同凭据不停重试。例外：契约明确标识为 CSRF 令牌过期、step-up 重新认证等情形时，按契约走重新认证/刷新令牌流程，而不是当作最终拒绝；无明确标识时不得自行猜测。切换账号、角色范围或租户时立即撤销旧会话的显示和重放资格，刷新结果本身也要重新核对会话。敏感页面按安全策略撤下已无权展示的内容。

不得把网络断开、跨域阻断或隐藏资源存在性的 `404` 一律当作登录失效。写操作转 `FE-API-002` 核对结果，不能在换号后代替前一用户重发。

## 原因与典型错误后果

多次并发刷新会让单次有效的续期凭据相互冲突。最危险的情形是旧标签页排队保存，登录切换后队列用另一人的凭据继续写入。

## 正例

下例只做恢复分流。每次登录或切换授权范围都会创建新的会话对象。调用方在共享刷新完成和最终提交结果前再核对一次对象身份。

```ts
// canRenew 必须由 WWW-Authenticate 挑战与业务契约共同判定，不得只凭状态码猜测
// reauthRequired 只认契约明确标识（CSRF 令牌过期、step-up 重新认证），无标识不得猜测
// operation 区分读/写：写操作默认不自动重放，续期后按 FE-API-002 核对结果再决定
// replayed 约束所有恢复路径：已重放/已重新认证过再失败，不再续期，直接引导登录
function recovery(
  status: number,
  sameSession: boolean,
  canRenew: boolean,
  replayed: boolean,
  operation: 'read' | 'write',
  reauthRequired: boolean
) {
  if (!sameSession) return 'discard';
  if (status === 403) return reauthRequired && !replayed ? 'reauthenticate' : 'denied';
  if (status !== 401) return 'other';
  if (operation === 'write') return canRenew && !replayed ? 'renew-then-reconcile' : 'sign-in';
  return canRenew && !replayed ? 'join-refresh' : 'sign-in';
}
```

## 反例

```js
if (response.status === 401 || response.status === 403) {
  await refresh(); // 刷新失败也走这一拦截器
  return send(original); // 未核对写入意图、账号或重放次数
}
```

## 例外与不适用条件

统一登录跳转或不可续期会话可直接进入重新认证。在 HTTP 之外用业务错误码表达过期的旧接口，由适配层按明确文档映射，保留原状态供排查。

## 检查方式与覆盖边界

让两个读请求同时返回过期挑战，验证只产生一次刷新。依次让刷新失败、返回后再收 `401`、刷新中切换身份。核对无无限等待、退出后无旧数据、无跨用户写入。对照无重新认证标识的 `403` 时刷新次数为零，有契约标识时只走一次重新认证、失败不再循环。需在项目身份环境核验。
