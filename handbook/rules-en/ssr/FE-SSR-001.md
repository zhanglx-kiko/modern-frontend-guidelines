## Requirements

1. **Never store request-level or user-level mutable state at server module top level**:
   - In a Node.js process or an edge runtime reusing Isolates (Edge Worker), ES module top-level variables are shared between multiple concurrent HTTP requests handled by the same instance;
   - **Never** write the current logged-in user, session Token, request headers, tenant ID, form context, or a shared singleton Store into module-level `let` variables or global objects;
   - Any state that varies by request or user **must** be passed through a per-request isolated instance (factory function, meta-framework request-level `load`/context, or controlled `AsyncLocalStorage`, usable only when the runtime supports `node:async_hooks`; edge runtimes may not support it, so confirm first), and released automatically with the scope when the request ends.
2. **Guarantee SSR first-screen HTML matches client first hydration render output exactly**:
   - **Do not** directly depend on non-deterministic expressions in first-screen synchronous render logic, including `Math.random()`, `Date.now()`, and `toLocaleString()` / `toLocaleDateString()` without fixed `locale` and `timeZone` passed in;
   - **Do not** output tag structure, text content, or attributes inconsistent with the server in first-screen synchronous render branches based on `typeof window !== 'undefined'`, `window.innerWidth`, `navigator.language`, or `localStorage`.
3. **Use "deterministic first frame + progressive enhancement after mount" for browser-only capabilities**:
   - Content that must depend on browser APIs to compute (such as client local-time-zone relative time, local-storage preferences, measured element sizes) must render a consistent deterministic initial state during server and client first hydration (for example, fixed UTC/passed-through time zone, or a neutral placeholder state), updating in client side-effect hooks only after client hydration and mounting complete;
   - For preferences such as theme that avoid first-screen flicker, pass them through a server-readable HTTP Cookie and use exactly the same initial value on server and client, rather than reading only `localStorage`.
4. **Check all data handed to the browser**. List separately the context the server needs to execute queries, the fields the current user is entitled to see, and the fields the client actually needs. Take the intersection of the latter two before assembling view data. The check scope includes first-screen HTML, serialized initial state, and data fetched during in-site navigation. Front-end trimming cannot substitute for server authorization.

## Rationale and typical failure consequences

- **Server cross-user data leakage (P0 security incident)**: request A writes user A's profile into module-level `currentUser` and then enters an `await fetch(...)` async wait; at that moment concurrent request B rewrites `currentUser` to user B; after request A resumes rendering, the page renders user B's name, orders, or even private credentials directly into user A's HTML response.
- **Hidden fields delivered with the data**. The page draws only the display name, but if the whole internal record is passed to the client, the browser can still read unrendered fields. Comparing only visible text misses this leakage.
- **Hydration mismatch**. Different first-frame text or attributes may trigger framework warnings, node rebuilding, or content flicker. Whether and which nodes are recovered or rebuilt depends on the framework and the specific difference.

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

// Compliant point 1: create an independent state container per request via a factory function; never use a module-level shared mutable singleton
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

// Compliant point 2: format once on the server per request and pass the resulting text with the initial data for the client to reuse in the first frame
export function formatInitialDate(isoTimestamp: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone
  }).format(new Date(isoTimestamp));
}

// Compliant point 3: return a deterministic initial state for the first screen; defer browser-only viewport reads to the client mount callback
export function resolveInitialViewportLabel(): string {
  return 'standard';
}

export function readBrowserViewportLabelOnMount(): 'compact' | 'standard' {
  if (typeof window === 'undefined') {
    return 'standard';
  }
  return window.innerWidth < 768 ? 'compact' : 'standard';
}
```

## Negative example

```ts
// Violation 1: mutable per-user/per-request state at the top level of a server module inevitably leaks data across users under concurrent requests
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

// Violation 2: synchronous first-screen rendering depends on the host's local time zone, random numbers, and browser-only APIs, inevitably causing a hydration mismatch
export function renderGreetingUnsafe(updatedAtIso: string): string {
  const randomNonce = Math.floor(Math.random() * 1000);
  const localTime = new Date(updatedAtIso).toLocaleString();
  const savedTheme =
    typeof window !== 'undefined' ? (window.localStorage.getItem('theme') ?? 'light') : 'light';
  return `<div data-theme="${savedTheme}" data-id="${randomNonce}">${localTime}</div>`;
}
```

## Exceptions and non-applicability

- **Public read-only constants without user state and controlled connection pools**: read-only configuration tables identical across requests and immutable, compiled static metadata, or thread/request-safe database connection pool objects may be kept at module top level.
- **Pure client-rendered (CSR) pages**: pure browser single-page applications with SSR explicitly off involve no server concurrent-request sharing or hydration process, but if later upgraded to SSR, module-global mutable user state must still be refactored away.
- **Local explicit client placeholders**: individual third-party heavy interactive components that cannot be server-rendered (such as WebGL canvases or pure-browser maps) should be wrapped through the meta-framework's official client-only boundary, outputting a placeholder container on the server with the same size as the first frame, avoiding blindly disabling hydration warnings on arbitrary nodes to mask real mismatches.

## Verification and coverage boundaries

- **Two-identity comparison**. Prepare two isolated sessions A and B, each with a unique visible marker and a server-only fictitious internal marker. Visit separately first as a control, then interleave two reads on the same service instance, confirming they truly overlap. Each response should contain its own visible marker, and neither the other's marker nor any internal marker. Then walk through in-site navigation and back, checking data payloads, page content, and key operations. Samples verified with demo identities alone cannot prove business authorization or upstream cache isolation.
- **Current verification status (`manual-only`)**: this repository runs concurrent multi-identity SSR HTML isolation and Chromium hydration acceptance through `scripts/verify-examples.mjs` in three isolated SSR samples (`examples/react-next/`, `examples/vue-nuxt/`, `examples/svelte-kit/`); because hidden cross-module state sharing cannot be automatically determined by root-repository general static lint, whole-repository baseline coverage stays `manual-only`, supplemented by concurrency integration tests.
- **Downstream engineering supplements and coverage boundaries**: downstream SSR projects should concurrently send SSR requests with multiple sets of different-identity Cookies/Tokens in integration tests, asserting HTML outputs are mutually isolated, and listen to `page.on('console')` and `page.on('pageerror')` in Playwright real-browser tests asserting zero Hydration Mismatch warnings (testing under different system time zones); static linters cannot find hidden cross-request shared memory or hydration divergence from time-zone differences, so concurrency tests and browser acceptance are the backstop.
