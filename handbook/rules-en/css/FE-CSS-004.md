## Requirements

For a group of operations that can wrap independently, consider Flex first. When rows need to share column widths, consider Grid. Use the width at which content starts to be squeezed to decide when to wrap or reduce the number of columns, and confirm that it remains usable after being placed into a narrow drawer.

Let shrinkable items shrink when necessary, and provide line-breaking opportunities for continuous text. When a file extension, an amount unit, or the tail digits of an order number determine the user's choice, preserve the distinction. When a summary needs to be elided, provide the full content reachable by keyboard and touch; do not rely on hover alone.

## Rationale and typical failure consequences

Two desktop columns each taking 50% plus the gap may already exceed the container in total. If the first 30 characters of two files are identical, truncating at the end of a single line leaves the user unable to distinguish the versions before deletion.

## Positive example

```css
.attachments {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 1rem;
}
.attachment,
.attachment__name {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.attachment__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.attachment__actions > button {
  max-inline-size: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
```

## Negative example

```css
.attachments {
  display: grid;
  grid-template-columns: 50% 50%;
  gap: 1rem;
  overflow: hidden;
}
.attachment__name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
} /* No way to view the full name */
```

## Exceptions and non-applicability

A simple document arranged sequentially top to bottom may use normal flow directly. A data table that needs two-dimensional relationships retains local scrolling per FE-CSS-002, avoiding forcible wrapping that destroys the correspondence.

## Verification and coverage boundaries

Place side by side two files that differ only in their tail digits, and switch to button translations of twice the length. Continuously shrink from a wide screen to 320 CSS pixels and confirm that the correct file can be distinguished and opened.

The width assertions in this repository's sample cannot prove that information on other pages is complete; manual checking is required.
