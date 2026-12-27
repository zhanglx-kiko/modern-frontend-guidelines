## Requirements

First verify the write's business receipt and list the details, filter results, totals, and summaries that will change. Refresh each by its own data-reading method and verify the updated version. When saving is confirmed but read-back fails, prompt "Saved, list refresh failed" and provide a read-only retry. When the write result is unknown, investigate first; do not judge write success by the refresh action itself.

- Next.js App Router `revalidatePath` may only be called in a Server Action or Route Handler, never during Server Component rendering (it errors); passing a dynamic route pattern (such as `'/blog/[slug]'`) requires the second `type` parameter (`'page'` or `'layout'`) to hit; a concrete path needs no `type`. When other paths reuse the same data, separately check shared tags: in Next.js 16 `revalidateTag` must take a second profile argument (such as `revalidateTag(tag, 'max')`; the one-argument form is deprecated and errors under TypeScript); when the writer must see the new value immediately, use `updateTag(tag)`, callable only from a Server Action, instead of passing `revalidateTag` off as instant invalidation. A Route Handler marking a path does not mean the browser has fetched the new value: server invalidation solves "next read gets the new value", while immediate updating of the current browser's already-open page relies on `router.refresh()` or client data invalidation; do not confuse the two roles.
- In Nuxt, prefer refreshing the already-obtained async data instance; when cross-component refresh is needed, use the same key as the reader. Do not re-fetch site-wide for every local change.
- In SvelteKit with custom readers, may register dependencies in `load` and invalidate the same identifier on the client; `invalidate` comes from `$app/navigation` and may only be called on the client — mistakenly importing it in a server module errors, so put call sites in browser events/callbacks and label the boundary. Confirm whether default form enhancement has already refreshed, avoiding duplicate execution.

## Rationale and typical failure consequences

After a pending-approval order completes approval, the detail status changes, and it should also leave the pending list and reduce the badge. If the invalidation scope contains only the detail path, operators returning to the queue may repeat the operation.

## Positive example

The SvelteKit page and layout read functions each register `depends('orders:queue')`. Below is the page-side example; `readQueue` authorizes the current identity and returns minimum fields.

```ts
// +page.server.ts
import type { PageServerLoad } from './$types';
import { readQueue } from './queue.server';

export const load: PageServerLoad = async ({ depends, locals }) => {
  depends('orders:queue');
  // Pass only the minimal identity fields, never the whole locals object (with FE-SSR-001/004)
  return { queue: await readQueue({ tenantId: locals.tenantId, userId: locals.userId }) };
};
```

The browser triggers refresh after receiving the approval success receipt. The caller must also check the page load result against the receipt version, retrying only the read on failure.

```ts
// Client-side calls only (inside browser event callbacks); server modules must not import $app/navigation
import { invalidate } from '$app/navigation';

export function refreshQueue() {
  return invalidate('orders:queue');
}
```

## Negative example

The current page declares only `depends('orders:queue')`; refreshing the detail identifier does not hit the queue, and the list stays on old data:

```ts
// Violation: the invalidation identifier does not match the one registered with depends in load, so the queue never re-runs
await invalidate('orders:detail');
// Compliant counterpart: await invalidate('orders:queue');
```

## Exceptions and non-applicability

Format validation without persistent writes needs no broadcast invalidation. Reports allowing eventual consistency should state the as-of point for the statistics and refresh conditions, and must not call an old version the current version.

## Verification and coverage boundaries

Observe detail, queue, and badge simultaneously with the same order. Confirm approval is submitted only once, then make the first queue read-back fail. Clicking retry should add a read without adding an approval request. After recovery, the order is removed from the queue, the badge decreases by one, and back navigation and refresh results agree. This needs verification connected to real business read/write paths.
