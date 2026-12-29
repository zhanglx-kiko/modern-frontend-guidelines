## Requirements

1. A `finally` block is used only for wrap-up and resource cleanup (for example, closing handles, clearing timers, and recording wrap-up state). **Control flow statements that would cause an abrupt completion record to escape `finally` must never be written in a `finally` block** (including a direct `return`, a directly outward-propagating `throw`, and a `break` / `continue` that jumps out of an outer loop or to an outer label).
2. Compute the return value inside `try`/`catch`, then `return` it once after the `try...finally` statement. `finally` still runs before a `return` from `try` or `catch` takes effect, so a direct `return` does not skip the wrap-up; a single exit makes the branches clearer and avoids allowing control flow or a cleanup function throwing in `finally` to override the return value or an exception that must propagate upward.
3. Clearly distinguish **ECMAScript runtime semantics**, the **team engineering prohibition**, and **ESLint 10.17.0 tool behavior**:
   - A `return` inside a nested function, arrow function, or class method defined in `finally` acts only on that sub-function itself; it is legal and ESLint allows it;
   - A `break` / `continue` in a loop or `switch` inside `finally` that only terminates that inner structure (without targeting an outer label) is consumed internally at runtime and does not change the `normal` completion type of `finally`; ESLint 10.17.0 also allows it;
   - A `try { throw ... } catch { ... }` nested in `finally` is locally caught at runtime and does not escape `finally`, but ESLint 10.17.0 `no-unsafe-finally` still conservatively reports it; in engineering practice such complex cleanup logic should also be extracted into an independent protected function rather than stacked inside the `finally` block;
   - If an external cleanup function called from `finally` throws an uncaught exception at runtime, it likewise overrides the original `try`/`catch` result, and static lint cannot detect this; it must be covered by exception protection in the cleanup function itself and by unit tests.
4. Cleanup logic that may throw is first extracted into its own function that catches its exceptions internally and never throws outward; `finally` then calls that function; the positive example must not demonstrate fault tolerance with a `try/catch` nested inside `finally` (consistent with point 3, to avoid it being copied). A simple assignment such as `loading = false` can sit directly in `finally`; it does not need its own function. Cleanup errors go to controlled reporting (see `FE-JS-002`); the `console.warn` in the example is only a placeholder. A Promise returned by async cleanup must be awaited at an async boundary with its rejection caught (a synchronous `try/finally` cannot catch a rejection that happens later), or the contract must state explicitly that it is not awaited and what the consequences are; a cleanup rejection must not become an unhandled rejection or override the original result.

## Rationale and typical failure consequences

Under ECMA-262, 17th edition (`14.15.3 Runtime Semantics: Evaluation`), when the engine evaluates `try ... finally`, it first saves the completion record `B` produced by `try` (or `catch`), then evaluates `finally` to produce completion record `F`. **Only when `F.[[Type]]` is not `normal` (that is, an abrupt completion record ultimately escapes the `finally` block) does the engine discard `B` and use `F` instead**; if `F.[[Type]]` is `normal`, the engine restores the original `B`.

**Writing `return` / `throw` in `finally` is not an ECMAScript syntax error**; the code parses and runs normally, which makes the defect highly insidious:

- A real business error or network exception thrown in `try` is completely swallowed by a `return` in `finally`, and the caller mistakenly believes the operation succeeded;
- A valid return value computed in `try` is overridden by a default value or a `throw` in `finally`, silently returning wrong data or masking the root cause;
- A `break` / `continue` in `finally` targeting an outer loop or label bypasses the pending exception throw;
- A cleanup function called from `finally` unexpectedly throws at runtime, likewise escaping `finally` as a `throw` completion record and overriding the original `try` exception.

## Positive example

```js
// Standalone, guarded cleanup function: it contains its own failures, and no exception escapes.
// onCleanup may be synchronous or return a Promise; rejections are caught here.
// To wait until cleanup actually finishes, await this function at an async boundary;
// a synchronous boundary only guarantees it cannot override the original result; it cannot wait for cleanup to finish.
async function notifyCleanupSafely(onCleanup, result) {
  try {
    await onCleanup(`cleaned:${result}`);
  } catch {
    console.warn('规则清理记录失败'); // Placeholder: replace with controlled reporting in a real project, preserving the original result or exception
  }
}

export function parseRuleTag(rawInput, onCleanup) {
  let result = 'UNKNOWN';
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Rule tag must not be empty');
    }
    result = trimmed.toUpperCase();
  } finally {
    // Cleanup lives in its own guarded function: no nested try/catch, no control flow in finally.
    // This synchronous boundary explicitly does not wait for cleanup to finish (it may
    // complete after the return), but its rejection is already caught inside the function,
    // so it cannot become an unhandled rejection.
    void notifyCleanupSafely(onCleanup, result);
  }
  return result;
}
```

The warning says “Failed to log rule cleanup.”

## Negative example

```js
export function parseRuleTagUnsafe(rawInput) {
  try {
    if (!rawInput.trim()) {
      throw new Error('Rule tag must not be empty');
    }
    return rawInput.trim().toUpperCase();
  } finally {
    // Violation 1: a direct return produces an abrupt completion escaping finally, swallowing the try block's Error and overriding the return value
    return 'FALLBACK';
  }
}

export function maskOriginalOutcomeWithThrow(rawInput) {
  try {
    return rawInput.trim().toUpperCase();
  } finally {
    // Violation 2: a throw propagating straight out overrides the try block's normal return value or original exception
    throw new Error('Cleanup failure masked original outcome');
  }
}
```

## Exceptions and non-applicability

- No business exceptions are allowed for `return`, `throw`, and outer `break` / `continue` that would cause an abrupt completion record to escape `finally`.
- A `return` inside an arrow function, ordinary function, or class method declared in `finally`, and a local `break`/`continue` inside a loop/`switch` within `finally`, are internal local control flow; they do not change the completion type of the outer `finally` and are not prohibited by this rule.
- If cleanup logic genuinely needs internal fault tolerance, encapsulate it as an independent helper function with no leaking exceptions (completing the `try/catch` inside the helper body), avoiding a `throw` nested directly in the `finally` block, which triggers the conservative ESLint warning and reduces readability.

## Verification and coverage boundaries

Replace the observer with a function that throws directly, then with one returning a rejected Promise. A valid tag should still return uppercase, an empty tag should still throw the original validation error, and the rejection must not become unhandled. To assert that cleanup has finished, await the cleanup function at an async boundary; a synchronous `try` cannot wait for a rejection that happens later.

- **Static check (`static`)**: `eslint.config.mjs` enables `no-unsafe-finally: 'error'` in ESLint 10.17.0 for JS/MJS/TS production source and fixtures, and `scripts/verify-fixtures.mjs` verifies the default production-path probes and the paired positive/negative fixtures.
- **Behavior and tool-boundary unit tests (`unit`)**: `tests/unit/rule-behaviors.test.ts` proves at runtime that a direct `return`/`throw` in `finally` and a cleanup function throwing at runtime override the original result, and verifies the real behavior differences of ESLint 10.17.0 for an inner-loop `break` (allowed), a nested-function `return` (allowed), and a locally caught `throw` in a nested `try/catch` (conservatively reported).
- **Coverage boundaries and manual review (`manual`)**: because a static AST rule cannot prevent a called cleanup function from throwing at runtime and takes a conservative stance on locally caught `throw`, coverage for this rule is accurately marked `partial`; runtime exception protection in cleanup functions still needs unit tests and manual review as a backstop.
