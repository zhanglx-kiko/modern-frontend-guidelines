## Requirements

1. **No silent error swallowing**:
   - Never write an empty `catch {}`, `.catch(() => {})`, or a `.catch(() => null)` with no log and no feedback to mask an exception;
   - Any locally caught exception must satisfy one of three conditions: it is rethrown upward (context may be wrapped as `cause`), it enters a clearly observable UI error/degraded recovery state, or it is written to controlled error reporting with an explanation of why safe degradation is acceptable.

Discarding `rejected` entries in a concurrency combinator is also swallowing; combinator choice and per-item handling are covered by `FE-JS-009`, and strict equality and nullish checks by `FE-JS-008`.

## Rationale and typical failure consequences

Writing `.catch(() => [])` or an empty `catch {}` everywhere leaves interface authentication failures, contract changes, or server `500`s in a long-lived "no-error blank list" state, so online faults cannot be noticed and located in time. Swallowing also merges "no data" and "something broke" into one thing; neither users nor whoever is debugging can tell whether to retry or to wait.

## Positive example

```js
export async function loadPanels(fetchPanel, panelIds, reportFailure) {
  try {
    return await Promise.all(panelIds.map(async (id) => fetchPanel(id)));
  } catch (error) {
    // Report through the controlled channel, then rethrow: the caller enters an error state and
    // the failure signal is not lost
    reportFailure({ action: 'loadPanels', error });
    throw error;
  }
}

export async function loadOptionalBadge(fetchBadge, reportFailure) {
  // A non-critical side task may degrade, but must leave a trace and return a
  // user-visible degraded result
  return fetchBadge().catch((error) => {
    reportFailure({ action: 'loadOptionalBadge', error });
    return { degraded: true, count: null };
  });
}
```

## Negative example

```js
export async function loadPanelsUnsafe(fetchPanel, panelIds) {
  try {
    // Violation 1: one failed request is silently swallowed with
    // .catch(() => null), losing the failure signal entirely
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item !== null);
  } catch {
    // Violation 2: an empty catch block silently swallows unexpected exceptions
    return [];
  }
}
```

## Exceptions and non-applicability

- Inside a resource-cleanup helper that genuinely must isolate a local failure and has recorded controlled diagnostic information, digesting the exception to avoid masking the main business error is allowed (see `FE-JS-001`), but an observable trace must remain; a silent empty `catch {}` is not allowed.
- When a non-critical side task degrades tolerantly, a controlled error log must still be recorded explicitly or a degraded state shown.

## Verification and coverage boundaries

- **Static check (`static`, `partial`)**: explicitly pinned `no-empty` (`allowEmptyCatch: false`) flags empty `catch` blocks, and selectors flag `.catch(() => {})` and `.catch(() => null)`. Both checks are enabled for Vue `<script>` blocks and have positive/negative fixtures under `fixtures/lint/`. `@typescript-eslint/only-throw-error` is enabled for application source and fixtures, but disabled for tests. A comment-only empty `catch` passes, and `.catch(namedEmptyFunction)` is not caught.
- **Behavior and manual review boundary (`unit` / `manual`)**: whether degradation is truly observable and the error state recoverable must be verified through async failure-branch unit tests and code review.
