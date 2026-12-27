## Requirements

1. **Use semantic CSS custom properties (`--*`) to manage design tokens**:
   - Define reusable visual properties such as colors, surface levels, text contrast colors, borders, spacing, corner radii, shadows, and focus rings as semantic custom properties (for example `--color-surface`, `--color-text-primary`, `--color-border-subtle`, `--color-focus-ring`, `--space-md`);
   - Prefer distinguishing **base palette variables** (such as `--palette-slate-900`) from **semantic token variables** (such as `--color-text-primary: var(--palette-slate-900)`), with component styles consuming only semantic tokens, so that dark mode, high contrast, or brand re-skinning only needs to override the semantic tokens on the root node or a container subtree.
2. **Use controlled style scoping to manage cascade order**:
   - Component styles should be scope-isolated through an explicit mechanism (such as CSS Modules, framework SFC `<style scoped>`, or a uniform component class-name prefix); avoid rewriting global bare elements without constraint (such as `button {}`, `a {}`, `ul {}`) in local business styles in a way that affects other modules.
   - `@layer` orders cascade priority; it does not shrink a selector's matching scope. For example, writing `button { ... }` inside `@layer orders` still matches buttons outside the orders area. Treating a layer name as a namespace pollutes other pages.
3. **Avoid abusing `!important` and highly coupled deep selectors**:
   - Do not mask selector-weight conflicts inside your own stylesheet by adding `!important`; when a style override fails, prefer lowering selector specificity or straightening out cascade order (rather than continually raising the weight);
   - Selectors should prefer flat semantic class names (ordinary compound levels not exceeding 3), **avoid using `#id` selectors to write appearance styles**, and also avoid writing long-chain selectors that depend on a specific DOM nesting path (such as `.page .sidebar div > ul li a span`).

**Before reuse, check semantics and states.** A danger button and a validation error may happen to share the same color. First reuse the component's existing destructive-action variant and avoid coloring it with the error-text color. If a variant is missing, complete the default, hover, disabled, and focus appearances at the component boundary, then check the dark theme.

## Rationale and typical failure consequences

Under W3C CSS Cascading and Inheritance Level 5, `!important` and high-specificity selectors in cascade resolution break the intuitive expectation that "what is written later in the source overrides what is written earlier":

- **The `!important` arms race**: once `!important` is added in one place for convenience, later ordinary declarations may be unable to override it even with increased specificity. The priority of important declarations reverses between cascade layers, so this cannot be solved simply by moving the override rule to the last layer;
- **Deep DOM coupling is brittle**: a selector of the form `#app .panel > div > ul > li > button` binds the style rigidly to one generation of HTML structure; as soon as a wrapper `<div>` layer is added or removed for accessibility or layout fine-tuning, the style fails over a large area at once;
- **Hard-coded color values impede theme evolution**: scattering `#1f2328` and `#ffffff` across dozens of style files without extracting semantic tokens through W3C CSS Custom Properties (`--*`) means that introducing dark mode or forced high-contrast adaptation requires checking and replacing file by file, easily missing contrast defects.

## Positive example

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
    /* Dark mode gets its own base palette too; semantic tokens only map to it */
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

/* 2. Controlled flat class selectors consuming semantic tokens; low specificity, easy to override */
.rule-card {
  padding: var(--space-md, 1rem);
  border-radius: var(--radius-md, 0.5rem);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

.rule-card--selected {
  background-color: var(--color-surface-muted);
}

/* Focus styling only when the card is itself a link; do not add tabindex to a plain container to fake it */
a.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

## Negative example

```css
/* Violation 1: an #id plus a 5-level DOM-structure chained selector — extremely specific and tightly coupled to the HTML structure */
#rule-explorer-root .layout-body > aside > ul > li > button span {
  color: #1f2328 !important;
  background-color: #ffffff !important;
}

/* Violation 2: directly overriding global bare tags and abusing !important, polluting unrelated page components */
button {
  padding: 12px !important;
  border-radius: 4px !important;
}
```

## Exceptions and non-applicability

- Accessibility fallback styles (such as `@media (prefers-reduced-motion: reduce)` turning off non-essential long animations, and the `.sr-only` class) and standard state-hiding utility classes (such as `[hidden]:not([hidden="until-found" i]) { display: none !important; }`) are allowed to use `!important` prudently, with a short intent comment. Excluding `until-found` in the selector is not optional: it relies on the UA's `content-visibility: hidden` so find-in-page can still reach the content, and an author-level `display: none !important` destroys that.
- If a third-party legacy UI library whose source cannot be modified directly outputs an inline `style` attribute, `!important` may be used locally inside a separately named third-party override file, with the target package and version marked in a comment.
- If `@layer` is used to organize global cascade order, first confirm target-engine support against the project's browser-compatibility baseline, to avoid losing whole segments of styles in older supported browsers.

## Verification and coverage boundaries

Place the button on an ordinary page and in a dialog, and switch themes in each. If color is overridden with a high-priority selector on only one page while the focus ring coincides with the background elsewhere, the reuse has missed a state. Corner-radius size by itself does not constitute an accessibility conclusion.

- **Manual review only (`manual-only`)**: this repository currently has no specificity cap or `!important` static rule configured; even if Stylelint's `declaration-no-important` or `selector-max-compound-selectors` is additionally introduced in a business project, it can only provide local syntax hints and cannot judge whether token naming has genuine semantic layering or whether an override is reasonable.
- **Verification recommendation**: in code review, focus on checking the scope boundaries of new style files and the consistency of custom-property references, and measure component style behavior in different themes/high-contrast modes.
