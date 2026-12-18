<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 11 Next.js、Nuxt、SvelteKit 与 SSR 专项

> 本切片由《现代前端开发手册（凌霄版）v0.1.0》唯一事实源自动生成，可完全离线使用。本文件共收录 **4** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-SSR-001` | 【强制】 | 11 | 严格隔离服务端请求上下文与模块可变状态并保证水合输出一致 | 人工评审 |
| `FE-SSR-002` | 【强制】 | 11 | Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点 | 人工评审 |
| `FE-SSR-003` | 【强制】 | 11 | Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求 | 人工评审 |
| `FE-SSR-004` | 【强制】 | 11 | SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态 | 类型检查 + 浏览器测试 + 人工评审 |

## 第 11 章 Next.js、Nuxt、SvelteKit 与服务端渲染

### FE-SSR-001【强制】严格隔离服务端请求上下文与模块可变状态并保证水合输出一致

- **English**: Isolate per-request server state from module globals and guarantee deterministic SSR hydration output
- **Summary**: Never store per-request or per-user mutable state in shared server module globals, and keep initial SSR HTML deterministic so client hydration matches without mismatch warnings or cross-user data leaks.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；场景：通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与客户端水合；Node.js 长生命周期进程与 Edge Worker 并发请求间的用户态隔离
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-002`、`FE-SSR-003`、`FE-SSR-004`、`FE-SEC-002`

#### 正文规定

1. **严禁在服务端模块顶层存放请求级或用户级可变状态**：
   - 在 Node.js 进程或复用 Isolate 的边缘运行时（Edge Worker）中，ES 模块顶层变量在同一实例处理的多个并发 HTTP 请求间共享；
   - **严禁**将当前登录用户、会话 Token、请求头、租户 ID、表单上下文或共享单例 Store 写入模块级 `let` 变量或全局对象；
   - 任何随请求或用户变化的状态**必须**通过每请求新建的隔离实例（工厂函数、元框架请求级 `load`/上下文、或受控 `AsyncLocalStorage`）传递，并在请求结束时随作用域自动释放。
2. **保证 SSR 首屏 HTML 与客户端首次水合（Hydration）渲染输出完全一致**：
   - **禁止**在首屏同步渲染逻辑中直接依赖非确定性表达式，包括 `Math.random()`、`Date.now()`、未传入固定 `locale` 与 `timeZone` 的 `toLocaleString()` / `toLocaleDateString()`；
   - **禁止**在首屏同步渲染分支中依据 `typeof window !== 'undefined'`、`window.innerWidth`、`navigator.language` 或 `localStorage` 输出与服务端不一致的标签结构、文本内容或属性。
3. **浏览器专属能力采用“确定性首帧 + 挂载后渐进增强”**：
   - 必须依赖浏览器 API 计算的内容（如客户端本地时区相对时间、本地存储偏好、实测元素尺寸），在服务端与客户端首次水合阶段必须渲染一致的确定性初始态（例如固定 UTC/透传时区、或中性占位态），待客户端水合与挂载完成后再在客户端副作用钩子中更新；
   - 若涉及主题等避免首屏闪烁的偏好，应通过服务端可读的 HTTP Cookie 透传并在服务端与客户端采用完全一致的初始值，而不是仅读 `localStorage`。
4. **检查交给浏览器的全部数据**。分别列出服务端执行查询所需的上下文、当前用户有权看到的字段和客户端实际需要的字段。后两者取交集后再组装视图数据。检查范围包括首屏 HTML、序列化的初始状态以及站内导航时取得的数据。前端裁剪不能替代服务端授权。

#### 正例

