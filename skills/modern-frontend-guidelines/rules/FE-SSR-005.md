# FE-SSR-005 · Separate request reuse, shared caches and personal page state

**执行摘要** 区分请求内复用、共享缓存与浏览器保留的个性化页面。

> v1.0.1 · 【强制】 · Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)

**场景信号** 同一路径根据访问者、租户、权限或地区返回不同的服务端页面和导航数据

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SSR-005 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-005)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SSR-005`。

## 执行要求摘录

对每份响应先回答“下一位访问者能否直接读到这一份”。先在服务端按当前身份授权并裁剪字段。个性化 HTML、序列化数据和站内导航响应不得通过共享缓存发给其他访问者。相同请求内合并重复读取，不代表可将结果跨请求复用。

## 验证方法

人工评审 · 仅人工评审

- 同一路径在第二个会话访问时，首次 HTML、水合状态、预取和导航响应会分别命中哪份缓存？
- 双会话交错访问（先 A 后 B、再交换顺序）时，响应头、CDN/代理命中记录与 HTML 中是否出现对方专属标记？
- 退出后换人登录、浏览器后退、放行退出前在途的旧响应时，旧身份标记是否仍不出现？

**例外** 所有访问者看到完全相同的公开内容可以共享。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-007](./FE-SSR-007.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
