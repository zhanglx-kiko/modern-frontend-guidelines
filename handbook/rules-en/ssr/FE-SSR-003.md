## Requirements

When fetching initial data in `setup` on a Nuxt 4 universal rendering page, use `useFetch` or `useAsyncData` to hand the result to the hydration phase for reuse. Do not call `$fetch` bare at a top level that runs on both server and client. Request handlers should only read data and return meaningful, serializable values. No matching record may return an empty list; avoid using `undefined` to mean loading succeeded.

- **Key independently retained results separately.** Server and hydration ends use the same deterministic key for the same target. Details, comparison columns, and paginated results that need simultaneous retention or separate reuse must have keys distinguishing all public parameters affecting the result, such as ID, language, and page number. When the `useFetch` automatic key already satisfies this, there is no need to declare it again. Never build keys from timestamps, random numbers, or credentials.
- **A single list keeping only the current result may use a fixed key.** Watch every parameter affecting the result and refresh with the latest values on change. Check whether the target version's built-in `watch` meets refresh and cancellation requirements, or call the existing instance's `refresh()` at a unified parameter-change entry. Reuse cache only on first load when the payload matches the current query. Confirm parameter changes, manual refresh, and retry execute the latest query. Choose one parameter-refresh entry. During loading, failure, or out-of-order responses, old results must not be treated as current results.
- **Same key means willingness to share state.** `data`, `error`, `status`, and the like are shared. Same-key calls must unify the handler and result-affecting options (such as `deep`, `transform`, `pick`, `getCachedData`, `default`); whether options such as `middleware` and `serialize` participate in same-key consistency checks varies by version and must be checked against the documentation for the version used, not assumed from a list. Different `watch` or `immediate` cannot isolate data.
- **Keep necessary public data.** The server validates permissions first, then trims the legitimate response with the handler, `pick`, or `transform`. Browser-side `useRequestHeaders()` returns an empty object. If the query depends on a public display identifier derived from request headers, pass the cleaned value with per-request isolated `useState()`. Never deliver raw request headers, Cookies, or private tokens.
- **Distinguish initiating writes from refreshing reads.** User submissions go through the existing write service or `$fetch`. Refresh may call the previously created `refresh` or `execute`; do not create composable instances that depend on component initialization context inside click callbacks.

## Rationale and typical failure consequences

Bare `$fetch` does not hand its result to the hydration phase, so the browser may request again. If the two data copies differ, users see flash on first paint. More insidious is details A and B sharing a static key without declaring refresh conditions. Then the address has changed to B, but the favorite button may still point at A.

## Positive example

**The following two fragments use the `useAsyncData` signature from Nuxt 4.2.0 onward**, where the handler's second parameter provides `signal` and options support `timeout`. This repository pins 4.7.1. Both server and browser must support `AbortSignal.timeout`; otherwise the request layer sets timed abort and cleans up at the end. 8 seconds is an example choice.

Nuxt 4.0 and 4.1 projects may use a single-parameter handler, handing reads to a request layer supporting timeout and cancellation, cancelling old requests and discarding late results when the target changes. Or check the version's `useFetch` and adopt it. 4.1.3 `useFetch` already has its own timeout control, while same-version `useAsyncData` passes only `nuxtApp`. Do not add a default empty object to the second parameter to mask missing cancellation and timeout guarantees.

Details are keyed by public ID. The key changes with the route, so no extra `watch` on the ID is needed. Show the detail only when the returned ID matches the current target.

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

The checks reject an invalid ID, mismatched details, or invalid fields. The UI says “Invalid ID. Return to the rule catalog,” “Loading rule…,” or “Couldn’t load details. Try again.” The button switches between 重试 (retry) and 刷新 (refresh).

If the page also supports favoriting, call the project's existing write method in the click callback, sending the request through `$fetch` and distinguishing business success, failure, and unknown results per `FE-API-002`. Detail refresh only handles reading and cannot replay write operations.

