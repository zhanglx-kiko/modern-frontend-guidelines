## Requirements

The file picker's `accept`, extensions, declared types, and size hints are only for early feedback. The server validates item by item against the following checklist; failing any item means isolation/rejection, and "transferred" must not be displayed as "safe to view":

- **Actual format**: determine the real type from magic bytes and parsing/decoding results (for example, images must decode and documents must open in a controlled parser); mismatch with the extension/declared type means rejection. Validate upload permission, single-file and total size, and file count.
- **Decompression and malicious content**: for archives, limit entry count, total decompressed size, and compression ratio (against decompression bombs), and reject entry paths with `../` or absolute paths; scan for malicious files by risk, and isolate files that fail or await scanning so they cannot be previewed or downloaded.
- **Storage**: filenames are display metadata only (clean path separators and control characters against path traversal); store on disk with random storage keys outside the Web root, never building paths or URLs from user filenames.

Reading originals, thumbnails, and previews each requires checking principal, tenant, version, and authorization, with check results bound to the specific version's bytes. Responses and presentation must satisfy:

- **Response headers**: `Content-Type` is determined by the server from validation results, with `X-Content-Type-Options: nosniff`; original and active-content downloads carry `Content-Disposition: attachment` (filename encoded and cleaned); preview document responses carry a CSP sandbox, and the two forms are not equivalent — choose by what the preview contains: `Content-Security-Policy: sandbox` adds sandbox restrictions only and does not limit subresource loading; `default-src 'none'; sandbox` additionally blocks every subresource and suits converted previews that need none (a preview containing images or styles would be emptied by it, so do not apply it blindly). Untrusted content must not be presented inline as `text/html` on the application origin.
- **Sandboxing**: for active content such as HTML and SVG, prefer static results after trusted conversion; when embedded preview is truly needed, use an isolated origin (independent domain/subdomain, carrying no application Cookies and not same-origin with the application) plus `<iframe sandbox>`: grant `allow-scripts` alone when scripts truly need to run, but never together with `allow-same-origin` (same-origin content holding both can remove its own sandbox), reviewing and recording each grant. Never write raw files into a same-origin page (`innerHTML`/`document.write`, etc.; see FE-SEC-001).
- **Short-lived access URLs**: bind principal, tenant, file version, and a single purpose, with short validity, revocability, and invalidation on authorization revocation; long-lived shareable URLs are prohibited, and full URLs must not be recorded in logs/telemetry (see FE-SEC-009). Local-preview object URLs are reclaimed when the last consumer releases them (see FE-PERF-003).

## Rationale and typical failure consequences

After an attachment is replaced, old check results may be applied to new bytes. Even if the detail API rejects access, an unauthenticated preview URL may keep exposing the file.

## Positive example

```text
Attachment D version 3 → pending inspection (quarantined storage); show progress only
Version 3 passes → authorized users get that version's static preview: server sets Content-Type + nosniff + CSP sandbox
Original download → re-authorize + Content-Disposition: attachment; the short-lived URL is bound to principal/version/purpose and revocable
Replaced by version 4 → back to pending inspection; a late version-3 result does not unlock the preview, and old short-lived URLs are invalidated
```

## Negative example

```text
File picker allows images only → a completed upload is treated as proof the file is trusted
Reusing a filename that matched the previous check → embedding the original directly in the app page
```

## Exceptions and non-applicability

Explicitly public static resources may be read under a public cache policy. Public distribution still constrains the publishing principal and the execution environment for active content.

## Verification and coverage boundaries

Use harmless samples covering type mismatch (magic bytes inconsistent with the declaration), over-limit, archive entry traversal, replacement during checking, and authorization revocation. Check response headers (Content-Type/nosniff/Content-Disposition/CSP sandbox) and sandbox form separately for originals, thumbnails, and previews, and after closing the panel confirm late results are no longer received and object URLs are reclaimed.

Storage and authorization services must cooperate; front-end resource-reclamation tests can only prove local behavior.
