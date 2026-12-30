<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# 11 Next.js、Nuxt、SvelteKit 与 SSR 专项

> 本切片由《现代前端开发手册（凌霄版）v1.0.1》唯一事实源自动生成，可完全离线使用。本文件共收录 **8** 条正式规则。返回索引请见 [SKILL.md](../SKILL.md) 或速查表 [11-gate-dictionary.md](11-gate-dictionary.md)。

| 规则 ID | 等级 | 章节 | 标题 | 检查与覆盖 |
| :--- | :--- | :--- | :--- | :--- |
| `FE-SSR-001` | 【强制】 | 11 | 严格隔离服务端请求上下文与模块可变状态，并核查下发浏览器的数据边界 | 人工评审 |
| `FE-SSR-002` | 【强制】 | 11 | Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点 | 人工评审 |
| `FE-SSR-003` | 【强制】 | 11 | Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求 | 单元测试 + 浏览器测试 + 人工评审 |
| `FE-SSR-004` | 【强制】 | 11 | SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态 | 类型检查 + 浏览器测试 + 人工评审 |
| `FE-SSR-005` | 【强制】 | 11 | 区分请求内复用、共享缓存与浏览器保留的个性化页面 | 人工评审 |
| `FE-SSR-006` | 【推荐】 | 11 | Next.js 页面按异步参数解析导航目标，加载期间保留退路 | 人工评审 |
| `FE-SSR-007` | 【推荐】 | 11 | 写入确认后按数据依赖刷新列表、详情与汇总 | 人工评审 |
| `FE-SSR-008` | 【强制】 | 11 | SSR 首屏与客户端首次水合输出必须确定性一致 | 人工评审 |

## 第 11 章 Next.js、Nuxt、SvelteKit 与服务端渲染

<a id="fe-ssr-001"></a>

### FE-SSR-001【强制】严格隔离服务端请求上下文与模块可变状态，并核查下发浏览器的数据边界

- **English**: Isolate per-request server state from module globals and check the browser-bound data boundary
- **Summary**: Never store per-request or per-user mutable state in shared server module globals, and intersect authorized fields with client-needed fields before anything is sent to the browser.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；场景：通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与初始数据下发；Node.js 长生命周期进程与 Edge Worker 并发请求间的用户态隔离
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-002`、`FE-SSR-003`、`FE-SSR-004`、`FE-SEC-002`、`FE-SSR-008`

#### 正文规定

1. **严禁在服务端模块顶层存放请求级或用户级可变状态**：
   - 在 Node.js 进程或复用 Isolate 的边缘运行时（Edge Worker）中，ES 模块顶层变量在同一实例处理的多个并发 HTTP 请求间共享；
   - **严禁**将当前登录用户、会话 Token、请求头、租户 ID、表单上下文或共享单例 Store 写入模块级 `let` 变量或全局对象；
   - 任何随请求或用户变化的状态**必须**通过每请求新建的隔离实例（工厂函数、元框架请求级 `load`/上下文、或受控 `AsyncLocalStorage`，仅在运行时支持 `node:async_hooks` 时可用，边缘运行时未必支持，须先确认）传递，并在请求结束时随作用域自动释放。
2. **检查交给浏览器的全部数据**。分别列出服务端执行查询所需的上下文、当前用户有权看到的字段和客户端实际需要的字段。后两者取交集后再组装视图数据。检查范围包括首屏 HTML、序列化的初始状态以及站内导航时取得的数据。前端裁剪不能替代服务端授权。

首屏与首次水合的确定性一致见 `FE-SSR-008`，与本条分别检验：隔离对了不代表首帧确定，首帧确定也不代表没串号。

#### 原因与典型错误后果

- **服务端跨用户数据泄露（P0 安全事故）**：请求 A 把用户 A 的资料写入模块级 `currentUser` 后进入 `await fetch(...)` 异步等待；此时并发到来的请求 B 将 `currentUser` 改写为用户 B；请求 A 恢复渲染后，页面竟把用户 B 的姓名、订单甚至私密凭证直接渲染进用户 A 的 HTML 响应中。
- **隐藏字段随数据一起下发**。页面只绘制显示名，但若把整条内部记录传给客户端，浏览器仍能读到未渲染的字段。只比对可见文本会漏掉这种泄露。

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
  readonly notices: readonly string[];
  addNotice: (message: string) => void;
}

// 合规：通过工厂函数按次请求创建独立状态容器，绝不使用模块级共享可变单例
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
```

#### 反例

```ts
// 违规：服务端模块顶层保存按用户/请求变化的可变状态，并发请求必然导致跨用户数据串号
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
```

#### 例外与检查边界

- **无用户态公共只读常量与受控连接池**：跨请求完全一致且不可变的只读配置表、编译好的静态元数据、或线程/请求安全的数据库连接池对象允许保存在模块顶层。
- **纯客户端渲染（CSR）页面**：明确关闭 SSR 的纯浏览器单页应用不涉及服务端并发请求共享，但若未来升级为 SSR 仍须重构移除模块全局可变用户态。

- **双身份对照**。准备 A、B 两个隔离会话，各有唯一的可见标记和仅限服务端的虚构内部标记。先单独访问作对照，再在同一服务实例上交错两次读取，确认确实重叠。各自响应应含本人的可见标记，不含对方标记及任何内部标记。再走站内导航和返回，核对数据载荷、页面内容及关键操作。仅以演示身份验证的样板无法证明业务授权或上游缓存隔离。
- **当前校验状态（`manual-only`）**：本仓库在三个隔离 SSR 样板（`examples/react-next/`、`examples/vue-nuxt/`、`examples/svelte-kit/`）中通过 `scripts/verify-examples.mjs` 执行并发多身份 SSR HTML 隔离验收；由于跨模块隐蔽状态共享无法由根仓通用静态 lint 自动判定，全仓基线覆盖度维持 `manual-only` 并辅以并发集成测试。
- **下游工程补充手段与覆盖边界**：下游 SSR 工程应在集成测试中并发发送多组不同身份 Cookie/Token 的 SSR 请求断言 HTML 输出彼此隔离；静态 linter 无法发现隐蔽跨请求共享内存，必须依靠并发测试兜底。

#### 依据与边界

- FRAMEWORK · SvelteKit Official Docs — State Management（2026-12-27）。SvelteKit 官方 State Management 指南明确警告 Node/边缘服务端进程在并发请求间共享模块内存，严禁在模块顶层保存用户态或请求态，应通过单次请求上下文传递隔离数据。 跨元框架通用原则：虽然该文档出自 SvelteKit，但进程内模块作用域跨请求共享是 Node.js 与 Edge Worker 运行时的共通特性，同样适用于 Next.js、Nuxt 与自建 SSR。
- FRAMEWORK · Next.js Official Docs — Server and Client Components (App Router)（2026-12-27）。Next.js App Router 文档说明 Client Component 的 props 会序列化进 RSC Payload。首次加载时 Payload 内嵌于 HTML，后续站内导航也可能单独取得这份数据。官方建议只传入客户端用到的字段。 用于佐证通用渲染下服务端与客户端执行环境隔离原则；Next.js App Router 专属组件指令细则另见 FE-SSR-002。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“零跨请求模块态串号”与“下发浏览器数据取授权与所需交集”列为所有 SSR/通用渲染工程的强制红线；水合确定性另见 FE-SSR-008。 适用于所有具备服务端渲染环节的 Web 应用；纯 SPA（关闭 SSR）与纯静态无用户态离线生成站点按适用范围裁剪。