```ts
export interface RequestSession {
  readonly requestId: string;
  readonly userId: string;
  readonly locale: string;
  readonly timeZone: string;
}

export interface RequestScopedStore {
  readonly session: RequestSession;
  readonly notices: string[];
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

#### 反例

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

#### 例外与检查边界

- **无用户态公共只读常量与受控连接池**：跨请求完全一致且不可变的只读配置表、编译好的静态元数据、或线程/请求安全的数据库连接池对象允许保存在模块顶层。
- **纯客户端渲染（CSR）页面**：明确关闭 SSR 的纯浏览器单页应用不涉及服务端并发请求共享与水合过程，但若未来升级为 SSR 仍须重构移除模块全局可变用户态。
- **局部显式客户端占位**：个别无法服务端渲染的第三方重交互组件（如 WebGL 画布、纯浏览器地图），应通过元框架官方的纯客户端边界包装并在服务端输出与首帧尺寸一致的占位容器，避免盲目在任意节点关闭水合告警掩盖真正错配。

- **双身份对照**。准备 A、B 两个隔离会话，各有唯一的可见标记和仅限服务端的虚构内部标记。先单独访问作对照，再在同一服务实例上交错两次读取，确认确实重叠。各自响应应含本人的可见标记，不含对方标记及任何内部标记。再走站内导航和返回，核对数据载荷、页面内容及关键操作。仅以演示身份验证的样板无法证明业务授权或上游缓存隔离。
- **当前校验状态（`manual-only`）**：本仓库在三个隔离 SSR 样板（`examples/react-next/`、`examples/vue-nuxt/`、`examples/svelte-kit/`）中通过 `scripts/verify-examples.mjs` 执行并发多身份 SSR HTML 隔离与 Chromium 水合验收；由于跨模块隐蔽状态共享无法由根仓通用静态 lint 自动判定，全仓基线覆盖度维持 `manual-only` 并辅以并发集成测试。
- **下游工程补充手段与覆盖边界**：下游 SSR 工程应在集成测试中并发发送多组不同身份 Cookie/Token 的 SSR 请求断言 HTML 输出彼此隔离，并在 Playwright 真实浏览器测试中监听 `page.on('console')` 与 `page.on('pageerror')` 断言零 Hydration Mismatch 告警（且切换不同系统时区测试）；静态 linter 无法发现隐蔽跨请求共享内存或时区差异导致的水合分叉，必须依靠并发测试与浏览器验收兜底。

#### 人工评审要点

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或按用户键入的无隔离缓存
- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配
- 核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告，且并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰

---

### FE-SSR-002【强制】Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点

- **English**: Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes
- **Summary**: In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；元框架：Next.js 16.x (App Router)；场景：Next.js App Router（app/ 目录）的布局、页面与 Server/Client 组件边界拆分；Server Components 向 Client Components 跨网络边界传递裁剪后的序列化 Props
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-001`、`FE-REACT-001`、`FE-SEC-002`

#### 正文规定

1. **严格区分 App Router 与 Pages Router 适用范围**：本规则**仅适用于 Next.js App Router（`app/` 目录）**；Next.js Pages Router（`pages/` 目录）不存在 React Server Components 与 `'use client'` 指令边界，不得将本条机械套用到 Pages Router。
2. **默认保持 Server Components，将 `'use client'` 下沉至最小交互叶节点**：
   - App Router 中的 `layout.tsx`、`page.tsx` 及不依赖浏览器状态/事件监听的展示型组件，**必须**默认作为 Server Components，不向浏览器下发组件自身逻辑与纯服务端依赖；
   - 仅当组件确实需要使用 `useState`/`useEffect`/浏览器 DOM 事件或浏览器专属 API 时，才在最小粒度的交互叶组件文件首行声明 `'use client'`；
   - **禁止**在根 `layout.tsx` 或整页 `page.tsx` 顶部随意标注 `'use client'` 把整棵静态渲染树连同数据格式化库全部拉入客户端 bundle。
3. **通过插槽组合（Composition）而非在客户端模块反向导入服务端组件**：
   - Client Component **不得**直接 `import` Server Component 模块（该导入会迫使被导入模块纳入客户端图或在依赖服务端 API 时构建报错）；
   - 当交互外壳（如侧边栏折叠器、对话框或 Context Provider）需要包裹服务端内容时，必须通过 `children` 或命名 ReactNode props 由外层 Server Component 组装传入。
