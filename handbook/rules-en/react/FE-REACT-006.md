## Requirements

First record the cost of one filtering or selected-row switch under a near-production build. If slow rows often receive the same inputs, narrow the props, convert `selectedId` at the parent into a per-row `selected`, pass existing stable handlers, and then evaluate `memo`.

Before a custom comparison returns `true`, it must be provable that output and behavior are both equivalent, including function closures. Do not use deep comparison to mask continually rebuilt objects. Changes in the child's own state and the Context it reads can still trigger updates.

## Rationale and typical failure consequences

Both workspaces have a number 17. If the comparison function looks only at the number, clicking the same row after switching workspaces may let the old callback keep opening the old workspace's order. Counting renders alone does not reveal this error, nor does it account for the comparison's own cost.

## Positive example

```tsx
import { memo } from 'react';

type RowProps = { id: string; selected: boolean; open: (id: string) => void };
function Row({ id, selected, open }: RowProps) {
  return (
    // Pass aria-current="true" only when selected; do not render the attribute when unselected, avoiding the ambiguous aria-current="false" semantics
    <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => open(id)}>
      查看订单 {id}
    </button>
  );
}

const OrderRow = memo(Row);

// The parent must pass a stable callback or memo is useless: pin `open` with useCallback, or pass an already-stable handler;
// never create a new inline arrow function per row during render. Excerpt:
// const open = useCallback((id: string) => navigate(id), [navigate]);
// rows.map((row) => <OrderRow key={row.id} id={row.id} selected={row.id === selectedId} open={open} />)
```

## Negative example

```tsx
const OrderRow = memo(Row, (a, b) => a.id === b.id && a.selected === b.selected);
```

## Exceptions and non-applicability

When the callback genuinely changes, let the row re-render. If the team uses React Compiler automatic optimization, check the actual compilation result first, then decide whether manual `memo` is still needed (this repository has no React Compiler source registered; this is an engineering note).

## Verification and coverage boundaries

Keep the number and selected state unchanged, and pass in callbacks recording to two independent arrays in turn. Click once after switching; only the second array should receive the number. Then compare cost and interaction latency with and without caching. This needs the target project and a representative device.
