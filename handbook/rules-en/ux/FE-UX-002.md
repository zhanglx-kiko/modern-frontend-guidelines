## Requirements

On first entry, explain the format and required conditions first. For values that are meaningful only when entered completely, such as email addresses and ID numbers, prompt when leaving the field or attempting submission. When correcting an existing error, feedback may be immediate. Asynchronous validation writes back only results still corresponding to the current value, and at submission the whole set of fields and cross-field constraints is rechecked.

1. **Clear labels and understandable validation**:
   - Every business input control must indicate the field's meaning through an explicit `<label for="...">` (or equivalent accessible name); relying solely on `placeholder` as the only label is strictly forbidden;
   - Validation prompts must state in explicit text "which item did not pass" and "how it should be corrected" (for example, "Please enter a valid work email containing `@`"); merely changing the border color or popping up a vague "format error / submission failed" is forbidden.
2. **Field-level error association and location**:
   - When using custom validation, a control that fails validation must set `aria-invalid="true"` and establish a programmatic association with the corresponding error text node through `aria-describedby` (or an equivalent accessible description); after validation recovers to valid, promptly clear `aria-invalid` and the old error information;
   - When form submission triggers overall validation failure, keyboard focus should move to the error summary region or the first invalid input control, helping keyboard and low-vision users quickly locate and correct it.
3. **In-flight submission status feedback and correctable context preservation**:
   - After the submission request is issued, a clear submitting state must immediately be shown to the user (such as the button text switching to "Submitting…" together with `role="status"` or `aria-busy="true"`);
   - When validation fails or a recoverable network/server error occurs, the non-sensitive field values the user filled in must be preserved; clearing the whole form and forcing re-entry is forbidden. If continued editing is allowed during submission, the receipt must be bound to the snapshot at submission time, and late field errors must not overwrite the new draft.
4. **Duplicate submission protection and safe lock release**:
   - The form submission controller must maintain a controlled in-flight state (such as an `isSubmitting` submission lock) and directly intercept duplicate submissions caused by rapid double-clicks or repeated `Enter` presses before the request ends;
   - It is recommended to synchronously set `aria-disabled="true"` during submission (if the native `disabled` attribute is used, ensure focus is not abnormally lost after recovery) and unconditionally release the submission lock in `try ... finally`, avoiding exception paths permanently locking the button;
   - After releasing the in-flight lock, writes that have succeeded or whose outcome is unknown must still be prevented from mistaken re-sending. High-risk operations such as payment and ordering should agree a duplicate-prevention mechanism with the server. When unconfirmed, first verify the record, then decide whether retry is possible per `FE-API-002`.
5. **Hold the client/server validation boundary**:
   - Client-side validation is only for immediate feedback and reducing invalid requests and **must not be treated as a security defense line**; the server must still independently execute complete rule and permission validation, and the frontend must be able to receive and render field-level and form-level validation errors returned by the server.

## Rationale and typical failure consequences

Business forms are the core entry point for users to enter information and trigger data changes. Without clear error association, status feedback, and duplicate-prevention mechanisms, frequent online experience and data incidents directly result:

- relying only on a red border or a single "parameters invalid" error at the top, visually impaired users, users with color-vision deficiency, and long-form users simply cannot find which input box is wrong;
- on a weak network, clicking "Save" gives no loading feedback, the user thinks the click did not register and clicks three or four times in a row, and if the frontend has no submission lock and the backend has no idempotency protection, duplicate orders or dirty data result;
- the server returns `422` due to a field conflict or the network jitters and times out, and the frontend directly calls `form.reset()` to clear the whole form, losing minutes of user entry;
- on submission failure, resetting `isSubmitting` is omitted in the `catch` branch, the submit button becomes permanently unusable, and the user can only refresh the page to retry.

## Positive example

The invitation page has only one instance. The request adapter `sendInvite(email)` handles identity, timeout, and data validation per `FE-API-001` and `FE-API-002`. When it confirms the record was created it returns `{ kind: 'created' }`, and when the server explicitly did not execute it returns `{ kind: 'rejected', emailError?, message? }`. Prompts use only wording public to the user. All other outcomes first check the invitation records. This example freezes the current email during sending and separately provides a permanently reachable query entry.

```html
<form id="invite" novalidate>
  <label for="email">工作邮箱（必填）</label>
  <input
    id="email"
    name="email"
    type="email"
    required
    autocomplete="email"
    aria-describedby="email-error"
  />
  <p id="email-error" hidden></p>
  <button type="submit">发送邀请</button>
</form>
<p id="feedback" role="status"></p>
<a href="/invitations">查看邀请记录</a>
```

