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
  - key: sveltekit-state-management
    basis: 'SvelteKit 官方 State Management 指南严禁在服务端共享模块变量中保存用户或请求状态，要求通过纯 load 函数返回按请求隔离的数据，并通过 Svelte Context 在组件树共享页面响应式状态，同时提醒页面在同路由导航复用时组件状态会被保留。'
    boundary: '本条聚焦 SvelteKit SSR/多请求服务端隔离与页面状态传递；纯客户端交互态与临时 UI 状态仍须遵循 Svelte 5 Runes 原则（见 FE-SVELTE-001）。'
  - key: sveltekit-load-and-lib
    basis: 服务端 load 依据当次请求读取数据，返回页面需要的结果。
    boundary: 每次返回新页面数据时，本例重新使用该批次的筛选初值。
  - key: sveltekit-package-imports
    basis: 'SvelteKit 3 已移除旧版默认 $lib 别名，未另配别名时导入将报 module_removed_lib。可用显式相对路径或在 package.json 配置子路径映射（"#lib/*": "./src/lib/*"）。'
    boundary: '适用于 SvelteKit 3.x；若未在 package.json 显式配置 imports，严禁假定 #lib 可直接使用；存量 SvelteKit 2 工程升级前须参考官方迁移指南。'
  - key: svelte-state-raw
    basis: '在组件树局部状态内使用 $state.raw 保存整次赋值的草稿及其所属页面数据引用。'
    boundary: '示例用每批全新页面数据作为短期筛选草稿的寿命边界，不能代替需保存的业务草稿。'
  - key: svelte-runes-derived
    basis: '以纯 $derived 按页面当前数据和本地筛选条件计算可见记录。'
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
  allowed: false
  summary: '服务端模块顶层严禁保存任何用户态或请求态，不设豁免（allowed=false）；以下 conditions 不是豁免，而是本就不属于服务端用户态的情形。'
  conditions:
    - '非豁免情形：纯只读静态配置常量或无用户维度的公共只读元数据可驻留模块顶层'
    - '非豁免情形：仅在浏览器客户端挂载后（如 $effect 或用户点击事件内）读取与修改、且绝不在 SSR 渲染和 load 阶段触碰的纯浏览器交互辅助状态，仍建议优先以 Context 封装以提高多实例测试隔离度'
  approvalAndVerification: '任何涉及身份会话与页面上下文共享的路由须通过并发多账号 SSR 集成测试，验证同时渲染不同会话页面时返回 HTML 与水合数据完全隔离。'
relatedRules:
  - FE-SSR-001
  - FE-SVELTE-001
  - FE-SEC-002
  - FE-API-001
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

**服务端共享模块不得保存用户或请求状态。** 模块级 `let`、`writable` 或 `$state` 在复用同一进程或运行时实例的请求之间可能共享。无论从钩子、加载函数还是 SSR 组件写入，都不能让下一个请求读到当前人的会话、筛选条件或私有查询结果。

1. **按请求读取。** 数据库、私有服务或 `locals` 身份的读取留在服务端：在 `+page.server.ts`/`+layout.server.ts` 的 `load` 里调已授权服务，只返回页面需要的可序列化字段，不写全局状态。服务端端点同样隔离请求。
2. **按组件树共享。** 层级较浅可直接传入页面数据。需要多层共享可写状态时，在组件同步初始化期间为当前渲染树创建实例，使用 `setContext` 注入，后代用 `getContext` 读取。组件可能在同路由导航时复用，向容器传递 `() => data.viewer` 等 getter，让读取跟随当前页面数据。
3. **决定哪些状态值得保留。** 可分享的筛选、排序、分页放 URL。短期草稿要随后退恢复的，先核对敏感性和用户边界再定存放位置，不得默认落模块级变量。本例只保留本批数据内的临时筛选，收到新数据对象后重新使用页面初值。
4. **核对导入路径。** SvelteKit 3.x 不再默认提供 `$lib`。未另配别名时继续导入会触发 `module_removed_lib`。可使用相对路径，或确认 `package.json` 已含 `"imports": { "#lib/*": "./src/lib/*" }` 后使用 `#lib/*`，且导入必须带文件扩展名、源文件是 `.ts` 也写 `.js`（如 `#lib/server/rules-service.js`）：省掉扩展名时 `vite build` 能过、`svelte-check` 会报找不到模块。脚手架可代为配置，不能假定所有项目都有映射。

## 原因与典型错误后果

在开发机单人自测时，开发者将 `export const sessionState = $state({ user: null })` 写在 `src/lib/session.svelte.ts` 并于 `+layout.svelte` 里写入 `sessionState.user = data.user`，单人访问看起来一切正常。但部署到 Node.js 或复用运行时实例的生产环境后，并发请求会同时读写同一个 `sessionState` 对象：

- **严重越权与隐私泄露**：用户 A 的页面在服务端流式渲染或 `await` 间隙被用户 B 改写了 `sessionState.user`，导致用户 A 收到包含用户 B 账号信息与私有数据的 HTML；
- **同路由复用时状态陈旧**：在 `+page.svelte` 顶层一次性读取 `data.viewer` 与 `data.initialKeyword` 传入普通类字段，当用户从 `/rules?q=a` 导航到 `/rules?q=b` 或切换视图身份时，复用中的组件仍停留在旧快照，并触发 `state_referenced_locally` 编译提示；
- **组件单测与水合错乱**：全局模块状态在请求与测试间残留，导致测试顺序敏感、首屏闪变与水合异常。

## 正例

以下三段代码使用显式相对路径，在锁定 `@sveltejs/kit@3.5.2` + `svelte@5.61.1` 的最小工程（配合 `src/app.d.ts` 中 `App.Locals` 声明及示意服务端查询模块 `src/lib/server/rules-service.ts`）中可直接通过 `svelte-check`（零告警）与 `vite build`。若项目希望改用 `#lib/*`，须先在 `package.json` 添加 `"imports": { "#lib/*": "./src/lib/*" }`，导入时带 `.js` 扩展名（如 `#lib/server/rules-service.js`，源文件为 `.ts` 也如此）。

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
  // 违规三（附带）：未校验响应即 as 断言，违反 FE-API-001；本反例焦点是模块级共享状态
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
- 在身份 A 下将本地筛选改为不同的值，再让身份 B 以相同查询词返回新的页面数据。B 只显示路由初值。继续用新数据切回 A，先前草稿也不应复现。此场景需要验证组件复用时的行为，编译通过无法证明它。
- **人工评审边界**：静态语法检查无法自动区分深层工具模块顶层的 `$state` 或 `let` 缓存是否仅在纯浏览器事件中读写、还是会在服务端 SSR / `load` 阶段被并发请求触达，因此必须结合多账号并发 SSR 集成测试与架构边界评审兜底。
