## Requirements

1. **Guarantee that SSR first-screen HTML and the client's first hydration render output are completely identical**:
   - **Do not** depend directly on non-deterministic expressions in first-screen synchronous rendering logic, including `Math.random()`, `Date.now()`, and `toLocaleString()` / `toLocaleDateString()` without an explicitly fixed `locale` and `timeZone`;
   - **Do not** branch first-screen synchronous rendering on `typeof window !== 'undefined'`, `window.innerWidth`, `navigator.language`, or `localStorage` reads to output tag structure, text content, or attributes inconsistent with the server.
2. **Browser-only capabilities use "deterministic first frame + progressive enhancement after mount"**:
   - Content that must be computed from browser APIs (such as client-local-timezone relative time, local-storage preferences, or measured element sizes) must render a consistent deterministic initial state during server rendering and the client's first hydration (for example fixed UTC/passed-through time zone, or a neutral placeholder), and only update in client effect hooks after hydration and mounting complete;
   - For preferences such as theme that avoid first-screen flicker, pass them through a server-readable HTTP Cookie and use completely identical initial values on server and client, rather than reading only `localStorage`.

Server request-context isolation is covered by `FE-SSR-001` and tested separately from this rule: correct isolation does not imply a deterministic first frame, and a deterministic first frame does not imply no cross-user leakage.

## Rationale and typical failure consequences

- **Hydration mismatch.** Different first-frame text or attributes may trigger framework warnings, node rebuilding, or content flicker. Whether recovery happens and which nodes are rebuilt depends on the framework and the specific difference; mismatches also mask real server/client data divergence, leaving whoever is debugging unable to tell a time-zone problem from a data problem.

## Positive example

```ts
// Compliant 1: format once on the server per request and pass the resulting text
// with the initial data for the client to reuse directly in the first frame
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

// Compliant 2: the first screen returns a deterministic initial state, and
// browser-only viewport reads are deferred to the client mount callback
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
// Violation: first-screen synchronous rendering depends on host local time zone,
// random numbers, and browser-only APIs, inevitably causing a Hydration Mismatch
export function renderGreetingUnsafe(updatedAtIso: string): string {
  const randomNonce = Math.floor(Math.random() * 1000);
  const localTime = new Date(updatedAtIso).toLocaleString();
  const savedTheme =
    typeof window !== 'undefined' ? (window.localStorage.getItem('theme') ?? 'light') : 'light';
  return `<div data-theme="${savedTheme}" data-id="${randomNonce}">${localTime}</div>`;
}
```

## Exceptions and non-applicability

- **Pure client-side rendering (CSR) pages**: a pure browser single-page application with SSR explicitly disabled has no hydration process, but if it later upgrades to SSR, first-frame determinism must still be refactored in.
- **Local explicit client placeholders**: individual third-party heavy interactive components that cannot be server-rendered (such as WebGL canvases or pure-browser maps) should be wrapped through the meta-framework's official client-only boundary, with the server outputting a placeholder container matching the first-frame size, instead of blindly disabling hydration warnings at arbitrary nodes and masking real mismatches.

## Verification and coverage boundaries

- **Current verification state (`manual-only`)**: this repository runs Chromium hydration acceptance in three isolated SSR samples (`examples/react-next/`, `examples/vue-nuxt/`, `examples/svelte-kit/`) through `scripts/verify-examples.mjs`; hydration divergence from time zones/viewports cannot be judged automatically by the root repository's general static lint.
- **Downstream measures and coverage boundary**: downstream SSR projects should listen to `page.on('console')` and `page.on('pageerror')` in Playwright real-browser tests and assert zero Hydration Mismatch warnings (and test with different system time zones switched).
