## Requirements

Choose only one current-value owner for the same field. In controlled mode, read the upstream `value` and report change intent. In uncontrolled mode, take `defaultValue` only at initialization or on an explicit reset; do not reset user input every time a new property is received. Different fields may use different modes.

When entering editing, record the object, the base version, and a baseline content snapshot; when adding, create a separate empty draft. Whether there is real divergence is judged by comparing the draft with the baseline snapshot: editing a value and then editing it back to the original counts as no change, so a background refresh should be adopted directly instead of reporting a false conflict from the conservative dirty flag. A background refresh may update a form that has not been modified. If it has been modified, retain the draft and surface the conflict; do not secretly replace the base version with the new version. Before switching records, decide whether to save, stash, or discard.

## Rationale and typical failure consequences

While the user is editing the address of item A, a new version of A arrives in the background. Overwriting directly loses typed characters. Updating only the version while retaining the old draft will, at submission time, bypass the version check that could originally have detected the conflict.

## Positive example

```ts
type Entry = { id: string; version: number; name: string };
// baseName is the baseline snapshot taken when editing started: divergence is judged against it, not against the new version
type Draft = Entry & { dirty: boolean; baseName: string };

export type RefreshOutcome =
  | { readonly kind: 'switch-required'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'stale'; readonly draft: Draft }
  | { readonly kind: 'version-conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'adopted'; readonly draft: Draft };

export function onRefresh(draft: Draft, next: Entry): RefreshOutcome {
  // Switching to another record: return an explicit signal and make the caller choose first — save, stash, or discard —
  // and must never silently return the old draft and leave the UI showing the previous record
  if (draft.id !== next.id) return { kind: 'switch-required', draft, next };
  if (next.version < draft.version) return { kind: 'stale', draft };
  if (next.version === draft.version) {
    // Same version but content differs from the baseline: the server data contradicts itself; signal it explicitly instead of swallowing it
    return next.name === draft.baseName
      ? { kind: 'stale', draft }
      : { kind: 'version-conflict', draft, next };
  }
  // Real divergence = draft content differs from the baseline snapshot; after editing back to the original, dirty is still true but there is no divergence, so adopt the new version.
  // No conflict either when the new server content matches the draft
  const diverged = draft.name !== draft.baseName;
  if (diverged && draft.name !== next.name) return { kind: 'conflict', draft, next };
  return { kind: 'adopted', draft: { ...next, dirty: false, baseName: next.name } };
}

// Example conflict-resolution action: keep the draft content, advance the base to the new version, and still submit with the new version for optimistic-lock checking.
// Mismatched arguments (wrong record, or version not advanced) are a programming error: throw explicitly instead of advancing the draft base to someone else's version
export function keepDraftOnConflict(draft: Draft, next: Entry): Draft {
  if (draft.id !== next.id || next.version <= draft.version) {
    throw new Error(
      `冲突解决参数不匹配: draft=${draft.id}@${draft.version} next=${next.id}@${next.version}`
    );
  }
  return { ...draft, version: next.version, baseName: next.name, dirty: draft.name !== next.name };
}
```

The error reports mismatched conflict-resolution arguments and includes the draft and incoming IDs and versions.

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

This example handles only one refresh notification: the conflict state is included in the return type (kind is conflict and carries the new version), and the caller retains this result until the user explicitly chooses to keep the draft or adopt the new version; dirty is a conservative flag, and whether a conflict is reported is governed by comparing the draft with the baseline snapshot `baseName`. The caller must handle every returned `kind` exhaustively: on `switch-required`, first decide to save / stash / discard instead of taking only the `draft` field and continuing to show the old record; `version-conflict` means the same version carries different content (a server-data inconsistency) and must be reported as a diagnostic, not silently adopted or dropped. The version-conflict mechanism is a Lingxiao-edition engineering convention; the React source supports only the controlled/uncontrolled distinction. This repository has not automatically verified the business form lifecycle.