#### 人工评审要点

- 核对所有在服务端执行的模块（含工具模块、状态 Store、API 客户端封装）顶层是否定义可变 let 变量、单例 Store 或无隔离缓存；公共缓存须逐项核对上限、TTL 与键不含用户维度
- 核对并发模拟两个不同身份账号同时请求同一 SSR 路由时响应互不串扰，且下发载荷不含未授权或客户端不需要的字段

---

<a id="fe-ssr-002"></a>

### FE-SSR-002【强制】Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点

- **English**: Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes
- **Summary**: In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / build / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；元框架：Next.js 16.x (App Router)；场景：Next.js App Router（app/ 目录）的布局、页面与 Server/Client 组件边界拆分；Server Components 向 Client Components 跨网络边界传递裁剪后的序列化 Props
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-001`、`FE-SSR-008`、`FE-REACT-001`、`FE-SEC-002`

#### 正文规定

1. **严格区分 App Router 与 Pages Router 适用范围**：本规则**仅适用于 Next.js App Router（`app/` 目录）**；Next.js Pages Router（`pages/` 目录）不存在 React Server Components 与 `'use client'` 指令边界，不得将本条机械套用到 Pages Router。
2. **默认保持 Server Components，将 `'use client'` 下沉至最小交互叶节点**：
   - App Router 中的 `layout.tsx`、`page.tsx` 及不依赖浏览器状态/事件监听的展示型组件，**必须**默认作为 Server Components，不向浏览器下发组件自身逻辑与纯服务端依赖；
   - 仅当组件确实需要客户端能力时，才在最小粒度的交互叶组件文件首行声明 `'use client'`；触发情形包括但不限于 `useState`/`useEffect`/`useRef`、Context 消费、事件处理函数、浏览器专属 API、仅客户端第三方库、`useSearchParams` 等客户端钩子，此清单不是穷举；
   - **禁止**在根 `layout.tsx` 或整页 `page.tsx` 顶部随意标注 `'use client'` 把整棵静态渲染树连同数据格式化库全部拉入客户端 bundle。
3. **通过插槽组合（Composition）而非在客户端模块反向导入服务端组件**：
   - Client Component **不得**直接 `import` Server Component 模块（该导入会迫使被导入模块纳入客户端图或在依赖服务端 API 时构建报错）；
   - 当交互外壳（如侧边栏折叠器、对话框或 Context Provider）需要包裹服务端内容时，必须通过 `children` 或命名 ReactNode props 由外层 Server Component 组装传入。
4. **严格守卫 Server -> Client 跨网络边界 Props 与服务端专属模块**：
   - 传给 Client Component 的 props **必须可序列化**（遵循 React Flight 序列化边界，不得传递带方法的类实例、数据库连接、闭包回调）；允许的例外：`children`/ReactNode 插槽（由服务端组装传入，不算普通 prop 序列化）与 Server Actions；`Date`/`Map`/`Set` 等类型是否可传按 React Flight 官方可序列化清单核对，不得凭 JSON 直觉判断；
   - 跨边界传递业务实体前**必须执行最小字段投影（DTO 裁剪）**，严禁把完整数据库记录（含 `passwordHash`、内部 `apiSecret`、风控标记或非公开审计字段）整包传给 Client Component；
   - 访问环境变量密钥、数据库或内部鉴权的数据模块（如 `rules-repo`）顶部应显式引入 `import 'server-only'`，在构建期阻断客户端模块误导入；不要把 `server-only` 放在 page 组件里充数。

#### 原因与典型错误后果

在 Next.js App Router 中，`'use client'` 定义的是**网络与打包模块边界**：一旦在高层布局或整页顶部声明 `'use client'`，该文件及其静态 `import` 子树中的全部子组件和依赖库都会被打包下载并水合到浏览器（经 `children` 插槽传入的服务端子树不在此列），导致客户端 JS 体积急剧膨胀、TBT/INP 指标劣化。

更严重的是安全风险：Server Component 传递给 Client Component 的所有 props 都会被序列化进页面 HTML / RSC Payload 明文下发给浏览器。即使 Client Component 的 JSX 里只渲染了 `user.displayName`，只要父级把整条 `dbUser` 对象作为 prop 传了下去，对象中携带的敏感字段也会完整暴露在网络响应源码中，构成严重的信息泄露缺陷（关联 `FE-SEC-002`）。

#### 正例

```tsx
// app/rules/page.tsx — Server Component（无 'use client'）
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

#### 依据与边界

- FRAMEWORK · Next.js Official Docs — Server and Client Components (App Router)（2026-12-27）。Next.js 16 官方 App Router Server and Client Components 文档明确规定 app/ 下的 layout 与 page 默认为 Server Components，仅在需要交互状态/浏览器 API 的最小边界文件顶部声明 'use client'，且跨边界 props 必须可序列化并避免暴露服务端敏感信息。 本条严格限定于 Next.js App Router（app/ 目录），不适用于 Pages Router（pages/ 目录）；Pages Router 不存在 React Server Components 与 'use client' 模块边界语义。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版强制要求 Server -&gt; Client 边界执行最小 DTO 字段投影，并在纯服务端敏感模块使用 server-only 守卫（该包为 Next.js 官方推荐的构建期守卫，本仓未单独登记其来源），防止数据库记录、内部凭证或不可序列化对象意外泄露至浏览器载荷。 属于 Next.js App Router 安全与性能工程基线；静态分析无法替代对 RSC Payload 明文内容的抽样审计。

#### 人工评审要点

- 核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS
- 核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component
- 核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数
- 核对含数据库连接、私有密钥或鉴权逻辑的纯服务端辅助模块是否引入 import 'server-only' 防止被客户端组件误导入

---

<a id="fe-ssr-003"></a>

### FE-SSR-003【强制】Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求

