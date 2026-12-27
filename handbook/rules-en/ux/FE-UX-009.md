## Requirements

When a user goes from a list into a detail page and back, they should land at the scroll position they left; when they open a genuinely new page, it should start at the top (or at the fragment target). Handle the two separately instead of papering over both with one mechanism.

- In a multi-page app, do not turn off the browser's automatic restoration: `history.scrollRestoration` defaults to `auto`, and the browser hands the position back on traversal. In a single-page app the content renders asynchronously, so the browser restores before the new content reaches the DOM and the position gets clamped to the height available at that moment. If you take over, set it to `manual` and do all three jobs: save the position before leaving an entry, restore after rendering, and scroll to the top on new navigation. Setting `manual` without restoring anything just loses the back position.
- Store positions per history entry, not per URL: the same address can appear twice in history with different positions. Key by entry identity, in memory or in `sessionStorage` if restoration must survive a reload.
- When the list is its own scroll container, browser restoration only covers the document, not the container. Save and restore the container position yourself, under the same rules.
- Restore only once the content is tall enough: scroll after the data arrives and the list has rendered. Scrolling early clamps to the top, and later growth does not correct it. If the height never comes, give up, stay at the top, and offer a reachable entry point instead of retrying and making the page jump.
- Changing filters, order, or page size is a new query (see `FE-API-003`): go back to the top and never apply the old position to new results. If the data changed or the original record was deleted, restore to a neighboring position or the top and make what happened visible; do not strand the user in a blank middle.
- Restoring scroll must not steal focus: focus handling follows `FE-A11Y-001`, and after going back the keyboard position should land somewhere operable instead of being dropped to `body` because the page scrolled.

## Rationale and typical failure consequences

A user scrolls to order 80 in a list, opens the detail to check one thing, goes back, and lands at the top of the list, forced to scroll and hunt again. They may think the filters were cleared, or process the same record twice. The mirror failure is new navigation that does not start at the top: the new page sits half-scrolled and looks half-loaded. Both come from treating "going back" and "arriving somewhere new" as the same event.

## Positive example

```ts
// SPA-managed restoration: save the document scroll position per entry, restore after render
const positions = new Map<string, number>();

export function installScrollRestoration(entryKey: () => string, showRestoreEntry: () => void) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let current = entryKey();

  return {
    // Call before leaving the current entry (before the route change)
    save() {
      positions.set(current, window.scrollY);
    },
    // Call after a new navigation renders: top, or the fragment target
    enterNew() {
      current = entryKey();
      const hash = location.hash.slice(1);
      const target = hash ? document.getElementById(hash) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    },
    // Call after back/forward renders: restore only once the content is tall
    // enough; if it is not, stay at the top and surface a reachable entry point
    // (such as "back to where you were") instead of clamping halfway or retrying
    enterRestored() {
      current = entryKey();
      const y = positions.get(current) ?? 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max < y) {
        window.scrollTo(0, 0);
        showRestoreEntry();
        return;
      }
      window.scrollTo(0, y);
    }
  };
}
```

## Negative example

```ts
// Violation 1: automatic restoration is off and nothing replaces it, so going back always lands at the top
history.scrollRestoration = 'manual';

// Violation 2: positions keyed by URL overwrite each other on repeat visits, and the
// restoring before the data arrives lets the browser clamp the scroll position to the top
const byUrl = new Map<string, number>();
addEventListener('popstate', () => window.scrollTo(0, byUrl.get(location.href) ?? 0));
```

## Exceptions and non-applicability

Pages that must always start at the top, such as wizard steps or payment confirmation, may skip restoration, but list them in review with reasons. When the back/forward cache revives a whole page, the position is naturally preserved; do not stack manual restoration on top and cause a jump.

## Verification and coverage boundaries

Scroll a list to the middle, open a detail, go back, and check position and focus; then go forward and reload, one path each. Change a filter and check the view returns to the top. Delay the list data and check restoration happens after rendering, with no jump to the top first and the middle second. This needs acceptance in the target project; this repository has no built-in sample covering it.
