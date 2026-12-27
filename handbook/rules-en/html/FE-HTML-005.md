## Requirements

Do not put an independent button inside a link, or embed other interactive controls inside a button. Place the heading link and the action button side by side. With delegated listening, walk up from the actual click target to find the action, then check which row and list it belongs to. `aria-pressed` expresses state; it cannot be used to identify the favorite action.

Call `preventDefault()` only when taking over the browser's default action, and confirm that the event is cancelable and the listener is not passive. `stopPropagation()` does not cancel navigation, nor does it stop the remaining listeners on the same node during the same dispatch.

## Rationale and typical failure consequences

Wrapping a whole row as a link and then embedding a "favorite" button leaves the content model invalid even if event handling happens to match mouse expectations. Checking only `event.target.dataset` may also give different results when clicking the button text versus an inner icon.

## Positive example

This example handles only the favorite button in a direct child row of `#reports`; wrapping the button in a container is fine. Clicking the text or the icon both find the button, and Enter and Space generate `click` through the native button. The focus outline is drawn by the browser. The "Favorited" status text carries `aria-hidden="true"`, so even when shown it is visual only and never enters the button's accessible name; the name stays put and `aria-pressed` carries the state.

```html
<ul id="reports">
  <li>
    <a href="/report/7">七月报表</a>
    <button type="button" data-action="favorite" aria-pressed="false">
      <span aria-hidden="true">★</span>
      <span>收藏</span>七月报表
      <span aria-hidden="true" data-status hidden>已收藏</span>
    </button>
  </li>
</ul>
<script>
  const reports = document.getElementById('reports');
  reports.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const action = event.target.closest('button[data-action="favorite"]');
    const row = action?.closest('li');
    if (!row || row.parentElement !== reports) return; // Accept only direct child rows of #reports
    const pressed = action.getAttribute('aria-pressed') !== 'true';
    action.setAttribute('aria-pressed', String(pressed));
    action.querySelector('[data-status]').hidden = !pressed;
  });
</script>
```

七月报表 opens the July report. 收藏七月报表 means “Add the July report to favorites.” 已收藏 indicates that the report is already a favorite.

## Negative example

Matching only `button[aria-pressed]` also picks up other toggle buttons in the same row. Judging only `action.closest('ul')` also crosses an inner `ol` and counts an inner action toward the outer level. The button below also directly embeds a link.

```html
<a href="/report/7">
  七月报表
  <button type="button" onclick="event.stopPropagation()">收藏</button>
</a>
<script>
  // Bad delegation 1: matching on aria-pressed alone also catches other toggles in the row
  reports.addEventListener('click', (event) => {
    const action = event.target.closest('button[aria-pressed]');
    // Bad delegation 2: closest('ul') alone counts actions in a nested ol toward the outer list
    if (action?.closest('ul') !== reports) return;
  });
</script>
```

The 收藏 (add to favorites) button sits inside the 七月报表 (July report) link.

## Exceptions and non-applicability

A link may contain non-interactive text and images. Where Shadow DOM is involved, events may be retargeted, so check ownership through an event explicitly emitted by the component or an appropriate event path.

## Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` clicks the text and the icon in Chromium and presses Enter and Space separately, checking that each toggles only once, the name is unchanged, the state is visible, and the URL is unchanged. An inner `ul`, `ol`, and other actions in the same row may bubble normally; the outer level does not handle them. Pressing Enter to open the heading link navigates only once. Favoriting toggles only locally; server writes and cross-component events need separate verification.

- **Static-check slice (`static`, `partial`)**: interactive controls (`button`/`a`/`input`/`select`/`textarea`) nested inside a JSX `a`/`button` are blocked by a selector, with paired fixtures in `fixtures/lint/`; event propagation and default behavior, and cross-component nesting, cannot be checked and still need browser tests and review.
