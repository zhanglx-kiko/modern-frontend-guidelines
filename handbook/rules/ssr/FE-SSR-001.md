---
id: FE-SSR-001
titleZh: 严格隔离服务端请求上下文与模块可变状态并保证水合输出一致
titleEn: Isolate per-request server state from module globals and guarantee deterministic SSR hydration output
summaryEn: 'Never store per-request or per-user mutable state in shared server module globals, and keep initial SSR HTML deterministic so client hydration matches without mismatch warnings or cross-user data leaks.'
level: 强制
chapter: '11'
domain: SSR
status: active
introducedIn: '0.1.0'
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
    - Node.js 长生命周期进程与 Edge Worker 并发请求间的用户态隔离
sources:
  - key: sveltekit-state-management
    basis: 'SvelteKit 官方 State Management 指南明确警告 Node/边缘服务端进程在并发请求间共享模块内存，严禁在模块顶层保存用户态或请求态，应通过单次请求上下文传递隔离数据。'
    boundary: '跨元框架通用原则：虽然该文档出自 SvelteKit，但进程内模块作用域跨请求共享是 Node.js 与 Edge Worker 运行时的共通特性，同样适用于 Next.js、Nuxt 与自建 SSR。'
  - key: nextjs-app-server-client
    basis: 'Next.js App Router 文档说明 Client Component 的 props 会序列化进 RSC Payload。首次加载时 Payload 内嵌于 HTML，后续站内导航也可能单独取得这份数据。官方建议只传入客户端用到的字段。'
    boundary: '用于佐证通用渲染下服务端与客户端执行环境隔离原则；Next.js App Router 专属组件指令细则另见 FE-SSR-002。'
  - key: nuxt-4-data-fetching
    basis: 'Nuxt 4 数据获取文档说明通用渲染须依赖服务端序列化 Payload 保持服务端首屏与客户端首次水合数据一致，避免两端产出分叉。'
    boundary: '用于佐证 SSR Payload 与客户端首屏水合一致性的跨框架要求；Nuxt 专属组合式 API 规范另见 FE-SSR-003。'
  - key: lx-engineering-policy
    basis: '凌霄版将“零跨请求模块态串号”与“零非确定性首屏水合错配”列为所有 SSR/通用渲染工程的强制红线；随机数/日期导致水合错配的判定属凌霄版工程要求，框架来源只支撑序列化与 Payload 一致性。'
    boundary: '适用于所有具备服务端渲染与客户端水合环节的 Web 应用；纯 SPA（关闭 SSR）与纯静态无用户态离线生成站点按适用范围裁剪。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工代码评审、并发压测与真实浏览器水合核验；跨请求内存串号与时区/视口导致的水合错配无法仅靠单文件静态 linter 穷尽检测。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或无隔离缓存；公共缓存须逐项核对上限、TTL 与键不含用户维度'
    - '核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法'
    - '核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配'
    - '核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告，且并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰'
exceptions:
  allowed: true
  summary: '允许在服务端模块顶层缓存与用户完全无关的只读静态配置或带显式上限与 TTL 的公共无用户态缓存；禁止任何形式的用户态或请求态共享可变全局变量。'
  conditions:
    - '与所有用户完全一致的只读常量（如编译期静态词典、固定只读正则、公共连接池实例）允许驻留在模块顶层'
    - '公共无用户态缓存仅当同时满足三项才允许：有显式条目上限、有 TTL 过期、缓存键不含任何用户/租户/权限维度；任一不满足即按无隔离缓存禁止'
    - '确实依赖浏览器环境才能确定的视觉增强（如本机相对时间、本地存储主题、实时视口宽度）须在服务端输出确定性占位，待客户端挂载完成（effect/onMounted）后再渐进更新'
  approvalAndVerification: '任何服务端进程内公共缓存均须经安全与架构评审确认零用户维度数据混入，并通过并发多账号集成测试与真实浏览器无水合告警检查验证。'
