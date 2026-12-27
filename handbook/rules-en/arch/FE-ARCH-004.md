## Requirements

From real callers, list inputs, event timing, slot constraints, controlled state, accessible names, focus restoration, and theme variables. Extract only stable shared semantics, leaving domain decisions such as order approval and member freezing to callers. Avoid piling up boolean switches named after pages.

Before changing default behavior, inventory all callers (both explicit arguments and those relying on defaults must be listed; sampling cannot substitute for the inventory); for behavior verification, pick one ordinary and one exceptional entry point as controls, then cover the remaining callers by impact. When a breaking change occurs, state the switching scope, the withdrawal method, and the old entry point's exit conditions.

## Rationale and typical failure consequences

Restoring to the trigger in a desktop dialog looks reasonable. Batch deletion removes the trigger, and a drawer containing a dialog may also land focus on the obscured background.

## Positive example

```text
Consumer contract checklist (fill in item by item before the change)
Component: confirmation dialog; responsible for opening, closing, keyboard handling, and focus return (APG Dialog pattern)
Inputs/events: timing and payloads of open, onConfirm, onCancel; slot constraints
State semantics: controlled/uncontrolled, accessible name, theme-variable scope
Consumers: order page (submit action and failure message), list page (when the original button disappears after deletion,
  provide the next row or the list heading as the focus-return target), nested entry inside the drawer
Default-behavior change: full caller list (including those relying on defaults) + normal/exception comparison verification
Rollback: switch scope, exit conditions for the old entry point
```

## Negative example

```text
Reading the order route and calling the approval API inside the generic confirmation dialog
Adding one more isXxxPage parameter for each new business case
Every close path focuses the first button on the page
```

## Exceptions and non-applicability

A single business entry point prefers a local implementation. Move something up only when multiple consumers share a describable behavior contract or unified maintenance is clearly needed.

## Verification and coverage boundaries

Compare the default, explicit, and nested usages in the list, checking rejection, cancellation, successful removal, and second opening. Switch themes and lengthen translations, checking unrelated pages are not changed by global selectors.

Component snapshots cannot prove each entry point's focus, permissions, and recovery; combine with consumer walkthroughs.
