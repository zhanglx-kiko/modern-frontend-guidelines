## Requirements

First list the callers' inputs, failure handling, and the owner of the rule. If two places both determine the same refund deadline, have both places reference the same domain judgment. If an avatar and a report attachment happen both to have size limits, they may share the byte validation while each retaining its own limit.

A new wrapper should explain the conversion, constraint, or isolation responsibility it undertakes. Prefer to remove or shrink a helper layer that only forwards, renames, or needs a page name passed in before it can decide each step.

## Rationale and typical failure consequences

If two limits that are both 2 MiB are merged, relaxing report uploads unexpectedly relaxes the avatar limit as well. Conversely, if preview and sending each hard-code their own copy of the limit, they may give opposite results exactly at the limit.

## Positive example

```ts
const avatarLimitBytes = 2 * 1024 ** 2;
const reportLimitBytes = 2 * 1024 ** 2;

function withinLimit(bytes: number, limit: number) {
  return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= limit;
}
export const fitsAvatar = (bytes: number) => withinLimit(bytes, avatarLimitBytes);
export const fitsReport = (bytes: number) => withinLimit(bytes, reportLimitBytes);
// Report preview and sending share the one fitsReport check; neither copies the limit
export const reportEntryPoints = { preview: fitsReport, send: fitsReport };
```

## Negative example

```ts
const globalFileLimit = 2 * 1024 ** 2;
const fits = (size: number) => Number.isSafeInteger(size) && size > 0 && size <= globalFileLimit;
const genericCheck = (size: number) => fits(size);
export const fitsReport = genericCheck;
export const fitsAvatar = genericCheck;
```

## Exceptions and non-applicability

A third-party adapter or a stable public entry point may deliberately remain very thin. If the forwarding layer really does isolate a vendor implementation, retain the call contract and replacement tests.

## Verification and coverage boundaries

Raise only the report limit to 4 MiB and check that a 3 MiB file is still rejected for the avatar and passes at both report preview and sending.

Duplication tools cannot judge whether rules share the same source; this repository relies on scenario review.
