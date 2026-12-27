## Requirements

First agree what a missing key, `null`, and `""` each mean in the request body. Construct the update object from explicit intent, instead of scattering whole-form default values into the request. Using `Partial` to describe all optional fields cannot automatically restrict which fields may be modified.

When explicit assignment of `undefined` to an optional property must be rejected, enable `exactOptionalPropertyTypes` and check whether the type explicitly includes it. This repository's root configuration, fixture configuration, framework examples, and the downstream base `downstream/tsconfig.base.json` all enable this option — the handbook's recommended posture is to enable it with that base; the construction function below does not depend on the switch and holds with it on.

## Rationale and typical failure consequences

Keeping the original value, restoring the template, actively clearing, and entering new content are four operations. `value || null` sends an empty string as restore-template, and in a whole-record update may also overwrite fields the user never edited.

## Positive example

```ts
type Edit = { kind: 'keep' } | { kind: 'inherit' } | { kind: 'set'; value: string };
type Patch = { note?: string | null };

export function notePatch(edit: Edit): Patch {
  switch (edit.kind) {
    case 'keep':
      return {};
    case 'inherit':
      return { note: null };
    case 'set':
      return { note: edit.value }; // An empty string means: show no note
    default:
      return assertNever(edit); // Consistent with FE-TS-002's exhaustiveness rule: an invalid kind must not silently return undefined
  }
}

function assertNever(value: never): never {
  throw new Error(`未知的编辑意图: ${JSON.stringify(value)}`);
}
```

The error names the unknown edit intent and includes its serialized value.

## Negative example

```ts
export function notePatch(value?: string) {
  return { note: value || null }; // Untouched and deliberately cleared both collapse into "restore the template default"
}
```

## Exceptions and non-applicability

A full-replacement (whole-record) contract may require every field to be present. If the backend forbids null or does not distinguish the empty string from absence, adjust the types and UI options; do not unilaterally introduce a third encoding.

## Verification and coverage boundaries

Separately keep the original value, restore the template, clear, and enter new text. Check that the sent object respectively lacks note, contains null, contains an empty string, and contains the new text, and that each effect persists after refresh.

This repository is not connected to a real note service, and type checking cannot verify remote update semantics.