- **English**: Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads
- **Summary**: Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Vue 3.5+；元框架：Nuxt 4.x；场景：Nuxt 4 通用渲染（Universal SSR + Hydration）页面首屏数据预取与 Payload 复用；准确区分 setup 首屏加载（useFetch / useAsyncData）与交互事件请求（$fetch）
- **验证与门禁**：单元测试 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SSR-001`、`FE-SSR-008`、`FE-VUE-002`、`FE-API-001`、`FE-API-002`、`FE-SSR-007`

#### 正文规定

在 Nuxt 4 通用渲染页面的 `setup` 中获取首屏数据时，用 `useFetch` 或 `useAsyncData` 将结果交给水合阶段复用。不要在两端都会执行的顶层裸调 `$fetch`。请求处理器应只读取数据，返回有意义且可序列化的值。无匹配记录可返回空列表，避免用 `undefined` 代表加载成功。

- **独立保留的结果要分键。** 服务端与水合端对同一目标使用相同的确定性键。需要同时保留或分别复用的详情、对比栏和分页结果，键要区分全部影响结果的公开参数，例如编号、语言和页码。`useFetch` 的自动键已满足时无需重复声明。禁止用时间戳、随机数或凭据拼键。
- **单一列表只保留当前结果时可用固定键。** 监听每个影响结果的参数，变化后按最新值刷新。核对目标版本的内置 `watch` 是否满足刷新和取消要求，也可在统一的参数变更入口调用已有实例的 `refresh()`。只在首次加载且载荷匹配当前查询时复用缓存。确认参数变更、手动刷新和重试会执行最新查询。选用一个参数刷新入口。加载中、失败或响应乱序时都不能把旧结果当作当前结果。
- **同键表示愿意共享状态。** `data`、`error`、`status` 等会共享。同键调用须统一处理器及影响结果的选项（如 `deep`、`transform`、`pick`、`getCachedData`、`default`）；`middleware`、`serialize` 等选项是否参与同键一致性检查随版本而异，须按所用版本文档核对，不得凭清单假定。不同的 `watch` 或 `immediate` 不能隔离数据。
- **保留必要的公开数据。** 服务端先校验权限，再用处理器、`pick` 或 `transform` 裁剪合法响应。浏览器端 `useRequestHeaders()` 返回空对象。如果查询依赖请求头推导出的公开展示标识，可用按请求隔离的 `useState()` 传递清洗后的值。禁止下发原始请求头、Cookie 或私有令牌。
- **区分发起写入和刷新读取。** 用户提交走已有写入服务或 `$fetch`。刷新可调用先前创建的 `refresh` 或 `execute`，不要在点击回调中临时创建依赖组件初始化上下文的组合式函数实例。

#### 原因与典型错误后果

裸调 `$fetch` 没有把结果交给水合阶段，浏览器可能再请求一次。如果两次数据不同，用户会看到首屏跳动。更隐蔽的是详情 A 与 B 共享静态键却没有声明刷新条件。此时地址已经变为 B，收藏按钮还可能指向 A。

#### 正例

**以下两个片段使用 Nuxt 4.2.0 起的 `useAsyncData` 签名**，处理器第二个参数提供 `signal`，选项支持 `timeout`。本仓锁定 4.7.1。服务端和浏览器都要支持 `AbortSignal.timeout`，否则由请求层设置定时中止并在结束时清理。8 秒是示例选值。

Nuxt 4.0、4.1 项目可用单参处理器，把读取交给支持超时和取消的请求层，目标变化时取消旧请求并丢弃迟到结果。也可核对所用版本的 `useFetch` 后采用它。4.1.3 的 `useFetch` 已有自己的超时控制，同版 `useAsyncData` 只传入 `nuxtApp`。不能给第二参补默认空对象来掩盖缺失的取消和超时保障。

详情按公开编号分键。键随路由变化，无需再对编号添加一份 `watch`。仅当返回编号与当前目标一致时才显示详情。

```vue
<script setup lang="ts">
import { computed } from 'vue';

const route = useRoute();
const ruleId = computed(() => {
  const id = route.params.id;
  return typeof id === 'string' && /^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/.test(id) ? id : '';
});

const {
  data: rule,
  status,
  error,
  refresh
} = await useAsyncData(
  () => `rule-detail-${ruleId.value}`,
  async (_app, { signal }) => {
    const id = ruleId.value;
    if (!id) throw new Error('编号无效');
    const raw: unknown = await $fetch(`/api/rules/${id}`, { signal, retry: 0 });
    if (
      typeof raw !== 'object' ||
      raw === null ||
      Array.isArray(raw) ||
      !('id' in raw) ||
      raw.id !== id ||
      !('title' in raw) ||
      typeof raw.title !== 'string' ||
      !raw.title.trim() ||
      !('summary' in raw) ||
      typeof raw.summary !== 'string'
    ) {
      throw new Error('详情与目标不匹配或字段无效');
    }
    return { id, title: raw.title, summary: raw.summary };
  },
  { timeout: 8_000 }
);
</script>

<template>
  <article>
    <p v-if="!ruleId" role="alert">编号无效，请返回规则目录。</p>
    <p v-else-if="status === 'pending'" role="status">正在加载规则…</p>
    <p v-else-if="error || !rule || rule.id !== ruleId" role="alert">详情加载失败，请重试。</p>
    <template v-else>
      <h1>{{ rule.id }} · {{ rule.title }}</h1>
      <p>{{ rule.summary }}</p>
    </template>
    <button v-if="ruleId" type="button" :disabled="status === 'pending'" @click="refresh()">
      {{ error ? '重试' : '刷新' }}
    </button>
  </article>
</template>
```

若该页还支持收藏，在点击回调中调用项目已有的写入方法，由其通过 `$fetch` 发送请求，并按 `FE-API-002` 区分业务成功、失败和结果未知。详情的刷新只承担读取，不能重放写操作。

下例只保留一份当前列表，继续使用 Nuxt 4.2.0 起的 API。4.2.0 默认允许监听刷新读到同键的预渲染载荷，可能直接返回旧结果和 success。4.7.1 默认在水合之外只为首次加载读取静态载荷。示例显式约束两个版本都只复用匹配参数的首次载荷，并保留 SSR 水合复用。`page` 和 `filter` 是响应式引用，`readPage` 是会传递取消信号并校验响应的项目读取函数（以下为节选，`page`/`filter`/`readPage`/`watch`/`computed` 的声明与导入省略，不可独立编译）。Nuxt 4.7.1 会在 `useAsyncData` 的执行链中捕获读取或转换失败，把错误写入实例的 `error` 并将 `status` 设为 `error`；`refresh()` 返回的 Promise 随后正常兑现。需要感知失败时读 `error` 状态，而不是给这个 Promise 再套一层拒绝处理。每次读取都取当时的值。用一个 Vue 监听器在参数变化时调用已有实例的 `refresh()`，新读取可取消进行中的旧读取。用户主动刷新和失败重试也调用该方法。`visiblePage` 只向视图提供与当前查询相符的成功结果。

```ts
type CatalogPage = Awaited<ReturnType<typeof readPage>>;

const { data, status, error, refresh } = await useAsyncData(
  'catalog:current',
  (_app, { signal }) => readPage(page.value, filter.value, signal),
  {
    timeout: 8_000,
    dedupe: 'cancel',
    getCachedData(key, nuxtApp, { cause }): CatalogPage | undefined {
      if (cause !== 'initial') return undefined;
      const entries = nuxtApp.isHydrating ? nuxtApp.payload.data : nuxtApp.static.data;
      // 这里复用本应用已校验并序列化的 readPage 结果；复用载荷必须已通过契约校验（FE-API-001），
      // 未校验的外部载荷须在此复验结构后再返回，不能只核对 page/filter 就复用。
      const cached = entries[key] as CatalogPage | undefined;
      if (cached?.page === page.value && cached.filter === filter.value) return cached;
      return undefined;
    }
  }
);
watch([page, filter], () => refresh());

