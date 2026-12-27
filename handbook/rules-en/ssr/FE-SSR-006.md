## Requirements

In a Next.js 16 App Router server page, await `params` and `searchParams` before taking values. Make handling of single values, repeated values, empty strings, and out-of-range values explicit. Use the parsed target for the query, page number, and selected state together, and do not use route parameters in place of resource authorization.

Slow routes may provide `loading.tsx` in the corresponding segment: the same segment's `layout.tsx` is outside the loading boundary and stays visible while waiting, while a nested segment's layout is inside the boundary and is replaced during waiting; keep the return entry in the shared layout (outside the boundary) so it stays usable while waiting. While waiting for a new target, do not treat the old record's action buttons as actions on the new record. Provide retry or return for failures, handled separately from normal empty results.

## Rationale and typical failure consequences

Generated code often carries the old synchronous reading style into new projects, or assumes server `searchParams` has `.get()` — the server parse result is a plain object (repeated items are arrays), and only the `URLSearchParams` returned by client `useSearchParams()` has `.get()`; do not mix the two types. Another common problem is accepting `parseInt('2x')`, making the UI page number inconsistent with server filter conditions.

## Positive example

In this UI the page number may appear only once, in the range 1 to 9999, defaulting to 1. `Orders` queries on the server by the current session. Decide the response-status policy for invalid parameters as a product and keep it consistent: this example returns an ordinary paragraph (HTTP 200) with a notice and a return entry; if the product decision is that invalid targets are 404, use `notFound()` instead — do not mix the two conventions on one site.

```tsx
import Orders from './orders';

type Query = Record<string, string | string[] | undefined>;

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const { id } = await params; // Route-segment params are likewise a Promise; await, validate, then query
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return (
      <p>
        目标无效，<a href="/orders">返回列表</a>
      </p>
    );
  }
  const { page = '1' } = await searchParams;
  if (typeof page !== 'string' || !/^[1-9][0-9]{0,3}$/.test(page)) {
    return (
      <p>
        页码无效，<a href="/orders">返回第一页</a>
      </p>
    );
  }
  return <Orders id={id} page={Number(page)} />;
}
```

目标无效 (invalid target) offers a link back to the list. 页码无效 (invalid page number) offers a link to the first page.

## Negative example

```tsx
const { page } = await searchParams;
const current = parseInt(String(page), 10) || 1;
return <Orders page={current} />;
```

## Exceptions and non-applicability

Client pages may read a passed-in Promise through `use` per React 19 rules. When multi-select filters allow repeated parameters, handle them as arrays. Pages Router uses its own data-fetching entry.

## Verification and coverage boundaries

Visit the default, `?page=2`, `?page=2&page=3`, and `?page=2x` directly, one at a time. The first two show pages 1 and 2; the latter two report invalid and do not query orders. Then delay one real route-segment request, navigate to another segment, and release the old request; the final title, address, and selected item must correspond to the last navigation. When prefetch has completed, there is no need to force a loading indicator to appear.
