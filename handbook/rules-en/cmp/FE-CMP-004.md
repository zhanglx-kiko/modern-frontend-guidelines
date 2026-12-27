## Requirements

Choose only one current-value owner for the same field. In controlled mode, read the upstream `value` and report change intent. In uncontrolled mode, adopt `defaultValue` only at initialization or on an explicit reset; do not reset user input every time a new property is received. Different fields may use different modes.

When entering editing, record the object and the base version; when adding, create a separate empty draft. A background refresh may update a form that has not been modified. If it has been modified, retain the draft and prompt about the conflict; do not secretly replace the base version with the new version. Before switching records, decide whether to save, stash, or discard.

## Rationale and typical failure consequences

While the user is editing the address of item A, a new version of A arrives in the background. Overwriting directly loses typed characters. Updating only the version while retaining the old draft will, at submission time, bypass the version check that could originally have detected the conflict.

## Positive example

```ts
type Entry = { id: string; version: number; name: string };
type Draft = Entry & { dirty: boolean };

export type RefreshOutcome =
  | { readonly kind: 'switch-required'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'stale'; readonly draft: Draft }
  | { readonly kind: 'conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'adopted'; readonly draft: Draft };

export function onRefresh(draft: Draft, next: Entry): RefreshOutcome {
  // Switching to another record: return an explicit signal; the caller must first decide to save / stash / discard,
  // and must never silently return the old draft and leave the UI showing the previous record
  if (draft.id !== next.id) return { kind: 'switch-required', draft, next };
  if (next.version <= draft.version) return { kind: 'stale', draft };
  // If the new server version matches the draft, report no conflict; `dirty` is a conservative flag (still true after editing back to the original), so content comparison is the backstop
  if (draft.dirty && draft.name !== next.name) return { kind: 'conflict', draft, next };
  return { kind: 'adopted', draft: { ...next, dirty: false } };
}

// Example conflict-resolution action: keep the draft content, advance the base to the new version, and still submit with the new version for optimistic-lock checking
export function keepDraftOnConflict(draft: Draft, next: Entry): Draft {
  return { ...draft, version: next.version, dirty: draft.name !== next.name };
}
```

## Negative example

```ts
function overwriteDraft(draft: { name: string; dirty: boolean }, refreshedName: string) {
  draft.name = refreshedName;
  draft.dirty = false;
}
```

## Exceptions and non-applicability

A read-only detail view may always follow the authoritative data. The example assumes that versions of the same object increase monotonically; if the service returns only an opaque tag, compare according to the protocol and separately guard against out-of-order reads.

## Verification and coverage boundaries

Edit version 3 of item A and enter a new name, then push version 4. Check that both the name and base version 3 are retained and that a conflict is prompted at the same time. The unmodified control group should display version 4.

This example handles only one refresh notification: the conflict state is included in the return type (kind is conflict and carries the new version), and the caller retains this result until the user explicitly chooses to keep the draft or adopt the new version; dirty is a conservative flag, and whether a conflict is reported is governed by content comparison. The version-conflict mechanism is a Lingxiao-edition engineering convention; the React source supports only the controlled/uncontrolled distinction. This repository has not automatically verified the business form lifecycle.