4. **严格守卫 Server -> Client 跨网络边界 Props 与服务端专属模块**：
   - 传给 Client Component 的 props **必须可序列化**（遵循 React Flight 序列化边界，不得传递带方法的类实例、数据库连接、闭包回调（Server Actions 除外））；
   - 跨边界传递业务实体前**必须执行最小字段投影（DTO 裁剪）**，严禁把完整数据库记录（含 `passwordHash`、内部 `apiSecret`、风控标记或非公开审计字段）整包传给 Client Component；
   - 访问环境变量密钥、数据库或内部鉴权的模块顶部应显式引入 `import 'server-only'`，在构建期阻断客户端模块误导入。

#### 正例

```tsx
// app/rules/page.tsx — Server Component（无 'use client'）
import 'server-only';
import { RuleFilterBar } from './rule-filter-bar';
import { getRuleRecordsFromDb } from '@/server/rules-repo';

export interface PublicRuleCardDto {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

export default async function RulesPage() {
  const rawRecords = await getRuleRecordsFromDb();

  // 合规一：跨边界前执行最小 DTO 投影，剥离内部审计字段与不可序列化实例
  const publicRules: readonly PublicRuleCardDto[] = rawRecords.map((record) => ({
    id: record.id,
    title: record.title,
    level: record.level
  }));

  return (
    <main>
      <h1>规则目录</h1>
      {/* 合规二：仅将可交互叶节点设为 Client Component，并通过 children 插槽保留服务端静态说明 */}
      <RuleFilterBar initialRules={publicRules}>
        <p>共收录 {publicRules.length} 条公开正式规则（本段仅在服务端渲染）。</p>
      </RuleFilterBar>
    </main>
  );
}
```

```tsx
// app/rules/rule-filter-bar.tsx — 最小交互叶节点 Client Component
'use client';

import { useState, type ReactNode } from 'react';
import type { PublicRuleCardDto } from './page';

interface RuleFilterBarProps {
  readonly initialRules: readonly PublicRuleCardDto[];
  readonly children: ReactNode;
}

export function RuleFilterBar({ initialRules, children }: RuleFilterBarProps) {
  const [keyword, setKeyword] = useState('');
  const matched = initialRules.filter((item) =>
    item.title.toLowerCase().includes(keyword.trim().toLowerCase())
  );

  return (
    <section>
      <input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        aria-label="筛选规则"
      />
      {children}
      <ul>
        {matched.map((item) => (
          <li key={item.id}>
            {item.id} - {item.title}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

#### 反例

```tsx
// 违规一：整页顶部盲目声明 'use client'，放弃 Server Components 能力并把服务端依赖风险引入客户端
'use client';

import { useEffect, useState } from 'react';

export function BadWholePageClient() {
  const [rules, setRules] = useState<Array<{ id: string; title: string }>>([]);
  useEffect(() => {
    fetch('/api/rules')
      .then((res) => res.json())
      .then(setRules);
  }, []);
  return <pre>{JSON.stringify(rules)}</pre>;
}
```

```tsx
// 违规二（Server Component）：跨边界传递完整数据库实体与不可序列化回调函数
import { UserBadgeClient } from './user-badge-client';

interface DbUserRecord {
  id: string;
  displayName: string;
  passwordHash: string;
  internalAuditNote: string;
  formatAudit: () => string;
}

