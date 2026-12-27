## Requirements

In front-end asynchronous scenarios where "the current view should show only the most recent valid selection or query result", state-control logic **must ensure stale requests cannot overwrite the current valid state**:

1. **Stale success must not overwrite new results**: request A is sent first and request B later; if B succeeds and displays first, A's data must be discarded when A returns afterwards, and the page keeps showing B.
2. **Stale failure must not overwrite new success**: after request B has displayed successfully, when old request A fails afterwards (network or HTTP error), it must not clear B's content or pop up A's error state.
3. **Stale completion must not close the new loading state**: while request B is still loading, when old request A ends first (whether success, failure, or abort), it must not set the current loading indicator to done.
4. **No backfill after clearing or cancelling**: after the user clears the selection, resets filters, or closes the detail view while request A is in flight, A returning afterwards must not refill the cleared area.
5. **Repeatedly selecting the same item must not confuse generations (A -> B -> A)**: when the user selects A, switches to B, then switches back to A, the early A's late response must not be mistaken for the second A request's result; you must use a monotonically increasing request sequence number or an equivalent independent generation token to identify it, rather than letting it through merely because "the returned ID equals the currently selected ID".
6. **Distinguish cancellation optimization from stale protection**: `AbortController` may be used to cancel old requests promptly to save bandwidth, but **do not rely on the cancellation action alone** — you must also validate the current valid request token at the state-commit point, covering cases where the underlying layer cannot cancel or cancellation comes too late.

The `active` created separately in each watcher callback in `FE-VUE-002` can also serve as a generation token, provided the previous round is permanently invalidated before a new round starts and when the scope exits, and success, failure, and completion all validate this round's token. Multiple rounds sharing one resettable flag would let an early request take effect again. Calling a cancellation API alone likewise does not prove generations are correct.

**Put all visible results of one query in the same generation.** A change in filters, sorting, page number, or identity may invalidate old results. After response headers arrive, parsing the body and supplementary queries may still take time. Re-validate the generation after the last wait and before writing the list, totals, errors, busy state, or announcements.

## Rationale and typical failure consequences

Network latency is inherently uncertain; a request sent earlier can perfectly well return later than one sent afterwards. Code that only does "`setState` on receiving a response" or unconditionally writes `loading = false` in `finally` shows, on poor networks, with proxy retries, or when users click rapidly:

- The interface title or selected item is already rule B, but the detail body is overwritten half a second later by old request A, causing serious data mismatch;
- B has rendered successfully, and late A's error replaces the whole detail area with an error page;
- B is still requesting, and A ending first closes the loading state early, leaving the page blank or flickering;
- After the user clears the detail, an old response suddenly stuffs the old detail back into the page.

## Positive example

The guard below manages only request generations and interface state. If the passed `fetcher` reads ordinary JSON, it must set a deadline covering header-wait and body-read at the request layer per `FE-API-001` (see FE-API-002 for the total-deadline approach) and forward the cancellation signal passed by the guard. Even if the target does not change, it should be able to time out and exit, and calling `load` again can retry. Old `data` retained during loading must be dimmed or labelled alongside `loading`, or marked with its generation via `dataToken`; the interface must not display old results as current results.

```ts
export class LatestDetailGuard<T> {
  private activeToken = 0;
  private controller: AbortController | null = null;
  public loading = false;
  public data: T | null = null;
  public dataToken = 0; // Generation that `data` belongs to (meaningless when data is null); the UI uses it to tell whether stale data still belongs to the current query
  public error: string | null = null;

  public async load(fetcher: (signal: AbortSignal) => Promise<T>): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;

    // Monotonically increasing token: even A -> B -> A, reselecting the same ID, still distinguishes old from new requests
    const token = ++this.activeToken;
    this.loading = true;
    this.error = null;

    try {
      const nextData = await fetcher(controller.signal);
      if (token !== this.activeToken) return;
      this.data = nextData;
      this.dataToken = token;
      this.error = null;
    } catch (err) {
      if (token !== this.activeToken) return;
      this.error = err instanceof Error ? err.message : '加载失败';
    } finally {
      // End the loading state only if this request is still the latest valid one
      if (token === this.activeToken) {
        this.loading = false;
        this.controller = null;
      }
    }
  }

  public clear(): void {
    this.activeToken += 1;
    this.controller?.abort();
    this.controller = null;
    this.loading = false;
    this.data = null;
    this.dataToken = this.activeToken;
    this.error = null;
  }
}
```

The fallback message 加载失败 means “Loading failed.”

## Negative example

```ts
export class UnsafeDetailLoader<T> {
  public selectedId: string | null = null;
  public loading = false;
  public data: T | null = null;
  public error: string | null = null;

  public async load(id: string, fetcher: () => Promise<T>): Promise<void> {
    this.selectedId = id;
    this.loading = true;
    try {
      const nextData = await fetcher();
      // Violation 1: no generation check, so a late A overwrites B; id === selectedId alone doesn't protect against A->B->A either
      this.data = nextData;
      this.error = null;
    } catch {
      // Violation 2: an old request's failure overwrites the current new success view
      this.error = '加载失败';
    } finally {
      // Violation 3: the old request finishing first switches off the loading state while the current one is still in flight
      this.loading = false;
    }
  }
}
```

加载失败 (loading failed) can appear even after the newer request succeeds.

## Exceptions and non-applicability

- **Never prescribe "latest request wins" as a universal pattern for all asynchronous requests**. For multi-file concurrent uploads, queued batch submissions, independent card-local refreshes, or writes requiring strict sequential persistence, use independent task identifiers, serial queues, or optimistic-lock version control instead of discarding earlier request results.

## Verification and coverage boundaries

Query A first, then B, then A again. Let the earliest A fail while the last A is parsing, then swap it to a late success. The new A's loading indicator must persist until it ends itself, and the list and totals may come only from the new A.

- **Deterministic unit tests (`unit`)**: `tests/unit/async-controller.test.ts` directly tests the production controller `examples/rule-explorer/src/controller.ts`, using controllable Promises to construct, under cannot-cancel/cancel-too-late conditions, scenarios corresponding item by item to Requirements 1–6 (1 stale success does not overwrite, 2 stale failure does not overwrite new success, 3 stale completion does not close the new loading state, 4 no backfill after clearing, 5 A-B-A generation distinction, 6 cancellation-only without a guard must still be intercepted).
- **Real-browser tests (`browser`)**: `tests/e2e/rule-explorer.async.spec.ts` explicitly controls request arrival and release order through Playwright network interception, verifying final displayed content, loading state, and cleared state in real Chromium.
- **Manual review boundary (`manual`)**: static tools cannot automatically identify whether an asynchronous request belongs to single-view latest-result semantics; review must check concurrent business semantics and all state write-back points.