relatedRules:
  - FE-SSR-002
  - FE-SSR-003
  - FE-SSR-004
  - FE-SEC-002
keywords:
  zh:
    - SSR请求隔离
    - 禁止模块级用户态
    - 水合一致性
    - Hydration Mismatch
    - 确定性渲染
    - 跨用户串号防护
  en:
    - ssr request isolation
    - server module global state
    - hydration mismatch
    - deterministic rendering
    - cross-user data leak
    - universal rendering
---

## 正文规定

1. **严禁在服务端模块顶层存放请求级或用户级可变状态**：
   - 在 Node.js 进程或复用 Isolate 的边缘运行时（Edge Worker）中，ES 模块顶层变量在同一实例处理的多个并发 HTTP 请求间共享；
   - **严禁**将当前登录用户、会话 Token、请求头、租户 ID、表单上下文或共享单例 Store 写入模块级 `let` 变量或全局对象；
   - 任何随请求或用户变化的状态**必须**通过每请求新建的隔离实例（工厂函数、元框架请求级 `load`/上下文、或受控 `AsyncLocalStorage`，仅在运行时支持 `node:async_hooks` 时可用，边缘运行时未必支持，须先确认）传递，并在请求结束时随作用域自动释放。
2. **保证 SSR 首屏 HTML 与客户端首次水合（Hydration）渲染输出完全一致**：
   - **禁止**在首屏同步渲染逻辑中直接依赖非确定性表达式，包括 `Math.random()`、`Date.now()`、未传入固定 `locale` 与 `timeZone` 的 `toLocaleString()` / `toLocaleDateString()`；
   - **禁止**在首屏同步渲染分支中依据 `typeof window !== 'undefined'`、`window.innerWidth`、`navigator.language` 或 `localStorage` 输出与服务端不一致的标签结构、文本内容或属性。
3. **浏览器专属能力采用“确定性首帧 + 挂载后渐进增强”**：
   - 必须依赖浏览器 API 计算的内容（如客户端本地时区相对时间、本地存储偏好、实测元素尺寸），在服务端与客户端首次水合阶段必须渲染一致的确定性初始态（例如固定 UTC/透传时区、或中性占位态），待客户端水合与挂载完成后再在客户端副作用钩子中更新；
   - 若涉及主题等避免首屏闪烁的偏好，应通过服务端可读的 HTTP Cookie 透传并在服务端与客户端采用完全一致的初始值，而不是仅读 `localStorage`。
4. **检查交给浏览器的全部数据**。分别列出服务端执行查询所需的上下文、当前用户有权看到的字段和客户端实际需要的字段。后两者取交集后再组装视图数据。检查范围包括首屏 HTML、序列化的初始状态以及站内导航时取得的数据。前端裁剪不能替代服务端授权。

## 原因与典型错误后果

- **服务端跨用户数据泄露（P0 安全事故）**：请求 A 把用户 A 的资料写入模块级 `currentUser` 后进入 `await fetch(...)` 异步等待；此时并发到来的请求 B 将 `currentUser` 改写为用户 B；请求 A 恢复渲染后，页面竟把用户 B 的姓名、订单甚至私密凭证直接渲染进用户 A 的 HTML 响应中。
- **隐藏字段随数据一起下发**。页面只绘制显示名，但若把整条内部记录传给客户端，浏览器仍能读到未渲染的字段。只比对可见文本会漏掉这种泄露。
- **水合错配**。首帧文本或属性不同，可能触发框架告警、节点重建或内容闪动。是否恢复、重建哪些节点取决于框架与具体差异。

## 正例

