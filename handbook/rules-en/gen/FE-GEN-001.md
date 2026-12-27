## Requirements

1. When the logical intent is "adopt the default value only when the value is `null` or `undefined`", `??` must be used, or `??=` when writing back is allowed; logical OR `||` must not be used as a substitute, ensuring that legitimate `0`, `false`, and the empty string `""` are not silently overridden.
2. When the logical intent is boolean-condition short-circuiting, or the business explicitly requires falsy values such as the empty string `""` and the number `0` to fall back together, **using `||` or an explicit conditional judgment is allowed and indeed appropriate**; **mechanically prohibiting `||` is strictly prohibited, and blindly batch-replacing boolean expressions or `||` that intentionally filters empty strings with `??` is strictly prohibited**.
3. When providing a default value for a number obtained externally or by parsing, note that `??` does **not** intercept `NaN`; if the input may produce `NaN`, an explicit numeric check such as `Number.isFinite(value)` must be performed before falling back.
4. When `??` is directly mixed with `||` or `&&`, parentheses must be added to make the grouping explicit. Before using `??=` (ES2021 syntax), confirm the target environment or build chain supports it; on ES2020, transpile it or assign with `??` instead. It may write back to the original object; when reading read-only configuration, use `??`.

**First write out what an empty value means.** When the export copy count may be `0`, `count ?? 1` preserves the choice to disable export. If a nickname must not be blank, first validate the result of `trim()`. Writing both fields as `value || fallback` quietly changes the request, while changing them all to `??` lets a blank nickname through.

## Rationale and typical failure consequences

According to ECMA-262 (17th edition, `13.13 Binary Logical Operators`):

- `a ?? b` evaluates and returns `b` only when `a` is strictly `null` or `undefined`; `0`, `-0`, `0n`, `false`, `""`, and `NaN` are all returned as-is.
- `a || b` applies the `ToBoolean(a)` conversion to `a`, and all falsy values (`false`, `0`, `-0`, `0n`, `""`, `NaN`, `null`, `undefined`) short-circuit into the right-hand default value `b`.

Typical consequences of confusing the two in real front-end engineering include:

- **Boolean switches failing**: the user explicitly passes `{ enableCache: false }`, but if the component writes `options.enableCache || true`, the switch is forcibly overridden back to `true` and turning the feature off completely fails;
- **Legitimate zero values being swallowed**: a pagination index `pageIndex = 0`, a debounce delay `debounceMs = 0`, product stock `stock = 0`, or a discount `discount = 0` is replaced under `value || defaultValue` by a non-zero default, causing out-of-range queries or pricing errors;
- **User-cleared content being unsavable**: the form allows the user to clear a note to `""`, but code written as `draft.note || saved.note` causes the clearing action to be overridden by the old value;
- **The reverse mechanical-replacement trap**: if a team mechanically stipulates "prohibit `||` everywhere" and forcibly changes `userInput.trim() || 'Unnamed'` to `userInput.trim() ?? 'Unnamed'`, then because `""` is not nullish, the page renders a blank title.

## Positive example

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
  // Compliant point 1: fall back only when missing, preserving legitimate 0, false, and the empty string ""
  // Search parameters can afford this leniency: a wrong value falls back like a missing one.
  // Do not copy this for pricing-like fields, where a wrong value should fail loudly.
  const rawPage = input.pageIndex ?? 0;
  const pageIndex = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  const rawDebounce = input.debounceMs ?? 200;
  const debounceMs = Number.isFinite(rawDebounce) && rawDebounce >= 0 ? rawDebounce : 200;

  const enableHighlight = input.enableHighlight ?? true;
  const emptyPlaceholder = input.emptyPlaceholder ?? 'No results yet';

  // Compliant point 2: when blank strings must explicitly fall back to the default title, keeping || states that clearly
  const trimmedTitle = (input.displayTitle ?? '').trim();
  const displayTitle = trimmedTitle || 'Default search view';

  return {
    pageIndex,
    debounceMs,
    enableHighlight,
    emptyPlaceholder,
    displayTitle
  };
}
```

## Negative example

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
    // Violation 4: mechanically changing an empty-string-filtering || to ??, so "" can no longer fall back to the default title
    label: (input.customNote ?? '').trim() ?? 'No note'
  };
}
```

## Exceptions and non-applicability

- Boolean condition judgments (such as `if (isLoading || hasError)` and the permission combination `isAdmin || isMaintainer`) are standard boolean-logic short-circuits and should use `||`; they are not objects this rule requires to be changed to `??`.
- When the business explicitly treats `""` (or the empty string after `trim()`) as "no display content" and needs to fall back to default display copy, using `trimmed || 'default value'` is clear and compliant.
- If a numeric field may be neither `null`/`undefined` nor `NaN` or negative, an explicit numeric guard (such as `Number.isFinite(v) && v >= 0`) should be used, because `??` does not intercept `NaN`.

## Verification and coverage boundaries

Check the final request item by item with a missing field, `null`, `0`, `false`, an empty string, and pure spaces. Absence, explicit clearing, and illegal input should be handled according to each field's contract.

- **Manual review only (`manual-only`)**: this rule currently has no automated static checker or fixtures configured in the repository; even if a rule like `@typescript-eslint/prefer-nullish-coalescing` is introduced in the future, it cannot accurately distinguish "intentionally filtering an empty string" from "mistakenly overriding a legitimate empty string" without business semantics.
- **Testing recommendation**: for public utility functions receiving configuration objects, pagination parameters, boolean switches, and clearable text, explicitly assert the behavior for `0`, `false`, `""`, `null`, `undefined`, and `NaN` in unit tests.
