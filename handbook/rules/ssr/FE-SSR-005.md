---
id: FE-SSR-005
titleZh: 区分请求内复用、共享缓存与浏览器保留的个性化页面
titleEn: Separate request reuse, shared caches and personal page state
summaryEn: Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.
level: 强制
chapter: '11'
domain: SSR
status: active
introducedIn: '1.0.0'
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
  - key: nextjs-app-server-client
    basis: Next.js 服务端/客户端边界与序列化载荷决定哪些数据进入浏览器与路由缓存，个性化载荷不得被共享层复用。
    boundary: 框架缓存的具体键与失效行为以所用版本文档为准，本条的逐层核查清单属凌霄版工程要求。
  - key: nuxt-4-data-fetching
    basis: Nuxt SSR payload 会随页面下发并在客户端复用，payload 中不得混入其他访问者的私有数据。
    boundary: 同上，逐层清单为凌霄版要求。
  - key: sveltekit-load-and-lib
    basis: SvelteKit load 返回值随页面序列化下发，客户端导航会复用已加载数据，身份切换时须失效重跑。
    boundary: 同上，逐层清单为凌霄版要求。
  - key: lx-engineering-policy
    basis: 个性化内容从共享输出中隔离，切换身份时清理旧视图和在途任务；逐层缓存核查清单（Vary、CDN 键、框架缓存、浏览器路由缓存）为凌霄版工程要求。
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
    - 双会话交错访问（先 A 后 B、再交换顺序）时，响应头、CDN/代理命中记录与 HTML 中是否出现对方专属标记？
    - 退出后换人登录、浏览器后退、放行退出前在途的旧响应时，旧身份标记是否仍不出现？
    - 每层缓存的键是否包含身份维度（或已声明 private/no-store），Vary 是否覆盖 Cookie/Authorization 等实际区分维度？
    - 框架数据缓存、预渲染输出与浏览器路由/预取缓存分别由什么机制失效，权限收回时是否已触发？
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

逐层核对，每层都要落到具体检查上，不能只写“逐层核对”：

- **HTTP 代理/CDN 层**：个性化响应声明 `Cache-Control: private` 或 `no-store`；个性化响应默认不进共享缓存；确需共享时，缓存键必须包含全部区分维度，且 `Vary` 覆盖实际参与区分的请求头（如 `Cookie`、`Authorization`、语言）——但靠 `Vary: Cookie` 隔离个性化响应命中率近乎为零、投毒面又大，只能算兜底，不能当常规方案；带 `Set-Cookie` 的响应不得被共享缓存存储复用。
- **框架数据缓存层**（如 Next.js fetch/Data Cache、Nuxt payload 与异步数据缓存、SvelteKit load 序列化结果）：缓存键或标签必须含身份/租户维度，或明确只缓存公开数据；请求内去重（同一请求合并重复读取）的键同样须含身份，不得跨请求复用去重结果。
- **预渲染/静态输出层**：禁止把私有查询纳入无身份隔离的静态输出；预渲染页面若含个性化片段，该片段必须改为请求时读取或客户端按身份拉取。
- **浏览器路由/预取缓存层**（如 Next.js Router Cache、客户端导航与预取结果）：退出、切换租户或权限收回时必须失效或清空，阻止在途回调恢复旧视图，后退不得展示上一身份的明细，必要时重新读取当前权限。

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
