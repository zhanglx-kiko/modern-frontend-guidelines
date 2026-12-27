## Requirements

FE-CMP-006 covers the state machine: confirmed data kept apart from pending intent, rejections reverting only their own operation, unknown outcomes checked before anything else. This rule covers the half the user can see — how the interface explains itself when a rollback or a conflict happens. What actually hurts isn't a failed save; it's the value quietly changing back while the user walks away believing their edit stuck, only to find stale data days later.

1. **An optimistic value should look unconfirmed.** Pending values carry a perceptible marker — a small "syncing" note at the end of the row, a subtle visual distinction — and not color alone; screen reader users need the state announced too. The marker isn't decoration. It warns the user up front that this value may still revert, so if it does, it is not a surprise. Once confirmed, the marker goes away; do not leave it up. The "syncing" marker must be perceptible to screen readers (for example in the control's accessible description); a line of small text appearing visually is not an announcement.
2. **Roll back only your own share.** When the server definitively rejects an operation, revert just the fields that operation touched. Anything the user typed meanwhile — in other fields, or even in the same input — is draft, not part of the failed operation, and must not vanish with it (draft ownership is FE-CMP-004). Say what happened in plain words: which item didn't save and why. Announce it with `aria-live`, but don't steal focus; the user may already be typing in the next row. The live region must already exist in the DOM before the announcement (a region inserted on the spot often never speaks); default to `polite` and reserve `assertive` for failures that block the current task (see `FE-A11Y-002` for the general status-message rule). If focus sits in the reverted control, leave it there so they can fix and resubmit.
3. **A conflict is not a failure; it's a decision for the user.** A 409/412 (or equivalent version-conflict response) means someone else changed the same data first. Don't auto-retry over their change — that erases their work without a sound — and don't just drop the user's edit either. Show three things: the value they wanted, the value now on the server, and where feasible the value they started from. Then offer real choices: keep mine (resubmit against the new server version), take theirs (discard my edit), or pick field by field when several fields are involved. Until they choose, their edit survives as a draft; closing the dialog is not the same as abandoning it: focus moves into the dialog when it opens and returns to the trigger when it closes (see `FE-A11Y-001` for dialog focus), and after closing, a persistent entry point (such as an "unresolved conflict" marker or button at the end of the row) must let the user re-enter the choice — a conflict state with nowhere to click is a dead end. Ideally the conflict response carries the current server value and new version; if the contract doesn't, refetch before presenting, keeping the draft intact while you do.
4. **Queue or serialize optimistic operations on the same object.** Two quick edits to the same field mean the second one's baseline version is already unreliable while the first is unconfirmed. The simple approach: one pending operation per object, later edits accumulate as draft. If concurrency is truly needed, every submission carries its baseline version and conflicts surface per point 3. When a newly created item's temporary ID is replaced by the real one, queued operations referencing the temporary ID must be repointed, not sent to an ID that doesn't exist.
5. **Never dress an unknown outcome up as a rollback.** Timeouts and dropped connections haven't produced a verdict; per FE-CMP-006 they stay marked as awaiting verification, and the wording is "confirming the result", not "save failed, reverted". Revert first and discover later that it actually saved, and the user edits again — manufacturing the very conflict you were trying to avoid.

## Rationale and typical failure consequences

Whole-list snapshot rollback is the classic accident: one person's rename is rejected, the UI restores the entire pre-edit list, and a colleague's just-confirmed rename reverts with it — until a refresh brings it back and both people start distrusting the system. Automatic last-write-wins on conflict is quieter and worse: two people edit the same title, one submission lands a second later, the other's change disappears without a trace and nobody can reconstruct what happened. Then there's rollback that clears the input: a long description, rejected on save, old value restored and draft gone, retyped from memory.

## Positive example

Conflict adjudication for a single field — confirmed, pending, and conflict kept as separate states with the draft and operation ID inside the state, the choice itself a pure function, the UI only presenting it, and the submit intent made explicit in the return type:

