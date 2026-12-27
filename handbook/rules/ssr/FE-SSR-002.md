---
id: FE-SSR-002
titleZh: Next.js App Router 默认使用 Server Components 并将客户端边界下沉至叶节点
titleEn: "Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes"
summaryEn: "In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router."
level: 强制
chapter: '11'
domain: SSR
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: React
      version: '19.x'
  metaFrameworks:
    - name: Next.js
      version: '16.x (App Router)'
  scenarios:
    - Next.js App Router（app/ 目录）的布局、页面与 Server/Client 组件边界拆分
    - Server Components 向 Client Components 跨网络边界传递裁剪后的序列化 Props
sources:
  - key: nextjs-app-server-client
    basis: "Next.js 16 官方 App Router Server and Client Components 文档明确规定 app/ 下的 layout 与 page 默认为 Server Components，仅在需要交互状态/浏览器 API 的最小边界文件顶部声明 'use client'，且跨边界 props 必须可序列化并避免暴露服务端敏感信息。"
    boundary: "本条严格限定于 Next.js App Router（app/ 目录），不适用于 Pages Router（pages/ 目录）；Pages Router 不存在 React Server Components 与 'use client' 模块边界语义。"
  - key: lx-engineering-policy
    basis: '凌霄版强制要求 Server -> Client 边界执行最小 DTO 字段投影，并在纯服务端敏感模块使用 server-only 守卫（该包为 Next.js 官方推荐的构建期守卫，本仓未单独登记其来源），防止数据库记录、内部凭证或不可序列化对象意外泄露至浏览器载荷。'
    boundary: '属于 Next.js App Router 安全与性能工程基线；静态分析无法替代对 RSC Payload 明文内容的抽样审计。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工评审、构建产物分析与浏览器载荷核验；下游 Next.js 16 App Router 工程需结合构建检查、server-only 守卫与 RSC Payload 审计共同验证。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - "核对 app/ 下的根 layout.tsx 与整页 page.tsx 是否保持为 Server Components，未随意在顶层添加 'use client' 导致整棵静态子树被打包进客户端 JS"
    - "核对交互外壳组件（如弹窗、侧栏、Provider）是否通过 children 插槽接收服务端渲染好的子组件，而非在 'use client' 模块中直接 import Server Component"
    - "核对传给 'use client' 组件的所有 props 是否做了最小字段投影（DTO 裁剪），确保无密码哈希、内部 token、数据库原始行对象或不可序列化类实例/函数"
    - "核对含数据库连接、私有密钥或鉴权逻辑的纯服务端辅助模块是否引入 import 'server-only' 防止被客户端组件误导入"
exceptions:
  allowed: true
  summary: '本规则仅适用于 Next.js App Router，不适用于 Pages Router；极少数整页为重型浏览器画布的路由允许以客户端叶容器承载主画布，但外层路由壳与元数据仍应留在服务端。'
  conditions:
    - "使用 Next.js Pages Router（pages/ 目录）的存量工程或路由不适用本条 RSC 与 'use client' 边界约束，应遵循 Pages Router 的 getServerSideProps/getStaticProps 序列化与脱敏规则"
    - "全局主题或状态 Context Provider 需标记 'use client'，但必须接收 children: React.ReactNode 插槽，确保被包裹的页面子树继续保持为 Server Components"
  approvalAndVerification: '大面积客户端边界（如富文本编辑器或画布工作台）需在 PR 评审中说明理由，并通过构建产物体积检查与 RSC 响应载荷检查确认无敏感字段与多余服务端依赖打包进浏览器。'
relatedRules:
  - FE-SSR-001
  - FE-SSR-008
  - FE-REACT-001
  - FE-SEC-002
keywords:
  zh:
    - Next.js App Router
    - Server Components
    - use client边界
    - 跨边界序列化
    - DTO最小投影
    - Pages Router区分
  en:
    - nextjs app router
    - react server components
    - use client boundary
    - props serialization
    - server-only guard
    - pages router distinction
---

## 正文规定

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

## 原因与典型错误后果

在 Next.js App Router 中，`'use client'` 定义的是**网络与打包模块边界**：一旦在高层布局或整页顶部声明 `'use client'`，该文件及其静态 `import` 子树中的全部子组件和依赖库都会被打包下载并水合到浏览器（经 `children` 插槽传入的服务端子树不在此列），导致客户端 JS 体积急剧膨胀、TBT/INP 指标劣化。

更严重的是安全风险：Server Component 传递给 Client Component 的所有 props 都会被序列化进页面 HTML / RSC Payload 明文下发给浏览器。即使 Client Component 的 JSX 里只渲染了 `user.displayName`，只要父级把整条 `dbUser` 对象作为 prop 传了下去，对象中携带的敏感字段也会完整暴露在网络响应源码中，构成严重的信息泄露缺陷（关联 `FE-SEC-002`）。

## 正例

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

## 反例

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

## 例外与不适用条件

- **Next.js Pages Router 不适用**：位于 `pages/` 目录的传统 Pages Router 页面不存在 React Server Components 边界与 `'use client'` 指令，其数据隔离应通过 `getServerSideProps` 返回最小序列化对象来保障。
- **全局 Client Context Provider**：需要包裹整棵应用的客户端状态 Provider 须声明 `'use client'`，但必须通过 `children` 插槽接收外层 Server Layout 传入的子树，避免把下游页面转化为客户端组件。

## 检查方式与覆盖边界

- **当前校验状态（`manual-only`）**：本仓库在隔离样板 `examples/react-next/`（Next.js `16.5.2` + React `19.3.1` App Router）中通过 `typecheck`、单测、生产构建与 `scripts/verify-examples.mjs` 验证 Server/Client Component 边界与首屏 SSR HTML；全仓规则层面仍以人工代码评审与构建/载荷验证为准。
- **下游工程补充手段与覆盖边界**：下游 Next.js 16 App Router 工程应启用 `server-only` 包在构建期拦截误导入，在 CI 中监控各路由 First Load JS 体积回归，并在联调与安全审查时直接检查浏览器 Network 面板中的 HTML 与 RSC Payload，确认零敏感字段泄露；静态类型检查本身不会阻止将“合法存在但属于敏感内部字段”的属性传给 Client Component，必须依靠显式 DTO 类型与人工评审把关。
