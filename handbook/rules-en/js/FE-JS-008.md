## Requirements

1. **Use strict equality (`===` / `!==`) by default and eliminate implicit type-conversion comparisons**:
   - Ordinary value comparisons must use `===` and `!==`; relying on `==` / `!=` to trigger implicit type conversion between strings, booleans, and numbers is prohibited;
   - **Nullish checks for ordinary business values**. Once objects with the `[[IsHTMLDDA]]` internal slot are excluded, `value == null` is equivalent to `value === null || value === undefined`. The non-nullish check `value != null` is equivalent to `value !== null && value !== undefined`. For inputs that may contain the browser `document.all`, strict double checks must be used.
   - **Tool boundary**. ESLint `eqeqeq: ['error', 'smart']` allows comparisons against a `null` literal, `typeof` comparisons, and comparisons of two literals of the same type. This handbook still requires strict comparisons for the latter two categories. With numeric input, `typeof value == new String('number')` passes that rule and evaluates to true, whereas changing it to `===` makes it false.

## Rationale and typical failure consequences

**The implicit conversion trap of loose equality**: under the ECMA-262 loose equality algorithm, `'' == 0`, `0 == false`, `'0' == false`, `[] == false`, and `' \t\n ' == 0` all evaluate to `true`, while `null == 0` is `false`. Once a back-end field or form string changes type, `==` often judges the wrong branch as a hit, causing silent logic errors. None of `0`, `false`, or `""` is loosely equal to `null`. `document.all` in the browser is the exception: it is loosely equal to both `null` and `undefined` respectively, yet strictly equal to neither.

## Positive example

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

## Negative example

```js
export function classifyPanelIdsUnsafe(panelIds, statusCode) {
  // Violation: loose comparisons trigger implicit type conversion (e.g. '' == 0, '0' == false)
  if (statusCode == 0 || panelIds.length == false) {
    return 'empty';
  }
  return 'ready';
}
```

## Exceptions and non-applicability

- When an exact nullish check is required for an arbitrary host object, `typeof value === "undefined"` cannot replace the strict double check; in browsers, `typeof document.all` also returns `"undefined"`.
- To compare `NaN` (`NaN === NaN` is `false`) or to distinguish `+0` from `-0`, use `Number.isNaN(value)` or `Object.is(a, b)`.

## Verification and coverage boundaries

- **Static check (`static`, `partial`)**: this repository enables `eqeqeq: ['error', 'smart']` in `eslint.config.mjs`, with positive/negative fixtures in `fixtures/lint/`, a production-config probe in `scripts/verify-fixtures.mjs`, and production-config tests in `tests/unit/doc-examples.test.ts` (verifying precisely that `x == null`, `typeof` comparisons, and same-type literal comparisons are all allowed by `smart`, while ordinary variable loose comparisons are flagged under the target key `eqeqeq`).
- **Manual review boundary (`manual`)**: the static rule does not flag `typeof x == 'string'` or same-type literal `==`, and cannot tell whether a nullish check's domain may contain `document.all`; review must cover both. Chromium regression covers the actual evaluation of `document.all` and boxed strings.