const visiblePage = computed(() => {
  const result = data.value;
  return status.value === 'success' &&
    result &&
    result.page === page.value &&
    result.filter === filter.value
    ? result
    : null;
});
```

#### 反例

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// 违规一：通用渲染 setup 顶层裸调 $fetch，服务端执行一次、浏览器水合再重发一次（Double Fetching）
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// 违规二：同一组件复用时，既不变键也不监听或刷新。路由切到 B 后仍可能显示 A 的关联项。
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

两个对比栏需要独立保留结果，却用同一键读取同一份可变选择。右栏切到 B 并刷新时，左栏原本显示的 A 也被 B 覆盖。即使处理器一致也会出错。应当让两栏分别按各自目标分键。

```ts
const left = await useAsyncData('compare', readSelected);
const right = await useAsyncData('compare', readSelected);
selectedId.value = 'B';
await right.refresh();
// left.data 和 right.data 共享状态，不能继续独立显示 A、B。
```

#### 例外与检查边界

- **客户端事件与纯服务端 Nitro 路由使用 `$fetch`**：点击提交、搜索防抖按钮触发或 `server/api/` 内服务间调用属于 `$fetch` 的标准适用场景，不受“必须使用 `useFetch`”约束。
- **非首屏次要客户端数据**：明确不需要出现在首屏 SSR HTML 中的内容，可使用 `useFetch(..., { server: false, lazy: true })` 延迟到客户端加载，以缩短服务端 TTFB。
- **纯 SPA 模式（`ssr: false`）**：关闭 SSR 后不涉及首屏 Payload 复用。使用共享状态时仍须区分独立目标和单一当前结果。固定键配合监听刷新可用于单列表。若运行环境提供缓存，仍须按当前查询限制首次复用，并确保后续刷新执行读取。

- `tests/unit/doc-examples.test.ts` 提取详情处理器，复现单参调用失败与双参信号转交，核对版本说明和键策略，并实际运行固定键正例的缓存回调。旧版行为按对应源码复现。
- `scripts/verify-examples.mjs` 在 Vue 3.5.47 与 Nuxt 4.7.1 样板实测 `useFetch` 首屏水合零重复请求、请求头视角一致，以及响应头和读体超时后的重试。样板未覆盖所有业务键组合。
- 下游应并排打开独立目标，刷新其中一个，确认另一个未被覆盖。单一列表分别改页码和筛选条件，再让旧响应迟到，确认只显示当前结果。结合网络请求计数排查封装内的重复读取。

#### 依据与边界

- FRAMEWORK · Nuxt 4 — useAsyncData（2026-12-27）。响应式键可以区分目标。watch 可以在参数变化时重新读取。同键调用共享数据、错误与加载状态。 同键须统一处理器及数据处理选项。监听只负责刷新，不能隔离两个结果。
- FRAMEWORK · Nuxt 4.1.3 · useAsyncData source（2026-12-27）。Nuxt 4.1.3 以 handler(nuxtApp) 调用处理器。 直接解构第二个参数会在进入函数体前失败。
- FRAMEWORK · Nuxt 4.1.3 · useFetch source（2026-12-27）。Nuxt 4.1.3 的 useFetch 已自行创建取消控制器并设置超时计时器。 该能力不能推及同版 useAsyncData，其他版本须按实际实现核对。
- FRAMEWORK · Nuxt 4.2 release notes（2026-12-27）。Nuxt 4.2 发布说明介绍了向 useAsyncData 处理器传递取消信号的能力。 处理器仍需将信号交给底层请求。
- FRAMEWORK · Nuxt 4.2.0 · useAsyncData source（2026-12-27）。Nuxt 4.2.0 的 useAsyncData 支持 timeout 并把组合信号传给处理器的第二个参数。 示例依赖 AbortSignal.timeout。在水合之外，默认缓存允许 watch 命中 static.data，命中后直接返回 success。refresh:manual 和 refresh:hook 跳过该静态缓存。
- FRAMEWORK · Nuxt 4.2.0 · client payload plugin（2026-12-27）。客户端跨路径导航时加载预渲染载荷，将数据写入 nuxtApp.static.data。 静态载荷按路由路径加载，不能随页码和筛选自动更新。
- FRAMEWORK · Nuxt 4.2.0 · experimental configuration（2026-12-27）。granularCachedData 默认开启，异步数据执行会在监听刷新时检查缓存。 示例用当前读取实例的 getCachedData 控制复用条件，保留项目的全局缓存配置。
- FRAMEWORK · Nuxt 4.7.1 · useAsyncData source（2026-12-27）。锁定版在水合之外仅为 initial 读取默认静态缓存。 首次进入时仍要验证参数。内置 watch 可合并进行中的读取，需及时取消旧请求时可直接调用已有实例的 refresh。
- FRAMEWORK · Nuxt — useFetch（2026-12-27）。Nuxt 4 的 useFetch 可通过 timeout 限制请求等待时间，默认未设置。锁定版本 4.7.1 将其交给 useAsyncData 并向请求传入组合信号。 示例截止时间来自项目选择。传入自定义处理器时还要继续向下传递 signal。
- FRAMEWORK · Nuxt 4 Official Docs — Data Fetching（2026-12-27）。通用渲染页面可用 useFetch 或 useAsyncData 将服务端数据交给水合阶段复用。裸调 $fetch 缺少这一步，可能重复请求。 客户端提交可使用 $fetch 或已有请求层。已在 setup 建立的读取实例可以从事件中触发 refresh。
- FRAMEWORK · Nuxt 4 Official Docs — useRequestHeaders & useState（2026-12-27）。浏览器端 useRequestHeaders 返回空对象。通过 useState 等可序列化状态传递经清洗的公开标识，可使两端的键和查询参数一致。 仅可向 useState 传递经清洗的公开展示标识，严禁序列化完整原始请求头、Cookie 或私有认证令牌。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。独立结果按影响结果的公开参数分键。只保留当前结果的单一列表可用固定键，监听全部相关参数并刷新。 两种方式都要保持服务端与水合端一致，排除过期响应。固定键只复用查询匹配的首次载荷，刷新读取最新输入。键不能代替授权或数据契约校验。

#### 人工评审要点

- 核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求
- 独立结果是否按所有影响结果的公开参数分键？单列表使用固定键时，是否监听全部相关参数并刷新，拒绝迟到结果？
- 从另一条路由进入预渲染页时，固定键是否只复用匹配当前查询的首次载荷？分别改页码和筛选，核对每次新请求、最终结果和失败重试。
- 同键调用是否确实要共享状态，处理器和处理选项是否一致？并排打开两项后，只刷新其中一项验证隔离。
- 使用处理器第二参 signal 和 timeout 的 useAsyncData 示例要求 Nuxt 4.2.0 起。两端是否支持 AbortSignal.timeout，旧版请求层能否取消并限制等待时间？
- 核对按钮点击和提交回调是否复用请求层或触发既有读取实例，避免临时创建 useFetch / useAsyncData 实例。
- 核对接口是否先在服务端完成字段授权，再由处理器或 pick、transform 裁剪展示字段。检查切换路由时不能显示上一个目标。

---

<a id="fe-ssr-004"></a>

### FE-SSR-004【强制】SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态

- **English**: Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context
- **Summary**: Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions and share reactive tree state via Svelte Context without stale initial-prop capture.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：Svelte 5.x；元框架：SvelteKit 3.x；场景：SvelteKit 服务端 load（+page.server.ts / +layout.server.ts）与通用 load 数据隔离；Svelte 5 组件树内使用 Context（setContext / getContext）管理请求级响应式状态及路由复用同步
- **验证与门禁**：类型检查 + 浏览器测试 + 人工评审（部分自动覆盖（需辅以测试/人工评审））
- **关联规则**：`FE-SSR-001`、`FE-SVELTE-001`、`FE-SEC-002`、`FE-API-001`、`FE-ENG-003`

#### 正文规定

**服务端共享模块不得保存用户或请求状态。** 模块级 `let`、`writable` 或 `$state` 在复用同一进程或运行时实例的请求之间可能共享。无论从钩子、加载函数还是 SSR 组件写入，都不能让下一个请求读到当前人的会话、筛选条件或私有查询结果。

1. **按请求读取。** 数据库、私有服务或 `locals` 身份的读取留在服务端：在 `+page.server.ts`/`+layout.server.ts` 的 `load` 里调已授权服务，只返回页面需要的可序列化字段，不写全局状态。服务端端点同样隔离请求。
2. **按组件树共享。** 层级较浅可直接传入页面数据。需要多层共享可写状态时，在组件同步初始化期间为当前渲染树创建实例，使用 `setContext` 注入，后代用 `getContext` 读取。组件可能在同路由导航时复用，向容器传递 `() => data.viewer` 等 getter，让读取跟随当前页面数据。
3. **决定哪些状态值得保留。** 可分享的筛选、排序、分页放 URL。短期草稿要随后退恢复的，先核对敏感性和用户边界再定存放位置，不得默认落模块级变量。本例只保留本批数据内的临时筛选，收到新数据对象后重新使用页面初值。

导入路径别名（SvelteKit 3 移除默认 `$lib`、`#lib/*` 映射与扩展名）属工具链配置，见 `FE-ENG-003`。

