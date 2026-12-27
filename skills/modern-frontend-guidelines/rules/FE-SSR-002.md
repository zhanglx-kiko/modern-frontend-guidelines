# FE-SSR-002 · Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes

**执行摘要** Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点。

> v1.0.0 · 【强制】 · In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.

**适用** 宿主 browser/node/universal；阶段 authoring/build/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x；元框架 Next.js 16.x (App Router)

**场景信号** Next.js App Router（app/ 目录）的布局、页面与 Server/Client 组件边界拆分；Server Components 向 Client Components 跨网络边界传递裁剪后的序列化 Props

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SSR-002 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SSR-002`。

## 验证方法

人工评审 · 仅人工评审

- 核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS
- 核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component
- 核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数

**例外** 本规则仅适用于 Next.js App Router，不适用于 Pages Router；极少数整页为重型浏览器画布的路由允许以客户端叶容器承载主画布，但外层路由壳与元数据仍应留在服务端。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-008](./FE-SSR-008.md)、[FE-REACT-001](./FE-REACT-001.md)、[FE-SEC-002](./FE-SEC-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
