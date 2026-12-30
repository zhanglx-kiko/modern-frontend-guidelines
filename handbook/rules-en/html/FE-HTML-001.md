## Requirements

1. A `<button>` inside a `<form>` element, or associated with a form through the `form="<form-id>"` attribute, **must declare a valid `type` explicitly**:
   - The primary action button that submits the form declares `type="submit"`;
   - Buttons performing non-submit actions such as clearing conditions, cancelling, switching filters, collapsing a panel, or retrying a request declare `type="button"`;
   - Declare `type="reset"` only when the business really needs the browser's native form-reset semantics (and assess the risk of accidental activation).
2. A reusable UI button component that may be reused inside a form container (such as a filter chip, a clear icon button, or a password visibility toggle) must explicitly render `type="button"` by default, so that embedding the component in a `<form>` does not turn it into a submit action by default.
3. Never rely on the browser's implicit `Auto` state inference for a missing or invalid `type` value to serve as a submit button.

## Rationale and typical failure consequences

Under the WHATWG HTML Standard (4.10.6 The `button` element), when a `<button>`'s `type` attribute is missing or has an invalid value, its default state is **`Auto`**. The browser treats the button as a **submit button** when:

- `type` is in the `Submit Button` state; or
- `type` is in the `Auto` state, **neither** the `command` nor the `commandfor` content attribute is declared (the presence of either one defeats this item), and the parent node is not a `<select>`.

**Do not flatly claim that "every `<button>` missing `type` is always a `submit`"**: if the button is not inside a form and has no associated `form` attribute, activating it submits no form; if the button uses either of the standard `command` and `commandfor` attributes, or its parent node is a `<select>`, it is not a submit button in the `Auto` state either; among these, it is inert only when it is the first element child of the `<select>`, the content model also permits only that position, and placing it in a non-first position is itself a violation.

In an ordinary business form, however, once a developer forgets to write `type="button"` on a "clear", "cancel", "retry", or "filter switch" button inside a `<form>`, those buttons fall into the `Auto` -> `submit button` path, causing typical consequences such as:

- Clicking "clear conditions" or "cancel" unexpectedly fires the form `submit` event, causing a full-page refresh, an unexpected query string appended to the URL, or a duplicate business request;
- Under WHATWG HTML `4.10.22.2 Implicit submission`, a form's **default button** is the first `submit button` in document tree order belonging to that form (its `form owner`). In a user agent that supports implicit submission (for example, pressing `Enter` while a single-line text-like control has focus), if the form has a default button and that button has activation behavior and is not `disabled`, the browser dispatches a click event to that default button; a disabled default button does not submit. If there is no default button, the algorithm counts the form's blocking fields. If there are more than one, it does not submit. Otherwise it submits the form from the form itself. This does not require exactly one field, and it does not require the triggering source to be that field. Blocking fields are `<input>` elements in the `Text`, `Search`, `URL`, `Telephone`, `Email`, `Password`, `Date`, `Month`, `Week`, `Time`, `Local Date and Time`, and `Number` states. So once an auxiliary button missing `type="button"` sits before the primary submit button in the document tree, it wrongly takes over the form's default-button position, and pressing `Enter` in an input that supports implicit submission triggers the auxiliary button instead of the primary submit action (different input controls and user agents differ in implicit-submission support, so do not claim that pressing `Enter` in any control triggers submission).

## Positive example

```html
<form id="rule-search-form" novalidate>
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- The primary submit button declares type="submit" explicitly -->
  <button type="submit">检索</button>

  <!-- Clearing and filter toggles are non-submit actions and must declare type="button" -->
  <button type="button" data-action="clear-filters">清空条件</button>
  <button type="button" data-level="强制" aria-pressed="false">强制</button>
</form>
```

检索规则 (search rules) labels the field. 检索 runs the search, 清空条件 clears filters, and 强制 selects mandatory rules.

## Negative example

```html
<form id="rule-search-form">
  <label for="rule-query">检索规则</label>
  <input id="rule-query" name="query" type="search" />

  <!-- Violation: inside a form with no command/commandfor set, a missing type enters the Auto state and becomes a submit button -->
  <button data-action="clear-filters">清空条件</button>

  <!-- Violation: an invalid type value likewise falls back to the Auto state, so clicking submits the form -->
  <button type="cancel">取消</button>

  <button type="submit">检索</button>
</form>
```

In the 检索规则 (search rules) form, 清空条件 (clear filters) and 取消 (cancel) can submit the form just like 检索 (search).

## Exceptions and non-applicability

- Clicking a toolbar button that is independent of any `<form>` and has no `form` attribute set does not trigger form submission, but explicitly writing `type="button"` is still recommended, to avoid introducing a hazard if a later refactor moves it into a `<form>`.
- For a button explicitly using either of the WHATWG HTML `command` and `commandfor` attributes, the standard provides that its `Auto` state does not act as a submit button, and it may be written according to that attribute combination's native semantics (the invocation target must still satisfy requirements such as `commandfor`). Check first that the target engine implements this mechanism; behavior differs where it does not.
- A `<button>` whose parent node is a customized `<select>` does not count as a submit button in the `Auto` state; only the first element child is inert and conforms to the content model, while non-first placement is a content-model violation and cannot use this exception as a pass. Customizable select needs the same target-engine support check.

## Verification and coverage boundaries

- **Real browser verification (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` listens for the form `submit` event in real Chromium and verifies that clicking and keyboard-triggering the level filter and clear buttons in the `Rule Explorer` form do not cause an unexpected form submission.
  Move the external "export" button in front of the form, first look at the actual `button.form`, then verify the default action with Enter. If export is not a submit, it should not take over the default submit position of "query". When listening for `submit`, check `event.submitter`; do not only look at whether the page navigated.

- **Static-check slice (`static`, `partial`)**: a JSX native `button` missing `type`, or with an invalid `type` literal, is blocked by a `no-restricted-syntax` selector in `eslint.config.mjs` (`command`/`commandfor` and spread are allowed). Vue templates are checked by `vue/html-button-has-type`, Angular templates by `@angular-eslint/template/button-has-type`, and Svelte templates by `svelte/button-has-type`, with positive/negative fixtures under `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: custom Button components, plain HTML templates, and the actual value of `type={variable}` cannot be checked; form ownership still needs code review.
