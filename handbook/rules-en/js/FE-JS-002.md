## Requirements

This rule has three parts: strict equality, Promise concurrency combination, and no silent error swallowing. Review must check each item. Equality is lint-checked; Promise choice and error swallowing are caught by review and tests, so matching one part does not excuse missing the others.

1. **Use strict equality (`===` / `!==`) by default and eliminate implicit type-conversion comparisons**:
   - Ordinary value comparisons must use `===` and `!==`; relying on `==` / `!=` to trigger implicit type conversion between strings, booleans, and numbers is prohibited;
   - **Nullish checks for ordinary business values**. Once objects with the `[[IsHTMLDDA]]` internal slot are excluded, `value == null` is equivalent to `value === null || value === undefined`. The non-nullish check `value != null` is equivalent to `value !== null && value !== undefined`. For inputs that may contain the browser `document.all`, strict double checks must be used.
   - **Tool boundary**. ESLint `eqeqeq: ['error', 'smart']` allows comparisons against a `null` literal, `typeof` comparisons, and comparisons of two literals of the same type. This handbook still requires strict comparisons for the latter two categories. With numeric input, `typeof value == new String('number')` passes that rule and evaluates to true, whereas changing it to `===` makes it false.
2. **Explicitly choose the `Promise` concurrency combinator by business semantics and handle rejections correctly**:
   - When multiple independent async tasks **must all succeed to form a valid result**, use `Promise.all`, and note that after a single item fails, `Promise.all` rejects immediately; if the remaining in-flight requests should not keep consuming resources or producing side effects, cancel them proactively through a shared `AbortController`;
   - When multiple independent async tasks **allow partial success and partial degradation**, use `Promise.allSettled`, and **explicitly check every item's `status === 'rejected'` branch** (record the reason, report metrics, or output perceptible local degradation information to the UI);
   - Starting work and attaching rejection handling must happen in the same tick: do not start a batch of Promises and only gather them up to await later. Building the tasks array and handing it straight to a combinator in the same tick, as in the example, is fine. A synchronous throw from a start function must be converted into a rejection (for example by wrapping it in an `async` callback), so no rejection goes unhandled.
3. **No silent error swallowing**:
   - Never write an empty `catch {}`, `.catch(() => {})`, or a `.catch(() => null)` with no log and no feedback to mask an exception;
   - Any locally caught exception must satisfy one of three conditions: it is rethrown upward (context may be wrapped as `cause`), it enters a clearly observable UI error/degraded recovery state, or it is written to controlled error reporting with an explanation of why safe degradation is acceptable.

**Choose the combinator by what results are still needed after a failure.** When both the order and the exchange rate are indispensable, `Promise.all` may be used, and no total price is shown after any rejection. Independent inventory and reviews may use `allSettled` to show success and failure separately. Putting two writes into `all` provides no transactional guarantee; after the first fails, the second may still complete.

## Rationale and typical failure consequences

1. **The implicit conversion trap of loose equality**: under the ECMA-262 loose equality algorithm, `'' == 0`, `0 == false`, `'0' == false`, `[] == false`, and `' \t\n ' == 0` all evaluate to `true`, while `null == 0` is `false`. Once a back-end field or form string changes type, `==` often judges the wrong branch as a hit, causing silent logic errors. None of `0`, `false`, or `""` is loosely equal to `null`. `document.all` in the browser is the exception: it is loosely equal to both `null` and `undefined` respectively, yet strictly equal to neither.
2. **Consequences of concurrent `Promise` misuse and silent error swallowing**:
   - When `Promise.all` is misused for loading multiple mutually independent page sections, a timeout in one non-core recommendation card drags down rendering of the whole page's main content;
   - Using only `.filter((r) => r.status === 'fulfilled')` on `Promise.allSettled` to discard `rejected` entries, or writing `.catch(() => [])` everywhere, leaves interface authentication failures, contract changes, or server `500`s in a long-lived "no-error blank list" state, so online faults cannot be noticed and located in time.

## Positive example

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // Compliant point 1: eqeqeq smart permits the explicit null check value == null; all ordinary comparisons use === / !==
  if (panelIds == null || panelIds.length === 0) {
    return [];
  }
  if (typeof panelIds === 'string') {
    throw new TypeError('panelIds must be an array of IDs; a string would be split per character');
  }

  // Use an independent ID snapshot. An async callback also turns a synchronous throw during task creation into a rejection.
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId must be a non-empty string');
    }
    return fetchPanel(panelId);
  });

  // Compliant point 2: when partial degradation is allowed, use Promise.allSettled and handle every rejected branch explicitly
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
    // Contract: onPartialFailure must not throw. Reporting code guards itself,
    // so a throwing callback cannot take the successfully loaded panels down with it.
    onPartialFailure(failures);
  }

  return loadedPanels;
}

// Compliant point 3: when only all-success counts, use Promise.all; any failure cancels the remaining in-flight requests via a shared AbortController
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

## Negative example

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds, statusCode) {
  // Violation 1: loose comparison triggers implicit type coercion (e.g. '' == 0, '0' == false)
  if (statusCode == 0 || panelIds.length == false) {
    return [];
  }

  try {
    // Violation 2: a single non-critical endpoint failure is silently swallowed by an empty .catch(() => null), losing the failure signal entirely
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item != false);
  } catch {
    // Violation 3: an empty catch block silently swallows unexpected exceptions
    return [];
  }
}
```

## Exceptions and non-applicability

- When an exact nullish check is required for arbitrary host objects, `typeof value === "undefined"` must not replace strict double checks; in the browser, `typeof document.all` also returns `"undefined"`.
- When comparing `NaN` (`NaN === NaN` is `false`) or when `+0` and `-0` must be distinguished, use `Number.isNaN(value)` or `Object.is(a, b)`.
- Inside a resource-cleanup helper, when a local failure genuinely needs isolation and controlled diagnostic information has been recorded, absorbing the exception to avoid overriding the main business error is allowed (see `FE-JS-001`), but an observable handling trace must remain; it must not be silently ignored with an empty `catch {}`.

## Verification and coverage boundaries

Make one item throw synchronously when the task is created and another succeed after a delay. Then redo it with an async rejection. Check the error notice, the available sections, and late side effects. Before resubmitting, check already-completed items first, to prevent partial success from becoming duplicate writes.

- **Static check (`static`, `partial`)**: this repository enables `eqeqeq: ['error', 'smart']` in `eslint.config.mjs`, with positive/negative fixtures registered in `fixtures/lint/`, production-config probes in `scripts/verify-fixtures.mjs`, and production-config live tests in `tests/unit/doc-examples.test.ts` (precisely verifying that `x == null`, `typeof` comparisons, and same-type literal comparisons are all allowed by `smart`, while loose comparisons of ordinary variables are precisely blocked under the target key `eqeqeq`).
- **Behavior and manual review boundaries (`manual`)**: static rules cover only the equality operator and do not block `typeof x == 'string'` or same-type literal `==`; nor can they judge whether `Promise.all` versus `Promise.allSettled` matches the business semantics; silent swallowing in `.catch(...)` is checked only for the `() => {}` and `() => null` forms, empty `catch` blocks are blocked by an explicitly configured `no-empty` (`allowEmptyCatch: false`), a comment-only empty `catch` still passes, and `.catch(namedEmptyFn)` cannot be checked. This must be continuously verified through async failure-branch unit tests and code review.
