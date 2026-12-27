## Requirements

1. **Rendering must be idempotent**: for the same `props`, `state`, and `context` inputs, a React function component and a custom Hook must **return an equivalent result** on every render, without depending on hidden mutable state that drifts with call count.
2. **Do not directly modify existing data during rendering**:
   - Do not mutate a passed-in `props` object or array in place (such as `props.items.sort()` or `props.filter.keyword = ''`);
   - Do not directly modify the current `state` object or nested fields and then pass it to `setState`; construct a new immutable reference;
   - Do not keep modifying a JSX element's `props` object after creation, and do not modify external object arguments already passed to a custom Hook.
3. **Do not perform external side effects during rendering**: do not directly start network requests, modify the real DOM or `document.title`, write to `localStorage`, register timers, or modify module-level mutable variables at the top level of a component function body or custom Hook. Put user-triggered writes in event handlers, and use an Effect with proper cleanup for continuously synchronizing an external system. Framework-managed server-side read-only loading follows `FE-SSR-002`; do not mistakenly move server reads into a client Effect.
4. **Do not drive render output with `ref.current` during rendering**: a `ref` is an escape hatch outside React's render data flow, and the render function body must not read or rewrite a `ref.current` value that affects JSX output; the only exception is lazy initialization (the official rule: do not read or write `ref.current` during rendering, except for initialization) — a null check, then assigning an expensive pure object once; after initialization this render may use it for pure computation such as formatting, but its mutable internal state must not serve as a render input, and it must not be rewritten across renders to change output (see Exceptions).

## Rationale and typical failure consequences

React 19 concurrent rendering, Transitions interruption and restart, Suspense suspension and resumption, development-mode `<StrictMode>` double invocation, and React Compiler automatic memoization all rest on the premise that "the render function is a pure function".

Once external objects are directly modified or side effects triggered during rendering, the following hard-to-spot defects arise:

- **Corrupted state under StrictMode or concurrent re-rendering**: when the render function runs twice, an in-place `push` doubles list items, and incrementing a module-level counter makes sequence numbers jump;
- **UI not updating or locally distorted**: modifying a `state` array in place and then calling `setItems(items)` leaves the object reference unchanged, so React may render the component once and then bail out on `Object.is` equality — the UI may not update, or may update only in part;
- **SSR and hydration mismatch**: directly reading mutable global variables or performing side effects in the render body easily makes server HTML inconsistent with client initial hydration output, and can even cause state cross-talk between concurrent server requests.

## Positive example

The button's `aria-pressed` and the visible "selected" marker both come from `isSelected`. The marker only repeats the state; hiding it from assistive technology keeps the button name from changing with selection. The selected item remains recognizable after focus moves away.

```tsx
import { useState } from 'react';

export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

interface RuleListProps {
  readonly items: readonly RuleSummary[];
  readonly activeCategory: string;
}

export function RuleList({ items, activeCategory }: RuleListProps) {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  // Valid: sort a copy; never mutate the original props.items array
  const sortedItems = [...items].sort((a, b) => a.priority - b.priority);

  // Valid: this local mutation touches only a Map created fresh in this render
  const badgeById = new Map<string, string>();
  for (const item of sortedItems) {
    badgeById.set(item.id, `${activeCategory}:${item.priority}`);
  }

  // Valid: update state immutably inside an event handler
  function handleToggleSelect(ruleId: string): void {
    setSelectedIds((prev) =>
      prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId]
    );
  }

  return (
    <ul>
      {sortedItems.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleToggleSelect(item.id)}
            >
              {item.title} ({badgeById.get(item.id)})
              {isSelected && <span aria-hidden="true"> 已选</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

已选 means “Selected.”

## Negative example

```tsx
import { useRef, useState } from 'react';

interface MutableRule {
  id: string;
  title: string;
  priority: number;
}

let renderSequence = 0;

export function ImpureRuleList({ items }: { items: MutableRule[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const renderCountRef = useRef(0);

  // Violation 1: mutating props.items in place corrupts the caller's data and produces unpredictable ordering under concurrency/StrictMode
  items.sort((a, b) => a.priority - b.priority);

  // Violation 2: modifying a module-level variable during render and rendering it breaks render idempotency
  renderSequence += 1;

  // Violation 3: reading/writing ref.current during render as part of the UI output
  renderCountRef.current += 1;

  // Violation 4: directly modifying external DOM properties during render (side effects belong in useEffect)
  document.title = `规则总数：${items.length}`; // Under SSR, document does not exist, so this throws outright — it is not merely a side effect

  function handleSelectBroken(ruleId: string): void {
    // Violation 5: mutating the existing state array in place and passing the same reference; React may bail out and the UI may not update
    selectedIds.push(ruleId);
    setSelectedIds(selectedIds);
  }

  return (
    <section>
      <p>
        批次 {renderSequence} / 渲染 {renderCountRef.current}
      </p>
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => handleSelectBroken(item.id)}>
          {item.title}
        </button>
      ))}
    </section>
  );
}
```

规则总数 gives the total rule count in the page title. 批次 and 渲染 label the batch and render counts.

## Exceptions and non-applicability

- **Local object assembly (local mutation) is legal**: calling `.push()` or `.set()` on an array, object, or `Map`/`Set` newly created inside this render call, before it is passed out, affects no external state and is a fully compliant pure-render implementation.
- **One-time lazy Ref initialization**: if a pure utility object (such as a formatter) is very expensive to construct and cannot be created at module top level, idempotent `if (ref.current === null) { ref.current = createInstance(); }` during rendering is allowed, and this render may then use it to format output; the boundary is that the object's mutable internal state must not serve as a render input, and it must not be rewritten in later renders to change output.
- **Scope boundary**: this rule applies only to React components and custom Hooks; controlled local in-place modification for performance inside non-React domain algorithms is not restricted by this rule.

## Verification and coverage boundaries

- `tests/e2e/business-examples.spec.ts` runs the positive example with the React version pinned in `examples/react-next/`. After freezing the input it checks sorting, selects with Space, moves focus away, cancels with Enter, and confirms the name is stable and the pressed state and visible marker stay in sync. This test can only find problems on this example's path.
- **Downstream engineering supplements and coverage boundaries**: downstream React 19 projects should enable `<StrictMode>` in development to actively expose non-idempotent defects under double rendering, and may adopt React Compiler / `eslint-plugin-react-hooks` purity-related rules as static assistance as needed. This repository registers the five `eslint-plugin-react-hooks` 7.1.1 purity rules (`purity`/`immutability`/`globals`/`set-state-in-render`/`static-components`, all `error`) with paired fixtures, marked `partial`; the conditional render-time state adjustment pattern officially permitted by React is allowed by the rules. Static analysis also has difficulty identifying indirect modification of arguments or deep object references across multiple layers of helper functions, so immutable type constraints (`readonly`), unit tests, and manual review are still needed as a backstop.
