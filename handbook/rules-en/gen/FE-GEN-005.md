## Requirements

When data required to decide whether deletion, publishing, or deduction is allowed is missing, the corresponding write must be stopped. Distinguish not-yet-loaded, load failure, explicit denial, and an allow decision, and provide a re-fetch entry point for recoverable states. A decision that belongs to another object is stale, full stop; do not fold it into loading or retry. Using `?.`, a loose negation condition, or a non-null assertion to treat the unknown as success is prohibited.

The operation entry point re-checks the current object and state. Permission comes from a validated response matching the current session, and the server must still check the request itself.

## Rationale and typical failure consequences

The page switches from item A to item B, and B's permission has not yet returned. `canDelete !== false` also holds for `undefined`, so a mistakenly allowed operation initiates a request on the wrong object.

## Positive example

```ts
type Access =
  | { state: 'loading'; id: string }
  | { state: 'error'; id: string }
  | { state: 'ready'; id: string; canDelete: boolean };

export function deleteAction(id: string, access: Access) {
  if (access.id !== id) return 'stale'; // That conclusion belongs to another object and is stale: re-fetch; do not report it as loading
  if (access.state === 'error') return 'retry';
  if (access.state === 'loading') return 'loading';
  return access.canDelete ? 'confirm' : 'denied';
}
```

## Negative example

```ts
export function mayDelete(access?: { canDelete?: boolean }) {
  return access?.canDelete !== false;
}
```

## Exceptions and non-applicability

Non-critical display information may be omitted or fall back to a default. For example, a placeholder image may substitute for a missing avatar, provided that identity or permission is not decided on that basis.

## Verification and coverage boundaries

Test in sequence: not yet returned, denial, failure, an allow decision for another object, and an allow decision for the current object. Only the last kind may enter confirmation, and write requests before confirmation are all zero. A decision for another object should prompt a re-fetch, not show as loading or retry.

This repository is not connected to a business permission service; states and request records need manual verification.