The example below keeps only one current list and continues using the API from Nuxt 4.2.0 onward. 4.2.0 by default allows watch refresh to read the same-key prerendered payload, possibly returning the old result and success directly. 4.7.1 by default reads the static payload outside hydration only for first load. The example explicitly constrains both versions to reuse only the first payload matching parameters, keeping SSR hydration reuse. `page` and `filter` are reactive refs, and `readPage` is a project read function that passes the cancellation signal and validates the response (excerpt below; declarations and imports of `page`/`filter`/`readPage`/`watch`/`computed` are omitted and it cannot compile standalone). In Nuxt 4.7.1, `useAsyncData` catches read or transform failures in its execution chain, writes the error to the instance's `error`, and sets `status` to `error`; the Promise returned by `refresh()` then fulfills. When failure needs sensing, read the `error` state instead of adding a rejection handler to that Promise. Each read takes the values at that time. Use one Vue watcher to call the existing instance's `refresh()` on parameter change; a new read can cancel the in-flight old read. User-initiated refresh and failure retry also call this method. `visiblePage` provides the view only successful results matching the current query.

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
      // This reuses the app's already validated and serialized readPage result; a reused payload must already have passed contract validation (FE-API-001);
      // an unvalidated external payload must be structurally re-validated here before returning — checking page/filter alone is not enough to reuse it.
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

## Negative example

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// Violation 1: a bare $fetch call at the top level of a universal-rendering setup — once on the server and again during browser hydration (double fetching)
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// Violation 2: when the same component is reused, the key never changes and nothing watches or refreshes, so after routing to B it may still show A's related items.
const { data: related } = await useAsyncData('related-rules', () =>
  $fetch(`/api/rules/${String(route.params.id)}/related`)
);

const submitting = ref(false);

// Violation 3: mistakenly calling the useFetch composable in a client click handler instead of using $fetch directly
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

收藏 means “Add to favorites.”

Two comparison columns need independently retained results, yet read the same mutable selection with the same key. When the right column switches to B and refreshes, the A originally shown in the left column is also overwritten by B. It goes wrong even with consistent handlers. Key the two columns separately by their own targets.

```ts
const left = await useAsyncData('compare', readSelected);
const right = await useAsyncData('compare', readSelected);
selectedId.value = 'B';
await right.refresh();
// left.data and right.data share state and can no longer display A and B independently.
```

## Exceptions and non-applicability

- **Client events and pure server Nitro routes use `$fetch`**: click submissions, search-debounce button triggers, or service-to-service calls inside `server/api/` are standard `$fetch` scenarios, not constrained by "must use `useFetch`".
- **Secondary client data not needed for the initial render**: content that does not need to be in the initial SSR HTML may use `useFetch(..., { server: false, lazy: true })` to defer to client loading, shortening server TTFB.
- **Pure SPA mode (`ssr: false`)**: with SSR off, initial Payload reuse is not involved. When using shared state, still distinguish independent targets from a single current result. A fixed key with watch refresh may be used for a single list. If the runtime provides caching, still limit first reuse by the current query and ensure later refreshes execute reads.

## Verification and coverage boundaries

- `tests/unit/doc-examples.test.ts` extracts the detail handler, reproduces single-parameter call failure and two-parameter signal forwarding, checks version notes and key strategy, and actually runs the fixed-key positive example's cache callback. Old-version behavior is reproduced from the corresponding source.
- `scripts/verify-examples.mjs` tests in the Vue 3.5.47 and Nuxt 4.7.1 sample that `useFetch` initial hydration has zero duplicate requests, request-header perspectives are consistent, and retry after response-header and body-read timeouts. The sample does not cover all business key combinations.
- Downstream, open independent targets side by side, refresh one, and confirm the other is not overwritten. For a single list, change page number and filter conditions separately, then let the old response arrive late, confirming only the current result shows. Combine network request counting to hunt duplicate reads inside wrappers.
