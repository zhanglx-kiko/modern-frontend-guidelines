## Requirements

1. **Watchers that are async or hold external resources must register a cleanup callback**: when issuing async requests, creating timers, registering browser event listeners, or initializing third-party external connections in `watch` or `watchEffect`, a **cleanup function must be registered**, ensuring that before the watcher re-triggers due to dependency changes and when the owning component/effect scope (`effectScope`) is destroyed, the old request is actively aborted and all resources released.
2. **Strictly separate Vue 3.5+ modules from Vue 3.0–3.4 compatible modules, and distinguish official constraints from Lingxiao-edition engineering requirements**:
   - **Vue 3.5+-only modules**: `onWatcherCleanup(cleanupFn)` may be imported from `vue`; Vue officially requires it to be **called synchronously before the first `await` in the watcher callback**. Once past the `await` suspension point, the active watcher context is unbound, and the call has no effect and produces a warning;
   - **Vue 3.0–3.4 and cross-version reuse modules**: these **must be independent modules**. Statically importing `onWatcherCleanup` in the same file is forbidden (old `vue` versions have no such export, causing bundling or runtime failure); use the callback parameter `onCleanup` instead (`watch(source, (newVal, oldVal, onCleanup) => ...)` or `watchEffect((onCleanup) => ...)`); `watchEffect` has no explicit source — its first parameter is `onCleanup` and dependencies are tracked automatically at runtime — and cleanup registration timing follows the same rule as `watch` (before the first `await`);
   - **Boundary between official semantics and Lingxiao-edition constraints**: Vue officially states the `onCleanup` parameter is bound to the watcher instance and not subject to `onWatcherCleanup`'s synchronous-context technical limit; but the **Lingxiao-edition engineering convention requires `onCleanup` to likewise be registered synchronously before the first `await`**, otherwise when the watcher re-runs or unmounts during the first `await` suspension, the cleanup function is not yet registered and the old request cannot be aborted.
3. **Guard stale state at every async commit point and validate external responses at runtime**:
   - Checking `active` only after `await fetch(...)` is not enough — if old request A has received response headers and entered the `await res.json()` suspension phase, and meanwhile the user switches to B and B completes first, then when A's `res.json()` finishes, without checking `active` again the old data will still overwrite the currently selected B;
   - **`active` must be checked after every `await` (including commit points after response headers and after response-body reading/parsing complete) and in the `catch` branch; state writes in `finally` (such as closing `loading`) must likewise check `active`, while idempotent resource release such as `clearTimeout` may run unconditionally.** Receive the JSON payload as `unknown` and verify field types and `parsed.id === nextId` through a runtime type guard (see also `FE-ASYNC-001`, `FE-API-001`, and `FE-TS-002`); directly asserting `as RuleDetail` is strictly forbidden.

4. **An unchanged target still needs a deadline.** An ordinary JSON request shares one deadline from issuance to finishing reading the response body. On timeout, abort the request and prompt that retry is possible; switching targets and unmounting only clean up resources. Both independent modules below can call `retry()` to retry the current target; the example's 8 seconds is an engineering choice.
5. **Check the lifetimes of the watcher and of each request separately.** Create watchers in the synchronous phase of `setup()` or `<script setup>`, using conditions to control the callback while data is not ready. A watcher created inside an ordinary timer callback does not automatically bind to the original component. When delayed creation is genuinely needed, the teardown logic must be able to cancel the not-yet-executed creation task and call the returned stop function for watchers already created. A single request's cleanup callback is responsible only for resources held by that execution.

## Rationale and typical failure consequences

On a route detail page or typeahead search, when the user rapidly switches target IDs in succession, the async request triggered by the previous `watch` is often still unfinished:

- **missed check during response-body delay lets the old request overwrite the current view**: request A returns headers, then lags in the `res.json()` stream-reading phase; the user switches to B, and only after B renders does A finish parsing JSON. If `active` is not checked after `res.json()`, B is currently selected but A is wrongly displayed;
- **an old-version compatibility module mixed with a static `onWatcherCleanup` import**: statically importing `onWatcherCleanup` in a shared package that must support Vue `3.0–3.4` errors directly at build or runtime on old hosts;
- **an `as` assertion without runtime validation polluting reactive state**: when the backend returns an abnormal structure (such as `id: false`, `title: 47`), directly writing `(await res.json()) as RuleDetail` lets illegal fields flow unimpeded into component state and garbles the template;
- **missing cleanup leaking listeners and timers**: when `watch` / `watchEffect` re-runs or the component unmounts without releasing old handles, memory and ghost callbacks keep accumulating.

## Positive example

Call either composable below synchronously during component initialization, first passing a `ruleId` whose value is `null`. Assign the ref only after the initial request is ready. The watcher is then already registered with the component, and switching away during the wait stops it automatically.

### Positive example 1 (independent Vue 3.5+ module: using `onWatcherCleanup`)

