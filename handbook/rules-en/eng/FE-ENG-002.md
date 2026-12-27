## Requirements

1. **Strictly distinguish build compilation targets, runtime capabilities, and the actually tested scope**:
   - A **build compilation target** (such as TypeScript `target`, Vite `build.target`, or a CSS downgrade target) only controls source-syntax downgrading and **usually does not automatically inject runtime polyfills for missing browser Web APIs or new standard-library methods**;
   - When choosing browser runtime APIs and CSS features, refer to **Web Platform Baseline** to assess support status: prefer `Widely Available` features; for `Newly Available` or experimental capabilities, runtime feature detection and graceful degradation must be explicitly implemented, or a controlled polyfill introduced after assessment;
   - Never claim that "configuring `chrome111` / `firefox114` / `safari16.4` build targets" means "actually tested and passing on all of the above browsers".
2. **Strictly guard the boundary between client public environment variables and server credentials**:
   - The delivery timing of public-prefix environment variables must be checked per framework; not all mechanisms may be written as build-time inlining: Vite `VITE_*` and Next.js `NEXT_PUBLIC_*` are substituted into client assets at production build time; Nuxt 4 `runtimeConfig.public` can be overridden at server runtime by `NUXT_PUBLIC_*` and is made public with the page payload, while pre-rendered static files are fixed at generation time; SvelteKit 3 declares variables with `public: true` through `defineEnvVars` and then reads them from `$app/env/public`, where `static: true` is inlined at build time and default dynamic variables are read at application runtime; **whenever they are delivered, only non-sensitive public configuration may be stored** (such as a public API root path, a public site identifier, or a feature switch);
   - Never deliver a third-party private API Key, a signing secret, an administrator Token, or internal database connection information through client public variables, and a default secret fallback must not be hard-coded in source either; sensitive calls must be completed by a controlled server or BFF proxy.
3. **For third-party dependency assessment, see the main rule FE-ENG-003**: the necessity, licensing, maintenance, install scripts, transitive dependencies, and bundle-size assessment for adding/upgrading dependencies are all carried out and recorded under FE-ENG-003; this rule does not repeat those requirements, to avoid maintenance drift in two places.

## Rationale and typical failure consequences

- **Confusing compilation targets with runtime capabilities**: calling a newer Web API in source (for example certain new standard collection methods or experimental DOM APIs) builds successfully, but an older supported browser throws a `TypeError` directly at runtime, causing a blank core page;
- **Environment variables crossing the boundary and leaking credentials**: after a developer, for convenience, adds a `VITE_` or `NEXT_PUBLIC_` prefix to a private credential, the secret is published publicly to the CDN with `assets/*.js`, and any user opening developer tools can extract it and abuse the quota or intrude into the backend;
- **Disordered dependency bloat and supply-chain risk**: introducing, for a few lines of simple formatting or validation logic, a package that has not been updated for years, has unclear licensing, or carries dozens of deep transitive dependencies significantly increases initial-load JS size, slows the build, and expands the security-vulnerability and compliance risk surface.

## Positive example

```ts
// 1. Clearly isolate client-public configuration: fail explicitly when required config is missing; never hard-code private keys or sensitive defaults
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

// 2. Runtime feature detection: do not rely on build.target to guess that a browser necessarily has a runtime API
export async function copyShareLink(url: string): Promise<'copied' | 'manual-fallback'> {
  const writeText =
    typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function'
      ? navigator.clipboard.writeText.bind(navigator.clipboard)
      : undefined;
  if (!writeText) {
    return 'manual-fallback';
  }
  try {
    await writeText(url);
    return 'copied';
  } catch (error) {
    const errorName =
      error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
        ? error.name
        : undefined;
    if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
      return 'manual-fallback';
    }
    throw error;
  }
}
```

## Negative example

```ts
// Violation 1: putting a private gateway secret in a client-public variable, with a hard-coded default secret when it is missing
const SECRET_API_KEY = import.meta.env.VITE_INTERNAL_ADMIN_SECRET || 'sk-prod-hardcoded-fallback';

// Violation 2: assuming a modern build.target guarantees the corresponding runtime APIs exist, and calling them with no capability detection
export async function sendSignedAudit(payload: unknown): Promise<void> {
  await navigator.clipboard.writeText(JSON.stringify(payload));
  await fetch('/api/audit', {
    method: 'POST',
    headers: { 'X-Admin-Secret': SECRET_API_KEY },
    body: JSON.stringify(payload)
  });
}
```

The negative example above bakes a private secret in plaintext into the front-end static bundle with a hard-coded backdoor default value, and at the same time does not check the availability of `navigator.clipboard` in the target runtime environment (in a non-secure context or a restricted host it throws a runtime exception directly).

## Exceptions and non-applicability

- An application running only in a controlled intranet fixed-kernel container (such as an internal desktop shell with a clearly locked version number) may use the corresponding runtime APIs according to the actually tested fixed kernel version, but the applicable host restriction must still be noted in the architecture documentation.
- Sensitive-credential isolation for a public client is a security baseline; a server private key must not be injected into front-end public environment variables for development convenience.
- Pure build-time Node development dependencies do not count toward the initial browser bundle size, but their open-source license, Node compatibility range, and supply-chain source reliability must still be checked.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether build-target declarations match actual runtime capabilities, whether public environment-variable semantics involve secrets, and third-party package maintenance health and license business fit cannot be automatically judged by a generic syntax linter.
- It is recommended to control this jointly through the PR dependency-review checklist, sensitive-keyword searching of build artifacts, and real browser runtime tests.
