## Requirements

1. **Treat front-end build artifacts and public environment variables as public read-only**:
   - All HTML, JavaScript, CSS, Source Maps, and client-readable configuration delivered to the browser are transparent to any end user; **never hardcode or inline any private secret, API Secret, signing private key, database connection string, or internal management credential in front-end source or static resources**;
   - Public-prefix environment variables exposed to the browser by build tools and meta-frameworks (such as Vite `VITE_*`, Next.js `NEXT_PUBLIC_*`, Nuxt `NUXT_PUBLIC_*`, SvelteKit `PUBLIC_*`) may be substituted at build time or delivered with the page as runtime public configuration, and **may hold only public non-sensitive information** (such as site title, public interface prefix, and non-sensitive feature display toggles).
2. **Keep private credentials strictly on the server**:
   - Any capability requiring a third-party private secret, OAuth Client Secret, payment signing secret, or internal service token must be called through a controlled back-end service or a meta-framework pure server route (such as BFF / Server Route), with user authentication and least-privilege checks completed on the server;
   - When the server lacks necessary configuration it should error and fail explicitly; never write hardcoded default credentials as a fallback in code.
3. **Hold the new-window external-link boundary**:
   - Modern HTML links' `_blank` usually already has implicit `noopener` behavior. To make the policy explicit for older hosts and control referrer passing, this handbook adopts a stricter explicit convention.
   - All `<a>` links using `target="_blank"` to open external sites must explicitly declare `rel="noopener noreferrer"`;
   - When opening an external address with `window.open(url, '_blank', 'noopener,noreferrer')`, must likewise explicitly pass `noopener,noreferrer`, both preventing the external site from manipulating the source page through `window.opener` in older host environments and avoiding leaking potentially sensitive information in the current page path or query parameters through `Referer`. Note that with `noopener`, `window.open` returns `null` and the caller cannot get the new window handle; do not judge opening failure from this or write further `opener` collaboration logic.
4. **Mandatory redaction in front-end logs, error reporting, and diagnostic output**:
   - Browser console logs, global exception-monitoring telemetry, network-interceptor diagnostic logs, and test export artifacts **must never output or report `Authorization`, `Cookie`, `Set-Cookie`, `Proxy-Authorization`, private API Keys, passwords, one-time token plaintext, or full URL query strings containing credentials**;
   - Diagnostic output keeps only redacted field names, source locations, or status-code summaries (for example, replacing sensitive request headers with `'[REDACTED]'` in every case). Execute by surface: on the browser surface, `Cookie`/`Set-Cookie` are already forbidden read/write headers, so redaction focuses on `Authorization`, API Keys, and credential-bearing URLs; on the server/BFF log surface, `Cookie`, `Set-Cookie`, and upstream credentials must also be redacted, and server logs must not be forwarded as-is to client telemetry.

**Failure evidence also has data boundaries.** For form failures, record only allowed error codes, field names, and publicly shareable trace identifiers. Directly copying request bodies, signed download addresses, whole exceptions, or preview screenshots may carry input content into tickets and persistent logs.

## Rationale and typical failure consequences

Front-end code runs in end-user browsers outside the developer's physical control; any static secret written into bundle artifacts or sent directly by the browser can be fully extracted just by opening the Network / Sources panels in browser developer tools. Common security incidents include:

- A developer, for convenience, writes a third-party service secret that needs confidentiality into a `VITE_*` or `NEXT_PUBLIC_*` variable in `.env` and sends `fetch` requests directly from the browser; within minutes of launch, automated crawlers sweep it away, causing fraudulent use and data leakage;
- An external-site link omits `rel="noopener noreferrer"`, so business context possibly attached to the source page URL leaks through `Referer`, or reverse tabnabbing occurs in old embedded WebViews;
- When wrapping request error reporting, the whole `Request` / `headers` object is serialized directly to a third-party monitoring platform, so large numbers of online users' `Authorization` Bearer tokens and `Cookie`s land in plaintext in the log system.

## Positive example

This demonstrates only same-origin transport and log projection. The interface prefix comes from controlled deployment, and the server validates origin, session, and object permissions per `FE-SEC-004`. Callers handle duplicate prevention, deadlines, and unknown results per `FE-API-002`.