export function BadServerBoundary({ dbUser }: { dbUser: DbUserRecord }) {
  // passwordHash 与 internalAuditNote 将明文序列化进 RSC Payload，formatAudit 函数将触发序列化报错
  return <UserBadgeClient user={dbUser} onAudit={dbUser.formatAudit} />;
}
```

#### 例外与检查边界

- **Next.js Pages Router 不适用**：位于 `pages/` 目录的传统 Pages Router 页面不存在 React Server Components 边界与 `'use client'` 指令，其数据隔离应通过 `getServerSideProps` 返回最小序列化对象来保障。
- **全局 Client Context Provider**：需要包裹整棵应用的客户端状态 Provider 须声明 `'use client'`，但必须通过 `children` 插槽接收外层 Server Layout 传入的子树，避免把下游页面转化为客户端组件。

- **当前校验状态（`manual-only`）**：本仓库在隔离样板 `examples/react-next/`（Next.js `16.5.2` + React `19.3.1` App Router）中通过 `typecheck`、单测、生产构建与 `scripts/verify-examples.mjs` 验证 Server/Client Component 边界与首屏 SSR HTML；全仓规则层面仍以人工代码评审与构建/载荷验证为准。
- **下游工程补充手段与覆盖边界**：下游 Next.js 16 App Router 工程应启用 `server-only` 包在构建期拦截误导入，在 CI 中监控各路由 First Load JS 体积回归，并在联调与安全审查时直接检查浏览器 Network 面板中的 HTML 与 RSC Payload，确认零敏感字段泄露；静态类型检查本身不会阻止将“合法存在但属于敏感内部字段”的属性传给 Client Component，必须依靠显式 DTO 类型与人工评审把关。

#### 人工评审要点

- 核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS
- 核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component
- 核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数
- 核对含数据库连接、私有密钥或鉴权逻辑的纯服务端辅助模块是否引入 import 'server-only' 防止被客户端组件误导入

---

### FE-SSR-003【强制】Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求

- **English**: Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads
- **Summary**: Fetch initial SSR data in Nuxt 4 universal page setup via useFetch or useAsyncData with deterministic keys to reuse serialized payloads across hydration, while reserving raw $fetch for client user events and server-only routes.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5+；元框架：Nuxt 4.x；场景：Nuxt 4 通用渲染（Universal SSR + Hydration）页面首屏数据预取与 Payload 复用；准确区分 setup 首屏加载（useFetch / useAsyncData）与交互事件请求（$fetch）
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-001`、`FE-VUE-002`、`FE-API-001`

#### 正文规定

1. **通用渲染首屏数据获取必须使用 `useFetch` 或 `useAsyncData`**：在 Nuxt 4 通用渲染（`ssr: true`）页面或组件的 `<script setup>` 顶层拉取首屏数据时，**必须**使用 `useFetch` 或 `useAsyncData`，将服务端请求结果自动序列化写入 Nuxt SSR Payload，在客户端水合阶段直接命中复用，消除无意义的双发请求。
2. **严禁在 `<script setup>` 顶层裸调用 `$fetch` 获取首屏渲染数据**：在通用渲染组件的 `setup` 阶段直接 `await $fetch(...)` 不会写入 Nuxt Payload，导致服务端渲染执行一次请求、浏览器水合运行组件 `setup` 时又立刻重发一次完全相同的 HTTP 请求（Double Fetching）。
3. **准确区分 `$fetch` 的合法使用边界**：
   - **客户端交互事件**：表单提交、按钮点击触发保存/收藏、弹窗打开后按需拉取等用户交互事件回调中，**应当直接使用 `$fetch`**，因为此时页面已完成水合不会重复执行，且事件回调不在组件 `setup` 同步上下文内，不应调用 `useFetch` / `useAsyncData` 组合式函数；
   - **纯服务端路由**：`server/api/` 与 `server/routes/` 中的 Nitro 处理器内部发起上游请求时直接使用 `$fetch`。
4. **提供确定性 `key` 并裁剪 Payload 体积**：
   - 调用 `useAsyncData`（或需要跨组件共享/随动态参数刷新的 `useFetch`）时，**必须**提供包含全部关键查询参数的**确定性 `key`**（例如 `` () => `rule-detail-${route.params.id}` `` 或基于当前参数计算），严禁遗漏动态参数导致不同页面串用旧缓存，也严禁使用 `Math.random()` / `Date.now()` 破坏水合键匹配；
   - 对字段冗长的接口响应，应使用 `pick` 或 `transform` 仅保留首屏所需字段，避免臃肿 JSON 嵌入 HTML 拖慢首字节与水合解析；
   - **避免水合阶段依赖客户端不可见的 SSR 请求头**：`useRequestHeaders()` 在浏览器端固定返回 `{}`；若 `useFetch` 的 `key` 或 `query` 依赖 SSR 阶段从请求头解析出的公开标识，必须先通过按请求隔离的 `useState()` 将清洗后的公开标识序列化给客户端，禁止直接把完整原始请求头或敏感鉴权信息下发给浏览器。

