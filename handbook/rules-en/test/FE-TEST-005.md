## Requirements

How this splits from `FE-TEST-001`: 001 uses controllable Promises to orchestrate request completion order, while this rule uses a controllable clock to verify timing contracts themselves, such as debouncing and deadlines. When time itself is a requirement, install the controllable clock before the application creates timers. Note that `page.clock.install()` only takes over the clock — time keeps flowing and is not paused; to freeze time, call `page.clock.pauseAt(...)` after opening the page, or real elapsed time leaks into the debounce window and boundary assertions fail intermittently. Check just before the deadline, exactly at the deadline, and re-timing. The test framework's polling assertions suit waiting for observable results, not proving that an action never happened before a certain moment.

To verify out-of-order completion, first confirm both requests have actually been issued before releasing responses. Cover late success and late failure where cancellation is ignored. Restore the clock, routes, and shared state to avoid affecting subsequent cases.

## Rationale and typical failure consequences

Merely filling twice and then waiting for the final result may mean the first request was never issued. Such a test still passes after the generation guard is deleted.

## Positive example

```ts
// Test-design excerpt (not directly runnable): `search` is the search-box locator and `sent` is the array a request-layer probe pushes to synchronously on dispatch;
// network responses are controlled separately. The clock must be installed before opening the page and before the app creates timers;
// after install, time keeps flowing and is not paused, so pauseAt a fixed moment after goto and only then fill,
// or the real time between fill and runFor crosses the 300ms debounce deadline and the empty-set assertion fails intermittently:
//   await page.clock.install({ time: new Date('2026-12-27T10:00:00+08:00') });
//   await page.goto('/search');
//   await page.clock.pauseAt(new Date('2026-12-27T10:02:00+08:00'));
// The debounce timer starts only after fill fires the input event; once paused, fill itself does not advance the clock, which is what makes the 299ms assertion hold,
// and timing restarts from each fill (the second fill resets the debounce window).
const search = page.getByLabel('搜索');
const sent: string[] = []; // The probe pushes the query term synchronously when the request is actually sent
await search.fill('甲');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await search.fill('乙');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await page.clock.runFor(1);
expect(sent).toEqual(['乙']);
```

The field label 搜索 means “Search.” The test types 甲 (A), then 乙 (B), and expects only 乙 to reach the request layer.

## Negative example

```ts
await search.fill('甲');
await search.fill('乙');
await page.waitForTimeout(1000);
expect(await results.count()).toBeGreaterThan(0);
```

The test types 甲 (A) and 乙 (B) into the same field.

## Exceptions and non-applicability

Queries without a timing contract need only controllable responses and auto-retrying assertions. Server-side expiry judgments require independently controlling server time or using dedicated test data.

## Verification and coverage boundaries

Change the debounce to execute immediately or to not clear the old timer, and check that the first or second empty-set assertion fails. For races, separately record the completion order of first-issued, later-arriving responses.

This is a test-design fragment not wired into a business page with a debounce contract in this repository; the fragment cannot run directly, and adoption must add clock installation, probe injection, and page precondition state.
