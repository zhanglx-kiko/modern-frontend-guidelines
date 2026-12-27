## Requirements

1. **Use semantic CSS custom properties (`--*`) to manage design tokens**:
   - Define reusable visual properties such as colors, surface levels, text contrast colors, borders, spacing, corner radii, shadows, and focus rings as semantic custom properties (for example `--color-surface`, `--color-text-primary`, `--color-border-subtle`, `--color-focus-ring`, `--space-md`);
   - Prefer distinguishing **base palette variables** (such as `--palette-slate-900`) from **semantic token variables** (such as `--color-text-primary: var(--palette-slate-900)`), with component styles consuming only semantic tokens, so that dark mode, high contrast, or a rebrand only needs to override the semantic tokens on the root node or a container subtree.
2. **Use controlled style scoping to isolate component styles**:
   - Component styles should be scope-isolated through an explicit mechanism (such as CSS Modules, framework SFC `<style scoped>`, or a uniform component class-name prefix); avoid rewriting global bare elements without constraint (such as `button {}`, `a {}`, `ul {}`) in local business styles in a way that affects other modules.
   - Cascade layers and specificity are governed by `FE-CSS-008`: `@layer` only orders the cascade and does not narrow a selector's matching scope, so it cannot replace scoping.

**Before reuse, check semantics and states.** A danger button and a validation error may happen to share the same color. First reuse the component's existing destructive-action variant and avoid coloring it with the error-text color. If a variant is missing, complete the default, hover, disabled, and focus appearances at the component boundary, then check the dark theme.

## Rationale and typical failure consequences

- **Scope leakage pollutes globally**: rewriting global bare elements (such as `button {}`) without constraint in local business styles deforms buttons and links in other modules together, with no traceable source;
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

/* Focus styling only when the card is itself a link; do not add tabindex to a plain container to fake it */
a.rule-card:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
```

## Negative example

```css
/* Violation 1: component styles hard-code scattered color values; a dark theme can only be fixed file by file */
.rule-card {
  background-color: #ffffff;
  color: #1f2328;
  border: 1px solid #d0d7de;
}

/* Violation 2: local business styles directly override a global bare tag, polluting unrelated page components */
button {
  padding: 12px;
  border-radius: 4px;
}
```

## Exceptions and non-applicability

- Basic typography article areas (such as a `.prose` container rendering Markdown body text) may scope direct-child typography tags under a controlled parent class (such as `.prose h3`, `.prose pre`), but should not write multi-level chained deep nesting (deep-selector governance is covered by `FE-CSS-008`).
- Global base styles (reset, typography baseline) may live in a clearly named global layer maintained uniformly; that is not scope leakage. Business component styles must not use it to rewrite bare elements.

## Verification and coverage boundaries

Place the button on an ordinary page and in a dialog, and switch themes in each. If the focus ring coincides with the background in one place, the reuse has missed a state. Corner-radius size by itself does not constitute an accessibility conclusion.

- **Manual review only (`manual-only`)**: a general linter cannot judge whether token naming has genuine semantic layering or whether scope boundaries are clear; manual review is required.
- **Verification recommendation**: in code review, focus on checking the scope boundaries of new style files and the consistency of custom-property references, and measure component style behavior in different themes/high-contrast modes.
