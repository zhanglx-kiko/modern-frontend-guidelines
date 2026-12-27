## Requirements

Put submission logic at the form's `submit` entry point. When direct association is possible, prefer a native submit button; if it sits outside the form, specify `form`. When a script really needs to submit on the user's behalf, prefer `requestSubmit(submit button)` to preserve validation, the submit event, and button semantics.

When the same form has multiple actions, check `event.submitter` and the case where it may be empty. If assembling the request manually, check whether the button's name and value are sent per the contract. Decide whether to take over navigation first, then start asynchronous work.

## Rationale and typical failure consequences

Validating only on the button's `click` misses submission paths that bypass that button. Calling `form.submit()` directly skips the form's `submit` listeners, including the duplicate-submission prevention logic inside them.

## Positive example

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
</form>
<button type="submit" name="action" value="lookup" form="lookup">查询</button>
```

## Negative example

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="button" onclick="this.form.submit()">查询</button>
</form>
```

## Exceptions and non-applicability

When saving an incomplete draft, part of the validation may be skipped. Confine the exception to the draft action, check the default-button order, and ensure formal submission remains fully constrained.

## Verification and coverage boundaries

Clicking with an empty value should be stopped by native validation. After entering A17, click, press Enter in a browser supporting implicit submission, and call requestSubmit with the button respectively; each time only one request with the correct action is sent.

Existing non-submit-button tests do not cover the multi-entry submission here; verify it on the business page.
