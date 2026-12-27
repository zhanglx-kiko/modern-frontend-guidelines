## Requirements

Start from a performance recording on the target device to identify the largest content element. Let the browser discover the main above-the-fold image from the initial HTML, with dimensions and layout-matched candidate images. Do not add `loading="lazy"` to it. When measurement shows the LCP image is discovered late or its priority is underestimated, raise its priority with `fetchpriority="high"` (the same criterion as `FE-PERF-002`); do not give several images high priority at once to contend for bandwidth. When a CSS background image is the LCP, the browser discovers it later, so switch to an image element in the initial HTML, or use a preload with `imagesrcset`/`imagesizes` for early discovery. Off-screen images can load as they approach the viewport.

Check key-font discovery time, fallback font widths, and line wrapping on swap. Font preloads must get `crossorigin` right (font requests use CORS mode by default; missing it causes a duplicate download); `type` is optional but should be correct when present (browsers use it to skip unsupported formats, and a wrong value makes the preload get skipped). Use metric matching such as `font-display` and `size-adjust` to control swap jumps. Preload only key resources this page will use, with matching request parameters. Distinguish scripts by semantics: `defer` defers while preserving order, `async` does not preserve order, module scripts defer by default, and blocking scripts are reserved for what the initial viewport truly needs; defer unrelated analytics and below-the-fold scripts, and check the consent policy and initialization order at the same time.

## Rationale and typical failure consequences

If the main image is only assigned after script runs, its download queues behind the script. Giving the whole font set and every thumbnail the same high priority makes the main image contend for bandwidth.

## Positive example

```html
<img
  src="/cover-720.webp"
  srcset="/cover-720.webp 720w, /cover-1440.webp 1440w"
  sizes="(max-width: 720px) 100vw, 720px"
  width="720"
  height="480"
  alt="竹编提篮的内部分隔"
/>
<!-- Next, a below-the-fold detail image -->
<img loading="lazy" src="/handle.webp" width="360" height="240" alt="提手缝线" />
```

The image descriptions read “Dividers inside a woven bamboo basket” and “Handle stitching.”

## Negative example

```html
<!-- This cover has been measured as the largest content element in the initial viewport -->
<img loading="lazy" src="/cover-1440.webp" alt="竹编提篮的内部分隔" />
<link rel="preload" as="font" href="/unused-display.woff2" crossorigin />
```

The cover image describes the dividers inside a woven bamboo basket.

## Exceptions and non-applicability

A text-only initial viewport does not need an invented key image. Multilingual sites check glyph coverage against the actual character sets; when bandwidth is constrained, system fonts may take priority.

## Verification and coverage boundaries

For the same route, fix the viewport, pixel ratio, and throttling, and cold-start compare main-image discovery time, duplicate downloads, and LCP. Block the font and check the price, unit, and buy button, then restore the font and check layout shift.

This repository has not measured resource priorities or the real user distribution of downstream pages; review together with performance recordings.
