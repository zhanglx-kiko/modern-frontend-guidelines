## Requirements

1. **Structure the experience view around Core Web Vitals**:
   - **Loading experience (LCP, Largest Contentful Paint)**: focus on the render completion time of the largest visible content element in the viewport (official good threshold `<= 2.5s`);
   - **Interaction response (INP, Interaction to Next Paint)**: focus on the latency from click, tap, and key-press interactions across the user's whole page stay to completion of the next visual paint, taking a near-worst value (with many interactions, roughly one worst value is ignored per 50 interactions rather than simply taking the maximum; official good threshold `<= 200ms`; **`INP` has formally replaced the historical `FID` metric**, and `FID`, which measures only the first input, is no longer the primary interaction-response metric);
   - **Visual stability (CLS, Cumulative Layout Shift)**: take the session window with the highest unexpected layout shift score. Adjacent shifts are less than 1 second apart, and the window is at most 5 seconds long (official good threshold `<= 0.1`).
2. **Strictly distinguish field data (RUM) from lab measurements (Lab)**:
   - **Real-user field data (Field Data / RUM)** is collected from real users' devices, networks, and complete interaction paths, assessed separately for mobile and desktop at the 75th percentile (`p75`); it is the ground truth for real-world experience;
   - **Lab measurements (Lab Data, such as Lighthouse and Chrome DevTools Performance throttling simulation)** run in a fixed controlled environment and suit reproducing and profiling bottlenecks during development and regression, but limited simulated-script coverage means they cannot fully reflect `INP` under real multi-step interaction or real users' long-tail network performance;
   - Never equate one Lighthouse high score on a development machine with online user experience meeting the bar.
3. **Optimize rendering and resource loading by quantified bottleneck first**:
   - **Optimize LCP**: ensure core above-the-fold images and key styles can be discovered as early as possible, **do not add `loading="lazy"` to the LCP image**, use `fetchpriority="high"` when measurement shows the LCP image is discovered late or its priority is underestimated (the same criterion as `FE-PERF-004`), and trim render-blocking scripts;
   - **Optimize CLS**: explicitly declare `width` / `height` or CSS `aspect-ratio` for images, videos, chart placeholder containers, and asynchronously loaded cards, avoiding async content suddenly inserting above existing text with no reserved space;
   - **Optimize INP**: break down synchronous long tasks in interaction callbacks, reduce synchronous forced reflow (layout thrashing) and large-area ineffective re-rendering triggered by a single input, and let key visual feedback enter the next frame's paint as early as possible.

## Rationale and typical failure consequences

Blind "micro-optimization" divorced from measurement (for example, hand-writing a clear, readable loop as obscure bit operations) usually does nothing for real users' perceived experience while raising maintenance cost; ignoring real loading and main-thread bottlenecks, on the other hand, makes pages perform poorly on real mobile devices and weak networks:

- Casually adding `loading="lazy"` to a hero image without `width`/`height` makes the browser delay the image request (raising `LCP`), and once the image downloads it shoves the body text down hard (causing severe `CLS` and accidental taps);
- Synchronously executing complex sorting and DOM rebuilding over tens of thousands of records in a search-box input or filter-button click callback blocks the main thread for hundreds of milliseconds, so users feel clicks do not respond (`INP` deteriorates markedly);
- Running local Lighthouse once on a high-end desktop development machine, seeing a high score, and declaring "performance is perfect", while real mid-to-low-end mobile users still experience jank after launch.

## Positive example

```html
<!-- Above-the-fold core LCP image: declare width/height explicitly to prevent CLS, avoid loading="lazy", and raise loading priority -->
<img
  src="/assets/handbook-hero.webp"
  alt="现代前端工程架构总览图"
  width="1200"
  height="630"
  fetchpriority="high"
/>

<!-- Below-the-fold image: keep explicit dimensions to reserve space, and use native lazy loading to save above-the-fold bandwidth -->
<img
  src="/assets/workflow-diagram.webp"
  alt="质量门禁工作流示意图"
  width="960"
  height="540"
  loading="lazy"
  decoding="async"
/>
```

