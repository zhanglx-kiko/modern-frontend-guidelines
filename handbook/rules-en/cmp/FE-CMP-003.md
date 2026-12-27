## Requirements

Rows that can be inserted, reordered, or reused must associate component state, drafts, and the operation target with a stable identity that is unique within the corresponding collection. The current index, a mutable name, or a random number newly generated on each render must not carry this responsibility. When an identifier is unique only within a tenant, tenants must also be isolated.

Distinguish three kinds of identifiers. The render key is used to match instances, the business identifier is used for reading and writing, and the DOM identifier is used to associate labels and descriptions. A newly added unsaved row may be assigned a local key at creation time; after the server identifier is received, make clear how the editing state is retained.

## Rationale and typical failure consequences

First select the second row, then sort in descending order by name. If only the index is stored, the check mark may jump to another record. Even if the render key is correct, constructing a batch request by index will still process the wrong object.

## Positive example

```js
// The selection set uses tenant-scoped composite keys, so identical IDs across tenants never collide; this operation explicitly handles only the visible selected rows
export function scopedKey(tenantId, id) {
  return `${tenantId}:${id}`;
}
export function selectedVisibleIds(tenantId, rows, selectedKeys) {
  return rows.filter((row) => selectedKeys.has(scopedKey(tenantId, row.id))).map((row) => row.id);
}
const selected = new Set([scopedKey('t1', 'B')]);
selectedVisibleIds('t1', [{ id: 'B' }, { id: 'A' }], selected); // ['B']
```

The render key and the business identifier share the same source (for the framework syntax, see `FE-REACT-004`):

```tsx
// Compliant: key uses a stable business identifier, not the index; in-row draft state follows the business object
rows.map((row) => <RowEditor key={row.id} row={row} />);
```

## Negative example

```js
const checkedIndexes = new Set([1]); // Initial order: A, B
const sorted = [{ id: 'B' }, { id: 'A' }];
const targets = sorted.filter((_, i) => checkedIndexes.has(i)); // Wrongly points at A
```

## Exceptions and non-applicability

Completely fixed stateless display items may be rendered by position. As soon as insertion, reordering, editing, or selection is allowed, reassess key stability and the business identifier.

## Verification and coverage boundaries

Among A and B, select B and fill in a draft; after reversing the order, check that the draft and the selection still belong to B. After B is filtered out, the target on this page is empty; after the filter is restored, handle the original selection as agreed.

This example only demonstrates the computation of visible selected items and how to choose the render key; it does not support inferring that framework instances, cross-page selection, and back-end authorization have all been verified. The static slice covers Vue only: `vue/require-v-for-key` checks template `v-for` missing `key`, with paired fixtures in `fixtures/lint/`, and coverage is marked `partial`. React `key` (no react plugin is installed, and a selector cannot tell a Fragment apart) and whether a `key` is used correctly (`key={index}` still passes) cannot be checked and still need review and tests.
