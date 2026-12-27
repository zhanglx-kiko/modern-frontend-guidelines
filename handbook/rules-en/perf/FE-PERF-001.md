## Requirements

1. **Use an explicit baseline and Web Baseline to guide feature selection**:
   - The project should record its target browser baseline in writing (for example, the Web Platform Baseline year it aligns with, or a specific engine version range);
   - By default, prefer Web platform features at the **Baseline Widely Available** stage; if the business needs to introduce **Newly Available** features or features not yet widespread in some engines, first check the target audience share and provide a controllable fallback plan.
2. **Use feature detection and progressive enhancement; avoid User-Agent sniffing**:
   - At the CSS layer, prefer consecutive different-value fallbacks of "basic fallback declaration first, enhancement declaration after" (see `FE-CSS-001`) or `@supports (...)` conditional rules to achieve progressive enhancement;
   - At the JavaScript/TypeScript layer, decide whether to enable a new API through runtime feature detection (such as `typeof AbortSignal?.timeout === 'function'` or `'IntersectionObserver' in window`); guessing engine capability by regex-parsing `navigator.userAgent` is strictly prohibited. Exceptions are limited to engine-bug avoidance with no detection means and purely statistical scenarios: the bug's engine/version range, why detection is impossible, and when the branch will be removed must be recorded; statistical use must not in turn decide feature availability.
3. **Never equate build syntax targets with runtime compatibility or real-device conclusions**:
   - The `target` in `tsconfig.json` and the `build.target` of Vite/esbuild/Babel by default only control syntax lowering; they **do not automatically fill in missing runtime Web APIs or CSS features**. Babel preset-env `useBuiltIns`/core-js, the Vite legacy plugin, and the like can indeed inject polyfills, but they must be explicitly configured and checked item by item for which APIs they cover; without configuration, do not assume anything has been filled in;
   - A successful bundle build only shows that the syntax meets the build tool target; claiming compatibility with all browser versions in the target list on that basis is strictly prohibited, and this must be strictly distinguished from the test scope actually completed on the corresponding engines.
4. **Avoid shipping heavy shims to all users for a very small number of old environments**:
   - When an enhancement feature can satisfy core functionality through lightweight degradation, prefer progressive enhancement over unconditionally bundling a large global polyfill, to avoid slowing initial-viewport parsing and execution in modern browsers.

## Rationale and typical failure consequences

The front-end ecosystem updates rapidly. Without an objective capability-assessment baseline, teams easily slide to two extremes: either blindly introducing the latest experimental APIs in source code, causing blank screens and errors for some users, or indiscriminately introducing large amounts of redundant polyfills to accommodate a vague notion of "old browsers", causing bundle bloat. At the same time, mistaking `build.target` for a compatibility guarantee is a frequent root cause of distorted delivery claims.

Common violation consequences include:

- Merely because `vite build` is configured with some `target` and compilation passes, calling a newer Web API directly without detection, causing `TypeError: ... is not a function` in older Safari or embedded WebViews that do not yet cover that API;
- Switching logic by judging browser name and version via `navigator.userAgent`, so the logic instantly breaks when browsers freeze the UA string or same-engine derivative browsers appear;
- Packaging a page only run in local Chromium as "compatible with all browsers", leading to cross-engine layout misalignment or interface incompatibility in production.

## Positive example

```css
/* CSS progressive enhancement: declare the widely supported fallback first, then the new unit, or wrap the enhanced layout in @supports */
.page-shell {
  min-height: 100vh;
  min-height: 100dvh;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
}

/* @supports only proves the container-type declaration parses; it is a proxy
   probe. Engines that support the property usually support @container too,
   but this does not prove the query condition itself can be evaluated.
   If a target engine supports only one of the two, test that version or probe
   in JS instead; without support, the .card-grid base layout above still works. */
@supports (container-type: inline-size) {
  .card-shell {
    container-type: inline-size;
  }
  @container (min-width: 30rem) {
    .card-shell .card-title {
      font-size: 1.25rem;
    }
  }
}
```

```ts
export interface TimeoutSignalHandle {
  signal: AbortSignal;
  cleanup: () => void;
}

/**
 * Runtime feature detection: prefer native AbortSignal.timeout, falling back gracefully to AbortController + setTimeout when unsupported.
 */
export function createTimeoutSignal(timeoutMs: number): TimeoutSignalHandle {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return {
      signal: AbortSignal.timeout(timeoutMs),
      cleanup: () => {}
    };
  }

  const controller = new AbortController();
  const timerId = globalThis.setTimeout(() => {
    controller.abort(new DOMException('Request timed out', 'TimeoutError'));
  }, timeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      globalThis.clearTimeout(timerId);
    }
  };
}
```

## Negative example

```ts
// Violation 1: guessing browser support for a Web API from the fragile User-Agent string
function isModernBrowserByUA(): boolean {
  return navigator.userAgent.includes('Chrome/12') || navigator.userAgent.includes('Safari/17');
}

// Violation 2: assuming a passing bundler build.target means target browsers have every runtime API, with no feature detection or fallback
export async function fetchWithUnsafeTimeout(url: string): Promise<Response> {
  if (!isModernBrowserByUA()) {
    throw new Error('请升级浏览器');
  }
  return fetch(url, { signal: AbortSignal.timeout(5000) });
}
```

请升级浏览器 means “Please update your browser.”

## Exceptions and non-applicability

- A project explicitly running on a single controlled client engine (such as an Electron/Tauri app bound to a fixed Chromium version, or an internal unified terminal) may use the locked engine's actual capability matrix directly as the assessment baseline, with no need to maintain extra fallbacks for external uncovered browsers.
- For purely visual micro-enhancements that do not affect information access or task completion (such as delicate rounded corners or scrollbar appearance), natural degradation and ignoring in unsupported browsers is allowed, with no need for extra script simulation.

## Verification and coverage boundaries

- **Manual review and target-environment testing only (`manual-only`)**: this repository has no browser-compatibility scanning plugin configured, and bundle build tools do not substitute for cross-engine runtime checks.
- **Acceptance criteria**: during code review, check the project browser baseline document and the feature-detection and fallback paths, and in the delivery report truthfully distinguish "build syntax targets" from "browser engines and versions actually verified" (see `FE-ENG-002` and `FE-AGT-001`).
