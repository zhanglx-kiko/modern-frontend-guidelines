## Requirements

Write the failure as a user-visible consequence, then choose the lowest-cost environment that can make it happen. Use unit tests to verify parameters and sets, components to verify events, input, and error association, integration tests to verify real adapters and contracts, and the browser to verify layout, navigation, and focus. Add through-going cases only for key cross-layer actions.

Prefer locating by role, name, and label. Assert a distinguishable state before the operation, then verify what changed and neighboring items that should not change. On narrow screens, besides checking document width, also operate the last column, the next step, and the close entry point.

## Rationale and typical failure consequences

Asserting only that an array's length is unchanged cannot discover that after sorting, a different person with the same name was selected. Focus switching in a simulated DOM also cannot prove the real Tab order and occlusion.

## Positive example

```text
Sample: two customers with the same name, C7 and C9; select only C9
Unit test → after sorting and paging, the submitted set is still [C9]
Component → the header's mixed selection state updates as rows are checked
Integration → the request carries C9 and per-item rejections are visible
Browser → at 320px, enter the confirmation dialog by keyboard, tab backwards through it, cancel, and return focus to the original row
```

## Negative example

```text
Unit, component, and browser tests each assert “已选 1 项” (one item selected)
All responses come from the same static array; the request body is never read and objects are never checked
```

## Exceptions and non-applicability

Pure computation changes can be proven with unit tests alone. When actual layout, focus, or network integration is involved, any missing runtime environment requires explicitly stating the unverified parts.

## Verification and coverage boundaries

In an isolated copy, change identity to row number, or make cancellation lose focus. The corresponding layer must fail because the wrong object was selected or focus is wrong; after restoring, rerun the normal control.

This repository's examples do not cover downstream layering design or assistive-technology experience; project cases and run records must be checked.
