# FE-SSR-001 · Isolate per-request server state from module globals and guarantee deterministic SSR hydration output

**执行摘要** 严格隔离服务端请求上下文与模块可变状态并保证水合输出一致。

> v1.0.0 · 【强制】 · Never store per-request or per-user mutable state in shared server module globals, and keep initial SSR HTML deterministic so client hydration matches without mismatch warnings or cross-user data leaks.

**适用** 宿主 browser/node/worker/universal；阶段 ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)

**场景信号** 通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与客户端水合；Node.js 长生命周期进程与 Edge Worker 并发请求间的用户态隔离

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SSR-001 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SSR-001`。

## 验证方法

人工评审 · 仅人工评审

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或无隔离缓存；公共缓存须逐项核对上限、TTL 与键不含用户维度
- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配

**例外** 允许在服务端模块顶层缓存与用户完全无关的只读静态配置或带显式上限与 TTL 的公共无用户态缓存；禁止任何形式的用户态或请求态共享可变全局变量。

**关联规则** [FE-SSR-002](./FE-SSR-002.md)、[FE-SSR-003](./FE-SSR-003.md)、[FE-SSR-004](./FE-SSR-004.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
