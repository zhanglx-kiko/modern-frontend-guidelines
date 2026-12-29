## Requirements

Decide who stores the current value. An editable controlled text box provides a string `value` from the first frame, a checkbox provides a boolean `checked`, and the new DOM value is received synchronously inside `onChange`. A wrapper component hands the value and the change callback to the same owner. If editing is allowed before async backfill arrives, judge per field whether it may still be overwritten (for draft conflict handling, see `FE-CMP-004`). Other controls follow the same pattern: `select`/`textarea` use a string `value` (`select multiple` takes an array of strings, and `input`/`select` values may also be numbers), and a radio group uses `checked` to express the selected item; a `file` input cannot be controlled (the browser does not allow setting its value programmatically), so only read `files`, and clear it by setting `value` to an empty string or resetting with `key`. IME composition rule (same as `FE-CMP-002` and `FE-VUE-001`): the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.

Separate normalization, remote duplicate checking, and slow list updates from per-keystroke write-back. When render priority needs lowering, let the slow subtree consume the `useDeferredValue` result, together with a component boundary that can skip duplicate rendering; defer multiple filter parameters as one object, not just one of them with the rest passed synchronously, or the slow list renders a parameter combination that never existed. Where request count and timing are involved, add debouncing and stale protection separately.

## Rationale and typical failure consequences

Waiting for the interface to return before writing back may make React restore the DOM to the last rendered value. An initial `undefined` followed by a string switches the control mode. A checkbox's `value` is its form submission value and cannot express checked state.

## Positive example

The parent initializes the keyword to `''` and the out-of-stock toggle to `false`, passing the corresponding state updaters directly to the filter bar. `useMemo` / `useDeferredValue` and `SlowResultList` (a slow subtree already wrapped in `memo`) are imported/defined by the parent module; this is an excerpt, and `aria-busy` sits on the `section` wrapping the slow list so it truly reaches the DOM.

```tsx
type Filters = {
  query: string;
  setQuery: (query: string) => void;
  missing: boolean;
  setMissing: (checked: boolean) => void;
};

function StockFilters({ query, setQuery, missing, setMissing }: Filters) {
  // Defer the filter parameters as one object: deferring only query while passing missing
  // synchronously would render the slow list with old query + new missing, a combination that never existed
  const filters = useMemo(() => ({ query, missing }), [query, missing]);
  const deferredFilters = useDeferredValue(filters);
  const isStale = deferredFilters !== filters;
  return (
    <>
      <label>
        品名
        {/* Pass each keystroke through unchanged; normalization such as trim happens on blur — never write a transformed value back during IME composition */}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => setQuery(query.trim())}
        />
      </label>
      <label>
        <input type="checkbox" checked={missing} onChange={(e) => setMissing(e.target.checked)} />
        只看缺货
      </label>
      <section aria-busy={isStale}>
        <SlowResultList query={deferredFilters.query} missing={deferredFilters.missing} />
      </section>
    </>
  );
}
```

品名 means “Product name.” 只看缺货 means “Show only out-of-stock items.”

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

品名 gives the input the accessible name “Product name.”

## Exceptions and non-applicability

A text box that only needs reading on submission may use `defaultValue` with form reading. It sets only the initial value and cannot refresh current editing with a later-changing default. Read-only fields may express intent explicitly with `readOnly`.

## Verification and coverage boundaries

After delayed backfill, type continuously, insert characters in the middle, clear, and toggle the checkbox with Space. Check caret position, parent value, and submission content, and that editing remains after releasing the old backfill. Filter results changing alone does not prove the controlled-input contract is correct. A static selector flags controlled `value` on `input`, `textarea`, or `select` without `onChange` or `readOnly`, with positive/negative fixtures under `fixtures/lint/`. Elements with JSX spread attributes are excluded from this selector and still need review.
