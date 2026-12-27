## Requirements

Do not put an independent button inside a link, or embed other interactive controls inside a button. Place the heading link and the action button side by side. With delegated listening, match the business action upward from the actual click target, then check the owning row and list. `aria-pressed` expresses state; it cannot be used to identify the favorite action.

Call `preventDefault()` only when taking over the browser's default action, and confirm that the event is cancelable and the listener is not passive. `stopPropagation()` does not cancel navigation, nor does it stop the remaining listeners on the same node in the same round.

## Rationale and typical failure consequences

Wrapping a whole row as a link and then embedding a "favorite" button leaves the content model invalid even if event handling happens to match mouse expectations. Checking only `event.target.dataset` may also give different results when clicking the button text versus an inner icon.

## Positive example

This example handles only the direct favorite button in a direct child row of `#reports`. Clicking the text or the icon both find the button, and Enter and Space generate `click` through the native button. The focus outline is drawn by the browser, and "favorited" only repeats the pressed state without changing the button name.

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
    const row = action?.parentElement;
    if (!row?.matches('li') || row.parentElement !== reports) return;
    const pressed = action.getAttribute('aria-pressed') !== 'true';
    action.setAttribute('aria-pressed', String(pressed));
    action.querySelector('[data-status]').hidden = !pressed;
  });
</script>
```

## Negative example

Using only `button[aria-pressed]` mistakenly catches other toggle buttons in the same row. Judging only `action.closest('ul')` also crosses an inner `ol` and counts an inner action toward the outer level. The button below also directly embeds a link.

```html
<a href="/report/7">
  七月报表
  <button type="button" onclick="event.stopPropagation()">收藏</button>
</a>
```

## Exceptions and non-applicability

A link may contain non-interactive text and images. Where Shadow DOM is involved, events may be retargeted, so check ownership through an event explicitly emitted by the component or an appropriate event path.

## Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` clicks the text and the icon in Chromium and presses Enter and Space separately, checking that each toggles only once, the name is unchanged, the state is visible, and the URL is unchanged. An inner `ul`, `ol`, and other actions in the same row may bubble normally; the outer level does not handle them. Pressing Enter to open the heading link navigates only once. Favoriting toggles only locally; server writes and cross-component events need separate verification.

- **Static-check slice (`static`, `partial`)**: interactive controls (`button`/`a`/`input`/`select`/`textarea`) nested inside a JSX `a`/`button` are blocked by a selector, with paired fixtures in `fixtures/lint/`; event propagation and default behavior, and cross-component nesting, cannot be checked and still need browser tests and review.
