## Requirements

Any resource registered on a long-lived host object (such as `window`, `document`, a global event bus, a timer scheduler, or the network layer) **must be released when the component unmounts, the panel closes, the route is left, or the controller scope ends**:

1. **Unbind event listeners symmetrically**:
   - When calling `addEventListener` on `window`, `document`, or a shared `EventTarget`, prefer passing the `{ signal }` option of a shared `AbortController` for one-shot centralized unbinding, or keep a stable function reference and call `removeEventListener` with matching arguments during cleanup; note that older engines may ignore the `signal` option and silently fail, so when the baseline does not cover it, detect first (see `FE-PERF-001`) or fall back to `removeEventListener`;
   - Never register an inline anonymous listener that cannot be unbound on a long-lived target.
2. **Explicit cancellation of timers and animation frames**:
   - Every `setInterval`, view-surviving `setTimeout`, and `requestAnimationFrame` must save its handle (short-lived local timers — those certain to fire before scope exit and holding no cross-view references — are out of scope for this rule) and call `clearInterval`, `clearTimeout`, or `cancelAnimationFrame` on destruction;
   - Recursive `setTimeout` or frame loops must check the destroyed/aborted flag at callback entry, preventing the next task from being rescheduled after cleanup is called.
3. **Complete disconnection of Observers and long-lived connections**:
   - `ResizeObserver`, `IntersectionObserver`, `MutationObserver`, and `PerformanceObserver` must call `disconnect()` on destruction;
   - `WebSocket`, `EventSource`, and `BroadcastChannel` call `close()`; a `Worker` calls `terminate()` (it has no `close()` — that is `self.close()` inside the worker); a `SharedWorker` closes its `port` (`port.close()`).
4. **Aborting in-flight requests and guarding against zombie callbacks**:
   - When leaving the current scope, call `AbortController.abort()` to request cancellation of in-flight work that supports the signal and is no longer needed. Cancellation does not prove the server stopped executing. For tasks that do not support cancellation, late write-backs must still be blocked;
   - In async callbacks and `catch` / `finally` branches, first check `signal.aborted` or the destroyed flag (together with the request-generation guard in `FE-ASYNC-001`); never write data into destroyed component state or DOM detached from the document tree, and do not misreport an abort caused by proactive unmounting as a user error.
5. **Cleanup logic must be idempotent**:
   - Calling `dispose()` / the cleanup function multiple times must not throw; on repeated component mounting or double execution in framework development strict mode, no old handles may remain to multiply listeners or polling.

6. **Designate the last consumer for object URLs**. On preview replacement, clearing, or panel destruction, first release references to the old resource, then call `URL.revokeObjectURL()`. When preview and download share it, wait until all consumers finish; do not revoke immediately merely because a click was triggered. Verify actual file content and reclamation timing per `FE-API-008`.

**Make clear which opening a resource belongs to.** Each panel opening creates an independent cancellation controller. On close, clean up that opening's listeners, observers, and timers. Reusing an already-aborted signal on reopening makes listeners ineffective. Application-level shared subscriptions should be disposed by their owner; a single view only revokes its own subscription.

## Rationale and typical failure consequences

A single-page application (SPA) page session often lasts hours or the whole day. If every drawer opening, tab switch, or route round trip only "registers" without "disposing", host objects keep holding callback closures and the entire component state and detached DOM nodes referenced by those closures, and the garbage collector cannot reclaim that memory:

- After switching routes back and forth a dozen times, a single `resize` or `scroll` event triggers a dozen-plus old callbacks at once; the page gets ever more sluggish and may even crash from tab memory overflow;
- An unclosed `setInterval` poll keeps sending requests to the backend every second after leaving the page, wasting traffic and constantly flooding the console with "operating on an unmounted node" exceptions;
- An in-flight request response from an old view returns after the component is destroyed; without aborting and without checking destroyed state, the zombie callback wrongly pops up a dialog or pollutes shared storage.

## Positive example

