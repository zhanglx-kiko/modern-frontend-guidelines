# FE-SSR-005 · Separate request reuse, shared caches and personal page state

**执行摘要** 区分请求内复用、共享缓存与浏览器保留的个性化页面。

> v0.1.0 · 【强制】 · Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)

**场景信号** 同一路径根据访问者、租户、权限或地区返回不同的服务端页面和导航数据

## 正文规定

对每份响应先回答“下一位访问者能否直接读到这一份”。先在服务端按当前身份授权并裁剪字段。个性化 HTML、序列化数据和站内导航响应不得通过共享缓存发给其他访问者。相同请求内合并重复读取，不代表可将结果跨请求复用。

逐层核对框架的数据缓存、预渲染输出、HTTP 代理以及浏览器路由缓存。禁止把私有查询纳入无身份隔离的静态输出。退出、切换租户或权限收回时，废弃旧查询和预取结果，阻止在途回调恢复旧视图，必要时重新读取当前权限。

## 验证方法

人工评审 · 仅人工评审

- 同一路径在第二个会话访问时，首次 HTML、水合状态、预取和导航响应会分别命中哪份缓存？

**例外** 所有访问者看到完全相同的公开内容可以共享。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-007](./FE-SSR-007.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-005 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-005)，读到下一条规则前停止。
