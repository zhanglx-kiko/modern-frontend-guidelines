## Requirements

When measurement confirms proxy overhead for large batches of read-only records is significant, you may put the whole snapshot in `$state.raw`. Replace the snapshot with a new array, and manage frequently edited data such as selection and drafts separately. Use read-only types externally to make the snapshot boundary explicit, avoiding treating in-place modification as a refresh signal.

## Rationale and typical failure consequences

Executing `push` on a raw container of ordinary data may already change the underlying array, while counts depending on it receive no reassignment notification. Other updates accidentally changing the UI mask this problem.

## Positive example

```svelte
<script lang="ts">
  type Item = { readonly id: string };
  let rows = $state.raw<readonly Item[]>([]);
  const count = $derived(rows.length);

  export function replaceBatch(next: readonly Item[]) {
    rows = [...next];
  }
</script>

<!-- 共 {count} 行 "{count} rows in total" -->
<p>共 {count} 行</p>
```

`export function replaceBatch` is a component instance method, not a module export: the parent obtains the instance with `bind:this` and then calls it, as in `let board: BatchBoard; <BatchBoard bind:this={board} />` followed by `board.replaceBatch(next)` (annotate the instance variable with the component type; do not leave it untyped under strict TS). When parent imperative calls are not needed, prefer passing new batches through callbacks/props, avoiding introducing an unexplained export mechanism.

## Negative example

```svelte
<script lang="ts">
  let rows = $state.raw<string[]>([]);
  const count = $derived(rows.length);
</script>

<!-- 增加一行 "Add a row"; 共 {count} 行 "{count} rows in total" -->
<button type="button" onclick={() => rows.push('A')}>增加一行</button>
<p>共 {count} 行</p>
```

## Exceptions and non-applicability

Existing reactive objects placed in a raw array may still trigger updates independently. The example assumes elements are immutable ordinary records; shallow copying does not isolate mutable nested fields. When frequent cell-by-cell editing is needed, prefer designing update paths per row.

## Verification and coverage boundaries

Pass in 3 rows, 1 row, and an empty array separately, waiting for each DOM update and checking counts are 3, 1, 0 in turn. Click the negative example once and confirm the underlying length and displayed number disagree. Then compare parsing, first display, and replacement cost at production data scale to decide whether to keep the optimization.
