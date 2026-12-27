## Requirements

1. **Hold the new-window external-link boundary**:
   - Modern HTML links' `_blank` usually already has implicit `noopener` behavior. To make the policy explicit for older hosts and control referrer passing, this handbook adopts a stricter explicit convention.
   - All `<a>` links using `target="_blank"` to open external sites should explicitly declare `rel="noopener noreferrer"`;
   - When opening an external address with `window.open(url, '_blank', 'noopener,noreferrer')`, likewise pass `noopener,noreferrer` explicitly, both preventing the external site from manipulating the source page through `window.opener` in older host environments and avoiding leaking potentially sensitive information in the current page path or query parameters through `Referer`. Note that with `noopener`, `window.open` returns `null` and the caller cannot get the new window handle; do not judge opening failure from this or write further `opener` collaboration logic.

## Rationale and typical failure consequences

An external-site link that omits `rel="noopener noreferrer"` can leak business context possibly attached to the source page URL through `Referer`, or cause reverse tabnabbing in old embedded WebViews: the external site navigates the source page to a look-alike login page through `window.opener`, and the user returning to the original tab can hardly notice.

## Positive example

```html
<!-- Links that open external sites in a new window state rel="noopener noreferrer" explicitly -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

查看外部安全文档 means “View external security documentation.”

```ts
// window.open likewise passes its features argument explicitly; with noopener
// it returns null, and that must not be treated as failure
export function openExternalReference(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
```

## Negative example

```html
<!-- Violation: an external link opens a new window without stating rel="noopener noreferrer" explicitly -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

打开外部合作页面 means “Open the partner page.”

## Exceptions and non-applicability

- Only in same-site popup scenarios that explicitly need `window.opener` bidirectional communication with strict same-origin `origin` validation may `noopener` be exempted after security review; no cross-site external link should omit `rel="noopener noreferrer"`.
- Same-origin in-site links opening in a new window do not require `noreferrer`, but declaring it explicitly is harmless and a uniform form is easier to review.

## Verification and coverage boundaries

- **Static check slice (`static`, `partial`, `warn`)**: a literal `target="_blank"` missing `noopener`/`noreferrer` (each missing part reported separately) is flagged at `warn` by the local rule `lingxiao/no-blank-without-rel`, and Vue templates are checked by `vue/no-template-target-blank` (also `warn`), with paired fixtures in `fixtures/lint/`; elements with `{...spread}` and dynamic `rel` values pass. `warn` does not block CI, matching this rule's Recommended level; hits are confirmed in review.
- **Manual-review boundary (`manual`)**: `window.open` feature strings, dynamically assembled `rel` values, and `origin` validation for same-origin collaboration exemptions cannot be checked and need review.
