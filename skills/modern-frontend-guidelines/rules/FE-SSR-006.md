# FE-SSR-006 · Resolve Next.js page parameters before using a navigation target

**执行摘要** Next.js 页面按异步参数解析导航目标，加载期间保留退路。

> v1.0.1 · 【推荐】 · Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x；元框架 Next.js 16.x (App Router)

**场景信号** 从订单列表深链接进入某一页，或在同一路由切换筛选

## 正文规定

在 Next.js 16 App Router 服务端页面中，等待 `params` 和 `searchParams` 后再取值。明确单值、重复值、空串和越界时的处理。将解析后的目标同时用于查询、页码和选中状态，不能用路由参数代替资源授权。

慢路由可在相应段提供 `loading.tsx`：同段 `layout.tsx` 在 loading 边界之外、等待期间保持可见，嵌套段的 layout 在边界之内、会随等待被替换；把返回入口留在共享布局（边界外）才能在等待期间可用。等待新目标时不要把旧记录的操作按钮当作新记录的操作。针对失败提供重试或返回，和正常空结果分开处理。

## 验证方法

人工评审 · 仅人工评审

- 重复、空、非法和过大页码是否在直接访问和站内导航中使用同一策略？

**例外** 无需读取请求参数的静态页面无需人为制造等待。

**关联规则** [FE-SSR-002](./FE-SSR-002.md)、[FE-REACT-002](./FE-REACT-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-006 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-006)，读到下一条规则前停止。
