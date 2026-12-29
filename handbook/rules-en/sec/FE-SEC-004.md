## Requirements

Do not write session identifiers to `localStorage`. When using a server session Cookie, satisfy each of the following criteria; failing any one is non-compliant:

- **Attributes**: `Secure` + `HttpOnly` are required; `SameSite=Lax` is the default, `Strict` for highly sensitive sessions used only same-site, and `None` only when cross-site carrying is truly needed, which must come with `Secure` and the token validation below; prefer the `__Host-` prefix (requires `Secure`, `Path=/`, no `Domain`); set no `Domain` or only the minimum necessary domain, and do not widen it to a parent domain shared with subdomains; `Path` takes the minimum scope (`/` when using `__Host-`; record the trade-off when relying on path isolation).
- **Lifecycle**: set idle and absolute expiry limits; rotate the session identifier on login, privilege elevation, and identity switching, clearing old permissions, drafts, and in-flight results; logout must invalidate the session on the server, not just delete the client Cookie. HttpOnly only restricts script reading; the browser may still carry the Cookie in requests.

For write operations with automatically attached credentials, the CSRF protection minimum combination is: a synchronizer token (or equivalent session-bound token) issued by the server, bound to the current session, and validated on every state-changing request, with the token never passed via GET; `Origin`/`Referer` and Fetch Metadata (`Sec-Fetch-Site`) validated as defense-in-depth signals, failing closed (rejecting) Cookie-authenticated write requests when signals are missing or mismatched, unless token validation has passed and the contract explicitly states the client scope where that signal may be absent. Changing state with GET is prohibited. Relying only on SameSite, only on CORS, or only on the presence of a custom request header does not count as completing CSRF protection.

CORS only controls response sharing: when carrying credentials cross-origin, list trusted origins exactly and explicitly set `Access-Control-Allow-Credentials: true`; never combine `Access-Control-Allow-Origin: *` with credentials; responses must carry `Vary: Origin` (and preflight-related `Vary: Access-Control-Request-Headers/Method`); passing preflight does not equal being authorized. Menu visibility serves interaction only; the server still validates the current principal, action, and target object each time.

An explicit authorization-header scheme is an exception, not the default: state the token storage location (preferably memory, short-lived, never long-term in `localStorage`), the exposure that XSS can immediately steal/impersonate it, and rotation and revocation methods, and independently check resource access permissions.

## Rationale and typical failure consequences

Even if the browser does not let scripts read the response, the write may still take effect. Having only role markers without object-level checks mixes together different business scopes of the same role.

## Positive example

```text
Set-Cookie: __Host-session=<opaque>; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=<idle-limit-seconds> (fictional example; absolute expiry is enforced server-side)
Cancel appointment R7
Browser → same-origin POST carrying the session cookie and the anti-forgery token bound to that session (request header)
Server → validate the session, token binding, Origin/Sec-Fetch-Site, R7 ownership, and current cancellable state
Missing/mismatched token, origin signals that do not match, or object outside the authorized scope → reject; appointment and notifications both stay unchanged
Cross-origin read → only the exact trusted origin + Allow-Credentials + Vary: Origin; a passed preflight still requires per-request authorization
```

## Negative example

```text
Storing the session identifier and role in localStorage long-term after login
Page hides the cancel button → API performs the cancellation based solely on the passed-in role
The frontend cannot read the cross-origin receipt → concludes outright that the cancellation was not executed
```

## Exceptions and non-applicability

Public read-only pages without a login state need not generate session tokens. An explicit authorization-header scheme must state token storage (preferably memory, short-lived, not long-term in `localStorage`), XSS exposure, and rotation/revocation, and must still independently check resource access permissions.

## Verification and coverage boundaries

In an isolated service, compare three cases — legitimate write, missing anti-forgery proof, and exceeding object permissions — checking business records and notification counts. Add a cross-origin read sample and record the browser read result separately.

The static selector checks only string-literal first arguments to direct `localStorage.setItem(...)` calls for key names containing `token`, `jwt`, or `session`, with positive/negative fixtures under `fixtures/lint/`. Dynamic keys, `window.localStorage.setItem`, direct property writes, and keys without those terms are not detected. Server policy and actual data must be verified. This repository's page tests cannot prove session security.