```ts
// use-rule-detail.vue35.ts — Vue 3.5+ only (onWatcherCleanup can be safely statically imported)
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

export interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetail(payload: unknown, expectedId: string): RuleDetail {
  if (
    !isRecord(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailVue35(
  ruleId: Ref<string | null>,
  // Wrap the default fetch: calling a bare globalThis.fetch as a plain function can throw Illegal invocation in the browser, because `this` is detached from window
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetail | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId]) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // Compliant: on Vue 3.5+, onWatcherCleanup must be called synchronously before the first await
      onWatcherCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // Compliant: after parsing the response body, re-check `active` to stop a late A from overwriting the current B
        if (!active) return;
        detail.value = parseRuleDetail(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

The check rejects an invalid detail response or a mismatched rule ID. 加载超时，请重试 means “Loading timed out. Try again.” 加载失败 means “Loading failed.”

### Positive example 2 (independent Vue 3.0–3.4 / cross-minor-version compatible module: using the `onCleanup` parameter)

```ts
// use-rule-detail.compat.ts — compatible with Vue 3.0–3.4 and cross-version shared libraries (never statically import onWatcherCleanup)
import { ref, watch, type Ref } from 'vue';

export interface RuleDetailCompat {
  readonly id: string;
  readonly title: string;
}

function isRecordCompat(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetailCompat(payload: unknown, expectedId: string): RuleDetailCompat {
  if (
    !isRecordCompat(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailCompat(
  ruleId: Ref<string | null>,
  // Wrap the default fetch: calling a bare globalThis.fetch as a plain function can throw Illegal invocation in the browser, because `this` is detached from window
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetailCompat | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId], _prevId, onCleanup) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // Compliant (Lingxiao-edition engineering requirement): register onCleanup synchronously before the first await, so cleanup is not missed if the user switches away while suspended
      onCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // Compliant: after await res.json(), check `active` again and validate the unknown response body at runtime
        if (!active) return;
        detail.value = parseRuleDetailCompat(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

Both versions report invalid details, a timeout with a retry prompt, or a load failure.

## Negative example

Creating `watch(sharedId, loadDetail)` inside `setTimeout` and discarding the stop function. Even if the current request is aborted on component unmount, another page modifying `sharedId` can still trigger this old watcher.

```ts
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

// Violation 0: creating the watcher late and discarding its stop function, so the old watcher is still triggered by the shared ID after the component unmounts
export function scheduleUnsafeWatch(sharedId: Ref<string>, loadDetail: (id: string) => void) {
  setTimeout(() => {
    watch(sharedId, loadDetail); // The returned stop function is discarded; nothing can stop it
  }, 1000);
}

export function useUnsafeRuleDetail(ruleId: Ref<string>) {
  const detail = ref<unknown>(null);
  const loading = ref(false);

  watch(ruleId, async (nextId) => {
    loading.value = true;
    const controller = new AbortController();

    try {
      const res = await fetch(`/api/rules/${encodeURIComponent(nextId)}`, {
        signal: controller.signal
      });

      // Violation 1: calling onWatcherCleanup after an await, when the active watcher context is already lost
      onWatcherCleanup(() => {
        controller.abort();
      });

      // Violation 2: no validity re-check after res.json(), and no runtime field/ID validation of the response body
      detail.value = await res.json();
    } finally {
      // Violation 3: unconditionally turning off loading, so an old request finishing first turns off the new request's loading indicator too early
      loading.value = false;
    }
  });

  return { detail, loading };
}
```

## Exceptions and non-applicability

- **Purely synchronous watchers with no resource allocation**: if the `watch` callback has neither async calls nor holds timers, event listeners, or external handles (for example synchronously updating `document.title` or a one-off focus move), no empty cleanup callback is needed. Analytics reporting is usually an async `fetch`/beacon and is not covered by this exception: firing it bare creates a floating async operation, so handle its rejection per `FE-TS-001` and register cleanup.
- **Independent parallel background tasks**: scenarios like "concurrent multi-file upload", where a new task does not cancel earlier ones, should be managed through explicit interaction events and independent task queues, not by mutually cancelling through a parameter-watching `watch`.

## Verification and coverage boundaries

- For delayed initialization, unmount the component before the initial ID arrives and while the detail response body is being read, respectively. Then change the shared ID and release the unfinished task. Check that the number of new requests after unmount is zero and neither old errors nor old data were written. This needs separate acceptance testing in the target component.
- **Automated positive-example testing and example verification (`partial`)**: `tests/unit/doc-examples.test.ts` extracts this rule's two independent positive-example code blocks directly from the generated artifacts and tests them under this repository's locked **Vue `3.5.47`** runtime: waiting-for-headers and body-read timeouts, same-target retry, response-body delay, `A → B` and `A → B → A` out-of-order completion, malformed field payloads (such as `id: false`, `title: 47`), target clearing, and `effectScope.stop()` destruction. The `examples/vue-nuxt/` example also verifies `onWatcherCleanup` timer cleanup in real Chromium.
- **Untested version boundary and manual review**: this repository has **not yet executed positive example 2 in a real Vue `3.0–3.4` old-version runtime**. Teams publishing shared packages across Vue `3.0–3.4` must run tests against their target minimum Vue version in their own CI matrix, and check through code review that no Vue 3.5-only export is statically imported. Note also that the positive examples write `err.message` into `errorMessage` only because those messages are constructed under this module's control (invalid structure / HTTP status / timeout); raw text from unknown exceptions (which may carry internal identifiers and parse details) must not reach the UI — show generic copy and send the details to a diagnostics channel.