#### 原因与典型错误后果

在开发机单人自测时，开发者将 `export const sessionState = $state({ user: null })` 写在 `src/lib/session.svelte.ts` 并于 `+layout.svelte` 里写入 `sessionState.user = data.user`，单人访问看起来一切正常。但部署到 Node.js 或复用运行时实例的生产环境后，并发请求会同时读写同一个 `sessionState` 对象：

- **严重越权与隐私泄露**：用户 A 的页面在服务端流式渲染或 `await` 间隙被用户 B 改写了 `sessionState.user`，导致用户 A 收到包含用户 B 账号信息与私有数据的 HTML；
- **同路由复用时状态陈旧**：在 `+page.svelte` 顶层一次性读取 `data.viewer` 与 `data.initialKeyword` 传入普通类字段，当用户从 `/rules?q=a` 导航到 `/rules?q=b` 或切换视图身份时，复用中的组件仍停留在旧快照，并触发 `state_referenced_locally` 编译提示；
- **组件单测与水合错乱**：全局模块状态在请求与测试间残留，导致测试顺序敏感、首屏闪变与水合异常。

#### 正例

以下三段代码使用显式相对路径，在锁定 `@sveltejs/kit@3.5.2` + `svelte@5.61.1` 的最小工程（配合 `src/app.d.ts` 中 `App.Locals` 声明及示意服务端查询模块 `src/lib/server/rules-service.ts`）中可直接通过 `svelte-check`（零告警）与 `vite build`。导入别名配置见 `FE-ENG-003`。

```ts
// src/routes/rules/+page.server.ts — 纯服务端 load，基于 event.locals 按请求隔离并做 DTO 裁剪
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { listVisibleRules } from '../../lib/server/rules-service';

export const load: PageServerLoad = async ({ locals, url }) => {
  // 鉴权失败显式报错：禁止 session 为空时静默回退到 'public' 等默认租户掩盖鉴权失效。
  // 仅当业务明确允许匿名公开租户时，才在此写显式匿名分支并注明依据。
  if (!locals.session) {
    error(401, '未登录或会话已失效');
  }
  const keyword = url.searchParams.get('q')?.trim() ?? '';
  const rules = await listVisibleRules({
    tenantId: locals.session.tenantId,
    keyword
  });

  return {
    viewer: { id: locals.session.userId, displayName: locals.session.displayName },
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
  private readonly getViewer: () => ViewerSummary;
  private readonly getPage: () => object;
  // 按本次页面数据的身份隔离，仅整体替换，不将页面对象转成深层代理。
  private draftOverride = $state.raw<{ readonly page: object; readonly value: string } | null>(
    null
  );

  public constructor(
    getInitialKeyword: () => string,
    getViewer: () => ViewerSummary,
    getPage: () => object
  ) {
    this.getPage = getPage;
    this.getInitialKeyword = getInitialKeyword;
    this.getViewer = getViewer;
  }

  public get viewer(): ViewerSummary {
    return this.getViewer();
  }

  public get keyword(): string {
    const base = this.getInitialKeyword();
    return this.draftOverride !== null && this.draftOverride.page === this.getPage()
      ? this.draftOverride.value
      : base;
  }

  public set keyword(value: string) {
    this.draftOverride = { page: this.getPage(), value };
  }

  public resetDraft(): void {
    this.draftOverride = null;
  }
}

const WORKSPACE_CTX_KEY = Symbol('rule-workspace-state');

export function createRuleWorkspaceContext(
  getInitialKeyword: () => string,
  getViewer: () => ViewerSummary,
  getPage: () => object
): RuleWorkspaceState {
  const instance = new RuleWorkspaceState(getInitialKeyword, getViewer, getPage);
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
    () => data.viewer,
    () => data
  );

  const visibleRules = $derived(
    data.rules.filter((rule) =>
      rule.title.toLowerCase().includes(workspace.keyword.trim().toLowerCase())
    )
  );
</script>

<section>
  <p>当前用户：{workspace.viewer.displayName}</p>
  <label>在已载入结果中筛选<input type="search" bind:value={workspace.keyword} /></label>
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
  // 违规三（附带）：未校验响应即 as 断言，违反 FE-API-001；本反例焦点是模块级共享状态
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
- 在身份 A 下将本地筛选改为不同的值，再让身份 B 以相同查询词返回新的页面数据。B 只显示路由初值。继续用新数据切回 A，先前草稿也不应复现。此场景需要验证组件复用时的行为，编译通过无法证明它。
- **人工评审边界**：静态语法检查无法自动区分深层工具模块顶层的 `$state` 或 `let` 缓存是否仅在纯浏览器事件中读写、还是会在服务端 SSR / `load` 阶段被并发请求触达，因此必须结合多账号并发 SSR 集成测试与架构边界评审兜底。

#### 依据与边界

- FRAMEWORK · SvelteKit Official Docs — State Management（2026-12-27）。SvelteKit 官方 State Management 指南严禁在服务端共享模块变量中保存用户或请求状态，要求通过纯 load 函数返回按请求隔离的数据，并通过 Svelte Context 在组件树共享页面响应式状态，同时提醒页面在同路由导航复用时组件状态会被保留。 本条聚焦 SvelteKit SSR/多请求服务端隔离与页面状态传递；纯客户端交互态与临时 UI 状态仍须遵循 Svelte 5 Runes 原则（见 FE-SVELTE-001）。
- FRAMEWORK · SvelteKit — Loading data（2026-12-27）。服务端 load 依据当次请求读取数据，返回页面需要的结果。 每次返回新页面数据时，本例重新使用该批次的筛选初值。
- FRAMEWORK · Svelte — $state（2026-12-27）。在组件树局部状态内使用 $state.raw 保存整次赋值的草稿及其所属页面数据引用。 示例用每批全新页面数据作为短期筛选草稿的寿命边界，不能代替需保存的业务草稿。
- FRAMEWORK · Svelte 5 Official Docs — $derived & Runes（2026-12-27）。以纯 $derived 按页面当前数据和本地筛选条件计算可见记录。 适用于 Svelte 5 + SvelteKit 3 组合栈；Svelte 4 存量工程需对 writable store 遵守同等的“禁止模块级服务端用户态”原则。

#### 人工评审要点

- 核对 src/lib/*.svelte.ts、*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据
- 核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象
- 核对通过 setContext 注入的页面状态在同路由复用（如 URL 查询参数或 viewer 变化）时是否通过响应式 getter 或显式重置策略跟随新 data 更新，避免 state_referenced_locally 导致旧数据残留

---

<a id="fe-ssr-005"></a>

### FE-SSR-005【强制】区分请求内复用、共享缓存与浏览器保留的个性化页面

- **English**: Separate request reuse, shared caches and personal page state
- **Summary**: Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；场景：同一路径根据访问者、租户、权限或地区返回不同的服务端页面和导航数据
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-001`、`FE-SSR-007`、`FE-SEC-002`

