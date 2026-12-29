## Requirements

Rows that can be inserted, reordered, or reused must associate component state, drafts, and the operation target with a stable identity that is unique within the corresponding collection. The current index, a mutable name, or a random number newly generated on each render must not serve as that identity. When an identifier is unique only within a tenant, tenants must also be isolated; a composite key must use a structured encoding (such as `JSON.stringify([tenantId, id])`), not separator concatenation — if a tenant or ID contains the separator, concatenated keys collide and can cross tenants.

Distinguish three kinds of identifiers. The render key is used to match instances, the business identifier is used for reading and writing, and the DOM identifier is used to associate labels and descriptions. A newly added unsaved row may be assigned a local key at creation time; after the server identifier is received, make clear how the editing state is retained.

## Rationale and typical failure consequences

First select the second row, then sort in descending order by name. If only the index is stored, the check mark may jump to another record. Even if the render key is correct, constructing a batch request by index will still process the wrong object.

## Positive example

```js
// The selection set uses tenant-scoped composite keys, so identical IDs across tenants never collide; this operation explicitly handles only the visible selected rows.
// Structured encoding avoids concatenation collisions: `${'t:1'}:${'B'}` and `${'t'}:${'1:B'}` concatenate to the same string; JSON encoding keeps them apart
export function scopedKey(tenantId, id) {
  return JSON.stringify([tenantId, id]);
}
export function selectedVisibleIds(tenantId, rows, selectedKeys) {
  return rows.filter((row) => selectedKeys.has(scopedKey(tenantId, row.id))).map((row) => row.id);
}
const selected = new Set([scopedKey('t1', 'B')]);
selectedVisibleIds('t1', [{ id: 'B' }, { id: 'A' }], selected); // ['B']
```

The render key and the business identifier share the same source (for the framework syntax, see `FE-REACT-004`):

```tsx
// Compliant: key on the tenant-scoped stable business ID — not the index, not the bare id
// (identical IDs from several tenants in one list would clash); in-row draft state follows the business
// object. Bare row.id is acceptable only when the list is already tenant-isolated; note that premise in code
rows.map((row) => <RowEditor key={scopedKey(row.tenantId, row.id)} row={row} />);
```

## Negative example

```js
const checkedIndexes = new Set([1]); // Initial order: A, B
const sorted = [{ id: 'B' }, { id: 'A' }];
const targets = sorted.filter((_, i) => checkedIndexes.has(i)); // now points at A — wrong row
```

## Exceptions and non-applicability

Completely fixed stateless display items may be rendered by position. As soon as insertion, reordering, editing, or selection is allowed, reassess key stability and the business identifier.

## Verification and coverage boundaries

Among A and B, select B and fill in a draft; after reversing the order, check that the draft and the selection still belong to B. After B is filtered out, the batch-operation target is empty (visible rows only), but the selection set is kept by default and B is reselected when the filter is restored; whether the detail pane stays is a separate question (see `FE-CMP-001`). If the product wants filtering to clear the selection, clear the set explicitly on filter change instead of dropping it as a side effect of computing targets.

This example only demonstrates the computation of visible selected items and how to choose the render key; it does not support inferring that framework instances, cross-page selection, and back-end authorization have all been verified. Static checks cover three slices: `vue/require-v-for-key` checks Vue template `v-for` for a missing `key`; selectors check JSX `map` callbacks that directly return an element without a `key` or a bare Fragment; and the local `lingxiao/no-index-key` rule warns when a `key` directly uses the `map` index. Paired fixtures are in `fixtures/lint/`, and coverage is marked `partial`. Conditional or logical expression returns, missing keys assigned to a variable before rendering, and whether a composite key is stable cannot be checked and still need review and tests.
