## Requirements

Decide who stores the current value. An editable controlled text box provides a string `value` from the first frame, a checkbox provides a boolean `checked`, and the new DOM value is received synchronously inside `onChange`. A wrapper component hands the value and the change callback to the same owner. If editing is allowed before async backfill arrives, judge per field whether it may still be overwritten (for draft conflict handling, see `FE-CMP-004`). Other controls follow the same pattern: `select`/`textarea` use a string `value`, and a radio group uses `checked` to express the selected item; a `file` input cannot be controlled (the browser does not allow setting its value programmatically), so only read `files` and reset with `key`. With per-keystroke synchronous write-back, the parent must not transform the value during IME composition (such as forcing uppercase or stripping spaces), or it will break Chinese composition; put transformations on blur or submission.

Separate normalization, remote duplicate checking, and slow list updates from per-keystroke write-back. When render priority needs lowering, let the slow subtree consume the `useDeferredValue` result, together with a component boundary that can skip duplicate rendering. Where request count and timing are involved, add debouncing and stale protection separately.

## Rationale and typical failure consequences

Waiting for the interface to return before writing back may make React restore the DOM to the last rendered value. An initial `undefined` followed by a string switches the control mode. A checkbox's `value` is its form submission value and cannot express checked state.

## Positive example

The parent initializes the keyword to `''` and the out-of-stock toggle to `false`, passing the corresponding state updaters directly to the filter bar. `useDeferredValue` and `SlowResultList` (a slow subtree already wrapped in `memo`) are imported/defined by the parent module; this is an excerpt.

```tsx
type Filters = {
  query: string;
  setQuery: (query: string) => void;
  missing: boolean;
  setMissing: (checked: boolean) => void;
};

function StockFilters({ query, setQuery, missing, setMissing }: Filters) {
  // Expensive results update separately: the input reads the synchronous query, the slow list reads the deferred value, so per-keystroke input is not blocked by slow rendering
  const deferredQuery = useDeferredValue(query);
  const isStale = deferredQuery !== query;
  return (
    <>
      <label>
        品名
        <input value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <label>
        <input type="checkbox" checked={missing} onChange={(e) => setMissing(e.target.checked)} />
        只看缺货
      </label>
      <SlowResultList query={deferredQuery} missing={missing} aria-busy={isStale} />
    </>
  );
}
```

## Negative example

```tsx
<input
  aria-label="品名"
  value={query || undefined}
  onChange={(event) => {
    const next = event.target.value;
    setTimeout(() => setQuery(next), 300);
  }}
/>
```

## Exceptions and non-applicability

A text box that only needs reading on submission may use `defaultValue` with form reading. It sets only the initial value and cannot refresh current editing with a later-changing default. Read-only fields may express intent explicitly with `readOnly`.

## Verification and coverage boundaries

After delayed backfill, type continuously, insert characters in the middle, clear, and toggle the checkbox with Space. Check caret position, parent value, and submission content, and that editing remains after releasing the old backfill. Filter results changing alone does not prove the controlled-input contract is correct.
