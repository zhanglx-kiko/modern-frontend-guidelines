## Requirements

1. **Use `$effect` only when synchronizing external systems**: `$effect` runs only on the browser side (not during SSR) and **must be used only** to synchronize reactive state to external systems outside Svelte (native DOM nodes/Canvas, `ResizeObserver`/`IntersectionObserver`, timers, browser event listeners, third-party chart/editor instances, client async fetching based on parameter changes).
2. **Never use `$effect` to synchronize state expressible by `$derived`**:
   - Do not declare a redundant `$state` and update it by assignment in `$effect` from other `$state`/`$props`;
   - Business operations triggered by explicit interaction such as user clicks and input submission (such as submitting a form or saving settings) belong directly in event handlers; do not rewrite a flag state and let `$effect` indirectly listen and trigger.
   - Boundary: async request loading/result/error states are results of external-system synchronization and may be written inside `$effect` (such as `detail`/`loading`/`errorMessage` in the positive example); values synchronously derivable from existing state must still use `$derived`, and derived mirroring must not be smuggled into `$effect` on that basis.
3. **Always return a symmetric cleanup (teardown) function**: whenever an `$effect` registers event listeners, timers, observers, or third-party instances, or starts async requests, it **must `return () => { ... }`** to release the corresponding resources and abort unfinished requests. Svelte automatically calls that cleanup function before re-running `$effect` on dependency change and when the component is destroyed.
4. **Explicitly read all dependencies during synchronous execution**: `$effect` automatically tracks only Rune state read **during synchronous execution**; `$state` first read after `await` or inside `setTimeout`/event callbacks is not registered as a dependency. Async `$effect`s must synchronously capture needed dependencies at the top of the function body, and combine `AbortController` with a local `cancelled` flag in the cleanup function and commit points to prevent out-of-order write-backs (see `FE-ASYNC-001`).

## Rationale and typical failure consequences

- **Deriving state with `$effect` causes redundant scheduling and loops**: `$effect` runs in the async microtask phase after DOM updates; using it to sync state A to state B renders the old value first and then refreshes a second time, causing flicker; once multiple `$effect`s modify states each other reads, the `effect_update_depth_exceeded` infinite-loop error triggers directly.
- **Missing cleanup functions cause memory leaks and old-request overwrites**: listeners and timers without returned cleanup functions stack registrations with every dependency update; uncancelled, unguarded async requests write stale data back to the current view after the user rapidly switches the selected item.
- **Reading state after async resumption causes "dependency failure"**: a developer reads `ruleId` only after `await getToken()`, so when `ruleId` changes `$effect` does not re-run at all and the page stays on old data for a long time.

## Positive example

