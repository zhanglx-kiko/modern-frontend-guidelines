## Requirements

For each response, first answer "can the next visitor read this copy directly?" First authorize and trim fields on the server by the current identity. Personalized HTML, serialized data, and same-site navigation responses must not be sent to other visitors through shared caches. Merging duplicate reads within the same request does not mean the result may be reused across requests.

Check layer by layer, with a concrete measure for each layer; do not just write "check layer by layer":

- **HTTP proxy/CDN layer**: personalized responses declare `Cache-Control: private` or `no-store`; personalized responses stay out of shared caches by default; when sharing is truly needed, the cache key must include all distinguishing dimensions, and `Vary` must cover the request headers actually participating in distinction (such as `Cookie`, `Authorization`, language) — but isolating personalized responses via `Vary: Cookie` has near-zero hit rate and a large poisoning surface, so it is a fallback, not a routine design; responses carrying `Set-Cookie` must not be stored and reused by shared caches.
- **Framework data cache layer** (such as Next.js fetch/Data Cache, Nuxt payload and async data cache, SvelteKit load serialization results): cache keys or tags must include the identity/tenant dimension, or explicitly cache only public data; keys for in-request deduplication (merging duplicate reads within one request) likewise must include identity, and deduplication results must not be reused across requests.
- **Prerender/static output layer**: never include private queries in static output without identity isolation; if a prerendered page contains personalized fragments, those fragments must switch to request-time reading or client fetching by identity.
- **Browser route/prefetch cache layer** (such as Next.js Router Cache, client navigation and prefetch results): on logout, tenant switching, or permission revocation, it must be invalidated or cleared, blocking in-flight callbacks from restoring old views; back navigation must not show the previous identity's details, re-reading current permissions when needed.

## Rationale and typical failure consequences

Even if two requests each use an independent server container, an upstream cache may still return the first rendered body for the same path. Conversely, even if the server authorizes correctly every time, the browser may show details previously left in memory when returning to the previous page.

## Positive example

This is a private detail endpoint whose response headers the application controls directly. The caller is already authenticated and passes only fields allowed for display. By design, this response is not kept in HTTP caches.

```ts
function orderSummary(order: { id: string; status: string }): Response {
  return Response.json(
    { id: order.id, status: order.status },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
```

## Negative example

The same `/me/orders` content is decided by identity, yet it declares itself publicly reusable to shared caches.

```ts
return Response.json(myOrders, {
  headers: { 'Cache-Control': 'public, s-maxage=300' }
});
```

## Exceptions and non-applicability

Output containing only public dictionaries or generic layout may be reused by region and version. When browser private caching is allowed, evaluate `private` and revalidation separately. `no-cache` allows storage but requires validation before reuse. Adding `no-store` also cannot substitute for clearing existing caches and application memory.

## Verification and coverage boundaries

Use two isolated test sessions to visit the same path in turn, A then B, then swap the order. Compare actual response headers, hit records, HTML, and navigation data; the other person's exclusive markers must not appear. Then in the same browser, log out, switch person, go back, and release the old response; old markers still must not appear. Real proxies and account switching need separate verification in the target environment.
