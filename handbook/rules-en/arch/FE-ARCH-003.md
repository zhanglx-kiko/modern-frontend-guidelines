## Requirements

Answer three questions first. Which information must survive a refresh, which parameters does the server accept, and can the current result still be shown? The route entry point parses shareable conditions, the domain query converts them to API parameters and validates the response, and page state decides result ownership and recovery. The view displays state and emits intent.

When the user actively changes conditions, the page number may be reset. When handling history back navigation, restore according to the target URL; do not trigger another reset write-back. Sensitive drafts do not go into the URL. A small page can complete these responsibilities with functions in the same file.

## Rationale and typical failure consequences

If a watcher and the request layer each change the page number, clicking Back immediately pushes the user back to page one. Converting every error to an empty array leaves the view unable to distinguish no data from failure.

## Positive example

The flow text is a design sketch, not runnable code; URL parsing functions are implemented by the project, and the stale-request invalidation mechanism follows FE-ASYNC-001's generation guard.

```text
On page 4, actively change the filter → write the new criteria and page 1 in one go → query by the new URL
Browser back → parse the original criteria and page 4 → read-only restore; the old request is invalidated
Open the same URL directly → use the same parsing function and permission check
```

## Negative example

```text
Route changes → page resets the page number → listener rewrites the route
Request wrapper returns [] after catch → component shows "no orders" (the retained UI copy)
```

## Exceptions and non-applicability

A transient unsubmitted search term may stay only in the component. When global navigation and local tabs each have independent history, state the scope of the Back button.

## Verification and coverage boundaries

For the same deep link, compare first open, refresh, returning from detail, and repeated forward/back. Check the URL, request parameters, result ownership, and history length, and separately test permission changes.

This repository has no generic route-layering checker; architecture trade-offs are judged together with entry points and navigation records.
