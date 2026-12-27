## Requirements

Responsive reflow at 320px is covered by the main rule `FE-A11Y-003`; this rule governs only shorthand overrides inside a declaration block.

1. **Prohibit a shorthand in the same block from overriding a longhand**: within a single CSS declaration block, **never write a shorthand after a longhand it covers** (for example writing `padding-left` / `background-color` / `border-top-width` first and then `padding` / `background` / `border`). If a uniform baseline must be set and individual items fine-tuned, **the shorthand property must be written first and the longhand property after it**.

## Rationale and typical failure consequences

According to W3C CSS Cascading and Inheritance Level 5, a shorthand property does not "update only the item mentioned"; it expands at once into **all of the longhand sub-properties it contains**, resetting unlisted sub-properties to their specification initial values:

- A developer first writes `background-color: #f6f8fa;` and then appends `background: url('/grid.svg') no-repeat;`; the later `background` shorthand silently resets `background-color` to `transparent`;
- Writing `padding-left: 1.5rem;` first and then `padding: 0.75rem;` makes the left spacing fail outright, and because this is not a syntax error, troubleshooting takes an extreme amount of time.

## Positive example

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

## Negative example

```css
/* Violation: later padding and background shorthands silently override the earlier padding-left and background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}
```

## Exceptions and non-applicability

- The declaration order with the shorthand first and the longhand after it (for example `margin: 0;` first and then `margin-block-end: 1rem;`) conforms to cascade expectations and is completely legitimate.

## Verification and coverage boundaries

- **Static check (`static`)**: this repository enables `declaration-block-no-shorthand-property-overrides: true` in `stylelint.config.mjs` and continuously verifies it through the positive/negative fixtures in `fixtures/lint/` and the production style-path probe in `scripts/verify-fixtures.mjs`.
- **Manual review boundary (`manual`)**: the static rule can only intercept shorthand overrides within a single declaration block; cross-selector and cross-media-query cascade conflicts still need manual review to verify.
