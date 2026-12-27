## Requirements

The scene is familiar: someone clicks "Filter", thirty thousand rows need processing, and the button looks dead for half a second before anything moves. INP measures the whole stretch from interaction to next paint, in three parts — input delay while the main thread is busy, the event handlers themselves, and presentation delay from handler done to pixels on screen. FE-PERF-005 covers tracing the delay to the work behind it; this rule covers what to do with work that stays on the main thread once you've found it. Slicing and yielding mostly rescue the first two parts. If presentation delay comes from a huge DOM or expensive layout, yielding a hundred times won't help; that's a separate problem.

1. **Slice by time, not by item count.** Give each slice a time budget, process items until the budget runs out, then yield. There's no canonical number: 50 ms is the long-task diagnostic line, and slicing right up against it still leaves input waiting nearly 50 ms. Starting somewhere around 8–16 ms and tuning on a low-end device is a reasonable experiment, not a standard. Don't yield per item either — every yield queues a new task, and the scheduling overhead can stretch the total time well past the work itself.
2. **Feature-detect the yield mechanism, always keep a fallback.** `scheduler.yield()` is the nicest tool for this right now: awaiting it parks your continuation in a later task, the browser gets to handle queued input in between, and the continuation jumps ahead of ordinary tasks at the same priority, so it resumes sooner than a `setTimeout` fallback would. But it isn't Baseline yet — at verification time Chrome/Edge 129+ and Firefox 142+ have it, Safari doesn't. Calling bare `scheduler.yield()` in Safari throws on the spot, so probe `globalThis.scheduler?.yield` first and fall back to `setTimeout(resolve, 0)`, or queue a macrotask with `MessageChannel` (no timer clamping, but close the ports when done instead of relying on GC; in Node, unclosed ports hang the process). The fallback queues at the back and nested timers can be clamped to around 4 ms; resuming a bit later is fine; degraded functionality is not. Two misconceptions to avoid: `await Promise.resolve()` only queues a microtask, and microtasks drain before the browser handles input or paints, so nothing has yielded; `requestAnimationFrame` waits for the next frame and may not fire for a long time on a hidden page, and synchronous heavy work inside its callback still defers that frame's paint, so it isn't a general-purpose yield. Batched requests (a concurrency limit, see `FE-JS-004`) and yielding the main thread (slicing a single task) solve different problems; neither implies the other is solved.
3. **Don't assume the priority is cleverer than it is.** Called from an ordinary event handler, `scheduler.yield()` resumes at the default `user-visible` priority. It inherits a different priority — and an abort signal — only when the code is already running inside a `scheduler.postTask()` task. If background batch work should defer to interaction, put the batch in a low-priority `postTask` or keep its slices short; yield won't figure it out on its own. Work that can wait and can be dropped (cache warming, deferred analytics) can use `requestIdleCallback` — but probe `typeof globalThis.requestIdleCallback === 'function'` first, because Safari doesn't support it and a bare call throws on the spot; same rule as `scheduler.yield`: detect first, always keep a fallback (`setTimeout` when the API is absent). Give it a `timeout` too, because a busy page may not go idle for a long while.
4. **Feedback first, heavy lifting second; check identity on resume.** Paint the pressed state or loading indicator, then yield, then do the heavy work. Reverse the order and the user sees a click that did nothing. Before each slice resumes, ask whether this task is still the current intent: if the query changed, the component unmounted, or the user cancelled, stop — don't commit stale results. Errors thrown across a yield need an exit, not an unhandled rejection.

## Rationale and typical failure consequences

The classic fake fix is making the loop `async` and awaiting `Promise.resolve()` per item. The code looks asynchronous; the main thread still chews through every row before input gets a turn, and INP doesn't move. The other failure is testing only in Chrome and calling `scheduler.yield()` bare — Safari users click Filter and get an exception instead of results. Quieter but real: slices cut so fine that every row yields, doubling total time on a low-end phone while everyone blames the data for growing.

## Positive example

```js
// Probe first, fall back second: Safari has no scheduler.yield,
// and the setTimeout path still yields properly.
function yieldToMain() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// Idle callbacks are only for work that can wait and can be dropped. Safari
// has no requestIdleCallback, so probe and fall back the same way, and always
// pass a timeout — never wait for idle indefinitely.
function scheduleIdle(work) {
  if (typeof globalThis.requestIdleCallback === 'function') {
    return globalThis.requestIdleCallback(work, { timeout: 2000 });
  }
  return setTimeout(() => work({ didTimeout: true, timeRemaining: () => 0 }), 0);
}

// budgetMs is only a starting point for experiments; tune it from measurements on target devices. isCurrent comes
// from the caller and turns false when the query changes or the component
// unmounts; stale slices stop instead of committing. If the caller omits
// isCurrent, treat the task as always current instead of throwing in the check.
async function filterRows(rows, match, { budgetMs = 8, isCurrent, show, onError }) {
  const current = typeof isCurrent === 'function' ? isCurrent : () => true;
  const result = [];
  try {
    // Yield once before the first slice: the pressed state or loading
    // indicator the caller just rendered can only reach the screen once the
    // main thread yields; running the first slice synchronously would
    // block that feedback behind it.
    await yieldToMain();
    if (!current()) return;
    let sliceStart = performance.now();
    for (const row of rows) {
      if (!current()) return;
      if (match(row)) result.push(row);
      if (performance.now() - sliceStart >= budgetMs) {
        await yieldToMain();
        if (!current()) return;
        sliceStart = performance.now();
      }
    }
    if (current()) show(result);
  } catch (error) {
    // Errors from a stale task are not reported via onError, so an old
    // query's failure cannot overwrite the new view; record them separately
    // here if telemetry needs them.
    if (current()) onError(error);
  }
}
```

The caller paints feedback before starting the heavy work: update the pressed state or loading indicator first, then call `filterRows`. Its yield before the first slice is what gives that feedback a chance to paint (yielding doesn't guarantee a paint, but not yielding guarantees the first slice blocks it). Never wait until thirty thousand rows are filtered for the first UI update.

## Negative example

```js
async function filterRows(rows, match, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve(); // Microtasks don't yield the main thread; input still queues behind them
    if (match(row)) result.push(row);
  }
  show(result);
}

async function refresh(rows, match, show) {
  await scheduler.yield(); // No feature detection: scheduler doesn't exist in Safari, so this throws
  show(rows.filter(match));
}
```

## Exceptions and non-applicability

A single indivisible synchronous call can't be sliced — parsing a huge JSON payload, one expensive forced layout. Yielding around it is theatre. Move that work to a Worker when the data can be structured-cloned or transferred, or switch to chunked/streaming processing. Work that finishes well within a frame doesn't need slicing at all. For large pure computation, evaluate a Worker first (FE-PERF-005); this rule governs the part you decide to keep on the main thread.

## Verification and coverage boundaries

Record the filter interaction on a target device (or with CPU throttling): the longest task should be broken up, input should get handled between slices, and total time shouldn't balloon from over-slicing. Then disable the detection branch to simulate a browser without `scheduler.yield` and run the same interaction through the fallback. Switch queries mid-slice and confirm the old result never overwrites the new view.

INP was not measured on real devices for this rule; slice budgets, fallback resume latency, and actual Safari behavior need verification in the target application. The `scheduler.yield` compatibility picture follows MDN as of the verification date and should be rechecked before this rule is merged.
