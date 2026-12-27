## Requirements

**Shared server modules must not store user or request state.** Module-level `let`, `writable`, or `$state` may be shared between requests reusing the same process or runtime instance. Whether written from hooks, load functions, or SSR components, the next request must not read the current person's session, filter conditions, or private query results.

1. **Read per request.** When the page needs a database, private services, or identity information in `locals`, keep reads on the server. For example, call authorized services in `load` in `+page.server.ts` or `+layout.server.ts`, returning only the serializable fields the page needs. Avoid writing global state in `load`. Server endpoints and other server data entries must likewise isolate requests.
2. **Share per component tree.** With shallow hierarchies, pass page data directly. When writable state needs sharing across multiple layers, create an instance for the current render tree during synchronous component initialization, inject it with `setContext`, and have descendants read it with `getContext`. Components may be reused in same-route navigation; pass getters such as `() => data.viewer` to containers so reads follow current page data.
3. **Decide which state is worth keeping.** Shareable filters, sorting, and pagination go in the URL. If a short-term draft needs restoring after back navigation, first check sensitivity and user boundaries before deciding where it lives (URL, component state, or the framework's page snapshot mechanism); never default it into module-level variables. This example keeps only temporary filters within the current data batch, reusing page initial values after receiving a new data object.
4. **Check import paths.** SvelteKit 3.x no longer provides `$lib` by default. Continuing to import it without another alias triggers `module_removed_lib`. Use relative paths, or confirm `package.json` already contains `"imports": { "#lib/*": "./src/lib/*" }` before using `#lib/*`, and imports must carry a file extension — write `.js` even when the source file is `.ts` (such as `#lib/server/rules-service.js`): without the extension `vite build` passes but `svelte-check` reports the module cannot be found. Scaffolding may configure it for you; do not assume every project has the mapping.

## Rationale and typical failure consequences

In single-person self-testing on a development machine, a developer writes `export const sessionState = $state({ user: null })` in `src/lib/session.svelte.ts` and writes `sessionState.user = data.user` in `+layout.svelte`; single-person access looks fine. But deployed to Node.js or a production environment reusing runtime instances, concurrent requests read and write the same `sessionState` object at once:

- **Severe unauthorized access and privacy leakage**: user A's page, during server streaming rendering or an `await` gap, has `sessionState.user` rewritten by user B, so user A receives HTML containing user B's account information and private data;
- **Stale state on same-route reuse**: reading `data.viewer` and `data.initialKeyword` once at the top level of `+page.svelte` into ordinary class fields means that when the user navigates from `/rules?q=a` to `/rules?q=b` or switches viewer identity, the reused component stays on the old snapshot and triggers the `state_referenced_locally` compile hint;
- **Component unit-test and hydration disorder**: global module state lingers between requests and tests, causing test-order sensitivity, first-screen flicker, and hydration anomalies.

## Positive example

The following three code fragments use explicit relative paths and pass `svelte-check` (zero warnings) and `vite build` directly in a minimal project pinned to `@sveltejs/kit@3.5.2` + `svelte@5.61.1` (with the `App.Locals` declaration in `src/app.d.ts` and an illustrative server query module `src/lib/server/rules-service.ts`). If the project wants to switch to `#lib/*`, first add `"imports": { "#lib/*": "./src/lib/*" }` to `package.json` and import with the `.js` extension (such as `#lib/server/rules-service.js`, even when the source is `.ts`).

```ts
// src/routes/rules/+page.server.ts — server-only load, isolated per request via event.locals with DTO trimming
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { listVisibleRules } from '../../lib/server/rules-service';

export const load: PageServerLoad = async ({ locals, url }) => {
  // Fail explicitly on authentication failure: never silently fall back to a default tenant such as 'public' when the session is empty, masking the auth failure.
  // Only when the business explicitly allows an anonymous public tenant, write an explicit anonymous branch here and state the basis.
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
// src/lib/rule-workspace-context.svelte.ts — Context container factory instantiated per render (zero module-level mutable state; getters respond to route reuse)
import { getContext, setContext } from 'svelte';

export interface ViewerSummary {
  readonly id: string;
  readonly displayName: string;
}

export class RuleWorkspaceState {
  private readonly getInitialKeyword: () => string;
  private readonly getViewer: () => ViewerSummary;
  private readonly getPage: () => object;
  // Isolated by the identity of this page's data; replace wholesale only, never turning the page object into a deep proxy.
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
<!-- src/routes/rules/+page.svelte — inject the request-isolated Context via a getter during initialization, avoiding state_referenced_locally -->
<script lang="ts">
  import { createRuleWorkspaceContext } from '../../lib/rule-workspace-context.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  // Compliant: each SSR request and client mount creates its own Context instance; getters respond live to same-route data updates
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
  <p>Current user: {workspace.viewer.displayName}</p>
  <label>在已载入结果中筛选<input type="search" bind:value={workspace.keyword} /></label>
  <button type="button" onclick={() => workspace.resetDraft()}>恢复路由默认筛选</button>
  <p>匹配结果：{visibleRules.length} 条</p>
</section>
```

## Negative example

```ts
// src/lib/unsafe-session.svelte.ts
// Violation 1: exporting mutable $state at module top level to hold the current user, shared by all concurrent requests on the SvelteKit server
export const unsafeCurrentUser = $state<{ id: string; email: string }>({
  id: '',
  email: ''
});
```

```ts
// src/routes/rules/+page.ts
import { unsafeCurrentUser } from '../../lib/unsafe-session.svelte';

// Violation 2: writing to a module-level shared mutable object in a universal load function inevitably leaks data across users under high concurrency
export async function load({ fetch }: { fetch: typeof globalThis.fetch }) {
  const res = await fetch('/api/me');
  // Violation 3 (incidental): asserting with `as` without validating the response, violating FE-API-001; this counterexample's focus is module-level shared state
  const me = (await res.json()) as { id: string; email: string };
  unsafeCurrentUser.id = me.id;
  unsafeCurrentUser.email = me.email;
  return {};
}
```

## Exceptions and non-applicability

- **Zero-exemption boundary**: storing user state or request state in shared module variables inside the server process is a serious security defect, **allowing no business exemptions**.
- **Pure read-only static constants**: read-only constants containing no user or request context (such as static enums or fixed dictionary tables) may be defined at module top level.
- **Pure static prerendering (`prerender = true` with no user state)**: document pages generated entirely offline as static HTML with no personalized identity data have no runtime multi-user concurrent cross-talk, but keeping `load` pure and side-effect free with Context encapsulation is still recommended.

## Verification and coverage boundaries

- **Automated build and isolated sample acceptance (`partial`)**:
  - `tests/unit/doc-examples.test.ts` directly extracts this rule's three positive-example source fragments, places them in a temporary minimal project referencing this repository's pinned `@sveltejs/kit@3.5.2` + `svelte@5.61.1` with `src/app.d.ts` and an illustrative `rules-service.ts` added, and runs real `svelte-check` (asserting zero errors and zero `state_referenced_locally` warnings) and `vite build`;
  - This repository's isolated sample `examples/svelte-kit/` passes `svelte-check`, `eslint-plugin-svelte`, unit tests, Node adapter build, concurrent SSR request isolation, and Chromium behavior testing in `scripts/verify-examples.mjs`.
- Under identity A, change the local filter to a different value, then let identity B return new page data with the same query term. B shows only the route initial value. Switch back to A with new data; the previous draft should not reappear either. This scenario needs verifying component-reuse behavior; passing compilation cannot prove it.
- **Manual review boundary**: static syntax checks cannot automatically distinguish whether `$state` or `let` caches at the top level of deep utility modules are read/written only in pure browser events or reached by concurrent requests during server SSR / `load`, so this must be backed by multi-account concurrent SSR integration tests and architecture-boundary review.
