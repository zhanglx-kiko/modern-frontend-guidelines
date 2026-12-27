# FE-SSR-001 · Isolate per-request server state from module globals and check the browser-bound data boundary

**执行摘要** 严格隔离服务端请求上下文与模块可变状态，并核查下发浏览器的数据边界。

> v1.0.0 · 【强制】 · Never store per-request or per-user mutable state in shared server module globals, and intersect authorized fields with client-needed fields before anything is sent to the browser.

**适用** 宿主 browser/node/worker/universal；阶段 ssr/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)

**场景信号** 通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与初始数据下发；Node.js 长生命周期进程与 Edge Worker 并发请求间的用户态隔离

## 正文规定

1. **严禁在服务端模块顶层存放请求级或用户级可变状态**：
   - 在 Node.js 进程或复用 Isolate 的边缘运行时（Edge Worker）中，ES 模块顶层变量在同一实例处理的多个并发 HTTP 请求间共享；
   - **严禁**将当前登录用户、会话 Token、请求头、租户 ID、表单上下文或共享单例 Store 写入模块级 `let` 变量或全局对象；
   - 任何随请求或用户变化的状态**必须**通过每请求新建的隔离实例（工厂函数、元框架请求级 `load`/上下文、或受控 `AsyncLocalStorage`，仅在运行时支持 `node:async_hooks` 时可用，边缘运行时未必支持，须先确认）传递，并在请求结束时随作用域自动释放。
2. **检查交给浏览器的全部数据**。分别列出服务端执行查询所需的上下文、当前用户有权看到的字段和客户端实际需要的字段。后两者取交集后再组装视图数据。检查范围包括首屏 HTML、序列化的初始状态以及站内导航时取得的数据。前端裁剪不能替代服务端授权。

首屏与首次水合的确定性一致见 `FE-SSR-008`，与本条分别检验：隔离对了不代表首帧确定，首帧确定也不代表没串号。

## 验证方法

人工评审 · 仅人工评审

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或无隔离缓存；公共缓存须逐项核对上限、TTL 与键不含用户维度
- 核对并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰，且下发载荷不含未授权或客户端不需要的字段

**例外** 允许在服务端模块顶层缓存与用户完全无关的只读静态配置或带显式上限与 TTL 的公共无用户态缓存；禁止任何形式的用户态或请求态共享可变全局变量。

**关联规则** [FE-SSR-002](./FE-SSR-002.md)、[FE-SSR-003](./FE-SSR-003.md)、[FE-SSR-004](./FE-SSR-004.md)、[FE-SEC-002](./FE-SEC-002.md)、[FE-SSR-008](./FE-SSR-008.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-001 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-001)，读到下一条规则前停止。
