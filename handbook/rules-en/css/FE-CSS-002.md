## Requirements

Both themes of this rule must be checked item by item: shorthand overrides are caught by static checks, 320px reflow by measuring in a browser, and matching one half does not excuse missing the other.

1. **Prohibit a shorthand in the same block from overriding a longhand**: within a single CSS declaration block, **it is strictly prohibited to write, after a longhand property, a shorthand property that covers that longhand** (for example writing `padding-left` / `background-color` / `border-top-width` first and then `padding` / `background` / `border`). If a uniform baseline must be set and individual items fine-tuned, **the shorthand property must be written first and the longhand property after it**.
2. **Modern fluid layout and 320px responsive reflow**:
   - Top-level and content-area layouts should prefer CSS Grid, Flexbox, percentages, `minmax(0, 1fr)`, `min(100%, ...)`, and fluid wrapping (`flex-wrap: wrap`); hard-coding a fixed pixel width exceeding `320px` or an unguarded `min-width` on the page body or an ordinary card container is prohibited;
   - If a Flex/Grid item is forced wider by long text, a continuous identifier, or a `<pre>` code block because of its automatic minimum size, allow it to shrink (for example `min-width: 0`) and combine this with `overflow-wrap: anywhere` or local `overflow-x: auto; max-width: 100%;` to control overflow;
   - A vertically scrolling page at a `320px` CSS width (equivalent to a `1280px` viewport zoomed to `400%`) must not produce a page-level horizontal scrollbar; the criterion is `document.documentElement.scrollWidth <= document.documentElement.clientWidth` (`window.innerWidth` includes the classic scrollbar width, so using it as the denominator may let actual horizontal scrolling/clipping pass and it must not be substituted; `visualViewport` may be used to assist in checking the zoomed state). Even when this numeric criterion passes, focus visibility, reachability of core operations, and that amounts/text are not clipped by `overflow: hidden` must still be checked separately. For horizontally scrolling pages, 1.4.10 looks at a height of 256 CSS pixels instead, so do not check only the width direction.

**On a narrow screen, first find who is forcing the page wider.** Replace short examples with the longest file name, long translations, and the failure-retry area. Allow `min-inline-size: 0` on grid items when needed, and continuous text may use `overflow-wrap: anywhere`. Retain the local horizontal scrolling needed to preserve table row/column correspondence, while filters, pagination, and error recovery must still wrap within the available width.

## Rationale and typical failure consequences

According to W3C CSS Cascading and Inheritance Level 5, a shorthand property does not "update only the item mentioned"; it expands at once into **all of the longhand sub-properties it contains**, resetting unlisted sub-properties to their specification initial values:

- A developer first writes `background-color: #f6f8fa;` and then appends `background: url('/grid.svg') no-repeat;`; the later `background` shorthand silently resets `background-color` to `transparent`;
- Writing `padding-left: 1.5rem;` first and then `padding: 0.75rem;` makes the left spacing fail outright, and because this is not a syntax error, troubleshooting takes an extreme amount of time.

In responsive layout, common 320px reflow breakage comes from two kinds of hidden problems:

- Hard-coding `width: 720px` or `grid-template-columns: 320px 1fr` on a sidebar or detail container without collapsing it to a single column in a narrow-screen media query;
- Forgetting that the default minimum size of a Grid/Flex item is `min-width: auto`, so that a somewhat long code block `<pre>` or a long English heading forces the entire `1fr` track wider to `480px`, triggering a page-level horizontal scrollbar, and mobile and low-vision zoom users must frequently drag the screen left and right to read every line of text.

## Positive example

```css
/* Compliant point 1: shorthand first to set the baseline, longhand after for precise adjustment, no silent override */
.rule-detail-card {
  padding: 1rem;
  padding-inline-start: 1.25rem;
  background: #ffffff;
  background-clip: padding-box;
  border: 1px solid #d0d7de;
  border-top-width: 3px;
}

/* Compliant point 2: two columns on desktop, reflowed to one on narrow screens, guarding the 320px viewport with min-width: 0 and local scrolling */
.explorer-layout {
  display: grid;
  grid-template-columns: minmax(0, 22rem) minmax(0, 1fr);
  gap: 1rem;
  max-width: 100%;
}

.explorer-main {
  min-width: 0;
  overflow-wrap: anywhere;
}

.explorer-code-block {
  max-width: 100%;
  overflow-x: auto;
}

@media (max-width: 48rem) {
  .explorer-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

## Negative example

```css
/* Violation 1: later padding and background shorthands silently override the earlier padding-left and background-color */
.rule-detail-card-bad {
  padding-left: 1.5rem;
  padding: 1rem;
  background-color: #f6f8fa;
  background: url('/pattern.svg') no-repeat;
}

/* Violation 2: fixed two-column pixel widths and missing min-width: 0 trigger whole-page horizontal overflow at a 320px viewport; the unbounded code block will widen things further if no ancestor constrains it */
.explorer-layout-bad {
  display: grid;
  grid-template-columns: 320px 640px;
  width: 980px;
}

.explorer-code-block-bad {
  white-space: pre;
}
```

## Exceptions and non-applicability

- The declaration order with the shorthand first and the longhand after it (for example `margin: 0;` first and then `margin-block-end: 1rem;`) conforms to cascade expectations and is completely legitimate.
- Under the exemption in WCAG 2.2 SC 1.4.10 Reflow, local elements such as wide data tables, source code blocks, maps, and flowcharts, which express two-dimensional relationships and cannot be forcibly wrapped, are allowed to provide local horizontal scrolling **within their own container** (`overflow-x: auto; max-width: 100%;`), but the rest of the page body, navigation, and action bars must still reflow normally at a `320px` width.

## Verification and coverage boundaries

At 320 CSS pixels, reach the last-column operation and the next page outside the table by keyboard. Even if the width after page-level clipping "passes", invisible focus, truncated amounts, and an unclickable retry must still be recorded.

- **Static check (`static`)**: this repository enables `declaration-block-no-shorthand-property-overrides: true` in `stylelint.config.mjs` and continuously verifies it through the positive/negative fixtures in `fixtures/lint/` and the production style-path probe in `scripts/verify-fixtures.mjs`.
- **Real browser test (`browser`)**: `tests/e2e/rule-explorer.real.spec.ts` loads `Rule Explorer` and the rule details in real Chromium at `1280×800` and `320×640` viewports respectively; the criterion must be `document.documentElement.scrollWidth <= document.documentElement.clientWidth`, with the form button's right edge not exceeding `320px` and focus and core operations fully visible (if the existing test still asserts with `window.innerWidth`, it must be updated to `clientWidth` as well before it counts as covering this criterion).
- **Manual review boundary (`manual`)**: the static rule can only intercept shorthand overrides within a single declaration block; cross-selector cascade conflicts, 400% zoom, and the completeness of visual reflow on other business pages still need real browser measurement and manual review to verify.
