## Requirements

First record the cost of one filtering or selected-row switch under a production-like build. If slow rows often receive the same inputs, narrow the props, convert `selectedId` at the parent into a per-row `selected`, pass existing stable handlers, and then evaluate `memo`.

Before a custom comparison returns `true`, it must be provable that output and behavior are both equivalent, including function closures. Do not use deep comparison to mask continually rebuilt objects. Changes in the child's own state and the Context it reads can still trigger updates.

## Rationale and typical failure consequences

Both workspaces have an order numbered 17. If the comparison function looks only at the number, clicking the same row after switching workspaces may let the old callback keep opening the old workspace's order. Counting renders alone does not reveal this error, nor does it account for the comparison's own cost.

## Positive example

```tsx
import { memo, useCallback } from 'react';

type RowProps = { id: string; selected: boolean; open: (id: string) => void };
function Row({ id, selected, open }: RowProps) {
  return (
    // aria-current="false" is a valid explicit value; this example prefers omitting the attribute when unselected — a preference, not a semantic fix
    <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => open(id)}>
      查看订单 {id}
    </button>
  );
}

const OrderRow = memo(Row);

// The parent passes a stable callback so memo can actually help: keep `open` stable with useCallback (it changes only when navigate does);
// avoid creating a new inline arrow callback per row during render — this rule is reference-level, a trade-off to decide from measurements, not a hard ban
export function OrderList({
  rows,
  selectedId,
  navigate
}: {
  rows: readonly { id: string }[];
  selectedId: string;
  navigate: (id: string) => void;
}) {
  const open = useCallback((id: string) => navigate(id), [navigate]);
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          <OrderRow id={row.id} selected={row.id === selectedId} open={open} />
        </li>
      ))}
    </ul>
  );
}
```

查看订单 means “View order,” followed by the order ID.

## Negative example

```tsx
const OrderRow = memo(Row, (a, b) => a.id === b.id && a.selected === b.selected);
```

## Exceptions and non-applicability

When the callback genuinely changes, let the row re-render. If the team uses React Compiler automatic optimization, check the actual compilation result first, then decide whether manual `memo` is still needed (React Compiler is stable but still opt-in, and manual `memo` may stay as an escape hatch).

## Verification and coverage boundaries

Keep the number and selected state unchanged, and pass in callbacks recording to two independent arrays in turn. Click once after switching; only the second array should receive the ID. Then compare cost and interaction latency with and without caching. This needs the target project and a representative device.
