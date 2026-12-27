## Requirements

Put submission logic at the form's `submit` entry point. When direct association is possible, prefer a native submit button; if it sits outside the form, specify `form`. When a script really needs to submit on the user's behalf, prefer `requestSubmit(submitButton)` to preserve validation, the submit event, and button semantics. If you pass an argument, it must be a submit button owned by this form: anything else throws a `TypeError`, and a button owned by another form throws a `NotFoundError`.

When the same form has multiple actions, check `event.submitter`, including when it is `null`. If assembling the request manually, check whether the button's name and value are sent per the contract. Decide whether to take over navigation first, then start asynchronous work.

## Rationale and typical failure consequences

Validating only on the button's `click` misses submission paths that bypass that button. Calling `form.submit()` directly skips the form's `submit` listeners, including the duplicate-submission prevention logic inside them.

## Positive example

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="submit" name="action" value="lookup">查询</button>
  <!-- The draft action alone skips validation; the real submit is unaffected -->
  <button type="submit" name="action" value="draft" formnovalidate>存草稿</button>
</form>
<!-- A submit button outside the form associates via form and uses the same submit entry point -->
<button type="submit" name="action" value="lookup" form="lookup">查询</button>
<script>
  document.getElementById('lookup').addEventListener('submit', (event) => {
    // Distinguish actions via event.submitter; on implicit submission it may be the default button or null
    const action = event.submitter?.value ?? 'lookup';
    // When assembling the request by hand, pass the submitter to FormData so its name/value is included;
    // on older engines without that parameter, append it yourself: body.append(submitter.name, submitter.value)
    const body = new FormData(event.currentTarget, event.submitter ?? undefined);
    void action;
    void body; // Take over navigation here, or let the native submit proceed — pick one
  });
</script>
```

Enter a 报表编号 (report ID). Both 查询 (look up) buttons search for it. 存草稿 saves a draft.

## Negative example

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="button" onclick="this.form.submit()">查询</button>
</form>
```

查询 (look up) submits the 报表编号 (report ID) through `form.submit()`.

## Exceptions and non-applicability

When saving an incomplete draft, validation may be skipped by putting `formnovalidate` on the draft button alone. Do not bypass it with `form.submit()`: that skips the `submit` listeners too, including any duplicate-submission guard inside them. Confine the exception to the draft action, check the default-button order, and ensure the real submission remains fully constrained.

## Verification and coverage boundaries

Clicking with an empty value should be stopped by native validation. After entering A17, click, press Enter in a browser supporting implicit submission, and call requestSubmit with the button respectively; each time only one request with the correct action is sent.

Existing non-submit-button tests do not cover the multi-entry submission here; verify it on the business page.
