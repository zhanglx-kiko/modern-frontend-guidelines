## Requirements

How this splits from adjacent rules: `FE-AGT-003` governs the five interface states and dead buttons, `FE-TEST-004` governs test acceptance of write terminal states, and this rule governs checking item by item at delivery whether operation promises genuinely have results. First list the operations promised this time, their data sources, and completion conditions. Trace from visible controls to form default behavior, delegated handlers, or framework actions, then to the project client, API contract, result branches, and visible feedback. Label sample, cached, and real-time data and their switching conditions. When an API is missing, do not use samples to paper over the failure.

- Statically provable. If the complete path contains only a local success notice, a constant list, or a hard-coded file name, and the task requires persistence or a real export, the missing link can be located directly. A button merely lacking a click attribute is not enough to judge it a dead button.
- Runtime verification. After saving, re-read the target version; after deleting, check the correct object and its neighbors; for uploads, check attachment ownership and usable state; for exports, read the actual file and check the filter scope, headers, and row values. Additionally test business rejection and unknown outcome.
- Manual adjudication. Check whether the interface promises initiation, acceptance, or completion, and confirm whether sample labeling is sufficient to avoid user misuse. When evidence is lacking, retain the item as pending verification.

## Rationale and typical failure consequences

Clicking download and generating an empty file also triggers the browser download event. An export task entering a queue may still fail. Writing both signals as completion gives users a report with missing rows.

## Positive example

```text
Order export: filter = paid; fixture contains paid A, unpaid B
Select export → obtain task ID → observe completion → read file
Expected: specified headers, contains only A, amounts and units consistent
Failure case: when the task is rejected, conditions are retained, with no empty file or success notice
```

## Negative example

```text
Button sets exporting; after a timer ends it shows "Export succeeded"
Evidence: button restored, download icon exists, screenshot passed
Task status and file contents were not read
```

## Exceptions and non-applicability

Pure client-side export is judged by the actual file contents; there is no need to fabricate a server task. An authorized prototype prominently labels the simulated scope and cannot be delivered as a real integration result.

## Verification and coverage boundaries

Record item by item the role, operation, request or local action, evidence location, and next step after failure. Retest with an object of the same name but a different ID, confirming the result changes with the selection.

Automated checks cannot infer product promises or which data is authoritative; you must compare against the requirements and the actual results.
