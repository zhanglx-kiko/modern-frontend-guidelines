## Requirements

First list the pages, storage, and network the script can read, and verify whether it can be changed to minimal-field events or a restricted frame. A third-party script loaded in the same page has the same privileges as first-party scripts: it can read the DOM and storage and send requests with the page origin, so "limiting privileges" cannot be achieved by agreement; it requires isolation — prefer minimal-field event forwarding, next a cross-origin `iframe sandbox` (grant `allow-scripts` alone when the script truly needs to run, but never together with `allow-same-origin`: same-origin content holding both can remove its own sandbox). Permissions Policy can only supplement an iframe embedding by narrowing powerful features (camera, geolocation); it cannot narrow a same-page third-party script's ability to read the DOM and storage or send requests, so never treat it as isolation for same-page scripts. When a same-page script is truly needed, review it to the same standard as same-origin code. Load lazily per the authorization policy, and stop collection and forwarding on refusal or withdrawal. Make clear the source of downstream scripts actually executed.

After authorization is withdrawn, an already-loaded script cannot truly be unloaded: stop collection, clear queues and listeners, delete/disable via the vendor API, and when you cannot confirm it has fully stopped, require a page refresh before counting withdrawal as effective, recording the residual handling. CSP `script-src` (including nonce/strict-dynamic) and Trusted Types serve as defense in depth, limiting executable sources and dangerous sinks.

For external resources whose content can be pinned, evaluate version pinning and SRI, and check CORS for cross-origin resources at the same time. Frequently changing services cannot maintain security through one stale digest; check change notification, source policy, isolation, and disabling methods. Refusal to load an optional script must not block the main flow.

## Rationale and typical failure consequences

Passing the order object as-is to an analytics service sends later-added fields out with it. Even if the page removes the entry point, already-registered listeners may keep collecting.

## Positive example

```js
function recordCheckout(consent, track, itemCount) {
  // Consent must carry an expiry: consent that was never granted, was withdrawn, lacks
  // expiresAt, or has expired must not be sent. Note that with expiresAt missing,
  // undefined <= Date.now() is false, so an expiry comparison alone would let
  // consent with no expiry through.
  if (
    consent?.granted !== true ||
    !Number.isFinite(consent.expiresAt) ||
    consent.expiresAt <= Date.now()
  )
    return;
  if (!Number.isSafeInteger(itemCount) || itemCount < 1) return;
  track('checkout', { size: itemCount > 5 ? 'large' : 'small' });
}
```

## Negative example

```js
function recordCheckout(track, order) {
  track('checkout', { ...order, url: location.href });
}
```

## Exceptions and non-applicability

When an essential service such as payments is unavailable, explicitly block the steps depending on it and keep a recovery entry. Collect approved fields only on pages and at times the policy allows.

## Verification and coverage boundaries

In a test environment, refuse script loading, withdraw authorization, and repeatedly enter and leave the page, checking requests, queues, listeners, and the main flow. After adding an order field, re-check the actual outbound payload.

This repository integrates no third-party tracking service; actual authorization and network behavior need acceptance in the target application.
