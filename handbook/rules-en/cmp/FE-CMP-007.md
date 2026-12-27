## Requirements

FE-CMP-006 covers the state machine: confirmed data kept apart from pending intent, rejections reverting only their own operation, unknown outcomes checked before anything else. This rule covers the half the user can see — how the interface explains itself when a rollback or a conflict happens. What actually hurts isn't a failed save; it's the value quietly changing back while the user walks away believing their edit stuck, only to find stale data days later.

1. **An optimistic value should look unconfirmed.** Pending values carry a perceptible marker — a small "syncing" note at the end of the row, a subtle visual distinction — and not color alone; screen reader users need the state announced too. The marker isn't decoration. It warns the user up front that this value may still revert, so if it does, it isn't an ambush. Once confirmed, the marker goes away; do not leave it up.
2. **Roll back only your own share.** When the server definitively rejects an operation, revert just the fields that operation touched. Anything the user typed meanwhile — in other fields, or even in the same input — is draft, not part of the failed operation, and must not vanish with it (draft ownership is FE-CMP-004). Say what happened in plain words: which item didn't save and why. Announce it with `aria-live`, but don't steal focus; the user may already be typing in the next row. If focus sits in the reverted control, leave it there so they can fix and resubmit.
3. **A conflict is not a failure; it's a decision for the user.** A 409/412 (or equivalent version-conflict response) means someone else changed the same data first. Don't auto-retry over their change — that erases their work without a sound — and don't just drop the user's edit either. Show three things: the value they wanted, the value now on the server, and where feasible the value they started from. Then offer real choices: keep mine (resubmit against the new server version), take theirs (discard my edit), or pick field by field when several fields are involved. Until they choose, their edit survives as a draft; closing the dialog is not the same as abandoning it. Ideally the conflict response carries the current server value and new version; if the contract doesn't, refetch before presenting, keeping the draft intact while you do.
4. **Queue or serialize optimistic operations on the same object.** Two quick edits to the same field mean the second one's baseline version is already unreliable while the first is unconfirmed. The simple approach: one pending operation per object, later edits accumulate as draft. If concurrency is truly needed, every submission carries its baseline version and conflicts surface per point 3. When a newly created item's temporary ID is replaced by the real one, queued operations referencing the temporary ID must be repointed, not sent to an ID that doesn't exist.
5. **Never dress an unknown outcome up as a rollback.** Timeouts and dropped connections haven't produced a verdict; per FE-CMP-006 they stay marked as being verified, and the wording is "confirming the result", not "save failed, reverted". Revert first and discover later that it actually saved, and the user edits again — manufacturing the very conflict you were trying to avoid.

## Rationale and typical failure consequences

Whole-list snapshot rollback is the classic accident: one person's rename is rejected, the UI restores the entire pre-edit list, and a colleague's just-confirmed rename reverts with it — until a refresh brings it back and both people start distrusting the system. Automatic last-write-wins on conflict is quieter and worse: two people edit the same title, one submission lands a second later, the other's change disappears without a trace and nobody can reconstruct what happened. Then there's rollback that clears the input: a long description, rejected on save, old value restored and draft gone, retyped from memory.

## Positive example

Conflict adjudication for a single field — confirmed, pending, and conflict kept as separate states, the choice itself a pure function, the UI only presenting it:

```ts
type FieldState =
  | { kind: 'confirmed'; value: string; version: number }
  | { kind: 'pending'; confirmed: string; version: number; mine: string }
  | {
      kind: 'conflict';
      base: string; // the value I started from
      mine: string; // the value I wanted; kept until the user chooses
      theirs: string; // the value now on the server
      serverVersion: number;
    };

// On 409/412: don't overwrite, don't discard — become a conflict and ask.
export function onConflict(
  state: Extract<FieldState, { kind: 'pending' }>,
  server: { value: string; version: number }
): FieldState {
  return {
    kind: 'conflict',
    base: state.confirmed,
    mine: state.mine,
    theirs: server.value,
    serverVersion: server.version
  };
}

export function resolveConflict(
  state: Extract<FieldState, { kind: 'conflict' }>,
  choice: 'keep-mine' | 'take-theirs'
): FieldState {
  if (choice === 'take-theirs') {
    return { kind: 'confirmed', value: state.theirs, version: state.serverVersion };
  }
  // Keep mine: re-enter pending against the new server version. The resubmit
  // carries serverVersion, so another intervening edit conflicts again
  // instead of being silently overwritten.
  return {
    kind: 'pending',
    confirmed: state.theirs,
    version: state.serverVersion,
    mine: state.mine
  };
}

// Definite rejection: revert to the confirmed value only. Draft text the
// user typed while waiting is held separately by the caller (FE-CMP-004)
// and is not cleared here.
export function onRejected(state: Extract<FieldState, { kind: 'pending' }>): FieldState {
  return { kind: 'confirmed', value: state.confirmed, version: state.version };
}
```

On the UI side: `pending` shows a "syncing" note; `conflict` asks, in words like "A colleague changed the title to 'New proposal'. Yours says 'Final proposal'. Which one should stay?"; rollback announces via `aria-live` that the title didn't save, the old value is back, and the typed text is still there.

## Negative example

```ts
// Auto-retrying over a conflict: the other person's change is silently erased.
async function saveWithForce(id: string, title: string) {
  const res = await fetch(`/api/docs/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ title })
  });
  if (res.status === 409) {
    // Fetch the fresh version and resend as-is: declaring "I win".
    const latest = await (await fetch(`/api/docs/${id}`)).json();
    await fetch(`/api/docs/${id}`, {
      method: 'PUT',
      headers: { 'If-Match': latest.etag },
      body: JSON.stringify({ title })
    });
  }
}
```

```ts
// Whole-list snapshot rollback: undoes other people's confirmed edits
// and wipes the user's draft on the way out.
function onSaveError() {
  rows = snapshotBeforeEdit;
  draftInput.value = '';
  showToast('Save failed');
}
```

## Exceptions and non-applicability

Likes, favorites, read markers — low-stakes, reversible, single-field toggles — can revert automatically with a short notice; no choice dialog needed. Fields that merge safely by contract (tag set additions and removals, disjoint fields edited independently) may merge automatically, as long as the result stays visible and traceable. Editors already converging in real time via CRDT-style mechanisms don't get this rule's choice UI stacked on top. High-stakes operations like payment or publishing shouldn't be optimistic in the first place (FE-CMP-006).

## Verification and coverage boundaries

Edit the same record from two accounts: the second save should meet a conflict choice, and both "keep mine" and "take theirs" should land with the right value and version. Reject an optimistic save and confirm text typed while waiting, plus focus, survive. Walk the rollback and conflict prompts with keyboard and screen reader only, and confirm they make sense without relying on color.

Conflict presentation and input-preserving rollback are not automatically verified in this repository; two-account concurrency and screen reader experience need testing in the target application. Whether conflict responses carry the current value and version depends on the project contract.
