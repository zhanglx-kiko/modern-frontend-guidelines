---
id: FE-SSR-004
titleZh: SvelteKit 服务端禁止模块共享用户态并通过 load 与 Context 隔离页面状态
titleEn: Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context
summaryEn: 'Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions, use valid relative or configured #lib imports (since $lib is removed), and share reactive tree state via Svelte Context without stale initial-prop capture.'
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
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Svelte
      version: '5.x'
  metaFrameworks:
    - name: SvelteKit
      version: '3.x'
  scenarios:
    - SvelteKit 服务端 load（+page.server.ts / +layout.server.ts）与通用 load 数据隔离
    - Svelte 5 组件树内使用 Context（setContext / getContext）管理请求级响应式状态及路由复用同步
sources:
  - key: sveltekit-form-actions
    basis: 'SvelteKit 支持通过原生 POST 调用命名 action，也支持自定义提交监听并用 $app/forms 的 deserialize 还原结果。'
    boundary: '本仓仅校验清单。身份、清单和状态的核对及取消、超时策略由应用负责，浏览器收藏不代表服务端持久化。'
  - key: sveltekit-state-management
    basis: 'SvelteKit 官方 State Management 指南严禁在服务端共享模块变量中保存用户或请求状态，要求通过纯 load 函数返回按请求隔离的数据，并通过 Svelte Context 在组件树共享页面响应式状态，同时提醒页面在同路由导航复用时组件状态会被保留。'
    boundary: '本条聚焦 SvelteKit SSR/多请求服务端隔离与页面状态传递；纯客户端交互态与临时 UI 状态仍须遵循 Svelte 5 Runes 原则（见 FE-SVELTE-001）。'
  - key: sveltekit-load-and-lib
    basis: 'SvelteKit 3（本仓锁定实测 @sveltejs/kit@3.5.2）已移除旧版默认 $lib 别名（直接导入将报 module_removed_lib），项目须使用显式相对路径或在 package.json 显式配置 Node subpath imports（"#lib/*": "./src/lib/*"）。'
    boundary: '适用于 SvelteKit 3.x；若未在 package.json 显式配置 imports，严禁假定 #lib 可直接使用；存量 SvelteKit 2 工程升级前须参考官方迁移指南。'
  - key: svelte-runes-derived
    basis: 'Svelte 5 官方 Runes 文档说明模块顶层 $state 在服务端同样属于模块作用域共享内存；在组件初始化阶段通过 getter 注入 Context 实例可同时满足每请求隔离与路由复用时的响应式同步，避免 state_referenced_locally 静态快照陷阱。'
    boundary: '适用于 Svelte 5 + SvelteKit 3 组合栈；Svelte 4 存量工程需对 writable store 遵守同等的“禁止模块级服务端用户态”原则。'
