## Requirements

Build each query from the filters, sort field and direction, visible data scope, and pagination position together. When conditions change or filters are cleared, first reset the page number to the agreed start or drop the cursor, then send the new request. Recheck old data, totals, and the selection scope against the new conditions, and handle late responses per `FE-ASYNC-001`.

- Page-number APIs must agree on whether numbering starts at 0 or 1. If a deletion pushes the last page out of range, request a valid page based on the new total; do not fall back endlessly. When the total is missing or only an estimate, do not show a fabricated exact page count.
- Cursor APIs pass the server-issued token back as-is; never take it apart and reassemble it. Judge the last page by the contract. If a token expires, keep the conditions and prompt for a refresh from the start — do not append a new first page after old results. A repeated cursor should stop automatic loading and report an anomaly.
- When data can change, agree a stable order with the server, such as `createdAt DESC, id DESC`. Exports that must be complete with no duplicates or gaps need a separate snapshot boundary; a unique sort alone cannot freeze inserts and deletes during the period.

## Rationale and typical failure consequences

Sorted by time, several orders can land in the same second. Carrying the previous group's continuation position over after changing filters skips the first pages of the new results. The page looks like it has data, yet users cannot find the order they just created.

## Positive example

This API agrees that a missing `next`, or `next` being `null`, means the end; otherwise it is a non-empty token. Inputs have already been parsed per `FE-API-001`. Passing the allowed query fields explicitly keeps an old position from slipping back in.

```ts
// Filters, sorting, page size, and visible scope together form one query; if this example has no visible-scope dimension, say so,
// and if it does, include it in Filter. Whether changing page size may keep the cursor is decided by the contract (see exceptions); by default it is a new query.
type Filter = {
  state: 'open' | 'paid';
  order: 'newest' | 'oldest';
  pageSize: number;
};
function firstPage({ state, order, pageSize }: Filter) {
  return { state, order, pageSize };
}
const seenCursors = new Set<string>();
function continuePage(query: Filter, page: { next?: string | null }) {
  if (page.next == null) return null;
  // An empty/whitespace token is not a valid cursor; treat it as a contract anomaly, do not pass it back as-is
  if (page.next.trim().length === 0) {
    throw new Error('分页令牌为空，响应不符合契约');
  }
  // A repeated token stops loading and reports an anomaly, preventing an automatic-loading infinite loop (if the calling layer already handles this, note it here)
  if (seenCursors.has(page.next)) {
    throw new Error('分页令牌重复，已停止自动加载');
  }
  seenCursors.add(page.next);
  return { ...firstPage(query), cursor: page.next };
}
```

## Negative example

```js
// The order state changed but the previous page's cursor is reused, and fewer than 20 rows is wrongly treated as the last page.
const changed = { ...previousRequest, state: 'paid' };
const atEnd = response.rows.length < 20;
```

## Exceptions and non-applicability

A complete small local set can be sorted and paginated in memory. If the server supports changing page size while continuing, per AIP-158, the token may be kept. Do not infer from this that another API supports it too.

## Verification and coverage boundaries

Return an empty array with a valid token for the first page, then two records with identical times on the next page. Check that the continuation request carries the original token and both records are reachable. Switch filters, then let the old request return; check the new request carries no old token and the list and counts do not roll back. This needs integration testing against a service with the corresponding contract.
