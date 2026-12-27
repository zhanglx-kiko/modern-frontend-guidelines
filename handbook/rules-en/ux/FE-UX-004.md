## Requirements

For create pages use the initial default values, and for edit pages use the loaded authoritative record, to establish the comparison baseline for editable fields respectively. Compare only by the equivalence semantics the interface allows. After successful saving, update the baseline with the server-confirmed data. Fields changed again after submission must still be preserved.

Use one shared leave check for cancellation, drawer closing, browser back, in-app navigation, and switching objects. When there are changes that may be lost, state which object's content will be lost and provide paths to continue editing and to explicitly abandon. Choosing to continue editing should stay in place and restore focus. When the save outcome is unconfirmed, separately preserve a check entry.

Register `beforeunload` only when there is genuine risk. It may not fire (mobile is especially unreliable, and without prior user interaction with the page — sticky activation — there may be no prompt at all), and the prompt text is controlled by the browser. Long forms needing recovery should save drafts in advance where allowed, isolated by user and record, with expiry and cleanup policies set. Sensitive values such as passwords must not be saved for recovery convenience.

## Rationale and typical failure consequences

Initial loading also triggers field-change events. Judging dirtiness by touch count makes the user receive a warning on every return, gradually ignoring genuine risk. Unconditionally setting a late save receipt to "clean" loses the next edit.

## Positive example

The following is the in-app leave check for a single note field. The example compares by interface equivalence semantics: after server normalization (such as trim), if the input box still holds the submitted value, the normalized result is written back, avoiding exact comparison immediately judging it dirty. Only one save is allowed.

```js
// This fragment assumes the page provides note (the input), original (the loaded
// authoritative record), and saveNote (the save request; on failure it throws and
// the caller shows the error). Only one save at a time, as noted above.
let confirmed = original.note;
let saving = false;
function shouldBlockLeave() {
  return saving || note.value !== confirmed;
}
function afterSave(submitted, accepted) {
  confirmed = accepted.note;
  // When the server applied normalization such as trim and the user has not edited
  // since, write back into the input; a value edited again during saving is not
  // overwritten and still counts as an unsaved change.
  if (note.value === submitted) note.value = accepted.note;
  updateLeaveGuard(shouldBlockLeave());
}
// Registration timing: refresh the guard when editing starts and when saving
// starts and ends — not only after a successful save, or nobody has registered
// beforeunload while the user is editing or a save is in flight.
note.addEventListener('input', () => updateLeaveGuard(shouldBlockLeave()));
async function onSave() {
  if (saving) return;
  saving = true;
  updateLeaveGuard(true); // leaving mid-save risks losing the edit too
  const submitted = note.value;
  try {
    afterSave(submitted, await saveNote(submitted));
  } finally {
    saving = false;
    updateLeaveGuard(shouldBlockLeave()); // Save failed and edits remain: the guard stays registered
  }
}
// Minimal beforeunload pattern: register only when there is a real risk of loss;
// the prompt text is controlled by the browser. Re-adding the same function is
// deduplicated by the browser, so listeners do not stack.
function updateLeaveGuard(block) {
  if (block) {
    window.addEventListener('beforeunload', preventLeave);
  } else {
    window.removeEventListener('beforeunload', preventLeave);
  }
}
function preventLeave(event) {
  event.preventDefault(); // in modern browsers, preventDefault is what triggers the prompt
  event.returnValue = 'unsaved'; // legacy triggering needs a non-empty truthy value; '' does not trigger, and the browser still controls the text
}
```

## Negative example

```js
// The user already made a second edit during saving, yet the first receipt cleared the leave protection.
await save(draft);
dirty = false;
window.onbeforeunload = null;
```

## Exceptions and non-applicability

Immediate filtering with no write side effects can usually be closed directly. Editors with confirmed autosave that can be recovered from version history may omit repeated confirmation, but should show save progress and failure state.

## Verification and coverage boundaries

Separately perform: no editing, edit then restore, edit then cancel, edit again during submission, save failure, and account switching. Compare against the actual save records, current input, and leave prompts. On mobile, additionally verify recovery after switching to the background; do not treat a prompt popping up once as the draft having been persisted.
