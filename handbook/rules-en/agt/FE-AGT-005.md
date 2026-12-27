## Requirements

Primary/secondary relationship: pre-change reuse inventory is governed primarily by `FE-AGT-002` (Step-0), and consumer impact analysis primarily by `FE-ARCH-004`; this rule governs only the review actions when accepting generated changes and does not repeat the inventory process. First record the nearest similar entry points. Check component APIs, request interception, state ownership, theme variables, and syntax supported by the locked versions. On discovering a parallel client, a second state store, a deprecated API, a new dependency, or large-scale unrelated changes, compare each item against requirements, existing implementation, and authorization. When necessity cannot be proven, do not expand the scope.

Static checks locate duplicate colors, inline styles, whole-page clipping, and bypassed components: what tools can check (duplicate color values, inline styles, bypassed component imports) is located with the project's existing lint/search and the command recorded; whole-page clipping and information hierarchy are judged manually under narrow screens and long translations, and the report must state for each item whether it is tool evidence or manual judgment. At runtime, verify concrete consequences with long translations, narrow screens, keyboard, light/dark themes, and adjacent entry points. Manually judge whether information hierarchy, redundant cards, badges, and copy interfere with the task. Record reproducible obscuring, errors, or specification deviations, and list aesthetic suggestions separately.

## Rationale and typical failure consequences

Building another client may bypass session-expiry handling. Clipping right-hand content to remove a scrollbar still passes a page-width assertion. Unconditionally replacing a shared button simultaneously changes form behavior not included in the requirements.

## Positive example

```text
Affected entry-point list (example):
- Inventory list filtering (this rework): reuse the existing query client and drawer
- Transfer-page filtering (adjacent entry point, unchanged): regress cancel/reopen/Enter counts
- Shared button component (referenced, unchanged): check default behavior is not changed by this change
Rework scope: mobile filtering for the inventory list
Found the existing query client and drawer → reuse permission handling and focus-restoration logic
Comparison: check long warehouse names, cancel, reopen, and Enter counts separately on the list and transfer pages
Unchanged: transfer business rules, theme baseline, package manager
```

## Negative example

```text
Adding a request library and global state for the inventory list, and rearranging the transfer page along the way
Copying a set of near-identical colors, using overflow:hidden to clip the submit button
Providing only a wide-screen screenshot and asking to unify card corner radii by personal preference
```

## Exceptions and non-applicability

Runtime-computed chart positions may use inline styles. When an existing component genuinely cannot meet accessibility or performance requirements, capabilities may be added within the authorization scope, verifying all affected entry points.

## Verification and coverage boundaries

Check dependency and shared-export diffs, and trace back through references to each consuming entry point. Use the original task and adjacent tasks for normal and failure controls respectively, and record the basis for retaining or deviating from the existing implementation.

Code similarity and screenshots are both insufficient to decide reuse value; review in combination with real call chains and task priorities.
