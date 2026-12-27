---
id: FE-SSR-008
titleZh: SSR 首屏与客户端首次水合输出必须确定性一致
titleEn: Keep SSR first paint and first client hydration output deterministically identical
summaryEn: 'Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render.'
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
    - 通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与客户端水合
sources:
  - key: nuxt-4-data-fetching
    basis: 'Nuxt 4 数据获取文档说明通用渲染须依赖服务端序列化 Payload 保持服务端首屏与客户端首次水合数据一致，避免两端产出分叉。'
    boundary: '用于佐证 SSR Payload 与客户端首屏水合一致性的跨框架要求；Nuxt 专属组合式 API 规范另见 FE-SSR-003。'
  - key: lx-engineering-policy
    basis: '凌霄版将“零非确定性首屏水合错配”列为所有 SSR/通用渲染工程的强制红线；随机数/日期导致水合错配的判定属凌霄版工程要求，框架来源只支撑序列化与 Payload 一致性。'
    boundary: '适用于所有具备服务端渲染与客户端水合环节的 Web 应用；纯 SPA（关闭 SSR）与纯静态无用户态离线生成站点按适用范围裁剪。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '时区/视口导致的水合错配无法仅靠单文件静态 linter 穷尽检测，须靠真实浏览器水合核验与人工评审；本仓三个隔离 SSR 样板通过 scripts/verify-examples.mjs 执行 Chromium 水合验收。'
  checkers: []
  fixtures: []
  tests:
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法'
    - '核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配'
    - '核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告'
exceptions:
  allowed: true
  summary: '浏览器专属能力允许在挂载后渐进增强，首帧必须确定性一致。'
  conditions:
    - '确实依赖浏览器环境才能确定的视觉增强（如本机相对时间、本地存储主题、实时视口宽度）须在服务端输出确定性占位，待客户端挂载完成（effect/onMounted）后再渐进更新'
    - '个别无法服务端渲染的第三方重交互组件（如 WebGL 画布、纯浏览器地图），应通过元框架官方的纯客户端边界包装并在服务端输出与首帧尺寸一致的占位容器'
  approvalAndVerification: '通过真实浏览器无水合告警检查验证，并切换不同系统时区复测首帧一致性。'
relatedRules:
  - FE-SSR-001
  - FE-SSR-002
  - FE-SSR-003
  - FE-SSR-004
keywords:
  zh:
    - 水合一致性
    - Hydration Mismatch
    - 确定性渲染
    - 首屏确定性
    - 水合不一致
    - 水合错误
    - 水合报错
    - 渲染对不上
    - 首次渲染不一致
    - 首屏不匹配
    - 水合失败
  en:
    - hydration mismatch
    - deterministic rendering
    - ssr first paint
    - hydration consistency
---

## 正文规定

1. **保证 SSR 首屏 HTML 与客户端首次水合（Hydration）渲染输出完全一致**：
   - **禁止**在首屏同步渲染逻辑中直接依赖非确定性表达式，包括 `Math.random()`、`Date.now()`、未传入固定 `locale` 与 `timeZone` 的 `toLocaleString()` / `toLocaleDateString()`；
   - **禁止**在首屏同步渲染分支中依据 `typeof window !== 'undefined'`、`window.innerWidth`、`navigator.language` 或 `localStorage` 输出与服务端不一致的标签结构、文本内容或属性。
2. **浏览器专属能力采用“确定性首帧 + 挂载后渐进增强”**：
   - 必须依赖浏览器 API 计算的内容（如客户端本地时区相对时间、本地存储偏好、实测元素尺寸），在服务端与客户端首次水合阶段必须渲染一致的确定性初始态（例如固定 UTC/透传时区、或中性占位态），待客户端水合与挂载完成后再在客户端副作用钩子中更新；
   - 若涉及主题等避免首屏闪烁的偏好，应通过服务端可读的 HTTP Cookie 透传并在服务端与客户端采用完全一致的初始值，而不是仅读 `localStorage`。

服务端请求上下文隔离见 `FE-SSR-001`，与本条分别检验：隔离对了不代表首帧确定，首帧确定也不代表没串号。

## 原因与典型错误后果

- **水合错配**。首帧文本或属性不同，可能触发框架告警、节点重建或内容闪动。是否恢复、重建哪些节点取决于框架与具体差异；错配还会掩盖真实的服务端/客户端数据分叉，让排障者分不清是时区问题还是数据问题。

## 正例

```ts
// 合规一：服务端按请求格式化一次，把返回的文本随初始数据传给客户端供首帧直接复用
export function formatInitialDate(isoTimestamp: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone
  }).format(new Date(isoTimestamp));
}

// 合规二：首屏返回确定性初始态，浏览器专属视口读取延迟到客户端挂载回调中执行
export function resolveInitialViewportLabel(): string {
  return 'standard';
}

export function readBrowserViewportLabelOnMount(): 'compact' | 'standard' {
  if (typeof window === 'undefined') {
    return 'standard';
  }
  return window.innerWidth < 768 ? 'compact' : 'standard';
}
```

## 反例

```ts
// 违规：首屏同步渲染依赖宿主本地时区、随机数与浏览器专属 API，必然引发 Hydration Mismatch
export function renderGreetingUnsafe(updatedAtIso: string): string {
  const randomNonce = Math.floor(Math.random() * 1000);
  const localTime = new Date(updatedAtIso).toLocaleString();
  const savedTheme =
    typeof window !== 'undefined' ? (window.localStorage.getItem('theme') ?? 'light') : 'light';
  return `<div data-theme="${savedTheme}" data-id="${randomNonce}">${localTime}</div>`;
}
```

## 例外与不适用条件

- **纯客户端渲染（CSR）页面**：明确关闭 SSR 的纯浏览器单页应用不涉及水合过程，但若未来升级为 SSR 仍须重构首帧确定性。
- **局部显式客户端占位**：个别无法服务端渲染的第三方重交互组件（如 WebGL 画布、纯浏览器地图），应通过元框架官方的纯客户端边界包装并在服务端输出与首帧尺寸一致的占位容器，避免盲目在任意节点关闭水合告警掩盖真正错配。

## 检查方式与覆盖边界

- **当前校验状态（`manual-only`）**：本仓库在三个隔离 SSR 样板（`examples/react-next/`、`examples/vue-nuxt/`、`examples/svelte-kit/`）中通过 `scripts/verify-examples.mjs` 执行 Chromium 水合验收；时区/视口导致的水合分叉无法由根仓通用静态 lint 自动判定。
- **下游工程补充手段与覆盖边界**：下游 SSR 工程应在 Playwright 真实浏览器测试中监听 `page.on('console')` 与 `page.on('pageerror')` 断言零 Hydration Mismatch 告警（且切换不同系统时区测试）。