Below is a client on-demand-loaded detail area. Show "loading" before the first request completes; do not show "no data yet" first. In this API, a successful response always contains one matching record, and an empty object takes the contract-error branch. If the business allows no record found, set up a separate validated empty state. Return the cleanup function directly from the synchronous callback and start async work inside the callback.

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      'id' in value &&
      'title' in value &&
      typeof value.id === 'string' &&
      value.id === expectedId &&
      typeof value.title === 'string' &&
      value.title.trim().length > 0
    );
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let detail = $state<RuleDetail | null>(null);
  let loading = $state(true);
  let attempt = $state(0);
  let errorMessage = $state<string | null>(null);
  let containerEl = $state<HTMLElement | null>(null);
  let containerWidth = $state(0);

  // Compliant 1: derive purely with $derived, never inside $effect
  const totalCount = $derived(items.length);

  // Compliant 2: wire up the external ResizeObserver and return the matching teardown
  $effect(() => {
    if (!containerEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        containerWidth = Math.round(entry.contentRect.width);
      }
    });
    observer.observe(containerEl);

    return () => {
      observer.disconnect();
    };
  });

  // Compliant 3: read the ruleId dependency at the top of the synchronous body and return a cleanup function using AbortController + a cancelled flag
  $effect(() => {
    const targetId = ruleId;
    void attempt; // Read attempt synchronously to subscribe to it, so a retry reloads even when the target is unchanged
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    detail = null;
    loading = true;
    errorMessage = null;

    (async () => {
      try {
        const res = await fetch(`/api/rules/${encodeURIComponent(targetId)}`, {
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        if (cancelled) return;
        if (!isRuleDetail(raw, targetId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配'); // "Rule-detail response is malformed or its ID does not match"
        }
        detail = raw;
      } catch {
        if (cancelled) return;
        errorMessage = controller.signal.aborted ? '加载超时' : '详情加载失败'; // "Loading timed out" / "Failed to load the detail"
      } finally {
        clearTimeout(timer);
        if (!cancelled) {
          loading = false;
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  });
</script>

<section bind:this={containerEl} data-width={containerWidth}>
  <!-- UI text kept verbatim: 列表总数 "Total items"; 正在加载详情 "Loading detail"; 重新加载 "Reload" -->
  <p>列表总数：{totalCount}</p>
  <p role="status">{loading ? '正在加载详情' : errorMessage ?? detail?.title}</p>
  <!-- aria-disabled, not disabled: keep button focus while loading; the click handler blocks re-entry -->
  <button type="button" aria-disabled={loading} onclick={() => {
    if (!loading) attempt += 1;
  }}>重新加载</button>
</section>
```

## Negative example

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let totalCount = $state(0);
  let detail = $state<RuleDetail | null>(null);

  // Violation 1: using $effect to sync derived state that $derived could express directly
  $effect(() => {
    totalCount = items.length;
  });

  // Violation 2: missing cleanup functions make listeners and timers accumulate and leak
  $effect(() => {
    const targetId = ruleId;
    window.addEventListener('resize', () => {
      console.info('resized', targetId);
    });
    window.setInterval(() => {
      console.info('poll', targetId);
    }, 3000);
  });

  // Violation 3: reading ruleId only after an async await (the dependency is lost), with no cancellation or staleness guard
  $effect(() => {
    void (async () => {
      await Promise.resolve();
      const res = await fetch(`/api/rules/${ruleId}`);
      detail = (await res.json()) as RuleDetail;
    })();
  });
</script>

<p>{totalCount} / {detail?.title}</p>
```

## Exceptions and non-applicability

- **Pre-DOM-commit measurement scenarios (`$effect.pre`)**: when scroll offset or element height must be read before DOM updates (for example, a message stream auto-keeping bottom anchoring), `$effect.pre` may be used, but the constraints against derived state and for symmetric cleanup still apply.
- **Server rendering phase**: `$effect` runs only in the browser and is skipped entirely during SSR; data needed for initial HTML must be prepared through the server loading layer (such as SvelteKit `load`) and cannot rely on `$effect` as a remedy.

## Verification and coverage boundaries

- After mounting, switch targets twice, waiting for that round's Effect to finish before each switch. Trigger one external event and check only the current instance responds once, and zero times after unmount. Move the target read into an event callback and compare; target changes themselves then no longer trigger that Effect to re-run. Additionally verify keyboard retry after request failure, button focus retained during loading, and no residual error after success.
- **Current verification status (`manual-only`)**: this repository verifies `$effect` external event listening and cleanup return functions in the isolated dependency subproject `examples/svelte-kit/` (Svelte `5.61.1` + SvelteKit `3.5.2`) through `svelte-check`, `eslint-plugin-svelte`, and Chromium testing; the whole-repository baseline still centers on manual code review and behavior-test acceptance.
- **Downstream project supplements and coverage boundaries**: downstream Svelte 5 projects should combine component tests with real-browser Playwright tests to verify stale-request blocking on rapid dependency switching, no duplicate listener registration, and cleanup execution after component unmount; static rules have difficulty comprehensively identifying indirect derived assignment and async dependency blind spots, so manual review is required.
