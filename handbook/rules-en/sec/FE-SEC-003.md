## Requirements

Prefer passing a destination identifier, mapped by the receiver to a fixed route. When a URL must be accepted, check it against every item in the following checklist; if any item fails, return to a safe same-site entry (do not pass it through, do not put it in history, do not keep forwarding it). Comparing only a domain fragment, path prefix, or protocol is prohibited:

1. **Register the allowlist first**: protocol (same-site relative paths, or registered `https:`), full origin (scheme+host+port, including the punycode form of IDNs), path templates, allowed parameter names and value domains, and fragment policy are each registered; fragments are rejected/dropped by default, and any exception must register its exact shape (such as an allowed in-page anchor pattern like `#section`) and must not carry a nested redirect target; unregistered origins, paths, or parameters are rejected.
2. **Parse and reconstruct**: after parsing with a trusted base via `new URL(input, trustedBase)`, reconstruct the destination taking only the validated `pathname` and allowed parameters: the reconstructed origin comes from the registered allowlist entry (the current origin for same-site, the registered `https:` origin for cross-origin), never from the input itself. Never assign the raw string directly to `location`/`href`. Reject when parameters repeat, are missing, or have multiple values contrary to the contract.
3. **Reject all bypass forms**: protocol-relative addresses (`//host/...`), backslashes (`\\host`, a single backslash inside the path), leading/embedded control characters and whitespace, `userinfo` (`https://expected@evil/`), non-default or unregistered ports, IDN/homograph hosts inconsistent with the registered origin, double encoding (such as `%252f`) and encoding traversal (`%2e%2e%2f`), unregistered protocols such as `javascript:`/`data:`, nested redirects that embed the return address in a parameter again (`returnTo` containing another `returnTo`/`next`/`url`), and intermediate forwarding pages not in the allowlist (same-origin paths that keep forwarding are likewise rejected).
4. **Authorization and forwarding**: after login completes, re-authorize the target resource under the new identity; carry only necessary business identifiers, and never keep forwarding credentials, the full address of the previous query, or arbitrary nested redirects. On rejection, record only the rejection category; do not write the full target address to logs (see FE-SEC-009).

Handle open internet bookmarks separately from login return: a bookmark is an off-site address the user chose themselves and explicitly confirmed; bookmark logic must not be borrowed to allow login return parameters through.

## Rationale and typical failure consequences

An off-site address can also use HTTPS. A same-origin return can also land on an intermediate page that keeps forwarding, or take the user back to the previous account's details.

## Positive example

```js
const destinations = new Map([
  ['orders', '/orders'],
  ['profile', '/account']
]);
/** @param {URLSearchParams} query @returns {string} Returns only a registered same-site path */
function returnPath(query) {
  const keys = query.getAll('returnTo');
  const key = keys.length === 1 ? keys[0] : undefined;
  return (key !== undefined && destinations.get(key)) || '/';
}
```

## Negative example

```js
function returnPath(query) {
  const target = query.get('returnTo');
  return target?.startsWith('https:') ? target : '/';
}
```

## Exceptions and non-applicability

Open internet bookmarks allow users to choose off-site addresses themselves; they must be stated separately from login return, show the destination explicitly, and be explicitly confirmed by the user, and bookmark logic must not be borrowed to allow return parameters through. Identity-protocol callback URIs match the registered contract exactly and cannot borrow generic bookmark logic.

## Verification and coverage boundaries

Compare valid keys, duplicate keys, unregistered keys, and valid keys whose identity has changed, and retest each bypass sample from the rule checklist (protocol-relative, backslash, control characters, userinfo, non-default port, double encoding, encoding traversal, unregistered protocol, nested redirect parameters, intermediate forwarding page). Record the final path and rejection category; rejected targets must not enter history or keep forwarding, and restricted details are still rejected by the server.

This repository has no business route allowlist; verify on the project's callback chain.
