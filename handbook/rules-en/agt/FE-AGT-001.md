## Requirements

Choose the verification tier according to the affected paths. T0 changes only non-behavioral text or documentation: check the diff, formatting, and related links. T1 affects only internal computation or types: run related unit tests and static and type checks. T2 changes visible state, styling, semantics, interaction, or requests: add related tests and real-browser operation. T3 involves permissions, security, files, concurrency, payments, non-idempotency, or persistent writes: on top of applicable checks, add isolated dependencies or independent read-back. When multiple tiers match, take the highest; existing project gates remain in effect.

When delivering front-end changes, an AI Coding Agent **must truthfully distinguish verified results from unverified behavior**.

1. **Report verification according to impact**: first select the minimum sufficient verification tier for this change, then report the actual commands and results of all applicable checks (such as formatting, static analysis, types, unit tests, build, real browser, or isolated dependencies). Do not present every item as mandatory every round, and do not use a lower tier to bypass the actual impact. Unexecuted, failed, and non-applicable items must be disclosed according to their importance; do not use "build succeeded" or "test count passed" as a blanket substitute for required interaction acceptance.
2. **Do not use static screenshots to prove interaction correctness**: a screenshot of a normally rendered page only shows the initial static picture is not obviously broken; it **cannot prove** that button clicks, form duplicate-submission prevention, asynchronous out-of-order protection, retry recovery, or focus-flow logic are correct.
3. **Do not pass off Mock results as a real external service being connected**: when using network interception, in-memory doubles, or static local data, state the test-double boundary explicitly; do not claim that a real back-end API, authentication gateway, or external third-party service has completed integration testing.
4. **Explicitly disclose failed, unexecuted, and non-applicable items**: failures occurring in this round and evidence gaps affecting the acceptance conclusion (such as agreed real-device, screen-reader, or remote CI testing not being executed) must be explicitly classified as "failed", "unverified", or "not applicable", with specific reasons noted. Checks unrelated to this conclusion need not be listed item by item in an empty table.
5. **Interaction acceptance must give re-verifiable operations and observable results**: when claiming an interaction has been verified, state the command executed, the operation steps triggered, and the asserted observable page result or state, so an independent reviewer can directly re-run and check it.

**The sole source for the review and acceptance process is `FE-AGT-006`** (independent review, root-cause numbering, closing conditions, and re-review rules); this rule is responsible only for verification tiering and delivery disclosure and does not repeat the review process. See `FE-GATE-003` for evidence-binding details and `FE-TEST-004` for checking the terminal state of writes. Tier-crossing cases take the highest tier by actual impact: for example, changing only styling but simultaneously changing request parameters or visible-state semantics is T2, not T1; changing only internal computation without changing any visible output or request is T1.

For example, the user first filters by A, then by B. Let B's response arrive first and save the actual return order. The page must retain B's results. Check request parameters, visible rows, the selected item, and subsequent export. If interception is used only to simulate out-of-order arrival, the conclusion is limited to the frontend's response handling.

## Rationale and typical failure consequences

Without strict evidence constraints, AI coding tools commonly produce "optimistic summary" hallucinations: running only `vite build` and claiming "page interaction and responsiveness are completely normal", checking only the `aria-live` attribute and claiming "the accessibility screen-reader experience is perfect", seeing Mock tests all green and reporting "back-end API integration passed", or even copying illustrative numbers from a template directly into a real delivery report. Such distorted reports directly mislead reviewers and launch decisions, letting serious defects slip into the main branch or even production.

## Positive example

The following is a **parameterized delivery-report template** (every `<...>` is a placeholder that must be replaced with the current round's real command output; copying placeholders or historical numbers as a real report is strictly prohibited). Keep only the verification items applicable this time, and explain the reasons for unexecuted or non-applicable items:

```markdown
### Delivery verification summary (compliant template — must be replaced with this round's measured values)

- **Verification tier and selection basis**: `<T0–T3 and its correspondence to this change's actual impact>`
- **Verification items applicable this time**: `<list only the commands, exit codes, and results actually needed this round, e.g. formatting, static, types, unit tests, build, browser, or isolated dependencies>`
- **Failed items (if any)**: `<none; or truthfully list unresolved failures and reproduction commands>`
- **Unverified items (disclose truthfully)**: `<list unexecuted items that may affect the conclusion, with reasons>`
- **Non-applicable items (mark truthfully)**: `<explain non-applicable checks and reasons>`
```

A filled-in qualified report example (numbers are illustrative; an actual report must use this round's measured values):

```markdown
### Delivery verification summary

- **Verification tier and selection basis**: T2 — changed the filter bar's visible state and request parameters, without involving writes or permissions.
- **Verification items applicable this time**: `npm run verify:rules` exit code 0 (127 rules); 14 related unit tests passed; in a real browser, filtering A→B with out-of-order release retained B's results on the page and cleared the old error notice.
- **Failed items**: none.
- **Unverified items**: real screen reader not executed (no device); only roles and focus order were checked, and the screen-reading experience is not claimed as verified.
- **Non-applicable items**: server-side terminal-state read-back not applicable — no writes this round.
```

## Negative example

The following is a typical violating delivery report example (must not appear):

```markdown
### Delivery report (violating example — strictly do not imitate)

- All development is complete and `npm run build` passed; all search, filtering, out-of-order overwrite prevention, error retry, and keyboard accessibility features work perfectly!
- Compatible with all browsers: Chrome 111+, Edge 111+, Firefox 114+, and Safari 16.4+.
- A homepage screenshot is attached, proving all form and status-notice interactions are error-free.
- A complete API and CI quality gates are integrated, fully passing WCAG 2.2 certification.
```

The above negative example commits multiple serious errors at once: using the build and a single static screenshot to impersonate interaction acceptance, omitting independent formatting and static-check results, exaggerating compile targets into multi-browser tested compatibility, exaggerating DOM attribute checks into full WCAG certification, and exaggerating local offline configuration files into remote CI having actually run and passed.

## Exceptions and non-applicability

- This rule sets **no exemption** for AI delivery truthfulness.
- When a task is a pure documentation revision without changing front-end source code, browser tests and the like may be marked "not applicable" or "not executed (documentation revision only this round)", provided the reason is truthfully explained and they are not marked "passed".

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: this rule cannot be automatically verified by ESLint, Stylelint, or the TypeScript compiler. The independent technical reviewer checks whether every conclusion is genuinely traceable by comparing the delivery report, actual command re-run results, test source assertions, and workspace file diffs.
