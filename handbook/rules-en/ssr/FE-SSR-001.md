## Requirements

1. **Never store request-level or user-level mutable state at server module top level**:
   - In a Node.js process or an edge runtime reusing Isolates (Edge Worker), ES module top-level variables are shared between multiple concurrent HTTP requests handled by the same instance;
   - **Never** write the current logged-in user, session Token, request headers, tenant ID, form context, or a shared singleton Store into module-level `let` variables or global objects;
   - Any state that varies by request or user **must** be passed through a per-request isolated instance (factory function, meta-framework request-level `load`/context, or controlled `AsyncLocalStorage`, usable only when the runtime supports `node:async_hooks`; edge runtimes may not support it, so confirm first), and released automatically with the scope when the request ends.
2. **Check all data handed to the browser**. List separately the context the server needs to execute queries, the fields the current user is entitled to see, and the fields the client actually needs. Take the intersection of the latter two before assembling view data. The check scope includes initial HTML, serialized initial state, and data fetched during same-site navigation. Front-end trimming cannot substitute for server authorization.

Deterministic agreement between the first screen and first hydration is covered by `FE-SSR-008` and tested separately from this rule: correct isolation does not imply a deterministic first frame, and a deterministic first frame does not imply no cross-user leakage.

## Rationale and typical failure consequences

- **Server cross-user data leakage (P0 security incident)**: request A writes user A's profile into module-level `currentUser` and then enters an `await fetch(...)` async wait; at that moment concurrent request B rewrites `currentUser` to user B; after request A resumes rendering, the page renders user B's name, orders, or even private credentials directly into user A's HTML response.
- **Hidden fields delivered with the data**. The page draws only the display name, but if the whole internal record is passed to the client, the browser can still read unrendered fields. Comparing only visible text misses this leakage.

## Positive example

```ts
export interface RequestSession {
  readonly requestId: string;
  readonly userId: string;
  readonly locale: string;
  readonly timeZone: string;
}

export interface RequestScopedStore {
  readonly session: RequestSession;
  readonly notices: readonly string[];
  addNotice: (message: string) => void;
}

// Compliant: create an independent state container per request via a factory function; never use a module-level shared mutable singleton
export function createRequestScopedStore(session: RequestSession): RequestScopedStore {
  const notices: string[] = [];
  return {
    session,
    notices,
    addNotice(message: string): void {
      notices.push(message);
    }
  };
}
```

## Negative example

```ts
// Violation: mutable per-user/per-request state at the top level of a server module: concurrent requests inevitably serve one user another's data
let activeSessionUser: { id: string; email: string } | null = null;

export async function renderProfileUnsafe(
  userId: string,
  loadUser: (id: string) => Promise<{ id: string; email: string }>
): Promise<string> {
  activeSessionUser = await loadUser(userId);
  // If further async steps follow here, concurrent request B overwrites activeSessionUser
  await Promise.resolve();
  return `<p>当前用户：${activeSessionUser.email}</p>`;
}
```

当前用户 means “Current user.”

## Exceptions and non-applicability

- **Public read-only constants without user state and controlled connection pools**: read-only configuration tables identical across requests and immutable, compiled static metadata, or thread/request-safe database connection pool objects may be kept at module top level.
- **Pure client-rendered (CSR) pages**: pure browser single-page applications with SSR explicitly off involve no server concurrent-request sharing, but if later upgraded to SSR, module-global mutable user state must still be refactored away.

## Verification and coverage boundaries

- **Two-identity comparison**. Prepare two isolated sessions A and B, each with a unique visible marker and a server-only fictitious internal marker. Visit separately first as a control, then interleave two reads on the same service instance, confirming they truly overlap. Each response should contain its own visible marker, and neither the other's marker nor any internal marker. Then walk through same-site navigation and back, checking data payloads, page content, and key operations. Samples verified with demo identities alone cannot prove business authorization or upstream cache isolation.
- **Current verification status (`manual-only`)**: this repository runs concurrent multi-identity SSR HTML isolation acceptance through `scripts/verify-examples.mjs` in three isolated SSR samples (`examples/react-next/`, `examples/vue-nuxt/`, `examples/svelte-kit/`); because hidden cross-module state sharing cannot be automatically determined by root-repository general static lint, whole-repository baseline coverage stays `manual-only`, supplemented by concurrency integration tests.
- **Downstream engineering supplements and coverage boundaries**: downstream SSR projects should concurrently send SSR requests with multiple sets of different-identity Cookies/Tokens in integration tests, asserting HTML outputs are mutually isolated; static linters cannot find hidden cross-request shared memory, so concurrency tests are the backstop.