#### 正文规定

对每份响应先回答“下一位访问者能否直接读到这一份”。先在服务端按当前身份授权并裁剪字段。个性化 HTML、序列化数据和站内导航响应不得通过共享缓存发给其他访问者。相同请求内合并重复读取，不代表可将结果跨请求复用。

逐层核对，每层都要落到具体检查上，不能只写“逐层核对”：

- **HTTP 代理/CDN 层**：个性化响应声明 `Cache-Control: private` 或 `no-store`；个性化响应默认不进共享缓存；确需共享时，缓存键必须包含全部区分维度，且 `Vary` 覆盖实际参与区分的请求头（如 `Cookie`、`Authorization`、语言）——但靠 `Vary: Cookie` 隔离个性化响应命中率近乎为零、投毒面又大，只能算兜底，不能当常规方案；带 `Set-Cookie` 的响应不得被共享缓存存储复用。
- **框架数据缓存层**（如 Next.js fetch/Data Cache、Nuxt payload 与异步数据缓存、SvelteKit load 序列化结果）：缓存键或标签必须含身份/租户维度，或明确只缓存公开数据；请求内去重（同一请求合并重复读取）的键同样须含身份，不得跨请求复用去重结果。
- **预渲染/静态输出层**：禁止把私有查询纳入无身份隔离的静态输出；预渲染页面若含个性化片段，该片段必须改为请求时读取或客户端按身份拉取。
- **浏览器路由/预取缓存层**（如 Next.js Router Cache、客户端导航与预取结果）：退出、切换租户或权限收回时必须失效或清空，阻止在途回调恢复旧视图，后退不得展示上一身份的明细，必要时重新读取当前权限。

#### 原因与典型错误后果

两次请求即使各用一个独立的服务端容器，上游缓存仍可能按相同路径返回首次渲染的正文。反过来，服务器每次都正确授权，浏览器也可能在返回上一页时展示此前留在内存里的明细。

#### 正例

此处是由应用直接控制响应头的私有明细端点。调用方已鉴权，只传入允许显示的字段。设计规定不在 HTTP 缓存保留该响应。

```ts
function orderSummary(order: { id: string; status: string }): Response {
  return Response.json(
    { id: order.id, status: order.status },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
```

#### 反例

相同的 `/me/orders` 由身份决定内容，却向共享缓存声明可公开复用。

```ts
return Response.json(myOrders, {
  headers: { 'Cache-Control': 'public, s-maxage=300' }
});
```

#### 例外与检查边界

只含公开字典或通用布局的输出可以按地区和版本复用。允许浏览器私有缓存时，单独评估 `private` 与重验证。`no-cache` 允许存储，复用前必须验证。新增 `no-store` 也不能替代对既有缓存和应用内存的清理。

用两份隔离的测试会话依次访问相同路径，先 A 后 B，再交换顺序。对照实际响应头、命中记录、HTML 和导航数据，不能出现另一人的专属标记。随后在同一浏览器退出、换人、后退，再放行旧响应，旧标记仍不得出现。真实代理和账号切换需在目标环境另验。

#### 依据与边界

- STANDARD · RFC 9111 — HTTP Caching（2026-12-27）。不带参数的 private 禁止共享 HTTP 缓存存储，no-store 阻止缓存存储本次请求和响应，no-cache 要求重用前验证。 HTTP 指令无法控制组件内存和任意应用层缓存，也不构成授权。
- FRAMEWORK · Next.js Official Docs — Server and Client Components (App Router)（2026-12-27）。Next.js 服务端/客户端边界与序列化载荷决定哪些数据进入浏览器与路由缓存，个性化载荷不得被共享层复用。 框架缓存的具体键与失效行为以所用版本文档为准，本条的逐层核查清单属凌霄版工程要求。
- FRAMEWORK · Nuxt 4 Official Docs — Data Fetching（2026-12-27）。Nuxt SSR payload 会随页面下发并在客户端复用，payload 中不得混入其他访问者的私有数据。 同上，逐层清单为凌霄版要求。
- FRAMEWORK · SvelteKit — Loading data（2026-12-27）。SvelteKit load 返回值随页面序列化下发，客户端导航会复用已加载数据，身份切换时须失效重跑。 同上，逐层清单为凌霄版要求。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。个性化内容从共享输出中隔离，切换身份时清理旧视图和在途任务；逐层缓存核查清单（Vary、CDN 键、框架缓存、浏览器路由缓存）为凌霄版工程要求。 应用需要根据数据分类确认是否允许私有缓存。

#### 人工评审要点

- 同一路径在第二个会话访问时，首次 HTML、水合状态、预取和导航响应会分别命中哪份缓存？
- 双会话交错访问（先 A 后 B、再交换顺序）时，响应头、CDN/代理命中记录与 HTML 中是否出现对方专属标记？
- 退出后换人登录、浏览器后退、放行退出前在途的旧响应时，旧身份标记是否仍不出现？
- 每层缓存的键是否包含身份维度（或已声明 private/no-store），Vary 是否覆盖 Cookie/Authorization 等实际区分维度？
- 框架数据缓存、预渲染输出与浏览器路由/预取缓存分别由什么机制失效，权限收回时是否已触发？

