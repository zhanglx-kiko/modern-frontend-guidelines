---
id: FE-SSR-005
titleZh: 区分请求内复用、共享缓存与浏览器保留的个性化页面
titleEn: Separate request reuse, shared caches and personal page state
summaryEn: Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.
level: 强制
chapter: '11'
domain: SSR
status: active
introducedIn: 0.1.0
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 同一路径根据访问者、租户、权限或地区返回不同的服务端页面和导航数据
sources:
  - key: http-cache-directives
    basis: 不带参数的 private 禁止共享 HTTP 缓存存储，no-store 阻止缓存存储本次请求和响应，no-cache 要求重用前验证。
    boundary: HTTP 指令无法控制组件内存和任意应用层缓存，也不构成授权。
  - key: lx-engineering-policy
    basis: 个性化内容从共享输出中隔离，切换身份时清理旧视图和在途任务。
    boundary: 应用需要根据数据分类确认是否允许私有缓存。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 直接请求样板可核对演示身份，不能证明真实反向代理、边缘节点或浏览器返回路径已隔离。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 同一路径在第二个会话访问时，首次 HTML、水合状态、预取和导航响应会分别命中哪份缓存？
exceptions:
  allowed: true
  summary: 所有访问者看到完全相同的公开内容可以共享。
  conditions:
    - 公开输出不含私有字段、用户态片段或越权链接，语言等展示维度已正确区分。
  approvalAndVerification: 记录允许复用的数据、键、有效期和失效条件，交错访问验证隔离。
relatedRules:
  - FE-SSR-001
  - FE-SSR-007
  - FE-SEC-002
keywords:
  zh:
    - SSR缓存串号
    - 切换账号
    - 个性化页面
    - 私有缓存
    - 共享缓存
  en:
    - SSR cache isolation
    - cross-user data
    - private cache
    - no-store
    - account switch
---

## 正文规定

对每份响应先回答“下一位访问者能否直接读到这一份”。先在服务端按当前身份授权并裁剪字段。个性化 HTML、序列化数据和站内导航响应不得通过共享缓存发给其他访问者。相同请求内合并重复读取，不代表可将结果跨请求复用。

逐层核对框架的数据缓存、预渲染输出、HTTP 代理以及浏览器路由缓存。禁止把私有查询纳入无身份隔离的静态输出。退出、切换租户或权限收回时，废弃旧查询和预取结果，阻止在途回调恢复旧视图，必要时重新读取当前权限。

## 原因与典型错误后果

两次请求即使各用一个独立的服务端容器，上游缓存仍可能按相同路径返回首次渲染的正文。反过来，服务器每次都正确授权，浏览器也可能在返回上一页时展示此前留在内存里的明细。

## 正例

此处是由应用直接控制响应头的私有明细端点。调用方已鉴权，只传入允许显示的字段。设计规定不在 HTTP 缓存保留该响应。

```ts
function orderSummary(order: { id: string; status: string }): Response {
  return Response.json(
    { id: order.id, status: order.status },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
```

## 反例

相同的 `/me/orders` 由身份决定内容，却向共享缓存声明可公开复用。

```ts
return Response.json(myOrders, {
  headers: { 'Cache-Control': 'public, s-maxage=300' }
});
```

## 例外与不适用条件

只含公开字典或通用布局的输出可以按地区和版本复用。允许浏览器私有缓存时，单独评估 `private` 与重验证。`no-cache` 允许存储，复用前必须验证。新增 `no-store` 也不能替代对既有缓存和应用内存的清理。

## 检查方式与覆盖边界

用两份隔离的测试会话依次访问相同路径，先 A 后 B，再交换顺序。对照实际响应头、命中记录、HTML 和导航数据，不能出现另一人的专属标记。随后在同一浏览器退出、换人、后退，再放行旧响应，旧标记仍不得出现。真实代理和账号切换需在目标环境另验。