#### 正例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
  readonly level: string;
  readonly summary: string;
}

const route = useRoute();
const ruleId = computed(() => String(route.params.id ?? ''));

// 合规一：通用渲染 setup 阶段使用 useAsyncData + 确定性动态 key + watch 联动，复用 SSR Payload
const {
  data: rule,
  status,
  error,
  refresh
} = await useAsyncData<RuleDetail>(
  () => `rule-detail-${ruleId.value}`,
  (_app, { signal }) =>
    $fetch<RuleDetail>(`/api/rules/${encodeURIComponent(ruleId.value)}`, { signal, retry: 0 }),
  {
    timeout: 8_000,
    watch: [ruleId],
    // 按需裁剪写入 HTML Payload 的字段，避免无用大字段拖慢水合
    pick: ['id', 'title', 'level', 'summary']
  }
);

const bookmarking = ref(false);
const bookmarkError = ref<string | null>(null);

// 合规二：客户端按钮点击事件中直接使用 $fetch（不在事件处理器内误用 useFetch）
async function handleBookmark(): Promise<void> {
  if (!rule.value || bookmarking.value) return;
  bookmarking.value = true;
  bookmarkError.value = null;
  try {
    await $fetch(`/api/rules/${encodeURIComponent(rule.value.id)}/bookmark`, {
      method: 'POST',
      signal: AbortSignal.timeout(8_000),
      retry: 0
    });
  } catch {
    bookmarkError.value = '收藏结果未确认，请先核实清单';
  } finally {
    bookmarking.value = false;
  }
}
</script>

<template>
  <article>
    <p v-if="status === 'pending'" role="status">正在加载规则...</p>
    <p v-else-if="error" role="alert">
      加载失败：{{ error.message }} <button type="button" @click="refresh()">重试</button>
    </p>
    <template v-else-if="rule">
      <h1>{{ rule.id }}：{{ rule.title }}</h1>
      <p>{{ rule.summary }}</p>
      <button type="button" :disabled="bookmarking" @click="handleBookmark">收藏规则</button>
      <button type="button" @click="refresh()">刷新</button>
      <p v-if="bookmarkError" role="alert">{{ bookmarkError }}</p>
    </template>
  </article>
</template>
```

#### 反例

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// 违规一：通用渲染 setup 顶层裸调 $fetch，服务端执行一次、浏览器水合再重发一次（Double Fetching）
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// 违规二：useAsyncData 使用固定静态 key 读取动态路由参数，路由切换易命中错误缓存
const { data: related } = await useAsyncData('related-rules', () =>
  $fetch(`/api/rules/${String(route.params.id)}/related`)
);

const submitting = ref(false);

// 违规三：在客户端点击事件中误调用组合式函数 useFetch，而非直接使用 $fetch
async function handleSubmitBad(): Promise<void> {
  submitting.value = true;
  await useFetch(`/api/rules/${rule.id}/bookmark`, { method: 'POST' });
  submitting.value = false;
}
</script>

<template>
  <section>
    <h1>{{ rule.title }}</h1>
    <p>{{ related }}</p>
    <button type="button" :disabled="submitting" @click="handleSubmitBad">收藏</button>
  </section>
</template>
```

#### 例外与检查边界

- **客户端事件与纯服务端 Nitro 路由使用 `$fetch`**：点击提交、搜索防抖按钮触发或 `server/api/` 内服务间调用属于 `$fetch` 的标准适用场景，不受“必须使用 `useFetch`”约束。
- **非首屏次要客户端数据**：明确不需要出现在首屏 SSR HTML 中的内容，可使用 `useFetch(..., { server: false, lazy: true })` 延迟到客户端加载，以缩短服务端 TTFB。
- **纯 SPA 模式（`ssr: false`）**：全站显式关闭 SSR 时不生成服务端 Payload，但仍建议遵循事件回调使用 `$fetch` 与确定性缓存键规范，以便后续按需启用 SSR。

