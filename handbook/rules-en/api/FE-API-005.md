## Requirements

On a `401`, first decide from the authentication challenge and the business contract whether renewal is allowed. When it is, concurrent failures in the same session share one in-flight refresh, the refresh gets a deadline, and the refresh endpoint itself must not enter the same retry flow. On failure, end all waiting and send the user to sign in from one place. After a successful renewal, replay, with a bounded retry, only requests that still belong to the original session, are allowed by the contract, and have not yet been replayed.

A `403` means the server understood but refuses to comply. Give a workable way back or a confirmed request-access entry point; do not keep retrying with the same credentials. Exception: when the contract explicitly marks cases such as an expired CSRF token or step-up re-authentication, follow the contract's re-authentication/token-refresh flow instead of treating it as a final refusal; without an explicit marker, do not guess. When switching account, role scope, or tenant, immediately revoke the old session's display and replay eligibility, and re-check the refresh result itself against the session. On sensitive pages, remove content the user is no longer authorized to see, per the security policy.

Do not treat network disconnection, cross-origin blocking, or a `404` that hides a resource's existence all as session expiry. Write operations go to `FE-API-002` to reconcile the outcome; they must not be resent on behalf of the previous user after an account switch.

## Rationale and typical failure consequences

Multiple concurrent refreshes make single-use renewal credentials conflict with each other. The most dangerous case is an old tab queueing a save, then after a sign-in switch the queue keeps writing with someone else's credentials.

## Positive example

The example below only handles the recovery branching. Every sign-in or authorization-scope switch creates a new session object. The caller checks object identity again before the shared refresh completes and before the final submission result.

```ts
// canRenew must be judged jointly from the WWW-Authenticate challenge and the business contract; do not guess from the status code alone
// reauthRequired honors only an explicit contract marker (expired CSRF token, step-up re-authentication); never guess without one
// operation distinguishes reads/writes: writes are not auto-replayed by default; after renewal, reconcile per FE-API-002 before deciding
// replayed bounds every recovery path: failing again after a replay/re-authentication goes to sign-in, not another renewal
function recovery(
  status: number,
  sameSession: boolean,
  canRenew: boolean,
  replayed: boolean,
  operation: 'read' | 'write',
  reauthRequired: boolean
) {
  if (!sameSession) return 'discard';
  if (status === 403) return reauthRequired && !replayed ? 'reauthenticate' : 'denied';
  if (status !== 401) return 'other';
  if (operation === 'write') return canRenew && !replayed ? 'renew-then-reconcile' : 'sign-in';
  return canRenew && !replayed ? 'join-refresh' : 'sign-in';
}
```

## Negative example

```js
if (response.status === 401 || response.status === 403) {
  await refresh(); // A refresh failure also goes through this interceptor
  return send(original); // Write intent, account, and replay count were not checked
}
```

## Exceptions and non-applicability

Unified sign-in redirects or non-renewable sessions can go straight to re-authentication. For legacy APIs expressing expiry with business error codes outside HTTP, the adapter layer maps them per explicit documentation and keeps the original status for troubleshooting.

## Verification and coverage boundaries

Have two read requests return expiry challenges at the same time and verify only one refresh is produced. Then, in turn, make the refresh fail, return `401` again after it returns, and switch identity during refresh. Check there is no infinite waiting, no old data after sign-out, and no cross-user writes. Against a `403` without a re-authentication marker the refresh count is zero; with a contract marker, re-authentication runs once and failure does not loop. Verify in the project's identity environment.