---

<a id="fe-ssr-006"></a>

### FE-SSR-006【推荐】Next.js 页面按异步参数解析导航目标，加载期间保留退路

- **English**: Resolve Next.js page parameters before using a navigation target
- **Summary**: Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；组件框架：React 19.x；元框架：Next.js 16.x (App Router)；场景：从订单列表深链接进入某一页，或在同一路由切换筛选
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-002`、`FE-REACT-002`、`FE-ASYNC-001`

#### 正文规定

在 Next.js 16 App Router 服务端页面中，等待 `params` 和 `searchParams` 后再取值。明确单值、重复值、空串和越界时的处理。将解析后的目标同时用于查询、页码和选中状态，不能用路由参数代替资源授权。

慢路由可在相应段提供 `loading.tsx`：同段 `layout.tsx` 在 loading 边界之外、等待期间保持可见，嵌套段的 layout 在边界之内、会随等待被替换；把返回入口留在共享布局（边界外）才能在等待期间可用。等待新目标时不要把旧记录的操作按钮当作新记录的操作。针对失败提供重试或返回，和正常空结果分开处理。

#### 原因与典型错误后果

生成代码常把旧版同步读法带到新工程，或假定服务端 `searchParams` 含有 `.get()`——服务端解析结果是普通对象（重复项为数组），只有客户端 `useSearchParams()` 返回的 `URLSearchParams` 才有 `.get()`，两者类型不要混用。另一个常见问题是接受 `parseInt('2x')`，造成界面页码与服务端过滤条件不一致。

#### 正例

此界面约定页码只能出现一次，范围为 1 到 9999，缺省值为 1。`Orders` 在服务端依当前会话查询。非法参数的响应状态策略由产品约定并保持一致：本例返回普通段落（HTTP 200）提示并给返回入口；若产品约定非法目标应为 404，则改用 `notFound()`，不要同一站点两种口径混用。

```tsx
import Orders from './orders';

type Query = Record<string, string | string[] | undefined>;

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const { id } = await params; // 路由段参数同样是 Promise，等待后校验再查询
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return (
      <p>
        目标无效，<a href="/orders">返回列表</a>
      </p>
    );
  }
  const { page = '1' } = await searchParams;
  if (typeof page !== 'string' || !/^[1-9][0-9]{0,3}$/.test(page)) {
    return (
      <p>
        页码无效，<a href="/orders">返回第一页</a>
      </p>
    );
  }
  return <Orders id={id} page={Number(page)} />;
}
```

#### 反例

```tsx
const { page } = await searchParams;
const current = parseInt(String(page), 10) || 1;
return <Orders page={current} />;
```

#### 例外与检查边界

客户端页面可按 React 19 规则通过 `use` 读取传入的 Promise。多选筛选允许重复参数时应按数组处理。Pages Router 走自己的数据获取入口。

分别直达缺省、`?page=2`、`?page=2&page=3` 和 `?page=2x`。前两者显示第 1、2 页，后两者提示非法且不查订单。再延迟一次真实路由段请求，导航至另一段并放行旧请求，最终标题、地址和选中项必须对应最后一次导航。预取已完成时无需强求出现加载提示。

#### 依据与边界

- FRAMEWORK · Next.js App Router — page.js（2026-12-27）。App Router 页面参数是 Promise。searchParams 解析为普通对象，重复项可能为数组。 不适用于 Pages Router，也不把页面参数的类型套在客户端路由钩子上。
- FRAMEWORK · Next.js App Router — loading.js（2026-12-27）。loading 文件提供路由段的等待界面。导航可以中断，共享布局依然可交互。 要求保留退路是可用性选择，不规定统一骨架屏。

#### 人工评审要点

- 重复、空、非法和过大页码是否在直接访问和站内导航中使用同一策略？

---

<a id="fe-ssr-007"></a>

### FE-SSR-007【推荐】写入确认后按数据依赖刷新列表、详情与汇总

- **English**: Refresh dependent SSR views after a confirmed write
- **Summary**: Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures.
- **适用作用域**：宿主：browser / node / universal；阶段：authoring / ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；元框架：Next.js 16.x (App Router)、Nuxt 4.x、SvelteKit 3.x；场景：保存后详情已变，返回列表、角标或汇总页仍显示旧数据
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-003`、`FE-SSR-004`、`FE-API-002`、`FE-UX-001`、`FE-SSR-001`

#### 正文规定

先核对写入的业务回执，列出会变化的详情、筛选结果、总数与汇总。按各自的数据读取方式刷新，验证更新后的版本。已确认保存但读回失败时提示“已保存，列表刷新失败”，提供只读重试。写入结果未知时先查证，不能以刷新动作本身判定写入成功。

- Next.js App Router 的 `revalidatePath` 只能在 Server Action 或 Route Handler 中调用，禁止写进 Server Component 渲染期间（会报错）；传动态路由模式（如 `'/blog/[slug]'`）时须传第二个参数 `type`（`'page'` 或 `'layout'`）才能命中，具体路径不需 `type`。其他路径复用同一数据时，另行核对共享标签：Next.js 16 的 `revalidateTag` 必须传第二个参数 profile（如 `revalidateTag(tag, 'max')`，单参旧签名已弃用、TypeScript 下报错）；写入后要自己立刻看到新值，用仅 Server Action 可调用的 `updateTag(tag)`，不要拿 `revalidateTag` 冒充即时失效。Route Handler 标记路径并不代表浏览器已经取到新值：服务端失效解决“下次读取取新值”，当前浏览器已打开页面的即时更新靠 `router.refresh()` 或客户端数据失效，两者分工不要混淆。
- Nuxt 优先刷新已取得的异步数据实例，需要跨组件刷新时用与读取端一致的键。不要对每个局部变更都全站重取。
- SvelteKit 使用自定义读取器时，可在 `load` 中登记依赖，客户端使同一标识失效；`invalidate` 来自 `$app/navigation`，只能在客户端调用，服务端模块误引会报错，须把调用点放在浏览器事件/回调中并标注边界。确认默认表单增强是否已经刷新，避免重复执行。

#### 原因与典型错误后果

一张待审批订单完成审批后，详情状态变了，还应离开待审批列表并减少角标。若失效范围只含详情路径，运营人员返回队列时还可能重复操作。

#### 正例

SvelteKit 页面和布局的两个读取函数分别登记 `depends('orders:queue')`。下面是页面端的例子，`readQueue` 对当前身份做授权并返回最小字段。

```ts
// +page.server.ts
import type { PageServerLoad } from './$types';
import { readQueue } from './queue.server';

export const load: PageServerLoad = async ({ depends, locals }) => {
  depends('orders:queue');
  // 只传最小身份字段，不整包传 locals（协同 FE-SSR-001/004）
  return { queue: await readQueue({ tenantId: locals.tenantId, userId: locals.userId }) };
};
```

