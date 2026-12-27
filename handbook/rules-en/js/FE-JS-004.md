## Requirements

For large batches of tasks, limit how many start simultaneously according to service capacity and measured resource cost. Store the functions to execute or the inputs, and call them only when their turn comes. Starting all requests first and then waiting in groups cannot reduce the startup peak.

When input responsiveness is needed, move heavy computation to a suitable Worker, or split it into multiple tasks by time budget and genuinely yield the main thread between slices. `await Promise.resolve()` is not yielding: a microtask checkpoint keeps emptying the queue, and consecutive microtasks can defer rendering and input handling. Choose a compliant yielding mechanism by semantics, after a capability check: `scheduler.yield()` (preferred when available; resumption preserves task-priority semantics; Safari does not implement it yet, hence the capability check and fallback); `setTimeout(0)` yields to a macrotask (with nested-clamping delay); `MessageChannel` yields to a macrotask with no clamping, but port lifecycle must be managed; `requestAnimationFrame` only guarantees a callback before the next paint, and synchronous heavy work inside the callback still defers that frame's paint, so it cannot count as yielding. Batched requests (a concurrency limit) and yielding the main thread (slicing a single task) solve different problems; neither implies the other is solved.

## Rationale and typical failure consequences

If every item starts a download inside `map`, resources are already occupied simultaneously before the promises are passed to `allSettled`. If a large number of cache hits are instead processed in consecutive microtasks, the cancel button may not respond until everything completes.

## Positive example

```js
// Simple grouping. The caller presents successes and errors by id; a slow item holds up its group.
export async function previews(ids, limit, load) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit');
  const queue = [...ids];
  const results = [];
  for (let i = 0; i < queue.length; i += limit) {
    const batch = queue.slice(i, i + limit);
    const outcomes = await Promise.allSettled(batch.map(async (id) => load(id)));
    outcomes.forEach((outcome, j) => results.push({ id: batch[j], outcome }));
  }
  return results;
}

// Yield the main thread: probe scheduler.yield, falling back to a MessageChannel macrotask when unavailable
export function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      channel.port1.close(); // Close the ports when done; do not rely on GC (Node hangs otherwise)
      channel.port2.close();
      resolve();
    };
    channel.port2.postMessage(null);
  });
}

// Slice heavy synchronous work by a time budget and yield between slices so input and painting can interleave.
// Slicing cannot help when a single item already exceeds the budget; split the item or move it to a Worker.
export async function processInSlices(items, processOne, budgetMs = 8) {
  if (!Number.isFinite(budgetMs) || budgetMs < 0) throw new RangeError('budgetMs');
  let sliceStart = performance.now();
  for (const item of items) {
    processOne(item);
    if (performance.now() - sliceStart >= budgetMs) {
      await yieldToHost();
      sliceStart = performance.now();
    }
  }
}
```

## Negative example

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // All already started
  for (const task of pending) {
    await task; // After an earlier item fails, other rejections may still go unhandled
    await Promise.resolve(); // Does not guarantee a paint
  }
}
```

## Exceptions and non-applicability

A small number of independent requests may run concurrently directly. If a group contains slow tasks, a fixed number of consumers may claim the next item in completion order.

## Verification and coverage boundaries

Provide five items with a limit of two, pause the first batch of tasks first, and confirm only two items start. Reject one item and complete another, then check the subsequent batches and all five results. Separately measure input latency with a large number of synchronous hits.

This repository does not automatically collect business peaks or frame times; verify separately with controllable tasks and browser performance recordings.
