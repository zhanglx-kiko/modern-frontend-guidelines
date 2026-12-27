## Requirements

A callback must make clear whether it reads the value at the time of the operation or the latest value at execution time. When a confirmation dialog, a batch request, or the like is bound to a particular operation, extract the needed fields in advance. Create an independent binding for each callback inside a loop, avoiding a shared, ever-changing index.

Without mutation rights, do not sort an input array in place or rewrite the objects in it. Copying the outer array only isolates the order; modifying nested fields also requires creating new objects along the changed path.

## Rationale and typical failure consequences

`const` guarantees that a binding is not reassigned; it cannot fix the quantity inside an object. If the quantity is two at confirmation time and the user keeps editing it to five, a late-executing callback may send five, which was never confirmed.

## Positive example

```js
export function prepareLines(rows) {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  return sorted.map(({ id, detail: { quantity } }) => () => ({ id, quantity }));
}
```

## Negative example

```js
export function prepareLines(rows) {
  rows.sort((a, b) => a.rank - b.rank);
  return rows.map((row) => () => ({ id: row.id, quantity: row.detail.quantity }));
}
```

## Exceptions and non-applicability

Subscriptions that need live reads may keep the reference. A working array explicitly owned exclusively by this function may be sorted in place, provided no shared mutable elements are modified along with it.

## Verification and coverage boundaries

Give the second row a smaller sort value, and after generating the callbacks change its quantity from 2 to 5. The first callback should still return that row and 2, and the original array order should remain unchanged.

This repository has no general reference analysis; the actual call order and object-sharing relationships must be checked.
