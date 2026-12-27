## Requirements

1. Within a single ordinary CSS declaration block, **duplicate property declarations with the same value are prohibited**, and **non-consecutive duplicate property declarations separated by other properties are also prohibited**.
2. When a progressive-enhancement fallback for older browsers is actually needed (for example falling back to `100vh` when `100dvh` is unsupported, or to a plain color value when `color-mix()` is unsupported), the fallback declaration and the target declaration **must be written adjacently with different values**, keeping the fallback value first and the modern syntax after it. Note that `color: red; color: var(--x)` is not such a fallback: if `--x` is invalid, the later declaration becomes `unset` at computed-value time and does not revert to `red`; put the fallback inside `var(--x, red)`.
3. This repository enforces this automatically in Stylelint 18 through `declaration-block-no-duplicate-properties` configured with `ignore: ['consecutive-duplicates-with-different-values']`.

## Rationale and typical failure consequences

The CSS cascading specification (CSS Cascading and Inheritance Level 5) permits properties with the same name in the same declaration block and decides the final effective value by source order and parse validity; duplicate declarations are therefore not a CSS syntax error. In real front-end engineering, however, meaningless duplicate declarations usually arise from merge-conflict residue, copy-paste mistakes, or omissions when editing long style blocks, and they cause:

- A developer edits a property at the top of the block only to have it silently overridden by a leftover declaration at the bottom of the block, multiplying troubleshooting cost;
- Repeatedly writing the same property increases style size and reading noise;
- Scattering fallback declarations at different positions in the declaration block, so that a later maintainer deletes one of them by mistake or reverses their order, causing the degradation fallback to fail.

## Positive example

```css
/* No duplicate declarations; responsibilities are clear */
.rule-card {
  display: grid;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  border: 1px solid #d0d7de;
}

/* Compliant fallback: consecutive, adjacent, and different values; old engines ignore dvh and keep vh */
.rule-viewport-shell {
  min-height: 100vh;
  min-height: 100dvh;
  color: #1f2328;
}
```

## Negative example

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

## Exceptions and non-applicability

- Adjacently written browser-degradation fallbacks with different values (such as old unit/new unit, static color value/modern color function) are an explicitly permitted exception. A vendor-prefixed property and its standard counterpart are two different properties, so they never counted as duplicates and need no exception here; likewise a `var()` fallback does not come from writing two declarations, so put the fallback inside `var(--x, red)`.
- CSS custom properties (`--token-name`) belong to the same declaration-block syntax as ordinary properties; if consecutive different values are used locally for degradation or theme overriding, the intent must be confirmed in review; when using preprocessors such as Sass/Less, conditional compilation or mixin expansion may produce duplicate properties invisible in the static source, so the compiled output must be checked together with manual review.
- Properties with the same name inside `@supports` or media-query blocks sit in different declaration blocks and are not subject to this rule's single-block duplicate check.

## Verification and coverage boundaries

After retaining consecutive declarations, also check the computed value actually adopted by the target browser. When both declarations can be parsed, the later value usually wins. If a value becomes invalid only after custom-property substitution, do not expect the browser to reselect the earlier declaration.

- **Static check (`static`)**: `stylelint.config.mjs` enables `declaration-block-no-duplicate-properties` (`ignore: ['consecutive-duplicates-with-different-values']`) on Stylelint 18.2.0, and `scripts/verify-fixtures.mjs` verifies, through the Stylelint Node API, the compliant sample (including consecutive fallbacks), the same-value duplicate negative example, and the non-consecutive duplicate negative example.
- **Coverage boundaries and manual review (`manual`)**: Stylelint cannot judge whether an author writing two different values consecutively (for example `font-size: 14px; font-size: 16px;`) is an intentional compatibility fallback or a refactoring leftover error; at the same time, preprocessor variable-expansion results are outside the coverage of source-level CSS checks and still require confirmation by manual code review.