```ts
// draft is what the user has currently typed in the input, held apart from mine (the submitted optimistic value):
// the input is controlled by draft, new typing while waiting writes draft rather than mine, so rolling mine back leaves the draft intact.
// op is the operation ID (same convention as FE-CMP-006): late receipts/conflicts are checked against it first and never applied to the current operation
type FieldState =
  | { kind: 'confirmed'; value: string; version: number; draft: string }
  | { kind: 'pending'; op: string; confirmed: string; version: number; mine: string; draft: string }
  | {
      kind: 'conflict';
      op: string;
      base: string; // the value I started from
      mine: string; // the value I wanted; kept until the user chooses
      theirs: string; // the value now on the server
      serverVersion: number;
      draft: string;
    };

export const inputValue = (state: FieldState): string => state.draft;
export const editDraft = (state: FieldState, draft: string): FieldState => ({ ...state, draft });

// Transitions return a discriminated outcome: mismatched signals are explicitly marked ignored for diagnosis, not silently swallowed
export type Transition =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'ignored';
      readonly state: FieldState;
      readonly reason: 'op-mismatch' | 'stale-version';
    };

// On 409/412: check the op and that the version advanced first, then enter the conflict state and wait for the user to choose
export function onConflict(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string,
  server: { value: string; version: number }
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  // An out-of-order stale conflict (version not advanced) must not create a lower-version conflict state, or take-theirs would roll the version back
  if (server.version <= state.version) return { kind: 'ignored', state, reason: 'stale-version' };
  // They changed it to the same value as mine: there is no conflict; confirm directly and keep the draft
  if (server.value === state.mine) {
    return {
      kind: 'applied',
      state: { kind: 'confirmed', value: state.mine, version: server.version, draft: state.draft }
    };
  }
  return {
    kind: 'applied',
    state: {
      kind: 'conflict',
      op: state.op,
      base: state.confirmed,
      mine: state.mine,
      theirs: server.value,
      serverVersion: server.version,
      draft: state.draft
    }
  };
}

// keep-mine returns an outcome carrying the submit intent: the caller must actually send the request against serverVersion under the new op;
// a further rejection goes through onRejected(newOp) and a further conflict through onConflict(newOp), so it never sticks at "syncing" forever
export type ResolveOutcome =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'submit';
      readonly state: FieldState;
      readonly request: {
        readonly op: string;
        readonly value: string;
        readonly baseVersion: number;
      };
    };

export function resolveConflict(
  state: Extract<FieldState, { kind: 'conflict' }>,
  choice: 'keep-mine' | 'take-theirs',
  nextOp: string
): ResolveOutcome {
  if (choice === 'take-theirs') {
    // Taking theirs: if the draft still sits on my submitted value, reset it to
    // theirs; a draft that has since diverged from mine is new typing — keep it
    return {
      kind: 'applied',
      state: {
        kind: 'confirmed',
        value: state.theirs,
        version: state.serverVersion,
        draft: state.draft === state.mine ? state.theirs : state.draft
      }
    };
  }
  const pending: FieldState = {
    kind: 'pending',
    op: nextOp,
    confirmed: state.theirs,
    version: state.serverVersion,
    mine: state.mine,
    draft: state.draft
  };
  return {
    kind: 'submit',
    state: pending,
    request: { op: nextOp, value: state.mine, baseVersion: state.serverVersion }
  };
}

// Definite rejection: revert to the confirmed value only; draft is kept as-is, so new typing does not vanish with it
export function onRejected(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  return {
    kind: 'applied',
    state: { kind: 'confirmed', value: state.confirmed, version: state.version, draft: state.draft }
  };
}
```

On the UI side: the input is controlled by the state's `draft` (`inputValue`) while the row's optimistic display reads `mine` — keeping the two apart is what stops rollback from swallowing text typed while waiting; `pending` shows a "syncing" note that also enters the control's accessible description; `conflict` asks, in words like "A colleague changed the title to 'New proposal'. Yours says 'Final proposal'. Which one should stay?", and after the dialog closes an "unresolved conflict" entry point remains to reopen it; rollback announces via a pre-existing `aria-live="polite"` region that the title didn't save, the old value is back, and the typed text is still there, without stealing focus.

## Negative example

```ts
// Auto-retrying over a conflict: the other person's change is silently erased. The first submit carries the baseline ETag; after a 409,
// refetching the fresh ETag and resending as-is declares "I win"
async function saveWithForce(id: string, title: string, baseEtag: string) {
  const put = (etag: string) =>
    fetch(`/api/docs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'If-Match': etag },
      body: JSON.stringify({ title })
    });
  const res = await put(baseEtag);
  if (res.status === 409) {
    const latest = await fetch(`/api/docs/${id}`);
    const latestEtag = latest.headers.get('ETag'); // ETag lives in the response header, not in the JSON
    if (latestEtag) await put(latestEtag);
  }
}
```

```ts
// Whole-list snapshot rollback: undoes other people's confirmed edits and wipes the user's draft on the way out
function onSaveError(
  state: { rows: unknown[]; snapshotBeforeEdit: unknown[]; draftInput: { value: string } },
  showToast: (message: string) => void
) {
  state.rows = state.snapshotBeforeEdit;
  state.draftInput.value = '';
  showToast('保存失败'); // kept verbatim: "Save failed"
}
```

## Exceptions and non-applicability

Likes, favorites, read markers — low-stakes, reversible, single-field toggles — can revert automatically with a short notice; no choice dialog needed. Fields that merge safely by contract (tag set additions and removals, disjoint fields edited independently) may merge automatically, as long as the result stays visible and traceable. Editors already converging in real time via CRDT-style mechanisms don't get this rule's choice UI stacked on top. High-stakes operations like payment or publishing shouldn't be optimistic in the first place (FE-CMP-006).

## Verification and coverage boundaries

Edit the same record from two accounts: the second save should meet a conflict choice, and both "keep mine" and "take theirs" should land with the right value and version; "keep mine" must actually send a submission against the new baseline version, and a second conflict must return to the choice instead of sticking at "syncing". Reject an optimistic save and confirm text typed while waiting, plus focus, survive. Walk the rollback and conflict prompts with keyboard and screen reader only — focus into the dialog and back, reopening from the persistent entry point after closing, and the live-region announcement — and confirm they make sense without relying on color.

Conflict presentation and input-preserving rollback are not automatically verified in this repository; two-account concurrency and screen reader experience need testing in the target application. Whether conflict responses carry the current value and version depends on the project contract.
