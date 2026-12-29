## Requirements

1. **Order the cascade with cascade layers**:
   - `@layer` orders cascade priority; it does not narrow a selector's matching scope. For example, writing `button { ... }` inside `@layer orders` still matches buttons outside the orders area. Treating a layer name as a namespace pollutes other pages; selector scoping is covered by `FE-CSS-003`.
2. **Avoid abusing `!important` and highly coupled deep selectors**:
   - Do not mask selector-weight conflicts inside your own stylesheet by adding `!important`; when a style override fails, prefer lowering the existing selector's specificity or straightening out the cascade order instead of continually raising weights;
   - Prefer flat semantic class names for selectors (normally no more than 3 levels of compound nesting), **avoid writing appearance styles with `#id` selectors**, and avoid long-chain selectors that depend on a specific DOM nesting path (such as `.page .sidebar div > ul li a span`).

## Rationale and typical failure consequences

Under W3C CSS Cascading and Inheritance Level 5, `!important` and high-specificity selectors break the intuitive expectation that later source overrides earlier source:

- **The `!important` arms race**: once one place adds `!important` for convenience, later ordinary declarations may not override it even with higher specificity. Important declarations reverse priority between cascade layers, so simply moving the override rule to the last layer does not fix it;
- **Deep DOM coupling breaks easily**: a selector such as `#app .panel > div > ul > li > button` binds styles tightly to one generation of HTML structure; adding or removing one wrapper `<div>` for accessibility or layout tweaks immediately breaks styles across a wide area.

## Positive example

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

## Negative example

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

## Exceptions and non-applicability

- Accessibility fallback styles (such as turning off non-essential long animation under `@media (prefers-reduced-motion: reduce)`, or the `.sr-only` class) and standard state-hiding utility classes (such as `[hidden]:not([hidden="until-found" i]) { display: none !important; }`) may use `!important` carefully with a short intent comment. Excluding `until-found` in the selector is not optional: it relies on the UA's `content-visibility: hidden` so in-page find can still locate the content, and an author-layer `display: none !important` would destroy that capability.
- If a third-party legacy UI library whose source cannot be modified outputs inline `style` attributes directly, `!important` may be used locally in a separately named third-party override file, with the target package and version noted in a comment.
- Basic typography article areas (such as a `.prose` container rendering Markdown body text) may scope descendant typography tags under a controlled parent class (such as `.prose h3`, `.prose pre`), but should not write multi-level chained deep nesting — body tags cannot each carry a class, so this is a narrow opening for them, not a licence for deep selectors.
- If `@layer` is used to organize the global cascade order, first confirm target-engine support against the project's browser compatibility baseline, so whole style blocks are not lost in older supported browsers.

## Verification and coverage boundaries

- **Static slice (`static`, `partial`, `warning`)**: Stylelint `declaration-no-important`, `selector-max-compound-selectors` (max 3), and `selector-max-id` (no `#id`) warn, with paired fixtures in `fixtures/lint/`; warnings do not block CI, legitimate exemptions (such as the `[hidden]` fallback) must be registered with a reasoned `stylelint-disable`, and whether an override is justified is still judged in review.
- **Verification advice**: in code review, focus on the exemption reason for each new `!important` and on selector depth, and test component styles under different themes and high-contrast modes.
