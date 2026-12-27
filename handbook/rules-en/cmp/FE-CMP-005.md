## Requirements

The request layer manages server-data snapshots. Input focus, expanded items, and unsubmitted filter drafts stay on the page. Only submitted parameters that truly affect the response enter the query key, including viewer scope, sorting, page size, and cursor; filter fields must enter the key item by item, because omitting any filter field makes different queries share results. Use a non-sensitive scope identifier and avoid writing credentials into cache keys; entering the original search text into the key may contain sensitive content, so when keys enter logs and persistent caches, assess desensitization or storing only a digest.

After a write is confirmed, list the affected details, lists, filter groups, and totals; the invalidation timing of optimistic writes (`FE-CMP-006`) must be agreed: invalidation after confirmation is the default, whereas invalidating first in the optimistic case lets the refetch result overwrite the pending-confirmation state. Make clear which entries update immediately and which are marked stale and refetched when they become visible again. When signing out of an account, isolate or clear the old cache and prevent late-arriving old requests from repopulating it.

## Rationale and typical failure consequences

Updating only the current row looks correct, but after the item is moved to "archived", the "pending" total and other pages still show the old record. Caching only by page number may briefly display the previous organization's data after switching organizations.

## Positive example

```ts
type Query = { text: string; sort: string; size: number; cursor: string | null };

export function pageKey(viewerScope: string, q: Query) {
  return ['reports', viewerScope, q.text, q.sort, q.size, q.cursor] as const;
}
// For a cache invalidated by array prefix, a write can match every list in this viewing scope.
export const listsToRefresh = (viewerScope: string) => ['reports', viewerScope] as const;
```

## Negative example

```ts
export function pageKey(page: number) {
  return ['reports', page]; // Different users, queries, and sort orders share the same result
}
```

## Exceptions and non-applicability

Short-lived data that does not need to be shared may go uncached. A completely public dictionary unrelated to identity may be shared, but a refresh and versioning strategy should still be agreed.

## Verification and coverage boundaries

With the same filters, switch accounts and let the two responses complete in reverse order; the old data must not appear. After archiving one item, check the original list, the target list, and the counts, then return to the inactive old pagination.

This repository has not installed the query library described in the example; the key and prefix are design examples, and matching and refetch behavior must be checked against the actual implementation.