The alternative text describes an overview of modern front-end architecture and a diagram of the verification workflow.

```ts
/**
 * Break up non-urgent bulk work after filtering a large list: let the current interaction state paint on the next frame first, and reduce how much long main-thread tasks hurt INP.
 */
export function scheduleDeferredWork<T>(
  items: readonly T[],
  processItem: (item: T) => void,
  signal: AbortSignal,
  budgetMs = 8,
  onError: (error: unknown) => void = () => {}
): void {
  let index = 0;

  const runChunk = (): void => {
    if (signal.aborted) return;
    try {
      // Slice by time budget, not item count: even a slow item overshoots the
      // budget by at most that one item, unlike a large batchSize forming a long task.
      const deadline = performance.now() + budgetMs;
      while (index < items.length && performance.now() < deadline) {
        const current = items[index];
        index += 1;
        if (current !== undefined) {
          processItem(current);
        }
      }
    } catch (error) {
      onError(error); // a throwing item must surface via onError and stop later slices, not vanish silently or become an unhandled error
      return;
    }
    if (index < items.length && !signal.aborted) {
      globalThis.setTimeout(runChunk, 0);
    }
  };

  if (document.hidden) {
    // rAF may not fire for a long time on a hidden page; waiting for it would
    // stall indefinitely, so slice on timers instead.
    globalThis.setTimeout(runChunk, 0);
    return;
  }
  // Double rAF: a single rAF callback runs before paint, so running the first
  // batch there would delay that very frame. By the second frame callback the
  // previous state has painted; start slicing then (or yield via
  // scheduler.yield/setTimeout, see FE-PERF-006).
  globalThis.requestAnimationFrame(() => {
    globalThis.requestAnimationFrame(() => {
      if (!signal.aborted) {
        runChunk();
      }
    });
  });
}
```

## Negative example

```html
<!-- Violation: the above-the-fold hero image wrongly gets loading="lazy", delaying LCP, and missing dimension attributes cause severe CLS jumps after loading -->
<img src="/assets/handbook-hero.webp" alt="现代前端工程架构总览图" loading="lazy" />
```

The image description reads “Overview of modern front-end architecture.”

```ts
// Violation: costly layout work and heavy computation run synchronously in a click handler, blocking the main thread and visibly stalling the next frame's paint (worse INP)
export function handleUnsafeFilterClick(rows: readonly HTMLElement[], keyword: string): number {
  let visibleCount = 0;
  for (const row of rows) {
    const matched = row.textContent?.includes(keyword) ?? false;
    row.style.display = matched ? 'block' : 'none';
    // Reading layout geometry synchronously right after writing repeatedly triggers forced synchronous reflow inside the loop
    if (row.getBoundingClientRect().height > 0) {
      visibleCount += 1;
    }
  }
  return visibleCount;
}
```

## Exceptions and non-applicability

- This is a reference-level rule and **must not be configured by default as a mandatory blocking CI threshold for all projects**.
- Internal tools targeting fixed high-performance intranet devices, local document previews, or projects without public user traffic need not forcibly introduce a complex third-party RUM platform; use the browser DevTools Performance panel as needed to locate specific slow paths.
- Heavy interactive canvas, real-time audio/video, or 3D visualization pages should assess experience with frame rate, memory peaks, and main-thread task distribution, rather than mechanically applying document-page `LCP`/`CLS` thresholds.

## Verification and coverage boundaries

- **Manual evaluation and performance profiling only (`manual-only`)**: static checks cannot substitute for real rendering measurement.
- **Verification criteria requirements**: when publishing performance conclusions, clearly distinguish lab configuration (device, CPU/network throttling, cold/hot cache) from real-user field data (sampling criteria, `p75` period, and browser coverage), and do not promote a development-machine score as an online commitment.
