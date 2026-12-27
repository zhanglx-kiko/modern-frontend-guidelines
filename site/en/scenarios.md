---
title: Scenarios and checklists
description: Work through frontend decisions, failure cases and recovery paths, then collect evidence for implementation or independent review.
---

# Scenarios and checklists

Start with a user and a result you can verify. Suppose a reviewer filters orders, selects two and approves them just as someone else processes one. Follow [search](#search), [selection](#table) and [confirmation](#admin), then copy the [development](#development) or [review](#review) checklist into your task.

These examples assume specific product decisions. Use your own contracts for access, retries, pagination and retention. Each rule ID opens the [English reference](./rule-reference.md) with a link to the full Chinese clause, scope and exceptions. Search by ID when reading offline. If the reader ignores custom anchors, search for a section title such as “Search, filters and pagination” or “Review checklist”. The [runnable examples](../examples.md) demonstrate only the behaviors identified below. Run the other checks in your application. See also [中文场景指南](../scenarios.md).

- For applications, follow [forms](#forms), [attachments](#files), [session expiry](#session) and [workflow recovery](#steps).
- For reports, check [charts](#charts), [mobile](#mobile) and [localization and themes](#i18n) together.
- Before delivery, check [API integration](#integration). When replacing a component, capture a [refactoring baseline](#refactor).

## Admin actions and confirmation dialogs {#admin}

**Approve two orders.** Reuse the project's dialog. Name the orders, the consequence and the way to cancel. Choose a safe initial focus target. Check that Tab and Shift+Tab stay inside the modal, Escape cancels and focus returns to the trigger. If a successful action removes its row, move focus to the next relevant row action or list heading.

**Force a conflict.** For a per-item API, let one order succeed and the other fail a version check. Show the failed item and reason. Refresh its state before offering another attempt. A blanket success notice or a retry of both orders would be misleading. Reopen each record and inspect its history. For an atomic batch, verify that this request wrote neither record.

[FE-CMP-002](./rule-reference.md#fe-cmp-002) · [FE-A11Y-001](./rule-reference.md#fe-a11y-001) · [FE-A11Y-008](./rule-reference.md#fe-a11y-008) · [FE-CMP-007](./rule-reference.md#fe-cmp-007) · [FE-API-002](./rule-reference.md#fe-api-002) · [FE-API-006](./rule-reference.md#fe-api-006)

## Search, filters and pagination {#search}

**Define a query.** Decide how text, filters, sorting and page position work together. For example, applying a filter on page four resets to page one or discards the old cursor. Check the rows, count, shareable URL fields and Back navigation together. Keep sensitive input out of shareable links.

**Reverse completion order.** Start A, then B. Finish B first, then let A succeed or fail in separate runs. B should own the rows, total, page and feedback. Finish A while B is pending, too. B's loading indicator should remain. Fail B and keep its filters for retry. Label any older data still visible. Showing “No orders” on timeout can cause a reviewer to overlook work. Remove the last row of the last page and check how the contract handles an invalid page.

[FE-ASYNC-001](./rule-reference.md#fe-async-001) · [FE-API-003](./rule-reference.md#fe-api-003) · [FE-UX-001](./rule-reference.md#fe-ux-001) · [FE-UX-008](./rule-reference.md#fe-ux-008) · [FE-UX-009](./rule-reference.md#fe-ux-009) · [FE-TEST-001](./rule-reference.md#fe-test-001)

**Try [Rule Explorer](../examples.md).** Enter `fehtml001` in the rule search field. Expect one match. Replace it with `不可能存在的规则词XYZ`, Tab to “清空筛选并恢复列表” (reset filters) and press Enter. Verify that the list returns and the search field has focus. See `tests/e2e/rule-explorer.async.spec.ts` for controlled detail requests and recovery. Search runs locally in this example. Test server pagination separately and record the outcome in the [review checklist](#review).

## Forms and detail views {#forms}

**Edit a delivery address.** Keep the record ID, server version and draft distinct. Handle unsaved changes before switching records. Prevent late detail responses from replacing edits. Label the fields, explain errors next to them and ensure “View map” never submits. Route Enter and the save button through the same submission logic.

**Reject one field.** Find its error from the field and check that other safe inputs remain. Correct it and submit twice quickly. Count writes. Drop the receipt after dispatch and show that the outcome is unknown. Look up the operation or reload the detail as the contract allows. Without a reliable lookup or idempotency contract, offer a way to investigate before resending. Reload to catch a false “Saved” message.

[FE-HTML-001](./rule-reference.md#fe-html-001) · [FE-UX-002](./rule-reference.md#fe-ux-002) · [FE-UX-004](./rule-reference.md#fe-ux-004) · [FE-CMP-004](./rule-reference.md#fe-cmp-004) · [FE-API-002](./rule-reference.md#fe-api-002)

**Try [React/Next and SvelteKit](../examples.md).** Count validation POSTs after rapid submissions and inspect the receipt. Browser favorites and server validation provide separate evidence. Verify database writes in the target application.

## Table sorting and bulk selection {#table}

**Define “Select all”.** Distinguish “20 on this page” from “134 matching this query”. Give each row action an identifiable name. Keep stable record IDs and derive counts. Decide what filter changes and newly added records mean for a selection spanning pages.

**Reorder rows.** Select order A, sort by amount, change pages and return. Check focus, selection, count and the actual target ID. Storing a row position can select order B. Invalidate A during refresh, explain the change and reconfirm the remaining targets. In a wide table, check keyboard access to the final column and the next control outside the table.

[FE-CMP-001](./rule-reference.md#fe-cmp-001) · [FE-HTML-002](./rule-reference.md#fe-html-002) · [FE-A11Y-003](./rule-reference.md#fe-a11y-003) · [FE-UX-005](./rule-reference.md#fe-ux-005) · [FE-API-006](./rule-reference.md#fe-api-006)

## File upload, download and preview {#files}

**Track two identically named files.** Give size and type hints at selection. Let the server decide acceptance, processing and access. A transfer at 100% can still be awaiting processing. Keep preview unavailable until the file is ready.

**Reject one file.** Check that the other remains usable. After interruption, query upload status and resume or reselect as the protocol allows. Render names as text, use an approved preview path and dispose of old previews when switching files. Expire a download link, renew it with an access check and compare downloaded content with a known sample. A login page saved under the expected filename is a failure.

[FE-API-001](./rule-reference.md#fe-api-001) · [FE-API-007](./rule-reference.md#fe-api-007) · [FE-API-008](./rule-reference.md#fe-api-008) · [FE-SEC-001](./rule-reference.md#fe-sec-001) · [FE-PERF-003](./rule-reference.md#fe-perf-003)

## Sign-in, authorization and sessions {#session}

**Separate expiry from denial.** In this example, an expired session prompts sign-in. Insufficient permission offers a return path or an access request. A login loop obscures denial. Have the server authorize each operation. Resume only approved internal destinations and reconcile pending writes before another attempt.

**Switch accounts.** Open a detail as an authorized tester. Sign out, use a restricted test account and navigate Back. Check the previous user's data stays out of cached views, late responses and initial HTML. Expire a session during concurrent reads and check that one sign-in recovers permitted reads, no write replays and credentials stay out of logs.

[FE-API-005](./rule-reference.md#fe-api-005) · [FE-SEC-003](./rule-reference.md#fe-sec-003) · [FE-SEC-002](./rule-reference.md#fe-sec-002) · [FE-SSR-001](./rule-reference.md#fe-ssr-001) · [FE-SSR-005](./rule-reference.md#fe-ssr-005) · [FE-API-002](./rule-reference.md#fe-api-002) · [FE-SEC-009](./rule-reference.md#fe-sec-009)

**Example scope.** [Next, Nuxt and SvelteKit](../examples.md) demonstrate concurrent SSR request isolation with sample viewers. Verify authentication and permissions separately.

## Multi-step workflows and interruption {#steps}

**Enter details, get a quote and confirm.** Identify each step's inputs, saved draft version, allowed return points and prerequisites. Changing delivery options invalidates the quote while retaining unrelated fields. On a direct confirmation link, check server progress. Trusting a step number in a URL can submit a stale quote.

**Interrupt twice.** Reload after quoting and inspect the permitted draft and next action. Disconnect after final submission and look up the operation on reconnect. Show an existing result or offer a status check if unresolved. Check for a single order and no resubmission on Back.

[FE-CMP-001](./rule-reference.md#fe-cmp-001) · [FE-API-002](./rule-reference.md#fe-api-002) · [FE-UX-001](./rule-reference.md#fe-ux-001)

## Data visualization {#charts}

**Explain gaps.** Agree on period, time zone, units and missing values. For three daily counts of zero, missing and twelve, show the gap. If the known total is twelve, indicate two days of coverage. Filling a missing day with zero or showing sample data after failure changes the conclusion.

**Read without hovering.** Offer a summary or table with units and label the series. Change the period by keyboard, hide a series, fail the request and retry. Compare the chart, table, total, timestamp and filters. Label the date of any retained chart.

[FE-GEN-001](./rule-reference.md#fe-gen-001) · [FE-A11Y-002](./rule-reference.md#fe-a11y-002) · [FE-AGT-003](./rule-reference.md#fe-agt-003)

## Mobile layout and interaction {#mobile}

**Keep the main action reachable.** At 320 CSS pixels, open a filter drawer, type a long value and trigger an error. Check wrapping, focus and access to submit without scrolling the page sideways. Clipping the page can hide the error and button. Check any local [table](#table) scrolling separately.

**Change input methods.** Close the drawer by keyboard and verify focus returns. Retry by touch after a failed request. Check software keyboards, rotation and sticky bars on a device. Status changes should remain clear with reduced motion. [Rule Explorer](../examples.md) covers narrow search and empty-state recovery. Device behavior needs separate evidence.

[FE-CSS-002](./rule-reference.md#fe-css-002) · [FE-CSS-005](./rule-reference.md#fe-css-005) · [FE-A11Y-001](./rule-reference.md#fe-a11y-001) · [FE-A11Y-007](./rule-reference.md#fe-a11y-007) · [FE-A11Y-003](./rule-reference.md#fe-a11y-003) · [FE-A11Y-009](./rule-reference.md#fe-a11y-009)

## Internationalization and themes {#i18n}

**Keep raw values.** Distinguish calendar dates from instants. Set display time zone, currency and precision. Reuse semantic theme variables. Sending localized amount strings or relying on a red dot alone to mean “Rejected” can change the meaning across locales and themes.

**Switch with an error visible.** Test an instant near midnight, zero and a long translation. Switch language and theme, then inspect inputs, error associations, focus indicators and submitted values. Remove one translation and check the agreed fallback. For SSR, compare initial and hydrated language, time zone and theme.

[FE-CSS-003](./rule-reference.md#fe-css-003) · [FE-GEN-001](./rule-reference.md#fe-gen-001) · [FE-UX-007](./rule-reference.md#fe-ux-007) · [FE-JS-006](./rule-reference.md#fe-js-006) · [FE-A11Y-006](./rule-reference.md#fe-a11y-006) · [FE-SSR-001](./rule-reference.md#fe-ssr-001) · [FE-SSR-008](./rule-reference.md#fe-ssr-008)

## Frontend and backend integration {#integration}

**Trace one endpoint.** Map request fields, nullability, user context and status codes to response shape, UI behavior and final result. Agree on expected outcomes independently. A valid detail for the wrong ID is a contract failure.

**Change one response at a time.** Try a correct record, a different ID, malformed JSON and an unexpected empty body. Note where each issue is detected. Confirm bad data stays out of the cache and the next valid request recovers. Accepting every 2xx status or relying on a type assertion would miss these failures.

[FE-API-001](./rule-reference.md#fe-api-001) · [FE-API-004](./rule-reference.md#fe-api-004) · [FE-TS-002](./rule-reference.md#fe-ts-002) · [FE-TEST-002](./rule-reference.md#fe-test-002)

**Compare [examples](../examples.md).** Rule Explorer loads generated files in `tests/e2e/rule-explorer.real.spec.ts`. Its async tests inject failures. Angular demonstrates retry after a failed load. Report each separately from integration with an actual business service.

## Taking over and refactoring an existing project {#refactor}

**Capture a baseline.** Check the package manager, lockfile, framework version, rendering mode, supported browsers, design system and active entry points. Before replacing a filter component, record old links, defaults, return paths, request counts and focus. Separate known defects from intentional changes.

**Replace one boundary.** Replay the same links and data before and after the change. Fail a read and check retry, Back navigation and request cleanup on exit. Isolate the change and restore working behavior if parameters disappear or subscriptions multiply. A screenshot alone cannot establish parity. Check support and data retention obligations before retiring old entry points.

[FE-AGT-002](./rule-reference.md#fe-agt-002) · [FE-AGT-005](./rule-reference.md#fe-agt-005) · [FE-ARCH-002](./rule-reference.md#fe-arch-002) · [FE-ARCH-004](./rule-reference.md#fe-arch-004) · [FE-ENG-001](./rule-reference.md#fe-eng-001) · [FE-PERF-003](./rule-reference.md#fe-perf-003). Contrast [FE-AGT-007](./rule-reference.md#fe-agt-007): that rule only covers projects not yet in production whose data can be discarded; taking over a live project does not use it and still follows the behavior baseline and data-retention checks above.

## Development checklist {#development}

Copy these checks into the task. Fill in concrete names or paths and explain inapplicable items.

- [ ] Identify the role, entry point, target, success condition and authoritative result. List open product decisions.
- [ ] Find existing components, design tokens, interactions and API clients. Check rule versions, rendering phases and exceptions.
- [ ] Follow each action to a real result. Trigger loading, normal, empty, error and recovery states. Remove dead controls, filler and misleading sample data.
- [ ] Test out-of-order reads and navigation away. Test repeat writes, timeouts and reconciliation. Decide which data can persist and when it expires.
- [ ] Complete the task by keyboard. Check closing, retry, focus, narrow screens and long labels. List outstanding device and assistive technology checks.

## Independent review checklist {#review}

Review read-only by default. Exercise writes only in an authorized isolated environment. See [AI tasks](./ai.md) and [FE-AGT-001](./rule-reference.md#fe-agt-001).

- [ ] Pin the candidate, environment, role and contract. Independently specify a control and the smallest counterexample.
- [ ] Replay from the user entry point. Record request order, responses, visible state, focus and any receipt and final data. Redact sensitive evidence.
- [ ] Separate reproduced defects, standards or project deviations, visual preferences and missing evidence. State trigger, impact and applicable rule.
- [ ] Recheck the original failure, control and affected paths. Report applicable checks by impact. Distinguish injected failures from live integration. Identify failures, unverified items and exclusions.

Keep one stable identifier per finding.

```text
ID | Candidate and environment | Role and steps | Basis and expectation | Actual result and impact | Evidence | Closure criteria | Retest
```