```ts
export interface RequestSession {
  readonly requestId: string;
  readonly userId: string;
  readonly locale: string;
  readonly timeZone: string;
}

export interface RequestScopedStore {
  readonly session: RequestSession;
  readonly notices: readonly string[];
  addNotice: (message: string) => void;
}

// 合规一：通过工厂函数按次请求创建独立状态容器，绝不使用模块级共享可变单例
export function createRequestScopedStore(session: RequestSession): RequestScopedStore {
  const notices: string[] = [];
  return {
    session,
    notices,
    addNotice(message: string): void {
      notices.push(message);
    }
  };
}

// 合规二：服务端按请求格式化一次，把返回的文本随初始数据传给客户端供首帧直接复用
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

// 合规三：首屏返回确定性初始态，浏览器专属视口读取延迟到客户端挂载回调中执行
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
// 违规一：服务端模块顶层保存按用户/请求变化的可变状态，并发请求必然导致跨用户数据串号
let activeSessionUser: { id: string; email: string } | null = null;

export async function renderProfileUnsafe(
  userId: string,
  loadUser: (id: string) => Promise<{ id: string; email: string }>
): Promise<string> {
  activeSessionUser = await loadUser(userId);
  // 若此处还有后续异步步骤，并发请求 B 会覆盖 activeSessionUser
  await Promise.resolve();
  return `<p>当前用户：${activeSessionUser.email}</p>`;
}

// 违规二：首屏同步渲染依赖宿主本地时区、随机数与浏览器专属 API，必然引发 Hydration Mismatch
export function renderGreetingUnsafe(updatedAtIso: string): string {
  const randomNonce = Math.floor(Math.random() * 1000);
  const localTime = new Date(updatedAtIso).toLocaleString();
  const savedTheme =
    typeof window !== 'undefined' ? (window.localStorage.getItem('theme') ?? 'light') : 'light';
  return `<div data-theme="${savedTheme}" data-id="${randomNonce}">${localTime}</div>`;
}
```

## 例外与不适用条件

- **无用户态公共只读常量与受控连接池**：跨请求完全一致且不可变的只读配置表、编译好的静态元数据、或线程/请求安全的数据库连接池对象允许保存在模块顶层。
- **纯客户端渲染（CSR）页面**：明确关闭 SSR 的纯浏览器单页应用不涉及服务端并发请求共享与水合过程，但若未来升级为 SSR 仍须重构移除模块全局可变用户态。
- **局部显式客户端占位**：个别无法服务端渲染的第三方重交互组件（如 WebGL 画布、纯浏览器地图），应通过元框架官方的纯客户端边界包装并在服务端输出与首帧尺寸一致的占位容器，避免盲目在任意节点关闭水合告警掩盖真正错配。

## 检查方式与覆盖边界

- **双身份对照**。准备 A、B 两个隔离会话，各有唯一的可见标记和仅限服务端的虚构内部标记。先单独访问作对照，再在同一服务实例上交错两次读取，确认确实重叠。各自响应应含本人的可见标记，不含对方标记及任何内部标记。再走站内导航和返回，核对数据载荷、页面内容及关键操作。仅以演示身份验证的样板无法证明业务授权或上游缓存隔离。
- **当前校验状态（`manual-only`）**：本仓库在三个隔离 SSR 样板（`examples/react-next/`、`examples/vue-nuxt/`、`examples/svelte-kit/`）中通过 `scripts/verify-examples.mjs` 执行并发多身份 SSR HTML 隔离与 Chromium 水合验收；由于跨模块隐蔽状态共享无法由根仓通用静态 lint 自动判定，全仓基线覆盖度维持 `manual-only` 并辅以并发集成测试。
- **下游工程补充手段与覆盖边界**：下游 SSR 工程应在集成测试中并发发送多组不同身份 Cookie/Token 的 SSR 请求断言 HTML 输出彼此隔离，并在 Playwright 真实浏览器测试中监听 `page.on('console')` 与 `page.on('pageerror')` 断言零 Hydration Mismatch 告警（且切换不同系统时区测试）；静态 linter 无法发现隐蔽跨请求共享内存或时区差异导致的水合分叉，必须依靠并发测试与浏览器验收兜底。
