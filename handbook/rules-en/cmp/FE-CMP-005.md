## Requirements

The request layer manages server-data snapshots. Input focus, expanded items, and unsubmitted filter drafts stay on the page. Only submitted parameters that truly affect the response enter the query key, including viewer scope, sorting, page size, and cursor; filter fields must enter the key item by item, because omitting any filter field makes different queries share results. Use a non-sensitive scope identifier and avoid writing credentials into cache keys; entering the original search text into the key may contain sensitive content, so when keys enter logs and persistent caches, consider redacting it or storing only a digest.

After a write is confirmed, list the affected details, lists, filter groups, and totals; decide the invalidation timing for optimistic writes (`FE-CMP-006`) up front: invalidation after confirmation is the default, whereas invalidating first in the optimistic case lets the refetch result overwrite the pending state. Make clear which entries update immediately and which are marked stale and refetched when they become visible again. When signing out of an account, isolate or clear the old cache and prevent late-arriving old requests from repopulating it; whether a removed query's in-flight request writes back into the cache when it arrives late depends on the library and version in use and must be verified against the actual implementation — do not assume removal alone is safe, and check at the response commit point that the viewer scope is still the current account when needed.

## Rationale and typical failure consequences

Updating only the current row looks correct, but after the item is moved to "archived", the "pending" total and other pages still show the old record. Caching only by page number may briefly display the previous organization's data after switching organizations.

## Positive example

```ts
// textKey is the form in which search text enters the key: the original text for non-sensitive searches, a digest when it may be sensitive — the caller decides by sensitivity;
// do not default to writing the original text into a key that reaches logs and persistent caches
type Query = { textKey: string; sort: string; size: number; cursor: string | null };

export function pageKey(viewerScope: string, q: Query) {
  return ['reports', viewerScope, q.textKey, q.sort, q.size, q.cursor] as const;
}
// For a cache invalidated by array prefix, a write can match every list in this viewing scope.
export const listsToRefresh = (viewerScope: string) => ['reports', viewerScope] as const;
export const detailKey = (viewerScope: string, id: string) =>
  ['reports', viewerScope, 'detail', id] as const;
export const countsKey = (viewerScope: string) => ['reports', viewerScope, 'counts'] as const;

// After a confirmed write, list the full blast radius: detail, every list prefix, and counts — miss one and a stale number remains
export function keysToRefresh(viewerScope: string, id: string) {
  return [detailKey(viewerScope, id), listsToRefresh(viewerScope), countsKey(viewerScope)] as const;
}

// Account switch: cancel the old scope's in-flight requests first, then remove its cache; before a late response commits, still check that its scope is the current account,
// because whether a removed query's late result repopulates the cache depends on the library implementation — removal alone is not enough
export interface ScopedCache {
  cancelByPrefix(prefix: readonly unknown[]): Promise<void>;
  removeByPrefix(prefix: readonly unknown[]): void;
}
export async function onAccountSwitch(cache: ScopedCache, oldScope: string): Promise<void> {
  await cache.cancelByPrefix(['reports', oldScope]);
  cache.removeByPrefix(['reports', oldScope]);
}
export const isCurrentScope = (responseScope: string, currentScope: string): boolean =>
  responseScope === currentScope;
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

This repository has not installed the query library described in the example; the key and prefix are design examples, and matching and refetch behavior must be checked against the actual implementation; whether late requests repopulate the cache on account switch especially needs testing against the library version in use.
