## Requirements

Use the performance timeline to separate network wait, script parsing and execution, data processing, layout, and paint. Heavy computation can be sliced to yield the main thread, or evaluated for Worker transfer cost: Workers suit large computations over structured-cloneable or transferable objects (such as ArrayBuffer); the serialization cost of frequent small messages and large-object cloning may outweigh the benefit, so it must be measured. Consecutive `await Promise.resolve()` only queues microtasks and does not guarantee a chance for input and paint. For the slicing-and-yielding mechanics themselves (time budgets, detection and fallback, feedback before work), `FE-PERF-006` is the reference; this rule covers locating the bottleneck and the Worker/virtualization/code-splitting trade-offs, and the yield implementation in the example is the same one as in FE-PERF-006 — do not maintain two copies. A slice budget (such as 8ms) is an engineering value that leaves headroom for input and paint within the frame budget, and is not the same concept as the 50ms long-task diagnostic line: a single slice far below 50ms can still slow interaction by holding the thread continuously.

If the bottleneck is DOM count, try pagination first. Virtual lists save selection and focus by business ID, and verify row-height changes, keyboard reachability, and screen-reader experience; when rows carry a role that supports them (such as `option`/`row`/`listitem`), virtual lists use `aria-setsize`/`aria-posinset` to tell screen readers the total row count and position; on plain `div` rows those attributes are invalid ARIA — do not add them, and convey the total/position as visible text instead, and accept the trade-off that in-page find (Ctrl+F) cannot find unrendered rows, providing site search as an alternative when needed. If the initial bundle contains a rarely used exporter, dynamically import it on the operation, keeping a recovery entry after load failure.

## Rationale and typical failure consequences

After moving a computation into a microtask, the main thread may still process all rows before responding to input. When code splitting only reduces the initial download, the user may first discover an old chunk has expired when clicking export for the first time.

## Positive example

```js
// yieldToHost reference implementation: prefer scheduler.yield (probe first; see FE-PERF-001), or fall back to setTimeout, which defers to the next task
function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function buildPreview(rows, isCurrent, formatRow, show, onError) {
  const result = [];
  let start = performance.now();
  try {
    for (const row of rows) {
      if (!isCurrent()) return;
      result.push(formatRow(row));
      if (performance.now() - start >= 8) {
        await yieldToHost();
        start = performance.now();
      }
    }
    if (isCurrent()) show(result);
  } catch (error) {
    // Errors from formatRow and show must both surface, never become an unhandled
    // rejection (same rule as FE-PERF-006).
    if (isCurrent()) onError(error);
  }
}
```

## Negative example

```js
async function buildPreview(rows, formatRow, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve();
    result.push(formatRow(row));
  }
  show(result); // Overwrites the new preview even after the query has switched
}
```

## Exceptions and non-applicability

Short lists need not be virtualized; the 8 ms in the example is only an experiment starting point. If a single row is itself slow, yielding between rows still cannot split a single computation.

## Verification and coverage boundaries

With the same batch of long rows and short rows, separately record continuing to type while filtering, switching queries, and cross-screen keyboard selection. Compare the longest task, response time, initial bundle, and on-demand chunk transfer size, and simulate chunk load failure to check retry.

These approaches need measuring on target devices; this repository sets no uniform performance threshold for virtualization or slicing.
