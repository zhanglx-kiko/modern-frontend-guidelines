## Requirements

1. **Traditional Hooks must only be called unconditionally at the top level**: when calling `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`, or any custom `use*` Hook in a React function component or custom Hook, **they must be at the function top level, before all early `return`s**; never place them in an `if` branch, a `for`/`while`/`.map()` loop, a `try/catch/finally` block, or a nested callback.
2. **Call Hooks only from React functions**: do not call Hooks in ordinary JavaScript utility functions, class component methods, event-handler callbacks, or inside `useMemo`/`useEffect` callback bodies.
3. **Distinguish the React 19 `use()` API conditional-call exception accurately**:
   - React 19 `use(Promise | Context)` may be called inside `if` branches, after an early `return`, and inside loops, to read `Context` on demand or unwrap a `Promise` from the server/cache layer; note that reading Context with `use()` is not supported in Server Components, so do not copy this path into a server component;
   - `use()` **must still** be called inside a React function component or custom Hook, not in event handlers or ordinary module functions;
   - Do not use the conditional-call feature of `use()` as an excuse to put traditional Hooks (such as `useContext`, `useState`, or a custom Hook that internally calls traditional Hooks) into conditionals or loops;
   - When `use()` reads a `Promise`, an outer `<Suspense>` must catch the suspension; when the Promise may reject, an Error Boundary must also catch the failure. Do not repeatedly create an uncached `new Promise` / `fetch()` inside a client render function and pass it directly to `use()`. A Promise left unconsumed by a conditional early return still needs someone to catch its later rejection: whoever creates it in the parent must attach a rejection backstop (for example in the cache layer) instead of relying on a `use()` that never ran (same rule as `FE-TS-001`).
   - **Do not wrap `use()` in `try/catch/finally`**: suspension and rejection are handled by outer boundaries, and expected rejections should first be converted at the resource layer into displayable business results.
4. **Follow the naming convention**: custom Hooks must be named `use` plus a capital letter (such as `useRuleFilter`); pure utility functions that call no Hook or `use()` internally must not be named starting with `use`.

## Rationale and typical failure consequences

React associates state across renders by call order. If a conditional branch skips or adds a `useState` call, subsequent state may read the wrong slot, and a runtime error for inconsistent Hook counts may occur. A normal first visit does not prove it stays safe after the condition switches.

React 19 allows reading Context or a Promise through `use()` in conditionals and loops, but `use()` must not be wrapped in `try/catch`. Suspension and failure go to outer boundaries, or expected rejections can first be converted at the resource layer into displayable business results.

## Positive example

```tsx
import { createContext, use, useState } from 'react';

interface DensityContextValue {
  readonly compact: boolean;
}

const DensityContext = createContext<DensityContextValue>({ compact: false });

interface RuleDetail {
  readonly id: string;
  readonly summary: string;
  readonly body: string;
}

interface RulePreviewCardProps {
  readonly enabled: boolean;
  readonly detailPromise: Promise<RuleDetail> | null;
}

export function RulePreviewCard({ enabled, detailPromise }: RulePreviewCardProps) {
  // Valid: all traditional Hooks are called unconditionally at the top level, before any early return
  const [expanded, setExpanded] = useState(false);

  if (!enabled || detailPromise === null) {
    return null;
  }

  // Valid (official React 19 exception): use(Context) and use(Promise) may be called after an early-return condition
  // Provided that: this is still inside a React function component, detailPromise is cached by the parent or passed from the server, and a Suspense boundary covers it;
  // when enabled is false this component does not consume detailPromise, so the parent's cache layer must handle its rejection
  const { compact } = use(DensityContext);
  const detail = use(detailPromise);

  return (
    <article data-compact={compact}>
      <p>{detail.summary}</p>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? '收起' : '展开'}
      </button>
      {expanded && <p>{detail.body}</p>}
    </article>
  );
}
```

The toggle reads 收起 (collapse) or 展开 (expand).

## Negative example

```tsx
import { createContext, use, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

interface BrokenPanelProps {
  readonly ruleId: string | null;
  readonly tags: readonly string[];
}

export function BrokenRulePanel({ ruleId, tags }: BrokenPanelProps) {
  if (!ruleId) {
    return <p>未选择规则</p>;
  }

  // Violation 1: calling a traditional Hook after an early return breaks Hook call order when ruleId goes from empty to non-empty
  const [pinned, setPinned] = useState(false);

  // Violation 2: mistakenly treating traditional useContext as React 19 use() and putting it in a conditional branch
  const theme = pinned ? useContext(ThemeContext) : 'light';

  // Violation 3: calling a traditional Hook in a loop; a change in tags length crashes at runtime
  for (const tag of tags) {
    useEffect(() => {
      console.info(tag);
    }, [tag]);
  }

  function handleInspect(): void {
    // Violation 4: calling React 19 use() in an event handler; use() is likewise allowed only while rendering a component or custom Hook
    const currentTheme = use(ThemeContext);
    setPinned(currentTheme === 'dark');
  }

  return (
    <button type="button" data-theme={theme} onClick={handleInspect}>
      {ruleId}
    </button>
  );
}
```

未选择规则 means “No rule selected.”

## Exceptions and non-applicability

- **No exceptions for traditional Hooks**: `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`, and all custom Hooks accept no "conditional call" or "loop call" exemption; to enable conditionally, let a top-level Hook handle the condition internally, or split out an independent child component for conditional rendering.
- **React 19 `use()` only relaxes the conditional and loop constraints**: it does not relax the "must be called inside a component/custom Hook" constraint, and does not apply to versions before React 19 (React 18 and earlier have no `use()` API).
- **Not applicable across frameworks**: Vue Composables, Svelte Runes, and Angular Signals have their own context-binding rules; do not mechanically apply this rule to non-React projects.

## Verification and coverage boundaries

- **Static check (`static`)**: this repository's `eslint.config.mjs` enables `eslint-plugin-react-hooks` 7.1.1 `react-hooks/rules-of-hooks: 'error'`, verified through positive/negative `.tsx` fixtures in `fixtures/lint/` and an in-memory probe on the `examples/react-next/src/components/RuleChecklistClient.tsx` production path.
- **Real-browser sample and manual review boundaries (`browser` / `manual`)**: `scripts/verify-examples.mjs` verifies the React 19 + Next.js 16 sample interaction in real Chromium; static rules rely on component and `use*` naming conventions and cannot prove whether the Promise passed to `use(promise)` is repeatedly created during rendering or wrapped by `<Suspense>` and an Error Boundary, so those boundaries still require component/browser tests and manual review.
