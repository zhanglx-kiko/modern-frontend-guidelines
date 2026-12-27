## Requirements

When immediate feedback is needed and errors are recoverable, a pending-confirmation intent may be overlaid on the authoritative snapshot. Display the waiting state clearly. On confirmation, adopt the server receipt; on explicit rejection, withdraw only the corresponding operation. When a decisive result is missing, mark the operation as to-be-verified; before verification, do not declare failure on your own or repeat the write.

Operations on the same object may be processed serially. If concurrency is really needed, agree on ordering and conflict handling, and reapply still-valid intents on top of the new confirmed snapshot: the minimal decision rule is that an intent may be reapplied when its target field has not been changed by the new confirmed value and the intent is still based on the current confirmed version; if the target field has already been changed by someone else or the version has advanced, stop and let the user confirm, and do not replay automatically. The full-list backup from an earlier request must not be used to overwrite the current state.

## Rationale and typical failure consequences

Items A and B are renamed at the same time; B succeeds first and A is then rejected. Restoring the old list also reverts B. When the user refreshes and finds that B has in fact succeeded, they may easily repeat the original operation.

## Positive example

```ts
// Each row has only one pending operation, and the caller has already verified the row identity.
// Fixed premise for confirmedName: it is always the server-confirmed value; the optimistic value exists only in `pending`
type Row = {
  confirmedName: string;
  pending?: { op: string; name: string; unknown: boolean };
};
type Result = { state: 'confirmed'; name: string } | { state: 'denied' | 'unknown' };

// Optimistic display = confirmed value overlaid with the pending intent; the UI reads this derived value, not confirmedName directly
export function displayName(row: Row): string {
  return row.pending ? row.pending.name : row.confirmedName;
}

export function settle(row: Row, op: string, result: Result): Row {
  if (!row.pending || row.pending.op !== op) return row;
  if (result.state === 'confirmed') return { confirmedName: result.name };
  // An explicit rejection rolls back only this operation; the display returns to the confirmed value automatically and other confirmed writes are untouched
  if (result.state === 'denied') return { confirmedName: row.confirmedName };
  return { ...row, pending: { ...row.pending, unknown: true } };
}
```

## Negative example

```ts
function rejectOne<T>(list: { rows: T[] }, beforeAllWrites: T[]) {
  list.rows = beforeAllWrites; // Overwrites another confirmed, successful write
}
```

## Exceptions and non-applicability

Irreversible actions may show only a processing state. In high-consequence scenarios such as payment and publishing, prefer waiting for an explicit receipt and avoid using an optimistic interface to imply that the business operation is complete.

## Verification and coverage boundaries

Let B succeed first and A be rejected afterwards; B's new name must be retained. Change A to a timeout: it should display as to-be-verified and retain the operation identifier, and the mark should be removed only after verification confirms the outcome.

The example only settles a single-row receipt and does not execute a verification request. This repository has not automatically verified business rollback and cross-object concurrency.