verification:
  methods:
    - type
    - browser
    - manual
  coverage: partial
  coverageSummary: '本仓一方面在隔离样板 examples/svelte-kit/（Svelte 5.61.1 + SvelteKit 3.5.2）中通过 svelte-check、eslint-plugin-svelte、构建与并发 SSR/Chromium 验收；另一方面通过 tests/unit/doc-examples.test.ts 直接提取本条正例三段源码在锁定 @sveltejs/kit@3.5.2 最小工程中执行真实 svelte-check（零告警）与 vite build。深层工具文件隐蔽模块写入仍须代码评审兜底。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/doc-examples.test.ts
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对 src/lib/*.svelte.ts、*.ts 及路由文件中是否存在模块顶层可变用户态（let、writable store 或模块顶层 $state）并在 SSR/load 期间写入当前请求数据'
    - '核对 +page.server.ts 与 +layout.server.ts 的 load 函数是否保持无全局副作用，仅依赖 event.locals/params/url/fetch 返回经过字段裁剪的可序列化对象'
    - '核对 SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的 #lib 映射，未残留已移除的 $lib 默认导入'
    - '核对通过 setContext 注入的页面状态在同路由复用（如 URL 查询参数或 viewer 变化）时是否通过响应式 getter 或显式重置策略跟随新 data 更新，避免 state_referenced_locally 导致旧数据残留'
exceptions:
  allowed: true
  summary: '服务端模块顶层严禁保存任何用户态或请求态，不设豁免；仅与用户身份完全无关的只读常量或明确只在纯浏览器端执行（browser 守卫或客户端事件后）的本地交互状态不构成服务端串号。'
  conditions:
    - '纯只读静态配置常量或无用户维度的公共只读元数据可驻留模块顶层'
    - '仅在浏览器客户端挂载后（如 $effect 或用户点击事件内）读取与修改、且绝不在 SSR 渲染和 load 阶段触碰的纯浏览器交互辅助状态，仍建议优先以 Context 封装以提高多实例测试隔离度'
  approvalAndVerification: '任何涉及身份会话与页面上下文共享的路由须通过并发多账号 SSR 集成测试，验证同时渲染不同会话页面时返回 HTML 与水合数据完全隔离。'
relatedRules:
  - FE-SSR-001
  - FE-SVELTE-001
  - FE-SEC-002
keywords:
  zh:
    - SvelteKit状态管理
    - 禁止服务端模块共享状态
    - load请求隔离
    - Svelte Context
    - setContext与getContext
    - Svelte 5 Runes隔离
  en:
    - sveltekit state management
    - no shared server state
    - load function isolation
    - svelte context
    - setContext getContext
    - svelte 5 runes ssr
---

## 正文规定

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

## 原因与典型错误后果

在开发机单人自测时，开发者将 `export const sessionState = $state({ user: null })` 写在 `src/lib/session.svelte.ts` 并于 `+layout.svelte` 里写入 `sessionState.user = data.user`，单人访问看起来一切正常。但部署到 Node.js 或复用运行时实例的生产环境后，并发请求会同时读写同一个 `sessionState` 对象：

- **严重越权与隐私泄露**：用户 A 的页面在服务端流式渲染或 `await` 间隙被用户 B 改写了 `sessionState.user`，导致用户 A 收到包含用户 B 账号信息与私有数据的 HTML；
- **同路由复用时状态陈旧**：在 `+page.svelte` 顶层一次性读取 `data.viewer` 与 `data.initialKeyword` 传入普通类字段，当用户从 `/rules?q=a` 导航到 `/rules?q=b` 或切换视图身份时，复用中的组件仍停留在旧快照，并触发 `state_referenced_locally` 编译提示；
- **组件单测与水合错乱**：全局模块状态在请求与测试间残留，导致测试顺序敏感、首屏闪变与水合异常。

## 正例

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

## 反例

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

## 例外与不适用条件

- **零豁免边界**：服务端进程内共享模块变量保存用户态或请求态属于严重安全缺陷，**不允许任何业务豁免**。
- **纯只读静态常量**：不含用户或请求上下文的只读常量（如静态枚举、固定字典表）可以定义在模块顶层。
- **纯静态预渲染（`prerender = true` 且无用户态）**：完全离线构建生成静态 HTML 且无个性化身份数据的文档页面，不存在运行时多用户并发串号，但仍建议保持 `load` 纯粹无副作用与 Context 封装。

## 检查方式与覆盖边界

- **自动化构建与隔离样板验收（`partial`）**：
  - `tests/unit/doc-examples.test.ts` 直接提取本条正例三段源码，置入引用本仓锁定 `@sveltejs/kit@3.5.2` + `svelte@5.61.1` 的临时最小工程并补齐 `src/app.d.ts` 与示意 `rules-service.ts`，运行真实 `svelte-check`（断言零错误且零 `state_referenced_locally` 告警）与 `vite build`；
  - 本仓隔离样板 `examples/svelte-kit/` 在 `scripts/verify-examples.mjs` 中通过 `svelte-check`、`eslint-plugin-svelte`、单测、Node 适配器构建、并发 SSR 请求隔离与 Chromium 行为实测。
- **人工评审边界**：静态语法检查无法自动区分深层工具模块顶层的 `$state` 或 `let` 缓存是否仅在纯浏览器事件中读写、还是会在服务端 SSR / `load` 阶段被并发请求触达，因此必须结合多账号并发 SSR 集成测试与架构边界评审兜底。
