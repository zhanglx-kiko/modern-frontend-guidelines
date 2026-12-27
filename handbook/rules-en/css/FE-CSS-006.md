## Requirements

For the default, hover, keyboard-focus, pressed, and disabled states, check text, borders, and feedback separately. Drive a toggle button's selected state with a semantic attribute and provide a shape or text change at the same time. Constrain the disabled state through the control's own behavior; do not merely reduce opacity.

When the theme supports "follow the system", read the system preference only in that mode. Motion may be enhanced under `no-preference`; with animation turned off, state changes and focus movement should still work end to end. Check borders and the focus outline once more under `forced-colors` mode, and do not rely on background color alone to tell states apart, since that mode hands background colors over to the system palette.

## Rationale and typical failure consequences

An operation that appears only under `:hover` is hard to discover on a touch screen. If removing the overlay depends on `transitionend`, disabling animation may leave an invisible layer behind that still swallows clicks.

## Positive example

```css
.toggle {
  color: var(--color-text-primary, #1f2328);
  background: var(--color-surface, #ffffff);
  /* Pre-set a border the same width as the selected state; switching changes only style/color, avoiding layout shift */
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
  /* The disabled state distinguishes both text and background, not just border style or opacity */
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

## Negative example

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

## Exceptions and non-applicability

Text without interaction does not need to simulate a hover state. A professional view that must observe a motion trajectory may retain necessary motion, providing a way to pause or view step by step.

## Verification and coverage boundaries

In dark and light themes, first check the button with focus and the selected state together, then disable it and check where focus goes and whether the selected border is still there. After turning animation off, redo the flow using only the keyboard and check focus and the actual number of actions.

This repository has no automatic screenshot or screen-reader verification of a business theme state matrix; the actual controls need review.