浏览器在收到审批成功回执后触发刷新。调用方还需核对页面的加载结果与回执版本，失败时只重试读取。

```ts
// 仅客户端调用（浏览器事件回调中）；服务端模块禁止导入 $app/navigation
import { invalidate } from '$app/navigation';

export function refreshQueue() {
  return invalidate('orders:queue');
}
```

#### 反例

当前页只声明了 `depends('orders:queue')`，刷新详情标识不会命中队列，列表仍是旧数据：

```ts
// 违规：失效标识与 load 中 depends 登记的标识不一致，队列不会重跑
await invalidate('orders:detail');
// 合规对照：await invalidate('orders:queue');
```

#### 例外与检查边界

没有持久写入的格式校验无需广播失效。允许延迟一致的报表应标明统计截止点和刷新条件，不能将旧版本说成当前版本。

用同一订单同时观察详情、队列和角标。确认审批只提交一次，再让首次队列读回失败。点击重试应新增读取且不增加审批请求。恢复后订单从队列移除，角标减少一，后退和刷新结果一致。需要接入真实业务读写路径验证。

#### 依据与边界

- FRAMEWORK · Next.js App Router — revalidatePath（2026-12-27）。revalidatePath 针对服务端路径。Route Handler 标记后在后续访问时重验，其他路径上的同一数据需要单独考虑。 仅针对 App Router，不能假定不同入口和其他页面同时更新。
- FRAMEWORK · Nuxt 4 — refreshNuxtData（2026-12-27）。可用 refreshNuxtData 按键触发刷新，持有原实例时优先用对应 refresh。 刷新 Nuxt 数据并不自动清理上游代理缓存。
- FRAMEWORK · SvelteKit — Loading data（2026-12-27）。load 可用 depends 声明依赖，客户端使用匹配的 invalidate 使相关加载函数重跑。 用于当前页面的加载依赖，不能替代服务端缓存清理。
- FRAMEWORK · SvelteKit — Form actions（2026-12-27）。SvelteKit 默认表单增强在成功后执行失效处理。 自定义回调需要核对是否保留了默认行为，避免重复刷新。

#### 人工评审要点

- 哪些路由或异步键展示同一笔写入？写已确认但读回失败时，恢复入口会不会重复写入？

---

<a id="fe-ssr-008"></a>

### FE-SSR-008【强制】SSR 首屏与客户端首次水合输出必须确定性一致

- **English**: Keep SSR first paint and first client hydration output deterministically identical
- **Summary**: Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render.
- **适用作用域**：宿主：browser / node / worker / universal；阶段：ssr / hydration / client-runtime；语言：typescript / javascript（TypeScript 6.0 / ES2022+）；场景：通用渲染（Universal SSR）应用的服务端首屏 HTML 生成与客户端水合
- **验证与门禁**：人工评审（仅人工评审）
- **关联规则**：`FE-SSR-001`、`FE-SSR-002`、`FE-SSR-003`、`FE-SSR-004`

#### 正文规定

1. **保证 SSR 首屏 HTML 与客户端首次水合（Hydration）渲染输出完全一致**：
   - **禁止**在首屏同步渲染逻辑中直接依赖非确定性表达式，包括 `Math.random()`、`Date.now()`、未传入固定 `locale` 与 `timeZone` 的 `toLocaleString()` / `toLocaleDateString()`；
   - **禁止**在首屏同步渲染分支中依据 `typeof window !== 'undefined'`、`window.innerWidth`、`navigator.language` 或 `localStorage` 输出与服务端不一致的标签结构、文本内容或属性。
2. **浏览器专属能力采用“确定性首帧 + 挂载后渐进增强”**：
   - 必须依赖浏览器 API 计算的内容（如客户端本地时区相对时间、本地存储偏好、实测元素尺寸），在服务端与客户端首次水合阶段必须渲染一致的确定性初始态（例如固定 UTC/透传时区、或中性占位态），待客户端水合与挂载完成后再在客户端副作用钩子中更新；
   - 若涉及主题等避免首屏闪烁的偏好，应通过服务端可读的 HTTP Cookie 透传并在服务端与客户端采用完全一致的初始值，而不是仅读 `localStorage`。

服务端请求上下文隔离见 `FE-SSR-001`，与本条分别检验：隔离对了不代表首帧确定，首帧确定也不代表没串号。

#### 原因与典型错误后果

- **水合错配**。首帧文本或属性不同，可能触发框架告警、节点重建或内容闪动。是否恢复、重建哪些节点取决于框架与具体差异；错配还会掩盖真实的服务端/客户端数据分叉，让排障者分不清是时区问题还是数据问题。

#### 正例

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

#### 反例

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

#### 例外与检查边界

- **纯客户端渲染（CSR）页面**：明确关闭 SSR 的纯浏览器单页应用不涉及水合过程，但若未来升级为 SSR 仍须重构首帧确定性。
- **局部显式客户端占位**：个别无法服务端渲染的第三方重交互组件（如 WebGL 画布、纯浏览器地图），应通过元框架官方的纯客户端边界包装并在服务端输出与首帧尺寸一致的占位容器，避免盲目在任意节点关闭水合告警掩盖真正错配。

- **当前校验状态（`manual-only`）**：本仓库在三个隔离 SSR 样板（`examples/react-next/`、`examples/vue-nuxt/`、`examples/svelte-kit/`）中通过 `scripts/verify-examples.mjs` 执行 Chromium 水合验收；时区/视口导致的水合分叉无法由根仓通用静态 lint 自动判定。
- **下游工程补充手段与覆盖边界**：下游 SSR 工程应在 Playwright 真实浏览器测试中监听 `page.on('console')` 与 `page.on('pageerror')` 断言零 Hydration Mismatch 告警（且切换不同系统时区测试）。

#### 依据与边界

- FRAMEWORK · Nuxt 4 Official Docs — Data Fetching（2026-12-27）。Nuxt 4 数据获取文档说明通用渲染须依赖服务端序列化 Payload 保持服务端首屏与客户端首次水合数据一致，避免两端产出分叉。 用于佐证 SSR Payload 与客户端首屏水合一致性的跨框架要求；Nuxt 专属组合式 API 规范另见 FE-SSR-003。
- LX · 现代前端开发手册（凌霄版）工程治理决策（2026-12-27）。凌霄版将“零非确定性首屏水合错配”列为所有 SSR/通用渲染工程的强制红线；随机数/日期导致水合错配的判定属凌霄版工程要求，框架来源只支撑序列化与 Payload 一致性。 适用于所有具备服务端渲染与客户端水合环节的 Web 应用；纯 SPA（关闭 SSR）与纯静态无用户态离线生成站点按适用范围裁剪。

#### 人工评审要点

- 核对组件首屏同步渲染路径中是否直接调用 Date.now()、Math.random() 或未显式固定 locale 与 timeZone 的日期/数字格式化方法
- 核对首屏渲染分支是否以 typeof window !== undefined、window.innerWidth 或 localStorage 读取直接改变初始 DOM 结构或文本，导致水合错配
- 核对开发态与生产预发环境控制台是否出现任何 Hydration mismatch 警告

---