```ts
// 1. The client reads only explicitly public, non-sensitive configuration and calls backend capabilities that need private secrets through same-origin BFF routes
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX ?? '/api';
// The prefix may only be a registered in-site API base: parse it against the current origin first,
// then validate. Bypass shapes — backslash (/\host), protocol-relative (//host), embedded
// tab/newline — all resolve to a foreign origin, and path traversal (/api/../admin) no longer
// resolves to a registered base; reject them all so the credentials:'same-origin' expectation
// cannot be silently changed.
const REGISTERED_API_BASES = new Set(['/api']);
function normalizeApiBase(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw, location.origin);
  } catch {
    throw new Error('VITE_PUBLIC_API_PREFIX must be a registered in-site API base');
  }
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  if (
    parsed.origin !== location.origin ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !REGISTERED_API_BASES.has(pathname)
  ) {
    throw new Error('VITE_PUBLIC_API_PREFIX must be a registered in-site API base');
  }
  return pathname;
}
const PUBLIC_API_PREFIX = normalizeApiBase(rawPrefix);

export async function createCheckoutSession(orderId: string): Promise<Response> {
  return fetch(`${PUBLIC_API_PREFIX}/checkout/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ orderId })
  });
}

// 2. Log only permitted actions and status codes; do not copy request headers, raw errors, or response bodies.
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}
```

```html
<!-- 3. Links opening external sites in a new window explicitly declare rel="noopener noreferrer" -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  View external security documentation
</a>
```

## Negative example

```ts
// Violation 1: putting private credentials that must stay server-side under a public frontend environment-variable prefix and sending them from the browser straight to a third-party service
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(
  requestHeaders: Headers,
  payload: Record<string, unknown>
): Promise<Response> {
  requestHeaders.set('Authorization', `Bearer ${exposedProviderSecret}`);

  // Violation 2: printing raw request headers containing Authorization / Cookie directly to the console or a remote error log
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));

  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: requestHeaders,
    body: JSON.stringify(payload)
  });
}
```

```html
<!-- Violation 3: an external new-window link without an explicit rel="noopener noreferrer" -->
<a href="https://partner.example/report" target="_blank">Open the partner page</a>
```

## Exceptions and non-applicability

- No business exemptions are allowed for prohibiting private secrets in client bundles, or for prohibiting authentication credential plaintext in front-end logs and telemetry; if any real credential ever mistakenly entered a front-end repository, build artifact, log, or public document, remove it immediately and rotate the secret.
- Front-end release identifiers a third-party service explicitly designs for public embedding in the browser (such as a public site identifier protected by a source-domain allowlist and independent server signature verification) are not private secrets, but their public nature and permission boundary must still be explicitly labeled in configuration comments.
- Only in in-site popup scenarios that explicitly need `window.opener` bidirectional communication with strict same-origin `origin` validation may `noopener` be exempted after security review; no cross-site external link may omit `rel="noopener noreferrer"`.

## Verification and coverage boundaries

Fill query parameters and forms with recognizable fictitious markers and make the request fail. Check the console, telemetry payloads, and exported error reports; the markers should not appear in unauthorized places. Test samples must not come from real users.

- **Static checks (partial) (`static`, `partial`)**: public-prefix env names containing `SECRET`/`PRIVATE`/`PASSWORD`/`TOKEN`, and `target="_blank"` missing `noopener`/`noreferrer` (each missing part reported separately), are blocked by selectors, with paired fixtures in `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: hard-coded secret values themselves (missed when the name carries no sensitive word) and log redaction cannot be checked, and this repository has no built-in secret scanner for arbitrary business repositories. In-site API prefix validation must be retested against bypass samples: `/\host`, `//host`, prefixes containing tab/newline, `/api/../admin`, and prefixes with a query string or fragment must all be rejected.
- **Acceptance checks (recommended)**: business repositories should include local and CI secret scanning (such as Gitleaks), build-artifact keyword inspection (verifying no private configuration key names or sensitive values in `dist/`), and client log-redaction unit tests in pre-delivery checks, and check the server-to-client serialization parameter boundary together with `FE-SSR-001` and `FE-SSR-002`.
