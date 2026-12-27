## Requirements

The Node side of this rule covers only BFF/server-route code shipped with the front end and its log surface; log governance inside a pure back-end service is out of scope here and governed by back-end standards.

1. **Mandatory redaction in front-end logs, error reporting, and diagnostic output**:
   - Browser console logs, global exception-monitoring telemetry, network-interceptor diagnostic logs, and test export artifacts **must never output or report `Authorization`, `Cookie`, `Set-Cookie`, `Proxy-Authorization`, private API Keys, passwords, one-time token plaintext, or full URL query strings containing credentials**;
   - Diagnostic output keeps only redacted field names, source locations, or status-code summaries (for example, replacing sensitive request headers with `'[REDACTED]'` in every case). If you really need the header shape for debugging, use an allowlist: only explicitly allowed header names keep their values, everything else becomes `[REDACTED]` — a blocklist sooner or later misses credential headers nobody listed, like `x-api-key` or `x-auth-token`. Split by surface: on the browser surface, `Cookie`/`Set-Cookie` are already forbidden read/write headers, so redaction focuses on `Authorization`, API Keys, and credential-bearing URLs; on the server/BFF log surface, `Cookie`, `Set-Cookie`, and upstream credentials must also be redacted, and server logs must not be forwarded as-is to client telemetry.

**Failure evidence also has data boundaries.** For form failures, record only allowed error codes, field names, and publicly shareable trace identifiers. Directly copying request bodies, signed download addresses, whole exceptions, or preview screenshots may carry input content into tickets and persistent logs.

## Rationale and typical failure consequences

When wrapping request error reporting, serializing the whole `Request` / `headers` object directly to a third-party monitoring platform lands large numbers of online users' `Authorization` Bearer tokens and `Cookie`s in plaintext in the log system; log access is usually far broader than production database access, so one log leak equals a bulk credential leak, remediable afterwards only by rotation.

## Positive example

```ts
// Record only allowed actions and status codes; do not copy request headers, raw errors, or response bodies.
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}

// When you need the header structure for debugging, use an allowlist: only
// explicitly allowed headers keep their values, everything else is [REDACTED].
// A blocklist sooner or later misses credential headers like x-api-key or
// x-auth-token that nobody thought to list; an allowlist cannot.
const ALLOWED_HEADERS = new Set(['content-type', 'accept', 'cache-control']);
export function redactedHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, name) => {
    out[name] = ALLOWED_HEADERS.has(name.toLowerCase()) ? value : '[REDACTED]';
  });
  return out;
}
```

## Negative example

```ts
export function reportOutboundFailure(requestHeaders: Headers): void {
  // Violation: printing raw request headers containing Authorization / Cookie
  // directly to the console or a remote error log
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));
}
```

## Exceptions and non-applicability

- No business exemptions are allowed for prohibiting authentication credential plaintext in front-end logs and telemetry; if any real credential ever mistakenly entered a log, telemetry, or public document, remove it immediately and rotate the secret.
- Recording only error codes, field names, and publicly shareable trace identifiers is not an exemption but the normal form this rule requires.

## Verification and coverage boundaries

Fill query parameters and forms with recognizable fictitious markers and make the request fail. Check the console, telemetry payloads, and exported error reports; the markers should not appear in unauthorized places. Test samples must not come from real users.

- **Manual-review boundary (`manual-only`)**: log redaction cannot be checked by a static checker, and this repository has no built-in secret scanner for arbitrary business repositories.
- **Acceptance checks (recommended)**: business repositories should include client log-redaction unit tests and CI secret scanning in pre-delivery checks.