```ts
export interface LiveMonitorOptions {
  target: HTMLElement;
  endpoint: string;
  pollIntervalMs: number;
  onResize: (width: number) => void;
  onData: (payload: unknown) => void;
  onError: (error: unknown) => void;
}

/**
 * Owns the event listeners, ResizeObserver, polling timer, and in-flight requests in one place, and returns an idempotent dispose function.
 */
export function mountLiveMonitor(options: LiveMonitorOptions): () => void {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let disposed = false;

  // Generation guard (FE-ASYNC-001): only the latest round may write back; a stale response must not overwrite newer data.
  // In-flight guard: skip a poll while the previous round is still out, so
  // slow responses do not stack requests (the next timer tick retries).
  let generation = 0;
  let inFlight = false;
  const refresh = async (): Promise<void> => {
    if (signal.aborted || inFlight) return;
    inFlight = true;
    const mine = ++generation;
    try {
      const response = await fetch(options.endpoint, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      if (!signal.aborted && mine === generation) {
        options.onData(payload);
      }
    } catch (error) {
      // Non-abort errors must surface somewhere; never swallow one and leave the UI on stale data with no notice
      if (!signal.aborted && mine === generation) {
        options.onError(error);
      }
    } finally {
      inFlight = false;
    }
  };

  const handleOnline = (): void => {
    void refresh();
  };
  window.addEventListener('online', handleOnline, { signal });

  const observer = new ResizeObserver((entries) => {
    if (signal.aborted) return;
    const width = entries[0]?.contentRect.width;
    if (typeof width === 'number') {
      options.onResize(width);
    }
  });
  observer.observe(options.target);

  const timerId = globalThis.setInterval(() => {
    void refresh();
  }, options.pollIntervalMs);

  void refresh();

  return () => {
    if (disposed) return;
    disposed = true;
    lifecycle.abort();
    observer.disconnect();
    globalThis.clearInterval(timerId);
  };
}
```

## Negative example

```ts
// Violation: anonymous global listeners, ResizeObserver, setInterval, and in-flight fetch have no cleanup path; repeated mounting accumulates leaks
export function mountLeakyMonitor(target: HTMLElement, endpoint: string): void {
  window.addEventListener('resize', () => {
    target.dataset.viewport = String(window.innerWidth);
  });

  const observer = new ResizeObserver(() => {
    target.dataset.observed = 'true';
  });
  observer.observe(target);

  globalThis.setInterval(() => {
    void fetch(endpoint)
      .then((res) => res.json())
      .then((data: unknown) => {
        target.textContent = JSON.stringify(data);
      });
  }, 5000);
}
```

## Exceptions and non-applicability

- A top-level global error collector bound only once during application initialization and explicitly coexisting with the whole document lifecycle need not be unmounted separately, but a singleton flag must guarantee it is not bound repeatedly due to hot updates or multiple entry calls.
- A one-time event listener mounted on a local short-lived DOM node with `{ once: true }` is removed automatically after firing; but if the event may not fire for a long time and the closure holds large objects, it should still be explicitly cleaned up with an `AbortSignal`.
- See `FE-REACT-007`, `FE-VUE-002`, `FE-ANG-002`, and `FE-SVELTE-002` for the dedicated cleanup conventions and static-check boundaries of the mainstream component frameworks.

## Verification and coverage boundaries

Open, close, and reopen in succession. Trigger the same operation each time: while open it responds only once, and after closing, zero times. Let an old async callback arrive late and confirm it does not clear the new panel's state.

- **Static checks (`static`, `partial`)**: the local custom rule `lingxiao/no-anonymous-longlived-listener` (`scripts/eslint-rules/`) checks anonymous listeners on `window`/`document`/`globalThis` with no `signal` and not `once: true`, enabled only for application source and scripts and off for tests; named functions, `signal`, `once`, and local elements are allowed, with paired fixtures in `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: disposal of timers, Observers, object URLs, and in-flight requests spans functions and lifecycles and cannot be checked statically; it still needs review and runtime verification.
- **Acceptance checks (recommended)**: in component and controller unit tests, explicitly assert that after unmount or `dispose()`, listeners are removed, timers no longer fire, `observer.disconnect()` was called, and `signal.aborted === true`; during complex SPA acceptance, combine the browser DevTools Memory panel with repeated route switching to compare heap snapshots and hunt for detached DOM and residual timers.
