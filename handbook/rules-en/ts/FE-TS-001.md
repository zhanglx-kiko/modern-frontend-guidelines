## Requirements

1. When calling a function or expression returning a `Promise` in TypeScript code, **its execution result and rejection path must be explicitly handled**, by one of the following legitimate means:
   - use `await` in an `async` function to wait and catch exceptions at an appropriate boundary;
   - `return` the `Promise` to the upper-level caller, which is responsible for unified handling;
   - at a synchronous callback boundary (such as a DOM event listener), explicitly attach `.catch(onRejected)` to handle rejection. The second argument of `.then(onFulfilled, onRejected)` handles only upstream rejection and cannot catch an error thrown by `onFulfilled` in the same call. The new Promise returned must also be handled.
2. **Barely calling a function returning a `Promise` without handling its result is forbidden**, as is **merely using `void someAsyncTask()` to discard the Promise**.
3. The ESLint configuration of this repository's checked TypeScript projects must integrate real TypeScript type information and explicitly set both the `ignoreVoid` and `ignoreIIFE` options of `@typescript-eslint/no-floating-promises` to `false` (asynchronous IIFEs must likewise handle rejection and must not bypass via IIFE form).

## Rationale and typical failure consequences

When a `Promise` is neither `await`ed nor `return`ed and has no rejection handler attached, if its asynchronous operation fails it may become an unhandled rejection reported by the host.

Many teams habitually keep typescript-eslint's default `ignoreVoid: true`, using `void loadRuleDetail(id)` to eliminate the warning. However, the `void` operator only evaluates and discards the expression result at the syntax level and **attaches no rejection-handling logic at all**. Once the request fails or parsing errors, that rejection still escapes as an unhandled exception, and the UI may be stuck forever in a loading state or keep a stale error state.

## Positive example

```ts
export async function refreshRuleAndReturn(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // Valid approach 1: await and propagate to the upper boundary
  const detail = await loadDetail(id);
  return detail;
}

export function triggerRuleLoadInEvent(
  loadDetail: (id: string) => Promise<void>,
  id: string,
  onError: (reason: unknown) => void
): void {
  // The async wrapper catches both loadDetail's synchronous throws and asynchronous rejections;
  // an error thrown by onError must also be caught here and must not produce a new unhandled rejection.
  const run = async (): Promise<void> => {
    try {
      await loadDetail(id);
    } catch (error) {
      try {
        onError(error);
      } catch {
        // The error handler itself failed: log to the controlled diagnostics channel; do not throw again
      }
    }
  };
  run().catch(() => {
    // run already absorbs every failure internally; this is only a last line of defense against unhandled rejections
  });
}

export function forwardRuleLoad(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // Valid approach 3: return directly for the caller to handle
  return loadDetail(id);
}
```

## Negative example

```ts
export function badFloatingCalls(loadDetail: (id: string) => Promise<string>, id: string): void {
  // Violation 1: a floating Promise, neither awaited/returned nor given error handling
  loadDetail(id);

  // Violation 2: discarding with void alone cannot capture runtime rejections (ignoreVoid: false rejects this pattern)
  void loadDetail(id);
}
```

## Exceptions and non-applicability

- This rule does not forbid "starting asynchronously without blocking the current synchronous callback", but requires rejections to be explicitly digested at the start point or inside the wrapping function (for example `task().catch(handleError)`), rather than a bare call or bare `void`.
- JavaScript files not integrated with the type service cannot run `@typescript-eslint/no-floating-promises` and need runtime `unhandledrejection` monitoring together with code review as the safeguard.

## Verification and coverage boundaries

Separately make the request reject, the success callback throw, and error reporting fail. Check which errors enter the recovery UI and which segment still produces a new rejection. Passing `ignoreVoid: false` alone cannot prove the whole chain is safe.

- **Type-aware static checking (`static` + `type`)**: `eslint.config.mjs` provides real TS type information respectively for application source (`tsconfig.app.json`), tests and configuration (`tsconfig.node.json`), and verification fixtures (`tsconfig.fixtures.json`), enabling `@typescript-eslint/no-floating-promises: ['error', { ignoreVoid: false, ignoreIIFE: false }]`. `scripts/verify-fixtures.mjs` doubly confirms through `calculateConfigForFile` and diagnostic verification that the rule truly takes effect.
- **Coverage boundary (`manual`)**: static checking cannot judge whether the inside of `.catch(...)` truly feeds errors back to the user or recovers state (for example, an empty callback `.catch(() => {})` or a catch containing only comments can pass lint yet silently swallow unexpected rendering or runtime faults); behavior tests and manual review have to catch what it misses.