工作邮箱（必填） means “Work email (required).” 发送邀请 sends the invitation. 查看邀请记录 opens the invitation history.

```js
function bindInviteForm(form, sendInvite) {
  const email = form.elements.namedItem('email');
  const error = form.querySelector('#email-error');
  const submit = form.querySelector('button[type="submit"]');
  const status = document.querySelector('#feedback');
  let busy = false;
  let canSend = true;
  let active = true;

  function describe(message) {
    error.hidden = !message;
    error.textContent = message;
    if (message) email.setAttribute('aria-invalid', 'true');
    else email.removeAttribute('aria-invalid');
  }
  function edit() {
    if (busy || !canSend) return;
    describe('');
    status.textContent = '';
  }
  async function save(event) {
    event.preventDefault();
    if (busy || !canSend) return;
    if (!email.validity.valid) {
      // Report empty and malformed as distinct errors, so the user knows which one it is
      describe(
        email.value.trim() === ''
          ? '工作邮箱不能为空，请输入工作邮箱'
          : '请输入工作邮箱，例如 name@example.com'
      );
      email.focus();
      return;
    }
    describe('');
    busy = true;
    canSend = false;
    email.readOnly = true;
    form.setAttribute('aria-busy', 'true');
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = '正在发送邀请…';
    const pending = '发送结果未确认，请先查看邀请记录。';
    try {
      const result = await sendInvite(email.value);
      if (!active) return;
      if (result.kind === 'created') {
        status.textContent = '邀请已创建，可查看邀请记录。';
      } else if (result.kind === 'rejected') {
        canSend = true;
        status.textContent = result.message || '未发送，请核对输入。';
        if (result.emailError) {
          describe(result.emailError);
          if (form.contains(document.activeElement)) email.focus();
        }
      } else {
        status.textContent = pending;
      }
    } catch {
      if (active) status.textContent = pending;
    } finally {
      busy = false;
      if (active) {
        form.removeAttribute('aria-busy');
        email.readOnly = !canSend;
        if (canSend) submit.removeAttribute('aria-disabled');
      }
    }
  }
  email.addEventListener('input', edit);
  form.addEventListener('submit', save);
  return () => {
    active = false;
    email.removeEventListener('input', edit);
    form.removeEventListener('submit', save);
  };
}
```

The form asks for a work email and shows `name@example.com` as a format example. While the request runs, the status reads “Sending invitation…” If the outcome is unclear, check the invitation history. Success means “Invitation created. See invitation history.” The fallback for a rejection is “Invitation not sent. Check your input.”

Here only one invitation is demonstrated. Only on receiving an explicit rejection is modification and resubmission allowed. The submit button staying `aria-disabled` after success or an unknown outcome is a single-instance terminal state, and the status region already explains why (created / outcome unconfirmed); a form that can send again must re-enable the button once the terminal state is confirmed and say so — do not copy permanent disabling as a template. When the outcome is unclear, investigating the original record and initiating the next independent invitation belong to subsequent flows; it cannot be inferred from clearing the form that the invitation was not created.

## Negative example

Even reusing the same HTML, the following handling lets consecutive submissions trigger multiple writes. After an explicit rejection input is lost, and a network fault also induces re-sending.

```js
function bindInviteForm(form, sendInvite) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = document.querySelector('#feedback');
    try {
      const result = await sendInvite(form.elements.namedItem('email').value);
      if (result.kind === 'rejected') {
        form.reset();
        status.textContent = '参数错误';
      }
    } catch {
      status.textContent = '发送失败，请重新发送';
    }
  });
}
```

参数错误 means “Invalid parameters.” 发送失败，请重新发送 asks the user to send again after a failure.

## Exceptions and non-applicability

- Immediate search boxes or filter condition bars with no write side effects need no submission duplicate-prevention lock, but should follow `FE-ASYNC-001` to prevent stale queries overwriting current filter results.
- Security-sensitive fields such as passwords, SMS/email one-time passcodes (OTP), and payment security codes are allowed, and usually should, be actively cleared following security policy after validation or submission failure, rather than forcibly preserving plaintext input.
- If native browser constraint-validation bubbles are used as the default scheme for an extremely simple internal tool, their customizability, assistive-technology readability, and ability to echo back custom server errors must still be evaluated.

## Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` extracts the form and handling logic from this rule. Chromium contrasts: validation failure sends no packet, consecutive submissions send only once, the original value is preserved after field rejection, creation is confirmed after correction, and re-sending is forbidden after a lost receipt. The negative example shows two write requests and input loss. The test uses a local HTTP interface and does not actually deliver email.

Product acceptance criteria additionally check cross-field error summaries, focus ownership after the user leaves, cross-tab duplicate prevention, actual server records, and real screen-reader experience.
