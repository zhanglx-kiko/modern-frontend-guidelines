## Requirements

For large batches of tasks, limit how many start simultaneously according to service capacity and measured resource cost. Store the functions to execute or the inputs, and call them only when their turn comes. Starting all requests first and then waiting in groups cannot reduce the startup peak.

A single task running too long and needing to yield the main thread is a different matter, covered by `FE-PERF-006`; batched requests (a concurrency limit) and yielding the main thread (slicing a single task) solve different problems, and neither implies the other is solved.

## Rationale and typical failure consequences

If every item starts a download inside `map`, resources are already occupied simultaneously before the promises are passed to `allSettled`; the peak in connections, memory, and server quota forms at the moment of starting, and later grouped waiting cannot bring it down.

## Positive example

```js
// Simple batching. The caller renders successes and errors keyed by id; a slow item holds up its batch.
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
```

## Negative example

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // Everything has already started
  for (const task of pending) {
    await task; // After an earlier item fails, other rejections may still go unhandled
  }
}
```

## Exceptions and non-applicability

A small number of independent requests may run concurrently directly. If a group contains slow tasks, a fixed number of consumers may claim the next item in completion order.

## Verification and coverage boundaries

Provide five items with a limit of two, pause the first batch of tasks first, and confirm only two items start. Reject one item and complete another, then check the subsequent batches and all five results.

This repository does not automatically collect business peaks; verify with controllable tasks.