- **当前校验状态（`manual-only`）**：本仓库在隔离样板 `examples/vue-nuxt/`（Vue `3.5.47` + Nuxt `4.7.1`）中通过 `scripts/verify-examples.mjs` 实测 SSR Payload 复用（客户端零重复 `/api/rules` 请求）与仅请求头身份水合一致性；由于跨封装函数的隐蔽顶层 `$fetch` 难以由通用静态规则穷举拦截，全仓基线仍以网络抓包实测与人工评审兜底。
- **下游工程补充手段与覆盖边界**：下游 Nuxt 4 工程应在 Playwright 端到端测试中监听首屏加载阶段的网络请求列表，断言首屏接口在 SSR 响应返回后的水合期间客户端请求次数为 `0`，同时测试同页路由参数切换（如 `/rules/A` -> `/rules/B`）时能按动态 key 刷新而非回显旧缓存；静态检查器难以全面识别经自定义封装函数间接触发的 setup 顶层裸 `$fetch`，必须辅以网络层浏览器实测与代码评审。

#### 人工评审要点

- 核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求
- 核对 useAsyncData 与动态路由/查询参数的 useFetch 是否提供了包含动态参数的确定性 key（禁止静态死 key 覆盖动态参数或使用随机 key）
- 核对按钮点击、表单提交等客户端事件处理器是否直接使用 $fetch（而非误调用依赖组件 setup 上下文的 useFetch / useAsyncData）
- 核对返回大对象或含内部多余字段的接口是否使用 pick 或 transform 裁剪，避免将无关字段全量序列化进 SSR HTML Payload

---

### FE-SSR-004【强制】SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态

- **English**: Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context
- **Summary**: Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions, use valid relative or configured #lib imports (since $lib is removed), and share reactive tree state via Svelte Context without stale initial-prop capture.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；元框架：SvelteKit 3.x；场景：SvelteKit 服务端 load（+page.server.ts / +layout.server.ts）与通用 load 数据隔离；Svelte 5 组件树内使用 Context（setContext / getContext）管理请求级响应式状态及路由复用同步
- **验证与门禁**：类型检查 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SSR-001`、`FE-SVELTE-001`、`FE-SEC-002`

#### 正文规定

1. **严禁在服务端共享模块变量中存放用户态或请求态**：
   - 无论是普通模块级 `let` 变量、Svelte `writable` store，还是 `.svelte.ts` 模块顶层的 `$state` 对象，在 SvelteKit 服务端进程中都会跨所有并发用户请求共享；
   - **严禁**在 `hooks.server.ts`、`+layout.server.ts`、`+page.server.ts`、通用 `+page.ts` 或参与 SSR 渲染的 `.svelte` 组件顶层向模块级变量写入当前用户会话、权限列表、请求参数或查询结果。
2. **通过纯 `load` 函数返回按请求隔离的最小数据集合，并遵循 SvelteKit 3 模块路径规范**：
   - 读取数据库、私有接口或基于 `event.locals` 解析当前用户数据时，**必须**在 `+page.server.ts` / `+layout.server.ts` 的 `load` 函数中完成，并仅返回页面渲染所需的最小可序列化字段，不向任何外部全局变量产生写入副作用；
   - 在 **SvelteKit 3.x** 中，旧版默认 `$lib` 别名已被移除（继续导入将触发构建错误 `module_removed_lib`）；跨目录引用共享模块应使用**标准相对路径**，或先在项目 `package.json` 显式配置 Node 子路径映射（`"imports": { "#lib/*": "./src/lib/*" }`）后再使用 `#lib/*`，不得假定 `#lib` 在未配置项目中自动可用。
