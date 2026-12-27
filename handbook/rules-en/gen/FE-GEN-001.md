## Requirements

1. When you mean "use the default only if the value is `null` or `undefined`", use `??` — or `??=` when writing back is allowed — never `||`, so legitimate `0`, `false`, and `""` are not silently overridden.
2. When you mean boolean short-circuiting, or the product explicitly wants falsy values such as `""` and `0` to fall back too, **use `||` or an explicit condition — that is the right tool here**. **Never ban `||` outright, and never bulk-replace boolean expressions or empty-string-filtering `||` with `??`**.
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
- **Blank titles**. Replacing `userInput.trim() || '未命名'` with `userInput.trim() ?? '未命名'` leaves a blank title when the user enters only spaces. The empty string bypasses the 未命名 (unnamed) fallback.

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
    // Violation 4: mechanically replacing an empty-string-filtering || with ?? means "" can no longer fall back to the default title
    label: (input.customNote ?? '').trim() ?? '无备注'
  };
}
```

After trimming, an empty string never reaches the 无备注 (no note) fallback.

## Exceptions and non-applicability

- Boolean conditions (such as `if (isLoading || hasError)` and the permission combination `isAdmin || isMaintainer`) are standard boolean-logic short-circuits and should use `||`; this rule does not ask you to change them to `??`.
- When the business explicitly treats `""` (or the empty string after `trim()`) as "no display content" and needs to fall back to default display copy, using `trimmed || '默认值'` (default value) is clear and compliant.
- If a numeric field may be neither `null`/`undefined` nor `NaN` or negative, an explicit numeric guard (such as `Number.isFinite(v) && v >= 0`) should be used, because `??` does not intercept `NaN`.

## Verification and coverage boundaries

Check the final request item by item with a missing field, `null`, `0`, `false`, an empty string, and pure spaces. Missing, explicitly cleared, and invalid input should each be handled according to each field's contract.

- **Static slice (`static`, `partial`, `warn`)**: `@typescript-eslint/prefer-nullish-coalescing` warns on `||` fallback for numbers/booleans (`ignorePrimitives: { string: true }` permits intentional empty-string fallback, `ignoreTernaryTests` permits ternary tests), with paired fixtures in `fixtures/lint/`; warnings do not block CI, and each hit must be confirmed against business semantics as mistakenly overriding a legitimate falsy value or intentional fallback, with boundary values still checked in review and unit tests.
- **Testing recommendation**: for public utility functions receiving configuration objects, pagination parameters, boolean switches, and clearable text, explicitly assert the behavior for `0`, `false`, `""`, `null`, `undefined`, and `NaN` in unit tests.
