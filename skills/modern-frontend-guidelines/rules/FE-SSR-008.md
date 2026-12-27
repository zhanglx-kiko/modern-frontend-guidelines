# FE-SSR-008 · Keep SSR first paint and first client hydration output deterministically identical

**执行摘要** SSR 首屏与客户端首次水合输出必须确定性一致。

> v1.0.0 · 【强制】 · Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render.

**适用** 宿主 browser/node/worker/universal；阶段 ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)

**场景信号** 通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与客户端水合

## 正文规定

1. **保证 SSR 首屏 HTML 与客户端首次水合（Hydration）渲染输出完全一致**：
   - **禁止**在首屏同步渲染逻辑中直接依赖非确定性表达式，包括 `Math.random()`、`Date.now()`、未传入固定 `locale` 与 `timeZone` 的 `toLocaleString()` / `toLocaleDateString()`；
   - **禁止**在首屏同步渲染分支中依据 `typeof window !== 'undefined'`、`window.innerWidth`、`navigator.language` 或 `localStorage` 输出与服务端不一致的标签结构、文本内容或属性。
2. **浏览器专属能力采用“确定性首帧 + 挂载后渐进增强”**：
   - 必须依赖浏览器 API 计算的内容（如客户端本地时区相对时间、本地存储偏好、实测元素尺寸），在服务端与客户端首次水合阶段必须渲染一致的确定性初始态（例如固定 UTC/透传时区、或中性占位态），待客户端水合与挂载完成后再在客户端副作用钩子中更新；
   - 若涉及主题等避免首屏闪烁的偏好，应通过服务端可读的 HTTP Cookie 透传并在服务端与客户端采用完全一致的初始值，而不是仅读 `localStorage`。

服务端请求上下文隔离见 `FE-SSR-001`，与本条分别检验：隔离对了不代表首帧确定，首帧确定也不代表没串号。

## 验证方法

人工评审 · 仅人工评审

- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配
- 核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告

**例外** 浏览器专属能力允许在挂载后渐进增强，首帧必须确定性一致。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-002](./FE-SSR-002.md)、[FE-SSR-003](./FE-SSR-003.md)、[FE-SSR-004](./FE-SSR-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-008 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-008)，读到下一条规则前停止。
