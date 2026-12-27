## Requirements

When an overlay is obscured, walk up the DOM to find the ancestors that create stacking contexts and compare precedence at the nearest common level. Then check scrolling and clipping ancestors, the actual containing block, and the overlay coordinates. Merely increasing a descendant's `z-index` does nothing when an ancestor stacking context loses, or when an ancestor clips.

An ordinary overlay may be mounted on a host within the same view but outside the clipping area. A selector inside a modal must still remain within the interactable and focusable range: mount it under `body` and the modal's inertness blocks it. There are two ways into the browser top layer and they mean different things: `popover` (`showPopover()`) is non-modal, with Esc and light-dismiss on outside click; `dialog.showModal()` is modal, making everything outside inert and trapping focus inside. Decide first whether you want modality, then check opening order, closing behavior, and focus restoration.

## Rationale and typical failure consequences

The table body and the toolbar are at levels 1 and 2 respectively. Even if a menu in the body is set to 9999, it is painted together with the body. Casually moving a menu inside a modal to under `body` may instead place it behind the modal.

## Positive example

```css
/* DOM: .report > .report__toolbar + .report__body + .report__overlay, three siblings.
   The overlay and toolbar sit outside the scroll area. Compute coordinates from the
   trigger and write them to top/left (or use anchor positioning); the inset below
   only illustrates the stacking relationship — it is not a position to ship as-is. */
.report__body {
  position: relative;
  z-index: 1;
  overflow: auto;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__overlay {
  position: absolute;
  z-index: 3;
  inset: 0 auto auto 0;
}
.report {
  position: relative;
}
```

## Negative example

```css
.report__body {
  position: relative;
  z-index: 1;
  overflow: hidden;
}
.report__toolbar {
  position: relative;
  z-index: 2;
}
.report__body .menu {
  position: absolute;
  z-index: 9999;
}
```

## Exceptions and non-applicability

A marker stacked only locally may remain in its original container. An annotation that needs to be clipped along with the scrolling content should state the conditions under which it follows the target's scrolling and disappears.

## Verification and coverage boundaries

Open the overlay on the first row and the last row, then scroll and zoom. The overlay should realign with the target or close as designed. Check whether visible items can be clicked and whether focus returns to the trigger after closing.

The example shows only the painting relationship. Anchor positioning, collision avoidance, and keyboard behavior require verification on an actual page.
