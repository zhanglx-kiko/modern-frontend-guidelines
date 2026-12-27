## Requirements

In the request adapter layer, list each field's wire name, type, unit, precision, nullability, and read/write direction. Walk through "read → change one item → submit → read back" against a real service sample; do not check only against the TypeScript interface.

- Keep identifiers at their contract value, including leading zeros and case. For IDs beyond the safe-integer range, agree with the server on a lossless representation such as text; never convert an already-rounded number to a string as a remedy.
- Money needs a clear currency and decimal places, with display format kept separate from the submitted value. When using integer minor units, first confirm the range is safe. Dates must distinguish calendar days, instants with offsets, and business time zones.
- For partial updates, the contract must say how missing fields, `null`, empty string, `0`, and `false` differ (the semantics of missing vs. `null` are governed by the API contract itself; for PATCH background, RFC 5789 and JSON Merge Patch RFC 7396 may be consulted, but they do not replace the contract). A new enum value may be shown as "status not yet recognized", but approval actions depending on that status stay closed until the semantics are confirmed.

## Rationale and typical failure consequences

Two adjacent order numbers collapsing into the same number can submit A's refund to B. Filling unmodified fields with empty strings deletes the contact when only the note was meant to change.

## Positive example

This API interprets an omitted note as keep the original value, `null` as clear, and an empty string as a value to save. The record identifier is given directly as text by the API.

```ts
type NoteEdit = { kind: 'keep' } | { kind: 'clear' } | { kind: 'replace'; text: string };
function toPatch(id: string, note: NoteEdit) {
  if (note.kind === 'keep') return { id };
  return { id, note: note.kind === 'clear' ? null : note.text };
}

// Submit money as integer minor units (cents), kept separate from display formatting; zero is a real value — no || fallback
function toAmountPatch(id: string, amountCents: number) {
  if (!Number.isSafeInteger(amountCents)) throw new Error('金额超出安全整数范围');
  return { id, amountCents };
}

// An unknown enum value is shown as unrecognized only; anything that depends on that status stays disabled
const KNOWN_STATES = new Set(['open', 'paid', 'closed']);
function canApprove(state: string): boolean {
  return KNOWN_STATES.has(state) && state === 'open';
}
```

金额超出安全整数范围 means “The amount exceeds the safe integer range.”

## Negative example

```js
const id = String(JSON.parse('{"id":9007199254740993}').id);
// After binary double-precision parsing this yields "9007199254740992".
const patch = { id, note: draft.note || '', amount: draft.amount || previous.amount };
const canApprove = state !== 'closed'; // an unrecognized new status slips through too
```

## Exceptions and non-applicability

Integers with a complete range guarantee need not all be changed to strings. With a dedicated codec, still keep the API documentation, client, gateway, test fixtures, and log-redaction policy consistent.

## Verification and coverage boundaries

Use the two identifiers `"0007"` and `"9007199254740993"`. Change the amount to zero, keep and clear the note separately, then inject an unknown status. Compare the raw request text with the read-back values and confirm approval stayed unavailable for the unknown status. A generic schema cannot infer these business intentions.
