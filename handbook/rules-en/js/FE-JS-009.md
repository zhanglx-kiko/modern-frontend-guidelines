## Requirements

1. **Explicitly choose the `Promise` concurrency combinator by business semantics and handle rejections correctly**:
   - When multiple independent async tasks **must all succeed to form a valid result**, use `Promise.all`, and note that after a single item fails, `Promise.all` rejects immediately; if the remaining in-flight requests should not keep consuming resources or producing side effects, cancel them proactively through a shared `AbortController`;
   - When multiple independent async tasks **allow partial success and partial degradation**, use `Promise.allSettled`, and **explicitly check every item's `status === 'rejected'` branch** (record the reason, report metrics, or output perceptible local degradation information to the UI);
   - Starting work and attaching rejection handling must happen in the same tick: do not start a batch of Promises and only gather them up to await later. Building the tasks array and handing it straight to a combinator in the same tick, as in the example, is fine. A synchronous throw from a start function must be converted into a rejection (for example by wrapping it in an `async` callback), so no rejection goes unhandled.
   - **Never write `new Promise(async (resolve, reject) => { ... })`**: an error thrown inside an `async` executor has nobody to catch it, and the outer Promise may never settle. If the logic is async, write an `async` function and return it; if you truly need an executor, keep it a plain function and wire the inner Promise's rejection through to `reject`.

**Choose the combinator by what results are still needed after a failure.** When both the order and the exchange rate are indispensable, `Promise.all` may be used, and no total price is shown after any rejection. Independent inventory and reviews may use `allSettled` to show success and failure separately. Putting two writes into `all` provides no transactional guarantee; after the first fails, the second may still complete.

## Rationale and typical failure consequences

- When `Promise.all` is misused for loading multiple mutually independent page sections, a timeout in one non-core recommendation card drags down rendering of the whole page's main content;
- Using only `.filter((r) => r.status === 'fulfilled')` on `Promise.allSettled` to discard `rejected` entries leaves interface authentication failures, contract changes, or server `500`s in a long-lived "no-error blank list" state, so online faults cannot be noticed and located in time (silent swallowing itself is covered by `FE-JS-002`).

## Positive example

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // Take an independent snapshot of the ids. The async callback also converts synchronous
  // throws during task creation into rejections.
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId 必须为非空字符串');
    }
    return fetchPanel(panelId);
  });

  // When partial degradation is acceptable, use Promise.allSettled and explicitly
  // handle every rejected branch
  const settled = await Promise.allSettled(tasks);
  const loadedPanels = [];
  const failures = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    if (outcome.status === 'fulfilled') {
      loadedPanels.push(outcome.value);
    } else {
      failures.push({ panelId: ids[index], reason: outcome.reason });
    }
  }

  if (failures.length > 0) {
    // By contract, onPartialFailure must not throw: reporting handles its own
    // failures so a throwing callback does not discard already loaded panels
    onPartialFailure(failures);
  }

  return loadedPanels;
}

// When all parts must succeed, use Promise.all and cancel the remaining in-flight
// requests through a shared AbortController on any failure
export async function loadOrderTotal(fetchPart, partIds) {
  const controller = new AbortController();
  try {
    const parts = await Promise.all(
      partIds.map(async (id) => fetchPart(id, { signal: controller.signal }))
    );
    return parts.reduce((sum, part) => sum + part.amountCents, 0);
  } catch (error) {
    controller.abort(); // Cancel the remaining in-flight requests so they stop consuming resources or causing side effects
    throw error;
  }
}
```

The error says “panelId must be a nonempty string.”

## Negative example

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds) {
  // Violation: only fulfilled entries are kept; rejected entries are silently
  // discarded and the failure signal is lost entirely
  const settled = await Promise.allSettled(panelIds.map((id) => fetchPanel(id)));
  return settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}
```

## Exceptions and non-applicability

- Non-critical side tasks outside the main flow (such as optional analytics reporting or secondary badge loading) may tolerate local failure inside `Promise.allSettled`, but must explicitly record a controlled error log or show a degraded state; silent discarding is not allowed.
- The concurrency limit (how many tasks start at once) is a separate concern, see `FE-JS-004`; choosing the right combinator does not bound the start peak.

## Verification and coverage boundaries

Make one item throw synchronously at creation time and another succeed after a delay. Repeat with an asynchronous rejection. Check the error message, the usable sections, and late side effects. Before resubmitting, check already completed items so partial success does not turn into duplicate writes.

- **Behavior and manual review boundary (`unit` / `manual`, `partial`)**: static rules cannot judge whether `Promise.all` or `Promise.allSettled` matches the business semantics, nor detect `rejected` entries being filtered away; async failure-branch unit tests (all succeed, one fails, all fail) and code review must cover this continuously.