3. **跨组件树共享请求级响应式状态必须使用 Svelte Context，并妥善处理同路由实例复用**：
   - 当布局及其深层子组件需要共享当前请求或当前页面的响应式状态时，**必须**在组件同步初始化阶段创建全新实例并调用 `setContext(KEY, state)` 注入当前渲染树，子孙组件通过 `getContext(KEY)` 读取；
   - SvelteKit 在同路由参数或查询字符串变化时**会复用当前组件实例**；因此向 Context 容器传入 `data.viewer`、`data.initialKeyword` 等来自 `$props()` 的响应式数据时，应传递 **getter 回调**（如 `() => data.viewer`、`() => data.initialKeyword`）而非在脚本顶层一次性拍静态快照——这样既能消除 Svelte 5 的 `state_referenced_locally` 告警，又能确保：
     - 服务端最新身份与路由数据（如 `viewer`）实时跟随新 `data` 更新；
     - 依赖新路由基线的本地草稿（如筛选关键词）在 URL 基线变化时自动重置为新值，而在同一路由内保持用户当前输入的本地编辑态。
4. **按语义选用 URL 与 `snapshot` 保存页面状态**：筛选条件、分页与排序等需要刷新保留或可分享链接的页面状态应保存在 URL（`url.searchParams` / 路径参数）；临时表单草稿可按需使用 SvelteKit 页面 `snapshot` 绑定历史记录，不误写入模块全局变量。

#### 正例

以下三段代码使用显式相对路径，在锁定 `@sveltejs/kit@3.5.2` + `svelte@5.61.1` 的最小工程（配合 `src/app.d.ts` 中 `App.Locals` 声明及示意服务端查询模块 `src/lib/server/rules-service.ts`）中可直接通过 `svelte-check`（零告警）与 `vite build`。若项目希望改用 `#lib/*`，须先在 `package.json` 添加 `"imports": { "#lib/*": "./src/lib/*" }`。

```ts
// src/routes/rules/+page.server.ts — 纯服务端 load，基于 event.locals 按请求隔离并做 DTO 裁剪
import type { PageServerLoad } from './$types';
import { listVisibleRules } from '../../lib/server/rules-service';

export const load: PageServerLoad = async ({ locals, url }) => {
  const keyword = url.searchParams.get('q')?.trim() ?? '';
  const rules = await listVisibleRules({
    tenantId: locals.session?.tenantId ?? 'public',
    keyword
  });

  return {
    viewer: locals.session
      ? { id: locals.session.userId, displayName: locals.session.displayName }
      : null,
    initialKeyword: keyword,
    rules: rules.map((item) => ({
      id: item.id,
      title: item.title,
      level: item.level
    }))
  };
};
```

```ts
// src/lib/rule-workspace-context.svelte.ts — 按次渲染实例化的 Context 容器工厂（零模块可变状态，getter 响应路由复用）
import { getContext, setContext } from 'svelte';

export interface ViewerSummary {
  readonly id: string;
  readonly displayName: string;
}

export class RuleWorkspaceState {
  private readonly getInitialKeyword: () => string;
  private readonly getViewer: () => ViewerSummary | null;
  // 记录本地草稿所对应的路由初始基线：同一路由下保留用户输入，路由基线变更后自动重置为新 data.initialKeyword
  private draftOverride = $state<{ readonly base: string; readonly value: string } | null>(null);

  public constructor(getInitialKeyword: () => string, getViewer: () => ViewerSummary | null) {
    this.getInitialKeyword = getInitialKeyword;
    this.getViewer = getViewer;
  }

  public get viewer(): ViewerSummary | null {
    return this.getViewer();
  }

  public get keyword(): string {
    const base = this.getInitialKeyword();
    return this.draftOverride !== null && this.draftOverride.base === base
      ? this.draftOverride.value
      : base;
  }

  public set keyword(value: string) {
    this.draftOverride = { base: this.getInitialKeyword(), value };
  }

  public resetDraft(): void {
    this.draftOverride = null;
  }
}

const WORKSPACE_CTX_KEY = Symbol('rule-workspace-state');

export function createRuleWorkspaceContext(
  getInitialKeyword: () => string,
  getViewer: () => ViewerSummary | null
): RuleWorkspaceState {
  const instance = new RuleWorkspaceState(getInitialKeyword, getViewer);
  setContext(WORKSPACE_CTX_KEY, instance);
  return instance;
}

export function useRuleWorkspaceContext(): RuleWorkspaceState {
  const instance = getContext<RuleWorkspaceState | undefined>(WORKSPACE_CTX_KEY);
  if (!instance) {
    throw new Error('useRuleWorkspaceContext must be called inside a mounted workspace layout');
  }
  return instance;
}
```

