## Requirements

When rendering dynamic line items with `@for`, provide a unique and stable tracking field for each line item. The same product can have multiple records, so the product number cannot be used as the row number. A newly created row is assigned a local key once when added to the draft, the persistent ID backfilled by the server is stored in another field, and a copied row is assigned a new key.

When switching the editing target, the parent explicitly provides the new value, or the editor handles the draft in response to a change of row identity (`lineKey`); a new object reference with the same `lineKey` (server backfill, list rebuild) is not a row change and must not reset a draft being edited. Do not mutate the tracking field in place to force component destruction and recreation.

## Rationale and typical failure consequences

Duplicate keys make multiple rows correspond to the same identity. When tracking by object reference, the API reconstructing the whole batch of records may cause the whole table to be rebuilt. If clearing the draft relies on changing the tracking field or re-running the constructor, validation errors and the old draft may remain when the row view is reused, so resetting must be handled explicitly (see the positive example).

## Positive example

`lineKey` is determined when the row is created, and `lineId` can be backfilled after the first save.

```html
@for (line of lines(); track line.lineKey) {
<app-quantity [line]="line" (changed)="edit(line.lineKey, $event)" />
} @empty {
<p>尚未添加明细</p>
<!-- kept verbatim: "No line items added yet" -->
}
```

The editor explicitly resets the draft and validation by row identity (`lineKey`), without relying on track-field changes or constructor re-runs, and without keying on object reference — a new object with the same key keeps the draft:

```ts
// Inside app-quantity (fragment): a lineKey change resets the draft to the new row's value and clears validation
readonly line = input.required<Line>();
// Keyed by lineKey: a new object with the same key does not reset; only a real row change
// restores the new row's value and clears validation. The computation reads the current
// value via untracked, so a line reference change alone cannot trigger recomputation.
readonly draft = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => untracked(() => this.line().quantity)
});
readonly error = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => null as string | null
});
```

## Negative example

```html
@for (line of lines(); track line.productId) {
<app-quantity [line]="line" (changed)="edit(line.productId, $event)" />
}
```

## Exceptions and non-applicability

A set displaying only fixed column names may use `$index`. If closing the editor should discard input, first complete the leave confirmation, then explicitly clear the draft and validation results.

## Verification and coverage boundaries

Add two rows for the same product from two warehouses, entering different quantities for each. Save after swapping the order, and record the row components and focus when the server returns new IDs. Confirm the second warehouse still receives its own quantity, then copy a row; editing the copy does not change the original row. Run this in the product's own template.
