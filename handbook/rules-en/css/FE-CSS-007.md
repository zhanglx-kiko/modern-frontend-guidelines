## Requirements

An ordinary form should prefer retaining document scrolling. When a short page needs to fill the viewport, a minimum height may be used, letting the page extend naturally as content grows. An edge-hugging action area should allow for the safe area, and when the host already handles it, avoid duplicate blank space.

`svh` corresponds to the smaller viewport, and `dvh` changes with the dynamic interface. Evaluate the former when stable layout is needed and the latter when following the toolbar is needed. Neither alone can prove usability after the soft keyboard appears.

## Rationale and typical failure consequences

After fixing `100vh` and disabling outer scrolling, the address bar, landscape orientation, or multi-line validation errors may all push the final input field and the submit button into an unreachable area.

## Positive example

```css
.editor {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}
.editor__actions {
  margin-top: auto;
  padding: 1rem;
  padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
}
```

## Negative example

```css
.editor {
  height: 100vh;
  overflow: hidden;
}
.editor__actions {
  position: fixed;
  bottom: 0;
}
```

## Exceptions and non-applicability

An embedded panel should usually obey the parent container's size. A fixed workspace may scroll independently, provided that input, error prompts, and the main operation can all be reached.

## Verification and coverage boundaries

In portrait and landscape respectively, focus the last item, bring up the keyboard and trigger a two-line error, then collapse the toolbar. Confirm that the error can be seen, the value changed, and the form submitted, and that there is no duplicate blank space at the bottom.

Simulating a narrow screen on the desktop cannot substitute for verification with a real device's soft keyboard, notch, and system gesture area; this repository does not cover these devices.
