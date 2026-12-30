## Requirements

The Node side of this rule covers only BFF/server-route code shipped with the front end; secret custody inside a pure back-end service is out of scope here and governed by back-end standards — do not read this rule as "server code may not hold secrets". The new-window external-link boundary is covered by `FE-SEC-008` and log redaction by `FE-SEC-009`.

1. **Treat front-end build artifacts and public environment variables as public read-only**:
   - All HTML, JavaScript, CSS, Source Maps, and client-readable configuration delivered to the browser are transparent to any end user; **never hardcode or inline any private secret, API Secret, signing private key, database connection string, or internal management credential in front-end source or static resources**;
   - Public-prefix environment variables exposed to the browser by build tools and meta-frameworks (such as Vite `VITE_*`, Next.js `NEXT_PUBLIC_*`, Nuxt `NUXT_PUBLIC_*`, SvelteKit `PUBLIC_*`) **may hold only public non-sensitive information** (such as site title, public API prefix, and non-sensitive feature toggles). The delivery timing of public variables must be checked per framework; do not describe them all as build-time inlining: Vite `VITE_*` and Next.js `NEXT_PUBLIC_*` are substituted into client assets at production build time; Nuxt 4 `runtimeConfig.public` can be overridden at server runtime by `NUXT_PUBLIC_*` and is made public with the page payload, while pre-rendered static files are fixed at generation time; SvelteKit 3 declares variables with `public: true` through `defineEnvVars` and then reads them from `$app/env/public`, where `static: true` is inlined at build time and default dynamic variables are read at application runtime; **whenever they are delivered, only non-sensitive public configuration may be stored**.
2. **Keep private credentials strictly on the server**:
   - Any capability requiring a third-party private secret, OAuth Client Secret, payment signing secret, or internal service token must be called through a controlled back-end service or a meta-framework pure server route (such as BFF / Server Route), with user authentication and least-privilege checks completed on the server;
   - When the server lacks necessary configuration it should error and fail explicitly; never write hardcoded default credentials as a fallback in code; client reads of missing public configuration likewise fail explicitly instead of defaulting to a development environment or placeholder value.

## Rationale and typical failure consequences

Front-end code runs in end-user browsers outside the developer's physical control; any static secret written into bundle artifacts or sent directly by the browser can be fully extracted just by opening the Network / Sources panels in browser developer tools. A common security incident: a developer, for convenience, writes a third-party service secret that needs confidentiality into a `VITE_*` or `NEXT_PUBLIC_*` variable in `.env` and sends `fetch` requests directly from the browser; within minutes of launch, automated crawlers sweep it away, causing fraudulent use and data leakage;

## Positive example

This demonstrates only same-origin transport and public-configuration reading. The API prefix comes from controlled deployment, and the server validates origin, session, and object permissions per `FE-SEC-004`. Callers handle duplicate prevention, deadlines, and unknown results per `FE-API-002`.

```ts
// 1. The client reads only explicitly public, non-sensitive configuration, and reaches backend services that need private secrets through same-origin BFF routes
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX;
if (!rawPrefix) throw new Error('VITE_PUBLIC_API_PREFIX 缺失');
// The prefix may only be a registered same-site API base: parse it against the current origin first,
// then validate. Bypass forms — backslash (/\host), protocol-relative (//host), embedded
// tab/newline — all resolve cross-origin, and path traversal (/api/../admin) no longer
// resolves to a registered base; reject them all so credentials:'same-origin' cannot be
// silently undermined.
const REGISTERED_API_BASES = new Set(['/api']);
function normalizeApiBase(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw, location.origin);
  } catch {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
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
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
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
```

The error says that `VITE_PUBLIC_API_PREFIX` must match a registered API base on this site.

```ts
// 2. Keep client-public configuration clearly separate: fail explicitly when required config is missing; never hard-code private keys or sensitive defaults
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiBaseUrl ?? '');
  } catch {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  if (
    (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  // appEnv is likewise required: fail explicitly when missing instead of defaulting to development —
  // silently labeling a production build that forgot the variable as development is worse than an error
  const rawEnv = env.VITE_APP_ENV?.trim();
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Missing or unsupported VITE_APP_ENV value: ${rawEnv ?? '(missing)'}`);
  }
  // Return the normalized value without a trailing slash (URL.href adds '/' to a pathless base),
  // so callers building `${apiBaseUrl}/orders` never produce a double slash
  return { apiBaseUrl: parsedUrl.href.replace(/\/$/, ''), appEnv: rawEnv };
}
```

## Negative example

```ts
// Violation: putting private credentials that must stay server-side under a public
// frontend environment-variable prefix and sending them from the browser straight
// to a third-party service
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(payload: Record<string, unknown>) {
  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${exposedProviderSecret}`
    },
    body: JSON.stringify(payload)
  });
}
```

## Exceptions and non-applicability

- No business exemptions are allowed for prohibiting private secrets in client bundles; if any real credential ever mistakenly entered a front-end repository, build artifact, or public document, remove it immediately and rotate the secret.
- Front-end release identifiers a third-party service explicitly designs for public embedding in the browser (such as a public site identifier protected by a source-domain allowlist and independent server signature verification) are not private secrets, but their public nature and permission boundary must still be explicitly labeled in configuration comments.

## Verification and coverage boundaries

- **Static check slice (`static`, `partial`)**: selectors block public-prefix env names containing `SECRET`/`PRIVATE`/`PASSWORD`/`PASSWD`/`TOKEN`/`API_KEY`/`ACCESS_KEY`/`CREDENTIAL`/`JWT` substrings, ignoring case and also matching `APIKEY` and `ACCESSKEY`. Paired fixtures are in `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: arbitrarily named secret values and built artifacts are outside this selector's coverage, and this repository has no built-in secret scanner for arbitrary business repositories. In-site API prefix validation must be retested against bypass samples: `/\host`, `//host`, prefixes containing tab/newline, `/api/../admin`, and prefixes with a query string or fragment must all be rejected.
- **Acceptance checks (recommended)**: business repositories should include local and CI secret scanning (such as Gitleaks), and build-artifact keyword inspection (verifying no private configuration key names or sensitive values in `dist/`) in pre-delivery checks, and check the server-to-client serialization parameter boundary together with `FE-SSR-001` and `FE-SSR-002`.