```svelte
<!-- src/routes/rules/+page.svelte — 初始化阶段通过 getter 注入请求隔离 Context，避免 state_referenced_locally -->
<script lang="ts">
  import { createRuleWorkspaceContext } from '../../lib/rule-workspace-context.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  // 合规：每次 SSR 请求与客户端挂载各自创建独立 Context 实例；通过 getter 实时响应同路由 data 更新
  const workspace = createRuleWorkspaceContext(
    () => data.initialKeyword,
    () => data.viewer
  );

  const visibleRules = $derived(
    data.rules.filter((rule) =>
      rule.title.toLowerCase().includes(workspace.keyword.trim().toLowerCase())
    )
  );
</script>

<section>
  <p>当前用户：{workspace.viewer?.displayName ?? '访客'}</p>
  <input type="search" bind:value={workspace.keyword} aria-label="筛选规则" />
  <button type="button" onclick={() => workspace.resetDraft()}>恢复路由默认筛选</button>
  <p>匹配结果：{visibleRules.length} 条</p>
</section>
```

#### 反例

```ts
// src/lib/unsafe-session.svelte.ts
// 违规一：模块顶层导出可变 $state 存放当前登录用户，在 SvelteKit 服务端被所有并发请求共享
export const unsafeCurrentUser = $state<{ id: string; email: string }>({
  id: '',
  email: ''
});
```

```ts
// src/routes/rules/+page.ts
import { unsafeCurrentUser } from '../../lib/unsafe-session.svelte';

// 违规二：在通用 load 函数中写入模块级共享可变对象，高并发下必然发生跨用户数据串号
export async function load({ fetch }: { fetch: typeof globalThis.fetch }) {
  const res = await fetch('/api/me');
  const me = (await res.json()) as { id: string; email: string };
  unsafeCurrentUser.id = me.id;
  unsafeCurrentUser.email = me.email;
  return {};
}
```

#### 例外与检查边界

- **零豁免边界**：服务端进程内共享模块变量保存用户态或请求态属于严重安全缺陷，**不允许任何业务豁免**。
- **纯只读静态常量**：不含用户或请求上下文的只读常量（如静态枚举、固定字典表）可以定义在模块顶层。
- **纯静态预渲染（`prerender = true` 且无用户态）**：完全离线构建生成静态 HTML 且无个性化身份数据的文档页面，不存在运行时多用户并发串号，但仍建议保持 `load` 纯粹无副作用与 Context 封装。

- **自动化构建与隔离样板验收（`partial`）**：
  - `tests/unit/doc-examples.test.ts` 直接提取本条正例三段源码，置入引用本仓锁定 `@sveltejs/kit@3.5.2` + `svelte@5.61.1` 的临时最小工程并补齐 `src/app.d.ts` 与示意 `rules-service.ts`，运行真实 `svelte-check`（断言零错误且零 `state_referenced_locally` 告警）与 `vite build`；
  - 本仓隔离样板 `examples/svelte-kit/` 在 `scripts/verify-examples.mjs` 中通过 `svelte-check`、`eslint-plugin-svelte`、单测、Node 适配器构建、并发 SSR 请求隔离与 Chromium 行为实测。
- **人工评审边界**：静态语法检查无法自动区分深层工具模块顶层的 `$state` 或 `let` 缓存是否仅在纯浏览器事件中读写、还是会在服务端 SSR / `load` 阶段被并发请求触达，因此必须结合多账号并发 SSR 集成测试与架构边界评审兜底。

#### 人工评审要点

- 核对 src/lib/*.svelte.ts、*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据
- 核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象
- 核对 SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的 #lib 映射，未残留已移除的 $lib 默认导入
- 核对通过 setContext 注入的页面状态在同路由复用（如 URL 查询参数或 viewer 变化）时是否通过响应式 getter 或显式重置策略跟随新 data 更新，避免 state_referenced_locally 导致旧数据残留

---
