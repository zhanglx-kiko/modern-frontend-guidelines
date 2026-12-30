<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# Modern Frontend Guidelines (Lingxiao Edition) — Full English Text

> Version v1.0.0. All 138 rules in full: requirements, rationale, positive and negative examples, exceptions, and verification boundaries. The Chinese text in `handbook/rules/` is authoritative; if the two ever disagree, the Chinese version wins. English sources live in `handbook/rules-en/`, one file per rule, checked for completeness on every build.

# Chapter 01 · General Programming Conventions

## FE-GEN-001 · Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values {#fe-gen-001}

**Level**: Mandatory · **Domain**: GEN

Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.

### Requirements

1. When you mean "use the default only if the value is `null` or `undefined`", use `??` — or `??=` when writing back is allowed — never `||`, so legitimate `0`, `false`, and `""` are not silently overridden.
2. When you mean boolean short-circuiting, or the product explicitly wants falsy values such as `""` and `0` to fall back too, **use `||` or an explicit condition — that is the right tool here**. **Never ban `||` outright, and never bulk-replace boolean expressions or empty-string-filtering `||` with `??`**.
3. When providing a default value for a number obtained externally or by parsing, note that `??` does **not** intercept `NaN`; if the input may produce `NaN`, an explicit numeric check such as `Number.isFinite(value)` must be performed before falling back.
4. When `??` is directly mixed with `||` or `&&`, parentheses must be added to make the grouping explicit. Before using `??=` (ES2021 syntax), confirm the target environment or build chain supports it; on ES2020, transpile it or assign with `??` instead. It may write back to the original object; when reading read-only configuration, use `??`.

**First write out what an empty value means.** When the export copy count may be `0`, `count ?? 1` preserves the choice to disable export. If a nickname must not be blank, first validate the result of `trim()`. Writing both fields as `value || fallback` quietly changes the request, while changing them all to `??` lets a blank nickname through.

### Rationale and typical failure consequences

According to ECMA-262 (17th edition, `13.13 Binary Logical Operators`):

- `a ?? b` evaluates and returns `b` only when `a` is strictly `null` or `undefined`; `0`, `-0`, `0n`, `false`, `""`, and `NaN` are all returned as-is.
- `a || b` applies the `ToBoolean(a)` conversion to `a`, and all falsy values (`false`, `0`, `-0`, `0n`, `""`, `NaN`, `null`, `undefined`) short-circuit into the right-hand default value `b`.

Typical consequences of confusing the two in real front-end engineering include:

- **Boolean switches failing**: the user explicitly passes `{ enableCache: false }`, but if the component writes `options.enableCache || true`, the switch is forcibly overridden back to `true` and turning the feature off completely fails;
- **Legitimate zero values being swallowed**: a pagination index `pageIndex = 0`, a debounce delay `debounceMs = 0`, product stock `stock = 0`, or a discount `discount = 0` is replaced under `value || defaultValue` by a non-zero default, causing out-of-range queries or pricing errors;
- **User-cleared content being unsavable**: the form allows the user to clear a note to `""`, but code written as `draft.note || saved.note` causes the clearing action to be overridden by the old value;
- **Blank titles**. Replacing `userInput.trim() || '未命名'` with `userInput.trim() ?? '未命名'` leaves a blank title when the user enters only spaces. The empty string bypasses the 未命名 (unnamed) fallback.

### Positive example

```ts
export interface SearchOptions {
  pageIndex?: number | null;
  debounceMs?: number | null;
  enableHighlight?: boolean | null;
  emptyPlaceholder?: string | null;
  displayTitle?: string | null;
}

export interface NormalizedSearchOptions {
  pageIndex: number;
  debounceMs: number;
  enableHighlight: boolean;
  emptyPlaceholder: string;
  displayTitle: string;
}

export function normalizeSearchOptions(input: SearchOptions): NormalizedSearchOptions {
  // Compliant 1: fall back only when missing, preserving legitimate 0, false, and the empty string ""
  // Search parameters can afford this leniency: a wrong value falls back like a missing one.
  // Do not copy this for pricing-like fields, where a wrong value should fail loudly.
  const rawPage = input.pageIndex ?? 0;
  const pageIndex = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  const rawDebounce = input.debounceMs ?? 200;
  const debounceMs = Number.isFinite(rawDebounce) && rawDebounce >= 0 ? rawDebounce : 200;

  const enableHighlight = input.enableHighlight ?? true;
  const emptyPlaceholder = input.emptyPlaceholder ?? '暂无结果';

  // Compliant 2: when blank strings must fall back to the default title, keeping || says exactly that
  const trimmedTitle = (input.displayTitle ?? '').trim();
  const displayTitle = trimmedTitle || '默认检索视图';

  return {
    pageIndex,
    debounceMs,
    enableHighlight,
    emptyPlaceholder,
    displayTitle
  };
}
```

The placeholder reads 暂无结果 (no results yet). A blank title falls back to 默认检索视图 (default search view).

### Negative example

```ts
export interface BadOptions {
  pageIndex?: number;
  debounceMs?: number;
  enableHighlight?: boolean;
  customNote?: string;
}

export function normalizeOptionsUnsafe(input: BadOptions, savedNote: string) {
  return {
    // Violation 1: a legitimate 0ms debounce is overridden to 200ms by ||
    debounceMs: input.debounceMs || 200,
    // Violation 2: an explicitly passed false is forced to true by ||
    enableHighlight: input.enableHighlight || true,
    // Violation 3: a note the user deliberately cleared ("") is overwritten by the old note
    customNote: input.customNote || savedNote,
    // Violation 4: mechanically replacing an empty-string-filtering || with ?? means "" can no longer fall back to the default title
    label: (input.customNote ?? '').trim() ?? '无备注'
  };
}
```

After trimming, an empty string never reaches the 无备注 (no note) fallback.

### Exceptions and non-applicability

- Boolean conditions (such as `if (isLoading || hasError)` and the permission combination `isAdmin || isMaintainer`) are standard boolean-logic short-circuits and should use `||`; this rule does not ask you to change them to `??`.
- When the business explicitly treats `""` (or the empty string after `trim()`) as "no display content" and needs to fall back to default display copy, using `trimmed || '默认值'` (default value) is clear and compliant.
- If a numeric field may be neither `null`/`undefined` nor `NaN` or negative, an explicit numeric guard (such as `Number.isFinite(v) && v >= 0`) should be used, because `??` does not intercept `NaN`.

### Verification and coverage boundaries

Check the final request item by item with a missing field, `null`, `0`, `false`, an empty string, and pure spaces. Missing, explicitly cleared, and invalid input should each be handled according to each field's contract.

- **Static slice (`static`, `partial`, `warn`)**: `@typescript-eslint/prefer-nullish-coalescing` warns on `||` fallback for numbers/booleans (`ignorePrimitives: { string: true }` permits intentional empty-string fallback, `ignoreTernaryTests` permits ternary tests), with paired fixtures in `fixtures/lint/`; warnings do not block CI, and each hit must be confirmed against business semantics as mistakenly overriding a legitimate falsy value or intentional fallback, with boundary values still checked in review and unit tests.
- **Testing recommendation**: for public utility functions receiving configuration objects, pagination parameters, boolean switches, and clearable text, explicitly assert the behavior for `0`, `false`, `""`, `null`, `undefined`, and `NaN` in unit tests.

## FE-GEN-002 · Maintain semantic naming, named constants, shallow branching, and intent-focused comments {#fe-gen-002}

**Level**: Recommended · **Domain**: GEN

Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.

### Requirements

1. **Semantic naming**:
   - Identifiers should directly reflect the business concept, behavioral intent, and necessary units of measure: boolean variables and predicates prefer affirmative expressions such as `is*`, `has*`, `can*`, and `should*` (avoid double negation such as `!isNotDisabled`); function names use verb phrases to express the main action; variables and constants carrying time, size, or quantity units carry a unit suffix (such as `timeoutMs`, `maxPayloadBytes`).
   - Avoid obscure abbreviations or information-free placeholder names (such as `info2`, `flag`, `tempObj`, `handleClick2`) outside local micro-scopes.
2. **Name magic values**:
   - Extract raw numeric and string literals that carry business rules, protocol constraints, debounce/timeout thresholds, or cross-location reuse into named constants (defined centrally at the top of the module or in a domain constants module), so that the modification point is unique and the intent self-evident.
3. **Control branch nesting and function responsibility**:
   - For up-front validation, permission checks, and fallback cases, prefer **guard clauses (early return / `continue`)**, keeping the core main flow at a low indentation level; when a single branch mixes multiple unrelated responsibilities, extract a named pure helper function.
4. **Comments explain intent, invariants, and boundaries rather than restating code**:
   - Prefer achieving self-explanation through clear naming and structure; when code contains non-obvious platform differences, concurrency-timing invariants, security boundaries, performance trade-offs, or deliberately retained compatibility behavior, use a short comment to explain **why**, plus the **assumptions and limits**.
   - When refactoring logic, stale comments must be updated or deleted along with it; retaining comments that contradict the implementation is strictly prohibited.

**Distinguish display values from protocol units.** The same written "5 MB" may mean 5,000,000 bytes in the product or 5 × 1024² bytes. First check the server limit, then unify the constant, the prompt, and the boundary samples.

### Rationale and typical failure consequences

Front-end code often faces many contributors, cross-device debugging, and AI agents searching and editing at the same time. Obscure naming, magic numbers scattered everywhere, and multi-layer pyramid nesting significantly raise comprehension and change risk:

- **Magic-value drift**: the same `15000` timeout threshold or `'pending_review'` status literal is copy-pasted into 5 files, and missing one place when requirements change causes silent behavioral inconsistency;
- **Conditional branches out of control**: 4–5 layers of nested `if / else` accompanied by intermediate variables being repeatedly rewritten make it hard for both reviewers and AI to confirm whether all paths cover the cleanup and return-value boundaries;
- **Noisy comments and distorted comments**: restating comments such as `// increment count by 1` add no information, while a comment left outdated after a requirement change directly misleads later maintainers into making wrong changes.

### Positive example

```ts
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

export interface UploadCandidate {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly isVirusScanPending: boolean;
}

export type ValidationOutcome =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

export function validateAttachmentCandidate(candidate: UploadCandidate | null): ValidationOutcome {
  if (candidate === null) {
    return { ok: false, reason: '请先选择待上传文件' };
  }

  if (candidate.isVirusScanPending) {
    return { ok: false, reason: '文件安全扫描尚未完成，请稍后提交' };
  }

  // A MIME allowlist check alone is no substitute for server-side magic-number validation; here it only gives fast feedback before submit
  if (!ALLOWED_MIME_TYPES.has(candidate.mimeType)) {
    return { ok: false, reason: `不支持的文件类型：${candidate.mimeType}` };
  }

  if (
    !Number.isSafeInteger(candidate.sizeBytes) ||
    candidate.sizeBytes <= 0 ||
    candidate.sizeBytes > MAX_ATTACHMENT_BYTES
  ) {
    return { ok: false, reason: '文件大小须大于 0 且不超过 5 MiB' };
  }

  return { ok: true };
}
```

The messages ask the user to choose a file, wait for the security scan, select a supported file type, or provide a file larger than zero bytes and no larger than 5 MiB. The type error includes the rejected MIME type.

### Negative example

```ts
// Violation 1: vague parameter, field, and return-value names; the nesting pyramid makes boundaries hard to trace
// Violation 2: the magic byte count 5242880 and type strings are scattered through the branches
// Violation 3: useless comments that restate the syntax do not help anyone understand the business boundaries
export function check(d: { n?: string; t?: string; s?: number; f?: boolean } | null): boolean {
  // If d exists
  if (d) {
    // If f is not true
    if (!d.f) {
      if (d.t === 'application/pdf' || d.t === 'image/png' || d.t === 'image/jpeg') {
        if (d.s && d.s > 0) {
          if (d.s <= 5242880) {
            return true;
          } else {
            return false;
          }
        }
      }
    }
  }
  return false;
}
```

### Exceptions and non-applicability

- This rule is a recommended-level rule; extracting natural arithmetic bases such as `0`, `1`, and `100` into counterproductive constants of the `const ONE = 1` kind is not encouraged.
- Domain-common single-letter variables in algorithm implementations (such as matrix rows/columns `i`/`j`, two-dimensional coordinates `x`/`y`, and the Bézier curve parameter `t`) and field names strictly aligned with back-end/third-party protocols do not need to be forcibly renamed.
- A public API of an externally released library may be supplemented with concise JSDoc explaining the contract and error-throwing conditions; a highly self-evident short internal function does not need a formal comment template forced onto it.

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: although static complexity metrics (such as cyclomatic complexity and maximum nesting depth) can serve as local auxiliary hints, they cannot measure whether an identifier fits the real business semantics, whether a constant name is accurate, or whether a comment is outdated.
- **Review focus**: in PR review and refactoring acceptance, focus on checking new public API naming, convergence of unit-bearing constants, early-return clarity, and the consistency of boundary comments with the current code.

## FE-GEN-003 · Separate repeatable decisions from commands {#fe-gen-003}

**Level**: Recommended · **Domain**: GEN

Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome.

### Requirements

If button availability, preview, and final submission depend on the same condition, extract a read-only predicate. Inputs that change the result, such as time and a permission snapshot, are explicitly provided by the caller. A predicate must not clear a draft, send a request, consume a quota, or pop up a notification.

Put writes at an entry point with clear intent. If a write already has a success receipt, a subsequent list-refresh failure retries only the read, and the refresh failure's reason is carried out for reporting or display rather than reduced to a stale flag. For a timeout of the write itself, verify the result per `FE-API-002`.

### Rationale and typical failure consequences

Both rendering and form validation may execute many times. Putting a deduction into `canReserve` means opening the preview may exhaust the stock. Wrapping the write and the refresh into the same layer of failure prompt guides the user to place a duplicate order.

### Positive example

```ts
export function canReserve(remaining: number, amount: number) {
  return (
    Number.isSafeInteger(remaining) &&
    remaining >= 0 &&
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount <= remaining
  );
}

// The caller already limits concurrency per FE-API-002; the reservation takes effect only once success is confirmed.
export async function reserveAndRefresh(
  reserve: () => Promise<string>,
  reload: () => Promise<void>
) {
  const receipt = await reserve();
  try {
    await reload();
    return { receipt, stale: false };
  } catch (error) {
    // Show the receipt and offer "Refresh list"; keep the failure reason for reporting — do not swallow it
    return { receipt, stale: true, refreshError: error };
  }
}
```

### Negative example

```ts
function canReserve(stock: { remaining: number }, amount: number) {
  if (stock.remaining < amount) return false;
  stock.remaining -= amount; // Deducts every time the button state is evaluated
  return true;
}
```

### Exceptions and non-applicability

The same operation may be completed within one short function. When reading and writing really do need to be linked, execute them inside the command and mark the effect, avoiding separate implementations at multiple entry points.

### Verification and coverage boundaries

Run preview and validation consecutively; the stock should remain unchanged. Let the refresh fail after the write succeeds, then click recovery; the write should still have happened only once.

This repository does not automatically determine whether a business function writes; callers and actual side effects need to be traced.

## FE-GEN-004 · Share policies that change together {#fe-gen-004}

**Level**: Recommended · **Domain**: GEN

Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently.

### Requirements

First list the callers' inputs, failure handling, and the owner of the rule. If two places both determine the same refund deadline, have both call the same domain predicate. If an avatar and a report attachment happen both to have size limits, they may share the byte validation while each retaining its own limit.

A new wrapper should explain the conversion, constraint, or isolation responsibility it undertakes. Prefer to remove or shrink a helper layer that only forwards, renames, or needs a page name passed in before it can decide each step.

### Rationale and typical failure consequences

If two limits that are both 2 MiB are merged, relaxing report uploads unexpectedly relaxes the avatar limit as well. Conversely, if preview and sending each hard-code their own copy of the limit, they may give opposite results exactly at the limit.

### Positive example

```ts
const avatarLimitBytes = 2 * 1024 ** 2;
const reportLimitBytes = 2 * 1024 ** 2;

function withinLimit(bytes: number, limit: number) {
  return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= limit;
}
export const fitsAvatar = (bytes: number) => withinLimit(bytes, avatarLimitBytes);
export const fitsReport = (bytes: number) => withinLimit(bytes, reportLimitBytes);
// Report preview and sending share the same fitsReport check; neither duplicates the limit
export const reportEntryPoints = { preview: fitsReport, send: fitsReport };
```

### Negative example

```ts
const globalFileLimit = 2 * 1024 ** 2;
const fits = (size: number) => Number.isSafeInteger(size) && size > 0 && size <= globalFileLimit;
const genericCheck = (size: number) => fits(size);
export const fitsReport = genericCheck;
export const fitsAvatar = genericCheck;
```

### Exceptions and non-applicability

A third-party adapter or a stable public entry point may deliberately remain very thin. If the forwarding layer really does isolate a vendor implementation, retain the call contract and replacement tests.

### Verification and coverage boundaries

Raise only the report limit to 4 MiB and check that a 3 MiB file is still rejected for the avatar and passes at both report preview and sending.

Duplication tools cannot judge whether rules share the same source; this repository relies on scenario review.

## FE-GEN-005 · Stop when a required decision is missing {#fe-gen-005}

**Level**: Mandatory · **Domain**: GEN

Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write.

### Requirements

When data required to decide whether deletion, publishing, or deduction is allowed is missing, the corresponding write must be stopped. Distinguish not-yet-loaded, load failure, explicit denial, and an allow decision, and provide a re-fetch entry point for recoverable states. A decision that belongs to another object is stale, full stop; do not fold it into loading or retry. Using `?.`, a loose negation condition, or a non-null assertion to treat the unknown as success is prohibited.

The operation entry point re-checks the current object and state. Permission comes from a validated response matching the current session, and the server must still check the request itself.

### Rationale and typical failure consequences

The page switches from item A to item B, and B's permission has not yet returned. `canDelete !== false` also holds for `undefined`, so a mistakenly allowed operation initiates a request on the wrong object.

### Positive example

```ts
type Access =
  | { state: 'loading'; id: string }
  | { state: 'error'; id: string }
  | { state: 'ready'; id: string; canDelete: boolean };

export function deleteAction(id: string, access: Access) {
  if (access.id !== id) return 'stale'; // That conclusion belongs to another object and is stale: re-fetch; do not report it as loading
  if (access.state === 'error') return 'retry';
  if (access.state === 'loading') return 'loading';
  return access.canDelete ? 'confirm' : 'denied';
}
```

### Negative example

```ts
export function mayDelete(access?: { canDelete?: boolean }) {
  return access?.canDelete !== false;
}
```

### Exceptions and non-applicability

Non-critical display information may be omitted or fall back to a default. For example, a placeholder image may substitute for a missing avatar, provided that identity or permission is not decided on that basis.

### Verification and coverage boundaries

Test in sequence: not yet returned, denial, failure, an allow decision for another object, and an allow decision for the current object. Only the last kind may enter confirmation, and write requests before confirmation are all zero. A decision for another object should prompt a re-fetch, not show as loading or retry.

This repository is not connected to a business permission service; states and request records need manual verification.

# Chapter 02 · HTML, Semantics, and DOM

## FE-HTML-001 · Explicitly declare the type attribute on buttons inside ordinary business forms {#fe-html-001}

**Level**: Mandatory · **Domain**: HTML

Always declare an explicit type ("submit", "button", or "reset") on every <button> associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.

### Requirements

1. A `<button>` inside a `<form>` element, or associated with a form through the `form="<form-id>"` attribute, **must declare a valid `type` explicitly**:
   - The primary action button that submits the form declares `type="submit"`;
   - Buttons performing non-submit actions such as clearing conditions, cancelling, switching filters, collapsing a panel, or retrying a request declare `type="button"`;
   - Declare `type="reset"` only when the business really needs the browser's native form-reset semantics (and assess the risk of accidental activation).
2. A reusable UI button component that may be reused inside a form container (such as a filter chip, a clear icon button, or a password visibility toggle) must explicitly render `type="button"` by default, so that embedding the component in a `<form>` does not turn it into a submit action by default.
3. Never rely on the browser's implicit `Auto` state inference for a missing or invalid `type` value to serve as a submit button.

### Rationale and typical failure consequences

Under the WHATWG HTML Standard (4.10.6 The `button` element), when a `<button>`'s `type` attribute is missing or has an invalid value, its default state is **`Auto`**. The browser treats the button as a **submit button** when:

- `type` is in the `Submit Button` state; or
- `type` is in the `Auto` state, **neither** the `command` nor the `commandfor` content attribute is declared (the presence of either one defeats this item), and the parent node is not a `<select>`.

**Do not flatly claim that "every `<button>` missing `type` is always a `submit`"**: if the button is not inside a form and has no associated `form` attribute, activating it submits no form; if the button uses either of the standard `command` and `commandfor` attributes, or its parent node is a `<select>`, it is not a submit button in the `Auto` state either; among these, it is inert only when it is the first element child of the `<select>`, the content model also permits only that position, and placing it in a non-first position is itself a violation.

In an ordinary business form, however, once a developer forgets to write `type="button"` on a "clear", "cancel", "retry", or "filter switch" button inside a `<form>`, those buttons fall into the `Auto` -> `submit button` path, causing typical consequences such as:

- Clicking "clear conditions" or "cancel" unexpectedly fires the form `submit` event, causing a full-page refresh, an unexpected query string appended to the URL, or a duplicate business request;
- Under WHATWG HTML `4.10.22.2 Implicit submission`, a form's **default button** is the first `submit button` in document tree order belonging to that form (its `form owner`). In a user agent that supports implicit submission (for example, pressing `Enter` while a single-line text-like control has focus), if the form has a default button and that button has activation behavior and is not `disabled`, the browser dispatches a click event to that default button; a disabled default button does not submit. If there is no default button, the algorithm counts the form's blocking fields. If there are more than one, it does not submit. Otherwise it submits the form from the form itself. This does not require exactly one field, and it does not require the triggering source to be that field. Blocking fields are `<input>` elements in the `Text`, `Search`, `URL`, `Telephone`, `Email`, `Password`, `Date`, `Month`, `Week`, `Time`, `Local Date and Time`, and `Number` states. So once an auxiliary button missing `type="button"` sits before the primary submit button in the document tree, it wrongly takes over the form's default-button position, and pressing `Enter` in an input that supports implicit submission triggers the auxiliary button instead of the primary submit action (different input controls and user agents differ in implicit-submission support, so do not claim that pressing `Enter` in any control triggers submission).

### Positive example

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

### Negative example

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

### Exceptions and non-applicability

- Clicking a toolbar button that is independent of any `<form>` and has no `form` attribute set does not trigger form submission, but explicitly writing `type="button"` is still recommended, to avoid introducing a hazard if a later refactor moves it into a `<form>`.
- For a button explicitly using either of the WHATWG HTML `command` and `commandfor` attributes, the standard provides that its `Auto` state does not act as a submit button, and it may be written according to that attribute combination's native semantics (the invocation target must still satisfy requirements such as `commandfor`). Check first that the target engine implements this mechanism; behavior differs where it does not.
- A `<button>` whose parent node is a customized `<select>` does not count as a submit button in the `Auto` state; only the first element child is inert and conforms to the content model, while non-first placement is a content-model violation and cannot use this exception as a pass. Customizable select needs the same target-engine support check.

### Verification and coverage boundaries

- **Real browser verification (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` listens for the form `submit` event in real Chromium and verifies that clicking and keyboard-triggering the level filter and clear buttons in the `Rule Explorer` form do not cause an unexpected form submission.
  Move the external "export" button in front of the form, first look at the actual `button.form`, then verify the default action with Enter. If export is not a submit, it should not take over the default submit position of "query". When listening for `submit`, check `event.submitter`; do not only look at whether the page navigated.

- **Static-check slice (`static`, `partial`)**: a JSX native `button` missing `type`, or with an invalid `type` literal, is blocked by a `no-restricted-syntax` selector in `eslint.config.mjs` (`command`/`commandfor` and spread are allowed). Vue templates are checked by `vue/html-button-has-type`, Angular templates by `@angular-eslint/template/button-has-type`, and Svelte templates by `svelte/button-has-type`, with positive/negative fixtures under `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: custom Button components, plain HTML templates, and the actual value of `type={variable}` cannot be checked; form ownership still needs code review.

## FE-HTML-002 · Prefer native semantic interactive elements with programmatic names, roles and true states {#fe-html-002}

**Level**: Mandatory · **Domain**: HTML

Use native <button>, <a href>, and form controls instead of clickable <div>/<span> pseudo-buttons. Give input controls a programmatic name, preferably an associated <label>; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states.

### Requirements

1. **Prefer native semantic elements for interactive controls; never use a non-semantic `<div>`/`<span>` as a pseudo-button or pseudo-link**:
   - An **action** that changes in-page state, submits, opens or closes a dialog, switches a filter, or copies must use a native `<button>` (and, in a form context, declare `type` explicitly per `FE-HTML-001`);
   - **Navigation** that jumps to a target URL, locates an anchor, or supports right-click "open in new tab" must use an `<a href="...">` with a valid `href`; do not use `<a href="#">` or an `<a>` without `href` as a button;
   - For form interactions such as selection, input, and switches, prefer native `<input>`, `<select>`, `<textarea>`, and `<fieldset>`/`<legend>` combinations.
2. **A form control that takes user input must have a programmatic name, preferably through an associated `<label>`** (`type="hidden"` cannot be labeled, so do not force a label onto it; `submit`/`button`/`reset`/`image` take no label and are named by `value`/`alt`):
   - Prefer explicit association (`<label for="field-id">` paired with a unique `id="field-id"` in the same tree) or implicit wrapping (`<label>字段名 <input ... /></label>`, where 字段名 means “Field name”); in compact layouts `aria-labelledby` pointing at existing visible text is an equivalent name, but do not use it to dodge a label you could simply write;
   - When the same component is rendered multiple times on a page (for example a multi-row list form or multiple micro-frontend/SSR instances), generate a unique `id` (such as a framework `useId` or a scope prefix) to prevent a `for`/`id` conflict from making a click on the second row's label focus the first row's input;
   - **Never use `placeholder` alone as a substitute for a label or programmatic name**; an icon-only button must provide a programmatic accessible name (such as `aria-label` or visually hidden `.sr-only` text).

3. **Controls must have a programmatically determinable name, role, and actual state**:
   - Prefer naming with a visible label. When there is a visible text label, make the accessible name contain that text and preferably start with the visible text (WCAG 2.5.3 Label in Name), so voice control can match what the user sees; do not let a button read "Download" while its `aria-label` says "Get attachment";
   - Repeated rows may add the object to the name (such as "Download invoice for order A17"), icon-only buttons must have a name explaining their purpose, and decorative icons use `aria-hidden="true"` so they are not read out redundantly;
   - Expose selected, expanded, and invalid states truthfully through native attributes (`checked`, `disabled`, `aria-expanded`, `aria-invalid`, `aria-selected`, and the like) as the actual control requires; composite-widget pattern details are covered by `FE-A11Y-004`, `FE-A11Y-005`, and `FE-A11Y-008`; not distinguishing state by color alone and contrast are covered by `FE-A11Y-006`.

**Check the rendered result first.** `for` resolves to the first element with a matching `id` in the same tree. If the first match is an ordinary `div`, a later input with the same name will not be associated either. Writing "Edit" on every row of a list makes it hard for readers to tell which object it acts on. Keep the visible action word and complete the name with the row title, for example "Edit the April report". Inputs in multiple instances each need a unique `id`; do not let the second row's `label` point at the first row.

### Rationale and typical failure consequences

Native `<button>`, `<a href>`, and `<label>` come with a complete interaction protocol in browser engines and assistive technologies out of the box, while hand-simulating with a `<div>` easily omits key behaviors:

- **Keyboard users cannot operate it at all**: a `<div onclick="...">` is by default neither in the `Tab` focus sequence nor responsive to `Enter`/`Space` activation, and does not support the `disabled` attribute to prevent activation, directly violating WCAG 2.2 SC 2.1.1;
- **Assistive-technology role and name are missing**: screen readers and voice-control software cannot recognize a bare `<div>` as a clickable button, nor announce to visually impaired users the purpose of an input with no associated `<label>`;
- **Click target degrades**: under WHATWG HTML 4.10.4, after a `<label>` is associated, the browser can focus the input or toggle the checkbox/radio following platform conventions; without the association, mobile users and users with fine-motor impairments are forced to aim precisely at a tiny checkbox;
- **`placeholder` cannot replace a label**: the `placeholder` disappears as soon as the user types the first character, so they forget the field's meaning when proofreading, and its default contrast is often insufficient.

### Positive example

```html
<form id="member-filter-form" novalidate>
  <div class="field-group">
    <label for="member-keyword">成员姓名或邮箱</label>
    <!-- A filter keyword is not a sign-in field: turn autofill off so the browser does not fill account details into it -->
    <input
      id="member-keyword"
      name="keyword"
      type="search"
      placeholder="例如：zhang@example.com"
      autocomplete="off"
    />
  </div>

  <fieldset>
    <legend>成员状态</legend>
    <label>
      <input type="checkbox" name="onlyActive" value="1" />
      仅显示在职成员
    </label>
  </fieldset>

  <div class="action-bar">
    <!-- In-page actions use a native button with an explicit type -->
    <button type="submit">应用筛选</button>
    <button type="button" data-action="reset">重置条件</button>
    <button type="button" aria-label="导出当前筛选结果">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16">
        <path
          d="M8 2v8m0 0L5 7m3 3 3-3M3 13h10"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
        />
      </svg>
    </button>

    <!-- The visible text starts the accessible name; repeated rows add the object to tell them apart, and the decorative icon is not read out -->
    <button type="button" aria-label="下载订单 A17 的发票">
      <span aria-hidden="true">↓</span> 下载
    </button>

    <!-- Page navigation uses a native link with a real URL -->
    <a href="/docs/member-roles">查看权限说明</a>
  </div>
</form>
```

Enter a 成员姓名或邮箱 (member name or email), for example `zhang@example.com`. Under 成员状态 (member status), 仅显示在职成员 limits the list to active members. 应用筛选 applies the filters and 重置条件 resets them.

The icon button exports the filtered results. The visible 下载 (download) starts the accessible name 下载订单 A17 的发票 (download the invoice for order A17). 查看权限说明 opens the permissions guide.

### Negative example

```html
<div class="bad-filter-form">
  <!-- Violation 1: placeholder alone as the label, with no associated <label>; once text is entered, nothing labels the field -->
  <input type="text" placeholder="请输入成员姓名或邮箱" />

  <!-- Violation 2: bare div/span with click handlers impersonating buttons and navigation; not Tab-focusable and without button/link semantics -->
  <div class="btn-primary" onclick="submitFilter()">应用筛选</div>
  <span class="btn-link" onclick="location.href='/docs/member-roles'">查看权限说明</span>

  <!-- Violation 3: visible text and accessible name diverge, so voice control cannot match what is seen -->
  <button type="button" aria-label="获取附件">下载</button>

  <!-- Violation 4: the icon-only control has no accessible name, and <a href="#"> is misused as a reset action -->
  <a href="#" onclick="resetFilter(); return false;">
    <svg width="16" height="16" viewBox="0 0 16 16"></svg>
  </a>
</div>
```

The placeholder asks for a member name or email. 应用筛选 (apply filters) and 查看权限说明 (view permission details) imitate native controls. The button says 下载 (download), but its accessible name is 获取附件 (get attachment).

### Exceptions and non-applicability

- When a requirement really needs a composite interactive control that native HTML does not yet cover (such as a multi-column TreeGrid or a custom Combobox supporting asynchronous search), a non-native container may be used, provided the WAI-ARIA APG keyboard and role specifications are strictly followed and real browser keyboard tests are added.
- Inside an extremely compact toolbar or table cell, if the interface context already clearly indicates the input's purpose through a table header or an adjacent heading, a `.sr-only` visually hidden `<label>` or `aria-labelledby` associating existing visible text is allowed, but a missing programmatic accessible name is still prohibited.

### Verification and coverage boundaries

Copy two rows and swap their order. Clicking the second row's label should focus only that row's input, and keyboard-activating that row's action should change only the corresponding record. Check whether the accessible name conveys both the action and the object.

- **Real browser test (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` uses `page.getByLabel('检索规则（中文、英文或规则编号）')` (“Search rules by Chinese text, English text, or rule ID”) in Chromium to verify the search box's `<label>` association, and verifies through the natural `Tab` key order and `Space`/`Enter` activation that the native `<button>` elements in the `Rule Explorer` sample are focusable and operable.
- **Static-check slice (`static`, `partial`)**: placeholder `href="#"` / `href=""` and an `a` without `href` carrying `onClick` as a button are blocked by selectors, with paired fixtures in `fixtures/lint/`. Angular templates also enable `@angular-eslint/template/click-events-have-key-events` to flag click handlers without keyboard events.
- **Manual-review boundary (`manual`)**: the keyboard path for a `div` pseudo-button that has a `role` cannot be checked. A `div`/`span` with `onClick` and no `role` is blocked by a selector, and Angular template clicks without keyboard events are flagged by `click-events-have-key-events`. Label association cannot be checked. The sample E2E covers only the `Rule Explorer` page. Multi-instance `id` uniqueness, icon-only button naming, composite ARIA controls, and the real screen-reader experience (NVDA / VoiceOver / JAWS, not actually tested in this repository) in a business project must be covered by code review and dedicated accessibility testing.

## FE-HTML-003 · Use headings to expose the page structure {#fe-html-003}

**Level**: Recommended · **Domain**: HTML

Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move.

### Requirements

First write an outline that still reads clearly away from the layout. A business page uses `main` to mark the body, the main heading states the object being handled, sibling regions use sibling-level headings, and expanding a subtopic goes one level deeper at a time. Adjust font size with CSS; avoid choosing a heading level by appearance.

When reusing a "payment records" section, the page supplies the appropriate heading element or level. If on a narrow screen the summary is moved before the table, the DOM order and keyboard path should be checked along with it.

### Rationale and typical failure consequences

If every card carries its own top-level heading, readers can hardly tell from the heading list how orders, payments, and refunds are nested. Merely bolding a passage of text makes heading navigation skip the whole passage.

### Positive example

```html
<main>
  <h1>订单 A17</h1>
  <section>
    <h2>付款记录</h2>
    <h3>首次付款</h3>
    <p>已到账 200 元</p>
  </section>
  <section>
    <h2>配送地址</h2>
    <p>待确认</p>
  </section>
</main>
```

Under 订单 A17 (order A17), 付款记录 (payment history) lists 首次付款 (first payment) and 已到账 200 元 (200 yuan received). 配送地址 (delivery address) says 待确认 (awaiting confirmation).

### Negative example

```html
<main>
  <div class="title">订单 A17</div>
  <h4>付款记录</h4>
  <h1>首次付款</h1>
  <h5>配送地址</h5>
</main>
```

The headings jump from 付款记录 (payment history) to 首次付款 (first payment) and 配送地址 (delivery address). 订单 A17 (order A17) lacks a heading.

### Exceptions and non-applicability

A purely layout container does not need a heading artificially added. When ending a deep subsection you may return directly to the previous or a higher level, for example from a third-level subsection back to the next second-level topic.

### Verification and coverage boundaries

Read only the headings and levels and confirm that "first payment" belongs to "payment records". Collapse the payment section and expand it again, and check that "delivery address" is still at the same level as the payment section.

This repository has no checker that automatically judges how content nests; check it against the copy and the accessibility tree.

## FE-HTML-004 · Provide alternatives that preserve the purpose of media {#fe-html-004}

**Level**: Mandatory · **Domain**: HTML

Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives.

### Requirements

When an image carries information or an independent action, its alternative content must convey equivalent information or the action's purpose. Inside a link that already has a complete visible name, a purely decorative image uses `alt=""`. When the image is the only entry point, give the link's purpose. A chart provides the conclusion and the underlying data in a form people can get at; do not pile up every coordinate. Put the conclusion in the alt and the data in the figcaption, and do not write the same sentence twice, or a screen reader will read it twice in a row.

Provide alternatives according to media type and target level. A pre-recorded synchronized video containing essential speech needs synchronized captions (1.2.2), including non-speech information that affects understanding; live synchronized media needs real-time captions under 1.2.4 (AA). Steps conveyed only visually get a supplementary description, and when a pre-recorded video's visuals carry information the audio track does not, add audio description or an equivalent media alternative under 1.2.5 (AA), such as a text version covering the on-screen steps; captions alone do not cover that. Pure audio gets equivalent text.

### Rationale and typical failure consequences

Calling a download icon a "blue arrow" does not explain what happens on activation. Writing only "image" for a trend chart means that even if readers know there is a chart here, they cannot tell which month was anomalous.

### Positive example

```html
<a href="/report/7"> <img src="/icons/report.svg" alt="" />查看七月报表 </a>
<figure>
  <img src="/charts/q3.svg" alt="七月退款最多，八月起逐月回落" />
  <figcaption>第三季度退款笔数，七月 12 笔，八月 8 笔，九月 3 笔。</figcaption>
</figure>
<video controls src="/training.mp4">
  <track kind="captions" src="/training.zh.vtt" srclang="zh" label="简体中文" default />
</video>
<!-- The transcript includes the on-screen steps, supplying visual information captions alone cannot convey -->
<p><a href="/training-transcript">培训视频文字版（含画面步骤）</a></p>
```

The link says “View the July report.” The chart description says refunds peaked in July and fell each month from August. The caption gives the Q3 counts of 12, 8 and 3 for July, August and September. The video offers 简体中文 (Simplified Chinese) captions and a transcript that includes on-screen steps.

### Negative example

```html
<a href="/report/7"><img src="/icons/report.svg" alt="" /></a>
<img src="/charts/q3.svg" alt="q3.svg" />
<!-- This clip is a walkthrough, but it has no synchronized captions -->
<video controls src="/training.mp4"></video>
```

### Exceptions and non-applicability

A decorative illustration does not need narration. If the media itself is an alternative to existing text and is clearly marked as such, check the specific exemption under the applicable success criterion; do not omit it merely because there is copy nearby.

### Verification and coverage boundaries

With images turned off, locate the report link and read each month's data. Play muted with captions on, then listen to the audio track only, and confirm that key operations and warnings remain understandable.

This repository contains no playable media or caption tracks; the example paths must be replaced with real assets, and checking attributes cannot prove that semantics or timing are correct.

- **Static checks (`static`, `partial`)** flag missing `alt` attributes on `img` elements in JSX (`no-restricted-syntax`), Vue templates (`vue/no-restricted-syntax`) and Angular templates (`@angular-eslint/template/alt-text`). Decorative images can use `alt=""`. The JSX selector allows spread attributes, and the Vue selector accepts `:alt` and object bindings with `v-bind`. See the paired examples in `fixtures/lint/`. Reviewers still need to assess the quality of the alternative text, verify video captions and check images in Svelte templates.

## FE-HTML-005 · Keep row links separate from actions {#fe-html-005}

**Level**: Mandatory · **Domain**: HTML

Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace.

### Requirements

Do not put an independent button inside a link, or embed other interactive controls inside a button. Place the heading link and the action button side by side. With delegated listening, walk up from the actual click target to find the action, then check which row and list it belongs to. `aria-pressed` expresses state; it cannot be used to identify the favorite action.

Call `preventDefault()` only when taking over the browser's default action, and confirm that the event is cancelable and the listener is not passive. `stopPropagation()` does not cancel navigation, nor does it stop the remaining listeners on the same node during the same dispatch.

### Rationale and typical failure consequences

Wrapping a whole row as a link and then embedding a "favorite" button leaves the content model invalid even if event handling happens to match mouse expectations. Checking only `event.target.dataset` may also give different results when clicking the button text versus an inner icon.

### Positive example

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

### Negative example

Matching only `button[aria-pressed]` also picks up other toggle buttons in the same row. Judging only `action.closest('ul')` also crosses an inner `ol` and counts an inner action toward the outer level. The link below also directly embeds a button.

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

### Exceptions and non-applicability

A link may contain non-interactive text and images. Where Shadow DOM is involved, events may be retargeted, so check ownership through an event explicitly emitted by the component or an appropriate event path.

### Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` clicks the text and the icon in Chromium and presses Enter and Space separately, checking that each toggles only once, the name is unchanged, the state is visible, and the URL is unchanged. An inner `ul`, `ol`, and other actions in the same row may bubble normally; the outer level does not handle them. Pressing Enter to open the heading link navigates only once. Favoriting toggles only locally; server writes and cross-component events need separate verification.

- **Static-check slice (`static`, `partial`)**: interactive controls (`button`/`a`/`input`/`select`/`textarea`) nested inside a JSX `a`/`button` are blocked by a selector, with paired fixtures in `fixtures/lint/`; event propagation and default behavior, and cross-component nesting, cannot be checked and still need browser tests and review.

## FE-HTML-006 · Route submission through the form {#fe-html-006}

**Level**: Recommended · **Domain**: HTML

Use a shared submit handler and preserve the submitter and native validation when submitting from another control.

### Requirements

Put submission logic at the form's `submit` entry point. When direct association is possible, prefer a native submit button; if it sits outside the form, specify `form`. When a script really needs to submit on the user's behalf, prefer `requestSubmit(submitButton)` to preserve validation, the submit event, and button semantics. If you pass an argument, it must be a submit button owned by this form: anything else throws a `TypeError`, and a button owned by another form throws a `NotFoundError`.

When the same form has multiple actions, check `event.submitter`, including when it is `null`. If assembling the request manually, check whether the button's name and value are sent per the contract. Decide whether to take over navigation first, then start asynchronous work.

### Rationale and typical failure consequences

Validating only on the button's `click` misses submission paths that bypass that button. Calling `form.submit()` directly skips the form's `submit` listeners, including the duplicate-submission prevention logic inside them.

### Positive example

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

### Negative example

```html
<form id="lookup" action="/reports">
  <label for="ref">报表编号</label>
  <input id="ref" name="ref" required />
  <button type="button" onclick="this.form.submit()">查询</button>
</form>
```

查询 (look up) submits the 报表编号 (report ID) through `form.submit()`.

### Exceptions and non-applicability

When saving an incomplete draft, validation may be skipped by putting `formnovalidate` on the draft button alone. Do not bypass it with `form.submit()`: that skips the `submit` listeners too, including any duplicate-submission guard inside them. Confine the exception to the draft action, check the default-button order, and ensure the real submission remains fully constrained.

### Verification and coverage boundaries

Clicking with an empty value should be stopped by native validation. After entering A17, click, press Enter in a browser supporting implicit submission, and call requestSubmit with the button respectively; each time only one request with the correct action is sent.

Existing non-submit-button tests do not cover the multi-entry submission here; verify it on the business page.

# Chapter 03 · CSS, Modern Layout, Responsive Design, and Styling Engineering

## FE-CSS-001 · Disallow meaningless duplicate ordinary property declarations in CSS blocks {#fe-css-001}

**Level**: Mandatory · **Domain**: CSS

Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.

### Requirements

1. Within a single ordinary CSS declaration block, **duplicate property declarations with the same value are prohibited**, and **non-consecutive duplicate property declarations separated by other properties are also prohibited**.
2. When a progressive-enhancement fallback for older browsers is actually needed (for example falling back to `100vh` when `100dvh` is unsupported, or to a plain color value when `color-mix()` is unsupported), the fallback declaration and the target declaration **must be written adjacently with different values**, keeping the fallback value first and the modern syntax after it. Note that `color: red; color: var(--x)` is not such a fallback: if `--x` is invalid, the later declaration becomes `unset` at computed-value time and does not revert to `red`; put the fallback inside `var(--x, red)`.
3. This repository enforces this automatically in Stylelint 18 through `declaration-block-no-duplicate-properties` configured with `ignore: ['consecutive-duplicates-with-different-values']`.

### Rationale and typical failure consequences

The CSS cascading specification (CSS Cascading and Inheritance Level 5) permits properties with the same name in the same declaration block and decides the final effective value by source order and parse validity; duplicate declarations are therefore not a CSS syntax error. In real front-end engineering, however, meaningless duplicate declarations usually arise from merge-conflict residue, copy-paste mistakes, or omissions when editing long style blocks, and they cause:

- A developer edits a property at the top of the block only to have it silently overridden by a leftover declaration at the bottom of the block, multiplying troubleshooting cost;
- Repeatedly writing the same property increases style size and reading noise;
- Scattering fallback declarations at different positions in the declaration block, so that a later maintainer deletes one of them by mistake or reverses their order, so the fallback stops working.

### Positive example

```css
/* No duplicate declarations; each one has a single job */
.rule-card {
  display: grid;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid #d0d7de;
}

/* Compliant fallback: back-to-back declarations with different values; old engines ignore dvh and keep vh */
.rule-viewport-shell {
  min-height: 100vh;
  min-height: 100dvh;
  color: #1f2328;
}
```

### Negative example

```css
/* Counterexample 1: duplicate property declarations with the same value */
.rule-badge-same {
  padding: 0.25rem 0.5rem;
  padding: 0.25rem 0.5rem;
  font-weight: 600;
}

/* Counterexample 2: non-consecutive duplicate declarations; the later one silently overrides the earlier */
.rule-panel-nonconsecutive {
  padding: 1rem;
  border: 1px solid #d0d7de;
  padding: 1.5rem;
}
```

### Exceptions and non-applicability

- Adjacently written browser-degradation fallbacks with different values (such as old unit/new unit, static color value/modern color function) are an explicitly permitted exception. A vendor-prefixed property and its standard counterpart are two different properties, so they never counted as duplicates and need no exception here; likewise a `var()` fallback does not come from writing two declarations, so put the fallback inside `var(--x, red)`.
- CSS custom properties (`--token-name`) belong to the same declaration-block syntax as ordinary properties; if consecutive different values are used locally as a fallback or theme override, the intent must be confirmed in review; when using preprocessors such as Sass/Less, conditional compilation or mixin expansion may produce duplicate properties invisible in the static source, so the compiled output must be checked together with manual review.
- Properties with the same name inside `@supports` or media-query blocks sit in different declaration blocks and are not subject to this rule's single-block duplicate check.

### Verification and coverage boundaries

After retaining consecutive declarations, also check the computed value actually adopted by the target browser. When both declarations can be parsed, the later value usually wins. If a value becomes invalid only after custom-property substitution, do not expect the browser to reselect the earlier declaration.

- **Static check (`static`)**: `stylelint.config.mjs` enables `declaration-block-no-duplicate-properties` (`ignore: ['consecutive-duplicates-with-different-values']`) on Stylelint 18.2.0, and `scripts/verify-fixtures.mjs` verifies, through the Stylelint Node API, the compliant sample (including consecutive fallbacks), the same-value duplicate negative example, and the non-consecutive duplicate negative example.
- **Coverage boundaries and manual review (`manual`)**: Stylelint cannot judge whether an author writing two different values consecutively (for example `font-size: 14px; font-size: 16px;`) is an intentional compatibility fallback or a refactoring leftover error; at the same time, preprocessor variable-expansion results are outside the coverage of source-level CSS checks and still require confirmation by manual code review.

## FE-CSS-002 · Disallow shorthand properties overriding longhand properties in the same block {#fe-css-002}

**Level**: Mandatory · **Domain**: CSS

Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003.

### Requirements

Responsive reflow at 320px is covered by the main rule `FE-A11Y-003`; this rule governs only shorthand overrides inside a declaration block.

1. **Prohibit a shorthand in the same block from overriding a longhand**: within a single CSS declaration block, **never write a shorthand after a longhand it covers** (for example writing `padding-left` / `background-color` / `border-top-width` first and then `padding` / `background` / `border`). If a uniform baseline must be set and individual items fine-tuned, **the shorthand property must be written first and the longhand property after it**.

### Rationale and typical failure consequences

According to W3C CSS Cascading and Inheritance Level 5, a shorthand property does not "update only the item mentioned"; it expands at once into **all of the longhand sub-properties it contains**, resetting unlisted sub-properties to their specification initial values:

- A developer first writes `background-color: #f6f8fa;` and then appends `background: url('/grid.svg') no-repeat;`; the later `background` shorthand silently resets `background-color` to `transparent`;
- Writing `padding-left: 1.5rem;` first and then `padding: 0.75rem;` makes the left spacing fail outright, and because this is not a syntax error, troubleshooting takes an extreme amount of time.

### Positive example

```css
/* Compliant: shorthand first to set the baseline, longhand after to fine-tune — nothing silently overridden */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}
```

### Negative example

```css
/* Violation: later padding and background shorthands silently override the earlier padding-left and background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}
```

### Exceptions and non-applicability

- The declaration order with the shorthand first and the longhand after it (for example `margin: 0;` first and then `margin-block-end: 1rem;`) conforms to cascade expectations and is completely legitimate.

### Verification and coverage boundaries

- **Static check (`static`)**: this repository enables `declaration-block-no-shorthand-property-overrides: true` in `stylelint.config.mjs` and continuously verifies it through the positive/negative fixtures in `fixtures/lint/` and the production style-path probe in `scripts/verify-fixtures.mjs`.
- **Manual review boundary (`manual`)**: the static rule can only intercept shorthand overrides within a single declaration block; cross-selector and cross-media-query cascade conflicts still need manual review to verify.

## FE-CSS-003 · Use semantic CSS custom properties and controlled style scoping {#fe-css-003}

**Level**: Recommended · **Domain**: CSS

Express theme and design tokens via semantic CSS custom properties (--*) and scope component selectors so styles do not leak globally. Cascade layers and specificity are governed by FE-CSS-008.

### Requirements

1. **Use semantic CSS custom properties (`--*`) to manage design tokens**:
   - Define reusable visual properties such as colors, surface levels, text contrast colors, borders, spacing, corner radii, shadows, and focus rings as semantic custom properties (for example `--color-surface`, `--color-text-primary`, `--color-border-subtle`, `--color-focus-ring`, `--space-md`);
   - Prefer distinguishing **base palette variables** (such as `--palette-slate-900`) from **semantic token variables** (such as `--color-text-primary: var(--palette-slate-900)`), with component styles consuming only semantic tokens, so that dark mode, high contrast, or a rebrand only needs to override the semantic tokens on the root node or a container subtree.
2. **Use controlled style scoping to isolate component styles**:
   - Component styles should be scope-isolated through an explicit mechanism (such as CSS Modules, framework SFC `<style scoped>`, or a uniform component class-name prefix); avoid rewriting global bare elements without constraint (such as `button {}`, `a {}`, `ul {}`) in local business styles in a way that affects other modules.
   - Cascade layers and specificity are governed by `FE-CSS-008`: `@layer` only orders the cascade and does not narrow a selector's matching scope, so it cannot replace scoping.

**Before reuse, check semantics and states.** A danger button and a validation error may happen to share the same color. First reuse the component's existing destructive-action variant and avoid coloring it with the error-text color. If a variant is missing, complete the default, hover, disabled, and focus appearances at the component boundary, then check the dark theme.

### Rationale and typical failure consequences

- **Scope leakage pollutes globally**: rewriting global bare elements (such as `button {}`) without constraint in local business styles deforms buttons and links in other modules together, with no traceable source;
- **Hard-coded color values impede theme evolution**: scattering `#1f2328` and `#ffffff` across dozens of style files without extracting semantic tokens through W3C CSS Custom Properties (`--*`) means that introducing dark mode or forced high-contrast adaptation requires checking and replacing file by file, easily missing contrast defects.

### Positive example

```css
/* 1. Token layering: base palette decoupled from semantic tokens; the dark theme overrides only the semantic layer */
:root {
  --palette-neutral-0: #ffffff;
  --palette-neutral-100: #f6f8fa;
  --palette-neutral-900: #1f2328;
  --palette-blue-600: #0969da;

  --color-surface: var(--palette-neutral-0);
  --color-surface-muted: var(--palette-neutral-100);
  --color-text-primary: var(--palette-neutral-900);
  --color-focus-ring: var(--palette-blue-600);
  --space-md: 1rem;
  --radius-md: 0.5rem;
}

@media (prefers-color-scheme: dark) {
  :root {
    /* Dark mode gets its own base palette too; semantic tokens only map to it — never hard-code hex in the semantic layer */
    --palette-neutral-950: #0d1117;
    --palette-neutral-900-dark: #161b22;
    --palette-neutral-100-dark: #e6edf3;
    --palette-blue-400: #58a6ff;

    --color-surface: var(--palette-neutral-950);
    --color-surface-muted: var(--palette-neutral-900-dark);
    --color-text-primary: var(--palette-neutral-100-dark);
    --color-focus-ring: var(--palette-blue-400);
  }
}

/* 2. Controlled class selectors consuming semantic tokens */
.rule-card {
  padding: var(--space-md, 1rem);
  border-radius: var(--radius-md, 0.5rem);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

.rule-card--selected {
  background-color: var(--color-surface-muted);
}

/* Focus styling only when the card itself is a link; don't bolt tabindex onto a plain container to fake focusability */
a.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

### Negative example

```css
/* Violation 1: hard-coded color values scattered through component styles; a dark theme means hunting them down file by file */
.rule-card {
  background-color: #ffffff;
  color: #1f2328;
  border: 1px solid #d0d7de;
}

/* Violation 2: a local business style overrides a global bare element selector, leaking into unrelated components */
button {
  padding: 12px;
  border-radius: 4px;
}
```

### Exceptions and non-applicability

- The selector exception for `.prose` typography areas is registered in `FE-CSS-008` and not repeated here; this rule covers tokens and scoping only.
- Global base styles (reset, typography baseline) may live in a clearly named global layer maintained uniformly; that is not scope leakage. Business component styles must not use it to rewrite bare elements.

### Verification and coverage boundaries

Place the button on an ordinary page and in a dialog, and switch themes in each. If a high-specificity selector overrides the color on only one page, the focus ring may coincide with the background there, showing that the shared style missed a state. Corner-radius size by itself does not constitute an accessibility conclusion.

- **Manual review only (`manual-only`)**: a general linter cannot judge whether token naming has genuine semantic layering or whether scope boundaries are clear; manual review is required.
- **Verification recommendation**: in code review, focus on checking the scope boundaries of new style files and the consistency of custom-property references, and measure component style behavior in different themes/high-contrast modes.

## FE-CSS-004 · Choose layout from content constraints {#fe-css-004}

**Level**: Recommended · **Domain**: CSS

Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow.

### Requirements

For a group of operations that can wrap independently, consider Flex first. When rows need to share column widths, consider Grid. Let the width at which content starts to feel cramped decide when to wrap or drop columns, and confirm that it remains usable after being placed into a narrow drawer.

Let shrinkable items shrink when necessary, and provide line-breaking opportunities for continuous text. When a file extension, an amount unit, or the trailing digits of an order number determine the user's choice, preserve the distinction. When a summary needs to be elided, provide the full content reachable by keyboard and touch; do not rely on hover alone.

### Rationale and typical failure consequences

Two desktop columns each taking 50% plus the gap may already exceed the container in total. If the first 30 characters of two files are identical, truncating at the end of a single line leaves the user unable to distinguish the versions before deletion.

### Positive example

```css
.attachments {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}
.attachment,
.attachment__name {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.attachment__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.attachment__actions > button {
  max-inline-size: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
```

### Negative example

```css
.attachments {
  display: grid;
  grid-template-columns: 50% 50%;
  gap: 1rem;
  overflow: hidden;
}
.attachment__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
} /* No way to view the full name */
```

### Exceptions and non-applicability

A simple document arranged sequentially top to bottom may use normal flow directly. A data table that needs two-dimensional relationships retains local scrolling per FE-A11Y-003, rather than forcing wraps that break the row/column correspondence.

### Verification and coverage boundaries

Place side by side two files that differ only in their trailing digits, and switch to button translations of twice the length. Continuously shrink from a wide screen to 320 CSS pixels and confirm that the correct file can be distinguished and opened.

The width assertions in this repository's sample cannot prove that information on other pages is complete; check it by hand.

## FE-CSS-005 · Diagnose stacking contexts before raising z-index {#fe-css-005}

**Level**: Recommended · **Domain**: CSS

Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership.

### Requirements

When an overlay is obscured, walk up the DOM to find the ancestors that create stacking contexts and compare precedence at the nearest common level. Then check scrolling and clipping ancestors, the actual containing block, and the overlay coordinates. Merely increasing a descendant's `z-index` does nothing when an ancestor stacking context loses, or when an ancestor clips.

An ordinary overlay may be mounted on a host within the same view but outside the clipping area. A selector inside a modal must still remain within the interactable and focusable range: mount it under `body` and the modal's inertness blocks it. There are two ways into the browser top layer and they mean different things: `popover` (`showPopover()`) is non-modal, with Esc and light-dismiss on outside click; `dialog.showModal()` is modal, making everything outside inert and trapping focus inside. Decide first whether you want modality, then check opening order, closing behavior, and focus restoration.

### Rationale and typical failure consequences

The table body and the toolbar are at levels 1 and 2 respectively. Even if a menu in the body is set to 9999, it is painted together with the body. Casually moving a menu inside a modal to under `body` may instead place it behind the modal.

### Positive example

```css
/* DOM: .report > .report__toolbar + .report__body + .report__overlay, three siblings.
   The overlay and toolbar sit outside the scroll area. Compute coordinates from the
   trigger and write them to top/left (or use anchor positioning); the inset below
   only illustrates the stacking relationship — it is not a position to ship as-is. */
.report__body {
  position: relative;
  z-index: 1;
  overflow: auto;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__overlay {
  position: absolute;
  z-index: 3;
  inset: 0 auto auto 0;
}
.report {
  position: relative;
}
```

### Negative example

```css
.report__body {
  position: relative;
  z-index: 1;
  overflow: hidden;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__body .menu {
  position: absolute;
  z-index: 9999;
}
```

### Exceptions and non-applicability

A marker stacked only locally may remain in its original container. An annotation that needs to be clipped along with the scrolling content should state the conditions under which it follows the target's scrolling and disappears.

### Verification and coverage boundaries

Open the overlay on the first row and the last row, then scroll and zoom. The overlay should realign with the target or close as designed. Check whether visible items can be clicked and whether focus returns to the trigger after closing.

The example shows only the painting relationship. Anchor positioning, collision avoidance, and keyboard behavior require verification on an actual page.

## FE-CSS-006 · Keep controls legible across themes and input methods {#fe-css-006}

**Level**: Recommended · **Domain**: CSS

Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events.

### Requirements

For the default, hover, keyboard-focus, pressed, and disabled states, check text, borders, and feedback separately. Drive a toggle button's selected state with a semantic attribute and provide a shape or text change at the same time. Constrain the disabled state through the control's own behavior; do not merely reduce opacity.

When the theme supports "follow the system", read the system preference only in that mode. Motion may be enhanced under `no-preference`; with animation turned off, state changes and focus movement should still work end to end. Check borders and the focus outline once more under `forced-colors` mode, and do not rely on background color alone to tell states apart, since that mode hands background colors over to the system palette.

### Rationale and typical failure consequences

An operation that appears only under `:hover` is hard to discover on a touch screen. If removing the overlay depends on `transitionend`, disabling animation may leave an invisible layer behind that still swallows clicks.

### Positive example

```css
.toggle {
  color: var(--color-text-primary, #1f2328);
  background: var(--color-surface, #ffffff);
  /* Reserve the selected state's border width up front; switching then changes only style/color, with no layout shift */
  border: 4px solid transparent;
}
.toggle:enabled:hover {
  text-decoration: underline;
}
.toggle:focus-visible {
  outline: 2px solid var(--color-focus-ring, #0969da);
  outline-offset: 3px;
}
.toggle[aria-pressed='true'] {
  border-style: double;
  border-width: 4px;
}
.toggle:disabled {
  /* Disabled state: change text and background, not just border style or opacity */
  color: var(--color-text-disabled, #6e7781);
  background: var(--color-surface-disabled, #eaeef2);
  border-style: dashed;
  cursor: not-allowed;
}
/* Disabled and pressed: the pressed border must survive the disabled styling */
.toggle:disabled[aria-pressed='true'] {
  border-style: double;
}
@media (prefers-reduced-motion: no-preference) {
  .toggle {
    transition: background-color 120ms ease-out;
  }
}
```

### Negative example

```css
.toggle {
  opacity: 0;
  transition: all 1s;
}
.row:hover .toggle {
  opacity: 1;
}
.toggle:focus {
  outline: none;
}
.toggle.is-disabled {
  opacity: 0.5;
}
```

### Exceptions and non-applicability

Text without interaction does not need to simulate a hover state. A professional view that must observe a motion trajectory may retain necessary motion, providing a way to pause or view step by step.

### Verification and coverage boundaries

In dark and light themes, first check the button with focus and the selected state together, then disable it and check where focus goes and whether the selected border is still there. After turning animation off, redo the flow using only the keyboard and check focus and the actual number of actions.

This repository has no automatic screenshot or screen-reader verification of a business theme state matrix; the actual controls need review.

## FE-CSS-007 · Allow for viewport changes and safe areas {#fe-css-007}

**Level**: Reference · **Domain**: CSS

Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open.

### Requirements

Prefer keeping document scrolling for an ordinary form. When a short page needs to fill the viewport, a minimum height may be used, letting the page extend naturally as content grows. An action bar pinned to the edge should allow for the safe area, and when the host already handles it, avoid double padding. Using `env(safe-area-inset-*)` has a prerequisite: the viewport meta must include `viewport-fit=cover`, without which the insets are always 0 in iOS Safari and the padding does nothing. With cover in place, content extends under the notch and gesture areas, so the other three sides (left and right in landscape, and the top) need handling too.

`svh` corresponds to the smaller viewport, and `dvh` changes with the dynamic interface. Evaluate the former when stable layout is needed and the latter when following the toolbar is needed. Neither alone can prove usability after the soft keyboard appears.

### Rationale and typical failure consequences

After fixing `100vh` and disabling outer scrolling, the address bar, landscape orientation, or multi-line validation errors may all push the final input field and the submit button into an unreachable area.

### Positive example

```css
/* Prerequisite: <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
   Without viewport-fit=cover, safe-area insets are always 0 on iOS.
   This also assumes the host resets the body margin; otherwise fix the margin first
   instead of forcing 100dvh into an extra scrollbar. */
.editor {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}
.editor__actions {
  margin-top: auto;
  padding: 1rem;
  padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
  /* In landscape, keep clear of the safe area on both sides too */
  padding-inline: calc(1rem + env(safe-area-inset-left, 0px))
    calc(1rem + env(safe-area-inset-right, 0px));
}
```

### Negative example

```css
.editor {
  height: 100vh;
  overflow: hidden;
}
.editor__actions {
  position: fixed;
  bottom: 0;
}
```

### Exceptions and non-applicability

An embedded panel should usually follow its parent container's size. A fixed workspace may scroll independently, provided that input, error prompts, and the main operation can all be reached.

### Verification and coverage boundaries

In portrait and landscape respectively, focus the last item, bring up the keyboard and trigger a two-line error, then collapse the toolbar. Confirm that the error can be seen, the value changed, and the form submitted, and that there is no double padding at the bottom.

Simulating a narrow screen on the desktop cannot substitute for verification with a real device's soft keyboard, notch, and system gesture area; this repository does not cover these devices.

## FE-CSS-008 · Order the cascade with cascade layers; avoid !important abuse and deeply nested selectors {#fe-css-008}

**Level**: Recommended · **Domain**: CSS

Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors.

### Requirements

1. **Order the cascade with cascade layers**:
   - `@layer` orders cascade priority; it does not narrow a selector's matching scope. For example, writing `button { ... }` inside `@layer orders` still matches buttons outside the orders area. Treating a layer name as a namespace pollutes other pages; selector scoping is covered by `FE-CSS-003`.
2. **Avoid abusing `!important` and highly coupled deep selectors**:
   - Do not mask selector-weight conflicts inside your own stylesheet by adding `!important`; when a style override fails, prefer lowering the existing selector's specificity or straightening out the cascade order instead of continually raising weights;
   - Prefer flat semantic class names for selectors (normally no more than 3 levels of compound nesting), **avoid writing appearance styles with `#id` selectors**, and avoid long-chain selectors that depend on a specific DOM nesting path (such as `.page .sidebar div > ul li a span`).

### Rationale and typical failure consequences

Under W3C CSS Cascading and Inheritance Level 5, `!important` and high-specificity selectors break the intuitive expectation that later source overrides earlier source:

- **The `!important` arms race**: once one place adds `!important` for convenience, later ordinary declarations may not override it even with higher specificity. Important declarations reverse priority between cascade layers, so simply moving the override rule to the last layer does not fix it;
- **Deep DOM coupling breaks easily**: a selector such as `#app .panel > div > ul > li > button` binds styles tightly to one generation of HTML structure; adding or removing one wrapper `<div>` for accessibility or layout tweaks immediately breaks styles across a wide area.

### Positive example

```css
/* @layer fixes the cascade order; flat class selectors keep specificity low and overrides easy */
@layer base, components, utilities;

@layer components {
  .rule-card {
    padding: var(--space-md, 1rem);
    border-radius: var(--radius-md, 0.5rem);
    background-color: var(--color-surface);
    color: var(--color-text-primary);
  }

  .rule-card--selected {
    background-color: var(--color-surface-muted);
  }
}
```

### Negative example

```css
/* Violation 1: an #id chained through seven compound selectors and six combinators — sky-high specificity, welded to the markup */
#rule-explorer-root .layout-body > aside > ul > li > button span {
  color: #1f2328 !important;
  background-color: #ffffff !important;
}

/* Violation 2: directly overriding a global bare tag and abusing !important, polluting unrelated page components */
button {
  padding: 12px !important;
  border-radius: 4px !important;
}
```

### Exceptions and non-applicability

- Accessibility fallback styles (such as turning off non-essential long animation under `@media (prefers-reduced-motion: reduce)`, or the `.sr-only` class) and standard state-hiding utility classes (such as `[hidden]:not([hidden="until-found" i]) { display: none !important; }`) may use `!important` carefully with a short intent comment. Excluding `until-found` in the selector is not optional: it relies on the UA's `content-visibility: hidden` so in-page find can still locate the content, and an author-layer `display: none !important` would destroy that capability.
- If a third-party legacy UI library whose source cannot be modified outputs inline `style` attributes directly, `!important` may be used locally in a separately named third-party override file, with the target package and version noted in a comment.
- Basic typography article areas (such as a `.prose` container rendering Markdown body text) may scope descendant typography tags under a controlled parent class (such as `.prose h3`, `.prose pre`), but should not write multi-level chained deep nesting — body tags cannot each carry a class, so this is a narrow opening for them, not a licence for deep selectors.
- If `@layer` is used to organize the global cascade order, first confirm target-engine support against the project's browser compatibility baseline, so whole style blocks are not lost in older supported browsers.

### Verification and coverage boundaries

- **Static slice (`static`, `partial`, `warning`)**: Stylelint `declaration-no-important`, `selector-max-compound-selectors` (max 3), and `selector-max-id` (no `#id`) warn, with paired fixtures in `fixtures/lint/`; warnings do not block CI, legitimate exemptions (such as the `[hidden]` fallback) must be registered with a reasoned `stylelint-disable`, and whether an override is justified is still judged in review.
- **Verification advice**: in code review, focus on the exemption reason for each new `!important` and on selector depth, and test component styles under different themes and high-contrast modes.

# Chapter 04 · Modern JavaScript Syntax and Runtime Mechanics

## FE-JS-001 · Prevent control flow statements inside finally blocks from overriding try/catch outcomes {#fe-js-001}

**Level**: Mandatory · **Domain**: JS

Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.

### Requirements

1. A `finally` block is used only for wrap-up and resource cleanup (for example, closing handles, clearing timers, and recording wrap-up state). **Control flow statements that would cause an abrupt completion record to escape `finally` must never be written in a `finally` block** (including a direct `return`, a directly outward-propagating `throw`, and a `break` / `continue` that jumps out of an outer loop or to an outer label).
2. Compute the return value inside `try`/`catch`, then `return` it once after the `try...finally` statement. `finally` still runs before a `return` from `try` or `catch` takes effect, so a direct `return` does not skip the wrap-up; a single exit makes the branches clearer and avoids allowing control flow or a cleanup function throwing in `finally` to override the return value or an exception that must propagate upward.
3. Clearly distinguish **ECMAScript runtime semantics**, the **team engineering prohibition**, and **ESLint 10.17.0 tool behavior**:
   - A `return` inside a nested function, arrow function, or class method defined in `finally` acts only on that sub-function itself; it is legal and ESLint allows it;
   - A `break` / `continue` in a loop or `switch` inside `finally` that only terminates that inner structure (without targeting an outer label) is consumed internally at runtime and does not change the `normal` completion type of `finally`; ESLint 10.17.0 also allows it;
   - A `try { throw ... } catch { ... }` nested in `finally` is locally caught at runtime and does not escape `finally`, but ESLint 10.17.0 `no-unsafe-finally` still conservatively reports it; in engineering practice such complex cleanup logic should also be extracted into an independent protected function rather than stacked inside the `finally` block;
   - If an external cleanup function called from `finally` throws an uncaught exception at runtime, it likewise overrides the original `try`/`catch` result, and static lint cannot detect this; it must be covered by exception protection in the cleanup function itself and by unit tests.
4. Cleanup logic that may throw is first extracted into its own function that catches its exceptions internally and never throws outward; `finally` then calls that function; the positive example must not demonstrate fault tolerance with a `try/catch` nested inside `finally` (consistent with point 3, to avoid it being copied). A simple assignment such as `loading = false` can sit directly in `finally`; it does not need its own function. Cleanup errors go to controlled reporting (see `FE-JS-002`); the `console.warn` in the example is only a placeholder. A Promise returned by async cleanup must be awaited at an async boundary with its rejection caught (a synchronous `try/finally` cannot catch a rejection that happens later), or the contract must state explicitly that it is not awaited and what the consequences are; a cleanup rejection must not become an unhandled rejection or override the original result.

### Rationale and typical failure consequences

Under ECMA-262, 17th edition (`14.15.3 Runtime Semantics: Evaluation`), when the engine evaluates `try ... finally`, it first saves the completion record `B` produced by `try` (or `catch`), then evaluates `finally` to produce completion record `F`. **Only when `F.[[Type]]` is not `normal` (that is, an abrupt completion record ultimately escapes the `finally` block) does the engine discard `B` and use `F` instead**; if `F.[[Type]]` is `normal`, the engine restores the original `B`.

**Writing `return` / `throw` in `finally` is not an ECMAScript syntax error**; the code parses and runs normally, which makes the defect highly insidious:

- A real business error or network exception thrown in `try` is completely swallowed by a `return` in `finally`, and the caller mistakenly believes the operation succeeded;
- A valid return value computed in `try` is overridden by a default value or a `throw` in `finally`, silently returning wrong data or masking the root cause;
- A `break` / `continue` in `finally` targeting an outer loop or label bypasses the pending exception throw;
- A cleanup function called from `finally` unexpectedly throws at runtime, likewise escaping `finally` as a `throw` completion record and overriding the original `try` exception.

### Positive example

```js
// Standalone, guarded cleanup function: it contains its own failures, and no exception escapes.
// onCleanup may be synchronous or return a Promise; rejections are caught here.
// To wait until cleanup actually finishes, await this function at an async boundary;
// a synchronous boundary only guarantees it cannot override the original result; it cannot wait for cleanup to finish.
async function notifyCleanupSafely(onCleanup, result) {
  try {
    await onCleanup(`cleaned:${result}`);
  } catch {
    console.warn('规则清理记录失败'); // Placeholder: replace with controlled reporting in a real project, preserving the original result or exception
  }
}

export function parseRuleTag(rawInput, onCleanup) {
  let result = 'UNKNOWN';
  try {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      throw new Error('Rule tag must not be empty');
    }
    result = trimmed.toUpperCase();
  } finally {
    // Cleanup lives in its own guarded function: no nested try/catch, no control flow in finally.
    // This synchronous boundary explicitly does not wait for cleanup to finish (it may
    // complete after the return), but its rejection is already caught inside the function,
    // so it cannot become an unhandled rejection.
    void notifyCleanupSafely(onCleanup, result);
  }
  return result;
}
```

The warning says “Failed to log rule cleanup.”

### Negative example

```js
export function parseRuleTagUnsafe(rawInput) {
  try {
    if (!rawInput.trim()) {
      throw new Error('Rule tag must not be empty');
    }
    return rawInput.trim().toUpperCase();
  } finally {
    // Violation 1: a direct return produces an abrupt completion escaping finally, swallowing the try block's Error and overriding the return value
    return 'FALLBACK';
  }
}

export function maskOriginalOutcomeWithThrow(rawInput) {
  try {
    return rawInput.trim().toUpperCase();
  } finally {
    // Violation 2: a throw propagating straight out overrides the try block's normal return value or original exception
    throw new Error('Cleanup failure masked original outcome');
  }
}
```

### Exceptions and non-applicability

- No business exceptions are allowed for `return`, `throw`, and outer `break` / `continue` that would cause an abrupt completion record to escape `finally`.
- A `return` inside an arrow function, ordinary function, or class method declared in `finally`, and a local `break`/`continue` inside a loop/`switch` within `finally`, are internal local control flow; they do not change the completion type of the outer `finally` and are not prohibited by this rule.
- If cleanup logic genuinely needs internal fault tolerance, encapsulate it as an independent helper function with no leaking exceptions (completing the `try/catch` inside the helper body), avoiding a `throw` nested directly in the `finally` block, which triggers the conservative ESLint warning and reduces readability.

### Verification and coverage boundaries

Replace the observer with a function that throws directly, then with one returning a rejected Promise. A valid tag should still return uppercase, an empty tag should still throw the original validation error, and the rejection must not become unhandled. To assert that cleanup has finished, await the cleanup function at an async boundary; a synchronous `try` cannot wait for a rejection that happens later.

- **Static check (`static`)**: `eslint.config.mjs` enables `no-unsafe-finally: 'error'` in ESLint 10.17.0 for JS/MJS/TS production source and fixtures, and `scripts/verify-fixtures.mjs` verifies the default production-path probes and the paired positive/negative fixtures.
- **Behavior and tool-boundary unit tests (`unit`)**: `tests/unit/rule-behaviors.test.ts` proves at runtime that a direct `return`/`throw` in `finally` and a cleanup function throwing at runtime override the original result, and verifies the real behavior differences of ESLint 10.17.0 for an inner-loop `break` (allowed), a nested-function `return` (allowed), and a locally caught `throw` in a nested `try/catch` (conservatively reported).
- **Coverage boundaries and manual review (`manual`)**: because a static AST rule cannot prevent a called cleanup function from throwing at runtime and takes a conservative stance on locally caught `throw`, coverage for this rule is accurately marked `partial`; runtime exception protection in cleanup functions still needs unit tests and manual review as a backstop.

## FE-JS-002 · Never swallow errors silently; rethrow, surface an observable error state, or report under control {#fe-js-002}

**Level**: Mandatory · **Domain**: JS

Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting.

### Requirements

1. **No silent error swallowing**:
   - Never write an empty `catch {}`, `.catch(() => {})`, or a `.catch(() => null)` with no log and no feedback to mask an exception;
   - Any locally caught exception must satisfy one of three conditions: it is rethrown upward (context may be wrapped as `cause`), it enters a clearly observable UI error/degraded recovery state, or it is written to controlled error reporting with an explanation of why safe degradation is acceptable.

Discarding `rejected` entries in a concurrency combinator is also swallowing; combinator choice and per-item handling are covered by `FE-JS-009`, and strict equality and nullish checks by `FE-JS-008`.

### Rationale and typical failure consequences

Writing `.catch(() => [])` or an empty `catch {}` everywhere leaves interface authentication failures, contract changes, or server `500`s in a long-lived "no-error blank list" state, so online faults cannot be noticed and located in time. Swallowing also merges "no data" and "something broke" into one thing; neither users nor whoever is debugging can tell whether to retry or to wait.

### Positive example

```js
export async function loadPanels(fetchPanel, panelIds, reportFailure) {
  try {
    return await Promise.all(panelIds.map(async (id) => fetchPanel(id)));
  } catch (error) {
    // Report through the controlled channel, then rethrow: the caller enters an error state and
    // the failure signal is not lost
    reportFailure({ action: 'loadPanels', error });
    throw error;
  }
}

export async function loadOptionalBadge(fetchBadge, reportFailure) {
  // A non-critical side task may degrade, but must leave a trace and return a
  // user-visible degraded result
  return fetchBadge().catch((error) => {
    reportFailure({ action: 'loadOptionalBadge', error });
    return { degraded: true, count: null };
  });
}
```

### Negative example

```js
export async function loadPanelsUnsafe(fetchPanel, panelIds) {
  try {
    // Violation 1: one failed request is silently swallowed with
    // .catch(() => null), losing the failure signal entirely
    const results = await Promise.all(panelIds.map((id) => fetchPanel(id).catch(() => null)));
    return results.filter((item) => item !== null);
  } catch {
    // Violation 2: an empty catch block silently swallows unexpected exceptions
    return [];
  }
}
```

### Exceptions and non-applicability

- Inside a resource-cleanup helper that genuinely must isolate a local failure and has recorded controlled diagnostic information, digesting the exception to avoid masking the main business error is allowed (see `FE-JS-001`), but an observable trace must remain; a silent empty `catch {}` is not allowed.
- When a non-critical side task degrades tolerantly, a controlled error log must still be recorded explicitly or a degraded state shown.

### Verification and coverage boundaries

- **Static check (`static`, `partial`)**: explicitly pinned `no-empty` (`allowEmptyCatch: false`) flags empty `catch` blocks, and selectors flag `.catch(() => {})` and `.catch(() => null)`. Both checks are enabled for Vue `<script>` blocks and have positive/negative fixtures under `fixtures/lint/`. `@typescript-eslint/only-throw-error` is enabled for application source and fixtures, but disabled for tests. A comment-only empty `catch` passes, and `.catch(namedEmptyFunction)` is not caught.
- **Behavior and manual review boundary (`unit` / `manual`)**: whether degradation is truly observable and the error state recoverable must be verified through async failure-branch unit tests and code review.

## FE-JS-003 · Define snapshot timing and mutation ownership {#fe-js-003}

**Level**: Mandatory · **Domain**: JS

Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view.

### Requirements

A callback must make clear whether it reads the value at the time of the operation or the latest value at execution time. When a confirmation dialog, a batch request, or the like is bound to a particular operation, extract the needed fields in advance. Create an independent binding for each callback inside a loop, avoiding a shared, ever-changing index.

If you do not own the array, do not sort it in place or rewrite the objects in it. Copying the outer array only isolates the order; modifying nested fields also requires creating new objects along the changed path.

### Rationale and typical failure consequences

`const` guarantees that a binding is not reassigned; it cannot fix the quantity inside an object. If the quantity is two at confirmation time and the user keeps editing it to five, a late-executing callback may send five, which was never confirmed.

### Positive example

```js
export function prepareLines(rows) {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank);
  return sorted.map(({ id, detail: { quantity } }) => () => ({ id, quantity }));
}
```

### Negative example

```js
export function prepareLines(rows) {
  rows.sort((a, b) => a.rank - b.rank);
  return rows.map((row) => () => ({ id: row.id, quantity: row.detail.quantity }));
}
```

### Exceptions and non-applicability

Subscriptions that need live reads may keep the reference. A working array explicitly owned exclusively by this function may be sorted in place, provided no shared mutable elements are modified along with it.

### Verification and coverage boundaries

Give the second row a smaller sort value, and after generating the callbacks change its quantity from 2 to 5. The first callback should still return that row and 2, and the original array order should remain unchanged.

This repository has no general reference analysis; the actual call order and object-sharing relationships must be checked.

## FE-JS-004 · Bound how many tasks start at once; do not start everything then group the waiting {#fe-js-004}

**Level**: Recommended · **Domain**: JS

Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006.

### Requirements

For large batches of tasks, limit how many start simultaneously according to service capacity and measured resource cost. Store the functions to execute or the inputs, and call them only when their turn comes. Starting all requests first and then waiting in groups cannot reduce the startup peak.

A single task running too long and needing to yield the main thread is a different matter, covered by `FE-PERF-006`; batched requests (a concurrency limit) and yielding the main thread (slicing a single task) solve different problems, and neither implies the other is solved.

### Rationale and typical failure consequences

If every item starts a download inside `map`, resources are already occupied simultaneously before the promises are passed to `allSettled`; the peak in connections, memory, and server quota forms at the moment of starting, and later grouped waiting cannot bring it down.

### Positive example

```js
// Simple batching. The caller renders successes and errors keyed by id; a slow item holds up its batch.
export async function previews(ids, limit, load) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit');
  const queue = [...ids];
  const results = [];
  for (let i = 0; i < queue.length; i += limit) {
    const batch = queue.slice(i, i + limit);
    const outcomes = await Promise.allSettled(batch.map(async (id) => load(id)));
    outcomes.forEach((outcome, j) => results.push({ id: batch[j], outcome }));
  }
  return results;
}
```

### Negative example

```js
export async function previews(ids, load) {
  const pending = ids.map((id) => load(id)); // Everything has already started
  for (const task of pending) {
    await task; // After an earlier item fails, other rejections may still go unhandled
  }
}
```

### Exceptions and non-applicability

A small number of independent requests may run concurrently directly. If a group contains slow tasks, a fixed number of consumers may claim the next item in completion order.

### Verification and coverage boundaries

Provide five items with a limit of two, pause the first batch of tasks first, and confirm only two items start. Reject one item and complete another, then check the subsequent batches and all five results.

This repository does not automatically collect business peaks; verify with controllable tasks.

## FE-JS-005 · Respect monetary precision and safe integer limits {#fe-js-005}

**Level**: Mandatory · **Domain**: JS

Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings.

### Requirements

First determine the currency, the minor unit, the rounding method, and the rounding stage. When integer minor units are used, inputs, intermediate values, and results must all stay within the safe range. Where tax rates, apportionment, or out-of-range amounts are involved, use an exact decimal implementation or server-side computation as agreed. Display-rounded text must not flow back into pricing.

Long identifiers that do not participate in computation must be strings from the start of transmission. Converting to `Number` first and then trying to recover precision with a string or `BigInt` is prohibited.

### Rationale and typical failure consequences

Binary floating point cannot exactly represent many decimal fractions. `0.1 + 0.2 === 0.3` evaluates to false, and displaying two decimal places does not repair the original computation. If two different order numbers merge into the same number during parsing, even selecting a record can go wrong.

### Positive example

```js
// Same currency; the API already expresses each unit price in integer cents.
export function lineTotalCents(priceCents, quantity) {
  if (
    !Number.isSafeInteger(priceCents) ||
    priceCents < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    throw new RangeError('invalid line');
  }
  const total = priceCents * quantity;
  if (!Number.isSafeInteger(total)) throw new RangeError('total out of range');
  return total;
}
```

### Negative example

```js
export function toLine(orderId, yuan) {
  return { id: Number(orderId), cents: Math.trunc(yuan * 100) };
}
// '9007199254740993' becomes indistinguishable from the previous ID, and 0.29 yuan may end up as only 28 cents.
```

### Exceptions and non-applicability

Approximate values may be used for display-only trend charts. Estimates should be clearly labeled; settlement, validation, and submission still follow the authoritative result at the agreed precision.

### Verification and coverage boundaries

Check that 29 cents times 3 gives 87 cents, and that the maximum safe integer times 2 is rejected. Round-trip adjacent large identifiers once and confirm the strings match digit by digit.

The `no-loss-of-precision` static check flags numeric literals that lose precision when converted to JavaScript `Number`; it does not reject every literal above `Number.MAX_SAFE_INTEGER`. Positive/negative fixtures are under `fixtures/lint/`. This repository has not verified any payment implementation. The example covers only integer multiplication within a single currency, and monetary policies still require review.

## FE-JS-006 · Keep dates, instants and zoned schedules distinct {#fe-js-006}

**Level**: Mandatory · **Domain**: JS

Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display.

### Requirements

Calendar dates such as birthdays are passed as the agreed calendar fields and must not be converted into a midnight instant without cause. The instant of a transaction is passed as a time with `Z` or an explicit offset; when a timestamp is used, state whether it is in seconds or milliseconds. When querying by store date, make the store time zone explicit and use a half-open interval, [start of day, start of next day) in the store's zone; a daylight-saving transition day is then naturally 23 or 25 hours, so do not derive it from a fixed 24 hours.

If a future appointment is fulfilled by local clock time, retain both the local date-time and the agreed time zone. For times skipped or repeated during a daylight-saving transition, reject them or have the user confirm, according to business rules. Do not compute each local calendar day as a fixed 24 hours.

### Rationale and typical failure consequences

Once the same `2026-01-01` is parsed as UTC midnight, it displays as the previous year in Los Angeles. If the server and the client each take their own machine's default time zone, the same record can also fall into different date groups.

### Positive example

```js
// Validate a calendar date before binding it: accept it only if the format is right and it is a real calendar date
export function parseCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError('日期须为 YYYY-MM-DD');
  const [y, m, d] = text.split('-').map(Number);
  // Avoid Date.UTC(y, ...): years 0-99 would be mapped to 1900-1999
  const probe = new Date(0);
  probe.setUTCFullYear(y, m - 1, d);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('不是真实日历日');
  }
  return text;
}
export const birthday = parseCalendarDate('2026-01-01'); // Validated, then bound directly to the date control

// Future appointment with a time zone: keep the local wall-clock time plus the agreed zone; do not pre-convert to a fixed-offset instant
export const appointment = {
  localDateTime: '2026-03-08T03:30:00', // A valid time, after the daylight-saving jump
  timeZone: 'America/New_York'
};
// Check before the booking is honored: a nonexistent time (such as 02:30 that day, skipped by the
// 02:00→03:00 jump) must be rejected, or the user asked to pick another time; for a repeated time
// (autumn fall-back) the user must choose the offset. Never silently convert using one offset.
// validateZonedTime is injected from a time-zone library / the server and returns
// 'exists' / 'nonexistent' / 'ambiguous'.
export function assertAppointmentTime(candidate, validateZonedTime) {
  if (validateZonedTime(candidate) !== 'exists') {
    throw new RangeError('当地时刻不存在或重复，须用户确认');
  }
  return candidate;
}
const localDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'long'
});
export const bookedDay = localDay.format(new Date('2025-12-31T16:30:00Z'));
```

The errors distinguish an invalid date format (expected YYYY-MM-DD), a nonexistent calendar date, and a missing or ambiguous local time that needs the user’s confirmation.

### Negative example

```js
export const birthday = new Date('2026-01-01').toLocaleDateString('en-US', {
  timeZone: 'America/Los_Angeles'
}); // 12/31/2025
export const bookedAt = Date.parse('2026-01-01T00:30:00'); // Depends on the machine it runs on
```

### Exceptions and non-applicability

The default time zone may be used when the product requires display in device local time. Label the display semantics, and avoid re-parsing display text into query conditions.

### Verification and coverage boundaries

Set the client time zone to UTC and to Los Angeles respectively; the birthday should always be January 1, and the Shanghai business day in the example should also be January 1, 2026.

The static selector blocks `new Date` calls with date-only string literals and has positive/negative fixtures under `fixtures/lint/`. This repository has not run an actual appointment flow across time zones. The runtime environment and the business time zone need to be controlled and checked separately.

## FE-JS-007 · Give module resources an explicit owner {#fe-js-007}

**Level**: Recommended · **Domain**: JS

Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer.

### Requirements

Shared modules should, as far as possible, only declare types, constants, and functions at the top level. Resources that depend on the DOM, a session, or a page instance are started by the consumer when that environment is ready, and the consumer keeps the corresponding disposer. When one initialization involves multiple resources, a failure in a later step must also release the parts already acquired.

Check the entire dependency chain of static imports. Checking for a browser environment only before calling a function does not stop an imported module from accessing `window` at evaluation time.

### Rationale and typical failure consequences

Before the page has even mounted, a test that merely imports a utility has already registered a global listener. After a route change, the old callback holds a stale object. Conversely, re-entering the page cannot rely on the same module being re-evaluated each time to restore a disposed listener.

### Positive example

```js
// host is restricted to window-like objects (with innerWidth and a resize event);
// for element-size listening use ResizeObserver instead; never pass an element as host.
export function watchViewport(host, update) {
  const controller = new AbortController();
  host.addEventListener('resize', () => update(host.innerWidth), {
    signal: controller.signal
  });
  return () => controller.abort();
}

// Multi-resource initialization: if a later step fails, release what was already acquired
// in reverse order, leaving no half-initialized state. The release function is idempotent:
// repeated calls release only once, and one throwing dispose does not skip the rest.
export function startSessionResources(openSocket, startTimer) {
  const disposers = [];
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const errors = [];
    for (const dispose of [...disposers].reverse()) {
      try {
        dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, '释放资源失败');
  };
  try {
    disposers.push(openSocket());
    disposers.push(startTimer());
  } catch (error) {
    try {
      release();
    } catch (releaseError) {
      console.error('回滚释放失败', releaseError); // Placeholder: replace with controlled reporting; do not mask the original error
    }
    throw error;
  }
  return release;
}
```

The errors distinguish “Failed to release resources” from “Cleanup failed during rollback.”

### Negative example

```js
export let width = window.innerWidth;
window.addEventListener('resize', () => {
  width = window.innerWidth;
});
```

### Exceptions and non-applicability

The application entry may take on explicit global initialization. For example, an environment shim that must load before other modules must state its host, import order, and duplicate-loading strategy.

### Verification and coverage boundaries

Importing the positive example in an environment without window should not fail. Start it twice, dispose one instance, then trigger resize; only the other instance should respond. After all are disposed, nothing should respond.

This repository has no tool that automatically detects side effects in arbitrary import chains; verify in the target host.

## FE-JS-008 · Use strict equality by default; reserve == null for ordinary business values {#fe-js-008}

**Level**: Mandatory · **Domain**: JS

Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons.

### Requirements

1. **Use strict equality (`===` / `!==`) by default and eliminate implicit type-conversion comparisons**:
   - Ordinary value comparisons must use `===` and `!==`; relying on `==` / `!=` to trigger implicit type conversion between strings, booleans, and numbers is prohibited;
   - **Nullish checks for ordinary business values**. Once objects with the `[[IsHTMLDDA]]` internal slot are excluded, `value == null` is equivalent to `value === null || value === undefined`. The non-nullish check `value != null` is equivalent to `value !== null && value !== undefined`. For inputs that may contain the browser `document.all`, strict double checks must be used.
   - **Tool boundary**. ESLint `eqeqeq: ['error', 'smart']` allows comparisons against a `null` literal, `typeof` comparisons, and comparisons of two literals of the same type. This handbook still requires strict comparisons for the latter two categories. With numeric input, `typeof value == new String('number')` passes that rule and evaluates to true, whereas changing it to `===` makes it false.

### Rationale and typical failure consequences

**The implicit conversion trap of loose equality**: under the ECMA-262 loose equality algorithm, `'' == 0`, `0 == false`, `'0' == false`, `[] == false`, and `' \t\n ' == 0` all evaluate to `true`, while `null == 0` is `false`. Once a back-end field or form string changes type, `==` often judges the wrong branch as a hit, causing silent logic errors. None of `0`, `false`, or `""` is loosely equal to `null`. `document.all` in the browser is the exception: it is loosely equal to both `null` and `undefined` respectively, yet strictly equal to neither.

### Positive example

```js
export function classifyPanelIds(panelIds) {
  // The smart eqeqeq option permits the explicit null check value == null; every other comparison uses === / !==
  if (panelIds == null || panelIds.length === 0) {
    return 'empty';
  }
  if (typeof panelIds === 'string') {
    throw new TypeError('panelIds 须为编号数组，传字符串会被逐字拆开');
  }
  return panelIds.length === 1 ? 'single' : 'multiple';
}
```

The error says “Pass an array of IDs for panelIds. A string would split into individual characters.”

### Negative example

```js
export function classifyPanelIdsUnsafe(panelIds, statusCode) {
  // Violation: loose comparisons trigger implicit type conversion (e.g. '' == 0, '0' == false)
  if (statusCode == 0 || panelIds.length == false) {
    return 'empty';
  }
  return 'ready';
}
```

### Exceptions and non-applicability

- When an exact nullish check is required for an arbitrary host object, `typeof value === "undefined"` cannot replace the strict double check; in browsers, `typeof document.all` also returns `"undefined"`.
- To compare `NaN` (`NaN === NaN` is `false`) or to distinguish `+0` from `-0`, use `Number.isNaN(value)` or `Object.is(a, b)`.

### Verification and coverage boundaries

- **Static check (`static`, `partial`)**: this repository enables `eqeqeq: ['error', 'smart']` in `eslint.config.mjs`, with positive/negative fixtures in `fixtures/lint/`, a production-config probe in `scripts/verify-fixtures.mjs`, and production-config tests in `tests/unit/doc-examples.test.ts` (verifying precisely that `x == null`, `typeof` comparisons, and same-type literal comparisons are all allowed by `smart`, while ordinary variable loose comparisons are flagged under the target key `eqeqeq`).
- **Manual review boundary (`manual`)**: the static rule does not flag `typeof x == 'string'` or same-type literal `==`, and cannot tell whether a nullish check's domain may contain `document.all`; review must cover both. Chromium regression covers the actual evaluation of `document.all` and boxed strings.

## FE-JS-009 · Choose Promise concurrency combinators by business semantics and handle every rejection explicitly {#fe-js-009}

**Level**: Mandatory · **Domain**: JS

Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise.

### Requirements

1. **Explicitly choose the `Promise` concurrency combinator by business semantics and handle rejections correctly**:
   - When multiple independent async tasks **must all succeed to form a valid result**, use `Promise.all`, and note that after a single item fails, `Promise.all` rejects immediately; if the remaining in-flight requests should not keep consuming resources or producing side effects, cancel them proactively through a shared `AbortController`;
   - When multiple independent async tasks **allow partial success and partial degradation**, use `Promise.allSettled`, and **explicitly check every item's `status === 'rejected'` branch** (record the reason, report metrics, or output perceptible local degradation information to the UI);
   - Starting work and attaching rejection handling must happen in the same tick: do not start a batch of Promises and only gather them up to await later. Building the tasks array and handing it straight to a combinator in the same tick, as in the example, is fine. A synchronous throw from a start function must be converted into a rejection (for example by wrapping it in an `async` callback), so no rejection goes unhandled.
   - **Never write `new Promise(async (resolve, reject) => { ... })`**: an error thrown inside an `async` executor has nobody to catch it, and the outer Promise may never settle. If the logic is async, write an `async` function and return it; if you truly need an executor, keep it a plain function and wire the inner Promise's rejection through to `reject`.

**Choose the combinator by what results are still needed after a failure.** When both the order and the exchange rate are indispensable, `Promise.all` may be used, and no total price is shown after any rejection. Independent inventory and reviews may use `allSettled` to show success and failure separately. Putting two writes into `all` provides no transactional guarantee; after the first fails, the second may still complete.

### Rationale and typical failure consequences

- When `Promise.all` is misused for loading multiple mutually independent page sections, a timeout in one non-core recommendation card drags down rendering of the whole page's main content;
- Using only `.filter((r) => r.status === 'fulfilled')` on `Promise.allSettled` to discard `rejected` entries leaves interface authentication failures, contract changes, or server `500`s in a long-lived "no-error blank list" state, so online faults cannot be noticed and located in time (silent swallowing itself is covered by `FE-JS-002`).

### Positive example

```js
export async function loadDashboardPanels(fetchPanel, panelIds, onPartialFailure) {
  // Take an independent snapshot of the ids. The async callback also converts synchronous
  // throws during task creation into rejections.
  const ids = [...panelIds];
  const tasks = ids.map(async (panelId) => {
    if (typeof panelId !== 'string' || panelId.trim() === '') {
      throw new TypeError('panelId 必须为非空字符串');
    }
    return fetchPanel(panelId);
  });

  // When partial degradation is acceptable, use Promise.allSettled and explicitly
  // handle every rejected branch
  const settled = await Promise.allSettled(tasks);
  const loadedPanels = [];
  const failures = [];

  for (let index = 0; index < settled.length; index += 1) {
    const outcome = settled[index];
    if (outcome.status === 'fulfilled') {
      loadedPanels.push(outcome.value);
    } else {
      failures.push({ panelId: ids[index], reason: outcome.reason });
    }
  }

  if (failures.length > 0) {
    // By contract, onPartialFailure must not throw: reporting handles its own
    // failures so a throwing callback does not discard already loaded panels
    onPartialFailure(failures);
  }

  return loadedPanels;
}

// When all parts must succeed, use Promise.all and cancel the remaining in-flight
// requests through a shared AbortController on any failure
export async function loadOrderTotal(fetchPart, partIds) {
  const controller = new AbortController();
  try {
    const parts = await Promise.all(
      partIds.map(async (id) => fetchPart(id, { signal: controller.signal }))
    );
    return parts.reduce((sum, part) => sum + part.amountCents, 0);
  } catch (error) {
    controller.abort(); // Cancel the remaining in-flight requests so they stop consuming resources or causing side effects
    throw error;
  }
}
```

The error says “panelId must be a nonempty string.”

### Negative example

```js
export async function loadDashboardPanelsUnsafe(fetchPanel, panelIds) {
  // Violation: only fulfilled entries are kept; rejected entries are silently
  // discarded and the failure signal is lost entirely
  const settled = await Promise.allSettled(panelIds.map((id) => fetchPanel(id)));
  return settled.filter((r) => r.status === 'fulfilled').map((r) => r.value);
}
```

### Exceptions and non-applicability

- Non-critical side tasks outside the main flow (such as optional analytics reporting or secondary badge loading) may tolerate local failure inside `Promise.allSettled`, but must explicitly record a controlled error log or show a degraded state; silent discarding is not allowed.
- The concurrency limit (how many tasks start at once) is a separate concern, see `FE-JS-004`; choosing the right combinator does not bound the start peak.

### Verification and coverage boundaries

Make one item throw synchronously at creation time and another succeed after a delay. Repeat with an asynchronous rejection. Check the error message, the usable sections, and late side effects. Before resubmitting, check already completed items so partial success does not turn into duplicate writes.

- **Behavior and manual review boundary (`unit` / `manual`, `partial`)**: static rules cannot judge whether `Promise.all` or `Promise.allSettled` matches the business semantics, nor detect `rejected` entries being filtered away; async failure-branch unit tests (all succeed, one fails, all fail) and code review must cover this continuously.

# Chapter 05 · TypeScript Type System and Engineering Practices

## FE-TS-001 · Explicitly handle Promise resolutions and rejections with type-aware linting {#fe-ts-001}

**Level**: Mandatory · **Domain**: TS

Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).

### Requirements

1. When calling a function or expression returning a `Promise` in TypeScript code, **its execution result and rejection path must be explicitly handled**, by one of the following legitimate means:
   - use `await` in an `async` function to wait and catch exceptions at an appropriate boundary;
   - `return` the `Promise` to the upper-level caller, which is responsible for unified handling;
   - at a synchronous callback boundary (such as a DOM event listener), explicitly attach `.catch(onRejected)` to handle rejection. The second argument of `.then(onFulfilled, onRejected)` handles only upstream rejection and cannot catch an error thrown by `onFulfilled` in the same call. The new Promise returned must also be handled;
   - the chained form `.then(onFulfilled).catch(onRejected)`, where the trailing `.catch` catches both upstream rejection and errors from `onFulfilled` (a downstream rejection from `onRejected` itself throwing still needs handling);
   - combine first with `Promise.all([...])` / `Promise.allSettled([...])`, then handle the combined result by one of the means above.
2. **Calling a function that returns a `Promise` and ignoring the result is forbidden**, as is **merely using `void someAsyncTask()` to discard the Promise**.
3. The ESLint configuration of this repository's checked TypeScript projects must integrate real TypeScript type information and explicitly set both the `ignoreVoid` and `ignoreIIFE` options of `@typescript-eslint/no-floating-promises` to `false` (asynchronous IIFEs must likewise handle rejection and must not bypass via IIFE form).

### Rationale and typical failure consequences

When a `Promise` is neither `await`ed nor `return`ed and has no rejection handler attached, if its asynchronous operation fails it may become an unhandled rejection reported by the host.

Many teams habitually keep `typescript-eslint`'s default `ignoreVoid: true`, using `void loadRuleDetail(id)` to eliminate the warning. However, the `void` operator only evaluates and discards the expression result at the syntax level and **attaches no rejection-handling logic at all**. Once the request fails or parsing errors, that rejection still escapes as an unhandled exception, and the UI may be stuck forever in a loading state or keep a stale error state.

### Positive example

```ts
export async function refreshRuleAndReturn(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // Valid approach 1: await it and let failures propagate to the caller's boundary
  const detail = await loadDetail(id);
  return detail;
}

export function triggerRuleLoadInEvent(
  loadDetail: (id: string) => Promise<void>,
  id: string,
  onError: (reason: unknown) => void,
  reportUnexpectedFailure: (reason: unknown) => void
): void {
  // The async wrapper catches both loadDetail's synchronous throws and asynchronous rejections;
  // if onError throws, the rejection is sent to a controlled reporter required not to throw again.
  const run = async (): Promise<void> => {
    try {
      await loadDetail(id);
    } catch (error) {
      onError(error);
    }
  };
  run().catch(reportUnexpectedFailure);
}

export function forwardRuleLoad(
  loadDetail: (id: string) => Promise<string>,
  id: string
): Promise<string> {
  // Valid approach 3: return it and let the caller handle failures
  return loadDetail(id);
}
```

### Negative example

```ts
export function badFloatingCalls(loadDetail: (id: string) => Promise<string>, id: string): void {
  // Violation 1: a floating Promise, neither awaited/returned nor given error handling
  loadDetail(id);

  // Violation 2: discarding with void alone leaves runtime rejections unhandled (ignoreVoid: false rejects this pattern)
  void loadDetail(id);
}
```

### Exceptions and non-applicability

- This rule does not forbid "starting asynchronously without blocking the current synchronous callback", but requires rejections to be explicitly handled at the start point or inside the wrapping function (for example `task().catch(handleError)`), rather than a bare call or bare `void`.
- JavaScript files not integrated with the type service cannot run `@typescript-eslint/no-floating-promises` and need runtime `unhandledrejection` monitoring together with code review as the safeguard.

### Verification and coverage boundaries

Separately make the request reject, the success callback throw, and error reporting fail. Check which errors enter the recovery UI and which segment still produces a new rejection. Passing `ignoreVoid: false` alone cannot prove the whole chain is safe.

- **Type-aware static checking (`static` + `type`)**: `eslint.config.mjs` provides real TS type information respectively for application source (`tsconfig.app.json`), tests and configuration (`tsconfig.node.json`), and verification fixtures (`tsconfig.fixtures.json`), enabling `@typescript-eslint/no-floating-promises: ['error', { ignoreVoid: false, ignoreIIFE: false }]`, `@typescript-eslint/no-misused-promises: 'error'`, and `@typescript-eslint/await-thenable: 'error'`. `scripts/verify-fixtures.mjs` doubly confirms through `calculateConfigForFile` and diagnostic verification that the configured rules truly take effect.
- **Coverage boundary (`manual`)**: the checker covers less than this rule requires; the following shapes pass lint and need manual review: (1) `.then(a, b)` / `.catch(h)` already counts as handled, so a downstream rejection from the handler itself throwing is not caught by lint; (2) the `react-tsx` and `vue-sfc` ESLint blocks have no type-information project and do not enable `@typescript-eslint/no-floating-promises`, `@typescript-eslint/no-misused-promises`, or `@typescript-eslint/await-thenable`, so these three checks do not cover Promise handling in the React/Vue samples. Static checking also cannot judge whether the inside of `.catch(...)` truly feeds errors back to the user or recovers state (for example, an empty callback `.catch(() => {})` or a catch containing only comments can pass lint yet silently swallow unexpected rendering or runtime faults); behavior tests and manual review have to catch what it misses.

## FE-TS-002 · Narrow unknown external data with discriminated unions and disallow explicit any escape hatches {#fe-ts-002}

**Level**: Mandatory · **Domain**: TS

Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.

### Requirements

1. **Unknown or untrusted input must be annotated as `unknown` and narrowed at runtime before consumption**:
   - Payloads lacking a trusted structure (including `JSON.parse()` results, unverified JSON returned by `fetch`, `window.postMessage` messages, third-party dynamic callback parameters, and caught unknown exceptions) must be received as `unknown`. Stored original text known to be `string | null` may keep its precise type, but must still be validated after parsing;
   - Before reading properties or calling methods, it must be safely narrowed to a concrete domain type through `typeof`, `Array.isArray`, `instanceof`, `in`, a test-covered type predicate (`value is T`), or a structured parser (consistent with `FE-API-001`).
2. **Using explicit `any` or unvalidated assertions in business code to escape type checking is forbidden**:
   - Writing explicit `any` in parameters, variables, return values, or generic arguments (such as `Promise<any>`, `Record<string, any>`, `any[]`) is forbidden;
   - Fooling static checking by "mechanically replacing `: any` with `as TargetType` or `as unknown as TargetType`" is forbidden, because according to TypeScript Everyday Types, type assertions are completely erased after compilation and produce no runtime protection.
3. **Use discriminated unions and `never` exhaustiveness checking to model mutually exclusive states**:
   - For asynchronous loading states (`idle` / `loading` / `ready` / `error`), error classification, or event-message dispatch, a union type with a literal discriminant key (such as `kind` or `status`) should replace multiple independent boolean flags, and a `never` helper function should be used in the `switch` default branch to guarantee new branches are discovered at compile time.

**Separate shape checking from business judgment.** When the network returns `{ kind: "ready", rows: [null] }`, recognizing `kind` and verifying `Array.isArray(rows)` is still not enough. Check item by item that objects are non-null, required fields, and numeric ranges, and distinguish a legitimate empty array from an unparseable response.

### Rationale and typical failure consequences

- **The contagious blindness of `any`**: unlike the safe top type `unknown`, `any` simultaneously turns off bidirectional type checking of both inputs and outputs, and silently spreads to downstream modules along function return values and destructuring assignments, turning field renames, null references, and parameter misordering that could have been exposed at compile time into online `TypeError: Cannot read properties of undefined`.
- **Fragile multi-boolean state bundles**: if state is modeled with `{ isLoading: boolean; error?: string; data?: Rule }`, the type system permits the contradictory combination of `isLoading: true`, `error: '超时'` ("timeout"), and `data: oldRule` simultaneously, and the rendering layer can only guess the state through layers of defensive `if`s; with a discriminated union instead, illegal states are unconstructible at the type level.
- **Pseudo-safe type assertions**: merely changing `const data: any = JSON.parse(raw)` to `const data = JSON.parse(raw) as UserProfile` may escape `no-explicit-any`, but missing external fields will still crash at runtime.

### Positive example

```ts
export type SyncMessage =
  | { readonly kind: 'rule-updated'; readonly ruleId: string; readonly version: number }
  | { readonly kind: 'sync-failed'; readonly retryable: boolean; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSyncMessage(payload: unknown): SyncMessage | null {
  if (!isRecord(payload) || typeof payload.kind !== 'string') {
    return null;
  }

  if (
    payload.kind === 'rule-updated' &&
    typeof payload.ruleId === 'string' &&
    payload.ruleId.trim().length > 0 &&
    typeof payload.version === 'number' &&
    Number.isInteger(payload.version) &&
    payload.version >= 1
  ) {
    return {
      kind: 'rule-updated',
      ruleId: payload.ruleId,
      version: payload.version
    };
  }

  if (
    payload.kind === 'sync-failed' &&
    typeof payload.retryable === 'boolean' &&
    typeof payload.reason === 'string'
  ) {
    return {
      kind: 'sync-failed',
      retryable: payload.retryable,
      reason: payload.reason
    };
  }

  return null;
}

function assertNever(_unexpected: never): never {
  throw new Error('未处理的同步消息分支');
}

export function describeSyncMessage(message: SyncMessage): string {
  switch (message.kind) {
    case 'rule-updated':
      return `规则 ${message.ruleId} 已更新至 v${message.version}`;
    case 'sync-failed':
      return message.retryable
        ? `同步失败（可重试）：${message.reason}`
        : `同步失败：${message.reason}`;
    default:
      return assertNever(message);
  }
}
```

On success the message gives the updated rule ID and version. 同步失败 means “Sync failed,” and 可重试 means “Retry available.” An unhandled message variant raises an error.

### Negative example

```ts
// Violation 1: explicit any switches off all type checking; field typos and null accesses are completely silent at compile time
export function handleSyncMessageBad(payload: any): string {
  if (payload.kind === 'rule-updated') {
    return `规则 ${payload.ruleId.toUpperCase()} 版本 ${payload.verison}`;
  }
  return payload.reason.trim();
}

// Violation 2: an unvalidated `as` assertion masquerading as a safer `any`; once erased at compile time it crashes on malformed input at runtime just the same
export function parseSyncMessageFakeSafe(raw: string): { kind: 'rule-updated'; ruleId: string } {
  return JSON.parse(raw) as { kind: 'rule-updated'; ruleId: string };
}
```

The message reads “Rule … version …” with the ID and version filled in.

### Exceptions and non-applicability

- If a very few low-level type utilities or declaration adapter layers for untyped third-party libraries truly cannot be expressed with `unknown` due to function-parameter contravariance or conditional-type inference limits, local exemption is allowed in a separately isolated adapter module with explanatory comments, but externally exported types must never expose `any`. The checker is `no-explicit-any: 'error'` covering all TS source, so an exemption must be registered with a reasoned `eslint-disable-next-line @typescript-eslint/no-explicit-any -- <reason and exit condition>`; do not disable it for a whole file.
- Pure JavaScript files have no TypeScript static type checking and need a safety net of runtime defensive validation (`FE-API-001`, `FE-JS-008`) and unit tests.

### Verification and coverage boundaries

First add a third variant to `SyncMessage`; when the branch is omitted, a type error should be reported at `assertNever(message)`. Then add from network input an unknown tag, missing fields, bad items in an array, and a legitimate zero value. The first few should enter the protocol-error branch and retain the diagnostic position, and the last should display normally. A type predicate declaration itself cannot prove the function body is correct.

- **Static checking (`static`)**: `eslint.config.mjs` enables `@typescript-eslint/no-explicit-any: 'error'` (including `as any`), a selector for double assertions (application source only), `@typescript-eslint/ban-ts-comment`, and `@typescript-eslint/switch-exhaustiveness-check` (application source only). Five `@typescript-eslint/no-unsafe-*` rules are enabled as warnings for application source. These checks are continuously verified through positive/negative fixtures under `fixtures/lint/` and the production-path in-memory probe in `scripts/verify-fixtures.mjs`.
- **Type checking (`type`)**: this repository's `tsconfig.app.json`, `tsconfig.node.json`, and `tsconfig.fixtures.json` all enable `strict: true` (including `noImplicitAny` and `useUnknownInCatchVariables`), preventing implicit `any` and unnarrowed `unknown` property access at compile time.
- **Unit tests (`unit`)**: `tests/unit/contracts.test.ts` tests the runtime narrowing parser for external `unknown` payloads with positive and malformed boundary inputs, proving the runtime type guards are truly effective.
- **Manual review boundary (`manual`)**: the rigor of the internal logic of custom type predicates `value is T`, and the state-modeling quality of discriminated unions, still require continuous safeguarding by unit tests and manual review. Warnings from `no-unsafe-*` also need judgment about whether they indicate a real defect.

## FE-TS-003 · Check nullability in the real project before asserting {#fe-ts-003}

**Level**: Mandatory · **Domain**: TS

Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.

### Requirements

Before claiming strict type checking covers an entry point, confirm that the file is within the scope of the actual `tsc -p` project or framework checker. Check the inherited `strict` and `strictNullChecks`, and separately check `noUncheckedIndexedAccess`. This repository's root `tsconfig.json` already declares `strict: true` and `noUncheckedIndexedAccess: true` (`strictNullChecks` is included in the `strict` family), but its `include` does not cover the react-next / vue-nuxt samples, so it cannot serve as configuration evidence for them; each sample stands on its own `tsconfig` (react-next, for example, already carries `strict` and `noUncheckedIndexedAccess`). The third item still cannot be inferred from `strict` alone, and checking should take the final options and file list output by `tsc -p <project> --showConfig` as authoritative.

Branch first on values that may be missing, and validate the actual node type when necessary. Before using an external string to look up a property on an ordinary object, check that it is an own property first; keys such as `toString` and `constructor` otherwise resolve to prototype members, and a nullish fallback does not prevent that. Using `!`, `as`, or a query method's generic parameter in place of existence and shape checks is forbidden. When the current node is needed after an asynchronous boundary, re-query it or check its mount ownership.

### Rationale and typical failure consequences

After a redesign, "Retry" changes from a button into a link, yet `querySelector<HTMLButtonElement>()!` still compiles. Writing `disabled` may merely add an ordinary attribute to the link, and the user can still activate it.

### Positive example

```ts
export function disableRetry(root: ParentNode) {
  const node = root.querySelector('[data-retry]');
  // A cross-window (iframe) node needs its own window's constructor; the current window's HTMLButtonElement test would be false
  const view = node?.ownerDocument.defaultView;
  if (!view || !(node instanceof view.HTMLButtonElement)) throw new Error('缺少重试按钮');
  node.disabled = true;
}

// Index reads: under noUncheckedIndexedAccess the result includes undefined, so branch first
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  const first = rows[0];
  if (first === undefined) throw new Error('缺少首行');
  return first.totalCents;
}
export function labelFor(labels: Record<string, string>, key: string): string {
  // Check own properties first: for 'toString'/'constructor', labels[key] reads a prototype
  // function that ?? cannot catch
  const label = Object.hasOwn(labels, key) ? labels[key] : undefined;
  return label ?? key;
}
```

The errors report a missing retry button or a missing first row.

### Negative example

```ts
export function disableRetry(root: ParentNode) {
  root.querySelector<HTMLButtonElement>('[data-retry]')!.disabled = true;
}
export function firstTotal(rows: readonly { totalCents: number }[]): number {
  return rows[0]!.totalCents; // Throws at runtime on an empty array, while the type claims a value always exists
}
```

### Exceptions and non-applicability

Invariants strictly guaranteed by the template within the same document may be handled centrally. When it truly cannot be expressed through control flow, state the source of the guarantee for the assertion and prove the precondition with a template-change test. Cross-window nodes require the corresponding window's constructor.

### Verification and coverage boundaries

Use `tsc -p tsconfig.app.json --showConfig` to check the target files and options. Insert a button, a link, and an empty container respectively; only the button may be disabled, and the other two must report a structural error.

This repository's type gate covers the files specified by configuration and does not validate all templates and assertion preconditions.

- **Static checks (`static`, `partial`)**: `@typescript-eslint/no-non-null-assertion` is enabled for application source (rule-explorer and react-next), Vue script blocks, and fixtures, and is explicitly off for tests — non-null assertions in `tests/` are mostly fixture preconditions and would only flood the output. A genuinely checkable precondition is registered with a reasoned `eslint-disable`. `as` assertions and `tsconfig` coverage cannot be checked; paired fixtures are in `fixtures/lint/`.

## FE-TS-004 · Encode omission, clearing and assignment separately {#fe-ts-004}

**Level**: Recommended · **Domain**: TS

Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback.

### Requirements

First agree what a missing key, `null`, and `""` each mean in the request body. Construct the update object from explicit intent, instead of scattering whole-form default values into the request. Using `Partial` to describe all optional fields cannot automatically restrict which fields may be modified.

When explicit assignment of `undefined` to an optional property must be rejected, enable `exactOptionalPropertyTypes` and check whether the type explicitly includes it. This repository's root configuration, fixture configuration, framework examples, and the downstream base `downstream/tsconfig.base.json` all enable this option — the handbook's recommended posture is to enable it with that base; the construction function below does not depend on the switch and holds with it on.

### Rationale and typical failure consequences

Keeping the original value, restoring the template, actively clearing, and entering new content are four operations. `value || null` sends an empty string as restore-template, and in a whole-record update may also overwrite fields the user never edited.

### Positive example

```ts
type Edit = { kind: 'keep' } | { kind: 'inherit' } | { kind: 'set'; value: string };
type Patch = { note?: string | null };

export function notePatch(edit: Edit): Patch {
  switch (edit.kind) {
    case 'keep':
      return {};
    case 'inherit':
      return { note: null };
    case 'set':
      return { note: edit.value }; // An empty string means: show no note
    default:
      return assertNever(edit); // Consistent with FE-TS-002's exhaustiveness rule: an invalid kind must not silently return undefined
  }
}

function assertNever(value: never): never {
  throw new Error(`未知的编辑意图: ${JSON.stringify(value)}`);
}
```

The error names the unknown edit intent and includes its serialized value.

### Negative example

```ts
export function notePatch(value?: string) {
  return { note: value || null }; // Untouched and deliberately cleared both collapse into "restore the template default"
}
```

### Exceptions and non-applicability

A full-replacement (whole-record) contract may require every field to be present. If the backend forbids null or does not distinguish the empty string from absence, adjust the types and UI options; do not unilaterally introduce a third encoding.

### Verification and coverage boundaries

Separately keep the original value, restore the template, clear, and enter new text. Check that the sent object respectively lacks note, contains null, contains an empty string, and contains the new text, and that each effect persists after refresh.

This repository is not connected to a real note service, and type checking cannot verify remote update semantics.

## FE-TS-005 · Use type parameters for relationships callers need {#fe-ts-005}

**Level**: Recommended · **Domain**: TS

Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship.

### Requirements

First describe the required relationship with two real calls. For list lookup, the returned element should retain the input row's additional fields and allow not-found. Prefer letting the compiler infer types from arguments, constraining only the properties the algorithm actually reads.

If whatever return type the caller writes passes, check whether `as T` is masking the lack of a decoder. Complex conditional types and overloads are worth keeping only when they eliminate real errors and their error messages are understandable.

### Rationale and typical failure consequences

The same input can be arbitrarily declared as a user or an invoice; editor hints will look very precise, while genuinely missing properties can only be exposed at runtime.

### Positive example

```ts
export function findById<T extends { id: string }>(rows: readonly T[], id: string) {
  return rows.find((row) => row.id === id);
}
const row = findById([{ id: 'a', totalCents: 45 }], 'a');
export const amount = row?.totalCents; // number | undefined

// Legitimate generic: the return type is inferred from the caller-supplied parser,
// which validates at runtime — unlike the negative decode<T>(payload): T, T has a
// real source and failure is handled explicitly
export function decodeWith<T>(payload: unknown, parse: (value: unknown) => T): T {
  return parse(payload);
}
export const decoded = decodeWith({ totalCents: 45 }, (value) => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('totalCents' in value) ||
    typeof value.totalCents !== 'number'
  ) {
    throw new Error('载荷缺少数值 totalCents');
  }
  return { totalCents: value.totalCents };
});
```

The error says “Payload must contain a numeric totalCents field.”

### Negative example

```ts
function decode<T>(payload: unknown): T {
  return payload as T;
}
const row = decode<{ totalCents: number }>({ total: '45.00' });
row.totalCents.toFixed(2);
```

### Exceptions and non-applicability

Type factories or declaration files may need explicit type arguments. If the caller provides a parsing function or a value describing the structure, the return type can be inferred from it, and the runtime failure branch still needs verification.

### Verification and coverage boundaries

Call the positive example with an order row and a member row respectively and check that each one's fields are inferable. Passing a row without id should report a type error, and querying a nonexistent identifier should return undefined.

Generic complexity metrics cannot tell whether an API reads well, and this repository sets no limit on generic nesting depth.

# Chapter 06 · Component Design, State Management, and Data Flow

## FE-CMP-001 · Maintain a single source of truth by deriving computable data instead of storing redundant state copies {#fe-cmp-001}

**Level**: Mandatory · **Domain**: CMP

Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.

### Requirements

1. **Maintain a single authoritative source of state (Single Source of Truth)**: a component or state module must store only **minimal, mutually orthogonal canonical source state** (for example the original list `items`, the search term `query`, the filter level `level`, and the currently selected identifier `selectedId`).
2. **Any data that can be computed from existing state or external input must be derived at read time; do not maintain a redundant copy as state** (Vue/Angular `computed` is lazy: it recalculates when read, not immediately):
   - The filtered list (`filteredItems`), the number of matches (`matchedCount`), the total amount (`totalPrice`), whether all items are selected (`isAllSelected`), whether the form can be submitted (`canSubmit`), and the current item object corresponding to `selectedId` (`selectedItem`) must all be derived from the source state;
   - **Never** store the same business object in two independent mutable states at once — the list array and `selectedItem` — and **never** use `useEffect`, `watch`, `effect()`, or `$effect` to listen for source-state changes and then manually call `setState` to synchronize a derived copy.
3. **How this maps across frameworks**:
   - **React 19**: compute directly in the component render body (use `useMemo` for pure memoization only when measurement shows a high computational cost; note that `useMemo` is only a performance hint — React may discard its cache and recompute, so the derivation itself must be cheap enough to redo and its result must not depend on a cache hit; build a real cache layer when a guaranteed cache is needed); see the framework-specific rule `FE-REACT-003`;
   - **Vue 3.5+**: use a pure, side-effect-free `computed()`; see the framework-specific rule `FE-VUE-001`;
   - **Angular 22**: use a lazily memoized `computed()` Signal; see the framework-specific rule `FE-ANG-001`;
   - **Svelte 5**: use purely declarative `$derived` / `$derived.by`; see the framework-specific rule `FE-SVELTE-001`; the form in which `$derived` can be temporarily overridden is not a path recommended by this rule, because overriding reintroduces the copy-synchronization problem;
   - **Plain TypeScript / generic Store**: derive the view model on demand from an authoritative state snapshot through pure selector functions.

**First confirm that the data needed for derivation is complete.** When all orders are held locally, the count can be obtained from the filtered result. When the server returns only the current page, `rows.length` can only represent the number of items on this page. Query totals, permission decisions, settlement prices, and the like must retain the authoritative result and its applicable conditions; they must not be guessed from partial data.

### Rationale and typical failure consequences

Once copies of the same business fact are stored in multiple places, the system must manually keep the copies in sync along every update path (addition, deletion, bulk refresh, filtering, sorting, clearing, and error recovery). As features evolve, some path will inevitably be missed, producing defects that are hard to reproduce:

- **State drift**: the backend refreshes the `rules` list and updates a rule's title or constraint level, but `selectedRule` holds a copy of the old object, so the list on the left shows the new title while the detail pane on the right still shows the old content;
- **Extra renders and timing flicker**: using a side-effect hook to synchronize `query` into `filteredRules` state first renders one frame with the old `filteredRules` (producing a wrong empty state or flicker), then triggers a second render before the new result appears;
- **State-synchronization loops**: two states that are copies of each other write back to one another inside side effects, easily triggering infinite re-renders or race-condition overwrites.

### Positive example

```ts
export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

// Source-of-truth state holds only the minimal orthogonal set: all rules, search term, level filter, currently selected ID
export interface ExplorerCanonicalState {
  readonly rules: readonly RuleSummary[];
  readonly query: string;
  readonly levelFilter: 'ALL' | '强制' | '推荐' | '参考';
  readonly selectedRuleId: string | null;
}

export interface ExplorerDerivedView {
  readonly filteredRules: readonly RuleSummary[];
  readonly totalCount: number;
  readonly matchedCount: number;
  readonly selectedRule: RuleSummary | null;
}

// Derived on the fly by pure functions (same idea in a React render body, Vue/Angular computed, Svelte $derived)
export function deriveExplorerView(state: ExplorerCanonicalState): ExplorerDerivedView {
  const normalizedQuery = state.query.trim().toLowerCase();

  const filteredRules = state.rules.filter((rule) => {
    const levelMatched = state.levelFilter === 'ALL' || rule.level === state.levelFilter;
    if (!levelMatched) {
      return false;
    }
    if (normalizedQuery === '') {
      return true;
    }
    return (
      rule.id.toLowerCase().includes(normalizedQuery) ||
      rule.title.toLowerCase().includes(normalizedQuery)
    );
  });

  // The selected detail is derived from the full `rules` list: it may stay after being filtered out; whether to keep it is a product decision.
  // That differs from a batch-operation target, which counts visible rows only (see FE-CMP-003): filtered out means not counted.
  // If the product requires clearing the detail when filtered out, clear selectedRuleId on filter change
  const selectedRule =
    state.selectedRuleId === null
      ? null
      : (state.rules.find((rule) => rule.id === state.selectedRuleId) ?? null);

  return {
    filteredRules,
    totalCount: state.rules.length,
    matchedCount: filteredRules.length,
    selectedRule
  };
}
```

The level values are 强制 (mandatory), 推荐 (recommended), and 参考 (reference).

### Negative example

```ts
// Violation: filteredRules and matchedCount — both computable — plus the whole selectedRule object, all stored as parallel mutable copies
export class RedundantExplorerStore {
  rules: RuleSummary[] = [];
  query = '';
  filteredRules: RuleSummary[] = [];
  matchedCount = 0;
  selectedRule: RuleSummary | null = null;

  setRules(nextRules: RuleSummary[]): void {
    this.rules = nextRules;
    // Defect 1: updating the source data without syncing filteredRules, matchedCount, and selectedRule immediately drifts the state
  }

  selectRule(rule: RuleSummary): void {
    // Defect 2: caching a whole-object copy leaves selectedRule on the old snapshot after the source list refreshes titles or status
    this.selectedRule = { ...rule };
  }

  setQuery(nextQuery: string): void {
    this.query = nextQuery;
    this.filteredRules = this.rules.filter((item) => item.title.includes(nextQuery));
    // Defect 3: forgetting to sync matchedCount makes the UI count disagree with the number of list rows
  }
}
```

### Exceptions and non-applicability

- **Local form-editing drafts**: while the user is editing a form that has not yet been submitted, the initial data passed in by the parent (such as `initialDraft`) represents the "starting point of editing" rather than a real-time mirror; in this case maintaining a local editable copy and writing it back to the authoritative source on save is a reasonable design, but the boundary must be delimited by clear naming (`initial*` / `default*`) and a controlled reset mechanism.
- **Caching expensive pure derivations**: if performance profiling confirms that a derived computation (such as building an inverted index over tens of thousands of rows) actually causes interaction frame drops, prefer the framework's official memoized derivation primitives (`computed`, `$derived`, `useMemo`) rather than demoting the derived result to mutable copy state manually synchronized through side effects. Vue/Angular `computed` and `$derived` are semantic caches; React `useMemo` is not — its cache may be discarded, so do not rely on it skipping computation for correctness or a performance floor.

### Verification and coverage boundaries

Replace the full set of 56 items with the 6 items of the last page returned by the server. The page should distinguish the 6 items on this page from the total of 56 items. If the protocol does not return a total, display the known range or the next-page state.

- **Manual review only (`manual-only`)**: a generic static checker cannot automatically determine across frameworks whether a given field is an independent business draft or derivable redundant state, so this rule is marked `manual-only` at the cross-framework layer (for framework-specific anti-pattern checks, such as Vue `vue/no-side-effects-in-computed-properties`, see the framework-specific rules in Chapters 07–10).
- **Verification recommendation**: in state-module unit tests, explicitly verify that "after the source list is refreshed, the filtered view, the statistics, and the selected item's details always remain consistent", without manually calling any additional synchronization method.

## FE-CMP-002 · Keep components focused with unidirectional data flow contracts {#fe-cmp-002}

**Level**: Recommended · **Domain**: CMP

Design components around a single clear responsibility with explicit unidirectional input/output contracts, and never mutate parent-owned props in place. Reusing existing base components is governed by FE-AGT-002.

### Requirements

1. **Keep components single-responsibility and clearly layered**:
   - Keep **reusable presentation/basic-interaction components** (focused on visual structure, keyboard accessibility, and controlled event output) from the **business container/orchestration layer** (responsible for data requests, state-machine coordination, routing, and permission decisions);
   - A single component should not simultaneously take on network requests, complex data formatting, multi-field form validation, global-state write-back, and multi-section DOM assembly; when a component's responsibilities bloat, split it along independent business units or pure helper functions.
2. **Adhere to a unidirectional data-flow input/output contract**:
   - Data is passed top-down through read-only inputs (`props` / `input()` / constructor parameters), and change intent is handed back bottom-up to the state owner through semantic callbacks or explicit events (`onFilterChange`, `emit('select', id)`) for handling;
   - **A child component must not directly modify input values passed in by the parent or mutate their nested object/array fields in place**, ensuring that the state-change path is unique and traceable.
   - **IME composition rule (same as `FE-REACT-005` and `FE-VUE-001`)**: the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.
3. **When designing a public API, write two call sites first.** Make clear the input defaults, when events fire, whether the payload is a snapshot, whether external updates re-emit events, and which actions stop when disabled. Express mutually exclusive modes with a discriminated input type, not with several mutually contradictory switches.

Before adding a component, prefer reusing existing base components and avoid parallel wrappers; see the main rule `FE-AGT-002`. This rule does not repeat those requirements.

### Rationale and typical failure consequences

- **Implicit reverse modification destroys predictability**: a child component directly executing `props.filters.keyword = ''` bypasses the parent's state machine, validation logic, and logging hooks, causing occasional desynchronization in neighboring sibling components or derived computations, with no way during troubleshooting to find who changed the data;
- **Monolithic components are hard to test and evolve**: once `fetch`, debouncing, error retries, permission decisions, and a 500-line template are all crammed into one component, unit tests are forced to construct the entire network and global environment, and a minor UI adjustment may drag in core business regressions;

### Positive example

```ts
export interface FilterBarInput {
  readonly query: string;
  readonly activeLevel: 'ALL' | '强制' | '推荐' | '参考';
  readonly disabled?: boolean;
}

export interface FilterBarEvents {
  readonly onQueryChange: (nextQuery: string) => void;
  readonly onLevelChange: (nextLevel: FilterBarInput['activeLevel']) => void;
  readonly onReset: () => void;
}

// Compliant: the base presentational component takes read-only input and emits clearly named callbacks; it fires no requests and never mutates its inputs.
// The caller provides the levelGroup container and buttons with data-level; this component supplies
// the roles and keyboard model — aria-checked on its own doesn't make the pattern work.
export function bindFilterBarView(
  elements: {
    readonly input: HTMLInputElement;
    readonly resetButton: HTMLButtonElement;
    readonly levelGroup: HTMLElement;
    readonly levelButtons: readonly HTMLButtonElement[];
  },
  initialInput: FilterBarInput,
  events: FilterBarEvents
): { readonly update: (nextInput: FilterBarInput) => void; readonly dispose: () => void } {
  const controller = new AbortController();
  const { signal } = controller;
  let latest = initialInput;
  let composing = false;

  if (
    !elements.levelGroup.getAttribute('aria-label') &&
    !elements.levelGroup.getAttribute('aria-labelledby')
  ) {
    throw new Error('radiogroup 必须提供 aria-label 或 aria-labelledby');
  }

  const syncInput = (): void => {
    // No write-back during composition: a per-keystroke parent transform (trim/uppercase) or an external
    // change would break the IME and make the cursor jump; transform on blur/submit, and let
    // compositionend sync once from the latest external value
    if (!composing && elements.input.value !== latest.query) {
      elements.input.value = latest.query;
    }
  };

  const applyView = (input: FilterBarInput): void => {
    latest = input;
    syncInput();
    elements.input.disabled = Boolean(input.disabled);
    elements.resetButton.disabled = Boolean(input.disabled);

    for (const btn of elements.levelButtons) {
      const checked = btn.dataset.level === input.activeLevel;
      btn.setAttribute('aria-checked', String(checked));
      // Roving tabindex: one Tab stop in the group; arrow keys move within it
      btn.tabIndex = checked ? 0 : -1;
      btn.disabled = Boolean(input.disabled);
    }
  };

  // A mutually exclusive single-choice group uses radio semantics, not aria-pressed toggle semantics
  elements.levelGroup.setAttribute('role', 'radiogroup');
  for (const btn of elements.levelButtons) btn.setAttribute('role', 'radio');

  elements.input.addEventListener(
    'compositionstart',
    () => {
      composing = true;
    },
    { signal }
  );
  elements.input.addEventListener(
    'compositionend',
    () => {
      composing = false;
      syncInput();
    },
    { signal }
  );
  elements.input.addEventListener(
    'input',
    () => {
      events.onQueryChange(elements.input.value);
    },
    { signal }
  );
  elements.resetButton.addEventListener(
    'click',
    () => {
      events.onReset();
    },
    { signal }
  );

  const VALID_LEVELS: ReadonlySet<string> = new Set(['ALL', '强制', '推荐', '参考']);
  const isValidLevel = (value: string | undefined): value is FilterBarInput['activeLevel'] =>
    value !== undefined && VALID_LEVELS.has(value);

  const selectButton = (btn: HTMLButtonElement): void => {
    if (btn.disabled) return;
    const nextLevel = btn.dataset.level;
    if (isValidLevel(nextLevel)) events.onLevelChange(nextLevel);
  };
  for (const btn of elements.levelButtons) {
    btn.addEventListener('click', () => selectButton(btn), { signal });
  }

  // Radio keyboard model: arrows move and select, Home/End jump to the ends; skip disabled items
  elements.levelGroup.addEventListener(
    'keydown',
    (event) => {
      const enabled = elements.levelButtons.filter((btn) => !btn.disabled);
      const current = enabled.indexOf(document.activeElement as HTMLButtonElement);
      if (current < 0 || enabled.length === 0) return;
      let next: number;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        next = (current + 1) % enabled.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        next = (current - 1 + enabled.length) % enabled.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = enabled.length - 1;
      else return;
      event.preventDefault();
      const nextButton = enabled[next];
      if (!nextButton) return;
      nextButton.focus();
      selectButton(nextButton);
    },
    { signal }
  );

  applyView(initialInput);
  return { update: applyView, dispose: () => controller.abort() };
}
```

The filter accepts 强制 (mandatory), 推荐 (recommended), and 参考 (reference), along with `ALL`.

### Negative example

```ts
export interface MutableFilterState {
  query: string;
  activeLevel: string;
  results: unknown[];
}

// Violation 1: a plain filter control mutates the parent's state object in place, breaking one-way data flow
// Violation 2: coupling network requests directly inside a presentational control makes the component unreusable and hard to test in isolation
export function mountCoupledFilterBarBad(
  inputEl: HTMLInputElement,
  parentState: MutableFilterState
): void {
  inputEl.addEventListener('input', () => {
    parentState.query = inputEl.value;
    void fetch(`/api/rules?q=${encodeURIComponent(parentState.query)}`)
      .then((res) => res.json())
      .then((data) => {
        parentState.results = data as unknown[];
      });
  });
}
```

### Exceptions and non-applicability

- When using a framework's official controlled two-way binding syntax in Vue (`defineModel()` / `v-model`), Angular (`model()`), or Svelte (`$bindable()`), change events and state ownership remain constrained by the framework's explicit protocol and may be adopted normally per the framework specification; however, you still must not bypass the protocol to directly modify deep fields of a parent object in place.
- A simple page-level view with no cross-page reuse need and short, clear code does not need to force 40 lines of code into multiple layers of transparent forwarding components for the sake of formal layering.

### Verification and coverage boundaries

Run the old entry point and the new entry point side by side. Cancellation should return focus in each case; after a rejection, the current object should be retained and recovery should be allowed.

- **Manual review only (`manual-only`)**: component responsibility boundaries and data-flow clarity are design-layer review topics and must be controlled through manual code review at the cross-framework layer (for the static interception rule against directly rewriting `props` in Vue single-file components, see the framework-specific rule `FE-VUE-001` in Chapter 08).
- **Review focus**: check whether input objects are annotated `readonly` to prevent in-place modification, and whether the presentation component can be verified purely through inputs/event callbacks without starting back-end services.

## FE-CMP-003 · Bind row state and actions to a stable identity {#fe-cmp-003}

**Level**: Mandatory · **Domain**: CMP

Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position.

### Requirements

Rows that can be inserted, reordered, or reused must associate component state, drafts, and the operation target with a stable identity that is unique within the corresponding collection. The current index, a mutable name, or a random number newly generated on each render must not serve as that identity. When an identifier is unique only within a tenant, tenants must also be isolated; a composite key must use a structured encoding (such as `JSON.stringify([tenantId, id])`), not separator concatenation — if a tenant or ID contains the separator, concatenated keys collide and can cross tenants.

Distinguish three kinds of identifiers. The render key is used to match instances, the business identifier is used for reading and writing, and the DOM identifier is used to associate labels and descriptions. A newly added unsaved row may be assigned a local key at creation time; after the server identifier is received, make clear how the editing state is retained.

### Rationale and typical failure consequences

First select the second row, then sort in descending order by name. If only the index is stored, the check mark may jump to another record. Even if the render key is correct, constructing a batch request by index will still process the wrong object.

### Positive example

```js
// The selection set uses tenant-scoped composite keys, so identical IDs across tenants never collide; this operation explicitly handles only the visible selected rows.
// Structured encoding avoids concatenation collisions: `${'t:1'}:${'B'}` and `${'t'}:${'1:B'}` concatenate to the same string; JSON encoding keeps them apart
export function scopedKey(tenantId, id) {
  return JSON.stringify([tenantId, id]);
}
export function selectedVisibleIds(tenantId, rows, selectedKeys) {
  return rows.filter((row) => selectedKeys.has(scopedKey(tenantId, row.id))).map((row) => row.id);
}
const selected = new Set([scopedKey('t1', 'B')]);
selectedVisibleIds('t1', [{ id: 'B' }, { id: 'A' }], selected); // ['B']
```

The render key and the business identifier share the same source (for the framework syntax, see `FE-REACT-004`):

```tsx
// Compliant: key on the tenant-scoped stable business ID — not the index, not the bare id
// (identical IDs from several tenants in one list would clash); in-row draft state follows the business
// object. Bare row.id is acceptable only when the list is already tenant-isolated; note that premise in code
rows.map((row) => <RowEditor key={scopedKey(row.tenantId, row.id)} row={row} />);
```

### Negative example

```js
const checkedIndexes = new Set([1]); // Initial order: A, B
const sorted = [{ id: 'B' }, { id: 'A' }];
const targets = sorted.filter((_, i) => checkedIndexes.has(i)); // now points at A — wrong row
```

### Exceptions and non-applicability

Completely fixed stateless display items may be rendered by position. As soon as insertion, reordering, editing, or selection is allowed, reassess key stability and the business identifier.

### Verification and coverage boundaries

Among A and B, select B and fill in a draft; after reversing the order, check that the draft and the selection still belong to B. After B is filtered out, the batch-operation target is empty (visible rows only), but the selection set is kept by default and B is reselected when the filter is restored; whether the detail pane stays is a separate question (see `FE-CMP-001`). If the product wants filtering to clear the selection, clear the set explicitly on filter change instead of dropping it as a side effect of computing targets.

This example only demonstrates the computation of visible selected items and how to choose the render key; it does not support inferring that framework instances, cross-page selection, and back-end authorization have all been verified. Static checks cover three slices: `vue/require-v-for-key` checks Vue template `v-for` for a missing `key`; selectors check JSX `map` callbacks that directly return an element without a `key` or a bare Fragment; and the local `lingxiao/no-index-key` rule warns when a `key` directly uses the `map` index. Paired fixtures are in `fixtures/lint/`, and coverage is marked `partial`. Conditional or logical expression returns, missing keys assigned to a variable before rendering, and whether a composite key is stable cannot be checked and still need review and tests.

## FE-CMP-004 · Separate controlled values from versioned drafts {#fe-cmp-004}

**Level**: Recommended · **Domain**: CMP

Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.

### Requirements

Choose only one current-value owner for the same field. In controlled mode, read the upstream `value` and report change intent. In uncontrolled mode, take `defaultValue` only at initialization or on an explicit reset; do not reset user input every time a new property is received. Different fields may use different modes.

When entering editing, record the object, the base version, and a baseline content snapshot; when adding, create a separate empty draft. Whether there is real divergence is judged by comparing the draft with the baseline snapshot: editing a value and then editing it back to the original counts as no change, so a background refresh should be adopted directly instead of reporting a false conflict from the conservative dirty flag. A background refresh may update a form that has not been modified. If it has been modified, retain the draft and surface the conflict; do not secretly replace the base version with the new version. Before switching records, decide whether to save, stash, or discard.

### Rationale and typical failure consequences

While the user is editing the address of item A, a new version of A arrives in the background. Overwriting directly loses typed characters. Updating only the version while retaining the old draft will, at submission time, bypass the version check that could originally have detected the conflict.

### Positive example

```ts
type Entry = { id: string; version: number; name: string };
// baseName is the baseline snapshot taken when editing started: divergence is judged against it, not against the new version
type Draft = Entry & { dirty: boolean; baseName: string };

export type RefreshOutcome =
  | { readonly kind: 'switch-required'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'stale'; readonly draft: Draft }
  | { readonly kind: 'version-conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'conflict'; readonly draft: Draft; readonly next: Entry }
  | { readonly kind: 'adopted'; readonly draft: Draft };

export function onRefresh(draft: Draft, next: Entry): RefreshOutcome {
  // Switching to another record: return an explicit signal and make the caller choose first — save, stash, or discard —
  // and must never silently return the old draft and leave the UI showing the previous record
  if (draft.id !== next.id) return { kind: 'switch-required', draft, next };
  if (next.version < draft.version) return { kind: 'stale', draft };
  if (next.version === draft.version) {
    // Same version but content differs from the baseline: the server data contradicts itself; signal it explicitly instead of swallowing it
    return next.name === draft.baseName
      ? { kind: 'stale', draft }
      : { kind: 'version-conflict', draft, next };
  }
  // Real divergence = draft content differs from the baseline snapshot; after editing back to the original, dirty is still true but there is no divergence, so adopt the new version.
  // No conflict either when the new server content matches the draft
  const diverged = draft.name !== draft.baseName;
  if (diverged && draft.name !== next.name) return { kind: 'conflict', draft, next };
  return { kind: 'adopted', draft: { ...next, dirty: false, baseName: next.name } };
}

// Example conflict-resolution action: keep the draft content, advance the base to the new version, and still submit with the new version for optimistic-lock checking.
// Mismatched arguments (wrong record, or version not advanced) are a programming error: throw explicitly instead of advancing the draft base to someone else's version
export function keepDraftOnConflict(draft: Draft, next: Entry): Draft {
  if (draft.id !== next.id || next.version <= draft.version) {
    throw new Error(
      `冲突解决参数不匹配: draft=${draft.id}@${draft.version} next=${next.id}@${next.version}`
    );
  }
  return { ...draft, version: next.version, baseName: next.name, dirty: draft.name !== next.name };
}
```

The error reports mismatched conflict-resolution arguments and includes the draft and incoming IDs and versions.

### Negative example

```ts
function overwriteDraft(draft: { name: string; dirty: boolean }, refreshedName: string) {
  draft.name = refreshedName;
  draft.dirty = false;
}
```

### Exceptions and non-applicability

A read-only detail view may always follow the authoritative data. The example assumes that versions of the same object increase monotonically; if the service returns only an opaque tag, compare according to the protocol and separately guard against out-of-order reads.

### Verification and coverage boundaries

Edit version 3 of item A and enter a new name, then push version 4. Check that both the name and base version 3 are retained and that a conflict is prompted at the same time. The unmodified control group should display version 4.

This example handles only one refresh notification: the conflict state is included in the return type (kind is conflict and carries the new version), and the caller retains this result until the user explicitly chooses to keep the draft or adopt the new version; dirty is a conservative flag, and whether a conflict is reported is governed by comparing the draft with the baseline snapshot `baseName`. The caller must handle every returned `kind` exhaustively: on `switch-required`, first decide to save / stash / discard instead of taking only the `draft` field and continuing to show the old record; `version-conflict` means the same version carries different content (a server-data inconsistency) and must be reported as a diagnostic, not silently adopted or dropped. The version-conflict mechanism is a Lingxiao-edition engineering convention; the React source supports only the controlled/uncontrolled distinction. This repository has not automatically verified the business form lifecycle.

## FE-CMP-005 · Key cached results by scope and invalidate affected views {#fe-cmp-005}

**Level**: Recommended · **Domain**: CMP

Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.

### Requirements

The request layer manages server-data snapshots. Input focus, expanded items, and unsubmitted filter drafts stay on the page. Only submitted parameters that truly affect the response enter the query key, including viewer scope, sorting, page size, and cursor; filter fields must enter the key item by item, because omitting any filter field makes different queries share results. Use a non-sensitive scope identifier and avoid writing credentials into cache keys; entering the original search text into the key may contain sensitive content, so when keys enter logs and persistent caches, consider redacting it or storing only a digest.

After a write is confirmed, list the affected details, lists, filter groups, and totals; decide the invalidation timing for optimistic writes (`FE-CMP-006`) up front: invalidation after confirmation is the default, whereas invalidating first in the optimistic case lets the refetch result overwrite the pending state. Make clear which entries update immediately and which are marked stale and refetched when they become visible again. When signing out of an account, isolate or clear the old cache and prevent late-arriving old requests from repopulating it; whether a removed query's in-flight request writes back into the cache when it arrives late depends on the library and version in use and must be verified against the actual implementation — do not assume removal alone is safe, and check at the response commit point that the viewer scope is still the current account when needed.

### Rationale and typical failure consequences

Updating only the current row looks correct, but after the item is moved to "archived", the "pending" total and other pages still show the old record. Caching only by page number may briefly display the previous organization's data after switching organizations.

### Positive example

```ts
// textKey is how the search text enters the key: verbatim when it isn't sensitive, as a digest when it might be — the caller decides;
// do not default to writing the original text into a key that reaches logs and persistent caches
type Query = { textKey: string; sort: string; size: number; cursor: string | null };

export function pageKey(viewerScope: string, q: Query) {
  return ['reports', viewerScope, q.textKey, q.sort, q.size, q.cursor] as const;
}
// For a cache invalidated by array prefix, a write can match every list in this viewing scope.
export const listsToRefresh = (viewerScope: string) => ['reports', viewerScope] as const;
export const detailKey = (viewerScope: string, id: string) =>
  ['reports', viewerScope, 'detail', id] as const;
export const countsKey = (viewerScope: string) => ['reports', viewerScope, 'counts'] as const;

// After a confirmed write, list the full blast radius: detail, every list prefix, and counts — miss one and a stale number remains
export function keysToRefresh(viewerScope: string, id: string) {
  return [detailKey(viewerScope, id), listsToRefresh(viewerScope), countsKey(viewerScope)] as const;
}

// Account switch: cancel the old scope's in-flight requests first, then remove its cache; before a late response commits, still check that its scope is the current account,
// because whether a removed query's late result repopulates the cache depends on the library implementation — removal alone is not enough
export interface ScopedCache {
  cancelByPrefix(prefix: readonly unknown[]): Promise<void>;
  removeByPrefix(prefix: readonly unknown[]): void;
}
export async function onAccountSwitch(cache: ScopedCache, oldScope: string): Promise<void> {
  await cache.cancelByPrefix(['reports', oldScope]);
  cache.removeByPrefix(['reports', oldScope]);
}
export const isCurrentScope = (responseScope: string, currentScope: string): boolean =>
  responseScope === currentScope;
```

### Negative example

```ts
export function pageKey(page: number) {
  return ['reports', page]; // every user, query, and sort order shares one cached result
}
```

### Exceptions and non-applicability

Short-lived data that does not need to be shared may go uncached. A completely public dictionary unrelated to identity may be shared, but a refresh and versioning strategy should still be agreed.

### Verification and coverage boundaries

With the same filters, switch accounts and let the two responses complete in reverse order; the old data must not appear. After archiving one item, check the original list, the target list, and the counts, then return to the inactive old pagination.

This repository has not installed the query library described in the example; the key and prefix are design examples, and matching and refetch behavior must be checked against the actual implementation; whether late requests repopulate the cache on account switch especially needs testing against the library version in use.

## FE-CMP-006 · Reconcile optimistic changes by operation {#fe-cmp-006}

**Level**: Recommended · **Domain**: CMP

Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying.

### Requirements

When immediate feedback is needed and errors are recoverable, a pending intent may be overlaid on the authoritative snapshot. Display the waiting state clearly. On confirmation, adopt the server receipt; on explicit rejection, withdraw only the corresponding operation. When a decisive result is missing, mark it as awaiting verification; before verification, do not declare failure on your own or repeat the write. How rollback and conflicts are presented in the UI and put to the user is covered by `FE-CMP-007`.

Operations on the same object may be processed serially. If concurrency is really needed, agree on ordering and conflict handling, and reapply still-valid intents on top of the new confirmed snapshot: the minimal decision rule is that an intent may be reapplied when its target field has not been changed by the new confirmed value and the intent is still based on the current confirmed version; if the target field has already been changed by someone else or the version has advanced, stop and let the user confirm, and do not replay automatically. The full-list backup from an earlier request must not be used to overwrite the current state.

### Rationale and typical failure consequences

Items A and B are renamed at the same time; B succeeds first and A is then rejected. Restoring the old list also reverts B. When the user refreshes and finds that B has in fact succeeded, they may easily repeat the original operation.

### Positive example

```ts
// Each row has only one pending operation, and the caller has already verified the row identity.
// Invariant for confirmedName: it always holds the server-confirmed value; the optimistic value lives only in `pending`
type Row = {
  confirmedName: string;
  pending?: { op: string; name: string; unknown: boolean };
};
type Result = { state: 'confirmed'; name: string } | { state: 'denied' | 'unknown' };

// Optimistic display = confirmed value overlaid with the pending intent; the UI reads this derived value, not confirmedName directly.
// `unknown` must reach the UI as a "still verifying" state; returning just the name would dress an unknown outcome up as confirmed
export function displayState(row: Row): { name: string; pending: boolean; unknown: boolean } {
  return {
    name: row.pending ? row.pending.name : row.confirmedName,
    pending: row.pending !== undefined,
    unknown: row.pending?.unknown ?? false
  };
}

// Settling a receipt returns a discriminated outcome: a late or mismatched receipt (wrong op) is explicitly marked ignored for diagnosis, not silently dropped
export type SettleOutcome =
  | { readonly kind: 'applied'; readonly row: Row }
  | { readonly kind: 'ignored'; readonly row: Row; readonly reason: 'no-pending' | 'op-mismatch' };

export function settle(row: Row, op: string, result: Result): SettleOutcome {
  if (!row.pending) return { kind: 'ignored', row, reason: 'no-pending' };
  if (row.pending.op !== op) return { kind: 'ignored', row, reason: 'op-mismatch' };
  if (result.state === 'confirmed') {
    return { kind: 'applied', row: { confirmedName: result.name } };
  }
  // An explicit rejection rolls back only this operation; the display returns to the confirmed value automatically and other confirmed writes are untouched
  if (result.state === 'denied') {
    return { kind: 'applied', row: { confirmedName: row.confirmedName } };
  }
  return { kind: 'applied', row: { ...row, pending: { ...row.pending, unknown: true } } };
}

// When may a pending intent be reapplied after a concurrent update? Only if the new confirmed value didn't touch the target field and the intent is still based on the current confirmed version
export function canReapply(
  intent: { readonly targetField: string; readonly baseVersion: number },
  current: { readonly version: number; readonly changedFields: ReadonlySet<string> }
): boolean {
  return intent.baseVersion === current.version && !current.changedFields.has(intent.targetField);
}
```

### Negative example

```ts
function rejectOne<T>(list: { rows: T[] }, beforeAllWrites: T[]) {
  list.rows = beforeAllWrites; // Overwrites another confirmed, successful write
}
```

### Exceptions and non-applicability

Irreversible actions may show only a processing state. In high-consequence scenarios such as payment and publishing, prefer waiting for an explicit receipt and avoid using an optimistic interface to imply that the business operation is complete.

### Verification and coverage boundaries

Let B succeed first and A be rejected afterwards; B's new name must be retained. Change A to a timeout: it should show as awaiting verification and retain the operation identifier, and the mark should be removed only after verification confirms the outcome.

The example only settles a single-row receipt and does not execute a verification request; reapplication under concurrency is given only as a decision function, without cross-object concurrency verification. This repository has not automatically verified business rollback and cross-object concurrency.

## FE-CMP-007 · Surface optimistic rollback and conflicts for the user to resolve instead of silently reverting {#fe-cmp-007}

**Level**: Recommended · **Domain**: CMP

Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice.

### Requirements

FE-CMP-006 covers the state machine: confirmed data kept apart from pending intent, rejections reverting only their own operation, unknown outcomes checked before anything else. This rule covers the half the user can see — how the interface explains itself when a rollback or a conflict happens. What actually hurts isn't a failed save; it's the value quietly changing back while the user walks away believing their edit stuck, only to find stale data days later.

1. **An optimistic value should look unconfirmed.** Pending values carry a perceptible marker — a small "syncing" note at the end of the row, a subtle visual distinction — and not color alone; screen reader users need the state announced too. The marker isn't decoration. It warns the user up front that this value may still revert, so if it does, it is not a surprise. Once confirmed, the marker goes away; do not leave it up. The "syncing" marker must be perceptible to screen readers (for example in the control's accessible description); a line of small text appearing visually is not an announcement.
2. **Roll back only your own share.** When the server definitively rejects an operation, revert just the fields that operation touched. Anything the user typed meanwhile — in other fields, or even in the same input — is draft, not part of the failed operation, and must not vanish with it (draft ownership is FE-CMP-004). Say what happened in plain words: which item didn't save and why. Announce it with `aria-live`, but don't steal focus; the user may already be typing in the next row. The live region must already exist in the DOM before the announcement (a region inserted on the spot often never speaks); default to `polite` and reserve `assertive` for failures that block the current task (see `FE-A11Y-002` for the general status-message rule). If focus sits in the reverted control, leave it there so they can fix and resubmit.
3. **A conflict is not a failure; it's a decision for the user.** A 409/412 (or equivalent version-conflict response) means someone else changed the same data first. Don't auto-retry over their change — that erases their work without a sound — and don't just drop the user's edit either. Show three things: the value they wanted, the value now on the server, and where feasible the value they started from. Then offer real choices: keep mine (resubmit against the new server version), take theirs (discard my edit), or pick field by field when several fields are involved. Until they choose, their edit survives as a draft; closing the dialog is not the same as abandoning it: focus moves into the dialog when it opens and returns to the trigger when it closes (see `FE-A11Y-001` for dialog focus), and after closing, a persistent entry point (such as an "unresolved conflict" marker or button at the end of the row) must let the user re-enter the choice — a conflict state with nowhere to click is a dead end. Ideally the conflict response carries the current server value and new version; if the contract doesn't, refetch before presenting, keeping the draft intact while you do.
4. **Queue or serialize optimistic operations on the same object.** Two quick edits to the same field mean the second one's baseline version is already unreliable while the first is unconfirmed. The simple approach: one pending operation per object, later edits accumulate as draft. If concurrency is truly needed, every submission carries its baseline version and conflicts surface per point 3. When a newly created item's temporary ID is replaced by the real one, queued operations referencing the temporary ID must be repointed, not sent to an ID that doesn't exist.
5. **Never dress an unknown outcome up as a rollback.** Timeouts and dropped connections haven't produced a verdict; per FE-CMP-006 they stay marked as awaiting verification, and the wording is "confirming the result", not "save failed, reverted". Revert first and discover later that it actually saved, and the user edits again — manufacturing the very conflict you were trying to avoid.

### Rationale and typical failure consequences

Whole-list snapshot rollback is the classic accident: one person's rename is rejected, the UI restores the entire pre-edit list, and a colleague's just-confirmed rename reverts with it — until a refresh brings it back and both people start distrusting the system. Automatic last-write-wins on conflict is quieter and worse: two people edit the same title, one submission lands a second later, the other's change disappears without a trace and nobody can reconstruct what happened. Then there's rollback that clears the input: a long description, rejected on save, old value restored and draft gone, retyped from memory.

### Positive example

Conflict adjudication for a single field — confirmed, pending, and conflict kept as separate states with the draft and operation ID inside the state, the choice itself a pure function, the UI only presenting it, and the submit intent made explicit in the return type:

```ts
// draft is what the user has currently typed in the input, held apart from mine (the submitted optimistic value):
// the input is controlled by draft, new typing while waiting writes draft rather than mine, so rolling mine back leaves the draft intact.
// op is the operation ID (same convention as FE-CMP-006): late receipts/conflicts are checked against it first and never applied to the current operation
type FieldState =
  | { kind: 'confirmed'; value: string; version: number; draft: string }
  | { kind: 'pending'; op: string; confirmed: string; version: number; mine: string; draft: string }
  | {
      kind: 'conflict';
      op: string;
      base: string; // the value I started from
      mine: string; // the value I wanted; kept until the user chooses
      theirs: string; // the value now on the server
      serverVersion: number;
      draft: string;
    };

export const inputValue = (state: FieldState): string => state.draft;
export const editDraft = (state: FieldState, draft: string): FieldState => ({ ...state, draft });

// Transitions return a discriminated outcome: mismatched signals are explicitly marked ignored for diagnosis, not silently swallowed
export type Transition =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'ignored';
      readonly state: FieldState;
      readonly reason: 'op-mismatch' | 'stale-version';
    };

// On 409/412: check the op and that the version advanced first, then enter the conflict state and wait for the user to choose
export function onConflict(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string,
  server: { value: string; version: number }
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  // An out-of-order stale conflict (version not advanced) must not create a lower-version conflict state, or take-theirs would roll the version back
  if (server.version <= state.version) return { kind: 'ignored', state, reason: 'stale-version' };
  // They changed it to the same value as mine: there is no conflict; confirm directly and keep the draft
  if (server.value === state.mine) {
    return {
      kind: 'applied',
      state: { kind: 'confirmed', value: state.mine, version: server.version, draft: state.draft }
    };
  }
  return {
    kind: 'applied',
    state: {
      kind: 'conflict',
      op: state.op,
      base: state.confirmed,
      mine: state.mine,
      theirs: server.value,
      serverVersion: server.version,
      draft: state.draft
    }
  };
}

// keep-mine returns an outcome carrying the submit intent: the caller must actually send the request against serverVersion under the new op;
// a further rejection goes through onRejected(newOp) and a further conflict through onConflict(newOp), so it never sticks at "syncing" forever
export type ResolveOutcome =
  | { readonly kind: 'applied'; readonly state: FieldState }
  | {
      readonly kind: 'submit';
      readonly state: FieldState;
      readonly request: {
        readonly op: string;
        readonly value: string;
        readonly baseVersion: number;
      };
    };

export function resolveConflict(
  state: Extract<FieldState, { kind: 'conflict' }>,
  choice: 'keep-mine' | 'take-theirs',
  nextOp: string
): ResolveOutcome {
  if (choice === 'take-theirs') {
    // Taking theirs: if the draft still sits on my submitted value, reset it to
    // theirs; a draft that has since diverged from mine is new typing — keep it
    return {
      kind: 'applied',
      state: {
        kind: 'confirmed',
        value: state.theirs,
        version: state.serverVersion,
        draft: state.draft === state.mine ? state.theirs : state.draft
      }
    };
  }
  const pending: FieldState = {
    kind: 'pending',
    op: nextOp,
    confirmed: state.theirs,
    version: state.serverVersion,
    mine: state.mine,
    draft: state.draft
  };
  return {
    kind: 'submit',
    state: pending,
    request: { op: nextOp, value: state.mine, baseVersion: state.serverVersion }
  };
}

// Definite rejection: revert to the confirmed value only; draft is kept as-is, so new typing does not vanish with it
export function onRejected(
  state: Extract<FieldState, { kind: 'pending' }>,
  op: string
): Transition {
  if (op !== state.op) return { kind: 'ignored', state, reason: 'op-mismatch' };
  return {
    kind: 'applied',
    state: { kind: 'confirmed', value: state.confirmed, version: state.version, draft: state.draft }
  };
}
```

On the UI side: the input is controlled by the state's `draft` (`inputValue`) while the row's optimistic display reads `mine` — keeping the two apart is what stops rollback from swallowing text typed while waiting; `pending` shows a "syncing" note that also enters the control's accessible description; `conflict` asks, in words like "A colleague changed the title to 'New proposal'. Yours says 'Final proposal'. Which one should stay?", and after the dialog closes an "unresolved conflict" entry point remains to reopen it; rollback announces via a pre-existing `aria-live="polite"` region that the title didn't save, the old value is back, and the typed text is still there, without stealing focus.

### Negative example

```ts
// Auto-retrying over a conflict: the other person's change is silently erased. The first submit carries the baseline ETag; after a 409,
// refetching the fresh ETag and resending as-is declares "I win"
async function saveWithForce(id: string, title: string, baseEtag: string) {
  const put = (etag: string) =>
    fetch(`/api/docs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'If-Match': etag },
      body: JSON.stringify({ title })
    });
  const res = await put(baseEtag);
  if (res.status === 409) {
    const latest = await fetch(`/api/docs/${id}`);
    const latestEtag = latest.headers.get('ETag'); // ETag lives in the response header, not in the JSON
    if (latestEtag) await put(latestEtag);
  }
}
```

```ts
// Whole-list snapshot rollback: undoes other people's confirmed edits and wipes the user's draft on the way out
function onSaveError(
  state: { rows: unknown[]; snapshotBeforeEdit: unknown[]; draftInput: { value: string } },
  showToast: (message: string) => void
) {
  state.rows = state.snapshotBeforeEdit;
  state.draftInput.value = '';
  showToast('保存失败');
}
```

保存失败 means “Save failed.”

### Exceptions and non-applicability

Likes, favorites, read markers — low-stakes, reversible, single-field toggles — can revert automatically with a short notice; no choice dialog needed. Fields that merge safely by contract (tag set additions and removals, disjoint fields edited independently) may merge automatically, as long as the result stays visible and traceable. Editors already converging in real time via CRDT-style mechanisms don't get this rule's choice UI stacked on top. High-stakes operations like payment or publishing shouldn't be optimistic in the first place (FE-CMP-006).

### Verification and coverage boundaries

Edit the same record from two accounts: the second save should meet a conflict choice, and both "keep mine" and "take theirs" should land with the right value and version; "keep mine" must actually send a submission against the new baseline version, and a second conflict must return to the choice instead of sticking at "syncing". Reject an optimistic save and confirm text typed while waiting, plus focus, survive. Walk the rollback and conflict prompts with keyboard and screen reader only — focus into the dialog and back, reopening from the persistent entry point after closing, and the live-region announcement — and confirm they make sense without relying on color.

Conflict presentation and input-preserving rollback are not automatically verified in this repository; two-account concurrency and screen reader experience need testing in the target application. Whether conflict responses carry the current value and version depends on the project contract.

# Chapter 07 · React Specific Guidelines

## FE-REACT-001 · Keep React components and custom Hooks pure during rendering {#fe-react-001}

**Level**: Mandatory · **Domain**: REACT

Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.

### Requirements

1. **Rendering must be idempotent**: for the same `props`, `state`, and `context` inputs, a React function component and a custom Hook must **return an equivalent result** on every render, without depending on hidden mutable state that drifts with call count.
2. **Do not directly modify existing data during rendering**:
   - Do not mutate a passed-in `props` object or array in place (such as `props.items.sort()` or `props.filter.keyword = ''`);
   - Do not directly modify the current `state` object or nested fields and then pass it to `setState`; construct a new immutable reference;
   - Do not keep modifying a JSX element's `props` object after creation, and do not modify external object arguments already passed to a custom Hook.
3. **Do not perform external side effects during rendering**: do not directly start network requests, modify the real DOM or `document.title`, write to `localStorage`, register timers, or modify module-level mutable variables at the top level of a component function body or custom Hook. Put user-triggered writes in event handlers, and use an Effect with proper cleanup for continuously synchronizing an external system. Framework-managed server-side read-only loading follows `FE-SSR-002`; do not mistakenly move server reads into a client Effect.
4. **Do not drive render output with `ref.current` during rendering**: a `ref` is an escape hatch outside React's render data flow, and the render function body must not read or rewrite a `ref.current` value that affects JSX output; the only exception is lazy initialization (the official rule: do not read or write `ref.current` during rendering, except for initialization) — a null check, then assigning an expensive pure object once; after initialization this render may use it for pure computation such as formatting, but its mutable internal state must not serve as a render input, and it must not be rewritten across renders to change output (see Exceptions).

### Rationale and typical failure consequences

React 19 concurrent rendering, Transitions interruption and restart, Suspense suspension and resumption, development-mode `<StrictMode>` double invocation, and React Compiler automatic memoization all rest on the premise that "the render function is a pure function".

Once external objects are directly modified or side effects triggered during rendering, the following hard-to-spot defects arise:

- **Corrupted state under StrictMode or concurrent re-rendering**: when the render function runs twice, an in-place `push` doubles list items, and incrementing a module-level counter makes sequence numbers jump;
- **UI not updating or locally distorted**: modifying a `state` array in place and then calling `setItems(items)` leaves the object reference unchanged, so React may render the component once and then bail out on `Object.is` equality — the UI may not update, or may update only in part;
- **SSR and hydration mismatch**: directly reading mutable global variables or performing side effects in the render body easily makes server HTML inconsistent with client initial hydration output, and can even cause state cross-talk between concurrent server requests.

### Positive example

The button's `aria-pressed` and the visible "selected" marker both come from `isSelected`. The marker only repeats the state; hiding it from assistive technology keeps the button name from changing with selection. The selected item remains recognizable after focus moves away.

```tsx
import { useState } from 'react';

export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

interface RuleListProps {
  readonly items: readonly RuleSummary[];
  readonly activeCategory: string;
}

export function RuleList({ items, activeCategory }: RuleListProps) {
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);

  // Valid: sort a copy; never mutate the original props.items array
  const sortedItems = [...items].sort((a, b) => a.priority - b.priority);

  // Valid: this local mutation touches only a Map created fresh in this render
  const badgeById = new Map<string, string>();
  for (const item of sortedItems) {
    badgeById.set(item.id, `${activeCategory}:${item.priority}`);
  }

  // Valid: update state immutably inside an event handler
  function handleToggleSelect(ruleId: string): void {
    setSelectedIds((prev) =>
      prev.includes(ruleId) ? prev.filter((id) => id !== ruleId) : [...prev, ruleId]
    );
  }

  return (
    <ul>
      {sortedItems.map((item) => {
        const isSelected = selectedIds.includes(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleToggleSelect(item.id)}
            >
              {item.title} ({badgeById.get(item.id)})
              {isSelected && <span aria-hidden="true"> 已选</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

已选 means “Selected.”

### Negative example

```tsx
import { useRef, useState } from 'react';

interface MutableRule {
  id: string;
  title: string;
  priority: number;
}

let renderSequence = 0;

export function ImpureRuleList({ items }: { items: MutableRule[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const renderCountRef = useRef(0);

  // Violation 1: mutating props.items in place corrupts the caller's data and produces unpredictable ordering under concurrency/StrictMode
  items.sort((a, b) => a.priority - b.priority);

  // Violation 2: modifying a module-level variable during render and rendering it breaks render idempotency
  renderSequence += 1;

  // Violation 3: reading/writing ref.current during render as part of the UI output
  renderCountRef.current += 1;

  // Violation 4: directly modifying external DOM properties during render (side effects belong in useEffect)
  document.title = `规则总数：${items.length}`; // Under SSR, document does not exist, so this throws outright — it is not merely a side effect

  function handleSelectBroken(ruleId: string): void {
    // Violation 5: mutating the existing state array in place and passing the same reference; React may bail out and the UI may not update
    selectedIds.push(ruleId);
    setSelectedIds(selectedIds);
  }

  return (
    <section>
      <p>
        批次 {renderSequence} / 渲染 {renderCountRef.current}
      </p>
      {items.map((item) => (
        <button key={item.id} type="button" onClick={() => handleSelectBroken(item.id)}>
          {item.title}
        </button>
      ))}
    </section>
  );
}
```

规则总数 gives the total rule count in the page title. 批次 and 渲染 label the batch and render counts.

### Exceptions and non-applicability

- **Local object assembly (local mutation) is legal**: calling `.push()` or `.set()` on an array, object, or `Map`/`Set` newly created inside this render call, before it is passed out, affects no external state and is a fully compliant pure-render implementation.
- **One-time lazy Ref initialization**: if a pure utility object (such as a formatter) is very expensive to construct and cannot be created at module top level, idempotent `if (ref.current === null) { ref.current = createInstance(); }` during rendering is allowed, and this render may then use it to format output; the boundary is that the object's mutable internal state must not serve as a render input, and it must not be rewritten in later renders to change output.
- **Scope boundary**: this rule applies only to React components and custom Hooks; controlled local in-place modification for performance inside non-React domain algorithms is not restricted by this rule.

### Verification and coverage boundaries

- `tests/e2e/business-examples.spec.ts` runs the positive example with the React version pinned in `examples/react-next/`. After freezing the input it checks sorting, selects with Space, moves focus away, cancels with Enter, and confirms the name is stable and the pressed state and visible marker stay in sync. This test can only find problems on this example's path.
- **Downstream engineering supplements and coverage boundaries**: downstream React 19 projects should enable `<StrictMode>` in development to actively expose non-idempotent defects under double rendering, and may adopt React Compiler / `eslint-plugin-react-hooks` purity-related rules as static assistance as needed. This repository registers the five `eslint-plugin-react-hooks` 7.1.1 purity rules (`purity`/`immutability`/`globals`/`set-state-in-render`/`static-components`, all `error`) with paired fixtures, marked `partial`; the conditional render-time state adjustment pattern officially permitted by React is allowed by the rules. Static analysis also has difficulty identifying indirect modification of arguments or deep object references across multiple layers of helper functions, so immutable type constraints (`readonly`), unit tests, and manual review are still needed as a backstop.

## FE-REACT-002 · Follow the Rules of Hooks and distinguish the React 19 use() conditional exception {#fe-react-002}

**Level**: Mandatory · **Domain**: REACT

Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.

### Requirements

1. **Traditional Hooks must only be called unconditionally at the top level**: when calling `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`, or any custom `use*` Hook in a React function component or custom Hook, **they must be at the function top level, before all early `return`s**; never place them in an `if` branch, a `for`/`while`/`.map()` loop, a `try/catch/finally` block, or a nested callback.
2. **Call Hooks only from React functions**: do not call Hooks in ordinary JavaScript utility functions, class component methods, event-handler callbacks, or inside `useMemo`/`useEffect` callback bodies.
3. **Distinguish the React 19 `use()` API conditional-call exception accurately**:
   - React 19 `use(Promise | Context)` may be called inside `if` branches, after an early `return`, and inside loops, to read `Context` on demand or unwrap a `Promise` from the server/cache layer; note that reading Context with `use()` is not supported in Server Components, so do not copy this path into a server component;
   - `use()` **must still** be called inside a React function component or custom Hook, not in event handlers or ordinary module functions;
   - Do not use the conditional-call feature of `use()` as an excuse to put traditional Hooks (such as `useContext`, `useState`, or a custom Hook that internally calls traditional Hooks) into conditionals or loops;
   - When `use()` reads a `Promise`, an outer `<Suspense>` must catch the suspension; when the Promise may reject, an Error Boundary must also catch the failure. Do not repeatedly create an uncached `new Promise` / `fetch()` inside a client render function and pass it directly to `use()`. A Promise left unconsumed by a conditional early return still needs someone to catch its later rejection: whoever creates it in the parent must attach a rejection backstop (for example in the cache layer) instead of relying on a `use()` that never ran (same rule as `FE-TS-001`).
   - **Do not wrap `use()` in `try/catch/finally`**: suspension and rejection are handled by outer boundaries, and expected rejections should first be converted at the resource layer into displayable business results.
4. **Follow the naming convention**: custom Hooks must be named `use` plus a capital letter (such as `useRuleFilter`); pure utility functions that call no Hook or `use()` internally must not be named starting with `use`.

### Rationale and typical failure consequences

React associates state across renders by call order. If a conditional branch skips or adds a `useState` call, subsequent state may read the wrong slot, and a runtime error for inconsistent Hook counts may occur. A normal first visit does not prove it stays safe after the condition switches.

React 19 allows reading Context or a Promise through `use()` in conditionals and loops, but `use()` must not be wrapped in `try/catch`. Suspension and failure go to outer boundaries, or expected rejections can first be converted at the resource layer into displayable business results.

### Positive example

```tsx
import { createContext, use, useState } from 'react';

interface DensityContextValue {
  readonly compact: boolean;
}

const DensityContext = createContext<DensityContextValue>({ compact: false });

interface RuleDetail {
  readonly id: string;
  readonly summary: string;
  readonly body: string;
}

interface RulePreviewCardProps {
  readonly enabled: boolean;
  readonly detailPromise: Promise<RuleDetail> | null;
}

export function RulePreviewCard({ enabled, detailPromise }: RulePreviewCardProps) {
  // Valid: all traditional Hooks are called unconditionally at the top level, before any early return
  const [expanded, setExpanded] = useState(false);

  if (!enabled || detailPromise === null) {
    return null;
  }

  // Valid (official React 19 exception): use(Context) and use(Promise) may be called after an early-return condition
  // Provided that: this is still inside a React function component, detailPromise is cached by the parent or passed from the server, and a Suspense boundary covers it;
  // when enabled is false this component does not consume detailPromise, so the parent's cache layer must handle its rejection
  const { compact } = use(DensityContext);
  const detail = use(detailPromise);

  return (
    <article data-compact={compact}>
      <p>{detail.summary}</p>
      <button type="button" aria-expanded={expanded} onClick={() => setExpanded((prev) => !prev)}>
        {expanded ? '收起' : '展开'}
      </button>
      {expanded && <p>{detail.body}</p>}
    </article>
  );
}
```

The toggle reads 收起 (collapse) or 展开 (expand).

### Negative example

```tsx
import { createContext, use, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext<'light' | 'dark'>('light');

interface BrokenPanelProps {
  readonly ruleId: string | null;
  readonly tags: readonly string[];
}

export function BrokenRulePanel({ ruleId, tags }: BrokenPanelProps) {
  if (!ruleId) {
    return <p>未选择规则</p>;
  }

  // Violation 1: calling a traditional Hook after an early return breaks Hook call order when ruleId goes from empty to non-empty
  const [pinned, setPinned] = useState(false);

  // Violation 2: mistakenly treating traditional useContext as React 19 use() and putting it in a conditional branch
  const theme = pinned ? useContext(ThemeContext) : 'light';

  // Violation 3: calling a traditional Hook in a loop; a change in tags length crashes at runtime
  for (const tag of tags) {
    useEffect(() => {
      console.info(tag);
    }, [tag]);
  }

  function handleInspect(): void {
    // Violation 4: calling React 19 use() in an event handler; use() is likewise allowed only while rendering a component or custom Hook
    const currentTheme = use(ThemeContext);
    setPinned(currentTheme === 'dark');
  }

  return (
    <button type="button" data-theme={theme} onClick={handleInspect}>
      {ruleId}
    </button>
  );
}
```

未选择规则 means “No rule selected.”

### Exceptions and non-applicability

- **No exceptions for traditional Hooks**: `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, `useContext`, and all custom Hooks accept no "conditional call" or "loop call" exemption; to enable conditionally, let a top-level Hook handle the condition internally, or split out an independent child component for conditional rendering.
- **React 19 `use()` only relaxes the conditional and loop constraints**: it does not relax the "must be called inside a component/custom Hook" constraint, and does not apply to versions before React 19 (React 18 and earlier have no `use()` API).
- **Not applicable across frameworks**: Vue Composables, Svelte Runes, and Angular Signals have their own context-binding rules; do not mechanically apply this rule to non-React projects.

### Verification and coverage boundaries

- **Static check (`static`)**: this repository's `eslint.config.mjs` enables `eslint-plugin-react-hooks` 7.1.1 `react-hooks/rules-of-hooks: 'error'`, verified through positive/negative `.tsx` fixtures in `fixtures/lint/` and an in-memory probe on the `examples/react-next/src/components/RuleChecklistClient.tsx` production path.
- **Real-browser sample and manual review boundaries (`browser` / `manual`)**: `scripts/verify-examples.mjs` verifies the React 19 + Next.js 16 sample interaction in real Chromium; static rules rely on component and `use*` naming conventions and cannot prove whether the Promise passed to `use(promise)` is repeatedly created during rendering or wrapped by `<Suspense>` and an Error Boundary, so those boundaries still require component/browser tests and manual review.

## FE-REACT-003 · Use useEffect only to synchronize with external systems, not for derived values or event responses {#fe-react-003}

**Level**: Recommended · **Domain**: REACT

Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record with key. Exhaustive dependencies and cleanup are mandatory under FE-REACT-007.

### Requirements

This rule is at the recommended level: the Effect-motivation limit (sync external systems only) is weighed per scenario, but you must be able to explain why. Cleanup and dependency-array completeness are mandatory under `FE-REACT-007` and are not within this rule's trade-off scope.

1. **Strictly limit the motivation for `useEffect`**: write `useEffect` only when the component needs to stay in sync with an **external system** outside React (such as browser global events, timers, WebSocket, `IntersectionObserver`, third-party non-React DOM components, or network subscription/fetching based on current display parameters).
2. **Do not use `useEffect` in place of pure derived computation or event response**:
   - Values directly derivable from existing `props` and `state` should be computed directly during rendering (use `useMemo` when the cost is significant); do not maintain a redundant `state` and then sync-write it with `useEffect`;
   - Actions triggered by explicit interaction such as user clicks and submissions belong in the corresponding event handler; do not take the roundabout route of "change a state in the event -> listen to it in `useEffect` to send a request";
   - When switching the target entity requires resetting sub-form state, prefer resetting the instance by changing the child component `key`, rather than batch-resetting fields manually in `useEffect`.

### Rationale and typical failure consequences

In review, ask about the trigger first. Opening a detail link directly, clicking a search result, or using browser back all need to sync the current record. Only when the user confirms saving is a modification submitted. Triggering submission on "entering the edited state" means restoring a local draft may also unexpectedly send a write request.

- **Events detouring through state**: replacing event handling with "change state -> Effect observes -> send request" lets non-submit actions such as restoring a draft or switching themes trigger write requests unexpectedly;
- **Redundant state and double-render flicker**: syncing `props` into `state` in `useEffect` makes the component first commit a screen paint with old state, then immediately trigger a second re-render, causing visible flicker and amplifying cascading re-render chains;

### Positive example

Keep the list and viewport listener in the outer layer (for external mutable values such as viewport width, the official recommendation is subscribing with `useSyncExternalStore`; syncing with an Effect in the example below is an acceptable simplification; hand-written fetch has no cache deduplication, and shared server data should go through a query cache layer, see `FE-CMP-005`). Put the `key` on the detail subtree that resets when the record switches, avoiding painting the old record first and waiting for an Effect to clear it. If the subtree also contains an unsubmitted draft, retain it or confirm discarding it per business agreement first; do not silently discard it by changing the key.

```tsx
import { useEffect, useState } from 'react';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    'id' in value &&
    'title' in value &&
    typeof value.id === 'string' &&
    value.id === expectedId &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0
  );
}

interface RuleDetailPanelProps {
  readonly ruleId: string;
  readonly filterKeyword: string;
  readonly items: readonly RuleDetail[];
}

export function RuleDetailPanel({ ruleId, filterKeyword, items }: RuleDetailPanelProps) {
  // Neither SSR nor the first hydration frame outputs a guessed width; measure only after mounting.
  const [viewportWidth, setViewportWidth] = useState<number>();

  // Compliant 1: compute the derived list directly during render, without a redundant useEffect + setState
  const visibleItems = items.filter((item) =>
    item.title.toLowerCase().includes(filterKeyword.trim().toLowerCase())
  );

  // Compliant 2: sync with the browser's external resize event; the dependency list is honest and cleanup mirrors setup
  useEffect(() => {
    function handleResize(): void {
      setViewportWidth(window.innerWidth);
    }
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <section data-viewport={viewportWidth}>
      <p>匹配条目：{visibleItems.length}</p>
      <Detail key={ruleId} ruleId={ruleId} />
    </section>
  );
}

type Result = { status: 'loading' } | { status: 'ready'; detail: RuleDetail } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // Compliant 3: sync with an external network resource; declare the target ruleId and retry count attempt in full, and combine AbortController with a local cancelled flag
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    async function loadDetail(): Promise<void> {
      try {
        const response = await fetch(`/api/rules/${encodeURIComponent(ruleId)}`, {
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (cancelled) return;
        if (!isRuleDetail(payload, ruleId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        setResult({ status: 'ready', detail: payload });
      } finally {
        clearTimeout(timer);
      }
    }

    loadDetail().catch(() => {
      if (!cancelled) setResult({ status: 'error' });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [ruleId, attempt]);

  function reload(): void {
    if (result.status === 'loading') return;
    setResult({ status: 'loading' });
    setAttempt((n) => n + 1);
  }

  return (
    <>
      <p role="status">
        {result.status === 'loading' && '正在加载详情'}
        {result.status === 'ready' && result.detail.title}
        {result.status === 'error' && '详情加载失败，请重新加载'}
      </p>
      {/* aria-disabled rather than disabled: still focusable while loading so focus is not lost; the guard inside reload blocks the click.
          Do not copy this choice where true disabling (not focusable) is required */}
      <button type="button" aria-disabled={result.status === 'loading'} onClick={reload}>
        重新加载
      </button>
    </>
  );
}
```

匹配条目 shows the number of matches. Validation rejects malformed details or a mismatched ID. The panel shows 正在加载详情 (loading details) or 详情加载失败，请重新加载 (couldn’t load details, please reload). 重新加载 means “Reload.”

### Negative example

```tsx
import { useEffect, useState } from 'react';

export function BadEffectPanel({
  items,
  filterKeyword,
  onSave
}: {
  items: readonly string[];
  filterKeyword: string;
  onSave: () => void;
}) {
  const [visibleItems, setVisibleItems] = useState<readonly string[]>([]);
  const [saveRequested, setSaveRequested] = useState(false);

  // Violation 1: synchronizing purely derived state with useEffect, causing extra renders and first-frame blank flicker
  useEffect(() => {
    setVisibleItems(items.filter((item) => item.includes(filterKeyword)));
  }, [items, filterKeyword]);

  // Violation 2: a user action is routed through state for an Effect to execute;
  // non-submit paths such as restoring a draft may also trigger saving by mistake
  useEffect(() => {
    if (saveRequested) onSave();
  }, [saveRequested, onSave]);

  return (
    <div>
      <p>{visibleItems.length}</p>
      <button type="button" onClick={() => setSaveRequested(true)}>
        保存
      </button>
    </div>
  );
}
```

保存 means “Save.”

### Exceptions and non-applicability

- **Layout synchronization scenarios**: when DOM layout dimensions must be read synchronously before browser paint to avoid visual jumps (such as measuring Tooltip positioning), `useLayoutEffect` may be used (dependencies and cleanup are covered by `FE-REACT-007`); note that `useLayoutEffect` does not run during SSR, React warns when it is rendered on the server, and the first hydrated frame may jump in layout, so give the server first frame an acceptable placeholder.
- **Mature fetching library alternatives**: if the business project uses TanStack Query, SWR, or meta-framework server data loading, prefer the framework layer's caching and cancellation mechanisms; there is no need to hand-write network-request `useEffect`s again.
- **Recommended-level note**: this rule is graded "recommended" and redundant Effects in legacy code may be removed in stages during refactoring; but exhaustive dependencies and symmetric cleanup are mandatory (`FE-REACT-007`) and must not be omitted on the strength of this rule's level.

### Verification and coverage boundaries

- **Comparison test**. Open B directly, then switch from A to B and let A arrive late. Both paths show only a loading state before B succeeds; after B fails, retry with the keyboard and check button focus and error disappearance. When restoring a draft, switching theme, or navigating forward/back, count save requests; there should be zero. Separately compare SSR and hydration first frames on a narrow screen; measured values appear only after mount. The above are review steps for this section's positive example; sample tests only cover the sample itself.
- **Static slice (`static`, `partial`, `warn`)**: `react-hooks/no-deriving-state-in-effects` warns when props/state-derived values are synced into state via an Effect, with paired fixtures in `fixtures/lint/`; hits are confirmed in review (switch to render-time derivation or a key reset). Other redundant Effects such as "an event detouring through state" still need manual review, and dependency completeness is covered by the `exhaustive-deps` slice in `FE-REACT-007`.

## FE-REACT-004 · Tie React draft state to component type and sibling keys {#fe-react-004}

**Level**: Mandatory · **Domain**: REACT

Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree.

### Requirements

Editable sibling rows must use stable, unique record identifiers. Define row components outside the parent component to keep the component type stable. When a row contains multiple controls, put the `key` on the component directly returned by `map` or on an explicit `Fragment`. Local state that needs resetting when the record switches should be confined to the corresponding subtree.

First decide whether a draft may disappear with its row. Paging or filtering removes rows from the tree. Drafts that need to be recovered should be stored in advance, by record identifier, at an upper layer that stays mounted, or saved or confirmed before leaving. React 19.2+ offers another state-preserving path: `<Activity mode="hidden">` keeps a hidden subtree's state and DOM while unmounting its Effects, then restores the state and recreates the Effects when it becomes visible again — a good fit for tabs or steps the user will probably revisit. It is not persistence: the hidden subtree still holds memory and renders at low priority, and Effect cleanup still has to be correct.

### Rationale and typical failure consequences

Reusing by position leaves product A's note with newly inserted product B. Redeclaring the row component on every parent render changes the type even if the key is unchanged. Repeated remounting while typing can lose the caret and unsubmitted values.

### Positive example

Sorting happens only within the current list here. The SKU is a unique, immutable inventory number.

```tsx
import { useState } from 'react';

function Note({ sku }: { sku: string }) {
  const [text, setText] = useState('');
  return (
    <label>
      {sku} 备注
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </label>
  );
}

export function PriceNotes({ skus }: { skus: readonly string[] }) {
  // This component provides the list-container semantics (or note that the caller provides them); do not return just a bare array
  return (
    <ul>
      {skus.map((sku) => (
        <li key={sku}>
          <Note sku={sku} />
        </li>
      ))}
    </ul>
  );
}
```

Each field label pairs the SKU with 备注 (note).

### Negative example

The same row component is reused by index (the `Note` definition carries over from the positive example). After inserting a new product before the first row, the old note stays in the first position.

```tsx
function PriceNotes({ skus }: { skus: readonly string[] }) {
  return skus.map((sku, index) => <Note key={index} sku={sku} />);
}
```

### Exceptions and non-applicability

Seven fixed display positions from Monday to Sunday may be represented by position. When one record appears twice at once with independent drafts, use the row instance's persistent identifier. Keys need only be unique among siblings; state cannot be transferred between two parents via the same key.

### Verification and coverage boundaries

Type "price to confirm" in row A, insert B before it, then reverse the order. Check that A still shows that text and B is empty. Change an unrelated parent setting and verify the input node was not replaced. Then filter A out and restore it, judging by the prior business agreement whether it should be cleared or recovered (for lifting drafts up and versioning, see `FE-CMP-004`; for list identity criteria, see `FE-CMP-003`). These operations need verifying in the business component. Although `react/jsx-key` and `react/no-array-index-key` could block some missing-key/index-key cases, this repository has no React lint plugin or registered checker and paired fixtures for this rule, so coverage is marked `manual-only`, to become `partial` after registration. Ask two more questions when checking: does the draft disappear with its row, get lifted up, or stay via Activity, and where is that agreement written; after filtering out and restoring, is it cleared or recovered as agreed.

## FE-REACT-005 · Update controlled React inputs synchronously and defer expensive results separately {#fe-react-005}

**Level**: Mandatory · **Domain**: REACT

Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself.

### Requirements

Decide who stores the current value. An editable controlled text box provides a string `value` from the first frame, a checkbox provides a boolean `checked`, and the new DOM value is received synchronously inside `onChange`. A wrapper component hands the value and the change callback to the same owner. If editing is allowed before async backfill arrives, judge per field whether it may still be overwritten (for draft conflict handling, see `FE-CMP-004`). Other controls follow the same pattern: `select`/`textarea` use a string `value` (`select multiple` takes an array of strings, and `input`/`select` values may also be numbers), and a radio group uses `checked` to express the selected item; a `file` input cannot be controlled (the browser does not allow setting its value programmatically), so only read `files`, and clear it by setting `value` to an empty string or resetting with `key`. IME composition rule (same as `FE-CMP-002` and `FE-VUE-001`): the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.

Separate normalization, remote duplicate checking, and slow list updates from per-keystroke write-back. When render priority needs lowering, let the slow subtree consume the `useDeferredValue` result, together with a component boundary that can skip duplicate rendering; defer multiple filter parameters as one object, not just one of them with the rest passed synchronously, or the slow list renders a parameter combination that never existed. Where request count and timing are involved, add debouncing and stale protection separately.

### Rationale and typical failure consequences

Waiting for the interface to return before writing back may make React restore the DOM to the last rendered value. An initial `undefined` followed by a string switches the control mode. A checkbox's `value` is its form submission value and cannot express checked state.

### Positive example

The parent initializes the keyword to `''` and the out-of-stock toggle to `false`, passing the corresponding state updaters directly to the filter bar. `useMemo` / `useDeferredValue` and `SlowResultList` (a slow subtree already wrapped in `memo`) are imported/defined by the parent module; this is an excerpt, and `aria-busy` sits on the `section` wrapping the slow list so it truly reaches the DOM.

```tsx
type Filters = {
  query: string;
  setQuery: (query: string) => void;
  missing: boolean;
  setMissing: (checked: boolean) => void;
};

function StockFilters({ query, setQuery, missing, setMissing }: Filters) {
  // Defer the filter parameters as one object: deferring only query while passing missing
  // synchronously would render the slow list with old query + new missing, a combination that never existed
  const filters = useMemo(() => ({ query, missing }), [query, missing]);
  const deferredFilters = useDeferredValue(filters);
  const isStale = deferredFilters !== filters;
  return (
    <>
      <label>
        品名
        {/* Pass each keystroke through unchanged; normalization such as trim happens on blur — never write a transformed value back during IME composition */}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => setQuery(query.trim())}
        />
      </label>
      <label>
        <input type="checkbox" checked={missing} onChange={(e) => setMissing(e.target.checked)} />
        只看缺货
      </label>
      <section aria-busy={isStale}>
        <SlowResultList query={deferredFilters.query} missing={deferredFilters.missing} />
      </section>
    </>
  );
}
```

品名 means “Product name.” 只看缺货 means “Show only out-of-stock items.”

### Negative example

```tsx
<input
  aria-label="品名"
  value={query || undefined}
  onChange={(event) => {
    const next = event.target.value;
    setTimeout(() => setQuery(next), 300);
  }}
/>
```

品名 gives the input the accessible name “Product name.”

### Exceptions and non-applicability

A text box that only needs reading on submission may use `defaultValue` with form reading. It sets only the initial value and cannot refresh current editing with a later-changing default. Read-only fields may express intent explicitly with `readOnly`.

### Verification and coverage boundaries

After delayed backfill, type continuously, insert characters in the middle, clear, and toggle the checkbox with Space. Check caret position, parent value, and submission content, and that editing remains after releasing the old backfill. Filter results changing alone does not prove the controlled-input contract is correct. A static selector flags controlled `value` on `input`, `textarea`, or `select` without `onChange` or `readOnly`, with positive/negative fixtures under `fixtures/lint/`. Elements with JSX spread attributes are excluded from this selector and still need review.

## FE-REACT-006 · Profile slow React children before introducing memo {#fe-react-006}

**Level**: Reference · **Domain**: REACT

Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures.

### Requirements

First record the cost of one filtering or selected-row switch under a production-like build. If slow rows often receive the same inputs, narrow the props, convert `selectedId` at the parent into a per-row `selected`, pass existing stable handlers, and then evaluate `memo`.

Before a custom comparison returns `true`, it must be provable that output and behavior are both equivalent, including function closures. Do not use deep comparison to mask continually rebuilt objects. Changes in the child's own state and the Context it reads can still trigger updates.

### Rationale and typical failure consequences

Both workspaces have an order numbered 17. If the comparison function looks only at the number, clicking the same row after switching workspaces may let the old callback keep opening the old workspace's order. Counting renders alone does not reveal this error, nor does it account for the comparison's own cost.

### Positive example

```tsx
import { memo, useCallback } from 'react';

type RowProps = { id: string; selected: boolean; open: (id: string) => void };
function Row({ id, selected, open }: RowProps) {
  return (
    // aria-current="false" is a valid explicit value; this example prefers omitting the attribute when unselected — a preference, not a semantic fix
    <button type="button" aria-current={selected ? 'true' : undefined} onClick={() => open(id)}>
      查看订单 {id}
    </button>
  );
}

const OrderRow = memo(Row);

// The parent passes a stable callback so memo can actually help: keep `open` stable with useCallback (it changes only when navigate does);
// avoid creating a new inline arrow callback per row during render — this rule is reference-level, a trade-off to decide from measurements, not a hard ban
export function OrderList({
  rows,
  selectedId,
  navigate
}: {
  rows: readonly { id: string }[];
  selectedId: string;
  navigate: (id: string) => void;
}) {
  const open = useCallback((id: string) => navigate(id), [navigate]);
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.id}>
          <OrderRow id={row.id} selected={row.id === selectedId} open={open} />
        </li>
      ))}
    </ul>
  );
}
```

查看订单 means “View order,” followed by the order ID.

### Negative example

```tsx
const OrderRow = memo(Row, (a, b) => a.id === b.id && a.selected === b.selected);
```

### Exceptions and non-applicability

When the callback genuinely changes, let the row re-render. If the team uses React Compiler automatic optimization, check the actual compilation result first, then decide whether manual `memo` is still needed (React Compiler is stable but still opt-in, and manual `memo` may stay as an escape hatch).

### Verification and coverage boundaries

Keep the number and selected state unchanged, and pass in callbacks recording to two independent arrays in turn. Click once after switching; only the second array should receive the ID. Then compare cost and interaction latency with and without caching. This needs the target project and a representative device.

## FE-REACT-007 · Declare exhaustive useEffect dependencies and return symmetric cleanup {#fe-react-007}

**Level**: Mandatory · **Domain**: REACT

Declare all reactive dependencies an effect reads and clean up listeners, timers, subscriptions and pending requests symmetrically, so stale closures and leaks cannot survive unmount or parameter changes.

### Requirements

This rule is at the mandatory level: missing cleanup or an incomplete dependency array means leaks or stale closures, not a trade-off. Whether an Effect should exist at all (the motivation limit) is covered by the recommended-level `FE-REACT-003`; once you decide to write one, this rule must be satisfied.

1. **Declare a complete, honest dependency array**: all reactive values read in the Effect body (`props`, `state`, and variables and functions derived in the component body) **must** be truthfully listed in the dependency array. Do not suppress `react-hooks/exhaustive-deps` with `eslint-disable` to "make it run only once on mount"; if dependencies trigger unexpected re-runs, refactor by using functional updates `setState((prev) => ...)`, moving constants or pure functions out of the component, or declaring local functions inside the Effect. Non-reactive logic that only reads the latest value and must not trigger resubscription should, on React 19.2+, be extracted into `useEffectEvent` (an Effect Event): it reads the latest `props`/`state` when the Effect fires, is itself non-reactive, **must not be listed in the dependency array**, and may only be called from inside an Effect — not during rendering, not in event handlers, and not passed to other components or Hooks; versions before 19.2 do not have this API and still list every dependency. When adopting it, confirm the `eslint-plugin-react-hooks` version understands that Effect Events stay out of dependencies, so lint does not demand adding one back.
2. **Always return a symmetric cleanup function**: any `useEffect` that registers listeners, timers, observers, or third-party instances, or starts async requests, must return a cleanup function (`return () => { ... }`) that undoes the registration or blocks stale responses from writing back via `AbortController` or equivalent stale protection (such as a local `cancelled` flag) — either one suffices; prefer `AbortController` for requests, and use a generation/flag backstop for non-cancellable tasks (following `FE-ASYNC-001` and `FE-PERF-003` together).

### Rationale and typical failure consequences

- **Hidden dependencies cause stale closures**: deliberately trimming dependencies and suppressing the lint warning to "avoid re-runs" leaves callbacks holding stale `props`/`state` snapshots for a long time, submitting wrong data after the user switches filter conditions or accounts;
- **Missing cleanup causes leaks and races**: forgetting to remove `window` listeners, close `setInterval`, or abort old requests causes memory to keep growing after route switches and rapid parameter changes, and can even produce the serious race defect of an old interface arriving late and overwriting the current detail page.

### Positive example

```tsx
import { useEffect, useState } from 'react';

type Result = { status: 'loading' } | { status: 'ready'; title: string } | { status: 'error' };

function Detail({ ruleId }: { ruleId: string }) {
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // Sync with an external network resource; declare the target ruleId and retry
  // count attempt in full, and clean up symmetrically via AbortController plus a
  // local cancelled flag
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    async function loadDetail(): Promise<void> {
      try {
        const response = await fetch(`/api/rules/${encodeURIComponent(ruleId)}`, {
          signal: controller.signal
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload: unknown = await response.json();
        if (cancelled) return;
        setResult({ status: 'ready', title: String(payload) });
      } finally {
        clearTimeout(timer);
      }
    }

    loadDetail().catch(() => {
      if (!cancelled) setResult({ status: 'error' });
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [ruleId, attempt]);

  return (
    <p role="status">
      {result.status === 'loading' && '正在加载详情'}
      {result.status === 'ready' && result.title}
      {result.status === 'error' && '详情加载失败'}
      <button type="button" onClick={() => setAttempt((n) => n + 1)}>
        重新加载
      </button>
    </p>
  );
}
```

正在加载详情 means “Loading details.” If loading fails (详情加载失败), choose 重新加载 (reload).

Extracting non-reactive logic into an Effect Event (React 19.2+; `createConnection` / `showToast` are excerpted external-system and notification functions): `theme` is read at its latest value only when the connection succeeds and stays out of dependencies, so switching themes does not reconnect; `roomId` is a reactive dependency, and changing it cleans up and reconnects.

```tsx
// createConnection / showToast are stand-ins for external dependencies; swap in the real implementations
import { useEffect, useEffectEvent } from 'react';

function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    showToast(`已连接 ${roomId}`, theme);
  });

  useEffect(() => {
    const connection = createConnection(roomId);
    connection.on('connected', () => onConnected());
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]); // onConnected stays out of the deps: an Effect Event is non-reactive, and listing it would be wrong

  return <p>{roomId}</p>;
}
```

已连接 announces “Connected to” followed by the room ID.

### Negative example

```tsx
import { useEffect, useState } from 'react';

export function BadEffectPanel({ ruleId }: { ruleId: string }) {
  const [detail, setDetail] = useState<string | null>(null);

  // Violation: ruleId dependency omitted, no cleanup function, no stale-response guard
  useEffect(() => {
    fetch(`/api/rules/${ruleId}`)
      .then((res) => res.json())
      .then((data) => setDetail(String(data)));

    const timer = window.setInterval(() => {
      console.info('heartbeat', ruleId);
    }, 5000);
    // Violation: clearInterval(timer) is never returned, so the timer leaks indefinitely after unmount
    void timer;
  }, []);

  return <p>{detail}</p>;
}
```

### Exceptions and non-applicability

- **Layout synchronization scenarios**: when DOM layout dimensions must be read synchronously before browser paint to avoid visual jumps (such as measuring Tooltip positioning), `useLayoutEffect` may be used, but exhaustive dependencies and cleanup are still required; note that `useLayoutEffect` does not run during SSR, React warns when it is rendered on the server, and the first hydrated frame may jump in layout, so give the server first frame an acceptable placeholder (hydration determinism is covered by `FE-SSR-008`).
- **Dedicated custom Hook encapsulation**: Effects that talk to an external imperative library or data layer may be gathered into a dedicated custom Hook, with components consuming only its return value. Encapsulation just moves the code; exhaustive dependencies and symmetric cleanup still apply inside the Hook — wrapping an Effect must not hide the obligation.
- **Mature request-library alternative**: if a business project adopts TanStack Query, SWR, or meta-framework server data loading, prefer the framework layer's caching and cancellation mechanisms instead of hand-writing network-fetching `useEffect`s; hand-written Effects remain subject to this rule.

### Verification and coverage boundaries

- **Static check (`static`)**: this repository's `eslint.config.mjs` enables `eslint-plugin-react-hooks` 7.1.1 `react-hooks/exhaustive-deps: 'error'`, verified through positive/negative `.tsx` fixtures in `fixtures/lint/` and a production-path probe on `examples/react-next/src/components/RuleChecklistClient.tsx`. `error` means a missing dependency blocks CI, matching this rule's mandatory level; if it ever looks like a false positive, refactor the code instead of suppressing it with `eslint-disable`.
- **Real-browser sample and manual-review boundary (`browser` / `manual`)**: `scripts/verify-examples.mjs` runs the React 19 sample in real Chromium; static rules cannot verify whether async cleanup correctly defends against out-of-order write-back, so unit/browser timing tests and manual review are still required (no duplicate listeners across StrictMode mount-cleanup-remount, no stale overwrite on rapid parameter switches).

# Chapter 08 · Vue Specific Guidelines

## FE-VUE-001 · Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits {#fe-vue-001}

**Level**: Mandatory · **Domain**: VUE

Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.

### Requirements

1. **Keep `computed` getters pure and side-effect free**:
   - The computation function of `computed()` must only return a derived value from the reactive dependencies it reads. Issuing network requests, modifying the DOM, triggering events, or modifying other `ref`/`reactive` state inside it is **strictly forbidden**;
   - Calling in-place mutation methods (such as `.sort()`, `.reverse()`, `.splice()`, `.push()`) on dependency arrays or objects inside `computed()` is **strictly forbidden**; when sorting or reversing is needed, compute a new array from a shallow copy first (such as `[...props.rules].sort(...)`).
2. **Do not modify `props` directly in child components**:
   - A child component must not reassign `props.foo`, nor **directly modify nested properties inside an object/array prop** (including binding `v-model` directly to `props.filter.keyword`);
   - When a child needs to edit object data from the parent, the editing state must be reported up through a controlled callback, or explicitly copied locally as draft state and dispatched to the parent as a new object after confirmation.
3. **Declare the upward contract explicitly with typed `defineEmits` (or `defineModel`)**: every state-change intent a child sends to its parent must declare the event name and payload type through `defineEmits<{ ... }>()`; controlled input components with natural two-way binding semantics may use the Vue 3.4+ `defineModel()` macro instead of hand-written `modelValue` + `update:modelValue` boilerplate. IME composition rule (same as `FE-CMP-002` and `FE-REACT-005`): the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.

### Rationale and typical failure consequences

Vue's `computed` uses **lazy evaluation with dependency caching**: the getter re-runs only when a depended-on reactive source changes and someone reads the computed property. Burying state writes or async side effects in `computed` causes:

- **completely unpredictable execution timing**: a piece of business logic fires unexpectedly because the template happens to render that field, or a developer views the value once in devtools;
- **infinite recomputation or view lag**: calling `props.items.sort()` in place may reorder the parent's reactive array, dragging other views along with it;
- **loss of state ownership**: a child quietly rewriting `props.filter.keyword` does not immediately trigger a JS error (since it modifies a field inside an object reference), but the parent's state mutates without receiving any event, and the child's unsaved changes may even be overwritten when the parent passes a new object reference.

### Positive example

```vue
<script setup lang="ts">
import { computed } from 'vue';

interface RuleItem {
  readonly id: string;
  readonly title: string;
  readonly priority: number;
}

const props = defineProps<{
  rules: readonly RuleItem[];
  keyword: string;
}>();

const emit = defineEmits<{
  'update:keyword': [value: string];
  select: [ruleId: string];
}>();

// Compliant: sort and filter an immutable copy; do not modify props.rules or write external state
const sortedFilteredRules = computed<readonly RuleItem[]>(() => {
  const normalized = props.keyword.trim().toLowerCase();
  return props.rules
    .filter((item) => item.title.toLowerCase().includes(normalized))
    .sort((a, b) => a.priority - b.priority);
});

// The parent must not transform each keystroke and write it back after update:keyword (write-back during composition breaks the IME); defer the transformation to blur/submit
function handleKeywordInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    emit('update:keyword', event.target.value);
  }
}
</script>

<template>
  <section>
    <label>关键字<input type="search" :value="props.keyword" @input="handleKeywordInput" /></label>
    <ul>
      <li v-for="rule in sortedFilteredRules" :key="rule.id">
        <button type="button" @click="emit('select', rule.id)">
          {{ rule.title }}
        </button>
      </li>
    </ul>
  </section>
</template>
```

关键字 labels the keyword field.

### Negative example

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';

interface MutableFilter {
  keyword: string;
}

interface MutableRuleItem {
  id: string;
  title: string;
  priority: number;
}

const props = defineProps<{
  rules: MutableRuleItem[];
  filter: MutableFilter;
}>();

const lastCount = ref(0);

const brokenSortedRules = computed(() => {
  // Violation 1: sorting props.rules in place mutates the parent's reactive array
  const sorted = props.rules.sort((a, b) => a.priority - b.priority);

  // Violation 2: modifying external reactive state inside a computed getter, creating hidden side effects
  lastCount.value = sorted.length;

  return sorted.filter((item) => item.title.includes(props.filter.keyword));
});

function clearFilterBroken(): void {
  // Violation 3: directly modifying inner properties of a parent-passed object, bypassing one-way data flow and the emits contract
  props.filter.keyword = '';
}
</script>

<template>
  <div>
    <!-- Violation 4: v-model bound directly to a nested props field, implicitly mutating parent state behind its back -->
    <input v-model="props.filter.keyword" type="search" />
    <button type="button" @click="clearFilterBroken">清空（共 {{ lastCount }} 项）</button>
    <p>{{ brokenSortedRules.length }}</p>
  </div>
</template>
```

The button says “Clear” and shows the total item count.

### Exceptions and non-applicability

- **Writable computed properties**: when a controlled model value needs splitting into a formatted view and deserialized writes (for example comma-separated tag input), `computed({ get, set })` is allowed, but `get` must still be a pure function and `set` may update only through `emit` or a clearly owned state source.
- **The `defineModel()` macro**: `defineModel()` is available from Vue 3.4+ (this chapter's examples follow 3.5.x). It returns a writable ModelRef whose assignment syncs the parent through an `update:*` event; using it to declare controlled two-way binding does not violate unidirectional data flow, because underneath it still follows the protocol of `props` down and events up (it is not a read-only prop).
- **Performance-sensitive local temporary collections**: assembly operations on a local `Map`/`Set`/array newly created inside `computed` are local pure computation and are not subject to the in-place mutation ban.

### Verification and coverage boundaries

- **Static checking (`static`)**: this repository's `eslint.config.mjs` integrates `eslint-plugin-vue` 10.13.0 and `vue-eslint-parser` 10.5.1, and enables `vue/no-side-effects-in-computed-properties: 'error'`, `vue/no-mutating-props: 'error'`, and `vue/no-async-in-computed-properties: 'error'`. The checks are continuously verified through three pairs of positive/negative `.vue` fixtures under `fixtures/lint/` and checks of the `examples/vue-nuxt/` production path.
- **Real-browser example and manual review boundary (`browser` / `manual`)**: `scripts/verify-examples.mjs` runs the Vue 3.5 + Nuxt 4.7 example in real Chromium and performs strict `vue-tsc` type checking; the static plugin has difficulty tracing deeply nested object props modified indirectly after being passed into external utility functions, and cannot identify helper methods with hidden side effects called inside `computed`, so unit tests and code review have to catch what it misses.

## FE-VUE-002 · Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect {#fe-vue-002}

**Level**: Mandatory · **Domain**: VUE

Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.

### Requirements

1. **Watchers that are async or hold external resources must register a cleanup callback**: when issuing async requests, creating timers, registering browser event listeners, or initializing third-party external connections in `watch` or `watchEffect`, a **cleanup function must be registered**, ensuring that before the watcher re-triggers due to dependency changes and when the owning component/effect scope (`effectScope`) is destroyed, the old request is actively aborted and all resources released.
2. **Strictly separate Vue 3.5+ modules from Vue 3.0–3.4 compatible modules, and distinguish official constraints from Lingxiao-edition engineering requirements**:
   - **Vue 3.5+-only modules**: `onWatcherCleanup(cleanupFn)` may be imported from `vue`; Vue officially requires it to be **called synchronously before the first `await` in the watcher callback**. Once past the `await` suspension point, the active watcher context is unbound, and the call has no effect and produces a warning;
   - **Vue 3.0–3.4 and cross-version reuse modules**: these **must be independent modules**. Statically importing `onWatcherCleanup` in the same file is forbidden (old `vue` versions have no such export, causing bundling or runtime failure); use the callback parameter `onCleanup` instead (`watch(source, (newVal, oldVal, onCleanup) => ...)` or `watchEffect((onCleanup) => ...)`); `watchEffect` has no explicit source — its first parameter is `onCleanup` and dependencies are tracked automatically at runtime — and cleanup registration timing follows the same rule as `watch` (before the first `await`);
   - **Boundary between official semantics and Lingxiao-edition constraints**: Vue officially states the `onCleanup` parameter is bound to the watcher instance and not subject to `onWatcherCleanup`'s synchronous-context technical limit; but the **Lingxiao-edition engineering convention requires `onCleanup` to likewise be registered synchronously before the first `await`**, otherwise when the watcher re-runs or unmounts during the first `await` suspension, the cleanup function is not yet registered and the old request cannot be aborted.
3. **Guard stale state at every async commit point and validate external responses at runtime**:
   - Checking `active` only after `await fetch(...)` is not enough — if old request A has received response headers and entered the `await res.json()` suspension phase, and meanwhile the user switches to B and B completes first, then when A's `res.json()` finishes, without checking `active` again the old data will still overwrite the currently selected B;
   - **`active` must be checked after every `await` (including commit points after response headers and after response-body reading/parsing complete) and in the `catch` branch; state writes in `finally` (such as closing `loading`) must likewise check `active`, while idempotent resource release such as `clearTimeout` may run unconditionally.** Receive the JSON payload as `unknown` and verify field types and `parsed.id === nextId` through a runtime type guard (see also `FE-ASYNC-001`, `FE-API-001`, and `FE-TS-002`); directly asserting `as RuleDetail` is strictly forbidden.

4. **An unchanged target still needs a deadline.** An ordinary JSON request shares one deadline from issuance to finishing reading the response body. On timeout, abort the request and prompt that retry is possible; switching targets and unmounting only clean up resources. Both independent modules below can call `retry()` to retry the current target; the example's 8 seconds is an engineering choice.
5. **Check the lifetimes of the watcher and of each request separately.** Create watchers in the synchronous phase of `setup()` or `<script setup>`, using conditions to control the callback while data is not ready. A watcher created inside an ordinary timer callback does not automatically bind to the original component. When delayed creation is genuinely needed, the teardown logic must be able to cancel the not-yet-executed creation task and call the returned stop function for watchers already created. A single request's cleanup callback is responsible only for resources held by that execution.

### Rationale and typical failure consequences

On a route detail page or typeahead search, when the user rapidly switches target IDs in succession, the async request triggered by the previous `watch` is often still unfinished:

- **missed check during response-body delay lets the old request overwrite the current view**: request A returns headers, then lags in the `res.json()` stream-reading phase; the user switches to B, and only after B renders does A finish parsing JSON. If `active` is not checked after `res.json()`, B is currently selected but A is wrongly displayed;
- **an old-version compatibility module mixed with a static `onWatcherCleanup` import**: statically importing `onWatcherCleanup` in a shared package that must support Vue `3.0–3.4` errors directly at build or runtime on old hosts;
- **an `as` assertion without runtime validation polluting reactive state**: when the backend returns an abnormal structure (such as `id: false`, `title: 47`), directly writing `(await res.json()) as RuleDetail` lets illegal fields flow unimpeded into component state and garbles the template;
- **missing cleanup leaking listeners and timers**: when `watch` / `watchEffect` re-runs or the component unmounts without releasing old handles, memory and ghost callbacks keep accumulating.

### Positive example

Call either composable below synchronously during component initialization, first passing a `ruleId` whose value is `null`. Assign the ref only after the initial request is ready. The watcher is then already registered with the component, and switching away during the wait stops it automatically.

#### Positive example 1 (independent Vue 3.5+ module: using `onWatcherCleanup`)

```ts
// use-rule-detail.vue35.ts — Vue 3.5+ only (onWatcherCleanup can be safely statically imported)
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

export interface RuleDetail {
  readonly id: string;
  readonly title: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetail(payload: unknown, expectedId: string): RuleDetail {
  if (
    !isRecord(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailVue35(
  ruleId: Ref<string | null>,
  // Wrap the default fetch: calling a bare globalThis.fetch as a plain function can throw Illegal invocation in the browser, because `this` is detached from window
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetail | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId]) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // Compliant: on Vue 3.5+, onWatcherCleanup must be called synchronously before the first await
      onWatcherCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // Compliant: after parsing the response body, re-check `active` to stop a late A from overwriting the current B
        if (!active) return;
        detail.value = parseRuleDetail(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

The check rejects an invalid detail response or a mismatched rule ID. 加载超时，请重试 means “Loading timed out. Try again.” 加载失败 means “Loading failed.”

#### Positive example 2 (independent Vue 3.0–3.4 / cross-minor-version compatible module: using the `onCleanup` parameter)

```ts
// use-rule-detail.compat.ts — compatible with Vue 3.0–3.4 and cross-version shared libraries (never statically import onWatcherCleanup)
import { ref, watch, type Ref } from 'vue';

export interface RuleDetailCompat {
  readonly id: string;
  readonly title: string;
}

function isRecordCompat(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseRuleDetailCompat(payload: unknown, expectedId: string): RuleDetailCompat {
  if (
    !isRecordCompat(payload) ||
    typeof payload.id !== 'string' ||
    payload.id !== expectedId ||
    typeof payload.title !== 'string' ||
    payload.title.trim().length === 0
  ) {
    throw new Error(`规则 ${expectedId} 详情响应结构无效或编号不匹配`);
  }
  return { id: payload.id, title: payload.title };
}

export function useRuleDetailCompat(
  ruleId: Ref<string | null>,
  // Wrap the default fetch: calling a bare globalThis.fetch as a plain function can throw Illegal invocation in the browser, because `this` is detached from window
  fetchImpl: typeof globalThis.fetch = (...args) => globalThis.fetch(...args),
  timeoutMs = 8_000
) {
  const attempt = ref(0);
  const detail = ref<RuleDetailCompat | null>(null);
  const loading = ref(false);
  const errorMessage = ref<string | null>(null);

  watch(
    [ruleId, attempt],
    async ([nextId], _prevId, onCleanup) => {
      if (!nextId) {
        detail.value = null;
        loading.value = false;
        errorMessage.value = null;
        return;
      }

      const controller = new AbortController();
      let active = true;
      const timer = setTimeout(() => {
        if (!active) return;
        active = false;
        controller.abort();
        detail.value = null;
        errorMessage.value = '加载超时，请重试';
        loading.value = false;
      }, timeoutMs);

      // Compliant (Lingxiao-edition engineering requirement): register onCleanup synchronously before the first await, so cleanup is not missed if the user switches away while suspended
      onCleanup(() => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      });

      detail.value = null;
      loading.value = true;
      errorMessage.value = null;

      try {
        const res = await fetchImpl(`/api/rules/${encodeURIComponent(nextId)}`, {
          signal: controller.signal
        });
        if (!active) return;
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        // Compliant: after await res.json(), check `active` again and validate the unknown response body at runtime
        if (!active) return;
        detail.value = parseRuleDetailCompat(raw, nextId);
      } catch (err: unknown) {
        if (!active || controller.signal.aborted) return;
        detail.value = null;
        errorMessage.value = err instanceof Error ? err.message : '加载失败';
      } finally {
        clearTimeout(timer);
        if (active) {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  return {
    detail,
    loading,
    errorMessage,
    retry: () => {
      attempt.value += 1;
    }
  };
}
```

Both versions report invalid details, a timeout with a retry prompt, or a load failure.

### Negative example

Creating `watch(sharedId, loadDetail)` inside `setTimeout` and discarding the stop function. Even if the current request is aborted on component unmount, another page modifying `sharedId` can still trigger this old watcher.

```ts
import { onWatcherCleanup, ref, watch, type Ref } from 'vue';

// Violation 0: creating the watcher late and discarding its stop function, so the old watcher is still triggered by the shared ID after the component unmounts
export function scheduleUnsafeWatch(sharedId: Ref<string>, loadDetail: (id: string) => void) {
  setTimeout(() => {
    watch(sharedId, loadDetail); // The returned stop function is discarded; nothing can stop it
  }, 1000);
}

export function useUnsafeRuleDetail(ruleId: Ref<string>) {
  const detail = ref<unknown>(null);
  const loading = ref(false);

  watch(ruleId, async (nextId) => {
    loading.value = true;
    const controller = new AbortController();

    try {
      const res = await fetch(`/api/rules/${encodeURIComponent(nextId)}`, {
        signal: controller.signal
      });

      // Violation 1: calling onWatcherCleanup after an await, when the active watcher context is already lost
      onWatcherCleanup(() => {
        controller.abort();
      });

      // Violation 2: no validity re-check after res.json(), and no runtime field/ID validation of the response body
      detail.value = await res.json();
    } finally {
      // Violation 3: unconditionally turning off loading, so an old request finishing first turns off the new request's loading indicator too early
      loading.value = false;
    }
  });

  return { detail, loading };
}
```

### Exceptions and non-applicability

- **Purely synchronous watchers with no resource allocation**: if the `watch` callback has neither async calls nor holds timers, event listeners, or external handles (for example synchronously updating `document.title` or a one-off focus move), no empty cleanup callback is needed. Analytics reporting is usually an async `fetch`/beacon and is not covered by this exception: firing it bare creates a floating async operation, so handle its rejection per `FE-TS-001` and register cleanup.
- **Independent parallel background tasks**: scenarios like "concurrent multi-file upload", where a new task does not cancel earlier ones, should be managed through explicit interaction events and independent task queues, not by mutually cancelling through a parameter-watching `watch`.

### Verification and coverage boundaries

- For delayed initialization, unmount the component before the initial ID arrives and while the detail response body is being read, respectively. Then change the shared ID and release the unfinished task. Check that the number of new requests after unmount is zero and neither old errors nor old data were written. This needs separate acceptance testing in the target component.
- **Automated positive-example testing and example verification (`partial`)**: `tests/unit/doc-examples.test.ts` extracts this rule's two independent positive-example code blocks directly from the generated artifacts and tests them under this repository's locked **Vue `3.5.47`** runtime: waiting-for-headers and body-read timeouts, same-target retry, response-body delay, `A → B` and `A → B → A` out-of-order completion, malformed field payloads (such as `id: false`, `title: 47`), target clearing, and `effectScope.stop()` destruction. The `examples/vue-nuxt/` example also verifies `onWatcherCleanup` timer cleanup in real Chromium.
- **Untested version boundary and manual review**: this repository has **not yet executed positive example 2 in a real Vue `3.0–3.4` old-version runtime**. Teams publishing shared packages across Vue `3.0–3.4` must run tests against their target minimum Vue version in their own CI matrix, and check through code review that no Vue 3.5-only export is statically imported. Note also that the positive examples write `err.message` into `errorMessage` only because those messages are constructed under this module's control (invalid structure / HTTP status / timeout); raw text from unknown exceptions (which may carry internal identifiers and parse details) must not reach the UI — show generic copy and send the details to a diagnostics channel.

## FE-VUE-003 · Key Vue row groups and pass stable row props {#fe-vue-003}

**Level**: Recommended · **Domain**: VUE

Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists.

### Requirements

When one record renders multiple sibling nodes, set a stable, unique `:key` on the `<template v-for>` itself, taking a string or number (do not use a boolean/symbol as identity). See `FE-CMP-003` for the cross-framework rule on stable list identity; this rule is its Vue application. For a single-node loop, key that node. Do not use the reactive row object or an index that changes with sorting as the record's identity.

Prepare the visible records with a pure `computed` first, then hand them to the template. When selection switches frequently and a child only needs to know whether it itself is selected, derive a boolean per row in the parent to reduce prop changes received by unrelated rows.

### Rationale and typical failure consequences

When the list updates by position, the heading can correctly become another order number while the input content the browser retains still belongs to the previous order. Using the whole row object as the key loses all row instances when a refresh reconstructs the objects.

### Positive example

Each parcel has a fixed `parcelId`, and `PackingNote` maintains this packing note internally. The following is an excerpt: `visibleParcels`, `currentId`, and `PackingNote` are provided by the caller.

```vue
<template>
  <section aria-label="待发货">
    <template v-for="parcel in visibleParcels" :key="parcel.parcelId">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

待发货 means “Awaiting shipment.”

### Negative example

```vue
<template>
  <section aria-label="待发货">
    <template v-for="(parcel, index) in visibleParcels" :key="index">
      <h3>{{ parcel.label }}</h3>
      <PackingNote :parcel-id="parcel.parcelId" :active="parcel.parcelId === currentId" />
    </template>
  </section>
</template>
```

The section still has the accessible name 待发货 (awaiting shipment).

### Exceptions and non-applicability

Short text lists with fixed display, no interaction, and no temporary state may render by position. Preserving edits across pagination requires storing drafts separately. If a large list's bottleneck is total node count, stable props cannot reduce the node count; pagination or virtualization and their effects on focus and find-in-page need separate evaluation.

### Verification and coverage boundaries

Enter a note for the second parcel, then replace the list in reverse order with brand-new objects. Check that this parcel's ID, heading, note, and submission target still agree. Switch the current item within the same batch of data and judge from component update records whether optimization is worthwhile; do not declare jank from total row count alone. Static checks cover only the missing-key part: `vue/require-v-for-key` is enabled (coverage marked `partial`), and whether keys are stable and unique still relies on review.

## FE-VUE-004 · Initialize named Vue models in the parent {#fe-vue-004}

**Level**: Recommended · **Domain**: VUE

Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value.

### Requirements

When the input should sync with the parent form on every change, give each named model a contract-conforming initial value in the parent. The child uses a same-named `defineModel`, or explicitly declares a same-named prop and `update:` event. Edit identifiers with leading zeros, such as postal codes and product codes, as strings. When clearing, pass back the agreed empty value, and leave conversion to the interface representation to the submission layer.

Controls that need preview before confirmation should store temporary input independently and submit it with an explicit confirmation event. Do not two-way-bind the whole record and then modify nested fields directly. See `FE-CMP-004` for the cross-framework rule on controlled values, initial values, and drafts; the default-value drift in this rule is its Vue form.

Do not take modifiers for granted: on native elements Vue applies `.trim` / `.number` / `.lazy` automatically; on a component (such as `v-model:code.trim`) the modifiers are only delivered to the child — the second return value of `defineModel` is the modifiers object (for example `const [code, codeModifiers] = defineModel('code', { set: (v) => (codeModifiers.trim ? v.trim() : v) })`), and nothing happens unless the child implements them; `.lazy` on a component likewise does not automatically switch sync timing to `change` — the child decides when to emit. State in the component contract which modifiers are supported, so parents do not assume unsupported ones already work.

### Rationale and typical failure consequences

After the child fills in a default postal code, the UI looks filled while the parent may still hold `undefined`. If the user saves without touching the control, the submitted value does not match the text in front of them.

### Positive example

The parent page defines the empty string as not yet filled.

```vue
<!-- AddressForm.vue -->
<script setup lang="ts">
import { ref } from 'vue';
import PostalField from './PostalField.vue';

const postalCode = ref('');
</script>

<template>
  <PostalField v-model:code="postalCode" />
</template>
```

The child component `PostalField.vue` requires the caller to pass `code`.

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { required: true });
</script>

<template>
  <label>邮编<input v-model="code" autocomplete="postal-code" /></label>
</template>
```

邮编 labels the postal code field.

### Negative example

The parent instead uses `ref<string>()` and the child supplies a default of its own. Before the first submission there is no `update:code` event at all.

```vue
<script setup lang="ts">
const code = defineModel<string>('code', { default: '00100' });
</script>

<template>
  <label>邮编<input v-model="code" /></label>
</template>
```

The field label is 邮编 (postal code).

### Exceptions and non-applicability

Before Vue 3.4, declare the pair with `defineProps` and `defineEmits`. A purely presentational default hint that the parent form neither reads nor submits may use placeholder copy and should not count as a filled value.

### Verification and coverage boundaries

On the create page, submit without entering anything and check the parent is empty and validates by the rules. On the edit page, backfill `00100` and confirm the leading zeros are still there. After clearing, check the parent received an empty string, and that refilling it triggers no extra save. The current example does not run this set of parent-child model tests.

## FE-VUE-005 · Pause view-owned work when a Vue KeepAlive instance deactivates {#fe-vue-005}

**Level**: Recommended · **Domain**: VUE

Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation.

### Requirements

For a page cached by `<KeepAlive>`, distinguish "the component is still in memory" from "the page is still visible". Listeners, polling, and subscriptions that serve only the currently visible page should start with `onActivated` and stop with `onDeactivated`. `onDeactivated` is also called on cache eviction/component unmount, so the same release logic covers both deactivation and removal; there is no need to release the same resource again in an unmount hook (release must be idempotent). Both starting and releasing must be safe to call repeatedly; do not create one copy on mount and another on activation.

If the subscription issues requests, deactivation must also invalidate the old batch: increment a generation counter on each activation and check at the response commit point that the generation has not changed. After reactivation, even if the filter conditions are the same, do not accept the previous late result merely because `active === true`.

### Rationale and typical failure consequences

After switching to another tab, the cached component may still not be unmounted. Releasing only on unmount lets the hidden page keep consuming resources, and returning to the page may pile new subscriptions on top of the old ones.

### Positive example

This component runs inside a `<KeepAlive>` cache, with `loadWidth` injected by the caller. On reactivation it reads the current width, listens for changes, and starts one asynchronous refresh; deactivation increments the generation so a late result is stopped by the generation guard at its commit point.

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, ref } from 'vue';

const props = defineProps<{ loadWidth: () => Promise<number> }>();
const width = ref<number>();
let events: AbortController | undefined;
let generation = 0;

onActivated(() => {
  if (events) return;
  events = new AbortController();
  const current = ++generation;
  const measure = () => {
    width.value = window.innerWidth;
  };
  measure();
  window.addEventListener('resize', measure, { signal: events.signal });
  // The async batch carries its generation: a result arriving after deactivation is checked at the commit point, and a stale batch never writes its result back
  props
    .loadWidth()
    .then((loaded) => {
      if (current === generation) width.value = loaded;
    })
    .catch(() => {
      // A failed refresh keeps the current width; how the error is surfaced is up to the caller; do not silently change state here
    });
});

onDeactivated(() => {
  generation += 1; // Invalidate the in-flight batch; reactivation must not accept its late result just because the page is active again
  events?.abort();
  events = undefined;
});
</script>

<template>
  <p>视口宽度 {{ width ?? '待测量' }}</p>
</template>
```

视口宽度 means “Viewport width.” 待测量 means “Awaiting measurement.”

### Negative example

```vue
<script setup lang="ts">
import { onActivated, onUnmounted, ref } from 'vue';

const width = ref<number>();
let last: AbortController | undefined;
onActivated(() => {
  last = new AbortController();
  window.addEventListener(
    'resize',
    () => {
      width.value = window.innerWidth;
    },
    { signal: last.signal }
  );
});
onUnmounted(() => last?.abort());
</script>
```

### Exceptions and non-applicability

Ordinary pages not placed in a `<KeepAlive>` cache use mount and unmount hooks. `v-show` only toggles display state and cannot rely on activation hooks. If a task must keep running while hidden, an owner outside the page should maintain it and provide an unsubscribe interface.

### Verification and coverage boundaries

Observe the width value and request count in the test (`measure` is a local closure inside the activation callback, so its call count is not observable from outside). After first entry, switching out, and re-entering, change the window width and dispatch `resize` each time: the width should update, not update, then update; release a late asynchronous refresh during deactivation and the width must not be rewritten by the old batch. After exceeding cache capacity and evicting the page, dispatch again and the width should no longer change. The negative example still responds during deactivation and can cancel only the last listener.

# Chapter 09 · Angular Specific Guidelines

## FE-ANG-001 · Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect() {#fe-ang-001}

**Level**: Mandatory · **Domain**: ANG

Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.

### Requirements

1. **Model state with minimal authoritative `signal()` plus pure `computed()`**:
   - Components and services must store only non-derivable source data as `signal()` (or component `input()`); synchronous filter results, aggregate counts, and view mappings that need sharing or caching within the Signals model must be declared with pure `computed()`. Simple template expressions can be read directly, and existing form validation state need not be mirrored again;
   - The computation function of `computed()` must stay pure and side-effect-free; do not initiate asynchronous requests, modify the DOM, call `.set()`/`.update()` to write other signals, or mutate the source array in place (such as `.sort()`) inside it.
2. **Do not write state unguarded in `effect()`, causing cascading updates**:
   - Do not write `effect(() => this.b.set(derive(this.a())))` in order to "synchronize signal A's changes to signal B";
   - If a state needs to reset automatically as the source signal changes while also allowing local user modification (for example, defaulting to selecting the first item after switching category, while the user may switch the selected item), use `linkedSignal()` to express it rather than manually calling `.set()` in `effect()`;
   - Strictly do not let multiple `effect()`s read and write the signals the others listen to, forming an update cycle.
3. **Strictly confine `effect()` to synchronization with the non-reactive external world and register cleanup**:
   - `effect()` is used only to synchronize Signals state to external APIs that are not signal-aware (such as `localStorage`, native DOM/Canvas drawing, third-party chart/editor instances, controlled audit logs);
   - If an `effect()` creates timers, listeners, or external resources, register a symmetric cleanup function via `effect((onCleanup) => { ... onCleanup(() => { ... }); })`.
4. **Encapsulate write permission and update immutably**: a `WritableSignal` held inside a service must be declared `private readonly`, exposing a read-only view to components via `.asReadonly()`; when updating object/array signals, return a new reference via `.set()` or `.update()`, so change detection and equality checks stay predictable. `.asReadonly()` hides the write methods but does not deep-freeze the object. For services containing arrays, also restrict how elements can be mutated.

### Rationale and typical failure consequences

Angular `computed()` is a synchronous derived-graph node that is **lazily evaluated with dependency memoization**: it recomputes only when read and an upstream dependency has genuinely changed, and readers always see a consistent latest value.

Conversely, writing other writable signals in `effect()` breaks the unidirectional derivation topology and brings a series of hidden problems:

- **Extra change-detection cycles and intermediate torn states**: writing state again with `effect()` may let two reads span different update phases, trigger extra computation, and make tests depend on scheduling timing;
- **Cascading updates and infinite loops**: signal A drives an `effect` that rewrites signal B, and signal B triggers another `effect` that writes back to signal A — at best a performance blow-up, at worst an outright infinite loop blocking the main thread;
- **Hidden write paths that are hard to trace**: a service exposing a writable signal directly to multiple components for arbitrary `.set()` thoroughly destroys state ownership and debuggability.

### Positive example

```ts
import {
  Component,
  computed,
  effect,
  inject,
  Injectable,
  input,
  linkedSignal,
  signal
} from '@angular/core';

export interface RuleEntry {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

@Injectable({ providedIn: 'root' })
export class RuleFilterStore {
  private readonly _keyword = signal('');
  private readonly _level = signal<'all' | RuleEntry['level']>('all');

  // Compliant: only a read-only view faces out; all writes go through semantic methods
  public readonly keyword = this._keyword.asReadonly();
  public readonly level = this._level.asReadonly();

  public setKeyword(next: string): void {
    this._keyword.set(next);
  }

  public setLevel(next: 'all' | RuleEntry['level']): void {
    this._level.set(next);
  }
}

@Component({
  selector: 'app-rule-board',
  template: `
    <p>匹配规则：{{ filteredRules().length }} 条，当前选中：{{ selectedRuleId() ?? '无' }}</p>
  `
})
export class RuleBoardComponent {
  private readonly store = inject(RuleFilterStore);
  public readonly rules = input.required<readonly RuleEntry[]>();
  // The read-only view comes from the store; the component keeps no second, publicly writable copy of keyword — writes go through store.setKeyword()
  public readonly keyword = this.store.keyword;

  // Compliant 1: a pure, lazily evaluated computed() — no in-place mutation of the input array, no side effects
  public readonly filteredRules = computed<readonly RuleEntry[]>(() => {
    const query = this.keyword().trim().toLowerCase();
    return this.rules().filter((rule) => rule.title.toLowerCase().includes(query));
  });

  // Compliant 2: reset when filteredRules changes yet allow local override — use linkedSignal, not state writes from an effect
  public readonly selectedRuleId = linkedSignal<readonly RuleEntry[], string | null>({
    source: this.filteredRules,
    computation: (list, previous) => {
      const prevId = previous?.value ?? null;
      if (prevId && list.some((item) => item.id === prevId)) {
        return prevId;
      }
      return list[0]?.id ?? null;
    }
  });

  public constructor() {
    // In the browser, publish the match count to outside listeners; cancel any pending notification on destroy or input change
    effect((onCleanup) => {
      if (typeof window === 'undefined') return;
      const count = this.filteredRules().length;
      const timer = globalThis.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('rule-count', { detail: count }));
      }, 200);
      onCleanup(() => {
        globalThis.clearTimeout(timer);
      });
    });
  }
}
```

The rule levels are 强制 (mandatory), 推荐 (recommended), and 参考 (reference). The template shows the number of matching rules and the current selection, with 无 for “none.”

### Negative example

```ts
import { Component, computed, effect, input, signal } from '@angular/core';

interface MutableRule {
  id: string;
  title: string;
}

@Component({
  selector: 'app-unsafe-rule-board',
  template: `<p>{{ filteredRules().length }} / {{ brokenSorted().length }}</p>`
})
export class UnsafeRuleBoardComponent {
  public readonly rules = input.required<MutableRule[]>();
  public readonly keyword = signal('');

  // Violation 1: maintaining a redundant writable signal directly derivable via computed
  public readonly filteredRules = signal<MutableRule[]>([]);
  public readonly auditReads = signal(0);

  // Violation 2: mutating the input array in place when reading computed
  public readonly brokenSorted = computed(() => {
    const sorted = this.rules().sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  });

  public constructor() {
    // Violation 3: writing state unguarded in effect, creating redundant scheduling cycles and cascading-update risk
    effect(() => {
      const q = this.keyword().toLowerCase();
      this.filteredRules.set(this.rules().filter((item) => item.title.toLowerCase().includes(q)));
      this.auditReads.update((count) => count + 1);
    });
  }
}
```

### Exceptions and non-applicability

- **Collaboration with RxJS asynchronous streams**: for complex timeline operations (such as `switchMap`, `debounceTime`, `retry`, multi-way merged streams), continue using RxJS pipelines and bridge to a read-only Signal via `toSignal()`; there is no need to force Signals + `effect()` to simulate stream operators.
- **Cross-component imperative external-library integration**: when integrating external charts, maps, or rich-text editors that must receive imperative API calls, using `effect((onCleanup) => ...)` to synchronize state and releasing handles in `onCleanup` is legitimate usage.

### Verification and coverage boundaries

- **Current verification status (`manual-only`)**: `examples/angular/` has run independent Angular compilation and `angular-eslint`; its pure filtering and actual interface do not equal automated coverage of this rule's positive example. Separately verify selecting the second row and then refreshing: if that row still exists, the selection should be retained. Then delete that row — the first row should be selected — and after clearing the list it should be `null`.
- **Downstream project supplementary measures and coverage boundaries**: downstream Angular 22 projects should combine component unit tests to verify `computed()` purity, `linkedSignal()` reset behavior, and `effect()` call counts, and must not rely on the old `allowSignalWrites` compatibility option (deprecated as a no-op since Angular 19; do not write it under 22); static analysis has difficulty discovering cross-module signal writes triggered inside `effect()` through indirect service methods, so architecture review and unit tests must still back this up.

## FE-ANG-002 · Manage subscription and resource teardown with Dependency Injection and DestroyRef {#fe-ang-002}

**Level**: Mandatory · **Domain**: ANG

Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately. Strict template checking is FE-ANG-006; the Angular 22 toolchain matrix is FE-ENG-001.

### Requirements

1. **Bind the host destroy lifecycle to release all subscriptions and external resources**:
   - When consuming an RxJS `Observable`, prefer `AsyncPipe` in templates or `toSignal()` in an injection context (the framework automatically manages subscription and destruction);
   - When manually calling `.subscribe()` is genuinely necessary, it **must** be bound to the component/directive/service destroy cycle via `takeUntilDestroyed()` from `@angular/core/rxjs-interop`;
   - **Strictly distinguish injection contexts**: in an injection context such as a field initializer or `constructor`, the no-argument `takeUntilDestroyed()` may be called directly; when subscribing in a **non-injection context** such as `ngOnInit`, an event callback, or an asynchronous callback, the handle **must** be obtained in advance in a class field via `private readonly destroyRef = inject(DestroyRef)` and explicitly passed as `takeUntilDestroyed(this.destroyRef)`;
   - For non-RxJS resources (`ResizeObserver`, native `addEventListener`, `setInterval`, third-party instances), register a symmetric cleanup function via `this.destroyRef.onDestroy(() => { ... })` (observe `FE-PERF-003` in coordination).
2. **Prefer declaring dependencies with `inject()`** (LX engineering convention; see source boundaries): in components, directives, guards, and services, prefer obtaining dependencies via the `inject()` function in an injection context, keeping complete generic type inference and reducing inheritance-chain constructor boilerplate.
3. **Choose scope by the resource's actual lifetime**. Work that should stop when leaving the page binds to that component's `DestroyRef`. A root service's own destruction timing is usually later than page exit. For polling that allows only one instance, also check for an existing subscription at the start entry point and allow stopping early when needed.

### Rationale and typical failure consequences

- **Missed unsubscription causing memory leaks and ghost callbacks**: after a component is destroyed, if subscriptions to a shared service `Subject`, `Router.events`, or `interval()` are not released, the subscription closures keep holding the component instance and DOM references, preventing GC reclamation; every time the user enters and leaves the page, another subscription stacks up, triggering duplicate API requests or operating on a destroyed view.
- **Misusing no-argument `takeUntilDestroyed()` in a non-injection context**: writing `takeUntilDestroyed()` directly in `ngOnInit` or a button-click event throws `NG0203` (`inject() must be called from an injection context`) at runtime, interrupting the feature.

### Positive example

The same component holds only one polling task. The operation button is reused between start and stop, `takeUntilDestroyed` handles cleanup when leaving the component, and manual stopping immediately cancels the current subscription.

```ts
import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, interval, type Subscription } from 'rxjs';
import { throttleTime } from 'rxjs/operators';

@Component({
  selector: 'app-metrics-ticker',
  template: `
    <section>
      <p>容器宽度：{{ containerWidth() }}px</p>
      <p>心跳计数：{{ ticks() }}</p>
      <button type="button" (click)="polling() ? stopPolling() : startPolling()">
        {{ polling() ? '停止轮询' : '开启轮询' }}
      </button>
    </section>
  `
})
export class MetricsTickerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);

  public readonly containerWidth = signal(0);
  public readonly ticks = signal(0);
  protected readonly polling = signal<Subscription | null>(null);

  public constructor() {
    // Compliant 1: call takeUntilDestroyed() with no argument, directly in an injection context
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(throttleTime(150), takeUntilDestroyed())
        .subscribe(() => {
          this.containerWidth.set(this.hostElement.nativeElement.clientWidth);
        });
    }

    // Compliant 2: release non-RxJS observers explicitly via DestroyRef.onDestroy
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          this.containerWidth.set(Math.round(entry.contentRect.width));
        }
      });
      observer.observe(this.hostElement.nativeElement);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    }
  }

  public startPolling(): void {
    if (this.polling() || this.destroyRef.destroyed) return;
    // Compliant 3: this event handler runs outside an injection context, so pass the pre-injected this.destroyRef explicitly
    const subscription = interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.ticks.update((count) => count + 1));
    this.polling.set(subscription);
  }

  public stopPolling(): void {
    this.polling()?.unsubscribe();
    this.polling.set(null);
  }
}
```

The template shows 容器宽度 (container width in pixels) and 心跳计数 (heartbeat count). The button switches between 停止轮询 (stop polling) and 开启轮询 (start polling).

### Negative example

Every click creates a new `interval(5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...)`. These subscriptions can all end on destruction, yet run simultaneously while the page is alive; three rapid clicks may send three identical requests.

```ts
import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-leaking-ticker',
  template: `<p>{{ ticks() }}</p>`
})
export class LeakingTickerComponent implements OnInit {
  public readonly ticks = signal(0);

  public ngOnInit(): void {
    // Violation 1: nothing cancels it — after the component is destroyed the interval subscription leaks for good and keeps firing
    interval(1000).subscribe((count) => {
      this.ticks.set(count);
    });
  }

  public startBroken(): void {
    // Violation 2: no-argument takeUntilDestroyed() outside an injection context (a plain event handler) throws NG0203 at runtime
    interval(2000)
      .pipe(takeUntilDestroyed())
      .subscribe((count) => {
        this.ticks.set(count);
      });
  }
}
```

### Exceptions and non-applicability

- **Declarative APIs with automatically managed subscriptions**: `AsyncPipe` in templates and `toSignal()` in an injection context already bind destroy cleanup internally, so there is no need to manually nest `takeUntilDestroyed()` again.
- **Finite one-shot request streams**: an `HttpClient` single request automatically `complete`s after the response returns, but if there is a risk of callbacks still updating state or producing side effects after early component destruction, combining with `takeUntilDestroyed(this.destroyRef)` or `switchMap` to abort unfinished requests is still recommended.
- **Strict templates and the version matrix**: the baseline is covered by `FE-ANG-006` and the Angular 22.x toolchain compatibility matrix by `FE-ENG-001`; this rule does not repeat them.

### Verification and coverage boundaries

- In the positive example's component test, call `startPolling()` twice in succession and advance the virtual clock 5 seconds; the count should be 1. After calling `stopPolling()` and advancing another 5 seconds, the count remains 1. Restart and advance 5 seconds: it should be 2; after destroying the component and continuing to advance, it should stay 2. The existing search-debounce subscription in the example app is no substitute for this set of polling assertions.
- **Current verification status (`partial`)**: this repository implements Angular `22.3.3`, TypeScript `6.0.3`, and `angular-eslint@22.8.0` in the isolated-dependency sub-project `examples/angular/`, and executes `lint`, `typecheck`, `test`, `ng build`, and real Chromium interaction verification via `scripts/verify-examples.mjs`; the root repository's default `npm run lint` does not directly run `angular-eslint`.
- **Additional downstream measures and coverage boundaries**: downstream Angular 22 projects should include `ng build` / `ngc` in CI blocking gates, combined with component-destruction unit tests (after calling `fixture.destroy()`, advance the virtual clock and confirm no subsequent callbacks fire); the compiler cannot automatically intercept all omitted manual `.subscribe()` cleanup, so code review and destruction tests must provide the backstop.

## FE-ANG-003 · Track Angular @for views by row identity and reset editors explicitly {#fe-ang-003}

**Level**: Recommended · **Domain**: ANG

Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor.

### Requirements

When rendering dynamic line items with `@for`, provide a unique and stable tracking field for each line item. The same product can have multiple records, so the product number cannot be used as the row number. A newly created row is assigned a local key once when added to the draft, the persistent ID backfilled by the server is stored in another field, and a copied row is assigned a new key.

When switching the editing target, the parent explicitly provides the new value, or the editor handles the draft in response to a change of row identity (`lineKey`); a new object reference with the same `lineKey` (server backfill, list rebuild) is not a row change and must not reset a draft being edited. Do not mutate the tracking field in place to force component destruction and recreation.

### Rationale and typical failure consequences

Duplicate keys make multiple rows correspond to the same identity. When tracking by object reference, the API reconstructing the whole batch of records may cause the whole table to be rebuilt. If clearing the draft relies on changing the tracking field or re-running the constructor, validation errors and the old draft may remain when the row view is reused, so resetting must be handled explicitly (see the positive example).

### Positive example

`lineKey` is determined when the row is created, and `lineId` can be backfilled after the first save.

```html
@for (line of lines(); track line.lineKey) {
<app-quantity [line]="line" (changed)="edit(line.lineKey, $event)" />
} @empty {
<p>尚未添加明细</p>
}
```

尚未添加明细 means “No line items yet.”

The editor explicitly resets the draft and validation by row identity (`lineKey`), without relying on track-field changes or constructor re-runs, and without keying on object reference — a new object with the same key keeps the draft:

```ts
// Inside app-quantity (fragment): a lineKey change resets the draft to the new row's value and clears validation
readonly line = input.required<Line>();
// Keyed by lineKey: a new object with the same key does not reset; only a real row change
// restores the new row's value and clears validation. The computation reads the current
// value via untracked, so a line reference change alone cannot trigger recomputation.
readonly draft = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => untracked(() => this.line().quantity)
});
readonly error = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => null as string | null
});
```

### Negative example

```html
@for (line of lines(); track line.productId) {
<app-quantity [line]="line" (changed)="edit(line.productId, $event)" />
}
```

### Exceptions and non-applicability

A set displaying only fixed column names may use `$index`. If closing the editor should discard input, first complete the leave confirmation, then explicitly clear the draft and validation results.

### Verification and coverage boundaries

Add two rows for the same product from two warehouses, entering different quantities for each. Save after swapping the order, and record the row components and focus when the server returns new IDs. Confirm the second warehouse still receives its own quantity, then copy a row; editing the copy does not change the original row. Run this in the product's own template.

## FE-ANG-004 · Use Angular model for editable values and a separate output for confirmation {#fe-ang-004}

**Level**: Recommended · **Domain**: ANG

Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation.

### Requirements

When a child component can directly adjust the current value, declare that value with `model`. If the parent component holds a writable signal, pass the signal itself in the two-way binding. Ordinary one-way inputs still read their current value. Writes requiring confirmation use an explicit action output, avoiding interpreting every model change as a submission.

`model` already provides the corresponding `Change` output; do not define another event with the same name. If the parent needs to veto changes, use a read-only `input` together with an `output` expressing intent, letting the parent decide the new value.

### Rationale and typical failure consequences

Placing a function call that reads a signal in the two-way assignment target may cause template compilation errors. Connecting the same write command to both model changes and the confirm button means the user has already triggered a side effect just by trying a different quantity.

### Positive example

The following control only changes the draft quantity. The parent wires it up with `<app-count [(quantity)]="draft" (confirmed)="reserve($event)" />`, where `draft` is a writable signal with an initial value of 1.

```ts
import { Component, model, output } from '@angular/core';

@Component({
  selector: 'app-count',
  template: `
    <button type="button" (click)="increment()">增加一件</button>
    <span>待预留 {{ quantity() }} 件</span>
    <button type="button" (click)="confirmed.emit(quantity())">确认预留</button>
  `
})
export class CountControl {
  readonly quantity = model.required<number>();
  readonly confirmed = output<number>();

  increment(): void {
    this.quantity.update((value) => value + 1);
  }
}
```

增加一件 adds one item. 待预留 shows how many items to reserve, and 确认预留 confirms the reservation.

### Negative example

This binding can pass template checking, but adjusting and then confirming sends the reservation intent to the parent twice.

```html
<app-count [(quantity)]="draft" (quantityChange)="reserve($event)" (confirmed)="reserve($event)" />
```

### Exceptions and non-applicability

An auto-saving control may initiate a controlled save when a valid value changes, additionally handling duplicate prevention and failure. When existing `@Input` / `@Output` already satisfy the contract, there is no need to rewrite merely for syntax.

### Verification and coverage boundaries

Adjust continuously from 1 to 3: the parent should be 3 and the reservation count still 0. The parent changes the value to 2, and the control accordingly displays 2. Click confirm once: only one command with parameter 2 is received. Then independently verify parent duplicate prevention and the server result.

## FE-ANG-005 · Switch Angular reads to the latest request and recover inside the inner stream {#fe-ang-005}

**Level**: Recommended · **Domain**: ANG

Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription.

### Requirements

When only the latest read is needed, hand every input to `switchMap`, including clearing. If the product requires cancelling the old query as soon as the input changes, delay starting the request inside the new inner stream. Handle this attempt's failure within that stream, passing waiting, empty, failure, and loaded states as data. Place the destroy binding after the switching operation, so in-flight inner subscriptions are released together with it.

When the same cold request stream has multiple subscribers, requests may be sent multiple times. The component can subscribe only once and save the result in a signal for template reuse.

### Rationale and typical failure consequences

Filtering out empty strings before switching means clearing cannot cancel the old request. Placing `catchError` at the outermost layer and returning a one-shot result ends the entire input subscription after the first failure. The screen still accepts input, but the network panel shows no new queries.

### Positive example

The fields are placed in the component injection context (fragment: imports omitted; `HttpClient`/`inject`/`signal`/`Subject` and RxJS operators are imported as the project actually does). `parseRows` performs runtime validation on `unknown` and throws on failure. `SearchState` distinguishes idle, loading, failure, and loaded; a loaded empty array means no matches. `startWith(loading)` makes the loading state display already during the debounce wait, which is this example's intentional behavior; if the product requires showing loading only after debouncing, `startWith` must be moved after the delay and the verification method updated in sync.

```ts
type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; rows: readonly unknown[] };
declare function parseRows(raw: unknown): readonly unknown[];

private readonly http = inject(HttpClient);
private readonly terms = new Subject<string>();
private readonly writableState = signal<SearchState>({ kind: 'idle' });
readonly state = this.writableState.asReadonly(); // read-only to the outside; write access stays private (see FE-ANG-001)

constructor() {
  this.terms.pipe(
    switchMap((text): Observable<SearchState> => {
      const q = text.trim();
      if (!q) return of({ kind: 'idle' } as const);
      return timer(200).pipe(
        switchMap(() =>
          this.http.get<unknown>('/api/stock', { params: { q } }).pipe(timeout(8000))
        ),
        map((raw) => ({ kind: 'ready', rows: parseRows(raw) } as const)),
        catchError(() => of({ kind: 'error' } as const)),
        startWith({ kind: 'loading' } as const)
      );
    }),
    takeUntilDestroyed()
  ).subscribe((next) => this.writableState.set(next));
}

search(text: string): void {
  this.terms.next(text);
}
```

### Negative example

```ts
this.terms
  .pipe(
    filter((q) => q.trim().length > 0),
    switchMap((q) => this.http.get('/api/stock', { params: { q } })),
    catchError(() => of([])),
    takeUntilDestroyed()
  )
  .subscribe((rows) => this.show(rows));
```

### Exceptions and non-applicability

If the product wants the most recently confirmed result to remain displayed while the user types, label clearly which conditions it corresponds to. For parallel uploads, payments, and saves, switching subscriptions alone cannot tell you whether the operation completed. Set both durations in the example from the actual service budget.

### Verification and coverage boundaries

Use a virtual clock to trigger request A, clear the input, and immediately check that A is cancelled and the interface is idle. Trigger B and return 500, retry with the same B input and return an empty array; a new request and the no-match state should be visible. Finally, destroy during C's read and confirm C is cancelled. Verifying only that no error occurs after component destruction cannot prove cancellation took effect.

## FE-ANG-006 · Enable strict template type checking in Angular projects {#fe-ang-006}

**Level**: Mandatory · **Domain**: ANG

Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors.

### Requirements

1. **Strict template type checking must be enabled** (LX engineering convention; see the source boundary): `angularCompilerOptions` in `tsconfig.json` must enable `strictTemplates: true` and `strictInjectionParameters: true` (together with TypeScript `strict: true`); disabling strict template checking to accommodate legacy template errors is prohibited. `strictInputAccessModifiers` is optional hardening, outside this rule's mandatory scope, and must be noted as optional when it appears in examples.

For the toolchain version matrix (Node/TypeScript/RxJS compatibility ranges) see `FE-ENG-001`; for subscription and resource teardown see `FE-ANG-002`.

### Rationale and typical failure consequences

- **Disabling `strictTemplates` lets template type defects through**: with strict template checking off, null dereferences in templates, wrong `@Input` types, and mistyped event payloads pass compilation silently and only surface online at runtime as `TypeError`s or misplaced rendering.

### Positive example

Together with the strict Angular compilation baseline in `tsconfig.json` (where `strictInputAccessModifiers` is optional hardening, not a mandatory item of this rule):

```json
{
  "compilerOptions": {
    "strict": true
  },
  "angularCompilerOptions": {
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

### Negative example

```json
{
  "compilerOptions": {
    "strict": false
  },
  "angularCompilerOptions": {
    "strictTemplates": false
  }
}
```

The negative example disables strict checking to accommodate legacy template errors: template null dereferences and wrong input types all pass compilation silently.

### Exceptions and non-applicability

- **Pure runtime-assembled templates**: in the rare custom scenarios where templates are assembled at runtime, they are outside compile-time template checking and need runtime validation and tests as a safety net; this does not justify disabling the project-wide strict baseline.
- **Non-Angular projects**: this rule constrains only projects using the Angular compiler (ngc).

### Verification and coverage boundaries

- **Current verification state (`partial`)**: this repository's isolated sample `examples/angular/` installs Angular `22.3.3`, TypeScript `6.0.3`, and `strictTemplates: true`, verified through `scripts/verify-examples.mjs` builds.
- **Downstream measures and coverage boundary**: downstream Angular 22 projects should include `ng build` / `ngc` (with `strictTemplates: true`) as a blocking CI gate; confirming `tsconfig.json` has not downgraded the strict options relies on manual review.

# Chapter 10 · Svelte Specific Guidelines

## FE-SVELTE-001 · Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax {#fe-svelte-001}

**Level**: Mandatory · **Domain**: SVELTE

Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.

### Requirements

1. **Model state and derivation consistently with Svelte 5 Runes**:
   - New and migrated Svelte 5 components declare inputs with `$props()`. Components and `.svelte.ts` / `.svelte.js` reactive modules manage source state with `$state` or `$state.raw` and express derived values with `$derived(expr)` or `$derived.by(() => { ... })`. Ordinary modules cannot call the component-only `$props()`.
2. **Keep `$derived` / `$derived.by` pure and side-effect free**:
   - Inside `$derived` and `$derived.by`, **never** modify any other `$state` variable (the Svelte 5 runtime actively throws a `state_unsafe_mutation` error), start async requests, modify the DOM, or mutate upstream arrays/objects in place (such as `items.sort()`);
   - When sorting, reversing, or grouping is needed, compute from a copy first (such as `[...items].sort(...)`) and return a new derived value.
3. **Strictly distinguish Runes mode from legacy mode boundaries; no mixing**:
   - In Svelte 5, once a component uses any Rune (`$state`, `$derived`, `$props`, `$effect`, etc.) or the project configuration enables `compilerOptions: { runes: true }` (SvelteKit 3 removed `svelte.config.js`; put it in the `sveltekit()` plugin options in `vite.config`. Non-Kit plain Vite projects use `svelte.config.js` or the `svelte()` plugin options — do not point a Kit 3 project at the dead config file), the component enters **Runes mode**;
   - **Never** mix Runes with Svelte 4 legacy syntax (`export let`, `$: ...` reactive statements, `$$props`, `$$restProps`) in the same component. `createEventDispatcher` is deprecated in Svelte 5, and new Lingxiao-edition components use callback props. This choice differs in nature from the compiler prohibiting `$:`.
   - When gradually migrating legacy Svelte 4 components, **complete single-component migration** is the minimum delivery unit; half-migrated mixing is prohibited.

### Rationale and typical failure consequences

Svelte 4's `$:` relies on compile-time static syntax analysis, effective only at the top level of `.svelte` files, easily losing dependency tracking through indirect function calls, with obscure semantics for object-property modification and conditional execution. Svelte 5 Runes (`$state` / `$derived`) switch to a fine-grained runtime signal graph, with cross-`.svelte.ts`-file reuse, lazy computation, and precise tracking.

Mixing the two modes or breaking `$derived` purity leads to:

- **Compile failure and semantic conflict**: writing `$:` or `export let` in a Runes-mode component directly triggers a Svelte 5 compiler error, interrupting the build or splitting the team's mental model;
- **Runtime `state_unsafe_mutation` crashes**: writing other signals during `$derived` computation may trigger runtime exceptions. An earlier syntax error in the negative example blocks execution; remove the legacy syntax separately and read the derived value, then check the runtime error;
- **Silent pollution of upstream data sources**: calling `rules.sort(...)` inside `$derived` to rewrite a `$state` array in place triggers excess dependency invalidation and may even cause render infinite loops.

### Positive example

```svelte
<script lang="ts">
  interface RuleSummary {
    readonly id: string;
    readonly title: string;
    readonly priority: number;
  }

  interface Props {
    rules: readonly RuleSummary[];
    onSelect: (ruleId: string) => void;
  }

  // Compliant: use Svelte 5 Runes throughout ($props / $state / $derived / $derived.by)
  let { rules, onSelect }: Props = $props();
  let keyword = $state('');
  let sortAsc = $state(true);

  const normalizedKeyword = $derived(keyword.trim().toLowerCase());

  // Compliant: $derived.by stays pure and side-effect-free, sorting a copy, without mutating the input
  const visibleRules = $derived.by(() => {
    const filtered = rules.filter((item) =>
      item.title.toLowerCase().includes(normalizedKeyword)
    );
    return filtered.sort((a, b) =>
      sortAsc ? a.priority - b.priority : b.priority - a.priority
    );
  });
</script>

<section>
  <label>筛选规则<input type="search" bind:value={keyword} /></label>
  <button type="button" onclick={() => (sortAsc = !sortAsc)}>
    排序：{sortAsc ? '升序' : '降序'}（共 {visibleRules.length} 条）
  </button>
  <ul>
    {#each visibleRules as rule (rule.id)}
      <li>
        <button type="button" onclick={() => onSelect(rule.id)}>{rule.title}</button>
      </li>
    {/each}
  </ul>
</section>
```

筛选规则 means “Filter rules.” 排序 shows the sort order, 升序 (ascending) or 降序 (descending), alongside the total count.

### Negative example

```svelte
<script lang="ts">
  interface MutableRule {
    id: string;
    title: string;
    priority: number;
  }

  // Violation 1: mixing legacy Svelte 4 export let with Svelte 5 $state Runes in one component
  export let rules: MutableRule[] = [];

  let keyword = $state('');
  let computeCount = $state(0);

  // Violation 2: still writing legacy $: reactive statements in a Runes-enabled component
  $: filteredLegacy = rules.filter((item) => item.title.includes(keyword));

  // Violation 3: mutating the input array in place inside $derived.by and writing to external $state (triggers state_unsafe_mutation)
  const impureRules = $derived.by(() => {
    computeCount += 1;
    return rules.sort((a, b) => a.priority - b.priority);
  });
</script>

<p>{filteredLegacy.length} / {impureRules.length} / {computeCount}</p>
```

### Exceptions and non-applicability

- **Legacy Svelte 4 components during gradual migration**: in large legacy projects upgrading from Svelte 4 to Svelte 5, during the transition stage without globally forced `compilerOptions.runes: true`, untouched old components may keep `export let` and `$:` old mode for the whole file; once a component is modified to introduce any Rune, whole-file migration must be completed at the same time.
- **Not applicable to non-Svelte 5 versions**: historical repositories staying on Svelte 4 have no Runes syntax and should be maintained per Svelte 4 official documentation with a separate upgrade plan.

### Verification and coverage boundaries

- **Current verification status (`manual-only`)**: this repository integrates `svelte-check@4.8.1` and `eslint-plugin-svelte@3.24.1` in the isolated dependency subproject `examples/svelte-kit/` (Svelte `5.61.1` + SvelteKit `3.5.2`) and accepts through `scripts/verify-examples.mjs`; the root repository's default `npm run lint` does not directly check `.svelte` files, and the whole-repository baseline still relies on manual review combined with subproject gates.
- **Downstream engineering supplements and coverage boundaries**: downstream Svelte 5 projects should enable `compilerOptions: { runes: true }` according to migration progress, run `svelte-check`, and integrate `eslint-plugin-svelte`; the compiler can block syntax mixing and the runtime may reject signal writes during derivation, but hidden side effects or in-place array sorting triggered through external utility functions are hard to identify statically, so unit tests and code review are the backstop.

## FE-SVELTE-002 · Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state {#fe-svelte-002}

**Level**: Mandatory · **Domain**: SVELTE

Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.

### Requirements

1. **Use `$effect` only when synchronizing external systems**: `$effect` runs only on the browser side (not during SSR) and **must be used only** to synchronize reactive state to external systems outside Svelte (native DOM nodes/Canvas, `ResizeObserver`/`IntersectionObserver`, timers, browser event listeners, third-party chart/editor instances, client async fetching based on parameter changes).
2. **Never use `$effect` to synchronize state expressible by `$derived`**:
   - Do not declare a redundant `$state` and update it by assignment in `$effect` from other `$state`/`$props`;
   - Business operations triggered by explicit interaction such as user clicks and input submission (such as submitting a form or saving settings) belong directly in event handlers; do not rewrite a flag state and let `$effect` indirectly listen and trigger.
   - Boundary: async request loading/result/error states are results of external-system synchronization and may be written inside `$effect` (such as `detail`/`loading`/`errorMessage` in the positive example); values synchronously derivable from existing state must still use `$derived`, and derived mirroring must not be smuggled into `$effect` on that basis.
3. **Always return a symmetric cleanup (teardown) function**: whenever an `$effect` registers event listeners, timers, observers, or third-party instances, or starts async requests, it **must `return () => { ... }`** to release the corresponding resources and abort unfinished requests. Svelte automatically calls that cleanup function before re-running `$effect` on dependency change and when the component is destroyed.
4. **Explicitly read all dependencies during synchronous execution**: `$effect` automatically tracks only Rune state read **during synchronous execution**; `$state` first read after `await` or inside `setTimeout`/event callbacks is not registered as a dependency. Async `$effect`s must synchronously capture needed dependencies at the top of the function body, and combine `AbortController` with a local `cancelled` flag in the cleanup function and commit points to prevent out-of-order write-backs (see `FE-ASYNC-001`).

### Rationale and typical failure consequences

- **Deriving state with `$effect` causes redundant scheduling and loops**: `$effect` runs in the async microtask phase after DOM updates; using it to sync state A to state B renders the old value first and then refreshes a second time, causing flicker; once multiple `$effect`s modify states each other reads, the `effect_update_depth_exceeded` infinite-loop error triggers directly.
- **Missing cleanup functions cause memory leaks and old-request overwrites**: listeners and timers without returned cleanup functions stack registrations with every dependency update; uncancelled, unguarded async requests write stale data back to the current view after the user rapidly switches the selected item.
- **Reading state after async resumption causes "dependency failure"**: a developer reads `ruleId` only after `await getToken()`, so when `ruleId` changes `$effect` does not re-run at all and the page stays on old data for a long time.

### Positive example

Below is a client on-demand-loaded detail area. Show "loading" before the first request completes; do not show "no data yet" first. In this API, a successful response always contains one matching record, and an empty object takes the contract-error branch. If the business allows no record found, set up a separate validated empty state. Return the cleanup function directly from the synchronous callback and start async work inside the callback.

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  function isRuleDetail(value: unknown, expectedId: string): value is RuleDetail {
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      'id' in value &&
      'title' in value &&
      typeof value.id === 'string' &&
      value.id === expectedId &&
      typeof value.title === 'string' &&
      value.title.trim().length > 0
    );
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let detail = $state<RuleDetail | null>(null);
  let loading = $state(true);
  let attempt = $state(0);
  let errorMessage = $state<string | null>(null);
  let containerEl = $state<HTMLElement | null>(null);
  let containerWidth = $state(0);

  // Compliant 1: derive purely with $derived, never inside $effect
  const totalCount = $derived(items.length);

  // Compliant 2: wire up the external ResizeObserver and return the matching teardown
  $effect(() => {
    if (!containerEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        containerWidth = Math.round(entry.contentRect.width);
      }
    });
    observer.observe(containerEl);

    return () => {
      observer.disconnect();
    };
  });

  // Compliant 3: read the ruleId dependency at the top of the synchronous body and return a cleanup function using AbortController + a cancelled flag
  $effect(() => {
    const targetId = ruleId;
    void attempt; // Read attempt synchronously to subscribe to it, so a retry reloads even when the target is unchanged
    const controller = new AbortController();
    let cancelled = false;
    const timer = setTimeout(() => controller.abort(), 8_000);

    detail = null;
    loading = true;
    errorMessage = null;

    (async () => {
      try {
        const res = await fetch(`/api/rules/${encodeURIComponent(targetId)}`, {
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw: unknown = await res.json();
        if (cancelled) return;
        if (!isRuleDetail(raw, targetId)) {
          throw new Error('规则详情返回结构无效或与目标编号不匹配');
        }
        detail = raw;
      } catch {
        if (cancelled) return;
        errorMessage = controller.signal.aborted ? '加载超时' : '详情加载失败';
      } finally {
        clearTimeout(timer);
        if (!cancelled) {
          loading = false;
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  });
</script>

<section bind:this={containerEl} data-width={containerWidth}>
  <p>列表总数：{totalCount}</p>
  <p role="status">{loading ? '正在加载详情' : errorMessage ?? detail?.title}</p>
  <!-- aria-disabled, not disabled: keep button focus while loading; the click handler blocks re-entry -->
  <button type="button" aria-disabled={loading} onclick={() => {
    if (!loading) attempt += 1;
  }}>重新加载</button>
</section>
```

The parser rejects malformed details or a mismatched ID. The page shows 列表总数 (total items) and 正在加载详情 (loading details). After 加载超时 (timeout) or 详情加载失败 (failed to load details), choose 重新加载 (reload).

### Negative example

```svelte
<script lang="ts">
  interface RuleDetail {
    readonly id: string;
    readonly title: string;
  }

  let { ruleId, items }: { ruleId: string; items: readonly RuleDetail[] } = $props();

  let totalCount = $state(0);
  let detail = $state<RuleDetail | null>(null);

  // Violation 1: using $effect to sync derived state that $derived could express directly
  $effect(() => {
    totalCount = items.length;
  });

  // Violation 2: missing cleanup functions make listeners and timers accumulate and leak
  $effect(() => {
    const targetId = ruleId;
    window.addEventListener('resize', () => {
      console.info('resized', targetId);
    });
    window.setInterval(() => {
      console.info('poll', targetId);
    }, 3000);
  });

  // Violation 3: reading ruleId only after an async await (the dependency is lost), with no cancellation or staleness guard
  $effect(() => {
    void (async () => {
      await Promise.resolve();
      const res = await fetch(`/api/rules/${ruleId}`);
      detail = (await res.json()) as RuleDetail;
    })();
  });
</script>

<p>{totalCount} / {detail?.title}</p>
```

### Exceptions and non-applicability

- **Pre-DOM-commit measurement scenarios (`$effect.pre`)**: when scroll offset or element height must be read before DOM updates (for example, a message stream auto-keeping bottom anchoring), `$effect.pre` may be used, but the constraints against derived state and for symmetric cleanup still apply.
- **Server rendering phase**: `$effect` runs only in the browser and is skipped entirely during SSR; data needed for initial HTML must be prepared through the server loading layer (such as SvelteKit `load`) and cannot rely on `$effect` as a remedy.

### Verification and coverage boundaries

- After mounting, switch targets twice, waiting for that round's Effect to finish before each switch. Trigger one external event and check only the current instance responds once, and zero times after unmount. Move the target read into an event callback and compare; target changes themselves then no longer trigger that Effect to re-run. Additionally verify keyboard retry after request failure, button focus retained during loading, and no residual error after success.
- **Current verification status (`manual-only`)**: this repository verifies `$effect` external event listening and cleanup return functions in the isolated dependency subproject `examples/svelte-kit/` (Svelte `5.61.1` + SvelteKit `3.5.2`) through `svelte-check`, `eslint-plugin-svelte`, and Chromium testing; the whole-repository baseline still centers on manual code review and behavior-test acceptance.
- **Downstream project supplements and coverage boundaries**: downstream Svelte 5 projects should combine component tests with real-browser Playwright tests to verify stale-request blocking on rapid dependency switching, no duplicate listener registration, and cleanup execution after component unmount; static rules have difficulty comprehensively identifying indirect derived assignment and async dependency blind spots, so manual review is required.

## FE-SVELTE-003 · Preserve Svelte rows with keyed each and scope resets with key blocks {#fe-svelte-003}

**Level**: Recommended · **Domain**: SVELTE

Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state.

### Requirements

For collections with local editing or focus, use a keyed `{#each}`. When refresh creates new objects, prefer strings or numbers stable across refreshes. For a single area that truly needs a fresh instance initialized, use `{#key}` to scope the recreation.

Switching attachment preview should not clear the whole document. If the previewer itself allows editing, save or confirm per the leave policy first, then update the selected identifier.

### Rationale and typical failure consequences

An unkeyed loop updates by position; after deleting the first item, its local note may be left with the second item. Conversely, wrapping the whole list in the current preview ID destroys all row instances on every switch.

### Positive example

Attachment notes belong to row instances. The previewer recreates only when the attachment changes and releases the object URL it created on destruction.

```svelte
{#each files as file (file.id)}
  <AttachmentNote {file} />
{/each}

{#if selected}
  {#key selected.id}
    <Preview file={selected} />
  {/key}
{/if}
```

### Negative example

```svelte
{#key selected?.id}
  {#each files as file}
    <AttachmentNote {file} />
  {/each}
{/key}
```

### Exceptions and non-applicability

Repeated placeholder elements without local state may use an unkeyed loop. When the previewer can correctly update from new props and clean up old resources, reuse the instance directly.

### Verification and coverage boundaries

Edit A's note, reorder, then replace it with a new object with the same ID, then switch preview from A to B. Check the note still belongs to A, the row did not remount, and the old previewer released once. If only the attachment name changes, the previewer should not be recreated. Record instances and resources in the actual component. The Svelte subproject statically checks missing `each` keys with `svelte/require-each-key`, with positive/negative fixtures under `fixtures/lint/`.

## FE-SVELTE-004 · Opt into Svelte bindings only for shared editable values {#fe-svelte-004}

**Level**: Recommended · **Domain**: SVELTE

Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks.

### Requirements

In Runes components, mark fields the parent truly needs kept in sync as `$bindable`. The parent connects the editable draft value with `bind:`. Actions such as cancel, apply, or send go to the owner through callbacks, avoiding the child directly rewriting the business object saved by the parent.

### Rationale and typical failure consequences

A child binding an ordinary object property to an input looks like merely editing a local form, but may change the shared reactive proxy. After closing the dialog the list has already changed and cannot be restored from the original record.

### Positive example

The parent passes `<NameField bind:value={draftName} oncancel={restoreSavedName} />` (the parent's `draftName` must be declared with `$state` for the binding to write back), and `restoreSavedName` only reassigns the saved name to the draft.

```svelte
<script lang="ts">
  type Props = { value: string; oncancel: () => void };
  let { value = $bindable(), oncancel }: Props = $props();
</script>

<label>收货人<input bind:value /></label>
<button type="button" onclick={oncancel}>取消修改</button>
```

收货人 labels the recipient field. 取消修改 means “Cancel changes.”

### Negative example

```svelte
<script lang="ts">
  let { saved }: { saved: { name: string } } = $props();
</script>

<label>收货人<input bind:value={saved.name} /></label>
```

收货人 means “Recipient.”

### Exceptions and non-applicability

The code examples target Svelte 5 Runes. If the parent must validate whether to accept each new value, ordinary props with callbacks suffice. Shared editing models should also declare which fields are modified by whom.

### Verification and coverage boundaries

Render the list and edit box simultaneously. After typing a new name, assert the parent draft changed while the original name and list did not move. After cancelling, the box restores with zero save requests. Edit another record; the previous one is unaffected. Compiling without warnings does not prove cancellation works.

## FE-SVELTE-005 · Use $state.raw for measured bulk reads with replacement updates {#fe-svelte-005}

**Level**: Reference · **Domain**: SVELTE

Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes.

### Requirements

When measurement confirms proxy overhead for large batches of read-only records is significant, you may put the whole snapshot in `$state.raw`. Replace the snapshot with a new array, and manage frequently edited data such as selection and drafts separately. Use read-only types externally to make the snapshot boundary explicit, avoiding treating in-place modification as a refresh signal.

### Rationale and typical failure consequences

Executing `push` on a raw container of ordinary data may already change the underlying array, while counts depending on it receive no reassignment notification. Other updates accidentally changing the UI mask this problem.

### Positive example

```svelte
<script lang="ts">
  type Item = { readonly id: string };
  let rows = $state.raw<readonly Item[]>([]);
  const count = $derived(rows.length);

  export function replaceBatch(next: readonly Item[]) {
    rows = [...next];
  }
</script>

<p>共 {count} 行</p>
```

共 … 行 gives the total row count.

`export function replaceBatch` is a component instance method, not a module export: the parent obtains the instance with `bind:this` and then calls it, as in `let board: BatchBoard; <BatchBoard bind:this={board} />` followed by `board.replaceBatch(next)` (annotate the instance variable with the component type; do not leave it untyped under strict TS). When parent imperative calls are not needed, prefer passing new batches through callbacks/props, avoiding introducing an unexplained export mechanism.

### Negative example

```svelte
<script lang="ts">
  let rows = $state.raw<string[]>([]);
  const count = $derived(rows.length);
</script>

<button type="button" onclick={() => rows.push('A')}>增加一行</button>
<p>共 {count} 行</p>
```

增加一行 means “Add a row.” 共 … 行 gives the row count.

### Exceptions and non-applicability

Existing reactive objects placed in a raw array may still trigger updates independently. The example assumes elements are immutable ordinary records; shallow copying does not isolate mutable nested fields. When frequent cell-by-cell editing is needed, prefer designing update paths per row.

### Verification and coverage boundaries

Pass in 3 rows, 1 row, and an empty array separately, waiting for each DOM update and checking counts are 3, 1, 0 in turn. Click the negative example once and confirm the underlying length and displayed number disagree. Then compare parsing, first display, and replacement cost at production data scale to decide whether to keep the optimization.

# Chapter 11 · Next.js, Nuxt, SvelteKit, and Server-Side Rendering

## FE-SSR-001 · Isolate per-request server state from module globals and check the browser-bound data boundary {#fe-ssr-001}

**Level**: Mandatory · **Domain**: SSR

Never store per-request or per-user mutable state in shared server module globals, and intersect authorized fields with client-needed fields before anything is sent to the browser.

### Requirements

1. **Never store request-level or user-level mutable state at server module top level**:
   - In a Node.js process or an edge runtime reusing Isolates (Edge Worker), ES module top-level variables are shared between multiple concurrent HTTP requests handled by the same instance;
   - **Never** write the current logged-in user, session Token, request headers, tenant ID, form context, or a shared singleton Store into module-level `let` variables or global objects;
   - Any state that varies by request or user **must** be passed through a per-request isolated instance (factory function, meta-framework request-level `load`/context, or controlled `AsyncLocalStorage`, usable only when the runtime supports `node:async_hooks`; edge runtimes may not support it, so confirm first), and released automatically with the scope when the request ends.
2. **Check all data handed to the browser**. List separately the context the server needs to execute queries, the fields the current user is entitled to see, and the fields the client actually needs. Take the intersection of the latter two before assembling view data. The check scope includes initial HTML, serialized initial state, and data fetched during same-site navigation. Front-end trimming cannot substitute for server authorization.

Deterministic agreement between the first screen and first hydration is covered by `FE-SSR-008` and tested separately from this rule: correct isolation does not imply a deterministic first frame, and a deterministic first frame does not imply no cross-user leakage.

### Rationale and typical failure consequences

- **Server cross-user data leakage (P0 security incident)**: request A writes user A's profile into module-level `currentUser` and then enters an `await fetch(...)` async wait; at that moment concurrent request B rewrites `currentUser` to user B; after request A resumes rendering, the page renders user B's name, orders, or even private credentials directly into user A's HTML response.
- **Hidden fields delivered with the data**. The page draws only the display name, but if the whole internal record is passed to the client, the browser can still read unrendered fields. Comparing only visible text misses this leakage.

### Positive example

```ts
export interface RequestSession {
  readonly requestId: string;
  readonly userId: string;
  readonly locale: string;
  readonly timeZone: string;
}

export interface RequestScopedStore {
  readonly session: RequestSession;
  readonly notices: readonly string[];
  addNotice: (message: string) => void;
}

// Compliant: create an independent state container per request via a factory function; never use a module-level shared mutable singleton
export function createRequestScopedStore(session: RequestSession): RequestScopedStore {
  const notices: string[] = [];
  return {
    session,
    notices,
    addNotice(message: string): void {
      notices.push(message);
    }
  };
}
```

### Negative example

```ts
// Violation: mutable per-user/per-request state at the top level of a server module: concurrent requests inevitably serve one user another's data
let activeSessionUser: { id: string; email: string } | null = null;

export async function renderProfileUnsafe(
  userId: string,
  loadUser: (id: string) => Promise<{ id: string; email: string }>
): Promise<string> {
  activeSessionUser = await loadUser(userId);
  // If further async steps follow here, concurrent request B overwrites activeSessionUser
  await Promise.resolve();
  return `<p>当前用户：${activeSessionUser.email}</p>`;
}
```

当前用户 means “Current user.”

### Exceptions and non-applicability

- **Public read-only constants without user state and controlled connection pools**: read-only configuration tables identical across requests and immutable, compiled static metadata, or thread/request-safe database connection pool objects may be kept at module top level.
- **Pure client-rendered (CSR) pages**: pure browser single-page applications with SSR explicitly off involve no server concurrent-request sharing, but if later upgraded to SSR, module-global mutable user state must still be refactored away.

### Verification and coverage boundaries

- **Two-identity comparison**. Prepare two isolated sessions A and B, each with a unique visible marker and a server-only fictitious internal marker. Visit separately first as a control, then interleave two reads on the same service instance, confirming they truly overlap. Each response should contain its own visible marker, and neither the other's marker nor any internal marker. Then walk through same-site navigation and back, checking data payloads, page content, and key operations. Samples verified with demo identities alone cannot prove business authorization or upstream cache isolation.
- **Current verification status (`manual-only`)**: this repository runs concurrent multi-identity SSR HTML isolation acceptance through `scripts/verify-examples.mjs` in three isolated SSR samples (`examples/react-next/`, `examples/vue-nuxt/`, `examples/svelte-kit/`); because hidden cross-module state sharing cannot be automatically determined by root-repository general static lint, whole-repository baseline coverage stays `manual-only`, supplemented by concurrency integration tests.
- **Downstream engineering supplements and coverage boundaries**: downstream SSR projects should concurrently send SSR requests with multiple sets of different-identity Cookies/Tokens in integration tests, asserting HTML outputs are mutually isolated; static linters cannot find hidden cross-request shared memory, so concurrency tests are the backstop.

## FE-SSR-002 · Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes {#fe-ssr-002}

**Level**: Mandatory · **Domain**: SSR

In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.

### Requirements

1. **Strictly distinguish App Router and Pages Router applicability**: this rule **applies only to Next.js App Router (`app/` directory)**; Next.js Pages Router (`pages/` directory) has no React Server Components or `'use client'` directive boundary, and this rule must not be mechanically applied to Pages Router.
2. **Keep Server Components by default and push `'use client'` down to the smallest interactive leaves**:
   - `layout.tsx`, `page.tsx`, and presentational components in App Router that do not depend on browser state/event listeners **must** default to Server Components, without delivering the component's own logic and pure server dependencies to the browser;
   - Only when a component truly needs client capabilities, declare `'use client'` on the first line of the minimal-granularity interactive leaf component file; triggers include but are not limited to `useState`/`useEffect`/`useRef`, Context consumption, event handlers, browser-only APIs, client-only third-party libraries, and client hooks such as `useSearchParams`; this list is not exhaustive;
   - **Do not** casually mark `'use client'` at the top of the root `layout.tsx` or a whole-page `page.tsx`, pulling the whole static render tree together with data-formatting libraries into the client bundle.
3. **Compose through slots rather than reverse-importing server components in client modules**:
   - A Client Component **must not** directly `import` a Server Component module (that import forces the imported module into the client graph or fails the build when it depends on server APIs);
   - When an interactive shell (such as a sidebar collapser, dialog, or Context Provider) needs to wrap server content, it must be assembled and passed in by the outer Server Component through `children` or named ReactNode props.
4. **Strictly guard Server -> Client cross-network-boundary Props and server-only modules**:
   - Props passed to a Client Component **must be serializable** (following the React Flight serialization boundary; do not pass class instances with methods, database connections, or closure callbacks); allowed exceptions: `children`/ReactNode slots (assembled and passed in by the server, not ordinary prop serialization) and Server Actions; whether types such as `Date`/`Map`/`Set` may be passed is checked against the official React Flight serializable list, not judged by JSON intuition;
   - Before passing a business entity across the boundary, **project to the minimal fields (DTO trimming) first**; never pass a complete database record (including `passwordHash`, internal `apiSecret`, risk-control flags, or non-public audit fields) wholesale to a Client Component;
   - Data modules accessing environment-variable secrets, databases, or internal authentication (such as `rules-repo`) should explicitly import `import 'server-only'` at the top, blocking accidental client-module imports at build time; do not put `server-only` in a page component as a token gesture.

### Rationale and typical failure consequences

In Next.js App Router, `'use client'` defines a **network and bundling module boundary**: once `'use client'` is declared at a high-level layout or whole-page top, that file and all child components and dependency libraries in its static `import` subtree are bundled, downloaded, and hydrated in the browser (server subtrees passed in through `children` slots are not included), causing client JS size to swell sharply and TBT/INP metrics to deteriorate.

More serious is the security risk: all props a Server Component passes to a Client Component are serialized into the page HTML / RSC Payload and delivered to the browser in plaintext. Even if the Client Component's JSX renders only `user.displayName`, as long as the parent passes the whole `dbUser` object down as a prop, the sensitive fields it carries are fully exposed in the network response source, constituting a serious information-leakage defect (related to `FE-SEC-002`).

### Positive example

```tsx
// app/rules/page.tsx — Server Component (no 'use client')
import { RuleFilterBar } from './rule-filter-bar';
import { getRuleRecordsFromDb } from '@/server/rules-repo';

export interface PublicRuleCardDto {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

export default async function RulesPage() {
  const rawRecords = await getRuleRecordsFromDb();

  // Compliant 1: apply a minimal DTO projection before crossing the boundary, stripping internal audit fields and non-serializable instances
  const publicRules: readonly PublicRuleCardDto[] = rawRecords.map((record) => ({
    id: record.id,
    title: record.title,
    level: record.level
  }));

  return (
    <main>
      <h1>规则目录</h1>
      {/* Compliant 2: make only the interactive leaf a Client Component, keeping the server-rendered static explanation via the children slot */}
      <RuleFilterBar initialRules={publicRules}>
        <p>共收录 {publicRules.length} 条公开正式规则（本段仅在服务端渲染）。</p>
      </RuleFilterBar>
    </main>
  );
}
```

The levels are 强制 (mandatory), 推荐 (recommended), and 参考 (reference). 规则目录 means “Rule catalog.” The paragraph gives the total number of public rules and says that only the server renders this paragraph.

```tsx
// app/rules/rule-filter-bar.tsx — minimal interactive-leaf Client Component
'use client';

import { useState, type ReactNode } from 'react';
import type { PublicRuleCardDto } from './page';

interface RuleFilterBarProps {
  readonly initialRules: readonly PublicRuleCardDto[];
  readonly children: ReactNode;
}

export function RuleFilterBar({ initialRules, children }: RuleFilterBarProps) {
  const [keyword, setKeyword] = useState('');
  const matched = initialRules.filter((item) =>
    item.title.toLowerCase().includes(keyword.trim().toLowerCase())
  );

  return (
    <section>
      <input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        aria-label="筛选规则"
      />
      {children}
      <ul>
        {matched.map((item) => (
          <li key={item.id}>
            {item.id} - {item.title}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

筛选规则 gives the search field the accessible name “Filter rules.”

### Negative example

```tsx
// Violation 1: blindly declaring 'use client' at the top of the whole page, giving up Server Components and dragging server-only dependencies into the client bundle
'use client';

import { useEffect, useState } from 'react';

export function BadWholePageClient() {
  const [rules, setRules] = useState<Array<{ id: string; title: string }>>([]);
  useEffect(() => {
    fetch('/api/rules')
      .then((res) => res.json())
      .then(setRules);
  }, []);
  return <pre>{JSON.stringify(rules)}</pre>;
}
```

```tsx
// Violation 2 (Server Component): passing a full database entity and non-serializable callbacks across the boundary
import { UserBadgeClient } from './user-badge-client';

interface DbUserRecord {
  id: string;
  displayName: string;
  passwordHash: string;
  internalAuditNote: string;
  formatAudit: () => string;
}

export function BadServerBoundary({ dbUser }: { dbUser: DbUserRecord }) {
  // passwordHash and internalAuditNote are serialized as plain text into the RSC payload, and the formatAudit function triggers a serialization error
  return <UserBadgeClient user={dbUser} onAudit={dbUser.formatAudit} />;
}
```

### Exceptions and non-applicability

- **Next.js Pages Router not applicable**: traditional Pages Router pages in the `pages/` directory have no React Server Components boundary or `'use client'` directive; their data isolation should be ensured by returning minimum serialized objects from `getServerSideProps`.
- **Global Client Context Provider**: a client state Provider wrapping the whole application must declare `'use client'`, but must receive the subtree passed in by the outer Server Layout through a `children` slot, avoiding turning downstream pages into client components.

### Verification and coverage boundaries

- **Current verification status (`manual-only`)**: this repository verifies Server/Client Component boundaries and initial SSR HTML in the isolated sample `examples/react-next/` (Next.js `16.5.2` + React `19.3.1` App Router) through `typecheck`, unit tests, production build, and `scripts/verify-examples.mjs`; at the whole-repository rule level, manual code review and build/payload verification remain the basis.
- **Downstream engineering supplements and coverage boundaries**: downstream Next.js 16 App Router projects should enable the `server-only` package to intercept accidental imports at build time, monitor First Load JS size regressions per route in CI, and directly inspect HTML and RSC Payload in the browser Network panel during integration and security review, confirming zero sensitive-field leakage; static type checking itself will not stop passing "legally existing but sensitive internal fields" to a Client Component, so explicit DTO types and manual review are the gate.

## FE-SSR-003 · Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads {#fe-ssr-003}

**Level**: Mandatory · **Domain**: SSR

Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later.

### Requirements

When fetching initial data in `setup` on a Nuxt 4 universal rendering page, use `useFetch` or `useAsyncData` to hand the result to the hydration phase for reuse. Do not call `$fetch` bare at a top level that runs on both server and client. Request handlers should only read data and return meaningful, serializable values. No matching record may return an empty list; avoid using `undefined` to mean loading succeeded.

- **Key independently retained results separately.** Server and hydration ends use the same deterministic key for the same target. Details, comparison columns, and paginated results that need simultaneous retention or separate reuse must have keys distinguishing all public parameters affecting the result, such as ID, language, and page number. When the `useFetch` automatic key already satisfies this, there is no need to declare it again. Never build keys from timestamps, random numbers, or credentials.
- **A single list keeping only the current result may use a fixed key.** Watch every parameter affecting the result and refresh with the latest values on change. Check whether the target version's built-in `watch` meets refresh and cancellation requirements, or call the existing instance's `refresh()` at a unified parameter-change entry. Reuse cache only on first load when the payload matches the current query. Confirm parameter changes, manual refresh, and retry execute the latest query. Choose one parameter-refresh entry. During loading, failure, or out-of-order responses, old results must not be treated as current results.
- **Same key means willingness to share state.** `data`, `error`, `status`, and the like are shared. Same-key calls must unify the handler and result-affecting options (such as `deep`, `transform`, `pick`, `getCachedData`, `default`); whether options such as `middleware` and `serialize` participate in same-key consistency checks varies by version and must be checked against the documentation for the version used, not assumed from a list. Different `watch` or `immediate` cannot isolate data.
- **Keep necessary public data.** The server validates permissions first, then trims the legitimate response with the handler, `pick`, or `transform`. Browser-side `useRequestHeaders()` returns an empty object. If the query depends on a public display identifier derived from request headers, pass the cleaned value with per-request isolated `useState()`. Never deliver raw request headers, Cookies, or private tokens.
- **Distinguish initiating writes from refreshing reads.** User submissions go through the existing write service or `$fetch`. Refresh may call the previously created `refresh` or `execute`; do not create composable instances that depend on component initialization context inside click callbacks.

### Rationale and typical failure consequences

Bare `$fetch` does not hand its result to the hydration phase, so the browser may request again. If the two data copies differ, users see flash on first paint. More insidious is details A and B sharing a static key without declaring refresh conditions. Then the address has changed to B, but the favorite button may still point at A.

### Positive example

**The following two fragments use the `useAsyncData` signature from Nuxt 4.2.0 onward**, where the handler's second parameter provides `signal` and options support `timeout`. This repository pins 4.7.1. Both server and browser must support `AbortSignal.timeout`; otherwise the request layer sets timed abort and cleans up at the end. 8 seconds is an example choice.

Nuxt 4.0 and 4.1 projects may use a single-parameter handler, handing reads to a request layer supporting timeout and cancellation, cancelling old requests and discarding late results when the target changes. Or check the version's `useFetch` and adopt it. 4.1.3 `useFetch` already has its own timeout control, while same-version `useAsyncData` passes only `nuxtApp`. Do not add a default empty object to the second parameter to mask missing cancellation and timeout guarantees.

Details are keyed by public ID. The key changes with the route, so no extra `watch` on the ID is needed. Show the detail only when the returned ID matches the current target.

```vue
<script setup lang="ts">
import { computed } from 'vue';

const route = useRoute();
const ruleId = computed(() => {
  const id = route.params.id;
  return typeof id === 'string' && /^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/.test(id) ? id : '';
});

const {
  data: rule,
  status,
  error,
  refresh
} = await useAsyncData(
  () => `rule-detail-${ruleId.value}`,
  async (_app, { signal }) => {
    const id = ruleId.value;
    if (!id) throw new Error('编号无效');
    const raw: unknown = await $fetch(`/api/rules/${id}`, { signal, retry: 0 });
    if (
      typeof raw !== 'object' ||
      raw === null ||
      Array.isArray(raw) ||
      !('id' in raw) ||
      raw.id !== id ||
      !('title' in raw) ||
      typeof raw.title !== 'string' ||
      !raw.title.trim() ||
      !('summary' in raw) ||
      typeof raw.summary !== 'string'
    ) {
      throw new Error('详情与目标不匹配或字段无效');
    }
    return { id, title: raw.title, summary: raw.summary };
  },
  { timeout: 8_000 }
);
</script>

<template>
  <article>
    <p v-if="!ruleId" role="alert">编号无效，请返回规则目录。</p>
    <p v-else-if="status === 'pending'" role="status">正在加载规则…</p>
    <p v-else-if="error || !rule || rule.id !== ruleId" role="alert">详情加载失败，请重试。</p>
    <template v-else>
      <h1>{{ rule.id }} · {{ rule.title }}</h1>
      <p>{{ rule.summary }}</p>
    </template>
    <button v-if="ruleId" type="button" :disabled="status === 'pending'" @click="refresh()">
      {{ error ? '重试' : '刷新' }}
    </button>
  </article>
</template>
```

The checks reject an invalid ID, mismatched details, or invalid fields. The UI says “Invalid ID. Return to the rule catalog,” “Loading rule…,” or “Couldn’t load details. Try again.” The button switches between 重试 (retry) and 刷新 (refresh).

If the page also supports favoriting, call the project's existing write method in the click callback, sending the request through `$fetch` and distinguishing business success, failure, and unknown results per `FE-API-002`. Detail refresh only handles reading and cannot replay write operations.

The example below keeps only one current list and continues using the API from Nuxt 4.2.0 onward. 4.2.0 by default allows watch refresh to read the same-key prerendered payload, possibly returning the old result and success directly. 4.7.1 by default reads the static payload outside hydration only for first load. The example explicitly constrains both versions to reuse only the first payload matching parameters, keeping SSR hydration reuse. `page` and `filter` are reactive refs, and `readPage` is a project read function that passes the cancellation signal and validates the response (excerpt below; declarations and imports of `page`/`filter`/`readPage`/`watch`/`computed` are omitted and it cannot compile standalone). In Nuxt 4.7.1, `useAsyncData` catches read or transform failures in its execution chain, writes the error to the instance's `error`, and sets `status` to `error`; the Promise returned by `refresh()` then fulfills. When failure needs sensing, read the `error` state instead of adding a rejection handler to that Promise. Each read takes the values at that time. Use one Vue watcher to call the existing instance's `refresh()` on parameter change; a new read can cancel the in-flight old read. User-initiated refresh and failure retry also call this method. `visiblePage` provides the view only successful results matching the current query.

```ts
type CatalogPage = Awaited<ReturnType<typeof readPage>>;

const { data, status, error, refresh } = await useAsyncData(
  'catalog:current',
  (_app, { signal }) => readPage(page.value, filter.value, signal),
  {
    timeout: 8_000,
    dedupe: 'cancel',
    getCachedData(key, nuxtApp, { cause }): CatalogPage | undefined {
      if (cause !== 'initial') return undefined;
      const entries = nuxtApp.isHydrating ? nuxtApp.payload.data : nuxtApp.static.data;
      // This reuses the app's already validated and serialized readPage result; a reused payload must already have passed contract validation (FE-API-001);
      // an unvalidated external payload must be structurally re-validated here before returning — checking page/filter alone is not enough to reuse it.
      const cached = entries[key] as CatalogPage | undefined;
      if (cached?.page === page.value && cached.filter === filter.value) return cached;
      return undefined;
    }
  }
);
watch([page, filter], () => refresh());

const visiblePage = computed(() => {
  const result = data.value;
  return status.value === 'success' &&
    result &&
    result.page === page.value &&
    result.filter === filter.value
    ? result
    : null;
});
```

### Negative example

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// Violation 1: a bare $fetch call at the top level of a universal-rendering setup — once on the server and again during browser hydration (double fetching)
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// Violation 2: when the same component is reused, the key never changes and nothing watches or refreshes, so after routing to B it may still show A's related items.
const { data: related } = await useAsyncData('related-rules', () =>
  $fetch(`/api/rules/${String(route.params.id)}/related`)
);

const submitting = ref(false);

// Violation 3: mistakenly calling the useFetch composable in a client click handler instead of using $fetch directly
async function handleSubmitBad(): Promise<void> {
  submitting.value = true;
  await useFetch(`/api/rules/${rule.id}/bookmark`, { method: 'POST' });
  submitting.value = false;
}
</script>

<template>
  <section>
    <h1>{{ rule.title }}</h1>
    <p>{{ related }}</p>
    <button type="button" :disabled="submitting" @click="handleSubmitBad">收藏</button>
  </section>
</template>
```

收藏 means “Add to favorites.”

Two comparison columns need independently retained results, yet read the same mutable selection with the same key. When the right column switches to B and refreshes, the A originally shown in the left column is also overwritten by B. It goes wrong even with consistent handlers. Key the two columns separately by their own targets.

```ts
const left = await useAsyncData('compare', readSelected);
const right = await useAsyncData('compare', readSelected);
selectedId.value = 'B';
await right.refresh();
// left.data and right.data share state and can no longer display A and B independently.
```

### Exceptions and non-applicability

- **Client events and pure server Nitro routes use `$fetch`**: click submissions, search-debounce button triggers, or service-to-service calls inside `server/api/` are standard `$fetch` scenarios, not constrained by "must use `useFetch`".
- **Secondary client data not needed for the initial render**: content that does not need to be in the initial SSR HTML may use `useFetch(..., { server: false, lazy: true })` to defer to client loading, shortening server TTFB.
- **Pure SPA mode (`ssr: false`)**: with SSR off, initial Payload reuse is not involved. When using shared state, still distinguish independent targets from a single current result. A fixed key with watch refresh may be used for a single list. If the runtime provides caching, still limit first reuse by the current query and ensure later refreshes execute reads.

### Verification and coverage boundaries

- `tests/unit/doc-examples.test.ts` extracts the detail handler, reproduces single-parameter call failure and two-parameter signal forwarding, checks version notes and key strategy, and actually runs the fixed-key positive example's cache callback. Old-version behavior is reproduced from the corresponding source.
- `scripts/verify-examples.mjs` tests in the Vue 3.5.47 and Nuxt 4.7.1 sample that `useFetch` initial hydration has zero duplicate requests, request-header perspectives are consistent, and retry after response-header and body-read timeouts. The sample does not cover all business key combinations.
- Downstream, open independent targets side by side, refresh one, and confirm the other is not overwritten. For a single list, change page number and filter conditions separately, then let the old response arrive late, confirming only the current result shows. Combine network request counting to hunt duplicate reads inside wrappers.

## FE-SSR-004 · Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context {#fe-ssr-004}

**Level**: Mandatory · **Domain**: SSR

Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions and share reactive tree state via Svelte Context without stale initial-prop capture.

### Requirements

**Shared server modules must not store user or request state.** Module-level `let`, `writable`, or `$state` may be shared between requests reusing the same process or runtime instance. Whether written from hooks, load functions, or SSR components, the next request must not read the current person's session, filter conditions, or private query results.

1. **Read per request.** Keep database, private-service, and `locals` identity reads on the server: call authorized services in `load` in `+page.server.ts`/`+layout.server.ts`, return only the serializable fields the page needs, and never write global state. Server endpoints isolate requests the same way.
2. **Share per component tree.** With shallow hierarchies, pass page data directly. When writable state needs sharing across multiple layers, create an instance for the current render tree during synchronous component initialization, inject it with `setContext`, and have descendants read it with `getContext`. Components may be reused in same-route navigation; pass getters such as `() => data.viewer` to containers so reads follow current page data.
3. **Decide which state is worth keeping.** Shareable filters, sorting, and pagination go in the URL. If a short-term draft needs restoring after back navigation, first check sensitivity and user boundaries before deciding where it lives; never default it into module-level variables. This example keeps only temporary filters within the current data batch, reusing page initial values after receiving a new data object.

Import-path aliases (SvelteKit 3 removing the default `$lib`, `#lib/*` mapping, and file extensions) are toolchain configuration, covered by `FE-ENG-003`.

### Rationale and typical failure consequences

In single-person self-testing on a development machine, a developer writes `export const sessionState = $state({ user: null })` in `src/lib/session.svelte.ts` and writes `sessionState.user = data.user` in `+layout.svelte`; single-person access looks fine. But deployed to Node.js or a production environment reusing runtime instances, concurrent requests read and write the same `sessionState` object at once:

- **Severe unauthorized access and privacy leakage**: user A's page, during server streaming rendering or an `await` gap, has `sessionState.user` rewritten by user B, so user A receives HTML containing user B's account information and private data;
- **Stale state on same-route reuse**: reading `data.viewer` and `data.initialKeyword` once at the top level of `+page.svelte` into ordinary class fields means that when the user navigates from `/rules?q=a` to `/rules?q=b` or switches viewer identity, the reused component stays on the old snapshot and triggers the `state_referenced_locally` compile hint;
- **Component unit-test and hydration disorder**: global module state lingers between requests and tests, causing test-order sensitivity, flash on first paint, and hydration anomalies.

### Positive example

The following three code fragments use explicit relative paths and pass `svelte-check` (zero warnings) and `vite build` directly in a minimal project pinned to `@sveltejs/kit@3.5.2` + `svelte@5.61.1` (with the `App.Locals` declaration in `src/app.d.ts` and an illustrative server query module `src/lib/server/rules-service.ts`). Import-alias configuration is covered by `FE-ENG-003`.

```ts
// src/routes/rules/+page.server.ts — server-only load, isolated per request via event.locals with DTO projection
import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { listVisibleRules } from '../../lib/server/rules-service';

export const load: PageServerLoad = async ({ locals, url }) => {
  // Fail explicitly on authentication failure: never silently fall back to a default tenant such as 'public' when the session is empty, masking the auth failure.
  // Only when the business explicitly allows an anonymous public tenant, write an explicit anonymous branch here and document why.
  if (!locals.session) {
    error(401, '未登录或会话已失效');
  }
  const keyword = url.searchParams.get('q')?.trim() ?? '';
  const rules = await listVisibleRules({
    tenantId: locals.session.tenantId,
    keyword
  });

  return {
    viewer: { id: locals.session.userId, displayName: locals.session.displayName },
    initialKeyword: keyword,
    rules: rules.map((item) => ({
      id: item.id,
      title: item.title,
      level: item.level
    }))
  };
};
```

The 401 error says “You’re signed out or your session has expired.”

```ts
// src/lib/rule-workspace-context.svelte.ts — Context container factory instantiated per render (zero module-level mutable state; getters respond to route reuse)
import { getContext, setContext } from 'svelte';

export interface ViewerSummary {
  readonly id: string;
  readonly displayName: string;
}

export class RuleWorkspaceState {
  private readonly getInitialKeyword: () => string;
  private readonly getViewer: () => ViewerSummary;
  private readonly getPage: () => object;
  // Keyed to this page data's identity and replaced wholesale only; the page object is never wrapped in a deep proxy.
  private draftOverride = $state.raw<{ readonly page: object; readonly value: string } | null>(
    null
  );

  public constructor(
    getInitialKeyword: () => string,
    getViewer: () => ViewerSummary,
    getPage: () => object
  ) {
    this.getPage = getPage;
    this.getInitialKeyword = getInitialKeyword;
    this.getViewer = getViewer;
  }

  public get viewer(): ViewerSummary {
    return this.getViewer();
  }

  public get keyword(): string {
    const base = this.getInitialKeyword();
    return this.draftOverride !== null && this.draftOverride.page === this.getPage()
      ? this.draftOverride.value
      : base;
  }

  public set keyword(value: string) {
    this.draftOverride = { page: this.getPage(), value };
  }

  public resetDraft(): void {
    this.draftOverride = null;
  }
}

const WORKSPACE_CTX_KEY = Symbol('rule-workspace-state');

export function createRuleWorkspaceContext(
  getInitialKeyword: () => string,
  getViewer: () => ViewerSummary,
  getPage: () => object
): RuleWorkspaceState {
  const instance = new RuleWorkspaceState(getInitialKeyword, getViewer, getPage);
  setContext(WORKSPACE_CTX_KEY, instance);
  return instance;
}

export function useRuleWorkspaceContext(): RuleWorkspaceState {
  const instance = getContext<RuleWorkspaceState | undefined>(WORKSPACE_CTX_KEY);
  if (!instance) {
    throw new Error('useRuleWorkspaceContext must be called inside a mounted workspace layout');
  }
  return instance;
}
```

```svelte
<!-- src/routes/rules/+page.svelte — inject the request-isolated Context via a getter during initialization, avoiding state_referenced_locally -->
<script lang="ts">
  import { createRuleWorkspaceContext } from '../../lib/rule-workspace-context.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  // Compliant: each SSR request and client mount creates its own Context instance; getters stay live across same-route data updates
  const workspace = createRuleWorkspaceContext(
    () => data.initialKeyword,
    () => data.viewer,
    () => data
  );

  const visibleRules = $derived(
    data.rules.filter((rule) =>
      rule.title.toLowerCase().includes(workspace.keyword.trim().toLowerCase())
    )
  );
</script>

<section>
  <p>当前用户：{workspace.viewer.displayName}</p>
  <label>在已载入结果中筛选<input type="search" bind:value={workspace.keyword} /></label>
  <button type="button" onclick={() => workspace.resetDraft()}>恢复路由默认筛选</button>
  <p>匹配结果：{visibleRules.length} 条</p>
</section>
```

The page identifies the 当前用户 (current user). Users can filter the loaded results, restore the route’s default filters, and see the 匹配结果 (match count).

### Negative example

```ts
// src/lib/unsafe-session.svelte.ts
// Violation 1: exporting mutable $state at module top level to hold the current user, shared by all concurrent requests on the SvelteKit server
export const unsafeCurrentUser = $state<{ id: string; email: string }>({
  id: '',
  email: ''
});
```

```ts
// src/routes/rules/+page.ts
import { unsafeCurrentUser } from '../../lib/unsafe-session.svelte';

// Violation 2: writing to a module-level shared mutable object in a universal load function inevitably leaks data across users under high concurrency
export async function load({ fetch }: { fetch: typeof globalThis.fetch }) {
  const res = await fetch('/api/me');
  // Violation 3 (incidental): asserting with `as` without validating the response, violating FE-API-001; this counterexample's focus is module-level shared state
  const me = (await res.json()) as { id: string; email: string };
  unsafeCurrentUser.id = me.id;
  unsafeCurrentUser.email = me.email;
  return {};
}
```

### Exceptions and non-applicability

- **Zero-exemption boundary**: storing user state or request state in shared module variables inside the server process is a serious security defect, **allowing no business exemptions**.
- **Pure read-only static constants**: read-only constants containing no user or request context (such as static enums or fixed dictionary tables) may be defined at module top level.
- **Pure static prerendering (`prerender = true` with no user state)**: document pages generated entirely offline as static HTML with no personalized identity data have no runtime multi-user concurrent cross-talk, but keeping `load` pure and side-effect free with Context encapsulation is still recommended.

### Verification and coverage boundaries

- **Automated build and isolated sample acceptance (`partial`)**:
  - `tests/unit/doc-examples.test.ts` directly extracts this rule's three positive-example source fragments, places them in a temporary minimal project referencing this repository's pinned `@sveltejs/kit@3.5.2` + `svelte@5.61.1` with `src/app.d.ts` and an illustrative `rules-service.ts` added, and runs real `svelte-check` (asserting zero errors and zero `state_referenced_locally` warnings) and `vite build`;
  - This repository's isolated sample `examples/svelte-kit/` passes `svelte-check`, `eslint-plugin-svelte`, unit tests, Node adapter build, concurrent SSR request isolation, and Chromium behavior testing in `scripts/verify-examples.mjs`.
- Under identity A, change the local filter to a different value, then let identity B return new page data with the same query term. B shows only the route initial value. Switch back to A with new data; the previous draft should not reappear either. This scenario needs verifying component-reuse behavior; passing compilation cannot prove it.
- **Manual review boundary**: static syntax checks cannot automatically distinguish whether `$state` or `let` caches at the top level of deep utility modules are read/written only in pure browser events or reached by concurrent requests during server SSR / `load`, so this must be backed by multi-account concurrent SSR integration tests and architecture-boundary review.

## FE-SSR-005 · Separate request reuse, shared caches and personal page state {#fe-ssr-005}

**Level**: Mandatory · **Domain**: SSR

Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.

### Requirements

For each response, first answer "can the next visitor read this copy directly?" First authorize and trim fields on the server by the current identity. Personalized HTML, serialized data, and same-site navigation responses must not be sent to other visitors through shared caches. Merging duplicate reads within the same request does not mean the result may be reused across requests.

Check layer by layer, with a concrete measure for each layer; do not just write "check layer by layer":

- **HTTP proxy/CDN layer**: personalized responses declare `Cache-Control: private` or `no-store`; personalized responses stay out of shared caches by default; when sharing is truly needed, the cache key must include all distinguishing dimensions, and `Vary` must cover the request headers actually participating in distinction (such as `Cookie`, `Authorization`, language) — but isolating personalized responses via `Vary: Cookie` has near-zero hit rate and a large poisoning surface, so it is a fallback, not a routine design; responses carrying `Set-Cookie` must not be stored and reused by shared caches.
- **Framework data cache layer** (such as Next.js fetch/Data Cache, Nuxt payload and async data cache, SvelteKit load serialization results): cache keys or tags must include the identity/tenant dimension, or explicitly cache only public data; keys for in-request deduplication (merging duplicate reads within one request) likewise must include identity, and deduplication results must not be reused across requests.
- **Prerender/static output layer**: never include private queries in static output without identity isolation; if a prerendered page contains personalized fragments, those fragments must switch to request-time reading or client fetching by identity.
- **Browser route/prefetch cache layer** (such as Next.js Router Cache, client navigation and prefetch results): on logout, tenant switching, or permission revocation, it must be invalidated or cleared, blocking in-flight callbacks from restoring old views; back navigation must not show the previous identity's details, re-reading current permissions when needed.

### Rationale and typical failure consequences

Even if two requests each use an independent server container, an upstream cache may still return the first rendered body for the same path. Conversely, even if the server authorizes correctly every time, the browser may show details previously left in memory when returning to the previous page.

### Positive example

This is a private detail endpoint whose response headers the application controls directly. The caller is already authenticated and passes only fields allowed for display. By design, this response is not kept in HTTP caches.

```ts
function orderSummary(order: { id: string; status: string }): Response {
  return Response.json(
    { id: order.id, status: order.status },
    { headers: { 'Cache-Control': 'private, no-store' } }
  );
}
```

### Negative example

The same `/me/orders` content is decided by identity, yet it declares itself publicly reusable to shared caches.

```ts
return Response.json(myOrders, {
  headers: { 'Cache-Control': 'public, s-maxage=300' }
});
```

### Exceptions and non-applicability

Output containing only public dictionaries or generic layout may be reused by region and version. When browser private caching is allowed, evaluate `private` and revalidation separately. `no-cache` allows storage but requires validation before reuse. Adding `no-store` also cannot substitute for clearing existing caches and application memory.

### Verification and coverage boundaries

Use two isolated test sessions to visit the same path in turn, A then B, then swap the order. Compare actual response headers, hit records, HTML, and navigation data; the other person's exclusive markers must not appear. Then in the same browser, log out, switch person, go back, and release the old response; old markers still must not appear. Real proxies and account switching need separate verification in the target environment.

## FE-SSR-006 · Resolve Next.js page parameters before using a navigation target {#fe-ssr-006}

**Level**: Recommended · **Domain**: SSR

Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading.

### Requirements

In a Next.js 16 App Router server page, await `params` and `searchParams` before taking values. Make handling of single values, repeated values, empty strings, and out-of-range values explicit. Use the parsed target for the query, page number, and selected state together, and do not use route parameters in place of resource authorization.

Slow routes may provide `loading.tsx` in the corresponding segment: the same segment's `layout.tsx` is outside the loading boundary and stays visible while waiting, while a nested segment's layout is inside the boundary and is replaced during waiting; keep the return entry in the shared layout (outside the boundary) so it stays usable while waiting. While waiting for a new target, do not treat the old record's action buttons as actions on the new record. Provide retry or return for failures, handled separately from normal empty results.

### Rationale and typical failure consequences

Generated code often carries the old synchronous reading style into new projects, or assumes server `searchParams` has `.get()` — the server parse result is a plain object (repeated items are arrays), and only the `URLSearchParams` returned by client `useSearchParams()` has `.get()`; do not mix the two types. Another common problem is accepting `parseInt('2x')`, making the UI page number inconsistent with server filter conditions.

### Positive example

In this UI the page number may appear only once, in the range 1 to 9999, defaulting to 1. `Orders` queries on the server by the current session. Decide the response-status policy for invalid parameters as a product and keep it consistent: this example returns an ordinary paragraph (HTTP 200) with a notice and a return entry; if the product decision is that invalid targets are 404, use `notFound()` instead — do not mix the two conventions on one site.

```tsx
import Orders from './orders';

type Query = Record<string, string | string[] | undefined>;

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const { id } = await params; // Route-segment params are likewise a Promise; await, validate, then query
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return (
      <p>
        目标无效，<a href="/orders">返回列表</a>
      </p>
    );
  }
  const { page = '1' } = await searchParams;
  if (typeof page !== 'string' || !/^[1-9][0-9]{0,3}$/.test(page)) {
    return (
      <p>
        页码无效，<a href="/orders">返回第一页</a>
      </p>
    );
  }
  return <Orders id={id} page={Number(page)} />;
}
```

目标无效 (invalid target) offers a link back to the list. 页码无效 (invalid page number) offers a link to the first page.

### Negative example

```tsx
const { page } = await searchParams;
const current = parseInt(String(page), 10) || 1;
return <Orders page={current} />;
```

### Exceptions and non-applicability

Client pages may read a passed-in Promise through `use` per React 19 rules. When multi-select filters allow repeated parameters, handle them as arrays. Pages Router uses its own data-fetching entry.

### Verification and coverage boundaries

Visit the default, `?page=2`, `?page=2&page=3`, and `?page=2x` directly, one at a time. The first two show pages 1 and 2; the latter two report invalid and do not query orders. Then delay one real route-segment request, navigate to another segment, and release the old request; the final title, address, and selected item must correspond to the last navigation. When prefetch has completed, there is no need to force a loading indicator to appear.

## FE-SSR-007 · Refresh dependent SSR views after a confirmed write {#fe-ssr-007}

**Level**: Recommended · **Domain**: SSR

Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures.

### Requirements

First verify the write's business receipt and list the details, filter results, totals, and summaries that will change. Refresh each by its own data-reading method and verify the updated version. When saving is confirmed but read-back fails, prompt "Saved, list refresh failed" and provide a read-only retry. When the write result is unknown, investigate first; do not judge write success by the refresh action itself.

- Next.js App Router `revalidatePath` may only be called in a Server Action or Route Handler, never during Server Component rendering (it errors); passing a dynamic route pattern (such as `'/blog/[slug]'`) requires the second `type` parameter (`'page'` or `'layout'`) to hit; a concrete path needs no `type`. When other paths reuse the same data, separately check shared tags: in Next.js 16 `revalidateTag` must take a second profile argument (such as `revalidateTag(tag, 'max')`; the one-argument form is deprecated and errors under TypeScript); when the writer must see the new value immediately, use `updateTag(tag)`, callable only from a Server Action, instead of passing `revalidateTag` off as instant invalidation. A Route Handler marking a path does not mean the browser has fetched the new value: server invalidation solves "next read gets the new value", while immediate updating of the current browser's already-open page relies on `router.refresh()` or client data invalidation; do not confuse the two roles.
- In Nuxt, prefer refreshing the already-obtained async data instance; when cross-component refresh is needed, use the same key as the reader. Do not re-fetch site-wide for every local change.
- In SvelteKit with custom readers, register dependencies in `load` and invalidate the same identifier on the client; `invalidate` comes from `$app/navigation` and may only be called on the client — mistakenly importing it in a server module errors, so put call sites in browser events/callbacks and label the boundary. Confirm whether default form enhancement has already refreshed, avoiding duplicate execution.

### Rationale and typical failure consequences

After a pending-approval order completes approval, the detail status changes, and it should also leave the pending list and reduce the badge. If the invalidation scope contains only the detail path, operators returning to the queue may repeat the operation.

### Positive example

The SvelteKit page and layout read functions each register `depends('orders:queue')`. Below is the page-side example; `readQueue` authorizes the current identity and returns minimum fields.

```ts
// +page.server.ts
import type { PageServerLoad } from './$types';
import { readQueue } from './queue.server';

export const load: PageServerLoad = async ({ depends, locals }) => {
  depends('orders:queue');
  // Pass only the minimal identity fields, never the whole locals object (see FE-SSR-001/004)
  return { queue: await readQueue({ tenantId: locals.tenantId, userId: locals.userId }) };
};
```

The browser triggers refresh after receiving the approval success receipt. The caller must also check the page load result against the receipt version, retrying only the read on failure.

```ts
// Client-side calls only (inside browser event callbacks); server modules must not import $app/navigation
import { invalidate } from '$app/navigation';

export function refreshQueue() {
  return invalidate('orders:queue');
}
```

### Negative example

The current page declares only `depends('orders:queue')`; refreshing the detail identifier does not hit the queue, and the list stays on old data:

```ts
// Violation: the invalidation identifier does not match the one registered with depends in load, so the queue load never re-runs
await invalidate('orders:detail');
// Compliant counterpart: await invalidate('orders:queue');
```

### Exceptions and non-applicability

Format validation without persistent writes needs no broadcast invalidation. Reports allowing eventual consistency should state the as-of point for the statistics and refresh conditions, and must not call an old version the current version.

### Verification and coverage boundaries

Observe detail, queue, and badge simultaneously with the same order. Confirm approval is submitted only once, then make the first queue read-back fail. Clicking retry should add a read without adding an approval request. After recovery, the order is removed from the queue, the badge decreases by one, and back navigation and refresh results agree. This needs verification connected to real business read/write paths.

## FE-SSR-008 · Keep SSR first paint and first client hydration output deterministically identical {#fe-ssr-008}

**Level**: Mandatory · **Domain**: SSR

Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render.

### Requirements

1. **Guarantee that SSR first-screen HTML and the client's first hydration render output are completely identical**:
   - **Do not** depend directly on non-deterministic expressions in first-screen synchronous rendering logic, including `Math.random()`, `Date.now()`, and `toLocaleString()` / `toLocaleDateString()` without an explicitly fixed `locale` and `timeZone`;
   - **Do not** branch first-screen synchronous rendering on `typeof window !== 'undefined'`, `window.innerWidth`, `navigator.language`, or `localStorage` reads to output tag structure, text content, or attributes inconsistent with the server.
2. **Browser-only capabilities use "deterministic first frame + progressive enhancement after mount"**:
   - Content that must be computed from browser APIs (such as client-local-timezone relative time, local-storage preferences, or measured element sizes) must render a consistent deterministic initial state during server rendering and the client's first hydration (for example fixed UTC/passed-through time zone, or a neutral placeholder), and only update in client effect hooks after hydration and mounting complete;
   - For preferences such as theme that avoid first-screen flicker, pass them through a server-readable HTTP Cookie and use completely identical initial values on server and client, rather than reading only `localStorage`.

Server request-context isolation is covered by `FE-SSR-001` and tested separately from this rule: correct isolation does not imply a deterministic first frame, and a deterministic first frame does not imply no cross-user leakage.

### Rationale and typical failure consequences

- **Hydration mismatch.** Different first-frame text or attributes may trigger framework warnings, node rebuilding, or content flicker. Whether recovery happens and which nodes are rebuilt depends on the framework and the specific difference; mismatches also mask real server/client data divergence, leaving whoever is debugging unable to tell a time-zone problem from a data problem.

### Positive example

```ts
// Compliant 1: format once on the server per request and pass the resulting text
// with the initial data for the client to reuse directly in the first frame
export function formatInitialDate(isoTimestamp: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone
  }).format(new Date(isoTimestamp));
}

// Compliant 2: the initial render returns a deterministic state, and
// browser-only viewport reads are deferred to the client mount callback
export function resolveInitialViewportLabel(): string {
  return 'standard';
}

export function readBrowserViewportLabelOnMount(): 'compact' | 'standard' {
  if (typeof window === 'undefined') {
    return 'standard';
  }
  return window.innerWidth < 768 ? 'compact' : 'standard';
}
```

### Negative example

```ts
// Violation: synchronous first-screen rendering depends on the host's local time zone,
// random numbers, and browser-only APIs, inevitably causing a Hydration Mismatch
export function renderGreetingUnsafe(updatedAtIso: string): string {
  const randomNonce = Math.floor(Math.random() * 1000);
  const localTime = new Date(updatedAtIso).toLocaleString();
  const savedTheme =
    typeof window !== 'undefined' ? (window.localStorage.getItem('theme') ?? 'light') : 'light';
  return `<div data-theme="${savedTheme}" data-id="${randomNonce}">${localTime}</div>`;
}
```

### Exceptions and non-applicability

- **Pure client-side rendering (CSR) pages**: a pure browser single-page application with SSR explicitly disabled has no hydration process, but if it later upgrades to SSR, first-frame determinism must still be refactored in.
- **Local explicit client placeholders**: individual third-party heavy interactive components that cannot be server-rendered (such as WebGL canvases or pure-browser maps) should be wrapped through the meta-framework's official client-only boundary, with the server outputting a placeholder container matching the first-frame size, instead of blindly disabling hydration warnings at arbitrary nodes and masking real mismatches.

### Verification and coverage boundaries

- **Current verification state (`manual-only`)**: this repository runs Chromium hydration acceptance in three isolated SSR samples (`examples/react-next/`, `examples/vue-nuxt/`, `examples/svelte-kit/`) through `scripts/verify-examples.mjs`; hydration divergence from time zones/viewports cannot be judged automatically by the root repository's general static lint.
- **Downstream measures and coverage boundary**: downstream SSR projects should listen to `page.on('console')` and `page.on('pageerror')` in Playwright real-browser tests and assert zero Hydration Mismatch warnings (and test with different system time zones switched).

# Chapter 12 · Networking, API Contracts, Error Handling, and Backend Integration

## FE-API-001 · Validate HTTP outcomes and runtime data contracts before consuming external responses {#fe-api-001}

**Level**: Mandatory · **Domain**: API

Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.

### Requirements

First check which HTTP statuses, media types, and empty-body conventions the endpoint allows, then parse the payload and validate business fields and their relationships. Hand the parsed business result to the page. A `200` may carry a business rejection; a `202` may mean only that a task was accepted. An empty list, a validation failure, not-yet-complete, and explicit success each needs its own explicit criterion. Handle downloads per `FE-API-008`.

1. When consuming external data with `fetch()`, **layer error handling by the reliably observable execution stages in the WHATWG Fetch and DOM specifications**. Do not rely on regexes over browser or Node English error messages as a platform contract (the error-category identifiers below are a Lingxiao-edition engineering convention, not a WHATWG-mandated enumeration):
   - **Request construction and parameter errors (`request-error`)**: validate business parameters first (such as the rule ID format), then explicitly run `new Request(url, init)`. Exceptions thrown while constructing the Request (invalid URLs such as `http://[`, forbidden or invalid HTTP methods such as `TRACE`/`BAD METHOD`, `GET`/`HEAD` carrying a `body`, invalid request headers, etc.) are all classified as `request-error`;
   - **Active cancellation (preserve the original `AbortSignal` `reason`)**: following the WHATWG Fetch `#dom-global-fetch` steps, check `signal.aborted` after `new Request(...)`, before sending, and in the `fetch()`/`response.text()` exception branches, and rethrow `signal.reason` as-is (supporting arbitrary custom reasons such as `AbortSignal.abort(new Error('...'))` and strings, as well as the default `AbortError`). **Never misreport a custom abort reason as a network failure or request-construction error**;
   - **Request sending and transport failure (`network`)**: when `new Request(url, init)` succeeded and nothing was aborted, yet `fetch(request)` still rejects with a non-abort exception (disconnection, DNS failure, TLS handshake failure, connection reset, CORS or CSP blocking), classify all of them as `network`. Per the WHATWG Fetch specification, the platform deliberately returns an opaque `TypeError` for these failures and JS cannot reliably subdivide the specific transport cause; do not fabricate subdivided classification by matching engine English message text;
   - **Unexpected HTTP status (`http`)**: do not treat every non-`200` as an error (judge `201`, `204`, etc. by contract); but for APIs required to return a JSON body, explicitly check `response.ok` (`200–299`) and reject null-body statuses such as `204`, `205`, and `304`;
   - **Media type that does not match the contract (`invalid-contract`)**: after the status passes and before reading the body, check `Content-Type` against the API contract: the contract-declared media type (including `+json` suffix types) and parameter allowlist must be checked item by item; a missing header or contract mismatch means rejection, and even if the bytes happen to be valid JSON they must not be displayed or cached. Whether parameters are allowed, and which values, is decided by each API's contract, not a universal rule.
   - **Response body read failure (`body-read`)**: after receiving the expected HTTP response, run `await response.text()` separately to read the body; if a stream interruption or unavailable body throws a non-abort exception, classify it as `body-read` and **do not misreport it as "invalid JSON"**;
   - **JSON syntax error (`invalid-json`)**: after the body is fully read, run `JSON.parse(rawText)` separately; parse failure is classified as `invalid-json`;
   - **Data structure and business invariants not matching (`invalid-contract`)**: treat the payload as `unknown` first, and let it enter the state layer only after validation by a layered runtime parser:
     - **Contract layer**: use the API's formal contract (JSON Schema or an equivalent runtime parser) to fully validate required fields, types, regexes/enums, and whether extra fields are allowed; the counting basis for length constraints (code points / code units / grapheme clusters) must match the contract definition and be stated — **never substitute a counting method with a different basis from the contract** — and do not silently apply Unicode normalization or alter the original text;
     - **Business-invariant layer**: on top of the contract layer, validate cross-field relationships (such as the returned identifier matching the request target, identifiers being unique within a collection, summary counts aligning with details, whitespace-only not counting as valid content). These constraints belong to each product's own business rules and must be recorded explicitly in the contract or code; do not pass them off as a universal standard.

   > **Sample-specific constraints (Rule Explorer, this repository's sample only, not a universally mandatory rule)**: `index.json` and `rules/<id>.json` accept only `application/json`, optionally with one `charset=utf-8` parameter (the value may be double-quoted, case-insensitive); a missing header, another type, or extra parameters are all rejected; both read entry points use `cache: 'no-store'`. The contract files are `schemas/rule-detail.schema.json` and `schemas/rule-index.schema.json` (`additionalProperties: false`); `minLength` counts Unicode code points (JSON Schema Draft-07 §6.3.2, aligned with this repository's pinned Ajv 8.20.0 default `ucs2length`) — do not substitute `String.length`. Additional business constraints: reject whitespace-only strings (including `U+3000`); fields with length thresholds must still reach the threshold number of code points after `trim()` (16 field positions in total, such as `titleZh`/`titleEn` at least 4 and `summaryEn` at least 12); and validate index ID uniqueness, `compactId`/`detailPath` alignment, `levelCounts` distribution alignment, and `payload.id === expectedRuleId`. These constraints are enforced consistently in three places: source-document validation, the generator, and the runtime parser. Downstream projects should borrow only the layering method and must not treat the above file names, regexes, and thresholds as universal requirements.

2. **Never use a TypeScript `as` type assertion alone in place of runtime validation**; any data judged invalid by the formal JSON Schema **must not** be accepted by the runtime parser, and the formal Schema must not be weakened to accommodate a lax parser. At the same time, any source data violating the additional non-blank business constraints must be rejected at generation time, ensuring valid generated artifacts load stably at runtime and in the browser.

### Rationale and typical failure consequences

Per the WHATWG Fetch standard (`2.2.3 Statuses`, `5.3 Body mixin`, `5.4 Request class`, `5.5 Response class`, `5.6 Fetch methods`) and the WHATWG DOM standard (`AbortSignal`):

- `fetch(input, init)` calls `new Request(input, init)` as its very first step before sending; if the `Request` construction stage is not separated out explicitly and every `TypeError` thrown by `fetch()` is guessed at with English error-message regexes ("was it a URL or method error?"), differing English wording across browser/Node versions causes misjudgment (for example missing `TRACE` or illegal method names), mixing caller programming errors into "network anomalies";
- The rejection reason produced by `AbortSignal.abort(new Error('test'))` is an ordinary `Error` (`name === 'Error'`, not `'AbortError'`); checking only `error.name === 'AbortError'` while ignoring `signal.aborted` / `signal.reason` misreports normal cancellation as a network failure;
- On `404` or `500`, `fetch()` still resolves, while `204`/`205`/`304` are no-body statuses, so calling `response.json()` directly mixes in syntax or empty-body errors;
- Calling `response.json()` couples stream-read interruption (`TypeError`) with illegal JSON in the byte stream (`SyntaxError`) into the same step;
- TypeScript's `as RuleDetailDocument` is completely erased after compilation; if runtime length validation mistakenly uses `String.length` (UTF-16 code-unit count), `"𠮷规则"` (3 code points, UTF-16 length 4) or `"😀😀"` (2 code points, UTF-16 length 4), which contain supplementary-plane characters, would be rejected by the Ajv Schema yet wrongly accepted at runtime. Conversely, if the `trim()` non-blank length constraint is added only on the client without synchronized validation in source documents and the generator, `" 规则检"` with a leading space (originally 4 code points, 3 after trim) passes generation yet fails to load in the browser at runtime.

### Positive example

The example below is adapted from this repository's `examples/rule-explorer/src/loader.ts` (a sample implementation depending on the in-repo `parseRuleDetailDocument`, not directly portable; a portable minimal parser shape is `parseMinimalDetail` at the end of the code block). The timeout is a race that stops waiting (the same approach as `FE-API-002`): even if the transport layer ignores the cancellation signal, the caller stops waiting at the deadline, but the underlying request may still continue, and unconfirmed-outcome judgment for writes still follows `FE-API-002`. Cancellation is always judged by `signal.aborted`/`signal.reason`, not the error name `AbortError` alone — an `AbortError` not produced by this signal must not be passed off as this cancellation. Both index and detail specify `cache: 'no-store'` when calling `fetchJsonChecked`; the detail is used as the example below. Do not pass bare `globalThis.fetch` as `fetchImpl`: unbound `fetch` throws Illegal invocation in browsers, so pass a wrapper `(...args) => globalThis.fetch(...args)` (as in FE-API-002); in Node, `new Request` requires an absolute URL, and a relative URL lands in `request-error` at construction. The sample actually controls the total timeout inside the loader and distinguishes waiting for headers from reading the body. The example directly calls the production detail parser `parseRuleDetailDocument` from `examples/rule-explorer/src/contracts.ts` (executing Schema `minLength` by Unicode code points plus the Lingxiao-edition non-blank business constraints; `tests/unit/contracts.test.ts` extracts and compiles/runs this positive example directly from the generated JSON for this rule, verifying its stage error classification and the boundary behavior of **11 detail field positions** match the production `fetchRuleDetailChecked`; the remaining **5 index field positions** and index business invariants are independently covered by the same test file calling the production `parseRuleIndexDocument` directly, and the production detail and index parsers together cover all 16 length-threshold field positions):

```ts
import { RULE_ID_RE, parseRuleDetailDocument } from './contracts.js';
import { RuleDataError, type RuleDetailDocument } from './types.js';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function getAbortReason(signal: AbortSignal, fallbackCause?: unknown): unknown {
  if (signal.reason !== undefined) {
    return signal.reason;
  }
  if (fallbackCause !== undefined) {
    return fallbackCause;
  }
  return new DOMException('The operation was aborted.', 'AbortError');
}

export async function fetchJsonChecked(
  fetchImpl: FetchLike,
  url: string,
  init?: RequestInit,
  targetId?: string
): Promise<unknown> {
  // Stage 1: Request construction (WHATWG Fetch #dom-global-fetch Step 2; do not rely on regexes over English error messages)
  let request: Request;
  try {
    request = new Request(url, init);
  } catch (cause) {
    throw new RuleDataError(
      'request-error',
      targetId
        ? `构造规则 ${targetId} 详情请求失败：请求地址、方法、头或参数非法`
        : '构造规则索引请求失败：请求地址、方法、头或参数非法',
      { targetId, cause }
    );
  }

  // Stage 2: Pre-abort check (WHATWG Fetch #dom-global-fetch Step 4; preserve the custom abort reason)
  const signal = init?.signal ?? request.signal;
  if (signal.aborted) {
    throw getAbortReason(signal);
  }

  // Stage 3: Send the request (the Fetch standard rejects network/DNS/TLS/CORS/CSP failures uniformly with an opaque TypeError; they cannot be reliably distinguished)
  let response: Response;
  try {
    response = await fetchImpl(request);
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    // An AbortError not produced by this signal is not treated as cancellation here; classify it as a transport failure
    if (cause instanceof RuleDataError) {
      throw cause;
    }
    throw new RuleDataError(
      'network',
      targetId
        ? `请求发送或传输失败，无法获取规则 ${targetId} 详情`
        : '请求发送或传输失败，无法获取规则索引',
      { targetId, cause }
    );
  }

  // Stage 4: HTTP status contract (this app's JSON endpoints require HTTP 2xx with a response body; explicitly reject 204/205/304)
  if (
    !response.ok ||
    response.status === 204 ||
    response.status === 205 ||
    response.status === 304
  ) {
    throw new RuleDataError(
      'http',
      targetId
        ? `规则 ${targetId} 详情请求返回非预期 HTTP 状态 ${response.status}`
        : `规则索引请求返回非预期 HTTP 状态 ${response.status}`,
      { httpStatus: response.status, targetId }
    );
  }

  // Both static endpoints accept only application/json, optionally with one UTF-8 charset parameter.
  const contentType = response.headers.get('Content-Type');
  if (
    !contentType ||
    !/^application\/json(?:[ \t]*;[ \t]*charset=(?:utf-8|"utf-8"))?$/i.test(contentType)
  ) {
    // Abandon the unread stream; a cleanup failure must not mask the original contract error.
    response.body?.cancel().catch(() => undefined);
    const target = targetId ? `规则 ${targetId} 详情` : '规则索引';
    throw new RuleDataError('invalid-contract', `${target}的 Content-Type 缺失或不符合 JSON 契约`, {
      targetId
    });
  }

  // Stage 5: Read the response body as text (separate stream-interruption TypeErrors from later JSON SyntaxErrors, preserving abort semantics)
  let rawText: string;
  try {
    rawText = await response.text();
  } catch (cause) {
    if (signal.aborted) {
      throw getAbortReason(signal, cause);
    }
    throw new RuleDataError(
      'body-read',
      targetId
        ? `读取规则 ${targetId} 详情响应体失败（连接中断或响应流异常）`
        : '读取规则索引响应体失败（连接中断或响应流异常）',
      { targetId, cause }
    );
  }

  // Stage 6: Parse the JSON
  try {
    return JSON.parse(rawText) as unknown;
  } catch (cause) {
    throw new RuleDataError(
      'invalid-json',
      targetId
        ? `规则 ${targetId} 详情响应不是合法的 JSON 格式`
        : '规则索引响应不是合法的 JSON 格式',
      { targetId, cause }
    );
  }
}

export async function fetchRuleDetailChecked(
  fetchImpl: FetchLike,
  url: string,
  expectedRuleId: string,
  signal?: AbortSignal
): Promise<RuleDetailDocument> {
  if (!RULE_ID_RE.test(expectedRuleId)) {
    throw new RuleDataError('request-error', `请求的规则编号格式非法：${expectedRuleId}`, {
      targetId: expectedRuleId
    });
  }
  // The caller puts one deadline around the whole JSON request and releases resources only once reading and parsing are done.
  const controller = new AbortController();
  if (signal?.aborted) throw signal.reason;
  // Stop waiting on time, by racing (as in FE-API-002): the caller gives up on schedule even if the transport ignores the abort signal
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const cancel = () => stop(signal?.reason);
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => stop(new DOMException('详情加载超时', 'TimeoutError')), 8_000);
  try {
    const payload = await Promise.race([
      fetchJsonChecked(
        fetchImpl,
        url,
        { signal: controller.signal, cache: 'no-store' },
        expectedRuleId
      ),
      stopped
    ]);
    return parseRuleDetailDocument(payload, expectedRuleId);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

// Portable minimal parser shape: no dependency on this repo's Schema files; unknown in, validated value out
export function parseMinimalDetail(
  payload: unknown,
  expectedId: string
): { readonly id: string; readonly title: string } {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('详情响应不是对象');
  }
  const record = payload as Record<string, unknown>;
  if (record.id !== expectedId || typeof record.title !== 'string' || !record.title.trim()) {
    throw new Error('详情响应字段无效或编号不匹配');
  }
  return { id: expectedId, title: record.title };
}
```

The errors identify the affected resource, 规则索引 (rule index) or 规则 … 详情 (rule details for a given ID), and the stage that failed.

- Request errors distinguish an invalid rule ID, invalid URL, method, headers or parameters, a failed transfer, a timeout, and an unexpected HTTP status.
- Response errors distinguish a missing or incompatible `Content-Type`, an interrupted body read, and invalid JSON.
- The detail parser reports “The response is not an object” or “Invalid fields or mismatched ID.”

### Negative example

```ts
export async function fetchRuleDetailUnsafe(url: string): Promise<RuleDetailDocument> {
  // Violation 1: no separate Request-construction stage, and the AbortSignal's custom reason is ignored
  const response = await fetch(url);
  // Violation 2: skips HTTP status, empty-body, and Content-Type checks, accepting even JSON labeled text/html
  // Violation 3: does not separate stream-read errors from JSON syntax errors, and relies on a TypeScript `as` assertion alone, skipping full Schema constraints and ID-match validation
  const data = (await response.json()) as RuleDetailDocument;
  return data;
}
```

### Exceptions and non-applicability

- APIs agreed to return `204 No Content` (such as successful deletion) or `205 Reset Content` should have the contract explicitly allow the corresponding status code and skip JSON body parsing. If the application handles conditional reads itself and directly receives `304 Not Modified`, data may be recovered from cache only when a matching reusable representation exists. Without cache, re-fetch or report an anomaly; do not treat `304` as new JSON or an empty list.
- Local constants statically bundled inline into code by build tools with build-time Schema validation already done are not runtime external network responses; but static JSON read on demand over same-origin HTTP requests (such as this repository's `index.json` and `rules/<id>.json`) is still an external response and must observe this rule.

### Verification and coverage boundaries

- **Static type checking (`type`)**: `tsconfig.app.json` (`strict: true`) together with `examples/rule-explorer/src/contracts.ts` and `loader.ts` prevents un-narrowed `unknown` response payloads from flowing directly into business state and the view layer at compile time.
- **Unit tests and documentation positive-example compile-and-run (`unit`)**:
  - `tests/unit/contracts.test.ts` directly calls the production detail parser `parseRuleDetailDocument` (covering **11 detail field positions**) and the production index parser `parseRuleIndexDocument` (covering **5 index field positions**), together covering all **16** length-threshold field positions for Ajv 8.20.0 `minLength` Unicode code-point boundaries, non-blank business constraints, and business invariants; it also extracts, compiles, and runs this rule's positive example from the generated `generated/explorer/rules/FE-API-001.json` (index via `fetchJsonChecked`, detail via `fetchRuleDetailChecked`), verifying its stage error classification and the above **11 detail field positions** match the production implementation (this rule's detail positive example does not directly cover the 5 index field positions).
  - `tests/unit/handbook-validation.test.ts` verifies that `scripts/lib/rule-validator.mjs` and `scripts/lib/generator-core.mjs` synchronously reject non-blank business length violations (including whitespace-only fields such as `verification.checkers[].ruleKey`) at source-document validation and generation stages, staying bidirectionally consistent with the runtime parser.
- **Real-browser tests (`browser`)**:
  - **Normal real generated-file loading**: `tests/e2e/rule-explorer.real.spec.ts` loads the project's actually generated `index.json` and all published rules' `rules/*.json` over same-origin HTTP in real Playwright Chromium (no network Mock, default `Desktop Chrome` `1280×720` viewport plus `1280px`/`320px` responsive-reflow cases);
  - **Media type and caching**: `tests/e2e/rule-explorer.async.spec.ts` has a local HTTP service return cacheable identical valid bytes, separately checking that index and detail reject `text/html` or missing-header responses, that retry genuinely requests again, and that `application/json; charset=utf-8` is accepted. Unit tests also run this rule's negative example, confirming it wrongly accepts both kinds of responses.
  - **Dual-viewport controlled fault injection and retry recovery (`320px` and `1280px`)**: `tests/e2e/rule-explorer.async.spec.ts` injects supplementary-plane illegal-length titles (`"𠮷规则"`, `"😀😀"`) into the index and the `FE-API-001` detail at both `320px` and `1280px` viewports, verifying they are not displayed or retained as valid state, and that display recovers after a real retry receives a valid response;
  - **Default-viewport controlled fault injection and retry recovery (`Desktop Chrome` `1280×720`)**: the same file verifies at the default viewport rejection from display, context retention, and click/keyboard retry recovery for an initial index HTTP 500, a duplicate-ID index, ordinary short titles (`"X"`) in index and `FE-API-001` detail, and `FE-API-001` detail HTTP 500;
  - **Default-viewport controlled fault injection — error classification and rejection only (`Desktop Chrome` `1280×720`)**: the same file verifies at the default viewport the error classification and rejection from display for an `FE-JS-001` detail containing undeclared extra fields (`additionalProperties: false`), illegal JSON, HTTP 204, HTTP 200 response-body stream read interruption, and target-ID-mismatched responses (these 5 cases focus on error classification and rejection and do not extend each to dual-viewport or retry-recovery assertions).
- **Manual review boundary (`manual`)**: static type checking and existing unit/browser tests cannot automatically identify whether an external business API omits specific status codes or cross-field domain semantics; review against the API contract documentation is still needed.

## FE-API-002 · Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries {#fe-api-002}

**Level**: Mandatory · **Domain**: API

Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.

### Requirements

1. **Non-idempotent writes must have synchronous re-entry protection**:
   - For non-idempotent writes such as creating orders, charging payments, submitting approvals, issuing coupons, and posting comments, synchronously check and set a logic-layer in-flight lock (such as `inFlight`) **before the first `await`** in the asynchronous submit handler, ensuring rapid double-clicks, repeated `Enter`/`Space` presses, or programmatic re-entry cannot send multiple concurrent requests before the view repaints;
   - The interface layer synchronously reflects the submitting busy state (disabling the trigger button or setting `aria-busy="true"`), and `try ... finally` ensures reliable unlocking after success, rejection, uncertain outcome, timeout, or cancellation;
   - **Never infer that the server is idempotent merely because the frontend sent an `Idempotency-Key` header**: only when the API contract explicitly declares the server has implemented idempotency storage validation (same key + same payload reuses, same key + different payload rejects) may that key be reused for controlled retry of the same submission intent; changing the business payload or starting a new submission intent must generate a new key.
2. **Clearly distinguish response-header timeout, response-body read timeout, and the whole-request deadline**:
   - Because the WHATWG Fetch standard provides no default application-layer timeout, ordinary JSON read/write APIs must set an explicit timeout ceiling via `AbortController` + timer (or an `AbortSignal.timeout` combination within the compatibility baseline);
   - **Do not release the timeout timer early as soon as `fetch()` returns response headers, leaving `response.text()` / `response.json()` hanging indefinitely**: for ordinary short JSON APIs, use a **total deadline covering the whole request and body read** (or set header timeout and body-read timeout separately), and clean up the timer and external `AbortSignal` listener in `finally` in all cases, after the body read completes;
   - **Preserve the caller's `AbortSignal` semantics**: when the external `signal` aborts, preserve `signal.reason` as-is and classify it explicitly as caller cancellation, not confused with timeout, transport interruption, or business rejection.
3. **Strictly distinguish "contract-confirmed success", "deterministic business rejection", and "submission outcome unconfirmed"**:
   - **Deciding success must follow the specific API contract**: do not mechanically treat every `2xx` (for example, the contract requires `201 Created` + an order receipt but `204 No Content` or malformed JSON is returned) directly as business-confirmed success;
   - A **deterministic rejection** must have a contract guarantee that no side effect occurred, with status code and receipt consistent. A set of `4xx` alone cannot prove non-execution. The example accepts only `422` with a complete out-of-stock receipt as an explicit rejection.
   - **Unconfirmed outcome** includes contradictory receipts (such as `201` with `accepted: false`), unagreed status or structure, `5xx`, disconnection, and timeout. Guide the user to verify the order record first; blind retry is strictly prohibited.
   - **Cancelling the wait does not undo the business write**. If the signal was already aborted before the call, no request is sent. `JSON.stringify` may call a payload object's `toJSON()` method, which can synchronously trigger cancellation, so check `signal.aborted` again after serialization and before invoking the transport. If waiting stops after the transport layer was called, the server may already have written; preserve the original `reason` and indicate the outcome is unconfirmed. If serialization returns `undefined`, report a request construction error, release the submit lock and do not send a request.

**Unlocking the button is not the same as being able to resend.** After an order timeout, returning to an operable interface is allowed, but when the outcome is unclear, first provide a way to look it up by transaction reference. If the query is still processing, keep the original intent and the reconciliation entry point. Only when the server explicitly supports idempotent replay of the same intent may the original key and payload be reused per contract. If the user changed the product or quantity, re-confirm.

### Rationale and typical failure consequences

- **Misreporting `503` or disconnection as "definitely not submitted" causing duplicate orders**: a reverse proxy or gateway disconnects upstream after the application node has stored and charged; the browser receives `503` or a network error. If the frontend classifies it as `rejected` and prompts "submission failed, please retry", the user's next click directly creates two orders or a double charge;
- **Timing only the `fetch()` stage causing a permanent hang on slow body reads**: the server quickly emits HTTP 200 headers, then the body stream stalls; if `clearTimeout` runs when `await fetch()` ends, the application hangs forever on `await response.text()` and the busy state, forcing the user to refresh and resubmit;
- **Allowing retry merely because an idempotency-key header was carried**: if the back-end API does not actually persist and compare `Idempotency-Key`, the frontend blindly treating "header sent" as "idempotent" and resending the request likewise causes duplicate writes.

### Positive example

`safeToRetryWithSameKey` reports eligibility when the result is returned. The window may close while waiting for a receipt. Check it again before resending. The constructor throws `RangeError` for non-finite or non-positive `timeoutMs` or `intentTtlMs`.

In this example, `201` with `{ accepted: true, orderId }` confirms creation, where `orderId` is a non-blank string. The server guarantees that on insufficient stock it returns, before writing, `422` with `{ accepted: false, code: "OUT_OF_STOCK", message }`, where `message` is a non-blank string. Both receipts are closed structures. The example also requires an idempotency key of at least 8 characters after trimming leading/trailing whitespace to be usable for controlled retry; this length is an example constraint. Verify other combinations first. The example submitter is created per form lifecycle, saves only the payload digest and first-registration time for used keys, with a retention period (default 10 minutes, which must not exceed the server's idempotency commitment window). Expiry is fixed at first registration and retries never extend it; after expiry, resubmitting the same key is blocked and must reconcile first and then use a new key — once the server commitment lapses, a same-key resend may be treated as a new intent and stored twice, so the local record must not renew itself through retries. Serialization/request-header construction failure is a `request-error` where the request was not sent, kept separate from network-unconfirmed. A new intent must change the key, even if the body is identical. Only within the server's idempotency commitment window, with the original intent and body both unchanged, may the caller perform controlled retry per policy.

```ts
export type TimeoutStage = 'headers' | 'body';

export class TimeoutError extends Error {
  public readonly timeoutMs: number;
  public readonly stage: TimeoutStage;

  public constructor(timeoutMs: number, stage: TimeoutStage) {
    super(
      stage === 'headers'
        ? `请求等待响应头超过 ${timeoutMs}ms 未返回`
        : `读取响应体超过 ${timeoutMs}ms 未完成`
    );
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
    this.stage = stage;
  }
}

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Total-timeout wrapper covering "wait for response headers + read the full response body":
 * - Fully preserves the external AbortSignal's aborted/reason semantics;
 * - Releases the timer and event listener in `finally` only after the body has been read, so a slow body read cannot escape the timeout.
 */
export async function fetchAndReadTextWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: FetchLike = (...args) => globalThis.fetch(...args),
  acceptHeaders?: (response: Response) => boolean
): Promise<{
  readonly response: Response;
  readonly rawText: string;
  readonly headersRejected: boolean;
}> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const controller = new AbortController();
  const externalSignal = init.signal;
  let stage: TimeoutStage = 'headers';

  if (externalSignal?.aborted) throw externalSignal.reason;
  let stop!: (reason: unknown) => void;
  const stopped = new Promise<never>((_resolve, reject) => {
    stop = (reason) => {
      reject(reason);
      controller.abort(reason);
    };
  });
  const onExternalAbort = (): void => stop(externalSignal?.reason);
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });
  const timerId = setTimeout(() => stop(new TimeoutError(timeoutMs, stage)), timeoutMs);

  try {
    const response = await Promise.race([
      fetchImpl(url, { ...init, signal: controller.signal }),
      stopped
    ]);
    // Check the header contract (e.g. media type) before reading the body (see FE-API-001); on mismatch, don't read the body at all
    if (acceptHeaders && !acceptHeaders(response)) {
      response.body?.cancel().catch(() => undefined);
      return { response, rawText: '', headersRejected: true };
    }
    stage = 'body';
    const rawText = await Promise.race([response.text(), stopped]);
    return { response, rawText, headersRejected: false };
  } finally {
    clearTimeout(timerId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export type OrderSubmissionResult =
  | { readonly status: 'submitted'; readonly orderId: string; readonly message: string }
  | { readonly status: 'intent-conflict'; readonly message: string }
  | { readonly status: 'duplicate-blocked'; readonly message: string }
  | {
      readonly status: 'rejected';
      readonly kind: 'business-rejected';
      readonly httpStatus: number;
      readonly code?: string;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly reason: 'timeout' | 'network' | 'server-http' | 'unexpected-response';
      readonly stage?: TimeoutStage;
      readonly httpStatus?: number;
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | {
      readonly status: 'outcome-uncertain';
      readonly cause: 'caller-abort';
      readonly reason: unknown;
      // Same rule as the other unconfirmed branches: true only if the server is genuinely idempotent for the same key + payload — never hard-code false just because the caller cancelled
      readonly safeToRetryWithSameKey: boolean;
      readonly message: string;
    }
  | { readonly status: 'request-error'; readonly message: string }
  | { readonly status: 'aborted'; readonly reason: unknown; readonly message: string };

export interface OrderSubmitOptions {
  readonly timeoutMs?: number;
  readonly fetchImpl?: FetchLike;
  /** May be true only when the server contractually implements true idempotency-store validation; never infer it from the mere presence of a request header */
  readonly serverIdempotencyGuaranteed?: boolean;
  /** The intent retry window starts at first registration and must not exceed the server's idempotency commitment window; expired records remain as tombstones for the submitter (form) lifetime and block same-key reuse, so reconcile before using a new key; store only a payload digest, never the body */
  readonly intentTtlMs?: number;
}

export interface OrderSubmitCallOptions {
  readonly idempotencyKey?: string;
  readonly signal?: AbortSignal;
}

export function createOrderSubmitter(
  submitUrl: string,
  options: OrderSubmitOptions = {}
): {
  readonly isInFlight: () => boolean;
  readonly submit: (
    payload: Record<string, unknown>,
    callOptions?: OrderSubmitCallOptions
  ) => Promise<OrderSubmissionResult>;
} {
  const timeoutMs = options.timeoutMs ?? 10_000;
  // NaN/Infinity/non-positive values must fail loudly here: a NaN TTL makes expiresAt
  // NaN so the expiry check is never true (the tombstone neither expires nor blocks),
  // and a NaN timeout is treated by setTimeout as 0 and fires immediately
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new RangeError('timeoutMs 须为正的有限毫秒数');
  }
  const fetchImpl = options.fetchImpl ?? ((...args) => globalThis.fetch(...args));
  const serverIdempotencyGuaranteed = options.serverIdempotencyGuaranteed === true;
  const intentTtlMs = options.intentTtlMs ?? 10 * 60_000;
  if (!Number.isFinite(intentTtlMs) || intentTtlMs <= 0) {
    throw new RangeError('intentTtlMs 须为正的有限毫秒数');
  }
  const intents = new Map<
    string,
    { readonly digest: string; readonly firstSeenAt: number; readonly expiresAt: number }
  >();
  const digestOf = (body: string): string => {
    // This example uses a length+FNV digest to avoid retaining the request body long-term; in production use a collision-resistant digest (e.g. SHA-256)
    let hash = 0x811c9dc5;
    for (let i = 0; i < body.length; i += 1) {
      hash ^= body.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return `${body.length}:${(hash >>> 0).toString(16)}`;
  };
  // Intent records live as long as the submitter (form): expired ones stay as tombstones blocking same-key reuse
  let inFlight = false;

  return {
    isInFlight: () => inFlight,

    async submit(payload, callOptions = {}): Promise<OrderSubmissionResult> {
      // Compliant 1: lock synchronously before the first await, blocking rapid double-clicks, repeated Enter presses, and programmatic re-entry
      if (inFlight) {
        return { status: 'duplicate-blocked', message: '订单正在提交中，请勿重复点击' };
      }

      inFlight = true; // Set before serialization, so a re-entrant payload toJSON cannot bypass the guard
      const externalSignal = callOptions.signal;
      if (externalSignal?.aborted) {
        inFlight = false;
        return {
          status: 'aborted',
          reason: externalSignal.reason,
          message: '提交已在发起前取消'
        };
      }

      const trimmedKey = callOptions.idempotencyKey?.trim() ?? '';

      // Staged (with FE-API-001): serialization and header construction finish before the request is sent;
      // errors thrown there (circular references, BigInt, invalid header values) are request-error — nothing was sent, so never treat them as an unconfirmed network outcome
      let body: string;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        body = JSON.stringify(payload);
        // JSON.stringify may execute payload.toJSON; recheck after serialization so synchronous cancellation occurs before dispatch
        if (externalSignal?.aborted) {
          inFlight = false;
          return {
            status: 'aborted',
            reason: externalSignal.reason,
            message: '提交已在发起前取消'
          };
        }
        if (body === undefined) throw new TypeError('Payload has no JSON representation');
        if (trimmedKey.length > 0) headers['Idempotency-Key'] = trimmedKey;
        new Request(submitUrl, { method: 'POST', headers, body }); // Pre-check URL and headers together: an invalid URL throws here as request-error, never reaching the network catch (Node requires an absolute URL)
      } catch {
        inFlight = false;
        return { status: 'request-error', message: '请求构造失败，未发出请求，请修正提交内容' };
      }

      const now = Date.now();
      let intentExpiresAt = 0;
      if (trimmedKey.length > 0) {
        const existing = intents.get(trimmedKey);
        if (existing && existing.digest !== digestOf(body)) {
          inFlight = false;
          return { status: 'intent-conflict', message: '提交内容已变更，新意图请使用新键' };
        }
        if (existing && existing.expiresAt <= now) {
          // The server idempotency commitment may have lapsed: resending the same key could be treated as a new intent and stored twice; reconcile first, then use a new key
          inFlight = false;
          return {
            status: 'intent-conflict',
            message: '幂等意图已过期，请先核实订单记录，确认后使用新键重新提交'
          };
        }
        if (existing) {
          intentExpiresAt = existing.expiresAt;
        } else {
          // Expiry is fixed at first registration; retries never extend it — local retention must not renew itself indefinitely
          intentExpiresAt = now + intentTtlMs;
          intents.set(trimmedKey, {
            digest: digestOf(body),
            firstSeenAt: now,
            expiresAt: intentExpiresAt
          });
        }
      }
      // The intent can expire while awaiting a receipt. Check at result time and again before resending.
      const canRetryNow = () =>
        serverIdempotencyGuaranteed && trimmedKey.length >= 8 && intentExpiresAt > Date.now();
      try {
        const { response, rawText, headersRejected } = await fetchAndReadTextWithTimeout(
          submitUrl,
          {
            method: 'POST',
            headers,
            body,
            redirect: 'error', // Example contract: write endpoints do not follow redirects; decide per endpoint contract in general projects — do not copy this as a universal rule
            signal: externalSignal
          },
          timeoutMs,
          fetchImpl,
          (res) => {
            // Statuses outside the contract (5xx, other 4xx/2xx) never get their body read: reading
            // first would let a slow/hanging 500 body misreport as timeout or disconnect.
            // Agreed statuses get the media-type check before the body read (with FE-API-001)
            if (res.status !== 201 && res.status !== 422) return false;
            const mediaType = (res.headers.get('content-type') ?? '')
              .split(';', 1)[0]
              ?.trim()
              .toLowerCase();
            return mediaType === 'application/json' || mediaType?.endsWith('+json') === true;
          }
        );
        const safeToRetryWithSameKey = canRetryNow();

        // Compliant 2: 5xx (including 503) and other non-contract statuses are never classified as "definitely not executed"
        if (response.status >= 500) {
          return {
            status: 'outcome-uncertain',
            reason: 'server-http',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `服务端暂不可用（HTTP ${response.status}），结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `服务端返回 HTTP ${response.status}，提交结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交`
          };
        }

        // Compliant 3: verify status code and receipt as a pair; 204 or another unexpected status must not be blindly treated as confirmed creation
        if (response.status !== 201 && response.status !== 422) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        if (headersRejected) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端回执媒体类型不是 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (rawText.trim().length === 0) {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: `服务端返回非预期响应（HTTP ${response.status}），无法确认订单创建回执，请先刷新订单列表核实`
          };
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(rawText) as unknown;
        } catch {
          return {
            status: 'outcome-uncertain',
            reason: 'unexpected-response',
            httpStatus: response.status,
            safeToRetryWithSameKey,
            message: '服务端响应体不是合法 JSON，无法确认订单创建结果，请先刷新核实'
          };
        }

        if (
          response.status === 422 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 3 &&
          parsed.accepted === false &&
          parsed.code === 'OUT_OF_STOCK' &&
          typeof parsed.message === 'string' &&
          parsed.message.trim().length > 0
        ) {
          return {
            status: 'rejected',
            kind: 'business-rejected',
            httpStatus: response.status,
            code: parsed.code,
            message: parsed.message
          };
        }

        if (
          response.status === 201 &&
          isRecord(parsed) &&
          Object.keys(parsed).length === 2 &&
          parsed.accepted === true &&
          typeof parsed.orderId === 'string' &&
          parsed.orderId.trim().length > 0
        ) {
          return {
            status: 'submitted',
            orderId: parsed.orderId,
            message: `订单 ${parsed.orderId} 提交成功`
          };
        }

        return {
          status: 'outcome-uncertain',
          reason: 'unexpected-response',
          httpStatus: response.status,
          safeToRetryWithSameKey,
          message: '订单回执缺少有效确认字段，请先刷新列表核实后再操作'
        };
      } catch (error: unknown) {
        const safeToRetryWithSameKey = canRetryNow();
        // Compliant 4: distinguish caller-initiated cancellation first and preserve its reason as-is
        if (externalSignal?.aborted) {
          return {
            status: 'outcome-uncertain',
            cause: 'caller-abort',
            reason: externalSignal.reason,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? '已停止等待，订单提交结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
              : '已停止等待，订单提交结果未确认，请先核实订单记录，切勿重复提交'
          };
        }
        if (error instanceof TimeoutError) {
          return {
            status: 'outcome-uncertain',
            reason: 'timeout',
            stage: error.stage,
            safeToRetryWithSameKey,
            message: safeToRetryWithSameKey
              ? `${error.message}，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试`
              : `${error.message}，提交结果暂未确认，请刷新订单列表核实后再决定是否重新下单`
          };
        }
        // A dropped connection / transport failure is likewise an unconfirmed outcome; never classify it as a definite rejection
        return {
          status: 'outcome-uncertain',
          reason: 'network',
          safeToRetryWithSameKey,
          message: safeToRetryWithSameKey
            ? '网络连接中断，结果未确认，请先核实订单记录，必要时沿用同一幂等键受控重试'
            : '网络连接中断，服务端处理结果暂未确认，请先刷新订单列表核实，切勿盲目重复提交'
        };
      } finally {
        // Compliant 5: every exit path reliably unlocks, so a later legitimate new intent can still be submitted
        inFlight = false;
      }
    }
  };
}
```

The two timeout messages distinguish waiting for headers from reading the body. The request timeout (`timeoutMs`) and the retention period for the submission key (`intentTtlMs`) must each be a positive, finite number of milliseconds.

- Before sending, the form reports a submission already in progress, cancellation, or a request it could not build. Changed content needs a new key. If the key has expired, check the order records before submitting again with a new key.
- 订单 … 提交成功 means “Order … submitted successfully.” An unexpected HTTP status, a non-JSON media type, malformed JSON, or missing confirmation fields prompts the user to refresh and check the order list.
- 结果未确认 means “Outcome unconfirmed.” If the server is unavailable, the connection drops, or the caller stops waiting, check the order records first. Only the branch that permits a controlled retry tells the user to reuse the same key. Otherwise, check the order list before deciding whether to submit again.

### Negative example

```ts
// Violation 1: no synchronous re-entry lock; rapid double-clicks or repeated Enter presses send multiple concurrent POSTs
// Violation 2: no timeout bound on response headers/body; a slow network can hang forever
// Violation 3: treats 503 and dropped connections as safely retryable failures and blindly retries 3 times in a loop, easily causing duplicate charges
export async function submitPaymentUnsafe(orderId: string, amount: number): Promise<Response> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch('/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, amount })
      });
      if (response.ok) {
        return response;
      }
    } catch {
      // Silently blind-retrying a non-idempotent write risks serious duplicate charges
    }
  }
  throw new Error('支付失败');
}
```

支付失败 means “Payment failed.” A missing receipt alone cannot establish that outcome.

### Exceptions and non-applicability

- Write APIs where the server has explicitly contractually implemented and validated `Idempotency-Key` (same key + same payload reuses the result, same key + different payload rejects the conflict) may perform controlled retry per a backoff policy, provided the same submission intent reuses the same idempotency key, but synchronous re-entry protection and a single-attempt timeout ceiling must still be retained.
- Long connections and large-volume transfers (SSE, WebSocket, chunked file upload, large-file streaming download) should not use a short fixed total-request timeout; split it into first-byte/header timeout, per-chunk timeout, or heartbeat idle timeout, and provide the user an active cancellation channel.
- Pure read-only idempotent queries (such as `Rule Explorer`'s and the Angular sample's `GET index.json`) carry no non-idempotent duplicate-write financial-loss risk, but ordinary read APIs must still set explicit timeout boundaries and stale-result protection (see `FE-ASYNC-001`).

### Verification and coverage boundaries

Have the server complete the write, then interrupt the receipt. Check the page does not announce failure and induce buying again, and that after recovery the original order is found with only one authoritative record. Counting clicks alone cannot prove server-side deduplication.

- **Automated positive-example testing and sample verification (`partial`)**:
  - `tests/unit/doc-examples.test.ts` directly extracts and runs this rule's positive example, verifying item by item `201` confirmed success, `204` unexpected empty response, `422` with the agreed stock-rejection receipt, conflicting receipts and unagreed `4xx`, `503` and uncertain `5xx`, connection disconnection, response-header timeout, response-body slow-read timeout, a local HTTP service first recording the write then cancelling at the header-wait and body-read stages, zero requests on pre-initiation cancellation, original reason and listener cleanup, concurrent duplicate-submission interception, unlocking after failure, the `safeToRetryWithSameKey` distinction with/without a server idempotency contract, and subsequent new-intent recovery;
  - This repository's `Rule Explorer` (`examples/rule-explorer/src/loader.ts`) and the four framework samples have aligned implementations and real Chromium verification for read-only fetch timeout, submission re-entry locking, and form/API contracts respectively.
- **Manual review boundary**: static code analysis cannot automatically prove whether a remote server API truly implements idempotency storage and concurrent uniqueness constraints; this must be verified during front-end/back-end contract review and integration testing.

## FE-API-003 · Keep filters, ordering and continuation tokens in the same query {#fe-api-003}

**Level**: Mandatory · **Domain**: API

Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages.

### Requirements

Build each query from the filters, sort field and direction, visible data scope, and pagination position together. When conditions change or filters are cleared, first reset the page number to the agreed start or drop the cursor, then send the new request. Recheck old data, totals, and the selection scope against the new conditions, and handle late responses per `FE-ASYNC-001`.

- For page-number APIs, the contract must say whether numbering starts at 0 or 1. If a deletion pushes the last page out of range, request a valid page based on the new total; do not fall back endlessly. When the total is missing or only an estimate, do not show a fabricated exact page count.
- Cursor APIs pass the server-issued token back as-is; never take it apart and reassemble it. Judge the last page by the contract. If a token expires, keep the conditions and prompt for a refresh from the start — do not append a new first page after old results. A cursor repeated within the same query should stop automatic loading and report it as an error; the seen-cursor set belongs to that one query — new conditions mean a new set. Never judge repeats with a module-level global set shared across queries: a new query may legitimately return the same token string and would be falsely flagged, and retrying a failed continuation with the same token would block itself.
- When data can change, agree on a stable order with the server, such as `createdAt DESC, id DESC`. Exports that must be complete with no duplicates or gaps need a separate snapshot boundary; a unique sort alone cannot freeze inserts and deletes during the period.

### Rationale and typical failure consequences

Sorted by time, several orders can land in the same second. Carrying the previous group's continuation position over after changing filters skips the first pages of the new results. The page looks like it has data, yet users cannot find the order they just created.

### Positive example

In this API, a missing `next`, or `next` being `null`, means the end; otherwise it is a non-empty token. Inputs have already been parsed per `FE-API-001`. Passing the allowed query fields explicitly keeps an old position from slipping back in. The seen-cursor set is created with the query: when conditions change, create a new pager and drop the old set; a token is registered only after its continuation request succeeds, so a failed request can retry with the same token; if the caller skips confirmation and continues from the next page directly, the pager registers the previous token itself so it cannot escape duplicate detection.

```ts
// Filters, sorting, page size, and visible scope together define one query; if an example has no visible-scope dimension, say so,
// and if it does, include it in Filter. Whether changing page size may keep the cursor is decided by the contract (see exceptions); by default it is a new query.
type Filter = {
  state: 'open' | 'paid';
  order: 'newest' | 'oldest';
  pageSize: number;
};
function firstPage({ state, order, pageSize }: Filter) {
  return { state, order, pageSize };
}
// The seen-cursor set belongs to one query: changing filters/order/page size means a new pager
// and the old set is dropped with it; never share it module-wide across queries. A token is
// registered only after its continuation request succeeds (confirmPage), so retrying a failed
// request with the same token does not block itself.
function createPager(query: Filter) {
  if (!Number.isInteger(query.pageSize) || query.pageSize <= 0) {
    throw new RangeError('pageSize 须为正整数');
  }
  const seenCursors = new Set<string>();
  let pendingCursor: string | null = null;
  return {
    first: () => firstPage(query),
    continuePage(page: { next?: string | null }) {
      if (page.next == null) {
        // End of the list: the pending token's continuation clearly succeeded; register it
        if (pendingCursor !== null) {
          seenCursors.add(pendingCursor);
          pendingCursor = null;
        }
        return null;
      }
      // An empty/whitespace token is not a valid cursor; treat it as a contract anomaly, do not pass it back as-is
      if (page.next.trim().length === 0) {
        throw new Error('分页令牌为空，响应不符合契约');
      }
      // A token that repeats within one query stops loading and reports an anomaly, instead of auto-loading forever
      if (seenCursors.has(page.next)) {
        throw new Error('分页令牌重复，已停止自动加载');
      }
      if (pendingCursor !== null && pendingCursor !== page.next) {
        // The caller moved on to the next page without confirmPage, so the previous
        // token's request succeeded and produced this page; register it as used so a
        // later repeat is still caught
        seenCursors.add(pendingCursor);
      }
      // Same as the pending token: a retry after a failed continuation; reissue as-is
      pendingCursor = page.next;
      return { ...firstPage(query), cursor: page.next };
    },
    // Call after the continuation request succeeds: only then is the token registered as used
    confirmPage() {
      if (pendingCursor !== null) {
        seenCursors.add(pendingCursor);
        pendingCursor = null;
      }
    }
  };
}
```

The errors read “Page size must be a positive integer,” “The empty page token violates the response contract,” and “Repeated page token. Automatic loading stopped.”

### Negative example

```js
// The order state changed but the previous page's cursor is reused, and fewer than 20 rows is wrongly treated as the last page.
const changed = { ...previousRequest, state: 'paid' };
const atEnd = response.rows.length < 20;
```

### Exceptions and non-applicability

A complete small local set can be sorted and paginated in memory. If the server supports changing page size while continuing, per AIP-158, the token may be kept. Do not infer from this that another API supports it too.

### Verification and coverage boundaries

Return an empty array with a valid token for the first page, then two records with identical times on the next page. Check that the continuation request carries the original token and both records are reachable. Switch filters, then let the old request return; check the new request carries no old token and the list and counts do not roll back. This needs integration testing against a service with the corresponding contract.

## FE-API-004 · Preserve IDs, money, enum values and field presence on the wire {#fe-api-004}

**Level**: Mandatory · **Domain**: API

Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions.

### Requirements

In the request adapter layer, list each field's wire name, type, unit, precision, nullability, and read/write direction. Walk through "read → change one item → submit → read back" against a real service sample; do not check only against the TypeScript interface.

- Keep identifiers at their contract value, including leading zeros and case. For IDs beyond the safe-integer range, agree with the server on a lossless representation such as text; never convert an already-rounded number to a string as a remedy.
- Money needs a clear currency and decimal places, with display format kept separate from the submitted value. When using integer minor units, first confirm the range is safe. Dates must distinguish calendar days, instants with offsets, and business time zones.
- For partial updates, the contract must say how missing fields, `null`, empty string, `0`, and `false` differ (the semantics of missing vs. `null` are governed by the API contract itself; for PATCH background, RFC 5789 and JSON Merge Patch RFC 7396 may be consulted, but they do not replace the contract). A new enum value may be shown as "status not yet recognized", but approval actions depending on that status stay closed until the semantics are confirmed.

### Rationale and typical failure consequences

Two adjacent order numbers collapsing into the same number can submit A's refund to B. Filling unmodified fields with empty strings deletes the contact when only the note was meant to change.

### Positive example

This API interprets an omitted note as keep the original value, `null` as clear, and an empty string as a value to save. The record identifier is given directly as text by the API.

```ts
type NoteEdit = { kind: 'keep' } | { kind: 'clear' } | { kind: 'replace'; text: string };
function toPatch(id: string, note: NoteEdit) {
  if (note.kind === 'keep') return { id };
  return { id, note: note.kind === 'clear' ? null : note.text };
}

// Submit money as integer minor units (cents), kept separate from display formatting; zero is a real value — no || fallback
function toAmountPatch(id: string, amountCents: number) {
  if (!Number.isSafeInteger(amountCents)) throw new Error('金额超出安全整数范围');
  return { id, amountCents };
}

// An unknown enum value is shown as unrecognized only; anything that depends on that status stays disabled
const KNOWN_STATES = new Set(['open', 'paid', 'closed']);
function canApprove(state: string): boolean {
  return KNOWN_STATES.has(state) && state === 'open';
}
```

金额超出安全整数范围 means “The amount exceeds the safe integer range.”

### Negative example

```js
const id = String(JSON.parse('{"id":9007199254740993}').id);
// After binary double-precision parsing this yields "9007199254740992".
const patch = { id, note: draft.note || '', amount: draft.amount || previous.amount };
const canApprove = state !== 'closed'; // an unrecognized new status slips through too
```

### Exceptions and non-applicability

Integers with a complete range guarantee need not all be changed to strings. With a dedicated codec, still keep the API documentation, client, gateway, test fixtures, and log-redaction policy consistent.

### Verification and coverage boundaries

Use the two identifiers `"0007"` and `"9007199254740993"`. Change the amount to zero, keep and clear the note separately, then inject an unknown status. Compare the raw request text with the read-back values and confirm approval stayed unavailable for the unknown status. A generic schema cannot infer these business intentions.

## FE-API-005 · Distinguish authentication failures from denied access {#fe-api-005}

**Level**: Mandatory · **Domain**: API

Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user.

### Requirements

On a `401`, first decide from the authentication challenge and the business contract whether renewal is allowed. When it is, concurrent failures in the same session share one in-flight refresh, the refresh gets a deadline, and the refresh endpoint itself must not enter the same retry flow. On failure, end all waiting and send the user to sign in from one place. After a successful renewal, replay, with a bounded retry, only requests that still belong to the original session, are allowed by the contract, and have not yet been replayed.

A `403` means the server understood but refuses to comply. Give a workable way back or a confirmed request-access entry point; do not keep retrying with the same credentials. Exception: when the contract explicitly marks cases such as an expired CSRF token or step-up re-authentication, follow the contract's re-authentication/token-refresh flow instead of treating it as a final refusal; without an explicit marker, do not guess. When switching account, role scope, or tenant, immediately revoke the old session's display and replay eligibility, and re-check the refresh result itself against the session. On sensitive pages, remove content the user is no longer authorized to see, per the security policy.

Do not treat network disconnection, cross-origin blocking, or a `404` that hides a resource's existence all as session expiry. Write operations go to `FE-API-002` to reconcile the outcome; they must not be resent on behalf of the previous user after an account switch.

### Rationale and typical failure consequences

Multiple concurrent refreshes make single-use renewal credentials conflict with each other. The most dangerous case is an old tab queueing a save, then after a sign-in switch the queue keeps writing with someone else's credentials.

### Positive example

The example below only handles the recovery branching. Every sign-in or authorization-scope switch creates a new session object. The caller checks object identity again before the shared refresh completes and before the final submission result.

```ts
// Decide canRenew from the WWW-Authenticate challenge together with the business contract — never guess from the status code alone
// Set reauthRequired only on an explicit contract marker (expired CSRF token, step-up re-authentication); without one, don't guess
// operation distinguishes reads/writes: writes are not auto-replayed by default; after renewal, reconcile per FE-API-002 before deciding
// replayed caps every recovery path: fail again after a replay/re-authentication and it's off to sign-in, not another renewal
function recovery(
  status: number,
  sameSession: boolean,
  canRenew: boolean,
  replayed: boolean,
  operation: 'read' | 'write',
  reauthRequired: boolean
) {
  if (!sameSession) return 'discard';
  if (status === 403) return reauthRequired && !replayed ? 'reauthenticate' : 'denied';
  if (status !== 401) return 'other';
  if (operation === 'write') return canRenew && !replayed ? 'renew-then-reconcile' : 'sign-in';
  return canRenew && !replayed ? 'join-refresh' : 'sign-in';
}
```

### Negative example

```js
if (response.status === 401 || response.status === 403) {
  await refresh(); // A refresh failure also goes through this interceptor
  return send(original); // Write intent, account, and replay count were not checked
}
```

### Exceptions and non-applicability

Unified sign-in redirects or non-renewable sessions can go straight to re-authentication. For legacy APIs expressing expiry with business error codes outside HTTP, the adapter layer maps them per explicit documentation and keeps the original status for troubleshooting.

### Verification and coverage boundaries

Have two read requests return expiry challenges at the same time and verify only one refresh is produced. Then, in turn, make the refresh fail, return `401` again after it returns, and switch identity during refresh. Check there is no infinite waiting, no old data after sign-out, and no cross-user writes. Against a `403` without a re-authentication marker the refresh count is zero; with a contract marker, re-authentication runs once and failure does not loop. Verify in the project's identity environment.

## FE-API-006 · Reconcile batch writes against the submitted IDs {#fe-api-006}

**Level**: Mandatory · **Domain**: API

Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery.

### Requirements

Before sending, freeze the business ID, operation type, version, and this request's identifier. When one entity can appear multiple times in the same batch, assign each item an independent operation identifier. Pair responses by the original identifier; never infer results from array order, the current page, or records still checked.

1. Items explicitly successful update to the authoritative state and leave the pending set. Items explicitly not executed show the reason and, after correction, are retried according to permission.
2. Items still being processed keep their task ID and a way to check their status. Missing results, conflicting receipts for the same item, and transport interruption must all keep a way to reconcile them and must not be lumped into blindly retryable failures. On finding an unrelated identifier, refuse to update current data with it and report a contract violation.
3. Summary counts must add up to the original submission count. After returning to the list or refreshing, results should still be findable by task identifier — not just a transient "processed successfully" toast.

### Rationale and typical failure consequences

Approve ten items: eight complete, one is rejected, one is still queued. If the page only checks HTTP success, the user misses the pending item. If it offers "retry all", the eight completed items may run again.

### Positive example

The example below handles only receipts whose types, status enum, and task ownership have already been validated (`status` enum validation is done before the call and is not repeated inside the function; integration must guarantee this precondition). `operationIds` are this batch's non-duplicated operation identifiers (when the same entity appears multiple times, each item gets an independent identifier; do not pass entity IDs, which would collapse the Map). Duplicate receipts always go to manual or server reconciliation; unrelated identifiers are flagged as contract violations while the rest of the reconciliation result is kept, not discarded as a whole batch.

```js
function reconcile(operationIds, receipts) {
  const result = new Map(operationIds.map((id) => [id, 'unknown']));
  const seen = new Set();
  const contractAnomalies = [];
  for (const { id, status } of receipts) {
    if (!result.has(id)) {
      // Unrelated identifier: mark a contract anomaly and keep the rest of the reconciliation result; confirmed successes can still be shown
      contractAnomalies.push(id);
      continue;
    }
    result.set(id, seen.has(id) ? 'unknown' : status);
    seen.add(id);
  }
  // Summary reconciliation: the counts must sum to the original submission count
  const counts = {};
  for (const status of result.values()) counts[status] = (counts[status] ?? 0) + 1;
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total !== operationIds.length) throw new Error('对账汇总与提交数不一致');
  return { result, counts, contractAnomalies };
}
```

The error says the reconciliation total differs from the number of operations submitted.

### Negative example

```js
// Receipts come back in a different order than the list, and a missing receipt counts as failure — an invitation to approve twice.
const retry = visibleRows.filter((row, i) => !results[i]?.success);
await approveAgain(retry);
```

### Exceptions and non-applicability

A genuinely all-or-nothing transaction can be confirmed as a whole batch. If only a task ID or a success total is returned, do not guess whether a given row succeeded; obtain the details or refresh records with authoritative state before allowing follow-up operations.

### Verification and coverage boundaries

Submit A, B, and C; return C successful, A explicitly rejected, and omit B. Only correcting A should be allowed, B stays pending verification, and C is not sent again. Then make two A receipts conflict and check A also moves to verification. During integration, compare against the final records and the actual side-effect count.

## FE-API-007 · Track uploads through transfer, processing and availability {#fe-api-007}

**Level**: Mandatory · **Domain**: API

Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used.

### Requirements

Assign each file to be uploaded a local item identifier and a current attempt identifier. Show queued, transferring, server-processing, and available states. State how transfer progress is implemented: `fetch` upload progress support is limited, so when real progress is needed use `XMLHttpRequest` upload progress or a streaming request body (and probe support); when unsupported, degrade to an indeterminate progress indicator — do not fabricate a percentage. Distinguish failures the user can fix, failures that can resume, and failures that need verification first. Never use the file name as the sole key, and do not treat finishing reading the local file or send progress reaching 100% as the file being available.

- For requests handing native browser `FormData` straight to `fetch`, let the browser generate the `Content-Type` including the boundary. When reusing a JSON request wrapper, check it does not forcibly write a default JSON request header.
- A `202` or having received all chunks alone cannot confirm storage. Save the task ID and query by deadline, backoff, and cancellation conventions until a matching file identifier and available state are obtained. When submitting the business form, re-check attachment ownership.
- Removing or re-uploading invalidates only the corresponding attempt. After aborting the local wait, verify whether the remote side is still processing, and cancel the task or clean up the unassociated file per the protocol. See `FE-SEC-005` for file content and authorization checks.

### Rationale and typical failure consequences

A user selects two invoices with the same name in a row, and the first scans more slowly. Writing back by name overwrites the second. When the user then deletes the first, the real association and the page display may already be reversed.

### Positive example

```js
// upload handles deadlines, status, and receipt validation at the request layer, returning an accepted or available object.
const data = new FormData();
data.append('attachment', file, file.name);
let receipt;
try {
  receipt = await upload(data, attempt.signal);
} catch (error) {
  // Timed out or disconnected, yet the server may have accepted it: outcome unconfirmed — verify by task/attempt ID; don't call it a failure or blindly re-upload
  // Reconciliation failing must not mask the original error: swallow its failure, keep the unconfirmed state, verify again later
  try {
    if (attempts.get(rowId) === attempt) {
      showUncertain(rowId, attempt.id);
      await reconcileUploadByAttempt(attempt.id);
    } else {
      // Superseded by a newer attempt: an orphaned remote object may be left behind and still has to be checked and cleaned up
      await reconcileDetachedAttempt(attempt.id);
    }
  } catch {
    // Incomplete reconciliation does not change the unconfirmed verdict; the original error still throws
  }
  throw error;
}
if (attempts.get(rowId) === attempt) {
  showReceipt(rowId, receipt);
} else {
  // Hand it to the task manager to reconcile the orphaned object; do not stuff the old file back into the form.
  await reconcileDetachedUpload(receipt);
}
```

### Negative example

```js
const body = new FormData();
body.append('attachment', file);
await fetch('/attachments', {
  method: 'POST',
  headers: { 'Content-Type': 'multipart/form-data' }, // no actual boundary parameter
  body
});
rows[file.name].state = 'ready'; // marked ready even on HTTP failure or while the scan is still pending
```

### Exceptions and non-applicability

Pre-signed direct upload may require a specified media type and raw bytes. Products allowing submission of "pending scan" attachments should block treating them as available files in later flows and provide a replacement entry point after processing failure.

### Verification and coverage boundaries

Upload same-named files with different contents in parallel, revoke one midway, and re-select. Let the old receipt arrive last, and have the other item move from accepted to scan-failed. Check each item's state, the business save payload, the server's actual associations, and unreferenced-object reclamation. Testing only the file picker is not enough to confirm upload success.

## FE-API-008 · Validate the file response and release temporary download URLs {#fe-api-008}

**Level**: Mandatory · **Domain**: API

Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal.

### Requirements

Before exposing a download link, check against the API contract the status code, response type, complete body read, and necessary content constraints. For error pages, error JSON, unauthorized access, or an unexpectedly empty file, provide a recovery entry point. While a generation task is unfinished, show progress or the task ID. Once the file is in hand, you may say it is ready to download; do not show "saved to disk" merely because a click was triggered.

When exposing temporary data with `URL.createObjectURL`, designate a single owner. Keep the URL valid while the link is still usable or a preview still depends on it; on replacement, close, or unmount, remove the link and revoke the old URL. Do not reclaim by a guessed delay. If multiple requests are allowed, block late results per `FE-ASYNC-001`. Unreviewed content must not be previewed directly as a same-origin active document.

### Rationale and typical failure consequences

A gateway redirects an expired session to the sign-in page, finally returning `200 text/html`. Downloading unconditionally saves the sign-in page as the report. Another failure is revoking the URL right after generating the link, so the file is already unreadable when the user clicks.

### Positive example

The example shows an authorized small plain-text report. The server limits size, and the contract is `200 text/plain` with non-empty bytes. The caller calls `clear()` first when starting a new query and uses the request layer to control timeout, redirects, and cancellation. Only the latest request's response is passed to `show`; on failure an error is shown, and on unmount `clear()` is called. Replacement strategy: in this example `show` calls `clear()` first, then validates, so on validation failure the old entry point has already been withdrawn; if the product requires keeping the old entry point, validate the new response before replacing, and state this in the contract. When the contract requires checking the `Content-Disposition` file name and checksum, validate those too before publishing the entry point. This example provides no general preview capability.

```html
<a id="report" download="report.txt" hidden>下载报表</a>
```

下载报表 means “Download report.”

```js
function bindReport(link) {
  let current = null;
  let revision = 0;
  function clear() {
    revision += 1;
    link.hidden = true;
    link.removeAttribute('href');
    if (current !== null) URL.revokeObjectURL(current);
    current = null;
  }
  async function show(response) {
    clear();
    const mine = revision;
    const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if (response.status !== 200 || type !== 'text/plain') {
      throw new Error('报表响应不符合约定');
    }
    const file = await response.blob();
    if (mine !== revision) return false;
    if (!file.size) throw new Error('报表内容为空');
    current = URL.createObjectURL(file);
    link.href = current;
    link.hidden = false;
    return true;
  }
  return { show, clear };
}
```

The errors distinguish “Unexpected report response” from “Empty report.”

### Negative example

The example below hands the error page to the user on the same link, and after the link is withdrawn the object URL can still be read again.

```js
function bindReport(link) {
  return {
    async show(response) {
      link.href = URL.createObjectURL(await response.blob());
      link.hidden = false;
      return true;
    },
    clear() {
      link.hidden = true;
      link.removeAttribute('href');
    }
  };
}
```

### Exceptions and non-applicability

For large files, prefer an authorized direct link or streaming delivery, avoiding reading the whole object into browser memory. Endpoints supporting zero-byte files, range responses, or checksums must be judged by their own contracts. Media type is only a filter condition, not proof of content safety.

### Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` extracts the code from this rule, reads the actual downloaded bytes in Chromium, and after replacement and cleanup, accessing the old URL again should fail. By contrast, the negative example can download the sign-in page, and the URL remains readable after cleanup. The product additionally verifies permission changes, stream interruption, preview isolation, and large-file memory usage.

## FE-API-009 · Queue offline writes durably and reconcile each one after reconnecting {#fe-api-009}

**Level**: Recommended · **Domain**: API

Persist queueable writes in an outbox with idempotency keys, flush on multiple triggers, and reconcile unknown outcomes instead of blindly resending.

### Requirements

An inspector is logging ten records in a basement car park where the signal comes and goes. If every entry spins and errors, they'll go back to paper. If the UI pretends things are saved while requests never left the phone, data vanishes silently. The offline queue exists for the honest middle state: store the write reliably, tell the user it hasn't synced yet, and when the network returns, send each item and check what actually happened.

1. **Persist first, send second; queued is not saved.** A queueable write goes into durable storage first (IndexedDB, in a browser), with at least: a client-generated operation ID that doubles as the idempotency key (generated with something as strong as `crypto.randomUUID()`), the signed-in principal at enqueue time, the payload, the server version it was based on, a creation time, a monotonically increasing enqueue sequence number, and a state. `ownerId` is only a client-side guard against sending under the wrong account and is not an authorization credential. The server must independently authenticate the request and authorize access for that principal. The sequence number is not optional: durable storage returns entries in primary-key order, not enqueue order, so without it same-object ordering cannot be guaranteed. An in-memory array is not a queue — closing the page wipes it. The UI has to keep its story straight: pending, syncing, conflicted, and failed are different states, and "saved on this device, waiting to sync" must never be worded as "submitted".
2. **Not every write earns a place in the queue.** The prerequisites are a server idempotency contract (same key, same payload, applied once — see FE-API-002) and a way to look up by operation ID whether a given write took effect; both are required. Reconciliation alone is not enough: between "confirmed absent" and the original request landing late there is still a race, and resending can still duplicate. Missing either one, automatic resending is a coin flip on duplicate records; keep a draft and let the user confirm manually instead. Irreversible operations like payments don't queue silently at all — offline means telling the user plainly that this can't be submitted right now.
3. **Trigger flushes from several directions; `navigator.onLine` is only a hint.** App startup, the `online` event, the page becoming visible again, and a manual "sync now" should all attempt a flush. `onLine` being true only means the device joined some network, not that your server is reachable — a router with no upstream connection still reports online. Use it to decide a flush is worth trying; the request result decides whether it worked. Background Sync is a welcome extra: register a sync and Chromium-based browsers will wake the Service Worker to send when connectivity returns, even with the page closed. But at verification time only Chromium implements it — Firefox and Safari don't — so the queue can't depend on it. It also carries no data, just the signal; the queue itself still lives in IndexedDB.
4. **Guard the flush against concurrency, reordering, and endless retries.** Only one flush runs at a time (across tabs, use Web Locks or an equivalent so two pages don't send the same entry). Operations on the same business object go in enqueue sequence order, and while an earlier entry is unconfirmed (failed, conflicted, undecided) later entries for that object must not overtake it; different objects can proceed independently, and one object's transient failure blocks only its own group, not the rest. Sort failures into three buckets: transient ones (network errors, 5xx) retry with capped, jittered backoff — don't dump the whole backlog on the server the second connectivity returns; definite business rejections don't retry, they become a visible failed state the user can edit or discard; 409/412 conflicts mean the server version moved, so the entry becomes a conflict to present per FE-CMP-007, never an automatic overwrite. When the session expires (401), the whole queue pauses until sign-in; if a different account signs in, the previous account's entries must never be sent under the new identity (FE-API-005).
5. **When the outcome is unknown, reconcile before deciding to resend.** The dangerous moment is a request that went out and whose receipt never came back: the server may well have stored it. Mark the entry unknown; an entry left in "sending" because the page was killed or refreshed mid-send counts as unknown too — it is exactly the one whose receipt may have been lost, and must never be resent as if new. On reconnect ask the server by operation ID first. Applied: clear the entry and update local state. Confirmed absent, with an idempotency contract in place: resend under the same operation ID. Can't tell: keep the entry and tell the user. Never mint a fresh ID and send it as a new operation — that's exactly where duplicate records come from.

### Rationale and typical failure consequences

The most common offline queue is an in-memory array plus an `online` listener that replays POSTs, and it's also the one behind most incidents: close the page and it's gone, open two tabs and entries send twice, lose a receipt and the resend creates a second identical inspection record that nobody can later tell apart from the first. Treating `onLine` as proof of connectivity flushes the queue into a dead Wi-Fi network and misreports every failure as a business rejection. Worst is the UI calling enqueue "saved successfully": the user walks away confident while the data sits on the phone, one cache-clear away from gone.

### Positive example

`paused-auth` pauses the entire queue. Refund the attempt only when the API confirms via HTTP 401 that the request was never applied. The caller must suspend automatic triggers until the same account signs in again. If execution is uncertain, keep `unknown` and reconcile first.

The entry state machine and flush skeleton, with storage and sending injected by the caller; the example only decides classification and ordering:

```ts
type OutboxEntry = {
  opId: string; // client-generated (crypto.randomUUID()-grade), doubles as idempotency key, never changes on resend
  aggregateId: string;
  ownerId: string; // enqueue-time principal, only a client-side guard; the server independently checks authenticated authorization
  payload: unknown;
  baseVersion: number;
  createdAt: number;
  seq: number; // monotonically increasing enqueue sequence; sort by seq, not by opId primary-key order
  state: 'queued' | 'sending' | 'unknown' | 'conflict' | 'failed';
  attempts: number;
};

type SendResult =
  | { kind: 'confirmed' }
  | { kind: 'rejected'; message: string } // definite business rejection, no retry
  | { kind: 'conflict' } // 409/412, present as a conflict
  | { kind: 'auth-expired' } // 401 confirms the request was not applied. Pause until sign-in.
  | { kind: 'transient' } // network error / 5xx, back off and retry
  | { kind: 'unknown' }; // receipt lost, reconcile first

// reconcile(opId) asks the server by operation ID: 'applied' means it took
// effect, 'absent' means it definitely didn't, 'undecided' means we can't
// tell. Undecided entries stay unknown; never resend under a fresh ID.
// loadQueued returns every entry not yet cleared (including failed/conflict);
// this function sorts by seq and explicitly skips terminal states.
// currentOwnerId is the current signed-in principal; mismatched entries never send.
// A throwing send counts as a lost receipt (unknown), a throwing reconcile as
// undecided; a throwing save/remove propagates — the entry stays in sending and
// the next flush recovers through reconciliation instead of blindly resending.
async function flushOutbox(deps: {
  loadQueued: () => Promise<OutboxEntry[]>;
  save: (entry: OutboxEntry) => Promise<void>;
  remove: (opId: string) => Promise<void>;
  send: (entry: OutboxEntry) => Promise<SendResult>;
  reconcile: (opId: string) => Promise<'applied' | 'absent' | 'undecided'>;
  currentOwnerId: string; // client-side wrong-account guard; it cannot replace server authentication or authorization
  maxAttempts: number; // contract-defined attempt cap, runtime-validated as a positive safe integer
}): Promise<{
  status: 'drained' | 'partial' | 'paused-auth' | 'retry-later';
  remaining: number; // entries still queued after this flush; 0 when drained
}> {
  if (!Number.isSafeInteger(deps.maxAttempts) || deps.maxAttempts < 1) {
    throw new RangeError('maxAttempts must be a positive safe integer');
  }
  const entries = [...(await deps.loadQueued())].sort((a, b) => a.seq - b.seq);
  const blocked = new Set<string>(); // aggregates with an earlier entry still unconfirmed; later entries must not overtake it
  let remaining = 0;
  let retryLater = false;
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry === undefined) {
      throw new Error(`loadQueued returned an invalid entry at index ${i}`);
    }
    if (blocked.has(entry.aggregateId)) {
      remaining += 1;
      continue;
    }
    if (entry.ownerId !== deps.currentOwnerId) {
      blocked.add(entry.aggregateId); // a previous account's entries never send under the new identity
      remaining += 1;
      continue;
    }
    if (entry.state === 'failed' || entry.state === 'conflict') {
      blocked.add(entry.aggregateId); // terminal states wait for the user; no automatic resend
      remaining += 1;
      continue;
    }
    if (entry.state === 'sending') {
      // Left over from a crash/refresh mid-send: it may already be stored, so reconcile first
      entry.state = 'unknown';
      await deps.save(entry);
    }
    if (entry.state === 'unknown') {
      let verdict: 'applied' | 'absent' | 'undecided';
      try {
        verdict = await deps.reconcile(entry.opId);
      } catch {
        verdict = 'undecided';
      }
      if (verdict === 'applied') {
        await deps.remove(entry.opId);
        continue;
      }
      if (verdict === 'undecided') {
        blocked.add(entry.aggregateId); // leave it for the next reconciliation; don't guess, and don't let later entries overtake
        remaining += 1;
        continue;
      }
      // 'absent' with an idempotency contract in place: back to queued, resent under the same opId
      entry.state = 'queued';
    }
    if (entry.attempts >= deps.maxAttempts) {
      entry.state = 'failed'; // attempts exhausted: surface as failed instead of retrying forever
      await deps.save(entry);
      blocked.add(entry.aggregateId);
      remaining += 1;
      continue;
    }
    entry.state = 'sending';
    entry.attempts += 1;
    await deps.save(entry);
    let result: SendResult;
    try {
      result = await deps.send(entry);
    } catch {
      result = { kind: 'unknown' }; // a throwing send cannot prove non-delivery; treat as unconfirmed
    }
    switch (result.kind) {
      case 'confirmed':
        await deps.remove(entry.opId);
        break;
      case 'rejected':
        entry.state = 'failed';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'conflict':
        entry.state = 'conflict';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
      case 'auth-expired':
        entry.attempts -= 1; // Preserve the previous attempt count for this unapplied request.
        entry.state = 'queued';
        await deps.save(entry);
        // An identity problem affects the whole queue: this entry and everything after it wait for sign-in
        return { status: 'paused-auth', remaining: remaining + (entries.length - i) };
      case 'transient':
        entry.state = entry.attempts >= deps.maxAttempts ? 'failed' : 'queued';
        await deps.save(entry);
        blocked.add(entry.aggregateId); // blocks only this aggregate; other objects continue
        remaining += 1;
        if (entry.state === 'queued') retryLater = true;
        break;
      case 'unknown':
        entry.state = 'unknown';
        await deps.save(entry);
        blocked.add(entry.aggregateId);
        remaining += 1;
        break;
    }
  }
  return {
    status: remaining === 0 ? 'drained' : retryLater ? 'retry-later' : 'partial',
    remaining
  };
}
```

The caller owns the rest: generate the opId, allocate the monotonic seq, and record ownerId and createdAt at enqueue time, writing to IndexedDB before showing the entry as pending; use ownerId only as a client-side wrong-account guard, while the server independently authenticates the principal and checks authorization; flush on startup, `online`, visibility return, and manual sync, single-flight (across tabs, guard with Web Locks); on `retry-later`, schedule the next flush with capped, jittered backoff instead of retrying immediately in a chain, and on `partial` show the remaining count honestly rather than claiming sync completed; register Background Sync where available as the page-closed fallback trigger.

### Negative example

```js
const pending = []; // memory only; closing the page loses everything
window.addEventListener('online', async () => {
  for (const item of pending.splice(0)) {
    // no operation ID, no reconciliation: a lost receipt means a duplicate record
    await fetch('/api/inspections', { method: 'POST', body: JSON.stringify(item) });
  }
  showToast('全部保存成功'); // The code never checks which changes reached the server.
});
```

全部保存成功 claims “All changes saved.”

### Exceptions and non-applicability

Irreversible or strongly real-time writes — payments, charges, claiming scarce inventory — don't queue silently; offline means saying so and keeping the user's input. An endpoint missing either an idempotency contract or a lookup-by-operation-ID must not be auto-resent from a queue. Sensitive payloads in the queue need retention limits, sign-out cleanup, and storage protection set by the business's security requirements, not left lying around in plaintext for sync convenience. Offline caching of read-only data is out of scope here.

### Verification and coverage boundaries

`tests/unit/doc-examples.test.ts` extracts `flushOutbox` from this example and uses an in-memory queue and simulated receipts to check retry limits, terminal states, sign-in recovery, reconciliation order and account filtering.

Enter a few records offline, close the page, reopen it: entries are still there, marked pending, and nothing claimed they were saved. Have the server store a write and then drop the receipt; on reconnect the entry should clear via reconciliation with exactly one record on the server. Expire the session mid-flush and confirm the queue pauses; sign in as someone else and confirm the old entries don't send. Force a version conflict and confirm the entry turns into a conflict instead of overwriting the newer server value.

This repository has no offline queue implementation or server idempotency contract, so persistence, backoff, and reconciliation behavior need integration verification in the target application. Background Sync support follows MDN as of the verification date; Firefox and Safari were not tested.

## FE-ASYNC-001 · Prevent stale asynchronous responses from overwriting active view state {#fe-async-001}

**Level**: Mandatory · **Domain**: ASYNC

In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.

### Requirements

In front-end asynchronous scenarios where "the current view should show only the most recent valid selection or query result", state-control logic **must ensure stale requests cannot overwrite the current valid state**:

1. **Stale success must not overwrite new results**: request A is sent first and request B later; if B succeeds and displays first, A's data must be discarded when A returns afterwards, and the page keeps showing B.
2. **Stale failure must not overwrite new success**: after request B has displayed successfully, when old request A fails afterwards (network or HTTP error), it must not clear B's content or pop up A's error state.
3. **Stale completion must not close the new loading state**: while request B is still loading, when old request A ends first (whether success, failure, or abort), it must not set the current loading indicator to done.
4. **No backfill after clearing or cancelling**: after the user clears the selection, resets filters, or closes the detail view while request A is in flight, A returning afterwards must not refill the cleared area.
5. **Repeatedly selecting the same item must not confuse generations (A -> B -> A)**: when the user selects A, switches to B, then switches back to A, the early A's late response must not be mistaken for the second A request's result; you must use a monotonically increasing request sequence number or an equivalent independent generation token to identify it, rather than letting it through merely because "the returned ID equals the currently selected ID".
6. **Distinguish cancellation optimization from stale protection**: `AbortController` may be used to cancel old requests promptly to save bandwidth, but **do not rely on the cancellation action alone** — you must also validate the current valid request token at the state-commit point, covering cases where the underlying layer cannot cancel or cancellation comes too late.

The `active` created separately in each watcher callback in `FE-VUE-002` can also serve as a generation token, provided the previous round is permanently invalidated before a new round starts and when the scope exits, and success, failure, and completion all validate this round's token. Multiple rounds sharing one resettable flag would let an early request take effect again. Calling a cancellation API alone likewise does not prove generations are correct.

**Put all visible results of one query in the same generation.** A change in filters, sorting, page number, or identity may invalidate old results. After response headers arrive, parsing the body and supplementary queries may still take time. Re-validate the generation after the last wait and before writing the list, totals, errors, busy state, or announcements.

### Rationale and typical failure consequences

Network latency is inherently uncertain; a request sent earlier can perfectly well return later than one sent afterwards. Code that only does "`setState` on receiving a response" or unconditionally writes `loading = false` in `finally` shows, on poor networks, with proxy retries, or when users click rapidly:

- The interface title or selected item is already rule B, but the detail body is overwritten half a second later by old request A, causing serious data mismatch;
- B has rendered successfully, and late A's error replaces the whole detail area with an error page;
- B is still requesting, and A ending first closes the loading state early, leaving the page blank or flickering;
- After the user clears the detail, an old response suddenly stuffs the old detail back into the page.

### Positive example

The guard below manages only request generations and interface state. If the passed `fetcher` reads ordinary JSON, it must set a deadline covering header-wait and body-read at the request layer per `FE-API-001` (see FE-API-002 for the total-deadline approach) and forward the cancellation signal passed by the guard. Even if the target does not change, it should be able to time out and exit, and calling `load` again can retry. Old `data` retained during loading must be dimmed or labelled alongside `loading`, or marked with its generation via `dataToken`; the interface must not display old results as current results.

```ts
export class LatestDetailGuard<T> {
  private activeToken = 0;
  private controller: AbortController | null = null;
  public loading = false;
  public data: T | null = null;
  public dataToken = 0; // Generation that `data` belongs to (meaningless when data is null); the UI uses it to tell whether stale data still belongs to the current query
  public error: string | null = null;

  public async load(fetcher: (signal: AbortSignal) => Promise<T>): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;

    // Monotonically increasing token: even A -> B -> A, reselecting the same ID, still distinguishes old from new requests
    const token = ++this.activeToken;
    this.loading = true;
    this.error = null;

    try {
      const nextData = await fetcher(controller.signal);
      if (token !== this.activeToken) return;
      this.data = nextData;
      this.dataToken = token;
      this.error = null;
    } catch (err) {
      if (token !== this.activeToken) return;
      this.error = err instanceof Error ? err.message : '加载失败';
    } finally {
      // End the loading state only if this request is still the latest valid one
      if (token === this.activeToken) {
        this.loading = false;
        this.controller = null;
      }
    }
  }

  public clear(): void {
    this.activeToken += 1;
    this.controller?.abort();
    this.controller = null;
    this.loading = false;
    this.data = null;
    this.dataToken = this.activeToken;
    this.error = null;
  }
}
```

The fallback message 加载失败 means “Loading failed.”

### Negative example

```ts
export class UnsafeDetailLoader<T> {
  public selectedId: string | null = null;
  public loading = false;
  public data: T | null = null;
  public error: string | null = null;

  public async load(id: string, fetcher: () => Promise<T>): Promise<void> {
    this.selectedId = id;
    this.loading = true;
    try {
      const nextData = await fetcher();
      // Violation 1: no generation check, so a late A overwrites B; id === selectedId alone doesn't protect against A->B->A either
      this.data = nextData;
      this.error = null;
    } catch {
      // Violation 2: an old request's failure overwrites the current new success view
      this.error = '加载失败';
    } finally {
      // Violation 3: the old request finishing first switches off the loading state while the current one is still in flight
      this.loading = false;
    }
  }
}
```

加载失败 (loading failed) can appear even after the newer request succeeds.

### Exceptions and non-applicability

- **Never prescribe "latest request wins" as a universal pattern for all asynchronous requests**. For multi-file concurrent uploads, queued batch submissions, independent card-local refreshes, or writes requiring strict sequential persistence, use independent task identifiers, serial queues, or optimistic-lock version control instead of discarding earlier request results.

### Verification and coverage boundaries

Query A first, then B, then A again. Let the earliest A fail while the last A is parsing, then swap it to a late success. The new A's loading indicator must persist until it ends itself, and the list and totals may come only from the new A.

- **Deterministic unit tests (`unit`)**: `tests/unit/async-controller.test.ts` directly tests the production controller `examples/rule-explorer/src/controller.ts`, using controllable Promises to construct, under cannot-cancel/cancel-too-late conditions, scenarios corresponding item by item to Requirements 1–6 (1 stale success does not overwrite, 2 stale failure does not overwrite new success, 3 stale completion does not close the new loading state, 4 no backfill after clearing, 5 A-B-A generation distinction, 6 cancellation-only without a guard must still be intercepted).
- **Real-browser tests (`browser`)**: `tests/e2e/rule-explorer.async.spec.ts` explicitly controls request arrival and release order through Playwright network interception, verifying final displayed content, loading state, and cleared state in real Chromium.
- **Manual review boundary (`manual`)**: static tools cannot automatically identify whether an asynchronous request belongs to single-view latest-result semantics; review must check concurrent business semantics and all state write-back points.

# Chapter 13 · UI Design, Interaction UX, Forms, Accessibility, and Motion

## FE-A11Y-001 · Ensure core interactions are keyboard operable with visible focus indicators {#fe-a11y-001}

**Level**: Mandatory · **Domain**: A11Y

Prefer native controls, preserve keyboard activation and logical Tab order, and keep focus visible and free of keyboard traps under WCAG 2.2. Follow the APG modal dialog pattern by wrapping Tab and Shift+Tab within the dialog and allowing Escape to close it. Restore focus to the trigger or a logical next target if it disappears.

### Requirements

1. **Prefer native interactive elements**: use `<button>` for click-activated actions, `<a>` with `href` for page navigation, and native `<input>` / `<select>` for input and filtering. Do not use a `<div>` or `<span>` bound only to a `click` event to stand in for a button.
2. **Natural Tab order and no keyboard traps**: page interactive controls must be reachable via `Tab` / `Shift+Tab` in an order consistent with the visual and reading logic, and focus must be able to move out smoothly. Never use a positive `tabindex` (such as `tabindex="3"`) to create a false focus order, and never create a trap that the keyboard cannot leave.
3. **Respect native key semantics of controls**: do not force all controls to use identical key behavior — a native `<button>` supports activation with `Enter` and `Space`, a native `<a href>` supports activation with `Enter`, and form input and selection controls follow their own native shortcut conventions.
4. **Visible focus indicator**: every focusable control must present a clear, visible focus outline when focused via keyboard (using `:focus-visible` to provide a highly distinguishable outline and offset is recommended); whether `:focus-visible` matches when programmatically focusing a `tabindex="-1"` heading depends on browser heuristics (for example, moving focus after a mouse-triggered action may not show an outline), so if an outline must always be shown, add a style class that draws it explicitly and do not assume `:focus-visible` will necessarily cover it. **Do not globally set `*:focus { outline: none; }` without providing a clear alternative focus style**.
5. **Focus restoration and non-preemption in dynamic interactions**:
   - When the currently focused button is removed or hidden as a result of an operation (for example, the error area is hidden after an index/detail retry succeeds, the detail view is rebuilt after activating a related rule inside it, the "Clear current selection" button is hidden after being clicked, or the empty state disappears after activating the empty-result reset button), move focus to a visible target where the next step can continue (such as returning to the original triggering list-item button, focusing the newly loaded detail heading with `tabindex="-1"`, or restoring focus to the search box), **avoiding focus falling back to `document.body`**;
   - If the user has already actively moved keyboard focus to another control while an asynchronous request was pending, **do not unconditionally steal focus back** when the asynchronous operation completes;
   - Do not force-lock focus through a global focus listener.

6. **Focus restoration for modal dialogs**. On opening, move focus into the named dialog. For long content, focus may first go to a heading with `tabindex="-1"`; for hard-to-undo operations, prefer focusing Cancel. Following the APG pattern, arrange for `Tab` and `Shift+Tab` to cycle within the dialog, and provide a visible close button and an `Escape` cancellation path. Background controls are not operable while the dialog is modal. On closing, focus usually returns to the initiating control; if that control has been removed or disabled, move to the next operable record or the list heading. Do not apply this cycling to non-modal overlays.
   - Native `dialog.showModal()` makes background controls in the same document non-interactive and performs initial focusing. Setting only `open` or `aria-modal="true"` does not achieve complete interaction. Even with a native dialog, verify cycling in both directions. Pressing `Tab` once on the last item reaches the first item, pressing `Shift+Tab` once on the first item reaches the last item, and focus stays inside the dialog throughout.
   - The Lingxiao edition adopts the APG key and focus-placement recommendations. WCAG 2.2 specifies outcomes such as keyboard operability, no keyboard trap, and visible focus. The user must be able to close the dialog with the keyboard and continue operating.

### Rationale and typical failure consequences

WCAG 2.2 lists `2.1.1 Keyboard` (requiring all relevant content functionality to be operable via keyboard, exempting only functionality that depends on a continuous movement path) and `2.1.2 No Keyboard Trap` as Level A criteria, and `2.4.7 Focus Visible` as a Level AA criterion; the WAI-ARIA APG Button Pattern further specifies the principles for where focus lands after button activation.

Common violation consequences include:

- Implementing list items with `<div class="rule-row" onclick="...">`, so keyboard users cannot `Tab` to select them or press Enter to open the detail view;
- Setting `outline: none` globally, so keyboard users cannot tell where focus currently is;
- After a retry button, a related-rule button, or the "Clear current selection" button is destroyed or set to `hidden`, focus drops directly to `document.body`, forcing keyboard users to traverse again from the very top of the page on the next `Tab` press.

### Positive example

```html
<!-- List items use a native <button>: Tab-focusable and Enter/Space-activated out of the box -->
<ul class="rule-list">
  <li>
    <!-- Mark the item being viewed with aria-current; aria-pressed means a toggle button — don't mix the two -->
    <button type="button" class="rule-card-btn" data-rule-id="FE-HTML-001" aria-current="true">
      <span class="rule-id-code">FE-HTML-001</span>
      <span class="rule-card-title-zh">普通业务表单中的按钮必须明确声明操作类型</span>
    </button>
  </li>
</ul>
```

The rule title reads “Buttons in ordinary business forms must declare their type.”

```css
/* Keyboard-visible focus indicator. Note whether :focus-visible matches a
   programmatically focused tabindex="-1" heading depends on browser
   heuristics (see requirement 4); headings that must always show an outline
   need an explicit style class — do not assume it is covered. */
:where(a, button, input, [tabindex]):focus-visible {
  outline: 3px solid #0969da;
  outline-offset: 2px;
}
```

The following example only removes a local candidate item. The dialog contains only two always-visible, always-enabled buttons, so it only handles keys crossing the first/last boundary; this approach does not intercept when focus is on the dialog itself. The general solution is to compute the first and last items from the current set of available focusable items on each Tab press and intercept out-of-bounds movement (including the case where focus is on the container itself). If focusable items can be added, removed, hidden, or disabled, prefer reusing a verified dialog component and retest bidirectional cycling against the actually available items.

On Cancel or `Escape`, the native close flow restores focus. After confirming removal, the application hands focus to the list heading. Remote operations must wait for the authoritative result; on failure, retain the object and the recovery entry point.

```html
<h2 id="selection" tabindex="-1">待选清单</h2>
<button type="button" id="remove">移除草稿 A</button>
<dialog aria-labelledby="question" id="confirm">
  <h2 id="question">从清单移除草稿 A？</h2>
  <button type="button" id="cancel" autofocus>取消</button>
  <button type="button" id="accept">确认移除</button>
</dialog>
<script>
  const trigger = document.querySelector('#remove');
  const modal = document.querySelector('#confirm');
  const cancel = modal.querySelector('#cancel');
  const accept = modal.querySelector('#accept');
  trigger.addEventListener('click', () => modal.showModal());
  modal.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey) return;
    const [edge, next] = event.shiftKey ? [cancel, accept] : [accept, cancel];
    if (event.target !== edge) return;
    event.preventDefault();
    next.focus();
  });
  cancel.addEventListener('click', () => modal.close());
  accept.addEventListener('click', () => {
    trigger.remove();
    modal.close();
    document.querySelector('#selection').focus();
  });
</script>
```

From 待选清单 (selection list), choose 移除草稿 A (remove draft A). The dialog asks “Remove draft A from the list?” Focus starts on 取消 (cancel), next to 确认移除 (confirm removal).

### Negative example

The dialog only covers the page with a translucent backdrop, Tab can still trigger the underlying "Approve" action, and on close it unconditionally calls `focus()` on an already deleted button. Even if the mouse flow is complete, keyboard users lose their place.

```html
<!-- Violation: a click handler on a non-interactive div — not Tab-focusable, no keyboard activation, no role -->
<div class="rule-row" onclick="openRule('FE-HTML-001')">
  FE-HTML-001 普通业务表单中的按钮必须明确声明操作类型
</div>
```

The row shows the same title, “Buttons in ordinary business forms must declare their type.”

```css
/* Violation: removing the focus outline without providing a visible alternative style */
button:focus,
input:focus {
  outline: none;
}
```

### Exceptions and non-applicability

- Functionality whose underlying operation itself depends on a continuous movement path (such as a freehand drawing board) is explicitly exempted by WCAG 2.2 `2.1.1`.
- Different control types (buttons, links, tabs, radio buttons, menus) should follow their own native HTML specifications or the corresponding WAI-ARIA APG patterns; do not mechanically copy a button's `Space` behavior onto links.

### Verification and coverage boundaries

- **Real-browser tests (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` and `tests/e2e/rule-explorer.async.spec.ts` verify, in real Chromium starting from the page entry with keyboard only (`Tab` / `Shift+Tab` / `Enter` / `Space`), the complete behavior of search, filtering, rule detail, related-rule navigation, index-failure retry, detail-failure retry, empty-result recovery, clearing the current selection, and not stealing focus when the user actively moves focus away while waiting asynchronously, asserting the active element and where the next `Tab` lands, item by item.
- **Dialog positive example (`browser`)**. `tests/e2e/handbook-examples.spec.ts` runs this rule's positive example directly in Chromium. It finds the dialog by its accessible name, starts from Cancel after opening, then presses `Tab`, `Tab`, `Shift+Tab`, `Shift+Tab` in sequence, with focus landing on Confirm, Cancel, Confirm, Cancel respectively. Each step checks the active button, document focus, and modal open state. It also verifies immediate reverse cycling after opening, background clicks being blocked, `Escape` or Cancel returning to the trigger button, and confirming removal focusing the list heading.
- **Static checks (`static`, `partial`)**: a positive `tabIndex`/`tabindex` (either literal form) is blocked by a selector, with paired fixtures in `fixtures/lint/`; visible focus and keyboard traps cannot be checked. An `outline: none` ban was tried and dropped because it flags compliant styles that provide an alternative focus indicator.
- **Scope boundaries and manual review (`manual`)**. Automation only spot-checks Rule Explorer and the fixed two-button dialog above. The product still needs walkthroughs on target browsers for focus visibility, the actual first/last order of dynamic controls, and the operating path after closing, plus verification with real assistive technologies.

## FE-A11Y-002 · Ensure displayed important status messages are programmatically determinable by assistive technologies {#fe-a11y-002}

**Level**: Mandatory · **Domain**: A11Y

Expose result counts, loading states, empty-result feedback, and request failures via appropriate ARIA status/alert semantics without stealing focus or causing noisy duplicate announcements.

### Requirements

1. When the interface visually presents the following important status changes to the user **without moving keyboard focus**, the message container must be given a semantic role or attribute that assistive technologies can programmatically determine:
   - **Query and filter result counts** (such as "3 rules matched in total");
   - **Asynchronous loading wait states** (such as "Loading FE-API-001 details…");
   - **No-matching-result feedback** (such as "No rules matching the conditions were found");
   - **Request-failure or validation-error feedback** (such as "Failed to load details: HTTP 500").
2. **Choose the announcement level appropriately**:
   - For result counts, loading states, empty results, and ordinary completion notices, prefer `role="status"` (implying `aria-live="polite"` and `aria-atomic="true"`; no need to restate them) or `aria-live="polite"`;
   - For blocking failure notices that need to alert the user immediately, use `role="alert"` (implying `aria-live="assertive"` and `aria-atomic="true"`).
3. **Avoid duplicate announcements and focus preemption**:
   - Do not forcibly steal keyboard focus from an input or button in order to trigger screen-reader announcement;
   - Do not wrap an entire rule list or long body text in an `aria-live` container, and do not nest `role="status"` / `role="alert"` redundantly on parent and child nodes, causing repeated announcements;
   - For high-frequency input scenarios, status text should be concise and restrained, avoiding multiple mutually interrupting announcements for every character typed.
   - When a loading `status` and an error `alert` coexist for the same region, writing one must clear the other (clear "Loading…" on failure, clear the old error on retry), so the two never announce in sequence and contradict each other.

### Rationale and typical failure consequences

WCAG 2.2 success criterion `4.1.3 Status Messages` (Level AA) points out: visual users can see at a glance that the area below the search box has changed to "0 rules found in total" or that "Loading failed" has appeared on the card on the right, but if these texts are merely ordinary `<div>` or `<span>` elements, blind and low-vision users using a screen reader have no way of knowing the page has changed.

Common failure consequences include:

- Showing "Loading failed" only through a color change or a non-semantic `<span>`, so assistive technologies notice nothing;
- Marking the entire detail panel as `aria-live="assertive"`, so every rule switch makes the screen reader read out hundreds of characters and interrupt the current operation;
- Forcibly calling `.focus()` on every query-result change, stealing focus from the search box so keyboard users lose input focus with every character typed.

### Positive example

```html
<!-- Result counts and filter feedback: announced politely, without stealing focus from the search box -->
<!-- role="status"/"alert" already imply aria-live and aria-atomic="true"; there is no need to restate them -->
<p id="results-status" role="status">当前显示 11 条正式规则（共 11 条）。</p>

<!-- Loading feedback and errors get different urgency -->
<div id="detail-status" role="status"></div>
<!-- The error container is an empty live region that stays mounted from the start: unhiding it and writing text in the same frame can go unannounced by some screen readers,
     so do not start it hidden; if it must be hidden, unhide first and write the text on the next frame -->
<div id="detail-error-banner" role="alert"></div>
```

The status reads “Showing 11 rules out of 11.”

### Negative example

```html
<!-- Violation 1: search results and errors are shown visually, but with no status role or live attribute at all -->
<div class="hint-text">未找到匹配的规则</div>
<div class="error-red-text">请求失败，请重试</div>

<!-- Violation 2: the whole long detail body stuffed into an assertive region, with a redundant nested role="status" -->
<section aria-live="assertive">
  <div role="status">正在加载...</div>
  <article><!-- Long rule body and code examples --></article>
</section>
```

The messages read “No matching rules,” “Request failed. Try again,” and “Loading…”

### Exceptions and non-applicability

- Distinguish the **WCAG 4.1.3 normative requirement** from **specific optional implementation techniques**: besides `role="status"` / `role="alert"`, a native `<output>` or a reasonably configured `aria-live` can equally satisfy the programmatically determinable requirement; teams should select based on their actual browser and assistive-technology compatibility strategy and not treat a single element as the only valid implementation.
- If the interface does not present a visual status message (for example, completely silent background cache warm-up), no extra status announcement is required; if an operation conveys its result by opening a controlled dialog and reasonably moving focus, handle it under the dialog pattern.

### Verification and coverage boundaries

- **Real-browser DOM and interaction tests (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` and `tests/e2e/rule-explorer.async.spec.ts` check in real Chromium that result counts, empty results, and loading states use `role="status"` and failure states use `role="alert"`, and assert that input and button focus is not unexpectedly preempted during search and loading-state transitions.
- **Strictly state unverified boundaries (`manual`)**: DOM and ARIA attribute checks can only prove that the programmatic semantic markup is in place. **At this stage no auditory announcement testing has been performed on real screen readers (NVDA, VoiceOver, JAWS, etc.), so it is strictly prohibited to claim that the screen-reader experience has been fully verified**; accessibility acceptance before release must add real assistive-technology testing.

## FE-A11Y-003 · Support reflow without two-dimensional scrolling at 320 CSS pixels {#fe-a11y-003}

**Level**: Recommended · **Domain**: A11Y

Design vertical-scrolling core pages to reflow cleanly down to 320 CSS pixels without horizontal overflow or lost functionality per WCAG 2.2 SC 1.4.10, using fluid Flex/Grid layouts with overflow guards. Reduced-motion handling is FE-A11Y-009.

### Requirements

Prefer letting content reflow with the available width, preserving complete information and functionality. When assessing against WCAG 2.2 AA, 1.4.10 applies to all relevant content and cannot be waived merely because this engineering recommendation is labeled "recommended". Understanding documents provide non-normative explanation. Responding to the reduced-motion preference is a separate design requirement, covered by `FE-A11Y-009` and tested separately.

1. **Reflow without two-dimensional scrolling at 320 CSS pixels**:
   - Core vertically scrolling pages at a `320px` CSS viewport width (corresponding to the common browser `400%` zoom scenario on a `1280px` viewport) should reflow into a clear one-dimensional vertical flow without losing information or interactive functionality, and the whole page must not produce a horizontal scrollbar (the criterion is `document.documentElement.scrollWidth <= document.documentElement.clientWidth`; `innerWidth` includes the classic scrollbar width and would let real overflow through, and this criterion cannot detect `overflow: hidden` clipping, so additionally check whether focus and key operations are clipped);
   - For top-level and content-area layouts, prefer CSS Grid, Flexbox, percentages, `minmax(0, 1fr)`, `min(100%, ...)`, and fluid wrapping (`flex-wrap: wrap`), and avoid hard-coding a fixed `width` / `min-width` greater than `320px` on main containers or buttons;
   - If a Flex/Grid item is stretched wide by long text, continuous identifiers, or a `<pre>` code block because of its automatic minimum size, allow it to shrink (for example `min-width: 0` / `min-inline-size: 0`) and combine `overflow-wrap: anywhere` or local `overflow-x: auto; max-width: 100%;` to control overflow;
   - For horizontally scrolling pages the same applies in the other direction: 1.4.10 looks at 256 CSS pixels of height, so do not check only the width direction; `visualViewport` can assist in checking the zoomed state.
2. **Do not block browser zoom**:
   - Never declare `user-scalable=no` in `<meta name="viewport">` or limit `maximum-scale` to `1`, ensuring low-vision users can freely magnify the page (corresponding to WCAG 1.4.4 Resize Text: text can be enlarged to 200% without loss of content or functionality; this and 1.4.10's 400% reflow are two independent criteria, and sources must cite both).
3. **Confine scrolling of local two-dimensional content**:
   - Code, table, or flowchart areas that must preserve two-dimensional relationships should be confined within a local scrolling container with `max-width: 100%; overflow-x: auto;`, avoiding dragging the outer document into whole-page two-dimensional scrolling; the scrollable container itself must be keyboard-reachable: add `tabindex="0"` and an accessible name (such as `role="region" aria-label="代码示例，可横向滚动"` for “Code example, scroll horizontally”), otherwise keyboard users cannot scroll that area (coordinate with `FE-A11Y-001`). But putting `role="region"` on every code block floods multi-block pages with landmarks: names must be distinguishable and the landmark count assessed; where needed, use `role="group"` + `aria-label` to keep the name without entering the landmark list, and verify what a screen reader announces.

**On narrow screens, first find what stretched the page wide.** Replace short samples with the longest file name, long translations, and the failure-retry area. Keep the local horizontal scrolling needed for table row/column correspondence, while filters, pagination, and error recovery must still wrap within the available width.

### Rationale and typical failure consequences

According to the formal WCAG 2.2 provision `1.4.10 Reflow` and its Understanding document, low-vision users often enable `400%` zoom in a desktop browser, at which point the effective content width of a `1280px` screen is exactly `320px` CSS pixels; if the page still maintains rigid multi-column or fixed pixel widths, users must drag the scrollbar back and forth for every line of text and easily lose their reading position.

Common violation consequences include:

- A multi-column layout not collapsing to a single column on narrow screens, or `min-width: 0` not being set, pushing the right-hand detail area and the "Clear/Submit" buttons outside the `320px` viewport;
- A single long link or code block without local `overflow-x: auto` and a word-breaking strategy, stretching the whole page into a horizontal scrollbar of hundreds of pixels;

### Positive example

```css
/* Fluid grid with min-width: 0 plus a narrow-screen breakpoint, ensuring single-column reflow at 320px with no whole-page horizontal overflow */
.workspace-grid {
  display: grid;
  grid-template-columns: minmax(18rem, 24rem) minmax(0, 1fr);
  gap: 1rem;
}

.panel-card {
  min-width: 0;
  overflow-wrap: anywhere;
}

.code-block {
  max-width: 100%;
  overflow-x: auto;
}
/* Corresponding markup: <div class="code-block" tabindex="0" role="region" aria-label="代码示例，可横向滚动">…</div> */

@media (max-width: 820px) {
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

### Negative example

```html
<!-- Violation: disabling user pinch zoom and browser zoom -->
<meta
  name="viewport"
  content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
/>
```

```css
/* Violation: fixed pixel widths and no wrapping guarantee whole-page horizontal overflow at 320px */
.workspace-grid {
  display: flex;
  width: 960px;
}

.toolbar-button {
  min-width: 360px;
  white-space: nowrap;
}
```

### Exceptions and non-applicability

- WCAG 2.2 `SC 1.4.10` exempts only parts that must rely on a two-dimensional layout to preserve meaning or operation. For example, in a table requiring horizontal comparison, ordinary explanatory text inside cells should still reflow. When code has semantic indentation or spatial alignment requirements, its meaning must be preserved; an ordinary long string cannot be exempted merely because it is written in a code block. Confine necessary horizontal scrolling locally and verify keyboard reachability.

### Verification and coverage boundaries

- **Real-browser tests (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` verifies in real Chromium that `Rule Explorer` satisfies `document.documentElement.scrollWidth <= document.documentElement.clientWidth` at both desktop `1280px` and narrow-screen `320px` CSS widths, and completes search filtering and detail loading in the `320px` viewport while checking that key operation button bounds do not exceed `320px`.
- **Manually check whether information is lost**. Insert long translated text, error summaries, and two numbers differing only in the last few digits. Check whether the complete value can be obtained, edits completed, and results seen. The absence of whole-page horizontal scrolling may still mean content has been clipped.
- **Uncovered boundaries and manual review (`manual`)**: existing E2E does not cover real `400%` browser zoom, Firefox, Safari, or physical mobile devices; product pages with complex layout must additionally add browser cases and manual multi-device walkthroughs.

## FE-A11Y-004 · Distinguish command menus, selects and editable comboboxes {#fe-a11y-004}

**Level**: Recommended · **Domain**: A11Y

Choose semantics from the task. Keep menu commands, persistent selections and editable suggestions distinct, with matching focus, keyboard and dismissal behavior.

### Requirements

First distinguish "execute a command", "save a value", and "find candidates while typing". Even if all three are drawn as a downward arrow, their keys and submission timing differ.

- **Command menu**. The trigger button has a name, `aria-haspopup="menu"`, and `aria-expanded` (the real expanded state, `"true"` when expanded); the overlay uses `role="menu"` and commands use `role="menuitem"` (checkable commands use `menuitemcheckbox`/`menuitemradio` with synchronized `aria-checked`). Following the APG pattern, use Enter, Space, or ↓ to open and enter the first item (↑ opens and enters the last item), use the up/down keys to move in a vertical menu, Home/End to go to the first/last item, Enter to execute, and Escape to collapse and return to the trigger; Tab collapses the menu and moves focus to the next focusable control — do not use Tab for item-by-item menu navigation. Remove menu items from sequential Tab navigation and move focus programmatically from the arrow-key handler; in the example, every menu item has `tabindex="-1"`, so items do not add sequential Tab stops. This focus-management approach is distinct from roving tabindex. Long menus add first-letter typeahead.
- **Fixed candidate values**. Prefer a labeled native `select`, preserving platform keyboard and mobile selection behavior. Separate selecting a value from executing an irreversible operation.
- **Editable suggestions (combobox)**. Make clear whether arbitrary text is allowed or only list items may be chosen. None of the semantic pieces is optional: the input has `role="combobox"` + `aria-expanded` + `aria-controls` (pointing to the overlay id) + `aria-autocomplete` (choose `list`/`both`/`none` according to behavior) + `aria-activedescendant` (pointing to the current active option id, with DOM focus staying in the input); the overlay has `role="listbox"`, options have `role="option"` and express selection with `aria-selected`. Declare what `aria-selected` means and keep it consistent across the component: either it follows the active option (the example below, in sync with `aria-activedescendant`) or it marks only the committed value — pick one and never mix them, or what a screen reader announces as "selected" will not match the value actually submitted. Browse with the up/down keys, confirm with Enter, and collapse in layers with Escape (first close the overlay; pressing again clears or exits). Do not intercept normal editing, pasting, or IME candidate selection. After filtering, first verify the active item still exists.

### Rationale and typical failure consequences

Building city selection as a set of menu commands loses the meaning of the current value. If every press of the down key auto-submits, users who only want to browse candidates keep sending requests.

### Positive example

Delivery method allows only fixed values, while invoice download directly provides a standalone command.

```html
<label for="delivery">配送方式</label>
<select id="delivery" name="delivery">
  <option value="pickup">门店自取</option>
  <option value="courier">快递</option>
</select>
<a href="/invoices/latest.pdf" download>下载最近一张发票</a>
```

For 配送方式 (delivery method), choose 门店自取 (store pickup) or 快递 (courier). The link downloads the latest invoice.

Editable combobox example (focus stays in the input, the active option is tracked with `aria-activedescendant`, and `aria-selected` follows the active option; the committed value is whatever the input/form holds):

```html
<label for="city">城市</label>
<input
  id="city"
  type="text"
  role="combobox"
  aria-expanded="true"
  aria-controls="city-listbox"
  aria-autocomplete="list"
  aria-activedescendant="city-opt-shanghai"
/>
<ul id="city-listbox" role="listbox" aria-label="城市候选">
  <li id="city-opt-shanghai" role="option" aria-selected="true">上海</li>
  <li id="city-opt-beijing" role="option" aria-selected="false">北京</li>
</ul>
<script>
  const cityInput = document.querySelector('#city');
  const cityListbox = document.querySelector('#city-listbox');
  function getCityOptions() {
    return [...cityListbox.querySelectorAll('[role="option"]')];
  }
  function activeCityIndex(options) {
    const id = cityInput.getAttribute('aria-activedescendant');
    return options.findIndex((option) => option.id === id);
  }
  function setActive(options, index) {
    const active = options[index];
    for (const option of options) {
      option.setAttribute('aria-selected', String(option === active));
    }
    if (active) cityInput.setAttribute('aria-activedescendant', active.id);
    else cityInput.removeAttribute('aria-activedescendant');
  }
  function setCityOpen(open) {
    cityListbox.hidden = !open;
    cityInput.setAttribute('aria-expanded', String(open));
    if (!open) setActive(getCityOptions(), -1);
  }
  // Give each city a stable, unique ID. Follow it across reorders and clear it on removal.
  const cityChanges = new MutationObserver(() => {
    const options = getCityOptions();
    setActive(options, activeCityIndex(options));
  });
  cityChanges.observe(cityListbox, { childList: true });
  cityInput.addEventListener('keydown', (event) => {
    if (event.isComposing) return; // never intercept IME candidate selection
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const options = getCityOptions();
      const index = activeCityIndex(options);
      const down = event.key === 'ArrowDown';
      setCityOpen(true);
      if (index < 0) setActive(options, down ? 0 : options.length - 1);
      else setActive(options, (index + (down ? 1 : -1) + options.length) % options.length);
    } else if (event.key === 'Enter' && !cityListbox.hidden) {
      event.preventDefault();
      const options = getCityOptions();
      const activeOption = options[activeCityIndex(options)];
      if (!activeOption) {
        setActive(options, -1);
        return;
      }
      cityInput.value = activeOption.textContent.trim();
      setCityOpen(false);
    } else if (event.key === 'Escape' && !cityListbox.hidden) {
      // Close the popup first and mark the key consumed; an outer drawer only
      // handles Escape that inner components did not consume (see FE-A11Y-008).
      // Pressing Escape again with the popup closed is left to the outer layer.
      event.preventDefault();
      event.stopPropagation();
      setCityOpen(false);
    }
  });
  // On unmount, call cityChanges.disconnect() and remove the keyboard listener.
</script>
```

城市 means “City.” The list of 城市候选 (city suggestions) offers 上海 (Shanghai) and 北京 (Beijing).

Command menu example (the trigger reports the expanded state, and the arrow-key handler moves focus programmatically among menu items as described above):

```html
<button type="button" aria-haspopup="menu" aria-expanded="false" id="more-actions">更多操作</button>
<div role="menu" aria-labelledby="more-actions" id="more-actions-menu" hidden>
  <button type="button" role="menuitem" tabindex="-1">导出</button>
  <button type="button" role="menuitem" tabindex="-1">归档</button>
</div>
<script>
  const menuButton = document.querySelector('#more-actions');
  const menu = document.querySelector('#more-actions-menu');
  const menuItems = [...menu.querySelectorAll('[role="menuitem"]')];
  // Every item is tabindex="-1" and removed from sequential Tab navigation;
  // the arrow-key handler moves focus programmatically within the menu.
  function setMenuOpen(open, focusIndex) {
    if (!open) {
      // Return focus to the still-visible trigger before hiding the focused item,
      // so focus does not fall back to document.body.
      menuButton.focus();
      menu.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      return;
    }
    if (menuItems.length === 0) {
      menu.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      return;
    }
    menu.hidden = false;
    menuButton.setAttribute('aria-expanded', 'true');
    if (focusIndex !== undefined) menuItems[focusIndex]?.focus();
  }
  // Click and Enter/Space (native button activation) open into the first item;
  // clicking again closes.
  menuButton.addEventListener('click', () => setMenuOpen(menu.hidden, 0));
  menuButton.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setMenuOpen(true, event.key === 'ArrowDown' ? 0 : menuItems.length - 1);
    }
  });
  menu.addEventListener('keydown', (event) => {
    const index = menuItems.indexOf(document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
    } else if (event.key === 'Tab') {
      // Leave Tab uncancelled to continue in document order after closing.
      setMenuOpen(false);
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? menuItems.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + menuItems.length) % menuItems.length;
      menuItems[next].focus();
    }
  });
  menu.addEventListener('click', (event) => {
    if (!event.target.closest('[role="menuitem"]')) return;
    setMenuOpen(false);
  });
</script>
```

更多操作 (more actions) opens a menu with 导出 (export) and 归档 (archive).

### Negative example

```html
<!-- The user has to pick a delivery option, but below there are only two non-focusable commands and nothing holds the chosen value. -->
<div role="menu" aria-label="配送方式">
  <div role="menuitem">门店自取</div>
  <div role="menuitem">快递</div>
</div>
```

门店自取 (store pickup) and 快递 (courier) are choices for 配送方式 (delivery method).

### Exceptions and non-applicability

Ordinary navigation may use an expand button and links without introducing a menu. If a combobox opens a dialog, move focus according to the dialog pattern; do not let `aria-activedescendant` point to an arbitrary overlay.

### Verification and coverage boundaries

`tests/e2e/handbook-examples.spec.ts` runs the examples in Chromium. It checks focus after Tab, Shift+Tab and Escape in the menu and keyboard selection after suggestions disappear, return, move or are removed.

Separately use the keyboard to open a command, browse then cancel, select and submit the form, then rapidly rewrite the query with an IME. Check the expanded state, current value, active item, and request count, and re-check the name and selection information actually read out by assistive technologies. Merely seeing the dropdown layer appear is not grounds for judging a pass.

## FE-A11Y-005 · Separate tab focus, activation and panel loading {#fe-a11y-005}

**Level**: Recommended · **Domain**: A11Y

Use one tab stop to enter a tab list and arrow keys to explore it. Activate slow panels explicitly and keep selection, panel visibility and focus in sync.

### Requirements

When a view shows one panel at a time, the APG tabs pattern may be adopted. Name the `tablist`, and cross-associate tabs and panels with `aria-controls` and `aria-labelledby`. The current item declares `aria-selected="true"`; hide the other panels so their controls do not enter the Tab order.

1. Tab entry usually lands on the currently active item. A horizontal group cycles with the left/right keys and a vertical group with the up/down keys; a vertical group declares `aria-orientation="vertical"`; `Home`/`End` move to the first/last item. Preserve natural scrolling on the other axis. After leaving the group, retain only one natural Tab stop for entering the group.
2. When there is no noticeable delay, activation may follow focus. When remote loading is needed, manual activation is preferable: move focus first, then confirm with Enter or Space. Present the focus outline and the selected marker separately.
3. After Tab leaves the group, it should be able to reach the current panel's content. When the start of the panel lacks focusable content, the panel itself may enter the Tab order (`tabindex="0"`, as in the plain-text panel below); when the panel already contains focusable elements, do not add `tabindex="0"` to the panel, avoiding an extra meaningless stop. On loading failure, retain the current tab, the notice, and the recovery entry point; late-arriving content must not overwrite the new panel.

### Rationale and typical failure consequences

Putting all tabs in the Tab order forces users to pass through them one by one. If every arrow key triggers a request, a user trying to move from the first item to the last is repeatedly interrupted by loading and errors along the way.

### Positive example

The following shows only a two-item, fixed, manually activated horizontal group. The browser focus outline indicates the keyboard position, and the "current" marker follows the selected item. The marker repeats the `aria-selected` information, so hide it from assistive technologies to keep tab and panel names stable. A reusable component also needs to give each instance a unique ID.

```html
<div role="tablist" aria-label="订单资料" id="order-tabs">
  <button type="button" id="summary" role="tab" aria-controls="summary-panel" aria-selected="true">
    摘要 <span aria-hidden="true">当前</span>
  </button>
  <button
    type="button"
    id="history"
    role="tab"
    aria-controls="history-panel"
    aria-selected="false"
    tabindex="-1"
  >
    变更记录 <span aria-hidden="true" hidden>当前</span>
  </button>
</div>
<section id="summary-panel" role="tabpanel" aria-labelledby="summary" tabindex="0">待复核</section>
<section id="history-panel" role="tabpanel" aria-labelledby="history" tabindex="0" hidden>
  昨日提交
</section>
<script>
  const list = document.querySelector('#order-tabs');
  const tabs = [...list.querySelectorAll('[role=tab]')];
  list.addEventListener('focusout', (event) => {
    if (!list.contains(event.relatedTarget)) {
      for (const item of tabs) {
        item.tabIndex = item.getAttribute('aria-selected') === 'true' ? 0 : -1;
      }
    }
  });
  for (const [index, tab] of tabs.entries()) {
    tab.onkeydown = (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? tabs[0]
          : event.key === 'End'
            ? tabs[tabs.length - 1]
            : tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      for (const item of tabs) item.tabIndex = item === next ? 0 : -1;
      next.focus();
    };
    tab.onclick = () => {
      for (const item of tabs) {
        const active = item === tab;
        item.tabIndex = active ? 0 : -1;
        item.setAttribute('aria-selected', String(active));
        item.querySelector('span').hidden = !active;
        document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
      }
    };
  }
</script>
```

Under 订单资料 (order details), the 摘要 (summary) tab shows 待复核 (awaiting review). The 变更记录 (change history) tab shows 昨日提交 (submitted yesterday). 当前 marks the current tab.

### Negative example

```js
// It looks switched, but assistive tech still sees the old tab as selected, and buttons in the old panel are still focusable.
tab.onclick = () => {
  tab.classList.add('selected');
  oldPanel.style.opacity = '0';
};
```

### Exceptions and non-applicability

Navigation between pages should retain links with addresses. Dynamically closable tabs also need a defined rule: focus moves to an adjacent item after deletion, and how to continue after the last item is deleted.

### Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` runs the above HTML in Chromium. Enter with Tab, press the right key and confirm focus changes while the selected item does not, activate with Space or Enter, and check the name, selection semantics, visible marker, and panel. After focus leaves the group the marker is retained, returning in reverse lands on the current item, and the arrow keys wrap around at both ends. `Home`/`End` land on the first/last item.

Downstream asynchronous components also need separate tests for slow responses, stale responses, and dynamic deletion, and verify with a real screen reader that the old panel is not read out and focus is not forcibly moved to the loading content.

## FE-A11Y-006 · Do not distinguish state by color alone; keep contrast clear in every theme {#fe-a11y-006}

**Level**: Mandatory · **Domain**: A11Y

Distinguish state with text or shape in addition to color, and check text and non-text contrast under each supported theme. Accessible names and programmatic state exposure are covered by FE-HTML-002.

### Requirements

Accessible names, roles, and programmatic state exposure are covered by `FE-HTML-002` (including Label in Name and adding the object in repeated rows); this rule covers only visual distinguishability: state not by color alone, and contrast meeting the thresholds in every theme.

Check the following requirements separately against the WCAG 2.2 AA target.

- Do not rely solely on red/green or light/dark color to distinguish failure, selected, and operable states. Provide text, shape, or another visible distinction at the same time; programmatic exposure of selected, expanded, and invalid states is covered by `FE-HTML-002`.
- Ordinary text must have a contrast ratio of at least `4.5:1` against its background, and large text at least `3:1`. Large means at least 18 point (≈24 CSS px), or at least 14 point and bold (≈18.66 CSS px), or an equivalent size meeting the standard's definition. Do not treat CSS pixels directly as points.
- Visual information needed to identify controls and states, and parts of graphics needed to understand content, must be at least `3:1` against adjacent colors where 1.4.11 applies. This does not impose the same threshold on every border. Sample light, dark, and post-interaction backgrounds separately.

### Rationale and typical failure consequences

A red dot alone meaning rejection is indistinguishable from approval once color is removed. Hint text that is clear on a light background may also become hard to recognize when overlaid on a dark selected row.

### Positive example

```html
<p>审核结果 <strong>未通过</strong>，请补充发票号码。</p>
<!-- Contrast sampling example (measured computed values; must be re-measured against the project's actual color values):
     Light-theme body text #1a1a1a / background #ffffff = 17.4:1; secondary text #595959 / #ffffff = 7.0:1
     Dark-theme body text #ffffff / background #1a1a1a = 17.4:1; secondary text #a3a3a3 / #1a1a1a = 6.9:1
     All exceed 4.5:1 for ordinary text. Contrast can be measured automatically by a checker; humans only judge whether the state distinction itself is right. -->
```

The message says “Review failed. Please provide the invoice number.” Readers can see the outcome in 未通过 (failed) even without color.

### Negative example

```html
<!-- Rejection is shown only by a red dot — same shape as the pass mark — and the text never states the result. -->
<p>审核结果 <span style="color: red">●</span></p>
```

After 审核结果 (review result), only a colored dot indicates the outcome.

### Exceptions and non-applicability

1.4.3 has explicit exemptions for text inside inactive controls, pure decoration, logotypes, and the like. 1.4.11 has different boundaries for inactive components and controls whose appearance is entirely determined by the user agent and unmodified by the author. Do not exempt the adjacent body text explaining the reason merely because one button is disabled.

### Verification and coverage boundaries

Switch states with the keyboard and measure colors after background compositing separately for text and graphics. Spot-check both themes, focus, hover, error, and selected rows. Contrast values may be measured automatically with a checker and sampling records retained; once the tool measures compliance, humans only judge whether state distinctions rely on more than color.

## FE-A11Y-007 · Keep touch targets usable when the virtual keyboard opens {#fe-a11y-007}

**Level**: Recommended · **Domain**: A11Y

Check target size or spacing, provide a non-drag alternative and verify the active field, errors and submit controls on a real phone.

### Requirements

Mobile pages should let users select the correct operation without shrinking the page. Judge a target by its actual hit area, not by the icon's size. Long forms need to stay scrollable all the way to the last field, the error explanation, and the submit action. A fixed bottom bar adjusts with the available space and must not cover the focused element or required operations.

When assessing against WCAG 2.2 AA, judge the following conditions item by item; do not lower the applicable criteria because of this rule's engineering-recommendation level.

- Under 2.5.8, pointer targets are usually at least `24 × 24` CSS pixels. When using the spacing exception, draw a circle of 24 CSS pixels diameter centered on each undersized target's bounding box; it must not intersect other targets or the corresponding circles of other undersized targets. There are also equivalent-control, inline, user-agent-control, and essential exceptions.
- For functionality that depends on dragging, 2.5.7 requires a single-pointer, no-drag implementation, such as Move up / Move down buttons. Supporting only a keyboard shortcut cannot substitute for this path.
- 2.4.11 requires that a component receiving keyboard focus not be entirely obscured by author-created content. Engineering walkthroughs additionally cover the soft keyboard appearing, the candidate bar, portrait/landscape switching, and magnified display, striving to fully reveal operations and errors. Soft-keyboard techniques: use `dvh` rather than `100vh` for container height and allow content to scroll (see `FE-CSS-007`), leave `scroll-margin-bottom` on form fields and the submit button to avoid the fixed bottom bar, and use `visualViewport` where necessary to listen for visible-area changes and adjust the bottom bar position; the real-device verification checklist must cover scrolling to the last item after the soft keyboard appears, with the error explanation and submit action both reachable.

### Rationale and typical failure consequences

A fixed bottom bar covers the last row: in a desktop screenshot the control is still in the viewport, but on a phone, once the on-screen keyboard opens, the submit button can no longer be scrolled into view. Nearby icons may also cause "Modify" to be mis-tapped as "Delete".

### Positive example

The following provides focusable reordering entry points. The actions bind to the same reordering logic as dragging, and the first/last buttons are handled according to availability. For the soft keyboard: the editing container uses `dvh` and stays scrollable, and fields and the submit button keep `scroll-margin-bottom` clear of the fixed bottom bar.

```html
<button type="button" class="move" aria-label="上移 发票 B">上移</button>
<button type="button" class="move" aria-label="下移 发票 B">下移</button>
```

The buttons read 上移 (move up) and 下移 (move down). Each accessible name identifies 发票 B (invoice B).

```css
.move {
  min-inline-size: 2.75rem;
  min-block-size: 2.75rem;
}
/* Soft keyboard: size the container by dynamic viewport height, keep it
   scrollable, and reserve room for the bottom bar. */
.edit-screen {
  min-block-size: 100dvh;
  overflow-y: auto;
  padding-bottom: calc(4.5rem + env(safe-area-inset-bottom));
}
.edit-screen :is(textarea, button[type='submit']) {
  scroll-margin-bottom: 5rem; /* focus scrolling clears the fixed bottom bar */
}
```

### Negative example

```css
/* Assumes each adjacent action can only be hit on its own tightly packed 14px square, with no larger equivalent target. */
.row-actions {
  display: flex;
  gap: 0;
}
.row-actions button {
  width: 14px;
  height: 14px;
  padding: 0;
}
.edit-screen {
  height: 100vh;
  overflow: hidden;
}
.fixed-bottom-bar {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
}
```

```html
<!-- Violating structure: fixed bottom bar + non-scrollable container; once the soft keyboard opens, the submit button sits under the bottom bar and can't be scrolled into reach -->
<div class="edit-screen">
  <form>
    <label>备注 <textarea></textarea></label>
    <div class="fixed-bottom-bar">
      <button type="submit">提交</button>
    </div>
  </form>
</div>
```

备注 labels the notes field. 提交 means “Submit.”

### Exceptions and non-applicability

If dragging is essential to the functionality itself, or is determined by the user agent and unmodified by the author, check against the corresponding 2.5.7 exceptions. The positive example's size is only a project-chosen value; do not treat `2.75rem` as a universal fixed-pixel standard: at a root font size of 16px, 2.75rem = 44px, and when the root font size changes, convert by the actual value and check whether it is still ≥24 CSS px.

### Verification and coverage boundaries

Choose the target device and input method, scroll to the last item, enter a long text and trigger an error, then correct and submit. Adjust the order by dragging and by single clicks respectively, and check the same record's position. Record the device, browser, screen orientation, and actual hit area. Testing only a 320-pixel viewport cannot substitute for the above steps.

## FE-A11Y-008 · Choose drawer focus behavior based on background availability {#fe-a11y-008}

**Level**: Recommended · **Domain**: A11Y

Use modal behavior only when background interaction is blocked. Keep non-modal panels reachable without trapping focus and return focus safely on dismissal.

### Requirements

First answer "can the list still be operated after opening?" A detail sidebar that needs to be compared against the list at the same time should keep the background usable, letting users enter and leave through the normal Tab order. A modal drawer that covers the page and requires completing a selection first follows `FE-A11Y-001`: a named dialog, background blocking, initial focus, bidirectional cycling, and focus restoration on close.

- The expand button reflects the real state with `aria-expanded` and points to the controlled region with `aria-controls` (non-modal expansion belongs to the Disclosure pattern; do not apply modal-dialog focus cycling). Escape convention: attach the listener to a common ancestor covering both the trigger button and the sidebar, so pressing Escape while focus is on the trigger button also collapses it; inner components such as an embedded combobox consume Escape first (collapsing their own overlay and calling `preventDefault`), and the drawer only handles Escape not consumed by an inner layer, consistent with the layering in `FE-A11Y-004`. Before collapsing, if focus is still inside the non-modal region about to be hidden, move it to the trigger or the next available position. If focus has already moved elsewhere, do not steal it back.
- Cancel, Escape, permitted backdrop clicks, and route changes all follow the same draft-handling convention. Clearly distinguish "discard changes" from "clear already-effective conditions".
- When breakpoints change, release background restrictions and scroll locks left by the old modal, avoiding two copies sharing IDs or each maintaining its own draft. After closing, re-check that the focus target is still usable.

### Rationale and typical failure consequences

A desktop drawer is merely side-by-side content, yet it traps Tab in a cycle, so users cannot return to the list to compare data. Conversely, on a narrow screen only a backdrop is laid over, and the keyboard can still trigger approval beneath the backdrop.

### Positive example

This is an always-non-modal, single-instance sidebar. The button stays in the document; after expanding, the next step can enter the sidebar, and the background remains operable.

```html
<div id="details-drawer">
  <button type="button" id="toggle" aria-controls="details" aria-expanded="false">订单详情</button>
  <aside id="details" aria-label="订单详情" hidden>
    <p>订单 A17 正在复核。</p>
    <button type="button" id="close">收起详情</button>
  </aside>
</div>
<script>
  const drawer = document.querySelector('#details-drawer');
  const toggle = document.querySelector('#toggle');
  const details = document.querySelector('#details');
  function setExpanded(open) {
    if (!open && details.contains(document.activeElement)) toggle.focus();
    details.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => setExpanded(details.hidden);
  details.querySelector('#close').onclick = () => setExpanded(false);
  // Attach the Escape listener to the common ancestor of trigger and sidebar, so it collapses from either place;
  // if an inner component (e.g. a combobox) consumes it first via preventDefault, the drawer stays open
  drawer.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (details.hidden) return;
    if (details.contains(document.activeElement) || document.activeElement === toggle) {
      setExpanded(false);
    }
  });
</script>
```

订单详情 (order details) opens a panel that says “Order A17 is under review.” 收起详情 closes the panel.

### Negative example

```html
<!-- Declared modal, yet the background still works; slid off-screen, its buttons are still reachable by Tab. -->
<div role="dialog" aria-modal="true" style="transform: translateX(100%)">
  <button type="button">应用筛选</button>
</div>
```

应用筛选 means “Apply filters.”

### Exceptions and non-applicability

A fixed sidebar need not simulate a dialog. If a confirmation dialog opens inside the drawer, only the topmost modal takes over the keys, and closing the confirmation should return to a reasonable position inside the drawer.

### Verification and coverage boundaries

Use the keyboard to open the sidebar from the list, move to the close button and press Escape, then open it again and move focus to the background. Check where focus lands in both cases when it collapses. After switching the layout to modal, verify one Tab and one Shift+Tab cycle at each end, that the background is not clickable, and that closing restores scrolling and focus. Breakpoint and nesting behavior must be tested against the specific component.

## FE-A11Y-009 · Respect prefers-reduced-motion and degrade non-essential animation {#fe-a11y-009}

**Level**: Recommended · **Domain**: A11Y

Gracefully tone down non-essential animations, parallax and smooth scrolling when prefers-reduced-motion is active, in both CSS and JavaScript-driven motion.

### Requirements

1. **Respect the `prefers-reduced-motion` user preference**:
   - Any CSS motion involving translation, scaling, parallax, continuous rotation, elastic entrances, or `scroll-behavior: smooth` should be explicitly degraded under `@media (prefers-reduced-motion: reduce)` (shorten or cancel non-essential motion and make smooth scrolling immediate), while preserving positioning, visibility, and interaction state; do not unconditionally override `transform` when it is used for positioning or state;
   - JavaScript-triggered scrolling or frame animation (such as `element.scrollIntoView` or `requestAnimationFrame` motion) should likewise first detect the user preference through `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and fall back to instant switching. The JS `behavior: 'instant'` must be paired with CSS-side reduce degradation (the double insurance in the example below); do not rely on a single point: some older engines once treated `instant` as `auto`, and only synchronous CSS-side degradation covers that.

Reflow at 320px and not blocking zoom are covered by `FE-A11Y-003` and tested separately from this rule.

### Rationale and typical failure consequences

For users sensitive to vestibular motion or prone to motion sickness, large translations, scaling, and parallax that do not respond to `prefers-reduced-motion: reduce` directly cause dizziness and discomfort. A common violation is a page header or drawer panel with hard-coded long translation animation and `scroll-behavior: smooth`: even after the user checks "reduce motion" in the operating system, they are still forced through intense sliding animation.

### Positive example

```css
/* Smooth transitions only when reduced motion is off, with an explicit reduced-motion fallback */
html {
  scroll-behavior: smooth;
}

.drawer-panel {
  transition:
    transform 200ms ease-out,
    opacity 180ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  .drawer-panel {
    transition-duration: 0.01ms;
  }
}
```

```ts
export function scrollTargetIntoView(target: HTMLElement): void {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  target.scrollIntoView({
    // Note: 'auto' obeys CSS scroll-behavior, so with global smooth it still scrolls
    // smoothly; use 'instant' for an immediate jump, paired with the CSS reduced-motion fallback above
    behavior: prefersReducedMotion ? 'instant' : 'smooth',
    block: 'nearest'
  });
}
```

### Negative example

```css
/* Violation: large, continuous movement that ignores prefers-reduced-motion: reduce */
.hero-banner {
  animation: slide-bounce 2.4s ease-in-out infinite;
}

@keyframes slide-bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-28px);
  }
}
```

### Exceptions and non-applicability

- Enabling `prefers-reduced-motion: reduce` does not mean disabling all visual feedback: non-translating, non-flashing status text, focus outlines, and static loading indicators should remain clearly visible. A minimal opacity fade may stay too (such as the near-instant `opacity` transition in the example), but do not use that opening to smuggle translation or scaling back in.

### Verification and coverage boundaries

- **Uncovered boundary and manual review (`manual-only`)**: the `Rule Explorer` sample currently introduces no translation animation, and this repository has no automated tests for `prefers-reduced-motion: reduce` degradation; business pages with motion must add `reducedMotion: 'reduce'` browser cases and manual walkthroughs. The CSS example only shortens transition duration, preserving positioning and state expressed through `transform`; cancel purely decorative continuous animation under `reduce`, and explicitly preserve the final state of animation that conveys functional state.

## FE-UX-001 · Preserve essential context and provide a recovery entry on recoverable errors {#fe-ux-001}

**Level**: Recommended · **Domain**: UX

Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery.

### Requirements

1. When a **recoverable error** occurs while the page loads an index or detail or submits a retryable operation (such as network interruption, timeout, temporary HTTP `500` / `503`):
   - **Preserve the current essential context**: preserve the keywords the user has entered, the active filter conditions, and the identifier of the target being viewed; do not reset the whole page or discard user input because of one loading failure;
   - **Provide a clear recovery entry**: directly in the error prompt area, provide a clickable, keyboard-operable "Retry" button (declaring `type="button"`), without requiring the user to refresh the whole browser page;
   - **Thoroughly eliminate the error state after successful retry**: after successful recovery, the error prompt and error styling must be cleared and the latest valid content displayed.
2. **Clearly distinguish "no matching results" from "request failed"**:
   - When there are no matching results, tell the user the current conditions hit no entries and provide adjustment entries such as "Clear filter conditions";
   - When the request fails, clearly state that a loading error occurred (distinguishing concise causes: network/HTTP/response body/data abnormality) and provide a "Retry" entry; do not falsely report "no data yet" when the request failed.

**First distinguish initial failure from refresh failure.** When a refresh fails under the same permissions and query, if reusing old data is allowed, clearly mark the last successful time, the failure prompt, and the retry entry. When the query or identity has changed, withdraw results that no longer apply; in particular, the previous account's data must not be reused.

### Rationale and typical failure consequences

If a frontend page handles all exceptions as "clear all state and show no data yet", or wipes away the query terms and filter conditions the user just entered after an error, it creates obvious experience and cognitive obstacles:

- the user mistakenly believes the target rule or business data truly does not exist, rather than the service being temporarily unavailable;
- after brief network jitter the user is forced to repeatedly re-enter filter conditions or manually refresh the whole page;
- after a successful retry the old red error bar still remains on the UI, leaving the user unable to judge whether the current data is trustworthy.

### Positive example

The example below is the target shape, simplifying the recovery logic of `examples/rule-explorer/src/view.ts` and `examples/rule-explorer/src/controller.ts` and omitting error-container reuse and styling. Note the field name differs from the current sample: its `ExplorerErrorState` has only `message`, sourced in part from raw `error.message`, so its publicness is not guaranteed by the type. Before adopting this example, produce a `publicMessage` containing only public copy in the adapter layer and update the type accordingly; do not copy the field name and expect it to compile as-is. Retry truly calls `controller.retrySelectedRule()` and attaches actual fallback handling for unexpected rejections; see `tests/unit/async-controller.test.ts` and `tests/e2e/rule-explorer.async.spec.ts` for full runtime verification:

```ts
// Minimal local types so this example stands alone; convert at the adapter layer
// when aligning with the current sample's field names (see the note above)
interface ExplorerState {
  query: string;
  levelFilter: string;
  selectedRuleId: string | null;
  detailError: { publicMessage?: string } | null;
}
interface RuleExplorerController {
  retrySelectedRule(): Promise<void>;
  getState(): ExplorerState;
  clearFilters(): void;
}

// 1. Detail-load failure branch: keep state.query, state.levelFilter, and state.selectedRuleId, and provide a keyboard-operable retry button
function renderDetailErrorPanel(
  container: HTMLElement,
  state: ExplorerState,
  controller: RuleExplorerController,
  detailHeading: HTMLElement,
  onUnexpectedError: (error: unknown, context: string) => void
): void {
  if (state.detailError === null) {
    container.hidden = true;
    container.replaceChildren();
    return;
  }

  container.hidden = false;
  const message = document.createElement('p');
  // Use only user-facing copy (following the public-copy field guidance in FE-UX-008); do not concatenate raw error information
  message.textContent = `加载规则详情失败：${state.detailError.publicMessage ?? '请稍后重试'}`;

  const retryBtn = document.createElement('button');
  retryBtn.type = 'button';
  retryBtn.textContent = '重试加载当前规则';
  retryBtn.addEventListener('click', () => {
    // Focus intent: move focus only if the user did not move it during the
    // retry. If they deliberately moved focus or clicked elsewhere while waiting,
    // the intent is cancelled and completion must not steal it back (FE-A11Y-001).
    let focusIntent = true;
    const cancelIntent = (event: Event): void => {
      if (event.target !== retryBtn) focusIntent = false;
    };
    document.addEventListener('focusin', cancelIntent);
    document.addEventListener('pointerdown', cancelIntent);
    controller
      .retrySelectedRule()
      .then(() => {
        if (!focusIntent) return;
        if (controller.getState().detailError === null) {
          // Retry succeeded and the error area is gone: move focus to the
          // detail heading with tabindex="-1".
          detailHeading.focus();
        } else {
          // Retry failed again: the error area re-rendered and the old button
          // was removed, so move focus to the new retry button instead of
          // letting it fall back to body with the removed button.
          const nextRetry = container.querySelector('button');
          if (nextRetry instanceof HTMLButtonElement) nextRetry.focus();
        }
      })
      .catch((error: unknown) => {
        onUnexpectedError(error, 'retry-detail');
      })
      .finally(() => {
        document.removeEventListener('focusin', cancelIntent);
        document.removeEventListener('pointerdown', cancelIntent);
      });
  });

  container.replaceChildren(message, retryBtn);
}

// 2. Handle the empty-result branch separately: show it only when the index is healthy and filteredRules is empty, with a way to reset the filters
function renderEmptyFilterResult(
  container: HTMLElement,
  controller: RuleExplorerController,
  searchInput: HTMLInputElement
): void {
  const hint = document.createElement('p');
  hint.textContent = '未找到符合当前检索与筛选条件的规则';

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = '清空筛选并恢复列表';
  resetBtn.addEventListener('click', () => {
    controller.clearFilters();
    // Move focus to the search box only because the user just activated this button and it disappears with the empty-result area;
    // programmatically clearing filters must not steal focus unconditionally (see FE-A11Y-001).
    searchInput.focus();
  });

  container.replaceChildren(hint, resetBtn);
}
```

The error starts with “Couldn’t load rule details” and defaults to “Try again later.” 重试加载当前规则 retries the current rule. When no rules match the search and filters, 清空筛选并恢复列表 clears the filters and restores the list.

### Negative example

```ts
// Violation: clearing the search box and selection state when the detail load fails, disguising the fault as "no results"
catch {
  state.query = '';
  state.levelFilter = 'ALL';
  state.selectedRuleId = null;
  state.rules = [];
  renderMessage('暂无符合条件的规则');
}
```

暂无符合条件的规则 means “No matching rules.”

### Exceptions and non-applicability

- Authentication challenges (`401`) and access refusals (`403`) are handled by separate routing; see `FE-API-005`. `404` may mean the resource was not found or the server is unwilling to disclose it, and permanent deletion cannot be asserted. `410` indicates the resource is no longer available and the situation is very likely permanent. Choose paths such as returning to a list according to permissions and contract.
- For funds/submission write interfaces without idempotency-key protection, a one-click blind retry should not be offered on timeout or unknown response; the operation outcome must be checked first.
- Sensitive input fields such as passwords, SMS verification codes, and private keys may be actively cleared after validation failure per security constraints, and should not remain in plaintext or be written to local storage for the sake of preserving context.

### Verification and coverage boundaries

Refresh from existing data to failure, then retry and obtain a legitimate empty array. Confirm the old rows, old total, and error are cleared together, the input is still there, and the user can reset conditions. If focus is moved away while waiting, after recovery it stays where the user chose.

- **Unit tests and browser tests (`unit` + `browser`)**: `tests/unit/async-controller.test.ts` and `tests/e2e/rule-explorer.async.spec.ts` inject failure responses and verify the search term, filter conditions, and selected rule are not lost, clicking or keyboard-triggering retry truly re-issues the request, and the error state is cleared after successful retry; `tests/e2e/rule-explorer.real.spec.ts` verifies empty-result and error-state wording and recovery entries are clearly distinguished.
- **Manual review boundary (`manual`)**: static tools cannot judge whether a class of interface error is suitable for retry or whether a field is sensitive; this must be confirmed item by item in requirements and code review.

## FE-UX-002 · Business form submissions must provide understandable validation, field-error association, in-flight feedback, and duplicate submission protection {#fe-ux-002}

**Level**: Mandatory · **Domain**: UX

Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security.

### Requirements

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

### Rationale and typical failure consequences

Business forms are the core entry point for users to enter information and trigger data changes. Without clear error association, status feedback, and duplicate-prevention mechanisms, frequent online experience and data incidents directly result:

- relying only on a red border or a single "parameters invalid" error at the top, visually impaired users, users with color-vision deficiency, and long-form users simply cannot find which input box is wrong;
- on a weak network, clicking "Save" gives no loading feedback, the user thinks the click did not register and clicks three or four times in a row, and if the frontend has no submission lock and the backend has no idempotency protection, duplicate orders or dirty data result;
- the server returns `422` due to a field conflict or the network jitters and times out, and the frontend directly calls `form.reset()` to clear the whole form, losing minutes of user entry;
- on submission failure, resetting `isSubmitting` is omitted in the `catch` branch, the submit button becomes permanently unusable, and the user can only refresh the page to retry.

### Positive example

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

### Negative example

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

### Exceptions and non-applicability

- Immediate search boxes or filter condition bars with no write side effects need no submission duplicate-prevention lock, but should follow `FE-ASYNC-001` to prevent stale queries overwriting current filter results.
- Security-sensitive fields such as passwords, SMS/email one-time passcodes (OTP), and payment security codes are allowed, and usually should, be actively cleared following security policy after validation or submission failure, rather than forcibly preserving plaintext input.
- If native browser constraint-validation bubbles are used as the default scheme for an extremely simple internal tool, their customizability, assistive-technology readability, and ability to echo back custom server errors must still be evaluated.

### Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` extracts the form and handling logic from this rule. Chromium contrasts: validation failure sends no packet, consecutive submissions send only once, the original value is preserved after field rejection, creation is confirmed after correction, and re-sending is forbidden after a lost receipt. The negative example shows two write requests and input loss. The test uses a local HTTP interface and does not actually deliver email.

Product acceptance criteria additionally check cross-field error summaries, focus ownership after the user leaves, cross-tab duplicate prevention, actual server records, and real screen-reader experience.

## FE-UX-003 · Make the current task, object and next action easy to identify {#fe-ux-003}

**Level**: Recommended · **Domain**: UX

Name the object and effect of each action. Keep required conditions and consequences visible and remove decoration that obscures the decision.

### Requirements

First mark out the object the user is handling, its current state, and what can be done next. Place amounts, scope, limits, and consequences that affect the decision near the corresponding action. Distinguish the three action scopes — page, group, and single row — avoiding multiple "OK" buttons whose targets cannot be identified appearing simultaneously.

- Use a business verb for the primary action, for example "Submit for review". Save draft, cancel, and delete should each state their consequences, and dangerous actions must not be hard to distinguish from the most common action.
- Keep field labels, units, required markers, and failure-recovery prompts. Delete sentences that merely restate the button, badges with no state meaning, and decorative groupings that break up continuous content. Metrics, cards, and badges may be kept when they have comparison, grouping, or state-identification value.
- In review, distinguish task defects, accessibility problems, design-system conventions, and personal preference. Point out "the two Save buttons cannot be distinguished as to which orders they will submit" and the reproduction path; a preference for corner radius or a certain color scheme cannot alone be judged a defect.

### Rationale and typical failure consequences

Both the top of the edit page and the bottom of the modal say "Save". The user thinks they are only changing a note, but submits the whole order for review. Adding a paragraph of explanation is also unlikely to let someone operating in a hurry reliably distinguish the two entries.

### Positive example

```html
<form action="/orders/A17" method="post" aria-labelledby="review">
  <h2 id="review">订单 A17 · 待提交</h2>
  <p>提交后进入财务复核，复核期间不能修改明细。</p>
  <label>复核备注 <input type="text" name="note" /></label>
  <!-- Main submit first: implicit submission via Enter in a field triggers the first submit button,
       so the default action is submit-for-review, not save-draft; if the product wants draft-saving by default, swap the order and say so explicitly -->
  <button type="submit" name="intent" value="review">提交复核</button>
  <button type="submit" name="intent" value="draft" formnovalidate>保存草稿</button>
</form>
```

Order A17 awaits submission. The notice explains that finance will review it and users cannot change line items during review. 复核备注 labels the review note. 提交复核 submits the order for review and 保存草稿 saves a draft.

The buttons belong to the same form. The server distinguishes draft from submission for review by intent, separately validating fields allowed to be missing and operation permissions. The default submission behavior is already determined by button order (Enter triggers submit for review); changing the order changes the default action and must be reviewed in sync. Adding `aria-labelledby` to a `form` makes it a landmark; on multi-form pages the number of landmarks must be evaluated to avoid landmark proliferation.

### Negative example

```html
<h2>智能操作中心</h2>
<p>请点击下方按钮完成您希望进行的操作。</p>
<button type="button">确定</button>
<button type="button">确定</button>
```

The heading reads “Smart operations center.” The instruction says “Click a button below to do what you want.” Both buttons say 确定 (OK).

### Exceptions and non-applicability

Parallel tasks may each have one clear action entry. High-density operator consoles for experienced users may keep a compact layout, but key actions must not be distinguishable only by hover explanations.

### Verification and coverage boundaries

Give a first-time user two tasks: "only save the draft, do not submit for review" and "submit A17 to Finance". Record whether they can state the object and consequences before executing, then check the real state. This evaluation depends on the business flow and cannot be adjudicated by card count or screenshot style.

## FE-UX-004 · Protect unsaved edits when users cancel or leave {#fe-ux-004}

**Level**: Recommended · **Domain**: UX

Compare the editable values with the last confirmed snapshot. Cover in-app navigation and dismissal paths, and use browser unload prompts only as a limited fallback.

### Requirements

For create pages use the initial default values, and for edit pages use the loaded authoritative record, to establish the comparison baseline for editable fields respectively. Compare only by the equivalence semantics the interface allows. After successful saving, update the baseline with the server-confirmed data. Fields changed again after submission must still be preserved.

Use one shared leave check for cancellation, drawer closing, browser back, in-app navigation, and switching objects. When there are changes that may be lost, state which object's content will be lost and provide paths to continue editing and to explicitly abandon. Choosing to continue editing should stay in place and restore focus. When the save outcome is unconfirmed, separately preserve a check entry.

Register `beforeunload` only when there is genuine risk. It may not fire (mobile is especially unreliable, and without prior user interaction with the page — sticky activation — there may be no prompt at all), and the prompt text is controlled by the browser. Long forms needing recovery should save drafts in advance where allowed, isolated by user and record, with expiry and cleanup policies set. Sensitive values such as passwords must not be saved for recovery convenience.

### Rationale and typical failure consequences

Initial loading also triggers field-change events. Judging dirtiness by touch count makes the user receive a warning on every return, gradually ignoring genuine risk. Unconditionally setting a late save receipt to "clean" loses the next edit.

### Positive example

The following is the in-app leave check for a single note field. The example compares by interface equivalence semantics: after server normalization (such as trim), if the input box still holds the submitted value, the normalized result is written back, avoiding exact comparison immediately judging it dirty. Only one save is allowed.

```js
// This fragment assumes the page provides note (the input), original (the loaded
// authoritative record), and saveNote (the save request; on failure it throws and
// the caller shows the error). Only one save at a time, as noted above.
let confirmed = original.note;
let saving = false;
function shouldBlockLeave() {
  return saving || note.value !== confirmed;
}
function afterSave(submitted, accepted) {
  confirmed = accepted.note;
  // When the server applied normalization such as trim and the user has not edited
  // since, write back into the input; a value edited again during saving is not
  // overwritten and still counts as an unsaved change.
  if (note.value === submitted) note.value = accepted.note;
  updateLeaveGuard(shouldBlockLeave());
}
// Registration timing: refresh the guard when editing starts and when saving
// starts and ends — not only after a successful save, or nobody has registered
// beforeunload while the user is editing or a save is in flight.
note.addEventListener('input', () => updateLeaveGuard(shouldBlockLeave()));
async function onSave() {
  if (saving) return;
  saving = true;
  updateLeaveGuard(true); // leaving mid-save risks losing the edit too
  const submitted = note.value;
  try {
    afterSave(submitted, await saveNote(submitted));
  } finally {
    saving = false;
    updateLeaveGuard(shouldBlockLeave()); // Save failed and edits remain: the guard stays registered
  }
}
// Minimal beforeunload pattern: register only when there is a real risk of loss;
// the prompt text is controlled by the browser. Re-adding the same function is
// deduplicated by the browser, so listeners do not stack.
function updateLeaveGuard(block) {
  if (block) {
    window.addEventListener('beforeunload', preventLeave);
  } else {
    window.removeEventListener('beforeunload', preventLeave);
  }
}
function preventLeave(event) {
  event.preventDefault(); // in modern browsers, preventDefault is what triggers the prompt
  event.returnValue = 'unsaved'; // legacy triggering needs a non-empty truthy value; '' does not trigger, and the browser still controls the text
}
```

### Negative example

```js
// The user already made a second edit during saving, yet the first receipt cleared the leave protection.
await save(draft);
dirty = false;
window.onbeforeunload = null;
```

### Exceptions and non-applicability

Immediate filtering with no write side effects can usually be closed directly. Editors with confirmed autosave that can be recovered from version history may omit repeated confirmation, but should show save progress and failure state.

### Verification and coverage boundaries

Separately perform: no editing, edit then restore, edit then cancel, edit again during submission, save failure, and account switching. Compare against the actual save records, current input, and leave prompts. On mobile, additionally verify recovery after switching to the background; do not treat a prompt popping up once as the draft having been persisted.

## FE-UX-005 · Bind selection to records and show the scope of bulk actions {#fe-ux-005}

**Level**: Mandatory · **Domain**: UX

Keep selected IDs stable through sorting. Tell users whether they selected the current page or all matches and verify the final target set before acting.

### Requirements

Once a record is checked, it stays selected no matter how ascending/descending sort or a refresh moves its row. Store the set by stable business identifiers that are unique within the scope. Give each checkbox a name that identifies its object, and have the header show the sorted column and direction. For ordinary data tables, prefer keeping native header associations, and provide a keyboard-accessible button for the sort action.

- Distinguish "20 items selected on this page" from "all 327 matching results selected". The former acts only on currently selectable items, and partial selection must correctly express the mixed state. The latter needs a verifiable server-side query scope, exclusions, and total-count semantics.
- When paging, re-filtering, or visible permissions change, either clear the selection as agreed or explicitly show how many selections are still retained and provide a way to cancel them. Items that have lost authorization must not keep being submitted as valid targets.
- Check the objects and count before executing. Freeze the scope at submission. If the matching set is only computed at execution time, make clear it will include records that match later. Handle partial success per `FE-API-006`.

### Rationale and typical failure consequences

The user selects order B in the first row, then sorts by ID. If the system only remembers "the first row", the confirmation dialog still shows "one item", but the order actually closed in bulk becomes order A.

### Positive example

Below is a single-page, single-instance selection list. Order numbers are unique, and the preview lists identifiers in current visible order. When the two row DOM nodes move, the checkboxes move with their records.

```html
<table id="orders">
  <caption>
    待复核订单
  </caption>
  <thead>
    <tr>
      <th scope="col"><input type="checkbox" id="select-page" aria-label="选择本页全部订单" /></th>
      <th scope="col" aria-sort="descending"><button type="button">订单号</button></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><input type="checkbox" value="B" aria-label="选择订单 B" /></td>
      <th scope="row">B</th>
    </tr>
    <tr>
      <td><input type="checkbox" value="A" aria-label="选择订单 A" /></td>
      <th scope="row">A</th>
    </tr>
  </tbody>
</table>
<p role="status" id="selection">本页未选择</p>
```

The table lists orders awaiting review by 订单号 (order ID). Checkboxes select all orders on this page, order B, or order A. 本页未选择 means “Nothing selected on this page.”

```js
function mountSelection(table, output) {
  const selected = new Set();
  const body = table.tBodies[0];
  const header = table.querySelector('[aria-sort]');
  const boxes = () => [...body.querySelectorAll('input')];
  const selectPage = table.querySelector('#select-page');
  selectPage.onchange = () => {
    for (const box of boxes()) {
      if (selectPage.checked) selected.add(box.value);
      else selected.delete(box.value);
    }
    sync();
  };
  function sync() {
    const ids = [];
    for (const box of boxes()) {
      box.checked = selected.has(box.value);
      if (box.checked) ids.push(box.value);
    }
    // Select-all checkbox mixed state: indeterminate when partially selected, without claiming everything is selected
    selectPage.checked = ids.length > 0 && ids.length === boxes().length;
    selectPage.indeterminate = ids.length > 0 && ids.length < boxes().length;
    const text = ids.length ? '本页已选 ' + ids.join('、') : '本页未选择';
    // Do not rewrite role="status" when the status text is unchanged, avoiding repeated announcements (see FE-A11Y-002)
    if (output.textContent !== text) output.textContent = text;
  }
  body.onchange = ({ target }) => {
    if (target.checked) selected.add(target.value);
    else selected.delete(target.value);
    sync();
  };
  header.querySelector('button').onclick = () => {
    const asc = header.getAttribute('aria-sort') === 'descending';
    const rows = [...body.rows];
    // ID sorting needs a business comparator: localeCompare by default puts A2 after A17;
    // identifiers containing digits need at least numeric sorting; the actual ordering rule is a business decision
    rows.sort((a, b) =>
      a.cells[1].textContent.localeCompare(b.cells[1].textContent, undefined, {
        numeric: true
      })
    );
    // Record the focused row before programmatic reordering and restore it after moving nodes, avoiding focus loss
    const focusedValue =
      document.activeElement instanceof HTMLInputElement ? document.activeElement.value : null;
    body.append(...(asc ? rows : rows.reverse()));
    if (focusedValue !== null) {
      body.querySelector(`input[value="${CSS.escape(focusedValue)}"]`)?.focus();
    }
    header.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
    sync();
  };
}
```

The status reports “Selected on this page” followed by the IDs, or “Nothing selected on this page.”

### Negative example

Reusing the same table. The implementation below carries checked positions into the new sort result, so both the visual check and the object to be processed switch to a different order.

```js
function mountSelection(table, output) {
  const body = table.tBodies[0];
  const boxes = () => [...body.querySelectorAll('input')];
  let positions = [];
  body.onchange = () => {
    positions = boxes().map((box) => box.checked);
  };
  table.querySelector('button').onclick = () => {
    body.append(...[...body.rows].reverse());
    boxes().forEach((box, i) => (box.checked = positions[i]));
    const ids = boxes()
      .filter((box) => box.checked)
      .map((box) => box.value);
    output.textContent = '本页已选 ' + ids.join('、');
  };
}
```

本页已选 introduces the selected IDs on this page.

### Exceptions and non-applicability

Detail tables without bulk actions do not need checkboxes. A remote collection supporting select-all may use a server-side selection token plus exclusions; when the scope changes or the token expires, require re-confirmation.

### Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` checks B with the keyboard in Chromium and sorts, verifying row order, header state, the actual selected values, and the visible list. The negative example wrongly selects A after the same operation. The product must also page, change filters, and revoke permissions, then check the final request against the records affected on the server.

## FE-UX-006 · Choose confirmation or undo according to the actual consequences {#fe-ux-006}

**Level**: Mandatory · **Domain**: UX

Show the affected records and irreversible effects before committing. Offer undo only when the original outcome can really be reversed and confirm the final state.

### Requirements

Before executing an irreversible action or one that affects others, the user must be able to check the objects, count, and impact. Show distinguishable names and necessary identifiers, and make clear whether it can be recovered. After confirmation, submit the checked objects and versions; if the scope or version changes, stop and re-confirm. Showing a click, acceptance, or unknown outcome as completed is forbidden.

If you promise "undo", the business outcome must be recoverable within the stated window. Assess the window length with WCAG 2.2.1 (time limits adjustable/extendable) as a reference — whether undo windows fall under it is disputed and the criterion has exceptions such as essential timing, so do not treat 2.2.1 as the direct test for undo deadlines. As an engineering matter, do not give an undo window that is too short and cannot be extended. Let the user find the entry by keyboard, give them a real chance to act, and keep an entry in history where needed. Undo can also fail; after failure, keep the authoritative state visible, explain why, and say what to do next. External notifications, payments, or permission consequences that cannot be undone must be explained in advance.

For WCAG 2.2 AA acceptance criteria, submissions covered by 3.3.4 must provide at least one safeguard: reversible, checked with input errors correctable, or reviewed, confirmed, and modifiable before final submission.

### Rationale and typical failure consequences

Removing a row from a local array and putting it back proves nothing about whether the server restored the record. Seeing "undone", the user stops trying to fix things.

### Positive example

```html
<dialog aria-labelledby="delete-title" aria-describedby="consequence">
  <h2 id="delete-title">永久删除部门“西区”（D-17）？</h2>
  <p id="consequence">该部门的 4 条分配规则会一并删除，无法撤销。</p>
  <button type="button" autofocus>取消</button>
  <button type="button">永久删除西区</button>
</dialog>
```

The dialog asks “Permanently delete the West department (D-17)?” It warns that deletion also removes four assignment rules and cannot be undone. 取消 cancels the operation. 永久删除西区 permanently deletes West.

This fragment only illustrates the confirmation content. Actual modal interaction follows `FE-A11Y-001`. The server rechecks permissions and whether the dependency count changed, and only removes the record after receiving the confirmation receipt.

### Negative example

```js
// Success is reported before the delete request completes, and undo only changes local data.
startDeletion(row.id);
removeFromView(row);
toast('已删除', { undo: () => insertIntoView(row) });
```

已删除 means “Deleted.”

### Exceptions and non-applicability

When moving an item to a recoverable trash, it may execute directly with recovery offered; permanently emptying it needs a separate risk assessment. Do not add repeated confirmation to every low-risk toggle.

### Verification and coverage boundaries

Change the dependency count during confirmation and verify the original request cannot proceed with deletion. Separately make deletion succeed, be rejected, and have an unknown outcome, and make undo succeed, expire, and lack permission. After refresh, check that the authoritative record, related objects, and page messaging agrees. Real business testing cannot be replaced by a dialog screenshot.

## FE-UX-007 · Preserve meaning across locales, text directions and themes {#fe-ux-007}

**Level**: Recommended · **Domain**: UX

Use complete translated messages, isolate mixed-direction identifiers and keep values and actions intact when the locale, theme or content changes.

### Requirements

Translate messages that vary by count, gender, or order as complete meanings, using named placeholders to preserve objects and units. Show numbers and dates in the agreed regional format, but still submit the original contract values. Declare the page language, and mark fragment language changes as actually needed. Set language and writing direction separately, and isolate user input of unknown direction from surrounding punctuation and identifiers.

When switching between supported themes and languages, preserve the focus, selection, and unsubmitted values of the same task. Let the layout allow buttons and error messages to grow. Do not hide with an ellipsis the only suffix that distinguishes two objects. If a list really must truncate, the full content must also be reachable by keyboard and touch. Check errors, selection, and focus in both light and dark themes; see `FE-A11Y-006`.

### Rationale and typical failure consequences

Two suppliers differ only in the branch name at the end. On a narrow screen both are clipped to "East China Supply Chain Management Co…", and the user cannot tell which one they are approving. Translating the count, noun, and verb separately and concatenating them can also invert the meaning in other languages.

### Positive example

```html
<p lang="zh-Hans" dir="ltr">
  收款方 <bdi lang="ar" dir="rtl">شركة الميناء</bdi>，编号 <bdi dir="ltr">A-019</bdi>
</p>
```

收款方 (payee) precedes the Arabic company name. 编号 (ID) precedes A-019.

```js
// Message-catalog example: complete messages with plural forms and named placeholders; no fragment concatenation
const messages = {
  'zh-Hans': {
    'orders.selected': '已选 {count} 笔订单（{store}）'
  },
  en: {
    'orders.selected': {
      one: '{count} order selected ({store})',
      other: '{count} orders selected ({store})'
    }
  }
};
// Minimal t(): pick the plural form for the language, then fill named
// placeholders. Real projects use the equivalent mechanism of a mature i18n library.
function t(key, values, locale) {
  const entry = messages[locale][key];
  const template =
    typeof entry === 'string'
      ? entry
      : (entry[new Intl.PluralRules(locale).select(values.count)] ?? entry.other);
  return template.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
}
summary.textContent = t(
  'orders.selected',
  { count: selected.size, store: store.name },
  document.documentElement.lang
);

// Theme switching only changes an attribute on the root element; it never rebuilds the form:
// focus, selection, and unsubmitted values stay exactly as they were.
// Language switching likewise re-renders only the text, not the inputs themselves.
function switchTheme(theme) {
  document.documentElement.dataset.theme = theme;
}
```

`已选 {count} 笔订单（{store}）` corresponds to the singular and plural English messages below it in the catalog.

### Negative example

```js
summary.textContent = t('selected') + selected.size + t('orders') + store.name;
// Rebuilding the whole form on theme switch loses unsaved input along with the old nodes.
switchTheme.onclick = () => root.replaceChildren(createForm(initialValues));
```

### Exceptions and non-applicability

If switching region also changes the tenant, available products, or pricing rules, first confirm whether the original draft still applies. Proper nouns, terms, and the like are judged by the 3.1.2 exceptions; there is no need to mechanically tag the language of every abbreviation.

### Verification and coverage boundaries

Prepare three counts — 0, 1, and many — two long names with the same prefix, one mixed-direction name, and one long error. Edit the input by keyboard, then switch language and theme, and check the target, focus, visibility, and actual submitted value by identifier. Pseudo-localization can expose overflow; translation meaning still needs review by someone familiar with the target language.

## FE-UX-008 · Make loading, empty, failed and completed states unambiguous {#fe-ux-008}

**Level**: Recommended · **Domain**: UX

Tie feedback to a task and a verified outcome. Distinguish first use from empty filters and temporary failures, then provide an action that can actually help.

### Requirements

Decide feedback from the current task and confirmed facts. First entry, waiting for a response, receiving valid results, empty results, loading failure, and retry recovery may all show zero rows, but the allowed next steps differ.

- Before a query has been issued, prompt for the necessary conditions. When there are no records for the first time, offer usable create or import entries only to users with permission. When filtering yields no results, keep the conditions and offer adjusting or clearing them.
- While waiting, let the user know which region is updating and keep unrelated actions available. When progress cannot be measured, do not invent a percentage. A partial failure affects only its region, and necessary failure information stays visible until the user acts or it recovers.
- On success, let the user find the new record, changed fields, or available file. When a background task has just been accepted, provide a path to view progress; announcing it as already completed is forbidden. After recovery, clear stale errors, busy states, and invalid actions, and do not grab back focus the user has moved away.

### Rationale and typical failure consequences

After filtering, the server denies access, yet the page shows an empty list and "Create your first one". That misleads the user into creating duplicates and may also expose an entry that should not be offered at all.

### Positive example

The example below only decides the status prompt for a read-only list. `next` is the adapted contract: AIP-158 natively uses an empty `next_page_token` to signal the end; after validation by the FE-API-003 adapter layer, `next` is a non-empty continuation token, or `null` or omitted at the end, and the positive example does not consume the native empty-string token directly. `firstPage` means this request starts from the beginning of the query. Only when the first request has reached the end with no records can the whole query be judged to have no results. The actual recovery button is decided by page permissions and error classification.

```html
<p role="status" id="list-status"></p>
<button type="button" id="list-retry" hidden>重试查询</button>
```

重试查询 means “Retry query.”

```js
function describeList(state, reportUnknown = () => {}) {
  if (state.kind === 'idle') return '请选择账期';
  if (state.kind === 'loading') return '正在查询账单…';
  // Fall back when publicMessage is missing or empty; never show the user `undefined`
  if (state.kind === 'error')
    return state.publicMessage?.trim() ? state.publicMessage : '加载失败，请重试查询';
  if (state.kind !== 'loaded') {
    reportUnknown(state.kind); // show a fallback message and report it (injected by the caller, deduplicated); never throw while rendering
    return '状态暂时无法确认，请重试';
  }
  if (state.rows.length) return '本页显示 ' + state.rows.length + ' 笔';
  if (state.next != null) return '本页暂无账单，可继续加载';
  if (!state.firstPage) return '本页没有更多账单';
  return state.filtered ? '当前条件没有匹配的账单' : '本账期还没有账单';
}

// Minimal mounting: the message goes into the role="status" region, and failure also offers a recovery action
function renderListStatus(output, retryButton, state, reportUnknown) {
  output.textContent = describeList(state, reportUnknown);
  retryButton.hidden = state.kind !== 'error' && ['idle', 'loading', 'loaded'].includes(state.kind);
}
```

The prompts ask the user to select a billing period, wait while bills load, or retry a failed query or unknown status. A successful query reports how many bills appear on this page. The empty messages distinguish “You can load more,” “No more bills on this page,” “No bills match the filters,” and “No bills yet this period.”

### Negative example

```js
const rows = await loadBills().catch(() => []);
message.textContent = rows.length ? '成功' : '暂无数据';
```

成功 means “Success.” 暂无数据 means “No data.”

### Exceptions and non-applicability

Fixed explanations and immediate local computation need no simulated waiting state. Refresh-failure scenarios allowed to reuse old results mark the data timestamp per `FE-UX-001` and must not present old content as the current result.

### Verification and coverage boundaries

Unit tests check, with and without filter conditions, an empty first page, an empty page with a token, and a subsequent empty last page. Business acceptance testing then walks through "not queried → waiting → no matches → results after clearing → refresh failure → retry recovery". Also test permission denial and delayed tasks. At each step check the data, counts, status prompt, actually available actions, and focus. Static screenshots cannot verify recovery actions.

## FE-UX-009 · Restore scroll position on return, start new navigation at the top {#fe-ux-009}

**Level**: Recommended · **Domain**: UX

Save list and page scroll positions per history entry, restore them after content renders when the user goes back, and scroll to the top (or fragment target) on genuinely new navigation.

### Requirements

When a user goes from a list into a detail page and back, they should land at the scroll position they left; when they open a genuinely new page, it should start at the top (or at the fragment target). Handle the two separately instead of papering over both with one mechanism.

- In a multi-page app, do not turn off the browser's automatic restoration: `history.scrollRestoration` defaults to `auto`, and the browser hands the position back on traversal. In a single-page app the content renders asynchronously, so the browser restores before the new content reaches the DOM and the position gets clamped to the height available at that moment. If you take over, set it to `manual` and do all three jobs: save the position before leaving an entry, restore after rendering, and scroll to the top on new navigation. Setting `manual` without restoring anything just loses the back position.
- Store positions per history entry, not per URL: the same address can appear twice in history with different positions. Key by entry identity, in memory or in `sessionStorage` if restoration must survive a reload.
- When the list is its own scroll container, browser restoration only covers the document, not the container. Save and restore the container position yourself, under the same rules.
- Restore only once the content is tall enough: scroll after the data arrives and the list has rendered. Scrolling early clamps to the top, and later growth does not correct it. If the height never comes, give up, stay at the top, and offer a reachable entry point instead of retrying and making the page jump.
- Changing filters, order, or page size is a new query (see `FE-API-003`): go back to the top and never apply the old position to new results. If the data changed or the original record was deleted, restore to a neighboring position or the top and make what happened visible; do not strand the user in a blank middle.
- Restoring scroll must not steal focus: focus handling follows `FE-A11Y-001`, and after going back the keyboard position should land somewhere operable instead of being dropped to `body` because the page scrolled.

### Rationale and typical failure consequences

A user scrolls to order 80 in a list, opens the detail to check one thing, goes back, and lands at the top of the list, forced to scroll and hunt again. They may think the filters were cleared, or process the same record twice. The mirror failure is new navigation that does not start at the top: the new page sits half-scrolled and looks half-loaded. Both come from treating "going back" and "arriving somewhere new" as the same event.

### Positive example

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

### Negative example

```ts
// Violation 1: automatic restoration is off and nothing replaces it, so going back always lands at the top
history.scrollRestoration = 'manual';

// Violation 2: positions keyed by URL overwrite each other on repeat visits, and the
// restoring before the data arrives lets the browser clamp the scroll position to the top
const byUrl = new Map<string, number>();
addEventListener('popstate', () => window.scrollTo(0, byUrl.get(location.href) ?? 0));
```

### Exceptions and non-applicability

Pages that must always start at the top, such as wizard steps or payment confirmation, may skip restoration, but list them in review with reasons. When the back/forward cache revives a whole page, the position is naturally preserved; do not stack manual restoration on top and cause a jump.

### Verification and coverage boundaries

Scroll a list to the middle, open a detail, go back, and check position and focus; then go forward and reload, one path each. Change a filter and check the view returns to the top. Delay the list data and check restoration happens after rendering, with no jump to the top first and the middle second. This needs acceptance in the target project; this repository has no built-in sample covering it.

# Chapter 14 · Browser Compatibility, Performance, Resources, and Memory

## FE-PERF-001 · Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines {#fe-perf-001}

**Level**: Recommended · **Domain**: PERF

Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.

### Requirements

1. **Use an explicit baseline and Web Baseline to guide feature selection**:
   - The project should record its target browser baseline in writing (for example, the Web Platform Baseline year it aligns with, or a specific engine version range);
   - By default, prefer Web platform features at the **Baseline Widely Available** stage; if the business needs to introduce **Newly Available** features or features not yet widespread in some engines, first check the target audience share and provide a controllable fallback plan.
2. **Use feature detection and progressive enhancement; avoid User-Agent sniffing**:
   - At the CSS layer, prefer consecutive different-value fallbacks of "basic fallback declaration first, enhancement declaration after" (see `FE-CSS-001`) or `@supports (...)` conditional rules to achieve progressive enhancement;
   - At the JavaScript/TypeScript layer, decide whether to enable a new API through runtime feature detection (such as `typeof AbortSignal?.timeout === 'function'` or `'IntersectionObserver' in window`); guessing engine capability by regex-parsing `navigator.userAgent` is strictly prohibited. Exceptions are limited to engine-bug avoidance with no detection means and purely statistical scenarios: the bug's engine/version range, why detection is impossible, and when the branch will be removed must be recorded; statistical use must not in turn decide feature availability.
3. **Never equate build syntax targets with runtime compatibility or real-device conclusions**:
   - The `target` in `tsconfig.json` and the `build.target` of Vite/esbuild/Babel by default only control syntax lowering; they **do not automatically fill in missing runtime Web APIs or CSS features**. Babel preset-env `useBuiltIns`/core-js, the Vite legacy plugin, and the like can indeed inject polyfills, but they must be explicitly configured and checked item by item for which APIs they cover; without configuration, do not assume anything has been filled in;
   - A successful bundle build only shows that the syntax meets the build tool target; claiming compatibility with all browser versions in the target list on that basis is strictly prohibited, and this must be strictly distinguished from the test scope actually completed on the corresponding engines.
4. **Avoid shipping heavy shims to all users for a very small number of old environments**:
   - When an enhancement feature can satisfy core functionality through lightweight degradation, prefer progressive enhancement over unconditionally bundling a large global polyfill, to avoid slowing initial-viewport parsing and execution in modern browsers.

### Rationale and typical failure consequences

The front-end ecosystem updates rapidly. Without an objective capability-assessment baseline, teams easily slide to two extremes: either blindly introducing the latest experimental APIs in source code, causing blank screens and errors for some users, or indiscriminately introducing large amounts of redundant polyfills to accommodate a vague notion of "old browsers", causing bundle bloat. At the same time, mistaking `build.target` for a compatibility guarantee is a frequent root cause of distorted delivery claims.

Common violation consequences include:

- Merely because `vite build` is configured with some `target` and compilation passes, calling a newer Web API directly without detection, causing `TypeError: ... is not a function` in older Safari or embedded WebViews that do not yet cover that API;
- Switching logic by judging browser name and version via `navigator.userAgent`, so the logic instantly breaks when browsers freeze the UA string or same-engine derivative browsers appear;
- Packaging a page only run in local Chromium as "compatible with all browsers", leading to cross-engine layout misalignment or interface incompatibility in production.

### Positive example

```css
/* CSS progressive enhancement: declare the widely supported fallback first, then the new unit, or wrap the enhanced layout in @supports */
.page-shell {
  min-height: 100vh;
  min-height: 100dvh;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
}

/* @supports only proves the container-type declaration parses; it is a proxy
   probe. Engines that support the property usually support @container too,
   but this does not prove the query condition itself can be evaluated.
   If a target engine supports only one of the two, test that version or probe
   in JS instead; without support, the .card-grid base layout above still works. */
@supports (container-type: inline-size) {
  .card-shell {
    container-type: inline-size;
  }
  @container (min-width: 30rem) {
    .card-shell .card-title {
      font-size: 1.25rem;
    }
  }
}
```

```ts
export interface TimeoutSignalHandle {
  signal: AbortSignal;
  cleanup: () => void;
}

/**
 * Runtime feature detection: prefer native AbortSignal.timeout, falling back gracefully to AbortController + setTimeout when unsupported.
 */
export function createTimeoutSignal(timeoutMs: number): TimeoutSignalHandle {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return {
      signal: AbortSignal.timeout(timeoutMs),
      cleanup: () => {}
    };
  }

  const controller = new AbortController();
  const timerId = globalThis.setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      globalThis.clearTimeout(timerId);
    }
  };
}
```

### Negative example

```ts
// Violation 1: guessing browser support for a Web API from the fragile User-Agent string
function isModernBrowserByUA(): boolean {
  return navigator.userAgent.includes('Chrome/12') || navigator.userAgent.includes('Safari/17');
}

// Violation 2: assuming a passing bundler build.target means target browsers have every runtime API, with no feature detection or fallback
export async function fetchWithUnsafeTimeout(url: string): Promise<Response> {
  if (!isModernBrowserByUA()) {
    throw new Error('请升级浏览器');
  }
  return fetch(url, { signal: AbortSignal.timeout(5000) });
}
```

请升级浏览器 means “Please update your browser.”

### Exceptions and non-applicability

- A project explicitly running on a single controlled client engine (such as an Electron/Tauri app bound to a fixed Chromium version, or an internal unified terminal) may use the locked engine's actual capability matrix directly as the assessment baseline, with no need to maintain extra fallbacks for external uncovered browsers.
- For purely visual micro-enhancements that do not affect information access or task completion (such as delicate rounded corners or scrollbar appearance), natural degradation and ignoring in unsupported browsers is allowed, with no need for extra script simulation.

### Verification and coverage boundaries

- **Manual review and target-environment testing only (`manual-only`)**: this repository has no browser-compatibility scanning plugin configured, and bundle build tools do not substitute for cross-engine runtime checks.
- **Acceptance criteria**: during code review, check the project browser baseline document and the feature-detection and fallback paths, and in the delivery report truthfully distinguish "build syntax targets" from "browser engines and versions actually verified" (see `FE-ENG-002` and `FE-AGT-001`).

## FE-PERF-002 · Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks {#fe-perf-002}

**Level**: Reference · **Domain**: PERF

Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.

### Requirements

1. **Structure the experience view around Core Web Vitals**:
   - **Loading experience (LCP, Largest Contentful Paint)**: focus on the render completion time of the largest visible content element in the viewport (official good threshold `<= 2.5s`);
   - **Interaction response (INP, Interaction to Next Paint)**: focus on the latency from click, tap, and key-press interactions across the user's whole page stay to completion of the next visual paint, taking a near-worst value (with many interactions, roughly one worst value is ignored per 50 interactions rather than simply taking the maximum; official good threshold `<= 200ms`; **`INP` has formally replaced the historical `FID` metric**, and `FID`, which measures only the first input, is no longer the primary interaction-response metric);
   - **Visual stability (CLS, Cumulative Layout Shift)**: take the session window with the highest unexpected layout shift score. Adjacent shifts are less than 1 second apart, and the window is at most 5 seconds long (official good threshold `<= 0.1`).
2. **Strictly distinguish field data (RUM) from lab measurements (Lab)**:
   - **Real-user field data (Field Data / RUM)** is collected from real users' devices, networks, and complete interaction paths, assessed separately for mobile and desktop at the 75th percentile (`p75`); it is the ground truth for real-world experience;
   - **Lab measurements (Lab Data, such as Lighthouse and Chrome DevTools Performance throttling simulation)** run in a fixed controlled environment and suit reproducing and profiling bottlenecks during development and regression, but limited simulated-script coverage means they cannot fully reflect `INP` under real multi-step interaction or real users' long-tail network performance;
   - Never equate one Lighthouse high score on a development machine with online user experience meeting the bar.
3. **Optimize rendering and resource loading by quantified bottleneck first**:
   - **Optimize LCP**: ensure core above-the-fold images and key styles can be discovered as early as possible, **do not add `loading="lazy"` to the LCP image**, use `fetchpriority="high"` when measurement shows the LCP image is discovered late or its priority is underestimated (the same criterion as `FE-PERF-004`), and trim render-blocking scripts;
   - **Optimize CLS**: explicitly declare `width` / `height` or CSS `aspect-ratio` for images, videos, chart placeholder containers, and asynchronously loaded cards, avoiding async content suddenly inserting above existing text with no reserved space;
   - **Optimize INP**: break down synchronous long tasks in interaction callbacks, reduce synchronous forced reflow (layout thrashing) and large-area ineffective re-rendering triggered by a single input, and let key visual feedback enter the next frame's paint as early as possible.

### Rationale and typical failure consequences

Blind "micro-optimization" divorced from measurement (for example, hand-writing a clear, readable loop as obscure bit operations) usually does nothing for real users' perceived experience while raising maintenance cost; ignoring real loading and main-thread bottlenecks, on the other hand, makes pages perform poorly on real mobile devices and weak networks:

- Casually adding `loading="lazy"` to a hero image without `width`/`height` makes the browser delay the image request (raising `LCP`), and once the image downloads it shoves the body text down hard (causing severe `CLS` and accidental taps);
- Synchronously executing complex sorting and DOM rebuilding over tens of thousands of records in a search-box input or filter-button click callback blocks the main thread for hundreds of milliseconds, so users feel clicks do not respond (`INP` deteriorates markedly);
- Running local Lighthouse once on a high-end desktop development machine, seeing a high score, and declaring "performance is perfect", while real mid-to-low-end mobile users still experience jank after launch.

### Positive example

```html
<!-- Above-the-fold core LCP image: declare width/height explicitly to prevent CLS, avoid loading="lazy", and raise loading priority -->
<img
  src="/assets/handbook-hero.webp"
  alt="现代前端工程架构总览图"
  width="1200"
  height="630"
  fetchpriority="high"
/>

<!-- Below-the-fold image: keep explicit dimensions to reserve space, and use native lazy loading to save above-the-fold bandwidth -->
<img
  src="/assets/workflow-diagram.webp"
  alt="质量门禁工作流示意图"
  width="960"
  height="540"
  loading="lazy"
  decoding="async"
/>
```

The alternative text describes an overview of modern front-end architecture and a diagram of the verification workflow.

```ts
/**
 * Break up non-urgent bulk work after filtering a large list: let the current interaction state paint on the next frame first, and reduce how much long main-thread tasks hurt INP.
 */
export function scheduleDeferredWork<T>(
  items: readonly T[],
  processItem: (item: T) => void,
  signal: AbortSignal,
  budgetMs = 8,
  onError: (error: unknown) => void = () => {}
): void {
  let index = 0;

  const runChunk = (): void => {
    if (signal.aborted) return;
    try {
      // Slice by time budget, not item count: even a slow item overshoots the
      // budget by at most that one item, unlike a large batchSize forming a long task.
      const deadline = performance.now() + budgetMs;
      while (index < items.length && performance.now() < deadline) {
        const current = items[index];
        index += 1;
        if (current !== undefined) {
          processItem(current);
        }
      }
    } catch (error) {
      onError(error); // a throwing item must surface via onError and stop later slices, not vanish silently or become an unhandled error
      return;
    }
    if (index < items.length && !signal.aborted) {
      globalThis.setTimeout(runChunk, 0);
    }
  };

  if (document.hidden) {
    // rAF may not fire for a long time on a hidden page; waiting for it would
    // stall indefinitely, so slice on timers instead.
    globalThis.setTimeout(runChunk, 0);
    return;
  }
  // Double rAF: a single rAF callback runs before paint, so running the first
  // batch there would delay that very frame. By the second frame callback the
  // previous state has painted; start slicing then (or yield via
  // scheduler.yield/setTimeout, see FE-PERF-006).
  globalThis.requestAnimationFrame(() => {
    globalThis.requestAnimationFrame(() => {
      if (!signal.aborted) {
        runChunk();
      }
    });
  });
}
```

### Negative example

```html
<!-- Violation: the above-the-fold hero image wrongly gets loading="lazy", delaying LCP, and missing dimension attributes cause severe CLS jumps after loading -->
<img src="/assets/handbook-hero.webp" alt="现代前端工程架构总览图" loading="lazy" />
```

The image description reads “Overview of modern front-end architecture.”

```ts
// Violation: costly layout work and heavy computation run synchronously in a click handler, blocking the main thread and visibly stalling the next frame's paint (worse INP)
export function handleUnsafeFilterClick(rows: readonly HTMLElement[], keyword: string): number {
  let visibleCount = 0;
  for (const row of rows) {
    const matched = row.textContent?.includes(keyword) ?? false;
    row.style.display = matched ? 'block' : 'none';
    // Reading layout geometry synchronously right after writing repeatedly triggers forced synchronous reflow inside the loop
    if (row.getBoundingClientRect().height > 0) {
      visibleCount += 1;
    }
  }
  return visibleCount;
}
```

### Exceptions and non-applicability

- This is a reference-level rule and **must not be configured by default as a mandatory blocking CI threshold for all projects**.
- Internal tools targeting fixed high-performance intranet devices, local document previews, or projects without public user traffic need not forcibly introduce a complex third-party RUM platform; use the browser DevTools Performance panel as needed to locate specific slow paths.
- Heavy interactive canvas, real-time audio/video, or 3D visualization pages should assess experience with frame rate, memory peaks, and main-thread task distribution, rather than mechanically applying document-page `LCP`/`CLS` thresholds.

### Verification and coverage boundaries

- **Manual evaluation and performance profiling only (`manual-only`)**: static checks cannot substitute for real rendering measurement.
- **Verification criteria requirements**: when publishing performance conclusions, clearly distinguish lab configuration (device, CPU/network throttling, cold/hot cache) from real-user field data (sampling criteria, `p75` period, and browser coverage), and do not promote a development-machine score as an online commitment.

## FE-PERF-003 · Symmetrically dispose event listeners, timers, observers, object URLs, and in-flight requests on unmount or scope exit {#fe-perf-003}

**Level**: Mandatory · **Domain**: PERF

Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope.

### Requirements

Any resource registered on a long-lived host object (such as `window`, `document`, a global event bus, a timer scheduler, or the network layer) **must be released when the component unmounts, the panel closes, the route is left, or the controller scope ends**:

1. **Unbind event listeners symmetrically**:
   - When calling `addEventListener` on `window`, `document`, or a shared `EventTarget`, prefer passing the `{ signal }` option of a shared `AbortController` for one-shot centralized unbinding, or keep a stable function reference and call `removeEventListener` with matching arguments during cleanup; note that older engines may ignore the `signal` option and silently fail, so when the baseline does not cover it, detect first (see `FE-PERF-001`) or fall back to `removeEventListener`;
   - Never register an inline anonymous listener that cannot be unbound on a long-lived target.
2. **Explicit cancellation of timers and animation frames**:
   - Every `setInterval`, view-surviving `setTimeout`, and `requestAnimationFrame` must save its handle (short-lived local timers — those certain to fire before scope exit and holding no cross-view references — are out of scope for this rule) and call `clearInterval`, `clearTimeout`, or `cancelAnimationFrame` on destruction;
   - Recursive `setTimeout` or frame loops must check the destroyed/aborted flag at callback entry, preventing the next task from being rescheduled after cleanup is called.
3. **Complete disconnection of Observers and long-lived connections**:
   - `ResizeObserver`, `IntersectionObserver`, `MutationObserver`, and `PerformanceObserver` must call `disconnect()` on destruction;
   - `WebSocket`, `EventSource`, and `BroadcastChannel` call `close()`; a `Worker` calls `terminate()` (it has no `close()` — that is `self.close()` inside the worker); a `SharedWorker` closes its `port` (`port.close()`).
4. **Aborting in-flight requests and guarding against zombie callbacks**:
   - When leaving the current scope, call `AbortController.abort()` to request cancellation of in-flight work that supports the signal and is no longer needed. Cancellation does not prove the server stopped executing. For tasks that do not support cancellation, late write-backs must still be blocked;
   - In async callbacks and `catch` / `finally` branches, first check `signal.aborted` or the destroyed flag (together with the request-generation guard in `FE-ASYNC-001`); never write data into destroyed component state or DOM detached from the document tree, and do not misreport an abort caused by proactive unmounting as a user error.
5. **Cleanup logic must be idempotent**:
   - Calling `dispose()` / the cleanup function multiple times must not throw; on repeated component mounting or double execution in framework development strict mode, no old handles may remain to multiply listeners or polling.

6. **Designate the last consumer for object URLs**. On preview replacement, clearing, or panel destruction, first release references to the old resource, then call `URL.revokeObjectURL()`. When preview and download share it, wait until all consumers finish; do not revoke immediately merely because a click was triggered. Verify actual file content and reclamation timing per `FE-API-008`.

**Make clear which opening a resource belongs to.** Each panel opening creates an independent cancellation controller. On close, clean up that opening's listeners, observers, and timers. Reusing an already-aborted signal on reopening makes listeners ineffective. Application-level shared subscriptions should be disposed by their owner; a single view only revokes its own subscription.

### Rationale and typical failure consequences

A single-page application (SPA) page session often lasts hours or the whole day. If every drawer opening, tab switch, or route round trip only "registers" without "disposing", host objects keep holding callback closures and the entire component state and detached DOM nodes referenced by those closures, and the garbage collector cannot reclaim that memory:

- After switching routes back and forth a dozen times, a single `resize` or `scroll` event triggers a dozen-plus old callbacks at once; the page gets ever more sluggish and may even crash from tab memory overflow;
- An unclosed `setInterval` poll keeps sending requests to the backend every second after leaving the page, wasting traffic and constantly flooding the console with "operating on an unmounted node" exceptions;
- An in-flight request response from an old view returns after the component is destroyed; without aborting and without checking destroyed state, the zombie callback wrongly pops up a dialog or pollutes shared storage.

### Positive example

```ts
export interface LiveMonitorOptions {
  target: HTMLElement;
  endpoint: string;
  pollIntervalMs: number;
  onResize: (width: number) => void;
  onData: (payload: unknown) => void;
  onError: (error: unknown) => void;
}

/**
 * Owns the event listeners, ResizeObserver, polling timer, and in-flight requests in one place, and returns an idempotent dispose function.
 */
export function mountLiveMonitor(options: LiveMonitorOptions): () => void {
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  let disposed = false;

  // Generation guard (FE-ASYNC-001): only the latest round may write back; a stale response must not overwrite newer data.
  // In-flight guard: skip a poll while the previous round is still out, so
  // slow responses do not stack requests (the next timer tick retries).
  let generation = 0;
  let inFlight = false;
  const refresh = async (): Promise<void> => {
    if (signal.aborted || inFlight) return;
    inFlight = true;
    const mine = ++generation;
    try {
      const response = await fetch(options.endpoint, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload: unknown = await response.json();
      if (!signal.aborted && mine === generation) {
        options.onData(payload);
      }
    } catch (error) {
      // Non-abort errors must surface somewhere; never swallow one and leave the UI on stale data with no notice
      if (!signal.aborted && mine === generation) {
        options.onError(error);
      }
    } finally {
      inFlight = false;
    }
  };

  const handleOnline = (): void => {
    void refresh();
  };
  window.addEventListener('online', handleOnline, { signal });

  const observer = new ResizeObserver((entries) => {
    if (signal.aborted) return;
    const width = entries[0]?.contentRect.width;
    if (typeof width === 'number') {
      options.onResize(width);
    }
  });
  observer.observe(options.target);

  const timerId = globalThis.setInterval(() => {
    void refresh();
  }, options.pollIntervalMs);

  void refresh();

  return () => {
    if (disposed) return;
    disposed = true;
    lifecycle.abort();
    observer.disconnect();
    globalThis.clearInterval(timerId);
  };
}
```

### Negative example

```ts
// Violation: anonymous global listeners, ResizeObserver, setInterval, and in-flight fetch have no cleanup path; repeated mounting accumulates leaks
export function mountLeakyMonitor(target: HTMLElement, endpoint: string): void {
  window.addEventListener('resize', () => {
    target.dataset.viewport = String(window.innerWidth);
  });

  const observer = new ResizeObserver(() => {
    target.dataset.observed = 'true';
  });
  observer.observe(target);

  globalThis.setInterval(() => {
    void fetch(endpoint)
      .then((res) => res.json())
      .then((data: unknown) => {
        target.textContent = JSON.stringify(data);
      });
  }, 5000);
}
```

### Exceptions and non-applicability

- A top-level global error collector bound only once during application initialization and explicitly coexisting with the whole document lifecycle need not be unmounted separately, but a singleton flag must guarantee it is not bound repeatedly due to hot updates or multiple entry calls.
- A one-time event listener mounted on a local short-lived DOM node with `{ once: true }` is removed automatically after firing; but if the event may not fire for a long time and the closure holds large objects, it should still be explicitly cleaned up with an `AbortSignal`.
- See `FE-REACT-007`, `FE-VUE-002`, `FE-ANG-002`, and `FE-SVELTE-002` for the dedicated cleanup conventions and static-check boundaries of the mainstream component frameworks.

### Verification and coverage boundaries

Open, close, and reopen in succession. Trigger the same operation each time: while open it responds only once, and after closing, zero times. Let an old async callback arrive late and confirm it does not clear the new panel's state.

- **Static checks (`static`, `partial`)**: the local custom rule `lingxiao/no-anonymous-longlived-listener` (`scripts/eslint-rules/`) checks anonymous listeners on `window`/`document`/`globalThis` with no `signal` and not `once: true`, enabled only for application source and scripts and off for tests; named functions, `signal`, `once`, and local elements are allowed, with paired fixtures in `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: disposal of timers, Observers, object URLs, and in-flight requests spans functions and lifecycles and cannot be checked statically; it still needs review and runtime verification.
- **Acceptance checks (recommended)**: in component and controller unit tests, explicitly assert that after unmount or `dispose()`, listeners are removed, timers no longer fire, `observer.disconnect()` was called, and `signal.aborted === true`; during complex SPA acceptance, combine the browser DevTools Memory panel with repeated route switching to compare heap snapshots and hunt for detached DOM and residual timers.

## FE-PERF-004 · Prioritize the actual first view {#fe-perf-004}

**Level**: Recommended · **Domain**: PERF

Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.

### Requirements

Start from a performance recording on the target device to identify the largest content element. Let the browser discover the main above-the-fold image from the initial HTML, with dimensions and layout-matched candidate images. Do not add `loading="lazy"` to it. When measurement shows the LCP image is discovered late or its priority is underestimated, raise its priority with `fetchpriority="high"` (the same criterion as `FE-PERF-002`); do not give several images high priority at once to contend for bandwidth. When a CSS background image is the LCP, the browser discovers it later, so switch to an image element in the initial HTML, or use a preload with `imagesrcset`/`imagesizes` for early discovery. Off-screen images can load as they approach the viewport.

Check key-font discovery time, fallback font widths, and line wrapping on swap. Font preloads must get `crossorigin` right (font requests use CORS mode by default; missing it causes a duplicate download); `type` is optional but should be correct when present (browsers use it to skip unsupported formats, and a wrong value makes the preload get skipped). Use metric matching such as `font-display` and `size-adjust` to control swap jumps. Preload only key resources this page will use, with matching request parameters. Distinguish scripts by semantics: `defer` defers while preserving order, `async` does not preserve order, module scripts defer by default, and blocking scripts are reserved for what the initial viewport truly needs; defer unrelated analytics and below-the-fold scripts, and check the consent policy and initialization order at the same time.

### Rationale and typical failure consequences

If the main image is only assigned after script runs, its download queues behind the script. Giving the whole font set and every thumbnail the same high priority makes the main image contend for bandwidth.

### Positive example

```html
<img
  src="/cover-720.webp"
  srcset="/cover-720.webp 720w, /cover-1440.webp 1440w"
  sizes="(max-width: 720px) 100vw, 720px"
  width="720"
  height="480"
  alt="竹编提篮的内部分隔"
/>
<!-- Next, a below-the-fold detail image -->
<img loading="lazy" src="/handle.webp" width="360" height="240" alt="提手缝线" />
```

The image descriptions read “Dividers inside a woven bamboo basket” and “Handle stitching.”

### Negative example

```html
<!-- This cover has been measured as the largest content element in the initial viewport -->
<img loading="lazy" src="/cover-1440.webp" alt="竹编提篮的内部分隔" />
<link rel="preload" as="font" href="/unused-display.woff2" crossorigin />
```

The cover image describes the dividers inside a woven bamboo basket.

### Exceptions and non-applicability

A text-only initial viewport does not need an invented key image. Multilingual sites check glyph coverage against the actual character sets; when bandwidth is constrained, system fonts may take priority.

### Verification and coverage boundaries

For the same route, fix the viewport, pixel ratio, and throttling, and cold-start compare main-image discovery time, duplicate downloads, and LCP. Block the font and check the price, unit, and buy button, then restore the font and check layout shift.

This repository has not measured resource priorities or the real user distribution of downstream pages; review together with performance recordings.

## FE-PERF-005 · Locate the work behind delayed input {#fe-perf-005}

**Level**: Reference · **Domain**: PERF

Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows.

### Requirements

Use the performance timeline to separate network wait, script parsing and execution, data processing, layout, and paint. Heavy computation can be sliced to yield the main thread, or evaluated for Worker transfer cost: Workers suit large computations over structured-cloneable or transferable objects (such as ArrayBuffer); the serialization cost of frequent small messages and large-object cloning may outweigh the benefit, so it must be measured. Consecutive `await Promise.resolve()` only queues microtasks and does not guarantee a chance for input and paint. For the slicing-and-yielding mechanics themselves (time budgets, detection and fallback, feedback before work), `FE-PERF-006` is the reference; this rule covers locating the bottleneck and the Worker/virtualization/code-splitting trade-offs, and the yield implementation in the example is the same one as in FE-PERF-006 — do not maintain two copies. A slice budget (such as 8ms) is an engineering value that leaves headroom for input and paint within the frame budget, and is not the same concept as the 50ms long-task diagnostic line: a single slice far below 50ms can still slow interaction by holding the thread continuously.

If the bottleneck is DOM count, try pagination first. Virtual lists save selection and focus by business ID, and verify row-height changes, keyboard reachability, and screen-reader experience; when rows carry a role that supports them (such as `option`/`row`/`listitem`), virtual lists use `aria-setsize`/`aria-posinset` to tell screen readers the total row count and position; on plain `div` rows those attributes are invalid ARIA — do not add them, and convey the total/position as visible text instead, and accept the trade-off that in-page find (Ctrl+F) cannot find unrendered rows, providing site search as an alternative when needed. If the initial bundle contains a rarely used exporter, dynamically import it on the operation, keeping a recovery entry after load failure.

### Rationale and typical failure consequences

After moving a computation into a microtask, the main thread may still process all rows before responding to input. When code splitting only reduces the initial download, the user may first discover an old chunk has expired when clicking export for the first time.

### Positive example

```js
// yieldToHost reference implementation: prefer scheduler.yield (probe first; see FE-PERF-001), or fall back to setTimeout, which defers to the next task
function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function buildPreview(rows, isCurrent, formatRow, show, onError) {
  const result = [];
  let start = performance.now();
  try {
    for (const row of rows) {
      if (!isCurrent()) return;
      result.push(formatRow(row));
      if (performance.now() - start >= 8) {
        await yieldToHost();
        start = performance.now();
      }
    }
    if (isCurrent()) show(result);
  } catch (error) {
    // Errors from formatRow and show must both surface, never become an unhandled
    // rejection (same rule as FE-PERF-006).
    if (isCurrent()) onError(error);
  }
}
```

### Negative example

```js
async function buildPreview(rows, formatRow, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve();
    result.push(formatRow(row));
  }
  show(result); // Overwrites the new preview even after the query has switched
}
```

### Exceptions and non-applicability

Short lists need not be virtualized; the 8 ms in the example is only an experiment starting point. If a single row is itself slow, yielding between rows still cannot split a single computation.

### Verification and coverage boundaries

With the same batch of long rows and short rows, separately record continuing to type while filtering, switching queries, and cross-screen keyboard selection. Compare the longest task, response time, initial bundle, and on-demand chunk transfer size, and simulate chunk load failure to check retry.

These approaches need measuring on target devices; this repository sets no uniform performance threshold for virtualization or slicing.

## FE-PERF-006 · Slice long tasks and yield to the main thread, choosing the yield mechanism by availability {#fe-perf-006}

**Level**: Recommended · **Domain**: PERF

Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield.

### Requirements

The scene is familiar: someone clicks "Filter", thirty thousand rows need processing, and the button looks dead for half a second before anything moves. INP measures the whole stretch from interaction to next paint, in three parts — input delay while the main thread is busy, the event handlers themselves, and presentation delay from handler done to pixels on screen. FE-PERF-005 covers tracing the delay to the work behind it; this rule covers what to do with work that stays on the main thread once you've found it. Slicing and yielding mostly rescue the first two parts. If presentation delay comes from a huge DOM or expensive layout, yielding a hundred times won't help; that's a separate problem.

1. **Slice by time, not by item count.** Give each slice a time budget, process items until the budget runs out, then yield. There's no canonical number: 50 ms is the long-task diagnostic line, and slicing right up against it still leaves input waiting nearly 50 ms. Starting somewhere around 8–16 ms and tuning on a low-end device is a reasonable experiment, not a standard. Don't yield per item either — every yield queues a new task, and the scheduling overhead can stretch the total time well past the work itself.
2. **Feature-detect the yield mechanism, always keep a fallback.** `scheduler.yield()` is the nicest tool for this right now: awaiting it parks your continuation in a later task, the browser gets to handle queued input in between, and the continuation jumps ahead of ordinary tasks at the same priority, so it resumes sooner than a `setTimeout` fallback would. But it isn't Baseline yet — at verification time Chrome/Edge 129+ and Firefox 142+ have it, Safari doesn't. Calling bare `scheduler.yield()` in Safari throws on the spot, so probe `globalThis.scheduler?.yield` first and fall back to `setTimeout(resolve, 0)`, or queue a macrotask with `MessageChannel` (no timer clamping, but close the ports when done instead of relying on GC; in Node, unclosed ports hang the process). The fallback queues at the back and nested timers can be clamped to around 4 ms; resuming a bit later is fine; degraded functionality is not. Two misconceptions to avoid: `await Promise.resolve()` only queues a microtask, and microtasks drain before the browser handles input or paints, so nothing has yielded; `requestAnimationFrame` waits for the next frame and may not fire for a long time on a hidden page, and synchronous heavy work inside its callback still defers that frame's paint, so it isn't a general-purpose yield. Batched requests (a concurrency limit, see `FE-JS-004`) and yielding the main thread (slicing a single task) solve different problems; neither implies the other is solved.
3. **Don't assume the priority is cleverer than it is.** Called from an ordinary event handler, `scheduler.yield()` resumes at the default `user-visible` priority. It inherits a different priority — and an abort signal — only when the code is already running inside a `scheduler.postTask()` task. If background batch work should defer to interaction, put the batch in a low-priority `postTask` or keep its slices short; yield won't figure it out on its own. Work that can wait and can be dropped (cache warming, deferred analytics) can use `requestIdleCallback` — but probe `typeof globalThis.requestIdleCallback === 'function'` first, because Safari doesn't support it and a bare call throws on the spot; same rule as `scheduler.yield`: detect first, always keep a fallback (`setTimeout` when the API is absent). Give it a `timeout` too, because a busy page may not go idle for a long while.
4. **Feedback first, heavy lifting second; check identity on resume.** Paint the pressed state or loading indicator, then yield, then do the heavy work. Reverse the order and the user sees a click that did nothing. Before each slice resumes, ask whether this task is still the current intent: if the query changed, the component unmounted, or the user cancelled, stop — don't commit stale results. Errors thrown across a yield need an exit, not an unhandled rejection.

### Rationale and typical failure consequences

The classic fake fix is making the loop `async` and awaiting `Promise.resolve()` per item. The code looks asynchronous; the main thread still chews through every row before input gets a turn, and INP doesn't move. The other failure is testing only in Chrome and calling `scheduler.yield()` bare — Safari users click Filter and get an exception instead of results. Quieter but real: slices cut so fine that every row yields, doubling total time on a low-end phone while everyone blames the data for growing.

### Positive example

```js
// Probe first, fall back second: Safari has no scheduler.yield,
// and the setTimeout path still yields properly.
function yieldToMain() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// Idle callbacks are only for work that can wait and can be dropped. Safari
// has no requestIdleCallback, so probe and fall back the same way, and always
// pass a timeout — never wait for idle indefinitely.
function scheduleIdle(work) {
  if (typeof globalThis.requestIdleCallback === 'function') {
    return globalThis.requestIdleCallback(work, { timeout: 2000 });
  }
  return setTimeout(() => work({ didTimeout: true, timeRemaining: () => 0 }), 0);
}

// budgetMs is only a starting point for experiments; tune it from measurements on target devices. isCurrent comes
// from the caller and turns false when the query changes or the component
// unmounts; stale slices stop instead of committing. If the caller omits
// isCurrent, treat the task as always current instead of throwing in the check.
async function filterRows(rows, match, { budgetMs = 8, isCurrent, show, onError }) {
  const current = typeof isCurrent === 'function' ? isCurrent : () => true;
  const result = [];
  try {
    // Yield once before the first slice: the pressed state or loading
    // indicator the caller just rendered can only reach the screen once the
    // main thread yields; running the first slice synchronously would
    // block that feedback behind it.
    await yieldToMain();
    if (!current()) return;
    let sliceStart = performance.now();
    for (const row of rows) {
      if (!current()) return;
      if (match(row)) result.push(row);
      if (performance.now() - sliceStart >= budgetMs) {
        await yieldToMain();
        if (!current()) return;
        sliceStart = performance.now();
      }
    }
    if (current()) show(result);
  } catch (error) {
    // Errors from a stale task are not reported via onError, so an old
    // query's failure cannot overwrite the new view; record them separately
    // here if telemetry needs them.
    if (current()) onError(error);
  }
}
```

The caller paints feedback before starting the heavy work: update the pressed state or loading indicator first, then call `filterRows`. Its yield before the first slice is what gives that feedback a chance to paint (yielding doesn't guarantee a paint, but not yielding guarantees the first slice blocks it). Never wait until thirty thousand rows are filtered for the first UI update.

### Negative example

```js
async function filterRows(rows, match, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve(); // Microtasks don't yield the main thread; input still queues behind them
    if (match(row)) result.push(row);
  }
  show(result);
}

async function refresh(rows, match, show) {
  await scheduler.yield(); // No feature detection: scheduler doesn't exist in Safari, so this throws
  show(rows.filter(match));
}
```

### Exceptions and non-applicability

A single indivisible synchronous call can't be sliced — parsing a huge JSON payload, one expensive forced layout. Yielding around it is theatre. Move that work to a Worker when the data can be structured-cloned or transferred, or switch to chunked/streaming processing. Work that finishes well within a frame doesn't need slicing at all. For large pure computation, evaluate a Worker first (FE-PERF-005); this rule governs the part you decide to keep on the main thread.

### Verification and coverage boundaries

Record the filter interaction on a target device (or with CPU throttling): the longest task should be broken up, input should get handled between slices, and total time shouldn't balloon from over-slicing. Then disable the detection branch to simulate a browser without `scheduler.yield` and run the same interaction through the fallback. Switch queries mid-slice and confirm the old result never overwrites the new view.

INP was not measured on real devices for this rule; slice budgets, fallback resume latency, and actual Safari behavior need verification in the target application. The `scheduler.yield` compatibility picture follows MDN as of the verification date and should be rechecked before this rule is merged.

# Chapter 15 · Frontend Secure Coding

## FE-SEC-001 · Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks {#fe-sec-001}

**Level**: Mandatory · **Domain**: SEC

Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.

### Requirements

Based on browser DOM security semantics and **OWASP industry security engineering references (INDUSTRY, not passed off as W3C/WHATWG open standards)**, this rule sets the following mandatory requirements:

1. **Render untrusted text through plain-text channels by default**:
   - Any text from user input, URL query parameters, route fragments, server interfaces, third-party integrations, or local storage must by default be treated as **untrusted data**;
   - Native DOM rendering must use `textContent`, `document.createTextNode()`, and explicit `document.createElement()` structured node assembly; in frameworks such as React, Vue, Angular, and Svelte, use default text interpolation and let the framework escape automatically.
2. **Do not write directly to dangerous HTML sinks without allowlist sanitization**:
   - Never write strings that have not undergone strict allowlist sanitization to `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, React `dangerouslySetInnerHTML`, Vue `v-html`, Svelte `{@html}`, or Angular `bypassSecurityTrustHtml` and its siblings `bypassSecurityTrustUrl`, `bypassSecurityTrustResourceUrl`, `bypassSecurityTrustScript`, and `bypassSecurityTrustStyle` (any call in this family needs equal review; do not check only the Html one);
   - Even if API data "comes from our own backend", as long as it may contain user-submitted content, historically imported data, or third-party synced text, it likewise must not skip sanitization and be injected directly into HTML.
3. **Controlled rich text must use centralized DOM-level allowlist sanitization**:
   - When the business truly needs to render rich text, it must be cleaned through a single security-reviewed, continuously maintained DOM-parsing-level allowlist sanitizer; the sanitizer wrapper must register and expose for review its allowed tag set, attribute set, and URL protocol configuration (exposing only `sanitize(string): string` with invisible configuration does not count as compliant), and evaluate Trusted Types (`require-trusted-types-for 'script'`) as defense in depth (the test: once enabled, sanitized output must reach the sink as `TrustedHTML` produced by a registered Trusted Types policy, because the browser will block plain-string assignment; until then, at least keep the sink inventory and the sanitizer wrapper in one-to-one correspondence so enabling it stays feasible); re-parsing sanitized output through `template.innerHTML` carries context-mismatch/mXSS surface, so retest in the final mounting context, and do not splice a result sanitized for one context into another context;
   - After steps that rewrite HTML, such as Markdown conversion, auto-linking, or highlighting, sanitize again for the final output position. Do not splice raw tags or uncontrolled attributes back in after sanitization. After a library or policy upgrade, retest allowed formatting and rejected items;
   - **Hand-written regex denylists are strictly prohibited** (for example, trying to delete specific tags or attributes with regex) as a substitute for a proper HTML sanitizer.
4. **Dynamic links and resource addresses must pass protocol allowlist validation**:
   - The dynamic-address inventory consistently covers `<a href>`, form `action`, `window.open` targets, `<img src>`, and other navigable/loadable attributes; review points and this rule share that scope. Before assignment, parse with `new URL(...)` and validate by context tier: navigable contexts (href/action/window.open) allow only registered `https:` (`http:` only for explicitly registered public off-site homepage scenarios, with the trade-off recorded) or strictly limited same-site relative paths, rejecting unregistered protocols such as `javascript:`/`data:` and addresses containing userinfo; resource-loading contexts (img src, etc.) additionally check source domains and mixed content. Restricted targets such as login return follow the FE-SEC-003 allowlist separately; do not use this rule's public-homepage criteria to allow intranet/return addresses through.
5. **Form defense in depth with server governance and security response headers**:
   - Front-end output encoding and sanitization are a key client-side line of defense and should still be deployed together with server-side validation, minimized sensitive-credential exposure (such as `HttpOnly` session Cookies), and Content Security Policy (CSP).

### Rationale and typical failure consequences

When an application hands untrusted text directly to the browser HTML parser, the boundary between data and executable markup is completely broken, causing cross-site scripting (XSS) vulnerabilities. OWASP industry security references point out that once an attacker can inject executable code into a victim's browser context through an unescaped output point, they may steal front-end-readable session state, forge sensitive write requests as the user, or tamper with key business display on the page.

Common faulty implementations include:

- To bold a keyword in a prompt, casually splicing the whole copy from an interface or search box into a template string and assigning it to `element.innerHTML`;
- In a React/Vue/Svelte card, directly stuffing external Markdown conversion output or an interface description field into `dangerouslySetInnerHTML`, `v-html`, or `{@html}`, mistakenly believing "Markdown-rendered means naturally safe";
- Trying to filter dangerous tags with a few lines of regex replacement, only to be easily bypassed by mixed case, nested entity encoding, or non-standard attributes;
- Not validating the URL protocol of an external personal-homepage link and writing it directly to `<a href>`, so a click triggers unexpected protocol execution.

### Positive example

```ts
export interface CommentItem {
  authorName: string;
  bodyText: string;
  homepageUrl?: string;
}

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:']);

// Reject non-public targets (private, loopback, link-local) by default. This looks only at the literal hostname:
// a public name resolving to a private address (DNS rebinding) is invisible to the client; if the server will fetch the address, it must re-validate after resolution.
function isNonPublicHost(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 carrier-grade NAT shared space
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    );
  }
  if (host.includes(':')) {
    // IPv6 literal (URL parsing has normalized it, e.g. ::ffff:127.0.0.1 becomes ::ffff:7f00:1)
    if (host === '::' || host === '::1' || host.startsWith('2001:db8:') || host === '2001:db8::') {
      return true;
    }
    // For forms embedding an IPv4 address, extract the embedded address and judge that: v4-mapped
    // ::ffff:a.b.c.d, v4-compatible ::a.b.c.d (normalized, e.g. ::7f00:1), NAT64
    // 64:ff9b::/96 and 64:ff9b:1::/48, and 6to4 2002::/16 (embedded in groups 2-3)
    const embedded =
      host.match(/^::(?:ffff:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/) ??
      host.match(/^64:ff9b:.*:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (embedded) {
      const hi = parseInt(embedded[1] ?? '0', 16);
      const lo = parseInt(embedded[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    if (host.startsWith('64:ff9b:')) return true; // with only one group left, the embedded address must be in 0.x.x.x
    const sixToFour = host.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4})(?::|$)/);
    if (sixToFour) {
      const hi = parseInt(sixToFour[1] ?? '0', 16);
      const lo = parseInt(sixToFour[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    const first = parseInt(host.split(':')[0] || '0', 16);
    return (
      (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00
    );
  }
  // A dotless single-label name (e.g. http://intranet/) only resolves via intranet DNS;
  // treat it as non-public in the public-homepage context
  return !host.includes('.');
}

/**
 * Explicit protocol-allowlist check: a commenter's public external homepage may use https:/http:,
 * but non-public targets (private/loopback and the like) are rejected by default (a deployment that
 * truly needs intranet homepages must register that separately and change the check accordingly; never just
 * delete the check and allow everything). Login redirects are separately restricted per FE-SEC-003;
 * unknown or untrusted protocols and addresses containing userinfo are rejected.
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.username ||
      parsed.password ||
      !ALLOWED_LINK_PROTOCOLS.has(parsed.protocol) ||
      isNonPublicHost(parsed.hostname)
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Plain text by default: build the view with DOM node APIs and textContent; never write untrusted text into innerHTML.
 */
export function renderCommentCard(item: CommentItem): HTMLElement {
  const article = document.createElement('article');
  article.className = 'comment-card';

  const authorEl = document.createElement('strong');
  authorEl.textContent = item.authorName;

  const bodyEl = document.createElement('p');
  bodyEl.textContent = item.bodyText;

  article.append(authorEl, bodyEl);

  if (typeof item.homepageUrl === 'string' && item.homepageUrl.trim().length > 0) {
    const safeHref = normalizeSafeExternalUrl(item.homepageUrl);
    if (safeHref !== null) {
      const link = document.createElement('a');
      link.href = safeHref;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '访问作者主页';
      article.append(link);
    }
  }

  return article;
}

export interface AllowlistSanitizerConfig {
  readonly allowedTags: readonly string[];
  readonly allowedAttributes: Readonly<Record<string, readonly string[]>>;
  readonly allowedProtocols: readonly string[];
}

/**
 * The sanitizer configuration is registered and reviewed together with the wrapper: changing it
 * needs a security review and retesting of the rejection samples (non-allowlisted tags, inline
 * event attributes, dangerous protocols). Exposing only sanitize(string) while keeping the
 * configuration out of sight is not compliant.
 */
export const RICH_TEXT_SANITIZER_CONFIG: AllowlistSanitizerConfig = Object.freeze({
  allowedTags: Object.freeze([
    'p',
    'strong',
    'em',
    'ul',
    'ol',
    'li',
    'a',
    'code',
    'pre',
    'blockquote'
  ]),
  allowedAttributes: Object.freeze({ a: Object.freeze(['href', 'title']) }),
  // Rich-text links may include mailto:; comment homepage links go through
  // normalizeSafeExternalUrl, which does not allow it
  allowedProtocols: Object.freeze(['https:', 'http:', 'mailto:'])
});

// Browser and SSR wrapper example. Consumer projects must pin and review DOMPurify and their server-side DOM dependency.
// Each DOM Window gets an isolated instance, leaving the library-exported shared singleton untouched.
// Callers cannot inject a replacement implementation. Run the regression sample below in a real DOM test after upgrades.
import createDOMPurify from 'dompurify';

type RichTextSanitizer = ReturnType<typeof createDOMPurify>;
type DomWindow = Window & typeof globalThis;
const sanitizerInstances = new WeakMap<DomWindow, RichTextSanitizer>();
const allowedAttributesByTag = new Map(
  Object.entries(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).map(([tagName, attributes]) => [
    tagName.toLowerCase(),
    new Set(attributes.map((attribute) => attribute.toLowerCase()))
  ])
);
const allowedProtocolPattern = RICH_TEXT_SANITIZER_CONFIG.allowedProtocols
  .map((protocol) => protocol.replace(/:$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const allowedUriRegexp = new RegExp(
  `^(?:(?:${allowedProtocolPattern}):[^\\s]*|(?!(?:[A-Za-z][A-Za-z0-9+.-]*:|[/\\\\]{2}))[^\\s]*)$`,
  'i'
);

function normalizeSafeRichHref(raw: string, domWindow: DomWindow): string | null {
  const value = raw.trim();
  if (!value || /[\u0000-\u001F\u007F\\]/.test(value)) return null;
  if (/^mailto:/i.test(value)) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'mailto:' ? parsed.href : null;
    } catch {
      return null;
    }
  }
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(value)) {
    return normalizeSafeExternalUrl(value);
  }
  if (value.startsWith('//')) return null;
  try {
    const page = new URL(domWindow.location.href);
    if (
      page.origin === 'null' ||
      (page.protocol !== 'http:' && page.protocol !== 'https:') ||
      page.username ||
      page.password
    ) {
      return null;
    }
    const parsed = new URL(value, page);
    return parsed.origin === page.origin && !parsed.username && !parsed.password
      ? parsed.href
      : null;
  } catch {
    return null;
  }
}

function createRichTextSanitizer(domWindow: DomWindow): RichTextSanitizer {
  const sanitizer = createDOMPurify(domWindow);
  if (!sanitizer.isSupported) throw new Error('当前 DOM 环境不支持富文本净化');
  sanitizer.addHook('uponSanitizeAttribute', (node, data) => {
    const allowedAttributes = allowedAttributesByTag.get(node.nodeName.toLowerCase());
    if (!allowedAttributes?.has(data.attrName.toLowerCase())) {
      data.keepAttr = false;
      return;
    }
    if (
      node.nodeName.toLowerCase() === 'a' &&
      data.attrName.toLowerCase() === 'href' &&
      normalizeSafeRichHref(data.attrValue, domWindow) === null
    ) {
      data.keepAttr = false;
      return;
    }
    if (node.nodeName.toLowerCase() === 'a' && data.attrName.toLowerCase() === 'href') {
      data.attrValue = normalizeSafeRichHref(data.attrValue, domWindow) ?? '';
    }
  });
  return sanitizer;
}

function sanitizeRichHtml(dirtyHtml: string, domWindow: DomWindow): DocumentFragment {
  let sanitizer = sanitizerInstances.get(domWindow);
  if (!sanitizer) {
    sanitizer = createRichTextSanitizer(domWindow);
    sanitizerInstances.set(domWindow, sanitizer);
  }
  return sanitizer.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [...RICH_TEXT_SANITIZER_CONFIG.allowedTags],
    ALLOWED_ATTR: [...new Set(Object.values(RICH_TEXT_SANITIZER_CONFIG.allowedAttributes).flat())],
    ALLOWED_URI_REGEXP: allowedUriRegexp,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: null,
      attributeNameCheck: null,
      allowCustomizedBuiltInElements: false
    },
    FORBID_TAGS: ['style', 'script', 'iframe', 'object', 'embed', 'svg', 'math'],
    FORBID_ATTR: ['style'],
    RETURN_TRUSTED_TYPE: false,
    RETURN_DOM_FRAGMENT: true
  }) as DocumentFragment;
}
/** The only controlled-rich-text entry point; callers cannot inject a sanitizer or config. */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string
): void {
  const domWindow = container.ownerDocument.defaultView;
  if (!domWindow) throw new Error('富文本容器缺少受支持的 DOM Window');
  const cleanFragment = sanitizeRichHtml(untrustedRichHtml, domWindow);
  container.replaceChildren(cleanFragment.cloneNode(true));
}

// Consumer projects must execute this regression sample in browser/DOM tests with a locked DOMPurify dependency.
export function assertRichTextSanitizerRegression(domWindow: DomWindow): void {
  const head = domWindow.document.head;
  const page = new URL(domWindow.location.href);
  if (
    !head ||
    (page.protocol !== 'http:' && page.protocol !== 'https:') ||
    page.origin === 'null'
  ) {
    throw new Error('回归样本需要带 head 和 HTTP(S) 地址的 DOM 环境');
  }
  const dirty =
    '<img src=x onerror=alert(1)><a href="javascript:alert(1)">恶意脚本</a>' +
    '<a href="https://trusted.example@evil.example/x">userinfo</a>' +
    '<a href="//evil.example/x">protocol-relative</a><a href="\\evil.example/x">backslash</a>' +
    '<a href="http://127.0.0.1/">loopback</a><a href="/docs">站内</a>' +
    '<a href="mailto:help@example.test">邮件</a><strong>保留</strong>';
  const base = head.querySelector('base') ?? domWindow.document.createElement('base');
  const insertedBase = !base.isConnected;
  const previousBaseHref = base.getAttribute('href');
  if (insertedBase) head.prepend(base);
  base.setAttribute('href', 'https://evil.example/');
  try {
    const clean = sanitizeRichHtml(dirty, domWindow);
    const hrefs = [...clean.querySelectorAll('a[href]')].map(
      (link) => link.getAttribute('href') ?? ''
    );
    const expectedLocalHref = new URL('/docs', `${domWindow.location.origin}/`).href;
    if (
      clean.querySelector('img, [onerror]') ||
      hrefs.length !== 2 ||
      hrefs.some(
        (href) =>
          /^javascript:/i.test(href) ||
          href.includes('trusted.example@evil.example') ||
          href.startsWith('//') ||
          href.startsWith(String.fromCharCode(92)) ||
          /^http:\/\/127\.0\.0\.1(?:\/|$)/i.test(href)
      ) ||
      !hrefs.includes(expectedLocalHref) ||
      !hrefs.some((href) => /^mailto:/i.test(href)) ||
      !clean.querySelector('strong')?.textContent?.includes('保留')
    ) {
      throw new Error('富文本净化回归失败');
    }
  } finally {
    if (insertedBase) base.remove();
    else if (previousBaseHref === null) base.removeAttribute('href');
    else base.setAttribute('href', previousBaseHref);
  }
}
```

The link reads 访问作者主页 (visit the author’s homepage). The sanitizer implementation and allowlist stay inside the reviewed security module, so callers cannot replace either one.

### Negative example

```ts
interface UnsafeCommentItem {
  authorName: string;
  bodyHtml: string;
  homepageUrl: string;
}

// Violation 1: concatenating untrusted user/API text directly into an HTML string and writing it to innerHTML (likewise, never write directly to dangerouslySetInnerHTML / v-html / {@html})
export function renderUnsafeComment(container: HTMLElement, item: UnsafeCommentItem): void {
  container.innerHTML =
    `<article>` +
    `<strong>${item.authorName}</strong>` +
    `<p>${item.bodyHtml}</p>` +
    `<a href="${item.homepageUrl}">访问作者主页</a>` +
    `</article>`;
}

// Violation 2: relying on a fragile regex blocklist as a "sanitizer" while still writing directly to an HTML injection point
export function renderWithBrokenRegexFilter(container: HTMLElement, rawHtml: string): void {
  const superficiallyStripped = rawHtml.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  container.innerHTML = superficiallyStripped;
}
```

访问作者主页 means “Visit the author’s homepage.”

### Exceptions and non-applicability

- Only when the business explicitly needs to keep limited rich-text formatting (such as controlled help-center body text or announcement editor output) may controlled HTML be rendered through a single shared, security-reviewed DOM-level allowlist sanitizer, with allowed tags, attributes, and safe protocols tightened at the same time.
- Static read-only fragments generated entirely at build time from reviewed source code in the repository, containing no runtime external input interpolation (such as built-in static icon templates), may be managed as static resources after review confirms no external data flows in.

### Verification and coverage boundaries

- **Static-check slice (`static`, `partial`)**: dangerous sinks are tripwired — `innerHTML`/`outerHTML` assignment, `insertAdjacentHTML`, `document.write`, and `dangerouslySetInnerHTML` are checked by selectors; JSX literal `javascript:` hrefs are checked by a selector; Vue template `v-html` is checked by `vue/no-v-html`; and injection sinks in Vue script blocks are covered by the shared `sliceRules`. Literal `javascript:` hrefs in Vue and Svelte templates are checked by template-AST selectors, while `svelte/no-at-html-tags` checks `{@html}`. The eval family is checked by `no-eval`, `no-implied-eval`, and `no-new-func` (disabled in test blocks). Paired fixtures are in `fixtures/lint/`. Sanitized use that is genuinely needed is registered as an exemption with a reasoned `eslint-disable`, matching this rule's per-exemption registration requirement.
- **Manual-review boundary (`manual`)**: review Angular templates and `bypassSecurityTrustHtml`/`Url`/`ResourceUrl`/`Script`/`Style` calls manually. Whether the sanitizer configuration is right, dynamically assembled link protocols, and assignments such as `location.href = 'javascript:...'` cannot be checked; combine security review with consumer-project browser/real-DOM tests for the sanitizer wrapper and protocol allowlist. This repository does not install DOMPurify or execute the sanitizer sample.
- **Defense-in-depth boundary note**: client-side plain-text output and sanitization policy cannot replace server-side secure encoding, permission validation, and HTTP security header (such as CSP) governance.

## FE-SEC-002 · Never embed secrets in frontend bundles or public env vars; keep private credentials server-side {#fe-sec-002}

**Level**: Mandatory · **Domain**: SEC

Treat frontend build artifacts and public environment variables (such as VITE_*, NEXT_PUBLIC_*, NUXT_PUBLIC_*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes.

### Requirements

The Node side of this rule covers only BFF/server-route code shipped with the front end; secret custody inside a pure back-end service is out of scope here and governed by back-end standards — do not read this rule as "server code may not hold secrets". The new-window external-link boundary is covered by `FE-SEC-008` and log redaction by `FE-SEC-009`.

1. **Treat front-end build artifacts and public environment variables as public read-only**:
   - All HTML, JavaScript, CSS, Source Maps, and client-readable configuration delivered to the browser are transparent to any end user; **never hardcode or inline any private secret, API Secret, signing private key, database connection string, or internal management credential in front-end source or static resources**;
   - Public-prefix environment variables exposed to the browser by build tools and meta-frameworks (such as Vite `VITE_*`, Next.js `NEXT_PUBLIC_*`, Nuxt `NUXT_PUBLIC_*`, SvelteKit `PUBLIC_*`) **may hold only public non-sensitive information** (such as site title, public API prefix, and non-sensitive feature toggles). The delivery timing of public variables must be checked per framework; do not describe them all as build-time inlining: Vite `VITE_*` and Next.js `NEXT_PUBLIC_*` are substituted into client assets at production build time; Nuxt 4 `runtimeConfig.public` can be overridden at server runtime by `NUXT_PUBLIC_*` and is made public with the page payload, while pre-rendered static files are fixed at generation time; SvelteKit 3 declares variables with `public: true` through `defineEnvVars` and then reads them from `$app/env/public`, where `static: true` is inlined at build time and default dynamic variables are read at application runtime; **whenever they are delivered, only non-sensitive public configuration may be stored**.
2. **Keep private credentials strictly on the server**:
   - Any capability requiring a third-party private secret, OAuth Client Secret, payment signing secret, or internal service token must be called through a controlled back-end service or a meta-framework pure server route (such as BFF / Server Route), with user authentication and least-privilege checks completed on the server;
   - When the server lacks necessary configuration it should error and fail explicitly; never write hardcoded default credentials as a fallback in code; client reads of missing public configuration likewise fail explicitly instead of defaulting to a development environment or placeholder value.

### Rationale and typical failure consequences

Front-end code runs in end-user browsers outside the developer's physical control; any static secret written into bundle artifacts or sent directly by the browser can be fully extracted just by opening the Network / Sources panels in browser developer tools. A common security incident: a developer, for convenience, writes a third-party service secret that needs confidentiality into a `VITE_*` or `NEXT_PUBLIC_*` variable in `.env` and sends `fetch` requests directly from the browser; within minutes of launch, automated crawlers sweep it away, causing fraudulent use and data leakage;

### Positive example

This demonstrates only same-origin transport and public-configuration reading. The API prefix comes from controlled deployment, and the server validates origin, session, and object permissions per `FE-SEC-004`. Callers handle duplicate prevention, deadlines, and unknown results per `FE-API-002`.

```ts
// 1. The client reads only explicitly public, non-sensitive configuration, and reaches backend services that need private secrets through same-origin BFF routes
const rawPrefix = import.meta.env.VITE_PUBLIC_API_PREFIX;
if (!rawPrefix) throw new Error('VITE_PUBLIC_API_PREFIX 缺失');
// The prefix may only be a registered same-site API base: parse it against the current origin first,
// then validate. Bypass forms — backslash (/\host), protocol-relative (//host), embedded
// tab/newline — all resolve cross-origin, and path traversal (/api/../admin) no longer
// resolves to a registered base; reject them all so credentials:'same-origin' cannot be
// silently undermined.
const REGISTERED_API_BASES = new Set(['/api']);
function normalizeApiBase(raw: string): string {
  let parsed: URL;
  try {
    parsed = new URL(raw, location.origin);
  } catch {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
  if (
    parsed.origin !== location.origin ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !REGISTERED_API_BASES.has(pathname)
  ) {
    throw new Error('VITE_PUBLIC_API_PREFIX 必须为登记的站内 API 基址');
  }
  return pathname;
}
const PUBLIC_API_PREFIX = normalizeApiBase(rawPrefix);

export async function createCheckoutSession(orderId: string): Promise<Response> {
  return fetch(`${PUBLIC_API_PREFIX}/checkout/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ orderId })
  });
}
```

The error says that `VITE_PUBLIC_API_PREFIX` must match a registered API base on this site.

```ts
// 2. Keep client-public configuration clearly separate: fail explicitly when required config is missing; never hard-code private keys or sensitive defaults
export interface PublicRuntimeConfig {
  readonly apiBaseUrl: string;
  readonly appEnv: 'development' | 'staging' | 'production';
}

export function readPublicConfig(env: Record<string, string | undefined>): PublicRuntimeConfig {
  const apiBaseUrl = env.VITE_API_BASE_URL?.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(apiBaseUrl ?? '');
  } catch {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  if (
    (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error('Missing or invalid public config: VITE_API_BASE_URL');
  }
  // appEnv is likewise required: fail explicitly when missing instead of defaulting to development —
  // silently labeling a production build that forgot the variable as development is worse than an error
  const rawEnv = env.VITE_APP_ENV?.trim();
  if (rawEnv !== 'development' && rawEnv !== 'staging' && rawEnv !== 'production') {
    throw new Error(`Missing or unsupported VITE_APP_ENV value: ${rawEnv ?? '(missing)'}`);
  }
  // Return the normalized value without a trailing slash (URL.href adds '/' to a pathless base),
  // so callers building `${apiBaseUrl}/orders` never produce a double slash
  return { apiBaseUrl: parsedUrl.href.replace(/\/$/, ''), appEnv: rawEnv };
}
```

### Negative example

```ts
// Violation: putting private credentials that must stay server-side under a public
// frontend environment-variable prefix and sending them from the browser straight
// to a third-party service
const exposedProviderSecret =
  import.meta.env.VITE_PAYMENT_PROVIDER_SECRET ?? '<PLACEHOLDER_DO_NOT_PUT_SECRETS_IN_CLIENT>';

export async function callThirdPartyDirectlyFromBrowser(payload: Record<string, unknown>) {
  return fetch('https://api.third-party.example/v1/charges', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${exposedProviderSecret}`
    },
    body: JSON.stringify(payload)
  });
}
```

### Exceptions and non-applicability

- No business exemptions are allowed for prohibiting private secrets in client bundles; if any real credential ever mistakenly entered a front-end repository, build artifact, or public document, remove it immediately and rotate the secret.
- Front-end release identifiers a third-party service explicitly designs for public embedding in the browser (such as a public site identifier protected by a source-domain allowlist and independent server signature verification) are not private secrets, but their public nature and permission boundary must still be explicitly labeled in configuration comments.

### Verification and coverage boundaries

- **Static check slice (`static`, `partial`)**: selectors block public-prefix env names containing `SECRET`/`PRIVATE`/`PASSWORD`/`PASSWD`/`TOKEN`/`API_KEY`/`ACCESS_KEY`/`CREDENTIAL`/`JWT` substrings, ignoring case and also matching `APIKEY` and `ACCESSKEY`. Paired fixtures are in `fixtures/lint/`.
- **Manual-review boundary (`manual`)**: arbitrarily named secret values and built artifacts are outside this selector's coverage, and this repository has no built-in secret scanner for arbitrary business repositories. In-site API prefix validation must be retested against bypass samples: `/\host`, `//host`, prefixes containing tab/newline, `/api/../admin`, and prefixes with a query string or fragment must all be rejected.
- **Acceptance checks (recommended)**: business repositories should include local and CI secret scanning (such as Gitleaks), and build-artifact keyword inspection (verifying no private configuration key names or sensitive values in `dist/`) in pre-delivery checks, and check the server-to-client serialization parameter boundary together with `FE-SSR-001` and `FE-SSR-002`.

## FE-SEC-003 · Restrict return destinations {#fe-sec-003}

**Level**: Mandatory · **Domain**: SEC

Map untrusted return keys to approved destinations and reauthorize the resolved resource.

### Requirements

Prefer passing a destination identifier, mapped by the receiver to a fixed route. When a URL must be accepted, check it against every item in the following checklist; if any item fails, return to a safe same-site entry (do not pass it through, do not put it in history, do not keep forwarding it). Comparing only a domain fragment, path prefix, or protocol is prohibited:

1. **Register the allowlist first**: protocol (same-site relative paths, or registered `https:`), full origin (scheme+host+port, including the punycode form of IDNs), path templates, allowed parameter names and value domains, and fragment policy are each registered; fragments are rejected/dropped by default, and any exception must register its exact shape (such as an allowed in-page anchor pattern like `#section`) and must not carry a nested redirect target; unregistered origins, paths, or parameters are rejected.
2. **Parse and reconstruct**: after parsing with a trusted base via `new URL(input, trustedBase)`, reconstruct the destination taking only the validated `pathname` and allowed parameters: the reconstructed origin comes from the registered allowlist entry (the current origin for same-site, the registered `https:` origin for cross-origin), never from the input itself. Never assign the raw string directly to `location`/`href`. Reject when parameters repeat, are missing, or have multiple values contrary to the contract.
3. **Reject all bypass forms**: protocol-relative addresses (`//host/...`), backslashes (`\\host`, a single backslash inside the path), leading/embedded control characters and whitespace, `userinfo` (`https://expected@evil/`), non-default or unregistered ports, IDN/homograph hosts inconsistent with the registered origin, double encoding (such as `%252f`) and encoding traversal (`%2e%2e%2f`), unregistered protocols such as `javascript:`/`data:`, nested redirects that embed the return address in a parameter again (`returnTo` containing another `returnTo`/`next`/`url`), and intermediate forwarding pages not in the allowlist (same-origin paths that keep forwarding are likewise rejected).
4. **Authorization and forwarding**: after login completes, re-authorize the target resource under the new identity; carry only necessary business identifiers, and never keep forwarding credentials, the full address of the previous query, or arbitrary nested redirects. On rejection, record only the rejection category; do not write the full target address to logs (see FE-SEC-009).

Handle open internet bookmarks separately from login return: a bookmark is an off-site address the user chose themselves and explicitly confirmed; bookmark logic must not be borrowed to allow login return parameters through.

### Rationale and typical failure consequences

An off-site address can also use HTTPS. A same-origin return can also land on an intermediate page that keeps forwarding, or take the user back to the previous account's details.

### Positive example

```js
const destinations = new Map([
  ['orders', '/orders'],
  ['profile', '/account']
]);
/** @param {URLSearchParams} query @returns {string} Returns only a registered same-site path */
function returnPath(query) {
  const keys = query.getAll('returnTo');
  const key = keys.length === 1 ? keys[0] : undefined;
  return (key !== undefined && destinations.get(key)) || '/';
}
```

### Negative example

```js
function returnPath(query) {
  const target = query.get('returnTo');
  return target?.startsWith('https:') ? target : '/';
}
```

### Exceptions and non-applicability

Open internet bookmarks allow users to choose off-site addresses themselves; they must be stated separately from login return, show the destination explicitly, and be explicitly confirmed by the user, and bookmark logic must not be borrowed to allow return parameters through. Identity-protocol callback URIs match the registered contract exactly and cannot borrow generic bookmark logic.

### Verification and coverage boundaries

Compare valid keys, duplicate keys, unregistered keys, and valid keys whose identity has changed, and retest each bypass sample from the rule checklist (protocol-relative, backslash, control characters, userinfo, non-default port, double encoding, encoding traversal, unregistered protocol, nested redirect parameters, intermediate forwarding page). Record the final path and rejection category; rejected targets must not enter history or keep forwarding, and restricted details are still rejected by the server.

This repository has no business route allowlist; verify on the project's callback chain.

## FE-SEC-004 · Separate session transport, CSRF and authorization {#fe-sec-004}

**Level**: Mandatory · **Domain**: SEC

Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.

### Requirements

Do not write session identifiers to `localStorage`. When using a server session Cookie, satisfy each of the following criteria; failing any one is non-compliant:

- **Attributes**: `Secure` + `HttpOnly` are required; `SameSite=Lax` is the default, `Strict` for highly sensitive sessions used only same-site, and `None` only when cross-site carrying is truly needed, which must come with `Secure` and the token validation below; prefer the `__Host-` prefix (requires `Secure`, `Path=/`, no `Domain`); set no `Domain` or only the minimum necessary domain, and do not widen it to a parent domain shared with subdomains; `Path` takes the minimum scope (`/` when using `__Host-`; record the trade-off when relying on path isolation).
- **Lifecycle**: set idle and absolute expiry limits; rotate the session identifier on login, privilege elevation, and identity switching, clearing old permissions, drafts, and in-flight results; logout must invalidate the session on the server, not just delete the client Cookie. HttpOnly only restricts script reading; the browser may still carry the Cookie in requests.

For write operations with automatically attached credentials, the CSRF protection minimum combination is: a synchronizer token (or equivalent session-bound token) issued by the server, bound to the current session, and validated on every state-changing request, with the token never passed via GET; `Origin`/`Referer` and Fetch Metadata (`Sec-Fetch-Site`) validated as defense-in-depth signals, failing closed (rejecting) Cookie-authenticated write requests when signals are missing or mismatched, unless token validation has passed and the contract explicitly states the client scope where that signal may be absent. Changing state with GET is prohibited. Relying only on SameSite, only on CORS, or only on the presence of a custom request header does not count as completing CSRF protection.

CORS only controls response sharing: when carrying credentials cross-origin, list trusted origins exactly and explicitly set `Access-Control-Allow-Credentials: true`; never combine `Access-Control-Allow-Origin: *` with credentials; responses must carry `Vary: Origin` (and preflight-related `Vary: Access-Control-Request-Headers/Method`); passing preflight does not equal being authorized. Menu visibility serves interaction only; the server still validates the current principal, action, and target object each time.

An explicit authorization-header scheme is an exception, not the default: state the token storage location (preferably memory, short-lived, never long-term in `localStorage`), the exposure that XSS can immediately steal/impersonate it, and rotation and revocation methods, and independently check resource access permissions.

### Rationale and typical failure consequences

Even if the browser does not let scripts read the response, the write may still take effect. Having only role markers without object-level checks mixes together different business scopes of the same role.

### Positive example

```text
Set-Cookie: __Host-session=<opaque>; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=<idle-limit-seconds> (fictional example; absolute expiry is enforced server-side)
Cancel appointment R7
Browser → same-origin POST carrying the session cookie and the anti-forgery token bound to that session (request header)
Server → validate the session, token binding, Origin/Sec-Fetch-Site, R7 ownership, and current cancellable state
Missing/mismatched token, origin signals that do not match, or object outside the authorized scope → reject; appointment and notifications both stay unchanged
Cross-origin read → only the exact trusted origin + Allow-Credentials + Vary: Origin; a passed preflight still requires per-request authorization
```

### Negative example

```text
Storing the session identifier and role in localStorage long-term after login
Page hides the cancel button → API performs the cancellation based solely on the passed-in role
The frontend cannot read the cross-origin receipt → concludes outright that the cancellation was not executed
```

### Exceptions and non-applicability

Public read-only pages without a login state need not generate session tokens. An explicit authorization-header scheme must state token storage (preferably memory, short-lived, not long-term in `localStorage`), XSS exposure, and rotation/revocation, and must still independently check resource access permissions.

### Verification and coverage boundaries

In an isolated service, compare three cases — legitimate write, missing anti-forgery proof, and exceeding object permissions — checking business records and notification counts. Add a cross-origin read sample and record the browser read result separately.

The static selector checks only string-literal first arguments to direct `localStorage.setItem(...)` calls for key names containing `token`, `jwt`, or `session`, with positive/negative fixtures under `fixtures/lint/`. Dynamic keys, `window.localStorage.setItem`, direct property writes, and keys without those terms are not detected. Server policy and actual data must be verified. This repository's page tests cannot prove session security.

## FE-SEC-005 · Authorize file access and isolate previews {#fe-sec-005}

**Level**: Mandatory · **Domain**: SEC

Treat type hints as untrusted, check access on each read and isolate active content from the application origin.

### Requirements

The file picker's `accept`, extensions, declared types, and size hints are only for early feedback. The server validates item by item against the following checklist; failing any item means isolation/rejection, and "transferred" must not be displayed as "safe to view":

- **Actual format**: determine the real type from magic bytes and parsing/decoding results (for example, images must decode and documents must open in a controlled parser); mismatch with the extension/declared type means rejection. Validate upload permission, single-file and total size, and file count.
- **Decompression and malicious content**: for archives, limit entry count, total decompressed size, and compression ratio (against decompression bombs), and reject entry paths with `../` or absolute paths; scan for malicious files by risk, and isolate files that fail or await scanning so they cannot be previewed or downloaded.
- **Storage**: filenames are display metadata only (clean path separators and control characters against path traversal); store on disk with random storage keys outside the Web root, never building paths or URLs from user filenames.

Reading originals, thumbnails, and previews each requires checking principal, tenant, version, and authorization, with check results bound to the specific version's bytes. Responses and presentation must satisfy:

- **Response headers**: `Content-Type` is determined by the server from validation results, with `X-Content-Type-Options: nosniff`; original and active-content downloads carry `Content-Disposition: attachment` (filename encoded and cleaned); preview document responses carry a CSP sandbox, and the two forms are not equivalent — choose by what the preview contains: `Content-Security-Policy: sandbox` adds sandbox restrictions only and does not limit subresource loading; `default-src 'none'; sandbox` additionally blocks every subresource and suits converted previews that need none (a preview containing images or styles would be emptied by it, so do not apply it blindly). Untrusted content must not be presented inline as `text/html` on the application origin.
- **Sandboxing**: for active content such as HTML and SVG, prefer static results after trusted conversion; when embedded preview is truly needed, use an isolated origin (independent domain/subdomain, carrying no application Cookies and not same-origin with the application) plus `<iframe sandbox>`: grant `allow-scripts` alone when scripts truly need to run, but never together with `allow-same-origin` (same-origin content holding both can remove its own sandbox), reviewing and recording each grant. Never write raw files into a same-origin page (`innerHTML`/`document.write`, etc.; see FE-SEC-001).
- **Short-lived access URLs**: bind principal, tenant, file version, and a single purpose, with short validity, revocability, and invalidation on authorization revocation; long-lived shareable URLs are prohibited, and full URLs must not be recorded in logs/telemetry (see FE-SEC-009). Local-preview object URLs are reclaimed when the last consumer releases them (see FE-PERF-003).

### Rationale and typical failure consequences

After an attachment is replaced, old check results may be applied to new bytes. Even if the detail API rejects access, an unauthenticated preview URL may keep exposing the file.

### Positive example

```text
Attachment D version 3 → pending inspection (quarantined storage); show progress only
Version 3 passes → authorized users get that version's static preview: server sets Content-Type + nosniff + CSP sandbox
Original download → re-authorize + Content-Disposition: attachment; the short-lived URL is bound to principal/version/purpose and revocable
Replaced by version 4 → back to pending inspection; a late version-3 result does not unlock the preview, and old short-lived URLs are invalidated
```

### Negative example

```text
File picker allows images only → a completed upload is treated as proof the file is trusted
Reusing a filename that matched the previous check → embedding the original directly in the app page
```

### Exceptions and non-applicability

Explicitly public static resources may be read under a public cache policy. Public distribution still constrains the publishing principal and the execution environment for active content.

### Verification and coverage boundaries

Use harmless samples covering type mismatch (magic bytes inconsistent with the declaration), over-limit, archive entry traversal, replacement during checking, and authorization revocation. Check response headers (Content-Type/nosniff/Content-Disposition/CSP sandbox) and sandbox form separately for originals, thumbnails, and previews, and after closing the panel confirm late results are no longer received and object URLs are reclaimed.

Storage and authorization services must cooperate; front-end resource-reclamation tests can only prove local behavior.

## FE-SEC-006 · Bound third-party script privileges {#fe-sec-006}

**Level**: Recommended · **Domain**: SEC

Review vendor code, data flows and failure behavior before loading it in a privileged page.

### Requirements

First list the pages, storage, and network the script can read, and verify whether it can be changed to minimal-field events or a restricted frame. A third-party script loaded in the same page has the same privileges as first-party scripts: it can read the DOM and storage and send requests with the page origin, so "limiting privileges" cannot be achieved by agreement; it requires isolation — prefer minimal-field event forwarding, next a cross-origin `iframe sandbox` (grant `allow-scripts` alone when the script truly needs to run, but never together with `allow-same-origin`: same-origin content holding both can remove its own sandbox). Permissions Policy can only supplement an iframe embedding by narrowing powerful features (camera, geolocation); it cannot narrow a same-page third-party script's ability to read the DOM and storage or send requests, so never treat it as isolation for same-page scripts. When a same-page script is truly needed, review it to the same standard as same-origin code. Load lazily per the authorization policy, and stop collection and forwarding on refusal or withdrawal. Make clear the source of downstream scripts actually executed.

After authorization is withdrawn, an already-loaded script cannot truly be unloaded: stop collection, clear queues and listeners, delete/disable via the vendor API, and when you cannot confirm it has fully stopped, require a page refresh before counting withdrawal as effective, recording the residual handling. CSP `script-src` (including nonce/strict-dynamic) and Trusted Types serve as defense in depth, limiting executable sources and dangerous sinks.

For external resources whose content can be pinned, evaluate version pinning and SRI, and check CORS for cross-origin resources at the same time. Frequently changing services cannot maintain security through one stale digest; check change notification, source policy, isolation, and disabling methods. Refusal to load an optional script must not block the main flow.

### Rationale and typical failure consequences

Passing the order object as-is to an analytics service sends later-added fields out with it. Even if the page removes the entry point, already-registered listeners may keep collecting.

### Positive example

```js
function recordCheckout(consent, track, itemCount) {
  // Consent must carry an expiry: consent that was never granted, was withdrawn, lacks
  // expiresAt, or has expired must not be sent. Note that with expiresAt missing,
  // undefined <= Date.now() is false, so an expiry comparison alone would let
  // consent with no expiry through.
  if (
    consent?.granted !== true ||
    !Number.isFinite(consent.expiresAt) ||
    consent.expiresAt <= Date.now()
  )
    return;
  if (!Number.isSafeInteger(itemCount) || itemCount < 1) return;
  track('checkout', { size: itemCount > 5 ? 'large' : 'small' });
}
```

### Negative example

```js
function recordCheckout(track, order) {
  track('checkout', { ...order, url: location.href });
}
```

### Exceptions and non-applicability

When an essential service such as payments is unavailable, explicitly block the steps depending on it and keep a recovery entry. Collect approved fields only on pages and at times the policy allows.

### Verification and coverage boundaries

In a test environment, refuse script loading, withdraw authorization, and repeatedly enter and leave the page, checking requests, queues, listeners, and the main flow. After adding an order field, re-check the actual outbound payload.

This repository integrates no third-party tracking service; actual authorization and network behavior need acceptance in the target application.

## FE-SEC-007 · Rehearse CSP in report-only mode before enforcing it {#fe-sec-007}

**Level**: Recommended · **Domain**: SEC

Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on.

### Requirements

Picture an existing site getting its first CSP, or an old policy being tightened. Enforce it cold and you may block your own scripts, fonts, API calls, and third-party widgets in one go — and you'll find out from user complaints. Rehearse first, then enforce, in four steps.

1. **Start in report-only mode, and make sure reports actually go somewhere.** Send the candidate policy as `Content-Security-Policy-Report-Only` and declare where violations should be posted: define an endpoint name in the `Reporting-Endpoints` header and reference it with `report-to <name>` in the policy. During the transition you can also keep the deprecated `report-uri <URL>` for browsers that don't support `report-to` yet; browsers that do support `report-to` ignore `report-uri`, and the two produce different payload formats, so your collector has to parse both. A report-only policy with no reporting directive does nothing at all — it neither blocks nor reports. The report-only header can't be delivered in a `<meta>` element, and the `sandbox` directive is ignored in report-only mode (it doesn't even produce reports), so you can't rehearse sandboxing that way; `frame-ancestors` only reports during observation and starts actually blocking embedding on switch day, so both need separate handling at the switch (step 3). Govern the report endpoint itself, too: rate-limit it against flooding, redact `documentURL`/`blockedURL` — which can carry sensitive query strings — per `FE-SEC-009` with a retention limit, and never auto-allowlist anything based on reports. Report-only mode protects nothing; don't tell anyone the site is "protected by CSP" while you're still only watching.
2. **Judge the observation period by coverage, not by days on a calendar.** It has to cover the main page templates, the signed-in flows, and the low-traffic paths that still matter — payment, password reset, file upload. If natural traffic won't get you there on a quiet site, fill the gaps with automated crawls or manual walkthroughs. Sort every report into a bucket and act accordingly: your own resource missing from the policy means fix the code or add the narrowest source that covers it; a legitimate third-party dependency gets the smallest directive that works, after the review in FE-SEC-006; noise from browser extensions and injected tooling gets logged and filtered, never allowlisted. **Never silence reports by adding `'unsafe-inline'`, `'unsafe-eval'`, or `*`** — that turns the policy into decoration. A report that smells like a real injection (a script from a domain nobody recognizes, a strange `blockedURL`) is a security incident, not something to revisit after the observation period.
3. **When you enforce, change the header name, not the policy.** Once the observation holds up, move the exact same string from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`, keep the reporting directives in place, and keep collecting violations (the `disposition` field flips from `report` to `enforce`, which tells the phases apart). Have the rollback ready and rehearsed before you switch: one release should be enough to fall back to report-only or to the previous enforced policy. Don't sneak directive changes into the same release as the switch — if something breaks, you won't know whether enforcement itself or the new directive did it. The exception is directives observation cannot rehearse: a policy containing `sandbox` must not go fully live by header rename alone — the sandbox restrictions were ignored throughout observation and act on the page for the first time on switch day, so verify their effect on previews and plugins under enforcement in staging first, or switch in stages (enforce the version without `sandbox`, then add `sandbox` in its own round). The same goes for `frame-ancestors`: confirm the list of legitimate embedders before switching.
4. **Tighten in later rounds of report-only.** Leave the enforced policy alone and send the stricter candidate — dropping a CDN origin, say, or moving to nonce plus `'strict-dynamic'` — as a report-only header alongside it, then repeat steps 2 and 3. Browsers evaluate each policy independently: the enforced one blocks, the report-only one just reports. That's exactly what makes gradual tightening workable. If you use nonces, generate a fresh random one per response and never reuse it; a nonce baked into the template is no nonce at all.

### Rationale and typical failure consequences

Enforce an unrehearsed policy and the usual story is a login page that won't load its scripts or a payment widget rendered blank, with the team locating the damage from support tickets. The quick fix — loosening the policy to `'unsafe-inline' *` — leaves CSP in place on paper and nowhere else. The opposite failure is just as common: report-only goes up with no endpoint, or with an endpoint nobody reads, and months later the "observation period" ends and enforcement breaks exactly what it would have broken on day one. Allowlisting extension noise is quieter but worse in its own way: you're writing attack surface into the policy by hand.

### Positive example

A site serving mostly its own assets sends the candidate policy in report-only mode, endpoint declared on the same response:

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy-Report-Only: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

After the observation covers the main templates and signed-in flows and every violation has been triaged, the same string moves to the enforcing header, reporting kept on:

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

If images, fonts, or API calls come from other origins, add the narrowest source the reports justify during observation (for example `img-src 'self' https://cdn.example.com`) instead of preemptively opening things up to `https:` or `*`. Set expectations for report volume, too: `base-uri 'none'` breaks legitimate `<base>` elements, and `default-src 'self'` reports inline scripts/styles and `data:` images one by one — triage those during observation instead of loosening the policy in a panic.

### Negative example

```html
<!-- Report-only in a meta element does nothing: no blocking, no reports,
     while the team thinks it is monitoring -->
<meta http-equiv="Content-Security-Policy-Report-Only" content="default-src 'self'" />
```

```http
# Enforced without a trial run, then loosened with unsafe-inline and a wildcard source to silence violations.
# This policy defends nothing.
Content-Security-Policy: default-src * 'unsafe-inline' 'unsafe-eval'
```

### Exceptions and non-applicability

If an injection attack is being actively exploited, skip the full observation and enforce immediately to stop the bleeding — but turn reporting on at the same time, keep a rollback ready, and do the triage and tightening afterwards. Static hosting where you can't control response headers forces you into `<meta>` delivery: `frame-ancestors`, `report-uri`, `sandbox`, and report-only mode are all ignored there (`report-to` does work in meta, but the endpoint it references must be declared by a `Reporting-Endpoints` response header, so without header control the reports still have nowhere to go), and that reduced coverage must be stated plainly rather than presented as equivalent. A brand-new site whose resource origins are fully under your control and which has been walked through end to end under enforcement in staging can shorten the production observation — reporting should still stay on.

### Verification and coverage boundaries

Check the HTML response headers across templates in staging or production, confirm the reporting endpoint is HTTPS and receives a deliberately triggered test violation (load an image the policy would block), and match the triage log against policy changes to make sure no noise got allowlisted. After enforcing, walk the sign-in, submission, and third-party widget flows, and actually perform one rollback.

This repository has no production site or report collector, so report delivery rates, browser differences, and the effect of switching have to be verified in the target application. Browser support for `report-to` was not tested here; the compatibility picture follows MDN as of the verification date.

## FE-SEC-008 · Explicitly declare rel="noopener noreferrer" when opening external links in a new window {#fe-sec-008}

**Level**: Recommended · **Domain**: SEC

Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults.

### Requirements

1. **Hold the new-window external-link boundary**:
   - Modern HTML links' `_blank` usually already has implicit `noopener` behavior. To make the policy explicit for older hosts and control referrer passing, this handbook adopts a stricter explicit convention.
   - All `<a>` links using `target="_blank"` to open external sites should explicitly declare `rel="noopener noreferrer"`;
   - When opening an external address with `window.open(url, '_blank', 'noopener,noreferrer')`, likewise pass `noopener,noreferrer` explicitly, both preventing the external site from manipulating the source page through `window.opener` in older host environments and avoiding leaking potentially sensitive information in the current page path or query parameters through `Referer`. Note that with `noopener`, `window.open` returns `null` and the caller cannot get the new window handle; do not judge opening failure from this or write further `opener` collaboration logic.

### Rationale and typical failure consequences

An external-site link that omits `rel="noopener noreferrer"` can leak business context possibly attached to the source page URL through `Referer`, or cause reverse tabnabbing in old embedded WebViews: the external site navigates the source page to a look-alike login page through `window.opener`, and the user returning to the original tab can hardly notice.

### Positive example

```html
<!-- Links that open external sites in a new window state rel="noopener noreferrer" explicitly -->
<a href="https://example.org/security-reference" target="_blank" rel="noopener noreferrer">
  查看外部安全文档
</a>
```

查看外部安全文档 means “View external security documentation.”

```ts
// window.open likewise passes its features argument explicitly; with noopener
// it returns null, and that must not be treated as failure
export function openExternalReference(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
```

### Negative example

```html
<!-- Violation: an external link opens a new window without stating rel="noopener noreferrer" explicitly -->
<a href="https://partner.example/report" target="_blank">打开外部合作页面</a>
```

打开外部合作页面 means “Open the partner page.”

### Exceptions and non-applicability

- Only in same-site popup scenarios that explicitly need `window.opener` bidirectional communication with strict same-origin `origin` validation may `noopener` be exempted after security review; no cross-site external link should omit `rel="noopener noreferrer"`.
- Same-origin in-site links opening in a new window do not require `noreferrer`, but declaring it explicitly is harmless and a uniform form is easier to review.

### Verification and coverage boundaries

- **Static check slice (`static`, `partial`, `warn`)**: a literal `target="_blank"` missing `noopener`/`noreferrer` (each missing part reported separately) is flagged at `warn` by the local rule `lingxiao/no-blank-without-rel`, and Vue templates are checked by `vue/no-template-target-blank` (also `warn`), with paired fixtures in `fixtures/lint/`; elements with `{...spread}` and dynamic `rel` values pass. `warn` does not block CI, matching this rule's Recommended level; hits are confirmed in review.
- **Manual-review boundary (`manual`)**: `window.open` feature strings, dynamically assembled `rel` values, and `origin` validation for same-origin collaboration exemptions cannot be checked and need review.

## FE-SEC-009 · Never emit credential material in frontend logs, error reports, or diagnostics {#fe-sec-009}

**Level**: Mandatory · **Domain**: SEC

Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers.

### Requirements

The Node side of this rule covers only BFF/server-route code shipped with the front end and its log surface; log governance inside a pure back-end service is out of scope here and governed by back-end standards.

1. **Mandatory redaction in front-end logs, error reporting, and diagnostic output**:
   - Browser console logs, global exception-monitoring telemetry, network-interceptor diagnostic logs, and test export artifacts **must never output or report `Authorization`, `Cookie`, `Set-Cookie`, `Proxy-Authorization`, private API Keys, passwords, one-time token plaintext, or full URL query strings containing credentials**;
   - Diagnostic output keeps only redacted field names, source locations, or status-code summaries (for example, replacing sensitive request headers with `'[REDACTED]'` in every case). If you really need the header shape for debugging, use an allowlist: only explicitly allowed header names keep their values, everything else becomes `[REDACTED]` — a blocklist sooner or later misses credential headers nobody listed, like `x-api-key` or `x-auth-token`. Split by surface: on the browser surface, `Cookie`/`Set-Cookie` are already forbidden read/write headers, so redaction focuses on `Authorization`, API Keys, and credential-bearing URLs; on the server/BFF log surface, `Cookie`, `Set-Cookie`, and upstream credentials must also be redacted, and server logs must not be forwarded as-is to client telemetry.

**Failure evidence also has data boundaries.** For form failures, record only allowed error codes, field names, and publicly shareable trace identifiers. Directly copying request bodies, signed download addresses, whole exceptions, or preview screenshots may carry input content into tickets and persistent logs.

### Rationale and typical failure consequences

When wrapping request error reporting, serializing the whole `Request` / `headers` object directly to a third-party monitoring platform lands large numbers of online users' `Authorization` Bearer tokens and `Cookie`s in plaintext in the log system; log access is usually far broader than production database access, so one log leak equals a bulk credential leak, remediable afterwards only by rotation.

### Positive example

```ts
// Record only allowed actions and status codes; do not copy request headers, raw errors, or response bodies.
export function checkoutDiagnostic(response: Response) {
  return { action: 'createCheckout', status: response.status };
}

// When you need the header structure for debugging, use an allowlist: only
// explicitly allowed headers keep their values, everything else is [REDACTED].
// A blocklist sooner or later misses credential headers like x-api-key or
// x-auth-token that nobody thought to list; an allowlist cannot.
const ALLOWED_HEADERS = new Set(['content-type', 'accept', 'cache-control']);
export function redactedHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, name) => {
    out[name] = ALLOWED_HEADERS.has(name.toLowerCase()) ? value : '[REDACTED]';
  });
  return out;
}
```

### Negative example

```ts
export function reportOutboundFailure(requestHeaders: Headers): void {
  // Violation: printing raw request headers containing Authorization / Cookie
  // directly to the console or a remote error log
  console.error('Outbound request debug:', Object.fromEntries(requestHeaders.entries()));
}
```

### Exceptions and non-applicability

- No business exemptions are allowed for prohibiting authentication credential plaintext in front-end logs and telemetry; if any real credential ever mistakenly entered a log, telemetry, or public document, remove it immediately and rotate the secret.
- Recording only error codes, field names, and publicly shareable trace identifiers is not an exemption but the normal form this rule requires.

### Verification and coverage boundaries

Fill query parameters and forms with recognizable fictitious markers and make the request fail. Check the console, telemetry payloads, and exported error reports; the markers should not appear in unauthorized places. Test samples must not come from real users.

- **Manual-review boundary (`manual-only`)**: log redaction cannot be checked by a static checker, and this repository has no built-in secret scanner for arbitrary business repositories.
- **Acceptance checks (recommended)**: business repositories should include client log-redaction unit tests and CI secret scanning in pre-delivery checks.

# Chapter 16 · Node.js Frontend Environment, Package Management, Build, and Dependencies

## FE-ENG-001 · Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs {#fe-eng-001}

**Level**: Mandatory · **Domain**: ENG

Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, forbid --force or --legacy-peer-deps to mask incompatibilities, and keep framework toolchain versions inside their official compatibility matrix (for example Angular 22).

### Requirements

1. **Pin the supported Node.js LTS and package-manager compatibility range**:
   - The supported **Node.js LTS** and package-manager range must be explicitly declared in `engines.node` and `engines.npm` in `package.json` (or the chosen package manager's equivalent constraint, together with `.nvmrc` and the `packageManager` field); `packageManager` is only a declaration, so CI must verify that the package-manager version actually running matches the declaration: pnpm/yarn may enable Corepack to fetch the declared version, but note Corepack only ships with Node up to before 25 (`<25.0.0`) — from Node 25 on it is no longer bundled, so pnpm/yarn projects on 25+ must install Corepack manually first (for example `npm install -g corepack` in CI) before `corepack enable`, or pin and verify the package-manager version some other way; do not assume it is there out of the box; npm's Corepack shim is not enabled by default and `corepack enable` does nothing for npm, so npm projects must pin the Node version (npm ships with Node, e.g. via setup-node) and verify `npm --version` against the declaration — Corepack must not be presented as the way to pin npm. That range must also fall within the real intersection of the `engines` declared by the project's core toolchain (builder, test runner, lint, and type checker);
   - Broad ranges without an upper major-version bound (such as `>=20.0.0` or `>=24.15.0`) are prohibited, so an unsupported runtime or a future breaking major version does not slip through by default; this prohibition also applies to `engines.npm` (and equivalent package-manager constraints) — `"npm": ">=11.0.0"` without an upper bound does not comply, write a bounded range such as `"npm": "^11.0.0"`.
2. **Commit and maintain a single authoritative lockfile**:
   - Each independently installed project root must commit exactly one authoritative lockfile matching the chosen package manager (one of `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, or `bun.lock`);
   - Do not mix multiple lockfiles in the same directory, and do not add the lockfile to `.gitignore`. A library-only package published externally likewise commits a lockfile so its own CI builds are reproducible; its external compatibility range is expressed by the union of `engines`, and being library-only is no reason to omit the lockfile.
3. **Ensure reproducible builds through a clean-install command**:
   - CI/CD pipelines, release builds, and cross-machine reproduction environments must use a clean-install command that strictly follows the lockfile and does not rewrite it (such as `npm ci`, `pnpm install --frozen-lockfile`, or `yarn install --immutable`);
   - When `package.json` and the lockfile are out of sync, the install step must be made to error out directly and be fixed, rather than silently re-resolving the dependency tree in CI.
4. **Strictly prohibit using `--force` or `--legacy-peer-deps` to mask dependency conflicts**:
   - On encountering `ERESOLVE`, incompatible peerDependencies versions, or a Node version mismatch, the real version matrix of the conflicting packages must be checked and the problem thoroughly resolved by upgrading, downgrading, replacing the dependency, or isolating it as an independent sub-project;
   - **Using `--force` or `--legacy-peer-deps` to forcibly bypass a conflict in local install scripts, CI configuration, the README, or agent automation commands is prohibited, as is silently enabling it via `legacy-peer-deps=true` (or equivalent) in `.npmrc`**.

5. **Observe the framework's official toolchain compatibility matrix**: projects adopting Angular `22.x` must pin the runtime environment and compiler versions inside the officially supported ranges — Node.js `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, and RxJS `^6.5.3 || ^7.4.0` — avoiding hidden metadata-generation or incremental-compilation errors from incompatible compiler versions. Matrix values follow the registered official Version compatibility page; re-check them when upgrading the major version and do not copy them to other major versions. Other frameworks likewise follow their own official compatibility matrices, checked together with the `engines` intersection in point 1.

**First find the installation boundary.** From the actual CI working directory, search upward for the package-manager declaration and the workspace root. A shared workspace is usually managed by the root lockfile. Independently installed sample projects may each have their own lockfile. On seeing multiple lockfiles, first check the install commands and ownership to avoid deleting the wrong one.

### Rationale and typical failure consequences

The front-end engineering toolchain (TypeScript, ESLint, Stylelint, Vite, Vitest, framework compiler plugins, and so on) has strict contract constraints on the Node runtime and peerDependencies:

- An unbounded `engines.node` lets a developer or CI image fall into an unsupported non-LTS version, causing native-module compilation failure or abnormal runtime behavior;
- Mixing multiple lockfiles or running `npm install` in CI causes different transitive-dependency minor versions to be pulled at different times and on different machines, so that a previously passing build and tests suddenly crash with no source change;
- Using `--force` or `--legacy-peer-deps` to suppress dependency-resolution errors does not eliminate the real incompatibility; instead it postpones the problem to runtime or build time, causing two copies of a framework instance to be bundled, the TypeScript language service to crash, or static-rule plugins to silently fail.

### Positive example

The following fragments show the manifest and the install job respectively. A complete project must also define a `verify` script. This example is an npm project: `packageManager` is only a declaration and Corepack does not manage npm, so the pipeline pins Node 24.24.0 via setup-node (which bundles npm 11.21.3) and verifies the actual `npm --version` against the declaration; pnpm/yarn projects instead enable Corepack and verify that package manager's version.

```json
{
  "name": "order-console-web",
  "private": true,
  "type": "module",
  "packageManager": "npm@11.21.3",
  "engines": {
    "node": "^24.15.0",
    "npm": "^11.21.3"
  },
  "devDependencies": {
    "eslint": "10.17.0",
    "stylelint": "18.2.0",
    "typescript": "6.0.3",
    "vite": "8.4.3",
    "vitest": "5.1.2"
  }
}
```

```yaml
# .github/workflows/ci.yml (key install step: clean install strictly from the single lockfile)
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: '24.24.0'
          cache: npm
      # npm is not managed through Corepack (its shim is disabled by default): it ships with the Node version pinned above, so verify the actual version
      - name: Verify actual npm version matches packageManager declaration
        run: test "$(npm --version)" = "11.21.3"
      - name: Clean install strictly from package-lock.json
        run: npm ci
      - name: Run full verification gate
        run: npm run verify
```

### Negative example

```json
{
  "name": "order-console-web",
  "private": true,
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "setup": "npm install --legacy-peer-deps",
    "ci:install": "npm install --force"
  }
}
```

```bash
# Violation: both package-lock.json and pnpm-lock.yaml are committed at the same root, and CI sidesteps the conflict with npm install --legacy-peer-deps
git ls-files "*lock*"
# package-lock.json
# pnpm-lock.yaml

npm install --legacy-peer-deps
```

The negative example above breaks four rules at once: an `engines.node` without an upper major-version bound lets through unsupported non-LTS versions; mixing dual lockfiles destroys the single source of truth for dependencies; `npm install` in CI permits transitive dependencies to drift; and `--legacy-peer-deps` / `--force` mask the real version incompatibility.

### Exceptions and non-applicability

- A publicly released general-purpose tool library or framework plugin may declare in `engines.node` an explicit union of multiple supported LTS major versions (such as `^22.22.0 || ^24.15.0`), but open-ended ranges without an upper bound are prohibited, and its own CI must still verify with a lockfile clean install.
- A legacy sub-project independently isolated in the repository for historical reasons may retain an independent `package.json` and a single lockfile in its subdirectory, but it must not be mixed with the root directory's or another package manager's lockfile.
- Using `--force` or `--legacy-peer-deps` to mask dependency incompatibility has **no exception**.
- **Non-Angular-22 major versions**: Node/TypeScript version requirements for other Angular major versions should be checked against the corresponding version's official documentation; do not apply the Angular 22 ranges directly.

### Verification and coverage boundaries

In an independent checkout, change a direct dependency to a range not satisfied in the lock. An npm project running `npm ci` should exit non-zero with the lockfile unchanged. Use a matching manifest as the control. This command rebuilds the dependency directory, so avoid destructive experiments on a workspace in use.

- **Static-check slice (`static`, `partial`)**: `scripts/check-engines-lockfile.mjs` checks three mechanically decidable things — `engines.node` is declared and is not an unbounded `>=` range, exactly one lockfile sits in the directory, and `scripts` contain no `--force`/`--legacy-peer-deps` — and is run for real against the repository root; directory fixtures are in `fixtures/lint/` (materialized from `.fixture` suffixes before running). The checker does not judge LTS status or range semantics: forms such as `*`, `>=20.0.0 || >=22.0.0`, `>=20.0.0 <99`, and `^18.0.0` (already EOL) all pass it, and it does not check the `engines.npm` upper bound or force-install flags in `.npmrc`/CI/README either — those need manual review.
- **Manual-review boundary (`manual`)**: dependency-matrix intersection calculation and semantic review of CI pipeline scripts still need a human.
- During review and handoff, check `engines.node` / `packageManager` in `package.json`, the lockfile list in repository version control, the CI workflow install command, and the actual log of re-running `npm ci` (or the corresponding package manager's frozen-lockfile install command) in a clean environment.

## FE-ENG-002 · Separate build targets, runtime capabilities, and the tested scope {#fe-eng-002}

**Level**: Recommended · **Domain**: ENG

Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline. Public env-var secrets are governed by FE-SEC-002 and dependency evaluation by FE-ENG-003.

### Requirements

1. **Strictly distinguish build compilation targets, runtime capabilities, and the actually tested scope**:
   - A **build compilation target** (such as TypeScript `target`, Vite `build.target`, or a CSS transpilation target) only controls syntax transpilation and **usually does not automatically inject runtime polyfills for missing browser Web APIs or new standard-library methods**;
   - When choosing browser runtime APIs and CSS features, refer to **Web Platform Baseline** to assess support status: prefer `Widely Available` features; for `Newly Available` or experimental capabilities, runtime feature detection and graceful degradation must be explicitly implemented, or a controlled polyfill introduced after assessment;
   - Never claim that "configuring `chrome111` / `firefox114` / `safari16.4` build targets" means "actually tested and passing on all of the above browsers".
2. **For the public environment-variable and secret boundary, see the main rule FE-SEC-002**: delivery timing of public variables and the ban on secrets in them are governed uniformly by FE-SEC-002; this rule does not repeat those requirements.
3. **For third-party dependency assessment, see the main rule FE-ENG-003**: the necessity, licensing, maintenance, install scripts, transitive dependencies, and bundle-size assessment for adding/upgrading dependencies are all carried out and recorded under FE-ENG-003; this rule does not repeat those requirements, to avoid maintenance drift in two places.

### Rationale and typical failure consequences

- **Confusing compilation targets with runtime capabilities**: calling a newer Web API in source (for example certain new standard collection methods or experimental DOM APIs) builds successfully, but an older supported browser throws a `TypeError` directly at runtime, causing a blank core page;
- **Disordered dependency bloat and supply-chain risk**: introducing, for a few lines of simple formatting or validation logic, a package that has not been updated for years, has unclear licensing, or carries dozens of deep transitive dependencies significantly increases initial-load JS size, slows the build, and expands the security-vulnerability and compliance risk surface.

### Positive example

```ts
// Runtime feature detection: never infer from build.target that a browser must provide a given runtime API
export async function copyShareLink(url: string): Promise<'copied' | 'manual-fallback'> {
  const writeText =
    typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function'
      ? navigator.clipboard.writeText.bind(navigator.clipboard)
      : undefined;
  if (!writeText) {
    return 'manual-fallback';
  }
  try {
    await writeText(url);
    return 'copied';
  } catch (error) {
    const errorName =
      error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
        ? error.name
        : undefined;
    if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
      return 'manual-fallback';
    }
    throw error;
  }
}
```

### Negative example

```ts
// Violation: assuming a modern build.target guarantees the runtime APIs exist, and calling them without any feature detection
export async function copyWithoutDetection(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
```

The negative example above does not check the availability of `navigator.clipboard` in the target runtime environment; in a non-secure context or a restricted host it throws a runtime exception directly.

### Exceptions and non-applicability

- An application running only in a controlled intranet fixed-kernel container (such as an internal desktop shell with a clearly locked version number) may use the corresponding runtime APIs according to the actually tested fixed kernel version, but the applicable host restriction must still be noted in the architecture documentation.
- Pure build-time Node development dependencies do not count toward the initial browser bundle size, but their open-source license, Node compatibility range, and supply-chain source reliability must still be checked.

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether build-target declarations match actual runtime capabilities cannot be automatically judged by a generic syntax linter.
- Real browser runtime tests are recommended as the backstop.

## FE-ENG-003 · Evaluate dependencies at their installation boundary {#fe-eng-003}

**Level**: Recommended · **Domain**: ENG

Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile, and verify framework package-import aliases (such as SvelteKit 3

### Requirements

Write out the gap to be solved, and first try existing platform capabilities, shared utilities, and already-installed packages. Compare candidates' official sources, maintenance and security advisories, runtime and peer dependencies, install scripts, transitive dependencies, incremental bundle size, and license obligations. Distinguish tools used only for building from code, icons, and fonts delivered with the artifact.

When upgrading, locate lockfile ownership and check direct and transitive changes. Framework upgrades must also verify toolchain configuration such as import aliases: SvelteKit 3.x no longer provides `$lib` by default, and continuing to import it without another alias triggers `module_removed_lib`; use relative paths, or confirm `package.json` already contains `"imports": { "#lib/*": "./src/lib/*" }` before using `#lib/*`, and imports must carry a file extension — write `.js` even when the source file is `.ts` (such as `#lib/server/rules-service.js`): without the extension `vite build` passes but `svelte-check` reports the module cannot be found. Scaffolding may configure it for you; do not assume every project has the mapping. Put necessary companion upgrades together and separate unrelated formatting. Save a recoverable known-good combination and verify the actual entry points and artifacts against the changelog. When licensing or the support range is unclear, list the items to be verified before deciding whether distribution is possible.

### Rationale and typical failure consequences

A development machine continuing to use old dependencies may mask clean-install conflicts; assuming scaffolding already configured import aliases makes imports fail wholesale in another project. A package used only to format dates may also bring in multiple sets of language resources, change time-zone handling, and increase distribution obligations.

### Positive example

```text
Dependency evaluation record (fill-in template; record each item when adding/upgrading; fill the trial line only if a candidate was actually tried — when keeping the existing dependency without a trial, say so instead of copying a passing comparison)
Need and gap: the existing amount column shows currency by language; the current formatter lacks offline exchange rates
Candidate and source: <package@version / official repository>; alternative: reuse the existing formatter
License: <license>; transitive-dependency licenses <list>; obligations when distributing with the artifact <conclusion>
Maintenance and security: latest release <date>, security-advisory response <record>, install scripts <present/absent and contents>
Impact: <n> new transitive dependencies, incremental bundle size <KB>, peer dependencies <range>, lockfile diff <link>
Trial (fill in only on the branch that introduces/upgrades it): zero, negative, and different-decimal-place comparisons pass; clean install with zero conflicts
Decision: keep the existing dependency. If an offline-rate need arises, evaluate the data source and license separately
Exit: rollback method and the recoverable known-good combination <notes>
```

### Negative example

```text
Need: add currency to the amount column
Action: bring in a whole UI library, upgrade the framework along the way, and re-resolve every subproject lockfile
Basis: the home page opens on this machine
```

### Exceptions and non-applicability

An independent tool experiment may first compare candidates in an isolated environment. Before it enters the real dependency tree, source, support, and licensing still need to be checked.

### Verification and coverage boundaries

Install from an empty install directory according to the target lock, check the newly added packages, peer dependencies, and static assets, then compare the development and production builds with the same set of boundary data. After simulating a rollback, re-run the entry points.

This repository's lockfile check can only verify the in-repository manifest; project trade-offs, maintenance status, and licensing need separate review.

## FE-ENG-004 · Verify public configuration and source maps at delivery {#fe-eng-004}

**Level**: Mandatory · **Domain**: ENG

Build with explicit modes, parse public settings and inspect served files as well as source map references.

### Requirements

Record the execution command, the mode, whether variables come from the build or the runtime environment, and their consumers. Parse booleans, numbers, and enums; when a required value is missing or invalid, fail explicitly. Switching the server environment does not rewrite client constants that have already been inlined. When the same bundle is deployed across environments, check the runtime public configuration's loading order, caching, and version.

List pages, chunks, static assets, and Source Maps separately according to the distribution strategy. A private map corresponds to the actual build identifier and stays in a controlled symbolication channel; check the public manifest, old caches, and direct-access results. Do not rely on removing the reference comment to keep a map secret; also check whether the map's `sourcesContent` carries original source text not approved for distribution.

### Rationale and typical failure consequences

The string `false` is truthy in a condition. A payment entry point that appears closed in the test environment may be unexpectedly enabled in the production bundle. A map file with its reference hidden may also become public when the whole directory is copied.

### Positive example

```ts
// The flag in this example is required: missing or invalid means failure. Optional flags need their own explicit-default branch; do not reuse this function as a silent fallback for them.
function parseFeature(value: string | undefined): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error('Invalid public feature setting');
}
// The release job separately checks the public directory against the controlled mapping list
```

### Negative example

```ts
const enabled = Boolean('false');
// sourcemap: 'hidden' is set, yet the whole output directory is published as public assets
```

### Exceptions and non-applicability

An open-source project may explicitly permit publishing maps. Even if the source is open, re-check whether it carries private paths, configuration, or source not approved for distribution.

### Verification and coverage boundaries

Build three variants — missing value, misspelled value, and explicit false — and check the actual entry point in each. Serve files according to the manifest from an isolated static site, verify that the private map is not delivered, and at the same time symbolicate one test stack trace with the matching build.

You need the actual target pipeline and static hosting in hand for this; type checking cannot verify CDN or map access permissions.

# Chapter 17 · Architecture, Module Boundaries, and Large-Scale Governance

## FE-ARCH-001 · Define domain module boundaries, unidirectional dependencies, and stable public exports {#fe-arch-001}

**Level**: Recommended · **Domain**: ARCH

Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.

### Requirements

1. **Draw layer and domain boundaries by responsibility, keeping dependencies one-way**:
   - A front-end project should clearly distinguish the **application assembly layer** (route entry points, layout orchestration), **business domain modules** (state, API contracts, and views organized with high cohesion around business capabilities), and the **shared foundation layer** (design variables, base UI components, shared contracts, and pure utility functions);
   - Dependency direction stays strictly one-way (assembly layer -> domain layer -> shared foundation layer); the shared foundation layer must not depend back on specific business domains, and peer business domains should not form a mesh of mutual references.
2. **Expose stable contracts through narrowed public export entry points**:
   - Each business domain module or internal shared package should provide a clear public entry point (such as a controlled `index.ts` or the `exports` mapping in `package.json`), explicitly named-exporting only the components, functions, and types promised stable externally;
   - Module-internal implementation files (such as `internal/`, state details, private formatting helpers) are non-public contracts, which authors may freely refactor without breaking external callers.
3. **No deep internal-path coupling across modules**:
   - When an external module consumes a target capability, it must import only from the target module's public export entry point. **Never penetrate into the other side's internal directories through deep relative paths** (for example `../../../orders/internal/price-cache.js`).
4. **No circular dependencies, and control barrel-file side effects**:
   - Strictly no runtime `A -> B -> A` circular imports between modules; pure type cycles (both directions `import type`, with no runtime edge after compilation) may be exempted, but must be marked in review and must not mix in value imports — a value import in either direction is treated as a runtime cycle. When multiple domain modules need to share interface types or validation logic, move the shared contract down into a foundation contract module both depend on;
   - Public export entry points prefer explicit named exports (`export { ... }` / `export type { ... }`); avoid stuffing modules with top-level side effects or whole heavy dependency sets indiscriminately via `export *` into a giant single barrel file. Whether `export *` breaks tree-shaking depends on module side-effect declarations and bundler handling and must not be asserted across the board — judge by artifact analysis — while the risks of slowing hot updates and exposing internal APIs always exist.

### Rationale and typical failure consequences

- **Deep internal-path coupling**: once several business pages directly reference a module's internal private files not promised stable, any later directory adjustment, internal state refactor, or file rename becomes a breaking change affecting the whole repository;
- **Circular-dependency hazards**: under ESM live bindings and bundler module evaluation order, circular references easily trigger runtime `ReferenceError: Cannot access '...' before initialization`, inconsistency between test loading behavior and production artifacts, and hard-to-troubleshoot module initialization races;
- **Giant unbounded exports**: casual `export *` exposes internal draft functions as de facto public APIs and bundles whole unrelated subtrees into the initial bundle when a single utility function is imported.

### Positive example

```ts
// 1. Shared contract at the bottom layer: src/shared/contracts/money.ts (depends on no business code above it),
//    re-exported explicitly through the shared contracts' public entry src/shared/contracts/index.ts; consumers do not import money.ts directly
export interface MoneyAmount {
  readonly currency: 'CNY' | 'USD';
  readonly minorUnits: number;
}
// src/shared/contracts/index.ts: export type { MoneyAmount } from './money.js';

// 2. Orders domain public entry: src/modules/orders/index.ts (explicit named exports of the stable contract; internal/ stays hidden)
export { calculateOrderSummary } from './internal/summary.js';
export type { OrderDraft, OrderSummary } from './internal/types.js';

// 3. Checkout domain consumer: src/modules/checkout/checkout-service.ts (one-way dependency only via the public entry and shared contracts)
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';
import type { MoneyAmount } from '../../shared/contracts/index.js';

export function buildPayableAmount(draft: OrderDraft): MoneyAmount {
  const summary = calculateOrderSummary(draft);
  return summary.total;
}
```

### Negative example

```ts
// The negative-example file is src/modules/checkout/checkout-service.ts
// Violation 1: the checkout module reaches into the orders module's private internal files, coupling directly to a cache implementation with no stability commitment
import { __rawOrderCache } from '../orders/internal/order-cache.js';
// Violation 2: checkout also depends back on the public orders entry; orders/internal/summary.ts separately has
//   import { buildPayableAmount } from '../../checkout/checkout-service.js';
// which, together with this file's imports, makes the dependency bidirectional: orders <-> checkout (only this file's side is shown)
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';

export function inspectOrderTotal(orderId: string): string {
  const cachedDraft: OrderDraft | undefined = __rawOrderCache.get(orderId);
  if (!cachedDraft) return '订单不可用';
  return String(calculateOrderSummary(cachedDraft).total);
}
```

The negative example above binds external callers to the internal implementation detail `__rawOrderCache` and simultaneously creates an `orders <-> checkout` bidirectional circular reference; refactoring either side breaks the other side or scrambles initialization order.

### Exceptions and non-applicability

- Very small single-page tools or teaching demo projects (very few files, no multi-domain division) need not force-split multiple directory layers for formal layering's sake, but should still avoid circular dependencies and implicit global coupling.
- During governance of a legacy large front-end system, temporary compatibility re-export shims marked `@deprecated` may be used to eliminate deep imports in stages, with a clear cleanup deadline.
- Same-module unit tests may import the module's internal pure functions as needed for white-box boundary testing, but business code should not reuse that internal path.

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: this handbook's main repository currently includes no architecture-boundary plugin; module responsibility division and dependency direction need manual checking in code review and architecture design review.
- Large front-end business projects may additionally configure `package.json#exports` to encapsulate internal paths as needed, or introduce dependency-boundary static-check tools in the project (such as ESLint import boundary rules or dependency-graph detection scripts) as an automated backstop.

## FE-ARCH-002 · Choose repository isolation topology by real dependency boundaries and prefer incremental evolution {#fe-arch-002}

**Level**: Reference · **Domain**: ARCH

Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.

### Requirements

1. **Choose the lightest repository topology by real reuse and release boundaries**:
   - **Single standalone project**: for a single business application with no external package publishing or multi-end reuse needs, prefer a single root `package.json` with clear internal module layering (see `FE-ARCH-001`), avoiding premature multi-layer package orchestration;
   - **Workspace (monorepo)**: when multiple front-end applications share the same design system, API contracts, or base utility libraries and need atomic cross-package changes, unified toolchain versions, and integration acceptance, prefer the package manager's native Workspace capability for unified management;
   - **Independent sub-project isolation**: when one repository contains conflicting framework major versions, mutually exclusive TypeScript or compiler-plugin peer ranges, or subsystems with entirely different lifecycles (such as a new application and a legacy admin slated for decommissioning), prefer isolating installation and builds in independent directories, independent `package.json`, and independent authoritative lockfiles, avoiding forcing conflicting dependencies into the same root dependency tree (this rule is reference-level; see FE-ENG-001 for the forced-install parameter prohibition).
2. **Legacy architecture rework prefers gradual evolution over blind rewriting**:
   - For legacy front-end projects with high business complexity or continuous iteration, prefer gradual replacement along route entry points, business vertical slices, or independent component boundaries (the strangler pattern), ensuring every stage has a genuinely runnable artifact, an automated regression baseline, and a clear rollback path;
   - Before inventorying hidden business rules and equivalence acceptance cases, avoid big-bang whole rewrites that freeze business requirements for months.
3. **Record the architecture decision boundaries**:
   - When adjusting repository topology or introducing independent isolation directories, note in the architecture documentation each sub-project's responsibility ownership, its respective verification commands, the shared-contract approach, and the final exit conditions for temporary isolation directories.

Review directory reorganization and behavior changes separately; for a worked example of splitting filter-condition state ownership from route to request to list, see FE-ARCH-003 — not repeated here.

### Rationale and typical failure consequences

- **Blindly following the monorepo trend**: splitting many internal packages "for the sake of splitting" and introducing a heavy task orchestrator while there is only a single Web application causes duplicated configuration, lengthy build chains, IDE type-navigation lag, and sharply higher newcomer onboarding costs;
- **Ignoring real dependency conflicts**: forcing sub-projects depending on different major versions of React/Vue/Angular or mutually exclusive TypeScript versions into a single root `package.json` often forces the team to use `--legacy-peer-deps`, downgrade checks, or turn off strict type checking, causing hard-to-locate runtime failures;
- **Rewriting from scratch without a baseline**: old systems contain large amounts of edge business judgment and historical compatibility logic; large-scale rewrites detached from gradual delivery often drift from continuously changing new requirements over a long development cycle, finally becoming hard to switch over or erupting in widespread regressions after launch.

### Positive example

Each workspace should carry its own `verify` script, and a missing one should fail the root verification (do not silently skip with `--if-present`, consistent with FE-GATE-002's guard against false greens; this rule is reference-level, and the mandatory requirement lives in FE-GATE-002); the legacy sub-project's `npm ci` reinstall and verification run separately, with reinstall cost and destructiveness (rebuilding the dependency directory) arranged on their own, not reinstalling on every verification.

```json
{
  "name": "commerce-platform-root",
  "private": true,
  "engines": {
    "node": "^24.15.0"
  },
  "workspaces": [
    "packages/contracts",
    "packages/ui-tokens",
    "apps/storefront",
    "apps/merchant-portal"
  ],
  "scripts": {
    "verify:workspace": "npm run verify --workspaces",
    "verify:legacy": "npm --prefix legacy-admin run verify"
  }
}
```

```text
# Example of directory boundaries for gradual evolution:
# - packages/* and apps/* share one toolchain and workspace lockfile, holding stable public contracts and new business apps
# - legacy-admin/ depends on a mutually exclusive legacy framework, so it is isolated in its own directory with its own lockfile and migrated route-slice by route-slice into apps/merchant-portal, never mixing dependency trees
commerce-platform/
  package.json
  package-lock.json
  packages/
    contracts/
    ui-tokens/
  apps/
    storefront/
    merchant-portal/
  legacy-admin/          # Kept isolated, outside the root workspaces; deleted wholesale once migration finishes
    package.json
    package-lock.json
```

### Negative example

```json
{
  "name": "single-landing-page-overengineered",
  "private": true,
  "workspaces": [
    "packages/button-color",
    "packages/date-format-one-liner",
    "packages/header-title",
    "apps/legacy-v1-conflicting-ts",
    "apps/modern-v2-latest-ts"
  ],
  "scripts": {
    "install:fix": "npm install --legacy-peer-deps",
    "rewrite:all": "echo 'Freeze features for 6 months and rewrite everything from scratch'"
  }
}
```

The negative example above, on one hand, over-splits a single simple site's scattered functions into tiny packages with no reuse value, and on the other forces new and old systems with mutually exclusive TypeScript and framework versions into the same Workspace, installable only via `--legacy-peer-deps`, while attempting a whole rewrite from scratch without a gradual switching mechanism.

### Exceptions and non-applicability

- This rule is a **[reference]**-level practice guide; the specific repository topology depends on team size, cross-application reuse frequency, CI build resources, and security permission isolation requirements.
- If the team already has a mature multi-repository publishing and automated version-upgrade process, and cross-team independent authorization is the primary need, there is no need to force-merge into a single-repository monorepo.

### Verification and coverage boundaries

Verify by topology: in a clean checkout (no `node_modules`), clean-install each sub-project from its own lockfile and run its own `verify`, confirming shared workspaces use only the root lockfile and isolated sub-projects do not depend on the root dependency tree. Then run a negative check: temporarily rename or remove one workspace's `verify` script and confirm the root `verify:workspace` fails explicitly instead of silently skipping it; the legacy sub-project's verification command passes on its own, and its retirement conditions are recorded in the architecture documentation.

- **Manual review only (`manual-only`)**: repository topology reasonableness and migration-path feasibility cannot be judged by static code checkers; assess them in architecture review (RFC/ADR) together with the dependency version matrix, build time, and rollback plan.

## FE-ARCH-003 · Assign route, request and view decisions once {#fe-arch-003}

**Level**: Recommended · **Domain**: ARCH

Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh.

### Requirements

Answer three questions first. Which information must survive a refresh, which parameters does the server accept, and can the current result still be shown? The route entry point parses shareable conditions, the domain query converts them to API parameters and validates the response, and page state decides result ownership and recovery. The view displays state and emits intent.

When the user actively changes conditions, the page number may be reset. When handling history back navigation, restore according to the target URL; do not trigger another reset write-back. Sensitive drafts do not go into the URL. A small page can cover these responsibilities with functions in the same file.

### Rationale and typical failure consequences

If a watcher and the request layer each change the page number, clicking Back immediately pushes the user back to page one. Converting every error to an empty array leaves the view unable to distinguish no data from failure.

### Positive example

The flow text is a design sketch, not runnable code; URL parsing functions are implemented by the project, and the stale-request invalidation mechanism follows FE-ASYNC-001's generation guard.

```text
On page 4, actively change the filter → write the new criteria and page 1 in one go → query by the new URL
Browser back → parse the original criteria and page 4 → read-only restore; the old request is invalidated
Open the same URL directly → use the same parsing function and permission check
```

### Negative example

```text
Route changes → page resets the page number → listener rewrites the route
Request wrapper returns [] after catch → component shows “没有订单” (no orders)
```

### Exceptions and non-applicability

A transient unsubmitted search term may stay only in the component. When global navigation and local tabs each have independent history, state the scope of the Back button.

### Verification and coverage boundaries

For the same deep link, compare first open, refresh, returning from detail, and repeated forward/back. Check the URL, request parameters, result ownership, and history length, and separately test permission changes.

This repository has no generic route-layering checker; architecture trade-offs are judged together with entry points and navigation records.

## FE-ARCH-004 · Review design-system changes through consumers {#fe-arch-004}

**Level**: Recommended · **Domain**: ARCH

Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.

### Requirements

From real callers, list inputs, event timing, slot constraints, controlled state, accessible names, focus return, and theme variables. Extract only stable shared semantics, leaving domain decisions such as order approval and member freezing to callers. Avoid piling up boolean switches named after pages.

Before changing default behavior, inventory all callers (both explicit arguments and those relying on defaults must be listed; sampling cannot substitute for the inventory); for behavior verification, pick one ordinary and one exceptional entry point as controls, then cover the remaining callers by impact. When a breaking change occurs, state the switching scope, the rollback method, and the old entry point's exit conditions.

### Rationale and typical failure consequences

Restoring to the trigger in a desktop dialog looks reasonable. Batch deletion removes the trigger, and a drawer containing a dialog may also land focus on the obscured background.

### Positive example

```text
Consumer contract checklist (fill in item by item before the change)
Component: confirmation dialog; responsible for opening, closing, keyboard handling, and focus return (APG Dialog pattern)
Inputs/events: timing and payloads of open, onConfirm, onCancel; slot constraints
State semantics: controlled/uncontrolled, accessible name, theme-variable scope
Consumers: order page (submit action and failure message), list page (when the original button disappears after deletion,
  provide the next row or the list heading as the focus-return target), nested entry inside the drawer
Default-behavior change: full caller list (including those relying on defaults) + normal/exception comparison verification
Rollback: switch scope, exit conditions for the old entry point
```

### Negative example

```text
Reading the order route and calling the approval API inside the generic confirmation dialog
Adding one more isXxxPage parameter for each new business case
Every close path focuses the first button on the page
```

### Exceptions and non-applicability

For a single business entry point, prefer a local implementation. Move something up only when multiple consumers share a well-defined behavior contract or unified maintenance is clearly needed.

### Verification and coverage boundaries

Compare the default, explicit, and nested usages in the list, checking rejection, cancellation, successful removal, and second opening. Switch themes and lengthen translations, checking unrelated pages are not changed by global selectors.

Component snapshots cannot prove each entry point's focus, permissions, and recovery; combine with consumer walkthroughs.

# Chapter 18 · Unit, Component, and End-to-End Testing

## FE-TEST-001 · Use controllable Promises to construct deterministic asynchronous ordering tests {#fe-test-001}

**Level**: Reference · **Domain**: TEST

Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.

### Requirements

1. When verifying behavior sensitive to completion order — asynchronous races, stale-result protection, interleaved loading states, error retries, and the like — it is recommended to use deterministic synchronization means such as a **controllable Promise (Deferred)** to explicitly orchestrate when each request is issued, suspended, completed, or failed, and to **avoid guessing execution order with an unstable fixed `setTimeout`**.
2. Constructing a controllable asynchronous test should follow three basic practices:
   - **Truly connect the controllable loader to the production controller**: inject the `deferred.promise` created on each call as the loader's return value into the real production state controller (such as `RuleExplorerController`) and call real production methods (such as `controller.selectRule(...)`); do not rewrite a demo version of the controller in the test;
   - **Explicitly observe order and intermediate state**: assert the order in which requests A and B were issued; release B, wait for B to settle, and assert the intermediate state; then release the late A, wait for A to fully settle, and assert the completion order and that the terminal state still belongs to B;
   - **Weigh the implementation by layer**: at the pure state/data layer, prefer controllable Promises to verify late responses that cannot be cancelled or were cancelled too late; for timer/debounce logic, prefer fake timers; for real browser interaction and real HTTP paths, verify with Playwright `page.route()` together with `waitForResponse` / `requestfailed`.
3. This rule is a **[reference]**-level practice guide: a controllable Promise is one concrete implementation verified in this repository as clear and zero-jitter, and it **must not be mandated as the only asynchronous testing means for all projects**; the mandatory force of deterministic timing proof comes from the acceptance criteria of `FE-ASYNC-001`, while this rule only provides an implementation method and imposes no mandate on its own.

### Rationale and typical failure consequences

If a race test relies on "make request A `setTimeout(100)`, request B `setTimeout(20)`, then `sleep(200)` in the test", under high CI load, cold starts, or different operating-system scheduling it easily leads to:

- occasional timing inversion causing the test to flake for no reason (flaky);
- in the actual test, A already returning before B is issued, so no out-of-order scenario is constructed at all, yet the test "passes green" and creates a false sense of safety;
- the test ending early after only asserting "the old request had `abort()` called on it", without verifying whether late data is really blocked by the state layer when cancellation is too late or the underlying operation cannot be cancelled.

### Positive example

The following is excerpted from this repository's actually passing `tests/unit/deferred.ts` and `tests/unit/async-controller.test.ts` (calling the `selectRule` method of the production controller `examples/rule-explorer/src/controller.ts`): of the 7 timing verifications, only 1 out-of-order case is shown here; see the test files in the repository for the rest. Fixtures are read as real JSON from `generated/explorer/` by `loadRealIndex` / `loadRealDetail`; their source is indicated here in call form, and the fragment cannot run independently of the in-repository fixtures.

```ts
import { RuleExplorerController } from '../../examples/rule-explorer/src/controller.js';
import type {
  RuleDataLoader,
  RuleDetailDocument,
  RuleIndexDocument
} from '../../examples/rule-explorer/src/types.js';
import { createDeferred, type Deferred } from './deferred.js';

interface RecordedRequest {
  readonly ruleId: string;
  readonly deferred: Deferred<RuleDetailDocument>;
  readonly signal?: AbortSignal;
}

// 1. Build a controllable loader: each loadRuleDetail returns its deferred.promise (deliberately not rejecting immediately on abort, simulating late cancellation)
function createControllableLoader(indexDoc: RuleIndexDocument) {
  const requests: RecordedRequest[] = [];
  const loader: RuleDataLoader = {
    async loadIndex(): Promise<RuleIndexDocument> {
      return indexDoc;
    },
    loadRuleDetail(ruleId: string, signal?: AbortSignal): Promise<RuleDetailDocument> {
      const deferred = createDeferred<RuleDetailDocument>();
      requests.push({ ruleId, deferred, signal });
      return deferred.promise;
    }
  };
  return { loader, requests };
}

// 2. Drive the sequence deterministically: A sent first -> B sent later -> B succeeds first -> A succeeds late -> assert send order, completion order, and terminal state
const indexDoc = loadRealIndex();
const detailA = loadRealDetail('FE-HTML-001');
const detailB = loadRealDetail('FE-CSS-001');
const { loader, requests } = createControllableLoader(indexDoc);
const controller = new RuleExplorerController(loader);
await controller.initialize();

const events: string[] = [];
const runA = controller.selectRule('FE-HTML-001').finally(() => events.push('A-settled'));
const runB = controller.selectRule('FE-CSS-001').finally(() => events.push('B-settled'));

// Confirm the send order and that the abort was signalled
expect(requests.map((r) => r.ruleId)).toEqual(['FE-HTML-001', 'FE-CSS-001']);
expect(requests[0]?.signal?.aborted).toBe(true);

// Resolve B first and wait for it to settle
requests[1]?.deferred.resolve(detailB);
await runB;
expect(controller.getState().detail?.id).toBe('FE-CSS-001');

// Then resolve the late A, wait for it to fully settle, and assert B was not overwritten
requests[0]?.deferred.resolve(detailA);
await runA;
expect(events).toEqual(['B-settled', 'A-settled']);
expect(controller.getState().selectedRuleId).toBe('FE-CSS-001');
expect(controller.getState().detail?.id).toBe('FE-CSS-001');
expect(controller.getState().detailError).toBeNull();
expect(controller.getState().detailLoading).toBe(false);
```

### Negative example

```ts
// Counterexample: guessing the interleaving with fixed waits, without proving A settles after B, let alone waiting for A to actually finish
test('fragile race test', async () => {
  void controller.selectRule('FE-HTML-001'); // Internally assumed to return in 80ms
  void controller.selectRule('FE-CSS-001'); // Internally assumed to return in 20ms
  await new Promise((r) => setTimeout(r, 50)); // A may not have returned yet at this point!
  expect(controller.getState().detail?.id).toBe('FE-CSS-001');
});
```

### Exceptions and non-applicability

- When timers, polling, exponential backoff, or debounce/throttle logic are involved, fake timers fit the behavior under test better than a hand-written Deferred.
- When real browser rendering, the real Fetch pipeline, HTTP status codes, and `AbortController` cooperation are involved, end-to-end verification should be completed in a real browser with a Playwright `page.route()` interceptor.
- If a team already has a deterministic timing solution based on message barriers, controllable queues, or MSW that can equally prove event order and terminal state, there is no need to forcibly replace it with `createDeferred`.

### Verification and coverage boundaries

- **Unit tests (`unit`)**: `tests/unit/deferred.ts` provides a zero-dependency strict TypeScript implementation, and `tests/unit/async-controller.test.ts` uses that helper to complete all 7 deterministic timing verifications against the production `RuleExplorerController`.
- **Manual review boundary (`manual`)**: reviewers must check whether the test truly waits for the old request to fully settle, whether it directly drives the production implementation, and whether it honestly distinguishes unit-test data-layer proof from browser end-to-end proof.

## FE-TEST-002 · Assert user-visible behavior and real contracts with strict test isolation and mock boundaries {#fe-test-002}

**Level**: Mandatory · **Domain**: TEST

Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.

### Requirements

1. **Assert around user-visible behavior and real contracts**:
   - Component tests and end-to-end tests must preferentially write assertions based on user-perceivable semantic roles, labels, visible text, ARIA states, focus position, and real interface response contracts (such as Playwright `getByRole`, `getByLabel`, `toBeFocused`, `waitForResponse`);
   - It is forbidden to claim interaction logic is correct solely by checking a component's private variables, fragile style class names, or taking a single static screenshot.
2. **Guarantee strict test-case isolation and repeatability**:
   - Each test case must prepare its own initial state and clean up its own side effects at the end (temporary directories, route interception, event listeners, browser storage, and simulated clocks); relying on a fixed execution order between test cases or on shared mutable global state is strictly forbidden.
3. **Strictly observe the mock boundaries of unit, component, and real-browser E2E tests**:
   - **Unit tests**: focus on pure business logic, contract parsers, state controllers, and boundary error handling; minimal interface doubles conforming to the real contract may be used;
   - **Real-browser E2E main flow**: must run against the real build artifact and a real browser environment; the core normal read/browse flow follows real same-origin HTTP or a real test backend, and **the main flow must not be replaced by full network mocking**;
   - **Controllable network interception is only for fault and timing injection**: when using Playwright `page.route()` to inject `500` errors, network disconnection, slow responses, or out-of-order responses, this must be clearly isolated into dedicated fault/timing cases with the double boundary explicitly marked; **claiming that pure mock tests or pure screenshot tests have proven real frontend-backend integration is strictly forbidden**.
4. **Strictly forbid swallowing the test's own exceptions in network route interception handlers**:
   - When handling client aborts in asynchronous route callbacks such as `page.route()`, **using an empty `catch {}` to treat every error as "the client has cancelled" is strictly forbidden**;
   - Only when real client-abort evidence (such as `net::ERR_ABORTED`) is observed by combining the browser `requestfailed` event with `request.failure()` may it be classified as a client-initiated cancellation; the evidence event is not guaranteed to arrive before `route.fulfill()` throws, so wait asynchronously (with a timeout) for the same request's evidence before judging, rather than checking synchronously once in the catch block; any file-read failure (such as `ENOENT`), test payload-construction exception, or `route.fulfill()` error without cancellation evidence must propagate up as-is and cause the test to fail.

**Split one acceptance check by strength of evidence.** Intercepting a request and returning an error can prove the form retains its input and retry works. Removing the interception, issuing a real request, reopening the object, and checking the returned version is what proves this change was accepted by the server and can be read again. Verifying persistence additionally requires checking the agreed authoritative record.

### Rationale and typical failure consequences

- **Implementation-detail-oriented or pure-screenshot tests**: testing only internal state fields causes large-scale fragile false alarms during refactoring, yet fails to discover a button not bound to an event, DOM hidden occlusion, or keyboard focus being impossible; static screenshots are completely blind to clicks, asynchronous out-of-order completion, and retry recovery;
- **Out-of-boundary mocking masking real defects**: after mocking every interface in E2E into hand-written fake objects, even if a real backend field is renamed, a static asset path returns `404`, or CORS/MIME type configuration is wrong, the tests still show all green;
- **Route callbacks silently swallowing errors creating false passes**: the typical incident this repository's `tests/unit/route-control.test.ts` specifically regression-guards against is this — if a test helper does `try { ... } catch { return; }` inside `page.route()`, when a fixture JSON file path is mistyped and throws `ENOENT`, or the payload-construction code itself throws, the error is swallowed and misjudged as "the request was cancelled by the client", rendering the whole set of asynchronous fault tests completely ineffective.

### Positive example

```ts
// 1. Real-browser main-flow acceptance (no network mocks; assertions on real HTTP and user-visible behavior)
import { expect, test } from '@playwright/test';

test('loads real rule detail via same-origin HTTP and updates visible heading', async ({
  page
}) => {
  const indexResp = page.waitForResponse(
    (res) => res.url().endsWith('/index.json') && res.status() === 200
  );
  await page.goto('/');
  await indexResp;

  const detailResp = page.waitForResponse(
    (res) => res.url().endsWith('/rules/FE-HTML-001.json') && res.status() === 200
  );
  // Compliant: locate by role and visible text, not CSS class names/ids (data-* only as a last resort when no semantic anchor exists, with a note);
  // locators must be unique on the page — narrow status/heading by visible text or container when several match, to avoid strict-mode conflicts
  await page.getByRole('button', { name: /FE-HTML-001/ }).click();
  await detailResp;

  await expect(page.getByRole('status')).toContainText('已加载 FE-HTML-001');
  await expect(page.getByRole('heading', { name: /FE-HTML-001/ })).toBeVisible();
});
```

The test expects the status “Loaded FE-HTML-001.”

```ts
// 2. Route interception without swallowing errors: treat a failure as a client abort only on observed ERR_ABORTED evidence from the real client; every other error must be thrown
interface StrictRoute {
  request(): { failure(): { errorText: string } | null };
  fulfill(data: { status: number; body: string }): Promise<void>;
}

export async function fulfillStrictRoute(
  route: StrictRoute,
  buildPayload: () => { status: number; body: string },
  // This must be bound to the individual request: the caller registers requestfailed observations per request object and provides a function
  // that waits for the evidence (e.g. this repository tracker's waitForAbortEvidence(request, 1500)); a global boolean flag must not leak across requests
  waitForAbortEvidence: () => Promise<boolean>
): Promise<'fulfilled' | 'aborted-by-client'> {
  // Payload-construction and fixture-read failures propagate as-is; never swallow them
  const payload = buildPayload();
  try {
    await route.fulfill(payload);
    return 'fulfilled';
  } catch (error) {
    // Compliant: first wait asynchronously for the same request's requestfailed evidence (with a timeout, e.g. 1500ms), then judge;
    // a single synchronous check races: if the evidence has not arrived yet, it misclassifies a real client abort as a test error and rethrows it
    const observedAbort = await waitForAbortEvidence();
    const errText = route.request().failure()?.errorText ?? '';
    // Classify as a client abort only when both pieces of evidence for the same request hold; if only one holds, rethrow
    if (observedAbort && errText.includes('ERR_ABORTED')) {
      return 'aborted-by-client';
    }
    throw error;
  }
}
```

### Negative example

```ts
// Violation 1: fully mocking the API, sleeping for fixed durations, and taking only static screenshots, yet claiming end-to-end integration is verified
test('fake integration check', async ({ page }) => {
  await page.route('**/api/**', async (route) => {
    try {
      const body = buildBrokenFixture(); // Violation 2: an error thrown here is silently swallowed by the catch below!
      await route.fulfill({ status: 200, body });
    } catch {
      // Mistaking every test-code exception for a client cancellation keeps the test falsely green forever
    }
  });

  await page.goto('/');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'proof.png' });
});
```

The negative example above breaks several hard rules at once: using full mocking and a single static screenshot in place of real HTTP and user-behavior assertions, relying on a fixed-time wait, and silently swallowing the test code's own exception with an empty `catch` in the route interception callback.

### Exceptions and non-applicability

- When the automated test environment cannot, for security or billing reasons, directly connect to a real third-party external service (such as a bank payment gateway or SMS provider), a contract double conforming to the real interface schema may be connected at the boundary layer, but it must be explicitly declared that this scope does not constitute real external integration verification.
- Graded real-backend requirement: at least one core read/write main flow follows real same-origin HTTP or a real test backend; other flows may use controlled contract doubles, but the double boundary must be stated explicitly in the cases and the report, and double results must not be described as real integration conclusions.
- The prohibitions on route callbacks swallowing the test's own exceptions and on using pure screenshots in place of behavior assertions **have no exceptions**.

### Verification and coverage boundaries

Use a response that returns success while a read-back still shows the old value as a counterexample. Asserting with the same object and version, the fault case should fail and the normal control should pass. The report separately records the real browser, double data, actual services, and unverified boundaries.

- **Unit tests (`unit`)**: `tests/unit/route-control.test.ts` performs negative and positive verification on `tests/e2e/route-control.ts`, proving that missing files (`ENOENT`), payload-construction throws, and `route.fulfill` errors without client-cancellation evidence all propagate as-is, and classification as client cancellation happens only when real `requestfailed` + `net::ERR_ABORTED` is observed.
- **Real browser tests (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` verifies, in real Chromium without relying on network mocks, full same-origin HTTP loading, search filtering, keyboard navigation, focus recovery, and no overflow at `320px` narrow screen.
- **Static-check slice (`static`, `partial`)**: `.only` on `it`/`test`/`describe` (including `test.describe.only`) is blocked by a selector, so committing it is caught, with paired fixtures in `fixtures/lint/`.
- **Manual review boundary (`manual`)**: mock boundaries and assertion quality cannot be checked; whether new business cases have hidden state pollution, excessive mocking, or a delivery report exaggerating the integration scope still needs to be checked in code review against the test source and delivery evidence.

## FE-TEST-003 · Choose a test boundary that can expose the failure {#fe-test-003}

**Level**: Recommended · **Domain**: TEST

Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe.

### Requirements

Write the failure as a user-visible consequence, then choose the lowest-cost environment that can make it happen. Use unit tests to verify parameters and sets, components to verify events, input, and error association, integration tests to verify real adapters and contracts, and the browser to verify layout, navigation, and focus. Add through-going cases only for key cross-layer actions.

Prefer locating by role, name, and label. Assert a distinguishable state before the operation, then verify what changed and neighboring items that should not change. On narrow screens, besides checking document width, also operate the last column, the next step, and the close entry point.

### Rationale and typical failure consequences

Asserting only that an array's length is unchanged cannot discover that after sorting, a different person with the same name was selected. Focus switching in a simulated DOM also cannot prove the real Tab order and occlusion.

### Positive example

```text
Sample: two customers with the same name, C7 and C9; select only C9
Unit test → after sorting and paging, the submitted set is still [C9]
Component → the header's mixed selection state updates as rows are checked
Integration → the request carries C9 and per-item rejections are visible
Browser → at 320px, enter the confirmation dialog by keyboard, tab backwards through it, cancel, and return focus to the original row
```

### Negative example

```text
Unit, component, and browser tests each assert “已选 1 项” (one item selected)
All responses come from the same static array; the request body is never read and objects are never checked
```

### Exceptions and non-applicability

Pure computation changes can be proven with unit tests alone. When actual layout, focus, or network integration is involved, any missing runtime environment requires explicitly stating the unverified parts.

### Verification and coverage boundaries

In an isolated copy, change identity to row number, or make cancellation lose focus. The corresponding layer must fail because the wrong object was selected or focus is wrong; after restoring, rerun the normal control.

This repository's examples do not cover downstream layering design or assistive-technology experience; project cases and run records must be checked.

## FE-TEST-004 · Check writes through independent observations {#fe-test-004}

**Level**: Mandatory · **Domain**: TEST

Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts.

### Requirements

First establish, in an authorized isolated environment, a distinguishable precondition state and unrelated objects. Independently write out the expectation from the requirements, recording the subject, resource, operation identifier, and old version. Submit through the real entry point, then check the state and associated effects from a trusted read interface, a new session, or authorized business records. Do not take the submitted parameters as-is as the expected receipt, and do not check only the same frontend cache.

Separately cover explicit rejection, repeated triggering, and the case where the operation took effect but the receipt was lost. Who generates the operation ID (idempotency key) and whether a retry reuses the same ID must be stated in the case according to the interface contract and asserted: a retry of the same submission intent reuses the original identifier, a new intent uses a new identifier (see also `FE-API-002`). For asynchronous tasks, distinguish acceptance, execution, and terminal state, and wait for an observable condition within the agreed window. When the terminal state has not been obtained, report only the stage observed. At the end of the test, handle only your own data as authorized.

### Rationale and typical failure consequences

The button may have been disabled only once, yet the server may still receive a retry. The order state may look correct while there is still a risk of duplicate notifications or duplicate deductions.

### Positive example

```text
Isolated sample: A pending review at v4, B pending review at v8. By agreement, approval increments one version and sends exactly one notification
Click approve on A repeatedly → the confirmation service has completed; the test proxy interrupts the receipt
Re-enter → A is approved at v5, B is still pending review at v8
Look up audit and notifications by operation ID → one approval, one notification
```

### Negative example

```text
Intercept approval and return success → wait for the green notice → assert the request was sent
Conclusion: the server approved only once and the notification has been delivered
```

### Exceptions and non-applicability

A pure frontend example can verify buttons, request counts, and recovery state. Without a server or business authorization, limit reporting to the local results actually observed.

### Verification and coverage boundaries

Have the real test service return a sample that is accepted but ultimately rejected, and separately perform a normal approval. If both are judged by the test as approved, check whether only the submission response or the optimistic cache was read.

This repository has no business approval or notification service; the integrating project must provide terminal-state evidence from an isolated environment.

## FE-TEST-005 · Control the clock independently of network completion {#fe-test-005}

**Level**: Reference · **Domain**: TEST

Install a page clock before timers are created and drive response order separately from debounce deadlines.

### Requirements

How this splits from `FE-TEST-001`: 001 uses controllable Promises to orchestrate request completion order, while this rule uses a controllable clock to verify timing contracts themselves, such as debouncing and deadlines. When time itself is a requirement, install the controllable clock before the application creates timers. Note that `page.clock.install()` only takes over the clock — time keeps flowing and is not paused; to freeze time, call `page.clock.pauseAt(...)` after opening the page, or real elapsed time leaks into the debounce window and boundary assertions fail intermittently. Check just before the deadline, exactly at the deadline, and re-timing. The test framework's polling assertions suit waiting for observable results, not proving that an action never happened before a certain moment.

To verify out-of-order completion, first confirm both requests have actually been issued before releasing responses. Cover late success and late failure where cancellation is ignored. Restore the clock, routes, and shared state to avoid affecting subsequent cases.

### Rationale and typical failure consequences

Merely filling twice and then waiting for the final result may mean the first request was never issued. Such a test still passes after the generation guard is deleted.

### Positive example

```ts
// Test-design excerpt (not directly runnable): `search` is the search-box locator and `sent` is the array a request-layer probe pushes to synchronously on dispatch;
// network responses are controlled separately. The clock must be installed before opening the page and before the app creates timers;
// after install, time keeps flowing and is not paused, so pauseAt a fixed moment after goto and only then fill,
// or the real time between fill and runFor crosses the 300ms debounce deadline and the empty-set assertion fails intermittently:
//   await page.clock.install({ time: new Date('2026-12-27T10:00:00+08:00') });
//   await page.goto('/search');
//   await page.clock.pauseAt(new Date('2026-12-27T10:02:00+08:00'));
// The debounce timer starts only after fill fires the input event; once paused, fill itself does not advance the clock, which is what makes the 299ms assertion hold,
// and timing restarts from each fill (the second fill resets the debounce window).
const search = page.getByLabel('搜索');
const sent: string[] = []; // The probe pushes the query term synchronously when the request is actually sent
await search.fill('甲');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await search.fill('乙');
await page.clock.runFor(299);
expect(sent).toEqual([]);
await page.clock.runFor(1);
expect(sent).toEqual(['乙']);
```

The field label 搜索 means “Search.” The test types 甲 (A), then 乙 (B), and expects only 乙 to reach the request layer.

### Negative example

```ts
await search.fill('甲');
await search.fill('乙');
await page.waitForTimeout(1000);
expect(await results.count()).toBeGreaterThan(0);
```

The test types 甲 (A) and 乙 (B) into the same field.

### Exceptions and non-applicability

Queries without a timing contract need only controllable responses and auto-retrying assertions. Server-side expiry judgments require independently controlling server time or using dedicated test data.

### Verification and coverage boundaries

Change the debounce to execute immediately or to not clear the old timer, and check that the first or second empty-set assertion fails. For races, separately record the completion order of first-issued, later-arriving responses.

This is a test-design fragment not wired into a business page with a debounce contract in this repository; the fragment cannot run directly, and adoption must add clock installation, probe injection, and page precondition state.

## FE-TEST-006 · Govern visual regression baselines like code {#fe-test-006}

**Level**: Recommended · **Domain**: TEST

Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green.

### Requirements

Visual regression usually dies the same death: baselines pile up, failures get frequent, and the team develops muscle memory — red run, `--update-snapshots`, green run, merge. Baselines like that catch nothing and still eat review time. This rule isn't about how to take screenshots; it's about governing baselines so they're worth keeping. Positioning first: screenshot comparison is a visual check that covers "the layout changed and nobody noticed". It doesn't replace behavior assertions for clicks, forms, and keyboard (FE-TEST-002). A page that screenshots fine is not necessarily a page that works.

1. **Baseline the surfaces worth baselining, not the whole site.** Start with surfaces that are stable and expensive to break: design-system components in their states, key form pages, marketing landing pages, layouts across breakpoints and themes. Every baseline should answer "if this goes red, what broke?" A full-page screenshot that can't answer that is just noise. Before capturing, assert behaviorally that the page reached the expected state — heading visible, data loaded — or you'll baseline a loading skeleton and be wrong from birth.
2. **The environment that generates baselines is the environment that compares them.** Font rendering and anti-aliasing differ across operating systems; Playwright puts a platform suffix in baseline filenames for exactly this reason. Generate baselines where they'll be compared, which is usually the CI container image. Don't commit images generated on a local macOS machine over CI's Linux baselines; to update locally, run the same container CI runs. Browser or Playwright upgrades can drift every baseline at once — batch those updates separately with the reason stated, don't sweep them into a feature change.
3. **Make the page deterministic before reaching for thresholds.** Handle dynamic content in order: pin data with fixtures or route interception, fix the clock (FE-TEST-005), pin locale, timezone, and viewport in test config, disable animations explicitly (`animations: 'disabled'` written out, not left to tool defaults), and wait for fonts before capturing. What genuinely can't be pinned — third-party avatars, ad slots; relative timestamps get a fixed clock first and a mask only if that fails — gets the smallest possible `mask`, with the masked content covered by behavior assertions instead; don't mask so wide that your own UI disappears under it. Thresholds come last: `threshold` is per-pixel color tolerance, `maxDiffPixels`/`maxDiffPixelRatio` is how many pixels may differ, and they aren't interchangeable. Loosening either needs a per-case reason. Setting the ratio to a few percent to "fix flakiness" is announcing that small misalignments and overlapping text no longer need reporting.
4. **Updating a baseline is a code change; review every image.** When the UI changes on purpose, run `--update-snapshots` scoped to the affected tests (by file or test name), and review the resulting images in the PR — actually look at the diffs, don't approve filenames. **Never auto-update baselines in CI to turn a failure green**; that's letting the thing under test approve itself. First-time baselines for new tests go through review too: if the first capture caught the wrong state, every later comparison aligns against a mistake. Baseline files live in version control, reviewed with the tests they belong to.
5. **Fix flakiness at the root; quarantine with an expiry date.** Occasional failures usually trace back to unpinned data, animations left on, late fonts, or environment mismatch. If the cause stays elusive, quarantine temporarily with an owner and a deadline; past the deadline, delete the test or demote it to manual checking rather than letting "known flaky" teach everyone to ignore red. Retrying visual tests until they pass is the same trap — it can mask a real regression, and the diff image should survive for a human to judge.

### Rationale and typical failure consequences

The classic decay: baselines generated on individual laptops, CI red every day over font differences, thresholds loosened again and again until a change that pushes a button off-screen sails through. Or CI gains an auto-update step, the pipeline is forever green, and visual regression becomes a screenshot-generating ritual. Or baselines nobody reviews: one update captures a blank page, and from then on a genuinely blank page "matches the baseline".

### Positive example

```ts
import { test, expect } from '@playwright/test';

// Viewport, locale, and timezone are pinned in the desktop project in playwright.config; not repeated here.
test('订单确认页在桌面视口下的长相', async ({ page }) => {
  // Pin time and data first; only then does the page have a definite look.
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
  await page.route('**/api/orders/42', (route) =>
    route.fulfill({ json: { id: 42, total: '128.00', status: '待支付' } })
  );
  await page.goto('/orders/42/confirm');

  // Confirm the expected state before capturing: a visible heading is not
  // enough — assert the data has loaded too, or a skeleton screen with a
  // heading becomes the baseline. A blank page must never get that chance either.
  await expect(page.getByRole('heading', { name: '确认订单' })).toBeVisible();
  await expect(page.getByText('128.00')).toBeVisible();
  await expect(page.getByText('待支付')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveScreenshot('order-confirm-desktop.png', {
    animations: 'disabled',
    // The third-party avatar can't be pinned, so mask just that small region;
    // it has no semantic anchor, hence the testId locator, noted here.
    mask: [page.getByTestId('user-avatar')],
    // Reason: anti-aliasing around the amount still jitters by a few pixels in
    // the CI container; 0.1% tolerates only that noise — a small misalignment
    // or overlapping text differs by far more and still gets reported.
    maxDiffPixelRatio: 0.001
  });
});
```

The test checks the desktop appearance of the order confirmation page. It locates 确认订单 (confirm order) and waits for the fixture’s 待支付 (awaiting payment) status.

Update baselines scoped, and look at every image:

```bash
# Only the affected tests; the updated images go through PR review.
# This command never runs in CI.
npx playwright test tests/visual/order-confirm.spec.ts --update-snapshots
```

### Negative example

```yaml
# Auto-updating baselines in CI: the failure becomes the new baseline
# on the spot, and the pipeline is green forever.
- run: npx playwright test --update-snapshots
- run: npx playwright test
```

```ts
// Live data, live clock, animations on, then a fat threshold to crush
// the flakiness: small misalignments and overlapping text will never
// be reported again.
await page.goto('/dashboard');
await expect(page).toHaveScreenshot({ maxDiffPixelRatio: 0.05, threshold: 0.9 });
```

### Exceptions and non-applicability

Canvas drawing, maps, video frames, WebGL — regions whose pixels are inherently unstable can be masked or left without baselines, proven instead by state and behavior assertions. Third-party embeds (ads, chat widgets) that can't be pinned get masked, narrowly. Pages still being redesigned every week don't need baselines yet; a look that changes daily only produces daily updates. Add them once the page settles, and note when.

### Verification and coverage boundaries

Deliberately change one global style (button padding, say): the matching baseline test should fail with a diff that points at the change, and reverting should restore green. Read the most recent baseline-update PR: scope limited to affected tests, every diff actually looked at, threshold loosening justified in writing. Run the same test on a different OS than CI and confirm nobody overwrites CI baselines with locally generated ones.

This repository has no visual regression baselines, so environment parity, review habits, and threshold discipline need verification against real CI runs in the target project. Playwright is the example here; equivalent mechanisms in other screenshot tools follow the same governance.

# Chapter 19 · AI Coding Agent Collaboration

## FE-AGT-001 · AI deliverables must clearly separate verified outcomes from unverified behaviors {#fe-agt-001}

**Level**: Mandatory · **Domain**: AGT

Require AI coding agents to choose and report applicable verification according to actual change impact, disclose failed, unexecuted and not-applicable items, and never use screenshots or mocks as proof of unverified runtime or external behavior. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage.

### Requirements

Choose the verification tier according to the affected paths. T0 changes only non-behavioral text or documentation: check the diff, formatting, and related links. T1 affects only internal computation or types: run related unit tests and static and type checks. T2 changes visible state, styling, semantics, interaction, or requests: add related tests and real-browser operation. T3 involves permissions, security, files, concurrency, payments, non-idempotency, or persistent writes: on top of applicable checks, add isolated dependencies or independent read-back. When multiple tiers match, take the highest; existing project gates remain in effect.

When delivering front-end changes, an AI Coding Agent **must truthfully distinguish verified results from unverified behavior**.

1. **Report verification according to impact**: first select the minimum sufficient verification tier for this change, then report the actual commands and results of all applicable checks (such as formatting, static analysis, types, unit tests, build, real browser, or isolated dependencies). Do not present every item as mandatory every round, and do not use a lower tier to bypass the actual impact. Unexecuted, failed, and non-applicable items must be disclosed according to their importance; do not use "build succeeded" or "test count passed" as a blanket substitute for required interaction acceptance.
2. **Do not use static screenshots to prove interaction correctness**: a screenshot of a normally rendered page only shows the initial static picture is not obviously broken; it **cannot prove** that button clicks, form duplicate-submission prevention, asynchronous out-of-order protection, retry recovery, or focus-flow logic are correct.
3. **Do not pass off Mock results as a real external service being connected**: when using network interception, in-memory doubles, or static local data, state the test-double boundary explicitly; do not claim that a real back-end API, authentication gateway, or external third-party service has completed integration testing.
4. **Explicitly disclose failed, unexecuted, and non-applicable items**: failures occurring in this round and evidence gaps affecting the acceptance conclusion (such as agreed real-device, screen-reader, or remote CI testing not being executed) must be explicitly classified as "failed", "unverified", or "not applicable", with specific reasons noted. Checks unrelated to this conclusion need not be listed item by item in an empty table.
5. **Interaction acceptance must give re-verifiable operations and observable results**: when claiming an interaction has been verified, state the command executed, the operation steps triggered, and the asserted observable page result or state, so an independent reviewer can directly re-run and check it.

**The sole source for the review and acceptance process is `FE-AGT-006`** (independent review, root-cause numbering, closing conditions, and re-review rules); this rule is responsible only for verification tiering and delivery disclosure and does not repeat the review process. See `FE-GATE-003` for evidence-binding details and `FE-TEST-004` for checking the terminal state of writes. Tier-crossing cases take the highest tier by actual impact: for example, changing only styling but simultaneously changing request parameters or visible-state semantics is T2, not T1; changing only internal computation without changing any visible output or request is T1.

For example, the user first filters by A, then by B. Let B's response arrive first and save the actual return order. The page must retain B's results. Check request parameters, visible rows, the selected item, and subsequent export. If interception is used only to simulate out-of-order arrival, the conclusion is limited to the front end's response handling.

### Rationale and typical failure consequences

Without strict evidence constraints, AI coding tools commonly produce "optimistic summary" hallucinations: running only `vite build` and claiming "page interaction and responsiveness are completely normal", checking only the `aria-live` attribute and claiming "the accessibility screen-reader experience is perfect", seeing Mock tests all green and reporting "back-end API integration passed", or even copying illustrative numbers from a template directly into a real delivery report. Such distorted reports directly mislead reviewers and launch decisions, letting serious defects slip into the main branch or even production.

### Positive example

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
- **Verification items applicable this time**: `npm run verify:rules` exit code 0 (128 rules); 14 related unit tests passed; in a real browser, filtering A→B with out-of-order release retained B's results on the page and cleared the old error notice.
- **Failed items**: none.
- **Unverified items**: real screen reader not executed (no device); only roles and focus order were checked, and the screen-reading experience is not claimed as verified.
- **Non-applicable items**: server-side terminal-state read-back not applicable — no writes this round.
```

### Negative example

The following is a typical violating delivery report example (must not appear):

```markdown
### Delivery report (violating example — strictly do not imitate)

- All development is complete and `npm run build` passed; all search, filtering, out-of-order overwrite prevention, error retry, and keyboard accessibility features work perfectly!
- Compatible with all browsers: Chrome 111+, Edge 111+, Firefox 114+, and Safari 16.4+.
- A homepage screenshot is attached, proving all form and status-notice interactions are error-free.
- A complete API and CI quality gates are integrated, fully passing WCAG 2.2 certification.
```

The above negative example commits multiple serious errors at once: using the build and a single static screenshot as interaction acceptance, omitting independent formatting and static-check results, exaggerating compile targets into multi-browser tested compatibility, exaggerating DOM attribute checks into full WCAG certification, and exaggerating local offline configuration files into remote CI having actually run and passed.

### Exceptions and non-applicability

- This rule sets **no exemption** for AI delivery truthfulness.
- When a task is a pure documentation revision without changing front-end source code, browser tests and the like may be marked "not applicable" or "not executed (documentation revision only this round)", provided the reason is truthfully explained and they are not marked "passed".

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: this rule cannot be automatically verified by ESLint, Stylelint, or the TypeScript compiler. The independent technical reviewer checks whether every conclusion is genuinely traceable by comparing the delivery report, actual command re-run results, test source assertions, and workspace file diffs.

## FE-AGT-002 · AI agents must verify target repository stack, versions, and design system before coding {#fe-agt-002}

**Level**: Mandatory · **Domain**: AGT

Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems.

### Requirements

Before writing, refactoring, or fixing any front-end business code, an AI Coding Agent **must first complete the pre-change environment check (Step-0)**, based on the target repository's real files, actual runtime versions, and effective business contracts; do not start writing from guesses or default preferences:

1. **Check the package manager, lockfile, and runtime environment**:
   - First read the target root directory's and sub-projects' `package.json`, the actual lockfile (`package-lock.json` / `pnpm-lock.yaml` / `yarn.lock` / `bun.lock`), and `engines` / `.nvmrc` / `packageManager`;
   - Strictly follow the project's established package manager and script commands; **do not add third-party dependencies, upgrade major versions, or replace the lockfile without the project owner's explicit approval**.
2. **Check the framework major version, compilation configuration, and rendering boundaries**:
   - Read `tsconfig*.json`, build configuration, lint configuration, and real entry source code, and establish the project's framework and version (for example native TypeScript, React, Vue, Angular, Svelte, Next.js App Router, Nuxt, SvelteKit; specific versions are always governed by the target repository's lockfiles, and no version numbers are listed here, since they would go stale and mislead), rendering mode (CSR / SSR / SSG), and browser baseline;
   - When information is missing, handle it in a conservatively compatible way; do not assume the target environment is the highest version, and do not apply incompatible APIs in old-version or heterogeneous projects.
3. **Inventory and reuse the existing component library, request wrappers, and design variables**:
   - Before changing UI or adding features, first search the repository's existing base components, form controls, state/API wrappers, and CSS custom properties (design tokens);
   - **Existing components and design variables must be reused first; never introduce a second component library or an additional atomic-CSS framework on your own, or hard-code in business styles a parallel palette and spacing system detached from theme variables**;
   - Do not copy a parallel wrapper that only changes the class name or color without checking existing components first (for example, having `SearchInput`, `NewSearchInput`, and `CustomSearchBox` coexist); parallel wrappers cause already-fixed focus management, keyboard support, and `320px` reflow to regress entirely in the newly created component. When a new component is truly needed, state the difference in review (when an existing component lacks the required accessibility semantics or custom interaction and forcing in branches would break its clarity, a dedicated new component is allowed with the non-reuse reason stated).
4. **Check against the back-end contract**. Trace from the page call to adapters, generated types, and the current API definition, checking permissions, units, null values, enums, and write receipts. On conflict, list both sides' paths and the fields awaiting adjudication; do not secretly fill in default values to make the page look normal.
5. **Respect workspace and instruction-file boundaries**:
   - Prefer reading the target repository's `AGENTS.md` and configured Agent Skill constraints; before changing anything, check existing workspace diffs and do not overwrite or clean up others' uncommitted code.

**Use one real task to decide the scope of reuse.** When asked to "add a delete confirmation to the detail page", first find the existing dialog on the list page and check title association, the dangerous action, duplicate-submission prevention while waiting, retention on failure, and focus return on close. If only the button text differs, pass in the copy. If different permissions or partial success in a batch are needed, put the business branching at the call site. The triggered convention for projects not yet in production to maintain only the current baseline is covered by `FE-AGT-007`, separate from Step-0; do not enable it on a guess.

### Rationale and typical failure consequences

If an AI agent skips the environment check and generates code directly from a "common template", it easily leaves a mess that is hard to clean up:

- Arbitrarily introducing Tailwind class names or large inline styles in a project driven by native CSS variables, forming two mutually conflicting theme systems and breaking dark mode across the board and responsive breakpoints;
- Running `npm install` directly in a repository using `pnpm-lock.yaml`, introducing a conflicting `package-lock.json` and polluting the workspace;
- Introducing an old-version state library conflicting with the major version in a React project, or secretly installing an extra UI framework in a native TypeScript demo project, causing bundle-size surges, style fragmentation, and high review rework costs.

### Positive example

```markdown
### AI pre-change environment check record (Step-0)

- **Package manager and lockfile**: the root directory has `package-lock.json` and `engines.node: "^24.15.0"` -> use only `npm`, add no dependencies.
- **Tech stack and rendering mode**: reading `package.json` and `examples/rule-explorer/src/main.ts` confirms a framework-free TypeScript 6.0 strict + Vite 8 client application.
- **Existing design variables and controls**: reading `examples/rule-explorer/src/styles.css`, reuse the existing `--bg-surface`, `--border-hairline`, `--accent-primary`, `--text-primary`, and `.btn-secondary` styles; follow the file's directly declared spacing values such as `gap: 0.5rem` and `padding: 0.45rem 0.875rem` instead of creating a parallel variable system.
```

```css
/* Positive example: reuse the project's existing semantic design tokens, so visuals, focus outline, and theme stay consistent */
.rule-reset-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.45rem 0.875rem;
  /* No hard-coded fallback: a missing token should fail visibly, not be papered over by a fallback color */
  background-color: var(--bg-surface);
  border: 1px solid var(--border-hairline);
  border-radius: var(--radius-md);
  color: var(--text-primary);
}
```

### Negative example

```ts
// Violation: never checked that the target project is plain TS with an existing CSS-variable system — brings in new dependencies, hard-codes a parallel palette, and bypasses the project's own wrappers
import axios from 'axios'; // the repo doesn't use axios; added anyway, unasked
import 'bootstrap/dist/css/bootstrap.min.css'; // a second CSS library that fights the existing design system

export async function loadRules(): Promise<unknown> {
  const res = await axios.get('/index.json');
  return res.data;
}

export function renderCard(title: string): string {
  // Hard-coded parallel colors and fonts, ignoring the theme variables and the existing button component
  return `<div style="background:#1e293b;color:#f8fafc;padding:19px;border-radius:14px">${title}</div>`;
}
```

The above negative example, without checking the repository's current state, introduces a duplicate networking library and a parallel CSS framework, and uses hard-coded inline color values to thoroughly destroy the original project's design consistency and dependency discipline.

### Exceptions and non-applicability

- A brand-new blank repository (with no `package.json`, components, or design variables yet) may create the initial tech stack and design-variable baseline after confirming the selection with the project owner.
- A tech-stack upgrade or design-system migration task formally authorized by the project owner may introduce the target new system within the authorization boundary and retire the old system as planned, but must still verify the current state before acting and write out the migration scope clearly.
- Maintaining only the current baseline for a project not yet in production is a triggered convention, not a default exception; see `FE-AGT-007`. Do not enable it before item-by-item confirmation.

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether the tech stack was blindly guessed and whether existing components and design variables were reused are cross-file engineering semantic judgments, to be checked in code review against `package.json`, lockfile changes, style source code, and the environment-check record in the AI delivery notes.

## FE-AGT-003 · AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy {#fe-agt-003}

**Level**: Mandatory · **Domain**: AGT

Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.

### Requirements

When generating, completing, or redesigning a front-end user interface, an AI Coding Agent must deliver a complete implementation that is **genuinely runnable, complete in its state handling, keyboard-reachable, and restrained in copy**:

1. **No dead buttons or fake saves**:
   - Every button, form submission, filter, reset, and close control presented in the interface must lead to a verifiable result. First check native default behavior, delegated handlers, and framework actions; do not conclude solely from an element having no explicit event attribute. **Do not deliver dead buttons with no handler bound, an empty function `() => {}`, only a `console.log`, or forever stuck at `TODO`**;
   - Write operations such as save, submit, and delete may be reported as successful only after a real asynchronous request or persistence returns a successful result. An optimistic interface must distinguish pending confirmation, rejected, and unknown outcome; **strictly do not pop up a "Saved successfully" notice without initiating a real request or while ignoring a failure response**. If a feature currently has no backend or data-source support, do not render a button that pretends to work.
2. **Fully cover the five interface states**:
   - For flows involving data fetching, filtering, or asynchronous submission, check the five states item by item, fully implement every state and transition the flow can actually reach, and explain non-applicable items:
     - **Loading**: clearly indicate loading is in progress, preventing duplicate mistaken submission or feedback-free freezing;
     - **Ready**: accurately present the target data and primary operations;
     - **Empty**: distinguish "no matching results under the current conditions" from "there is no data yet", and provide clear guidance such as clearing filters or creating new;
     - **Error**: clearly state a summary of the failure reason, do not disguise it as an empty list, and preserve necessary input/filter context as far as possible;
     - **Recovery**: provide a retry or condition-reset button that does not require refreshing the whole page, and thoroughly clear the old error notice after successful recovery.
3. **Built-in basic keyboard accessibility and reasonable focus**:
   - Core interactions prefer native `<button type="submit|button|reset">`, `<a href>`, and form controls with explicitly associated `<label>`s, ensuring natural `Tab` navigation, `Enter`/`Space` activation, no keyboard traps, and a visible `:focus-visible` focus outline;
   - Choose `role="status"`, `role="alert"`, or equivalent semantics by urgency to expose asynchronous loading, save results, and error notices, and state updates must not gratuitously preempt the focus the user is typing or browsing with.
4. **Keep copy functional, not decorative**:
   - UI copy serves only clear tasks, field meanings, operation consequences, state changes, and error recovery;
   - Delete piled-up marketing slogans, repetitive subtitles, meaningless badges, and "congratulations/ultimate experience" filler; do not mask poor layout or vague button naming by continually appending lengthy explanatory text.

5. **Distinguish real results from demo data**. When an API is not connected, clearly label the sample source, covered branches, and missing capabilities. After a request failure, do not backfill fixed rankings, inventory, or transaction records to pass off as real-time results. A demo switch must not quietly change the production environment's failure path. Show states only when the task has the corresponding state; for example, a single save need not fabricate an "empty list", and recovery can be the action of returning from error to loading and then entering the ready or empty state.
6. **Review comments must give the operation and consequence**. For example, "at 320 pixels the confirm button is covered and unreachable by keyboard" is reproducible. A mere preference for another card style should be listed as a suggestion. Check existing components, themes, and mobile constraints, and retain necessary units, fees, risks, and undo conditions.

### Rationale and typical failure consequences

The most common quality trap in AI interface generation is "looks good at first glance, collapses on use":

- The interface is full of buttons such as "Export CSV", "Save preferences", and "Advanced filters" that do nothing when clicked, or clicking "Save" uses `setTimeout` to fake success and all data is lost after refreshing the page;
- Only the "happy path" when data returns normally is implemented; once the API returns an empty array or `500`, the page either goes blank with an error or is permanently stuck on a skeleton screen with no retry entry point;
- Using `<div onClick>` to stand in for buttons and disabling the focus border makes operation completely impossible for keyboard and assistive-technology users; at the same time, large amounts of hollow decorative copy stuffed around the form dilute key error information and operation-consequence notices.

### Positive example

A single read-only task search demonstrates the five states. When calling `mountSearch`, pass a query function that returns validated responses, sets a timeout, and rejects on failure, returning an array of title strings. The timeout is the injected function's caller contract: the component sets no timeout of its own, so a query that never settles holds the in-flight lock forever and leaves the UI in its loading state — the integrator must guarantee timeout rejection and must not pass in a request with no timeout. The component reuses the input and status area in place, and calls the returned cleanup function when the page unmounts. See `FE-API-002` for write receipts and duplicate prevention.

```html
<form id="tasks">
  <label for="term">任务名称</label>
  <input id="term" type="search" />
  <button type="submit" id="submit">查询</button>
  <button type="button" id="reset" hidden>清空筛选</button>
  <button type="button" id="retry" hidden>重试查询</button>
</form>
<p role="status" id="notice"></p>
<ul id="matches"></ul>
```

Enter a 任务名称 (task name) and choose 查询 (search). 清空筛选 clears the filters and 重试查询 retries the search.

```js
function mountSearch(search) {
  const form = document.querySelector('#tasks');
  const input = document.querySelector('#term');
  const reset = document.querySelector('#reset');
  const retry = document.querySelector('#retry');
  const notice = document.querySelector('#notice');
  const submit = document.querySelector('#submit');
  const list = document.querySelector('#matches');
  const lifetime = new AbortController();
  const options = { signal: lifetime.signal };
  let generation = 0;
  let active;

  let inFlightQuery = null;
  async function run() {
    const query = input.value.trim();
    // In-flight lock (dedupe for the same intent): re-submitting or double-clicking the same query while it runs is ignored — it goes out once.
    // A changed query term is a new intent: it supersedes the old request (abort + generation guard) and is not blocked by the lock.
    // The generation guard only stops late write-backs, not duplicate sends, so both are needed.
    if (inFlightQuery === query) return;
    inFlightQuery = query;
    submit.setAttribute('aria-busy', 'true');
    const mine = ++generation;
    active?.abort();
    active = new AbortController();
    if (reset === document.activeElement || retry === document.activeElement) input.focus();
    retry.hidden = true;
    list.replaceChildren();
    notice.textContent = '正在查询…';
    try {
      const titles = await search(query, active.signal);
      if (mine !== generation) return;
      for (const title of titles) {
        const item = document.createElement('li');
        item.textContent = title;
        list.append(item);
      }
      reset.hidden = !query;
      notice.textContent = titles.length
        ? `找到 ${titles.length} 项`
        : query
          ? '没有匹配的任务'
          : '暂无任务';
    } catch {
      if (mine !== generation) return;
      // A recoverable query failure is announced politely via role="status" and keeps a way to retry;
      // reserve role="alert" for blocking failures (e.g. a rejected submission with no way back) — match the role to the urgency
      notice.textContent = '查询失败，已保留输入，请重试';
      retry.hidden = false;
      reset.hidden = !query; // keep the clear-filter escape hatch in the failure state; don't hide reset
    } finally {
      if (mine === generation) {
        inFlightQuery = null;
        submit.removeAttribute('aria-busy');
      }
    }
  }

  form.addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      void run();
    },
    options
  );
  retry.addEventListener('click', () => void run(), options);
  reset.addEventListener(
    'click',
    () => {
      input.value = '';
      void run();
    },
    options
  );
  void run();
  return () => {
    generation++;
    active?.abort();
    lifetime.abort();
  };
}
```

While the query runs, the status reads “Searching…” It then shows the number of matches, 没有匹配的任务 (no matching tasks), or 暂无任务 (no tasks yet). On failure it reads “Search failed. We kept your input. Try again.”

When checking, let an early request ignore cancellation and arrive late, then create a failure. After pressing retry, focus should return to a position where typing can continue, and if the user actively moved focus during loading, it must not be stolen back on completion. A demo-injected query can only prove view behavior. The real data contract is verified separately.

### Negative example

```html
<!-- Violation 1: decorative slogans that say nothing; violation 2: a div standing in for a button, not keyboard-focusable -->
<section class="hero-card">
  <span class="badge">AI 智能赋能 · 极速丝滑工作台</span>
  <p>在这里开启前所未有的高效协作之旅，轻松掌控每一份灵感与数据！</p>

  <!-- Violation 3: fake save — no request is sent, failures are ignored, success is reported anyway -->
  <div class="fake-btn" onclick="alert('保存成功！')">保存更改</div>

  <!-- Violation 4: dead button — clicking it does nothing -->
  <button onclick="console.log('TODO: export')">导出报表</button>
</section>
```

The badge advertises an “AI-powered, blazing-fast workspace” and the slogan promises effortless collaboration. 保存更改 (save changes) announces 保存成功！ (saved!) without saving. 导出报表 (export report) does nothing.

Keyboard users cannot reach the save action on the `<div>`. The page gives no feedback for loading, empty results, or errors, and offers no retry.

### Exceptions and non-applicability

- Pure static information-display pages (not involving asynchronous requests, filtering, or form submission) are not forced to construct meaningless loading states, empty states, and retry buttons, but must still observe semantic HTML, keyboard operability, and copy-restraint requirements.
- If the requester explicitly asks first for a non-interactive low-fidelity static layout sketch, the delivery notes and a prominent position in the interface must declare "static sketch, not yet connected to real interaction and persistence", and the static sketch must not be delivered as a completed feature.

### Verification and coverage boundaries

- **What the browser checks and what review checks**. `tests/e2e/handbook-examples.spec.ts` directly runs the query positive example, simulating late arrival, rejection, and recovery. Other operations still require review: whether interaction is genuinely complete end to end, whether save results are faithful to the real asynchronous state, whether the five states are complete, and whether copy is restrained cannot be judged by a single static syntax checker. The static slice covers only the dead-button corner: a JSX event handler that is empty or only logs to `console` is blocked in application source, and these two selectors are disabled in test blocks, with paired fixtures in `fixtures/lint/`; the five states, fake saves, and copy still need browser walkthrough and review.
- Acceptance should combine a manual walkthrough in a real browser and Playwright E2E assertions (covering the normal flow, empty results, failure injection, click/keyboard recovery, and save-result verification).

## FE-AGT-004 · Trace controls to actual effects {#fe-agt-004}

**Level**: Mandatory · **Domain**: AGT

Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes.

### Requirements

How this splits from adjacent rules: `FE-AGT-003` covers the five interface states and dead buttons, `FE-TEST-004` covers test acceptance of write outcomes, and this rule covers checking, item by item at delivery, whether each promised action actually produces a result. First list the operations promised this time, their data sources, and completion conditions. Trace from visible controls to form default behavior, delegated handlers, or framework actions, then to the project client, API contract, result branches, and visible feedback. Label sample, cached, and real-time data and their switching conditions. When an API is missing, do not use samples to paper over the failure.

- Statically provable. If the complete path contains only a local success notice, a constant list, or a hard-coded file name, and the task requires persistence or a real export, the missing link can be located directly. A button merely lacking a click attribute is not enough to judge it a dead button.
- Runtime verification. After saving, re-read the target version; after deleting, check the correct object and its neighbors; for uploads, check attachment ownership and usable state; for exports, read the actual file and check the filter scope, headers, and row values. Additionally test business rejection and unknown outcome.
- Manual judgment. Check whether the interface promises initiation, acceptance, or completion, and confirm whether sample labeling is sufficient to avoid user misuse. When evidence is lacking, retain the item as pending verification.

### Rationale and typical failure consequences

Clicking download and generating an empty file also triggers the browser download event. An export task entering a queue may still fail. Writing both signals as completion gives users a report with missing rows.

### Positive example

```text
Order export: filter = paid; fixture contains paid A, unpaid B
Select export → obtain task ID → observe completion → read file
Expected: specified headers, contains only A, amounts and units consistent
Failure case: when the task is rejected, conditions are retained, with no empty file or success notice
```

### Negative example

```text
Button sets exporting; after a timer ends it shows “导出成功” (export succeeded)
Evidence: button restored, download icon exists, screenshot passed
Task status and file contents were not read
```

### Exceptions and non-applicability

Pure client-side export is judged by the actual file contents; there is no need to fabricate a server task. An authorized prototype prominently labels the simulated scope and cannot be delivered as a real integration result.

### Verification and coverage boundaries

Record item by item the role, operation, request or local action, evidence location, and next step after failure. Retest with an object of the same name but a different ID, confirming the result changes with the selection.

Automated checks cannot infer product promises or which data is authoritative; you must compare against the requirements and the actual results.

## FE-AGT-005 · Bound generated changes by reuse and impact {#fe-agt-005}

**Level**: Mandatory · **Domain**: AGT

Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria.

### Requirements

Which rule owns what: pre-change reuse inventory belongs to `FE-AGT-002` (Step-0) and consumer impact analysis to `FE-ARCH-004`; this rule covers only the review steps when accepting generated changes and does not repeat the inventory process. First record the nearest similar entry points. Check component APIs, request interception, state ownership, theme variables, and syntax supported by the locked versions. On discovering a parallel client, a second state store, a deprecated API, a new dependency, or large-scale unrelated changes, compare each item against requirements, existing implementation, and authorization. When necessity cannot be proven, do not expand the scope.

Static checks locate duplicate colors, inline styles, whole-page clipping, and bypassed components: what tools can check (duplicate color values, inline styles, bypassed component imports) is located with the project's existing lint/search and the command recorded; whole-page clipping and information hierarchy are judged manually under narrow screens and long translations, and the report must state for each item whether it came from a tool or from manual judgment. At runtime, verify concrete consequences with long translations, narrow screens, keyboard, light/dark themes, and adjacent entry points. Manually judge whether information hierarchy, redundant cards, badges, and copy interfere with the task. Record reproducible obscuring, errors, or specification deviations, and list aesthetic suggestions separately.

### Rationale and typical failure consequences

Building another client may bypass session-expiry handling. Clipping right-hand content to remove a scrollbar still passes a page-width assertion. Unconditionally replacing a shared button simultaneously changes form behavior not included in the requirements.

### Positive example

```text
Affected entry-point list (example):
- Inventory list filtering (this rework): reuse the existing query client and drawer
- Transfer-page filtering (adjacent entry point, unchanged): regress cancel/reopen/Enter counts
- Shared button component (referenced, unchanged): check default behavior is not changed by this change
Rework scope: mobile filtering for the inventory list
Found the existing query client and drawer → reuse permission handling and focus-restoration logic
Comparison: check long warehouse names, cancel, reopen, and Enter counts separately on the list and transfer pages
Unchanged: transfer business rules, theme baseline, package manager
```

### Negative example

```text
Adding a request library and global state for the inventory list, and rearranging the transfer page along the way
Copying a set of near-identical colors, using overflow:hidden to clip the submit button
Providing only a wide-screen screenshot and asking to unify card corner radii by personal preference
```

### Exceptions and non-applicability

Runtime-computed chart positions may use inline styles. When an existing component genuinely cannot meet accessibility or performance requirements, capabilities may be added within the authorization scope, verifying all affected entry points.

### Verification and coverage boundaries

Check dependency and shared-export diffs, and trace back through references to each consuming entry point. Use the original task and adjacent tasks for normal and failure controls respectively, and record the basis for retaining or deviating from the existing implementation.

Code similarity and screenshots are both insufficient to decide reuse value; review in combination with real call chains and task priorities.

## FE-AGT-006 · Keep independent review distinct from repair {#fe-agt-006}

**Level**: Mandatory · **Domain**: AGT

Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations.

### Requirements

This rule is the sole source for the review process (`FE-AGT-001` is responsible only for tiering and disclosure and references this rule). Review is read-only by default; first confirm the baseline, candidate diff, support scope, must-pass conditions, and authorized environment. Independently write expectations from requirements and confirmed contracts, and design from the real entry point one normal control and one counterexample capable of overturning the implementation. Do not use the current function to compute expected values.

Number by root cause, attaching trigger, location, actual, expected, impact, and closing conditions. Distinguish reproduced defects, deviations provable by static inspection, evidence gaps, and suggestions. In particular, check claims about skipped cases, weakened diagnostics, removed assertions, and browsers not run. Fix only after explicit approval, retain the original example, and re-run regression checks on the original diff and affected entry points. A passed item is reopened only when its evidence is invalidated, a related change occurs, or a new counterexample appears.

### Rationale and typical failure consequences

Modifying the candidate directly during review makes it impossible to explain the original behavior afterwards. Seeing a missing screen-reader record and calling screen-reader support failed also misreports an acceptance gap as a product defect.

### Positive example

```text
R1 · Candidate B · List recovery handler
Control: retry is possible when the current query fails. Counterexample: query A then B; after B succeeds, A fails
Measured: B is wrongly overwritten. Expected: B is retained with no stale notice
Closing: bind candidate B and the re-verification environment (state browser/data version), replay both orders and A-B-A, and re-verify together with the detail entry point; after the candidate or environment changes, the original closing conclusion expires. Untested screen reading is listed separately
```

### Negative example

```text
Directly changed the handler during review, weakening the assertion to “列表存在” (the list exists)
Did not run the original case; based on the new build succeeding, claimed all browsers pass
```

### Exceptions and non-applicability

Authorized development self-checks may fix while checking. Conclusions must state the self-check scope; do not write author verification as independent re-review.

### Verification and coverage boundaries

Sample one conclusion and replay it from the original candidate according to the report, confirming the failure cause is consistent. When the environment is lacking, explain what can still be proven statically and list the minimum supplementary-evidence conditions.

Review independence and authorization scope require checking the actual process; tool exit codes alone cannot settle them.

## FE-AGT-007 · For projects not yet in production, maintain only the current baseline after item-by-item confirmation {#fe-agt-007}

**Level**: Mandatory · **Domain**: AGT

Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.

### Requirements

**Projects not yet in production maintain only the current baseline (a triggered convention separate from Step-0; for Step-0 see `FE-AGT-002`).** Before enabling, the confirmation process must be followed: confirm with the project owner item by item that the project is not yet formally in production, existing data is disposable, and old versions need not be supported, and record the confirmation conclusion; if any item is unconfirmed or the answer is ambiguous, do not enable it, and observe existing support commitments and gradual evolution (see `FE-ARCH-002`). Mistaken triggering would delete compatibility and migration paths that still need retaining, at high cost; do not enable it on your own based on "it looks like it hasn't launched yet". When the project formally enters production, data must be retained, or new external commitments are added, re-confirm the support and protection scope. Before confirmation, protect the data and do not add compatibility on your own.

- Directly revise current requirements, contracts, models, configuration, initialization definitions, and seeds, allowing breaking adjustments. Update all controlled callers at once. Delete entry points, interfaces, fields, aliases, configuration, protocols and parsing, probing, compatibility branches, dual-read/dual-write, bridges, fallbacks, and runtime structure-filling logic kept only for old versions.
- Delete cross-version upgrade, migration, backfill, supplementary-entry, takeover, conversion, old-data correction, and old-structure restoration scripts, parameters, commands, dependencies, and entry points. Synchronously clean up all ends, the database, SDKs, generated code, examples, tests, fixtures, mock data, templates, deployment, CI, quality checks, packaging, and deliverables. Delete old samples and cross-version special acceptance; do not retain old implementations through renaming, comments, empty shells, deprecation markers, switches, or archiving.
- Formal documentation writes only the current design, contracts, operations, and acceptance. Clean up old architecture, migration routes, version comparisons, old-version compatibility matrices, old commands and format descriptions, and their directories and references. No incompatibility statement or deletion list is needed, and subsequent tasks must not require restoration. Retain auditing, operation records, idempotency, permissions, transactions, key rotation, retries, compensation, and same-version recovery needed by current business; strictly do not weaken functionality, security, or assertions.
- Check source code, call chains, and actual artifacts, and verify by impact: clean first install, current seeds, same-version interruption recovery, duplicate protection, illegal-input rejection, and business terminal state; there is no need to verify old-version upgrades or imports. Clearing databases, deleting volumes, deleting external materials, rewriting Git history, and actual rebuilding require separate authorization. First check the target, ownership, users, and impact; on encountering real data, shared resources, or unclear ownership, stop the corresponding operation. Installers must not clear data by default.

Judge the frontend by business version. For example, when retiring a form field not yet in production, check the form, requests, generated client, mock data, and final build bundle. Browser support scope, accessibility requirements, and offline data still in use must be checked separately.

### Rationale and typical failure consequences

Keeping compatibility branches, dual-read/dual-write, and migration scripts for old versions that do not exist during the pre-production stage makes every later change carry double paths, multiplying the review and test surface; conversely, treating data as disposable without confirmation, when the project actually has real data or external commitments, deletes migration and recovery paths that cannot be recovered. Both errors come from treating a trigger condition as a default premise.

### Positive example

```markdown
### Pre-production baseline confirmation record

- **Not yet formally in production**: the owner confirms no production users or external commitments.
- **Existing data is disposable**: the owner confirms current data is seed and demo data that can be rebuilt.
- **Old versions need not be supported**: the owner confirms no old-version clients are in use.
- **Conclusion**: enable current-baseline-only maintenance; when retiring a field, update the form, requests, generated client, mock data, and build bundle together, and delete the old field parsing and compatibility branches.
```

### Negative example

```markdown
### Violation: enabling without confirmation

- Seeing no release tag in the repository, judging "it probably hasn't launched yet" and directly deleting old-interface compatibility branches and migration scripts.
- Not recording the three confirmation conclusions, and clearing and rebuilding the database without separate authorization or checking data ownership.
```

The negative example treats a guess as confirmation: once real data or external commitments exist, the deleted compatibility and recovery paths become an incident.

### Exceptions and non-applicability

- Maintaining only the current baseline for a project not yet in production is a triggered convention, not a default exception: before enabling, confirm item by item that the project is not yet formally in production, existing data is disposable, and old versions need not be supported, and record the conclusion; if any item is unconfirmed or the answer is ambiguous, do not enable it, and handle it under existing support commitments and gradual evolution.
- Retain historical data, auditing, operation records, idempotency, permissions, transactions, key rotation, retries, compensation, and fault recovery needed by current business; enabling this rule does not weaken them.

### Verification and coverage boundaries

- **Manual review only (`manual-only`)**: check the confirmation record for the three enabling grounds, old-code residue in the deliverables, and data-operation authorization; verify by impact a clean first install, current seeds, same-version interruption recovery, duplicate-execution protection, illegal-input rejection, and the real business terminal state; there is no need to verify old-version upgrades or old-data imports.

# Chapter 20 · Executable Rule Dictionary and Automated Quality Gates

## FE-GATE-001 · Drive automated checker mappings from the single source of truth with honest coverage labels {#fe-gate-001}

**Level**: Mandatory · **Domain**: GATE

Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.

### Requirements

1. **Checker mappings must be driven by a single source of truth (SSoT)**:
   - The checking method corresponding to each rule (`static` / `type` / `unit` / `browser` / `manual`), the tool name, the rule key, the configuration-file reference (`configRef`), key options, severity level, and target path scope (`targetScopes` / `targetPaths`) must all be registered in the authoritative rule metadata;
   - The gate coverage matrix (such as `generated/gate-matrix.md`), the machine-readable rule dictionary (`generated/rules.json`), and the static mapping manifest read by the fixture verification script must all be deterministically derived from that single source of truth; **manually maintaining a second, mutually disconnected mapping table is strictly prohibited**.
2. **Label coverage honestly; never equate "a tool configuration exists" with "the whole rule is fully covered"**:
   - Keep the three coverage tiers distinct:
     - `full-for-scoped-condition`: used only when an automated checker can completely cover the rule within the static or formalized conditions the rule delimits;
     - `partial`: must be used when a tool or test covers only part of the syntax/paths and the remaining runtime, business-semantics, or human-judgment boundaries cannot be automatically determined;
     - `manual-only`: used when the rule currently relies entirely on manual review or evidence verification, and **declaring automated `checkers` at the same time under `manual-only` is strictly prohibited**.
   - In `coverageSummary` and in the body's "Verification and coverage boundaries", state plainly what the tool **can catch** and what it **cannot catch**.
3. **Rules without full coverage must be paired with executable manual review points**:
   - Any rule where `coverage !== 'full-for-scoped-condition'` or `methods` includes `manual` must declare specific, checkable `manualReviewPoints`, clearly telling code reviewers which links the automated tools have missed.
4. **Never mix published rules with a tool's baseline hygiene rules**:
   - Generic baseline checks incidentally enabled in a tool preset (such as syntax-hygiene rules) must not be counted toward the published rules' automated coverage, inflating the numbers.

### Rationale and typical failure consequences

- **Dual mapping tables drifting**: if the README, CI documentation, rule dictionary, and verification scripts each hand-write a rule mapping table, a collapse of trust soon appears: "the documentation says ESLint already forcibly intercepts this, but in fact the configuration file was renamed or deleted and nobody noticed";
- **Exaggerating automated coverage**: for example, `no-unsafe-finally` cannot statically identify exceptions thrown at runtime by a cleanup function, `@typescript-eslint/no-floating-promises` cannot judge whether an empty `.catch(() => {})` truly recovers a business exception, and DOM attribute checks cannot substitute for real screen-reader testing. If "a rule is enabled in the configuration" is marketed as "100% automatic coverage, no manual review needed", high-risk logic defects will be let straight through to the production environment.

### Positive example

```yaml
# Example of an honest coverage declaration from the rules' single source of truth (handbook/rules/<domain>/<ID>.md)
verification:
  methods:
    - static
    - unit
    - manual
  coverage: partial
  coverageSummary: 'typescript-eslint 静态拦截未处理的浮动 Promise（含 void 场景），但无法判断业务回调中的空 catch 是否合理或异步错误是否已向用户提供可恢复反馈，因此如实标为 partial 并配套人工评审点。targetPaths 仅列两个文件是路径受限的示例登记，实际作用域以 targetScopes 为准，路径受限本身须在 coverageSummary 中交代，不得让读者误以为已覆盖全部 app-ts。'
  checkers:
    - tool: typescript-eslint
      ruleKey: '@typescript-eslint/no-floating-promises'
      configRef: eslint.config.mjs
      optionsSummary: "'error'（含 void 场景；ignoreVoid/ignoreIIFE 取有效配置全量值）"
      severity: error
      requireTypeInfo: true
      targetScopes:
        - app-ts
        - unit-test-ts
      targetPaths:
        - examples/rule-explorer/src/controller.ts
        - tests/unit/contracts.test.ts
  fixtures:
    - fixtures/lint/compliant/fe-ts-001-handled-promises.ts
    - fixtures/lint/violations/fe-ts-001-floating-promises.ts
  tests:
    - scripts/verify-fixtures.mjs
  manualReviewPoints:
    - '确认 catch 分支真实记录错误并向界面提供恢复态，未用空 .catch(() => {}) 掩盖异常'
```

In `coverageSummary`, the author explains that typescript-eslint flags floating promises, including `void` cases. Reviewers still need to judge whether an empty `catch` is justified and whether users can recover from an error. The two files in `targetPaths` illustrate the check. The actual scope comes from `targetScopes`.

The options specify error severity and use the effective values of `ignoreVoid` and `ignoreIIFE`. The manual check asks reviewers to verify that the handler records failures and offers recovery instead of swallowing errors in an empty `.catch(() => {})`.

```ts
// Derived artifacts and validation scripts consume the single source of truth directly; never build a parallel mapping table
export interface DerivedCheckerMapping {
  readonly ruleId: string;
  readonly tool: string;
  readonly ruleKey: string;
  readonly configRef: string;
  readonly optionsSummary?: string;
  readonly severity: string;
  readonly requireTypeInfo?: boolean;
  readonly targetScopes: readonly string[];
  readonly targetPaths?: readonly string[];
  readonly fixtures: readonly string[];
  readonly coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
}

// Preserve every key field when deriving; never drop configRef/optionsSummary/severity/targetScopes/fixtures and leave downstream code to guess —
// without optionsSummary, downstream code cannot know the required options or line up with FE-GATE-002's options probe
export function extractCheckerMappings(
  rules: readonly {
    id: string;
    verification: {
      coverage: 'full-for-scoped-condition' | 'partial' | 'manual-only';
      fixtures: readonly string[];
      checkers: readonly {
        tool: string;
        ruleKey: string;
        configRef: string;
        optionsSummary?: string;
        severity: string;
        requireTypeInfo?: boolean;
        targetScopes: readonly string[];
        targetPaths?: readonly string[];
      }[];
    };
  }[]
): DerivedCheckerMapping[] {
  return rules.flatMap((rule) =>
    rule.verification.checkers.map((chk) => ({
      ruleId: rule.id,
      tool: chk.tool,
      ruleKey: chk.ruleKey,
      configRef: chk.configRef,
      optionsSummary: chk.optionsSummary,
      severity: chk.severity,
      requireTypeInfo: chk.requireTypeInfo,
      targetScopes: chk.targetScopes,
      targetPaths: chk.targetPaths,
      fixtures: rule.verification.fixtures,
      coverage: rule.verification.coverage
    }))
  );
}
```

### Negative example

```ts
// Violation 1: hand-maintaining a second hard-coded mapping table in a script, detached from the single source of truth and prone to drift from handbook/
const HARDCODED_GATE_RULES = [
  {
    id: 'FE-API-001',
    tool: 'ESLint',
    ruleKey: 'no-undef',
    coverage: 'full-for-scoped-condition'
  },
  {
    id: 'FE-A11Y-002',
    tool: 'Playwright',
    ruleKey: 'aria-live-attr',
    coverage: 'full-for-scoped-condition'
  }
];
```

```markdown
<!-- Violation 2: exaggerating the existence of a local configuration into 100% automated coverage of the whole rule, omitting the manual-review boundary -->

| Rule        | Checker               | Coverage                                     | Manual review |
| :---------- | :-------------------- | :------------------------------------------- | :------------ |
| FE-TS-001   | ESLint enabled        | 100% fully automated                         | None needed   |
| FE-A11Y-002 | Checked role="status" | Passed all WCAG 2.2 screen-reader acceptance | None needed   |
```

The negative example above both hand-writes a parallel table detached from the single source of truth and exaggerates local syntax or DOM attribute checks into complete business and screen-reader coverage, creating a dangerous automation blind spot.

### Exceptions and non-applicability

- This rule's requirements that checker mappings be driven by a single source of truth and that coverage be labeled honestly have **no exception**.
- A rule for which a static checker has not yet been built may declare `manual-only`, or `partial` when only unit/browser tests cover part of the scenarios; the point is to match the facts, not to chase a false "100% static checking".

### Verification and coverage boundaries

- **Unit tests and source validation (`unit`)**: `tests/unit/handbook-validation.test.ts` and `scripts/lib/rule-validator.mjs` enforce that the `static` method must be bound to non-empty `checkers` and `fixtures`, that `manual-only` is prohibited from declaring `checkers`, and that rules without full coverage must provide `manualReviewPoints`, and they verify zero drift in the derived matrix and dictionary.
- **Manual review boundary (`manual`)**: automated structural validation cannot judge whether a rule has mislabeled a static tool that should be `partial` as `full-for-scoped-condition`; this semantic accuracy must be controlled through code review.
- **This rule's own coverage statement**: this rule and `FE-GATE-002` being marked `partial` with empty `checkers` is compliant — their automated evidence comes from unit tests (structural validation and negative-tampering regression) rather than static checkers, so `methods` accordingly does not include `static`; `partial` means manual-review work still remains, not that a mapping is missing.

## FE-GATE-002 · Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes {#fe-gate-002}

**Level**: Mandatory · **Domain**: GATE

Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.

### Requirements

1. **Verify with paired positive/negative fixtures that rules take effect precisely**:
   - Every published rule brought into the automated static gate must keep paired **compliant positive-example** and **violating negative-example** fixtures in sync with the rule:
     - The compliant positive example must pass verification with **zero diagnostics** (it must not merely "appear to have zero diagnostics" because its path is ignored);
     - The violating negative example must **match exactly** the target rule key, the expected severity level, and the expected hit count/line numbers, and must not be accompanied by parse errors or other unexpected diagnostics.
2. **Verify the final effective configuration and probe behavior on production paths**:
   - Merely proving that the fixture directory can report errors is far from enough; verification that the gate is not faked must check the default production configuration's final effective configuration on real application source, script, test, and style paths (for example through ESLint `calculateConfigForFile` / the Stylelint effective configuration and in-memory probes), confirming that the target rule has not been downgraded by a later configuration block to `warn`/`off`, that required options (such as `ignoreVoid: false`) have not been overridden, that the type service is actually enabled, and that production paths have not been mistakenly excluded by `ignores`.
3. **Strictly propagate real non-zero exit codes**:
   - Any local verification script, subprocess validator, or CI quality-gate step, upon detecting rule drift, configuration corruption, test failure, or format non-conformance, must really fail and exit with a non-zero status code (such as `process.exitCode = 1`);
   - **Using `|| true`, setting `continue-on-error: true` on a blocking task, an empty `catch {}`, or discarding a subprocess's non-zero exit code to manufacture a false green is strictly prohibited**.
4. **Prohibit buying a pass by weakening the gate**:
   - When the gate reports an error, the root cause in the source or configuration must be located and fixed; **turning a rule off, downgrading `error` to `warn`, expanding `ignores` to ignore real source directories, or weakening verification assertions to make the pipeline "turn green" is strictly prohibited**.

**Prevent a false green after the checked object is deleted.** When retiring a category of deliverable, revoke only the corresponding check. Use a still-supported template as the control and then make it missing, blank, referencing an unknown identifier, and ignored by version control, one at a time. In each case the formal command should explicitly report the corresponding reason.

### Rationale and typical failure consequences

A false quality gate that "has failed but shows a green light" is more destructive than having no gate, because it gives the team and reviewers a false sense of security:

- A wrongly written `files` pattern in Flat Config or an overly broad `ignores` (such as mistakenly ignoring `examples/**` or `src/**`) makes `npm run lint` exit with zero errors in 0.2 seconds, when in fact not a single line of production code was checked;
- A later-mounted third-party recommended configuration silently changes a rule originally strictly set to `error` back to `warn`, or restores a key option to a lax default, causing violating code to merge into the main branch unimpeded;
- Casually writing `|| true` at the end of a CI command, or a script internally `catch`ing an exception but forgetting to set `process.exitCode = 1`, makes all checks nominal only.

### Positive example

```js
// Compliant example: verify the effective config on production paths, assert exact diagnostics for positive/negative fixtures, and exit non-zero on any failure
// Layout in this example: the everyday lint config excludes fixtures/lint/violations/**, and the dedicated check uses the
// includeViolations variant of the same config (createEslintConfig exported by this repository's eslint.config.mjs) for violation fixtures;
// projects not using this layout may lint violation fixtures with the everyday config directly and drop the "everyday config must ignore" part below.
// This example shows only the ESLint probe slice for one production path: in practice repeat the effective-config probe on representative
// source/script/test/style paths, and verify type-service enablement and the Stylelint effective config separately — one path is not full coverage.
import { ESLint } from 'eslint';
import { isDeepStrictEqual } from 'node:util';
import { createEslintConfig } from './eslint.config.mjs';

export async function runAntiFalsificationGate(
  targetProdFile,
  compliantFixtureFile,
  violationFixtureFile,
  expected
) {
  // `expected` comes from the fixture registry: { ruleId, severity, count, lines, requiredOptions }; never assert only that the hit count is greater than zero.
  // severity must be registered as the number 2 (messages.severity is numeric; registering 'error' always fails the exact comparison),
  // and requiredOptions must be registered in the effective config's full form (including defaults the tool normalizes in); registering only part of it causes false failures.
  const prodEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig()
  });
  const fixtureEslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: createEslintConfig({ includeViolations: true })
  });
  const failures = [];
  if (expected.count !== expected.lines.length) {
    failures.push(
      `Registry inconsistency: count ${expected.count} != lines.length ${expected.lines.length}`
    );
  }

  // 1. Verify production paths are not ignored and the target rule's final effective severity is still error (2)
  if (await prodEslint.isPathIgnored(targetProdFile)) {
    failures.push(`Production path unexpectedly ignored: ${targetProdFile}`);
  } else {
    const config = await prodEslint.calculateConfigForFile(targetProdFile);
    const ruleEntry = config?.rules?.[expected.ruleId];
    const severity = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
    if (severity !== 2 && severity !== 'error') {
      failures.push(
        `Expected ${expected.ruleId} to be error on ${targetProdFile}, got ${String(severity)}`
      );
    }
    // Required-options probe: options in the effective config must exactly equal the registered values, not overridden by a later config block
    const effectiveOptions = Array.isArray(ruleEntry) ? ruleEntry.slice(1) : [];
    if (!isDeepStrictEqual(effectiveOptions, expected.requiredOptions)) {
      failures.push(
        `Expected ${expected.ruleId} options ${JSON.stringify(expected.requiredOptions)} on ${targetProdFile}, got ${JSON.stringify(effectiveOptions)}`
      );
    }
  }

  // 2. Compliant positive fixtures must produce zero diagnostics, and must not merely look like zero because they were ignored (checked with the everyday config)
  if (await prodEslint.isPathIgnored(compliantFixtureFile)) {
    failures.push(`Compliant fixture unexpectedly ignored: ${compliantFixtureFile}`);
  } else {
    const okResults = await prodEslint.lintFiles([compliantFixtureFile]);
    const okMessages = okResults.flatMap((r) => r.messages);
    if (okMessages.length !== 0) {
      failures.push(
        `Compliant fixture must have zero diagnostics, got ${JSON.stringify(okMessages)}`
      );
    }
  }

  // 3. Two-part assertion on violation-fixture placement: the everyday config must ignore it (so everyday lint stays clean),
  //    and the dedicated fixture config must not. Linting a violation fixture with the everyday config always reports ignored —
  //    that is not a broken gate, it is the wrong config.
  if (!(await prodEslint.isPathIgnored(violationFixtureFile))) {
    failures.push(
      `Violation fixture not excluded from everyday lint config: ${violationFixtureFile}`
    );
  }
  // 4. Exact assertions for negative fixtures (dedicated config): rule key, severity, hit count, and line numbers all equal, with no parse errors or unexpected diagnostics.
  //    If the fixture is still excluded by ignores under the dedicated config, lintFiles returns an empty result or an ignored marker; that must fail, not pass.
  if (await fixtureEslint.isPathIgnored(violationFixtureFile)) {
    failures.push(
      `Violation fixture unexpectedly ignored by fixture config: ${violationFixtureFile}`
    );
  } else {
    const results = await fixtureEslint.lintFiles([violationFixtureFile]);
    const messages = results.flatMap((r) => r.messages);
    const actual = messages.map((m) => ({ ruleId: m.ruleId, severity: m.severity, line: m.line }));
    const wanted = expected.lines.map((line) => ({
      ruleId: expected.ruleId,
      severity: expected.severity,
      line
    }));
    if (actual.length !== expected.count || JSON.stringify(actual) !== JSON.stringify(wanted)) {
      failures.push(
        `Violation fixture diagnostic mismatch on ${violationFixtureFile}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(actual)}`
      );
    }
  }

  if (failures.length > 0) {
    for (const item of failures) console.error(item);
    process.exitCode = 1;
  }
}
```

### Negative example

```json
{
  "scripts": {
    "lint": "eslint . || true",
    "verify": "npm run lint && echo 'All quality gates passed!'"
  }
}
```

```js
// Violation: adding production source directories to ignores, or downgrading a mandatory rule to warn, just to make CI pass
export default [
  {
    ignores: ['dist/**', 'examples/**', 'src/**']
  },
  {
    rules: {
      'no-unsafe-finally': 'warn',
      '@typescript-eslint/no-floating-promises': 'off'
    }
  }
];
```

The negative example above swallows the non-zero exit code through `|| true`, adds real business source to the ignore list, and downgrades or turns off mandatory checks, manufacturing a false-green gate that has completely lost its protective capability.

### Exceptions and non-applicability

- This rule's requirements on keeping the gate honest, prohibiting downgrade bypasses, and preserving real non-zero exit codes have **no exception**.
- The `fixtures/lint/violations/**` directory, which stores deliberately violating code for teaching and testing, may be excluded from everyday development `lint` so as not to block normal development, provided that an independent dedicated script brought into the main gate (such as `npm run verify:fixtures`) checks it and asserts the precise expected diagnostics.

### Verification and coverage boundaries

The same valid copy first passes; then change only one generated file and confirm that the read-only check exits non-zero, reports the target path, and does not quietly rewrite the file. After restoring that copy, it passes again.

- **Unit tests and negative-tampering subprocess regression (`unit`)**: `tests/unit/handbook-validation.test.ts` copies the repository to a temporary directory and actively injects tampering cases such as downgrading to `warn`, tampering with options, expanding `ignores`, and extra unexpected diagnostics, then executes `scripts/verify-fixtures.mjs` in an independent subprocess and asserts that it must fail with a non-zero exit code; at the same time, `scripts/verify-fixtures.mjs` covers all static rules registered in this repository.
- **Manual review boundary (`manual`)**: remote CI workflow files such as GitHub Actions have not yet actually been triggered and run in the local offline environment; whether their steps secretly contain `continue-on-error: true` or `|| true`, or omit key gate commands, still needs to be checked against code review and the actual remote execution logs.

## FE-GATE-003 · Tie each gate result to the candidate and scope {#fe-gate-003}

**Level**: Mandatory · **Domain**: GATE

Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed.

### Requirements

Record the actual candidate (including uncommitted differences), the working directory, the environment, the command, the exit code, and the artifacts. Check the discovered projects and cases, filters, exclusive markers, skips, retries, and shard summaries. If a must-run task is missing or the expected cases never ran, do not mark the whole item as passing.

Review configuration and test differences, tracing back to the consequence the deleted assertion originally protected. Eliminating a failure by loosening assertions, expanding the ignore scope, rewriting the exit code, or swapping the candidate is prohibited. After a fix, re-run the original negative example and the normal control. Re-verify the corresponding scope only when a change or the environment affects the evidence.

### Rationale and typical failure consequences

A command exiting with zero may have run only one project. Turning green after a retry may also mask a real race condition. Testing new source with an old build makes the conclusion unattributable to the version to be delivered.

### Positive example

```text
Candidate contains uncommitted form changes; use this build
Run the targeted Chromium form cases: first run fails, retry succeeds
Conclusion: flakiness detected; keep the first-failure branch; the remaining projects were not run
Re-check: restore the missing rejection assertion, replay the late receipt, then re-run the affected entry points
```

### Negative example

```text
Select only the passing cases and delete the operation-count assertion
Reuse the previous static bundle; the listing merely shows the cases were discovered
Conclusion: full end-to-end and production release pass
```

### Exceptions and non-applicability

Targeted selection is allowed during troubleshooting. If the delivery conditions explicitly require only that subset, the scope must still be stated and other browsers and environments must not be inferred.

### Verification and coverage boundaries

In an isolated copy, introduce a marker that runs only a single case, and compare case discovery, actual execution, and the set that should run. Separately make a key assertion fail and check that the executor, the wrapper command, and the summary layer can all expose the failure.

This repository does not check shard completeness on behalf of external CI; command exit status and coverage declarations need manual reconciliation.
