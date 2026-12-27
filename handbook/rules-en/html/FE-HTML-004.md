## Requirements

When an image carries information or an independent action, its alternative content must convey equivalent information or the action's purpose. Inside a link that already has a complete visible name, a purely decorative image uses `alt=""`. When the image is the only entry point, give the link's purpose. A chart provides the conclusion and the underlying data in a form people can get at; do not pile up every coordinate. Put the conclusion in the alt and the data in the figcaption, and do not write the same sentence twice, or a screen reader will read it twice in a row.

Provide alternatives according to media type and target level. A pre-recorded synchronized video containing essential speech needs synchronized captions (1.2.2), including non-speech information that affects understanding; live synchronized media needs real-time captions under 1.2.4 (AA). Steps conveyed only visually get a supplementary description, and when a pre-recorded video's visuals carry information the audio track does not, add audio description or an equivalent media alternative under 1.2.5 (AA), such as a text version covering the on-screen steps; captions alone do not cover that. Pure audio gets equivalent text.

## Rationale and typical failure consequences

Calling a download icon a "blue arrow" does not explain what happens on activation. Writing only "image" for a trend chart means that even if readers know there is a chart here, they cannot tell which month was anomalous.

## Positive example

```html
<a href="/report/7"> <img src="/icons/report.svg" alt="" />View the July report </a>
<figure>
  <img src="/charts/q3.svg" alt="Refunds peaked in July, then fell month by month from August" />
  <figcaption>Q3 refund counts: 12 in July, 8 in August, 3 in September.</figcaption>
</figure>
<video controls src="/training.mp4">
  <track kind="captions" src="/training.zh.vtt" srclang="zh" label="Simplified Chinese" default />
</video>
<!-- The transcript includes the on-screen steps, supplying visual information captions alone cannot convey -->
<p><a href="/training-transcript">Training video transcript (including on-screen steps)</a></p>
```

## Negative example

```html
<a href="/report/7"><img src="/icons/report.svg" alt="" /></a>
<img src="/charts/q3.svg" alt="q3.svg" />
<!-- This clip is a walkthrough, but it has no synchronized captions -->
<video controls src="/training.mp4"></video>
```

## Exceptions and non-applicability

A decorative illustration does not need narration. If the media itself is an alternative to existing text and is clearly marked as such, check the specific exemption under the applicable success criterion; do not omit it merely because there is copy nearby.

## Verification and coverage boundaries

With images turned off, locate the report link and read each month's data. Play muted with captions on, then listen to the audio track only, and confirm that key operations and warnings remain understandable.

This repository contains no playable media or caption tracks; the example paths must be replaced with real assets, and checking attributes cannot prove that semantics or timing are correct.

- **Static-check slice (`static`, `partial`)**: a JSX `img` missing `alt` is blocked by a selector (`alt=""` for decorative images is allowed), with paired fixtures in `fixtures/lint/`; whether the `alt` text is right, video captions, and Vue template `img` cannot be checked and still need review.
