---
title: 'Rule Quick Reference (50 Rules)'
description: English quick-reference index of all 50 active rules across 20 chapters of Modern Frontend Guidelines (Lingxiao Edition).
---

<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# Rule Quick Reference (All 50 Active Rules)

Start with [scenarios and checklists](./scenarios) or [AI task prompts](./ai). Search by full ID (`FE-ASYNC-001`) or compact ID (`feasync001`).

> **Scope Note**: This page is an **English quick-reference index** generated directly from the authoritative Chinese rule sources in `handbook/rules/` (**v0.1.0**, unreleased baseline). It is **not** a word-for-word translation of the full manual. Click any rule ID in the summary table or jump to its exact English rule anchor below to open the full normative Chinese clause.

- **Active Rules**: **50** total (**38 Mandatory**, **9 Recommended**, **3 Reference**)
- **Chapters**: **20** chapters implemented (Ch01–Ch20) · **Sources**: **68** registered (**67** external + **1** internal `LX` policy)

| Rule ID | Level | Chapter | Domain | English Summary | Scope | Verification & Coverage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [`FE-GEN-001`](../guide/ch01#fe-gen-001) | Mandatory | Ch01 | `GEN` | Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining \|\| for intentional boolean or falsy fallbacks rather than banning \|\| mechanically. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2020+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-GEN-002`](../guide/ch01#fe-gen-002) | Recommended | Ch01 | `GEN` | Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax. | Hosts: browser/node/worker/universal · Phases: authoring/test · Lang: javascript/typescript/html/css | manual (Manual review only) |
| [`FE-HTML-001`](../guide/ch02#fe-html-001) | Mandatory | Ch02 | `HTML` | Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules. | Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard | browser + manual (Partial (with tests / review)) |
| [`FE-HTML-002`](../guide/ch02#fe-html-002) | Mandatory | Ch02 | `HTML` | Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons, and programmatically associate every form input with a clear &lt;label&gt; rather than relying on placeholder alone. | Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard | browser + manual (Partial (with tests / review)) |
| [`FE-CSS-001`](../guide/ch03#fe-css-001) | Mandatory | Ch03 | `CSS` | Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18. | Hosts: browser · Phases: authoring/build · Lang: css · Ver: CSS Cascading and Inheritance Level 5 | Stylelint `declaration-block-no-duplicate-properties` (Partial (with tests / review)) |
| [`FE-CSS-002`](../guide/ch03#fe-css-002) | Mandatory | Ch03 | `CSS` | Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling. | Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascading and Inheritance Level 5 | Stylelint `declaration-block-no-shorthand-property-overrides` (Partial (with tests / review)) |
| [`FE-CSS-003`](../guide/ch03#fe-css-003) | Recommended | Ch03 | `CSS` | Express theme and design tokens via semantic CSS custom properties (--\*), isolate component styles using scoped conventions or cascade layers, and avoid escalating specificity with !important or fragile deeply nested selectors. | Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Custom Properties Level 1 / CSS Cascade Level 5 | manual (Manual review only) |
| [`FE-JS-001`](../guide/ch04#fe-js-001) | Mandatory | Ch04 | `JS` | Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-unsafe-finally` (Partial (with tests / review)) |
| [`FE-JS-002`](../guide/ch04#fe-js-002) | Mandatory | Ch04 | `JS` | Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. Handle concurrent Promise failures explicitly. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `eqeqeq` (Partial (with tests / review)) |
| [`FE-TS-001`](../guide/ch05#fe-ts-001) | Mandatory | Ch05 | `TS` | Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false). | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict) | typescript-eslint `@typescript-eslint/no-floating-promises` (Partial (with tests / review)) |
| [`FE-TS-002`](../guide/ch05#fe-ts-002) | Mandatory | Ch05 | `TS` | Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict) | typescript-eslint `@typescript-eslint/no-explicit-any` (Partial (with tests / review)) |
| [`FE-CMP-001`](../guide/ch06#fe-cmp-001) | Mandatory | Ch06 | `CMP` | Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-CMP-002`](../guide/ch06#fe-cmp-002) | Recommended | Ch06 | `CMP` | Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript/html | manual (Manual review only) |
| [`FE-REACT-001`](../guide/ch07#fe-react-001) | Mandatory | Ch07 | `REACT` | Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-REACT-002`](../guide/ch07#fe-react-002) | Mandatory | Ch07 | `REACT` | Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise \| Context) which may be called inside conditionals and loops. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/rules-of-hooks` (Partial (with tests / review)) |
| [`FE-REACT-003`](../guide/ch07#fe-react-003) | Recommended | Ch07 | `REACT` | Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/exhaustive-deps` (Partial (with tests / review)) |
| [`FE-VUE-001`](../guide/ch08#fe-vue-001) | Mandatory | Ch08 | `VUE` | Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-vue `vue/no-side-effects-in-computed-properties`, eslint-plugin-vue `vue/no-mutating-props` (Partial (with tests / review)) |
| [`FE-VUE-002`](../guide/ch08#fe-vue-002) | Mandatory | Ch08 | `VUE` | Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | unit + browser + manual (Partial (with tests / review)) |
| [`FE-ANG-001`](../guide/ch09#fe-ang-001) | Mandatory | Ch09 | `ANG` | Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0) | manual (Manual review only) |
| [`FE-ANG-002`](../guide/ch09#fe-ang-002) | Mandatory | Ch09 | `ANG` | Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately, enable strictTemplates and check the Angular 22 Node and TypeScript baseline. | Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0) | type + browser + manual (Partial (with tests / review)) |
| [`FE-SVELTE-001`](../guide/ch10#fe-svelte-001) | Mandatory | Ch10 | `SVELTE` | Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component. | Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SVELTE-002`](../guide/ch10#fe-svelte-002) | Mandatory | Ch10 | `SVELTE` | Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-001`](../guide/ch11#fe-ssr-001) | Mandatory | Ch11 | `SSR` | Never store per-request or per-user mutable state in shared server module globals, and keep initial SSR HTML deterministic so client hydration matches without mismatch warnings or cross-user data leaks. | Hosts: browser/node/worker/universal · Phases: ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-002`](../guide/ch11#fe-ssr-002) | Mandatory | Ch11 | `SSR` | In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router. | Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-003`](../guide/ch11#fe-ssr-003) | Mandatory | Ch11 | `SSR` | Fetch initial SSR data in Nuxt 4 universal page setup via useFetch or useAsyncData with deterministic keys to reuse serialized payloads across hydration, while reserving raw $fetch for client user events and server-only routes. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-004`](../guide/ch11#fe-ssr-004) | Mandatory | Ch11 | `SSR` | Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions, use valid relative or configured #lib imports (since $lib is removed), and share reactive tree state via Svelte Context without stale initial-prop capture. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | type + browser + manual (Partial (with tests / review)) |
| [`FE-API-001`](../guide/ch12#fe-api-001) | Mandatory | Ch12 | `API` | Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status contracts, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes. | Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | type + unit + browser + manual (Partial (with tests / review)) |
| [`FE-API-002`](../guide/ch12#fe-api-002) | Mandatory | Ch12 | `API` | Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry. | Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 | unit + browser + manual (Partial (with tests / review)) |
| [`FE-ASYNC-001`](../guide/ch12#fe-async-001) | Mandatory | Ch12 | `ASYNC` | In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state. | Hosts: browser/universal · Phases: client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ | unit + browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-001`](../guide/ch13#fe-a11y-001) | Mandatory | Ch13 | `A11Y` | Prefer native controls, preserve keyboard activation and logical Tab order, and keep focus visible and free of keyboard traps under WCAG 2.2. Follow the APG modal dialog pattern by wrapping Tab and Shift+Tab within the dialog and allowing Escape to close it. Restore focus to the trigger or a logical next target if it disappears. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/typescript/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-002`](../guide/ch13#fe-a11y-002) | Mandatory | Ch13 | `A11Y` | Expose result counts, loading states, empty-result feedback, and request failures via appropriate ARIA status/alert semantics without stealing focus or causing noisy duplicate announcements. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-003`](../guide/ch13#fe-a11y-003) | Recommended | Ch13 | `A11Y` | Design vertical-scrolling core pages to reflow cleanly down to 320 CSS pixels without horizontal overflow or lost functionality per WCAG 2.2 SC 1.4.10, and gracefully tone down non-essential animations when prefers-reduced-motion is active. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-UX-001`](../guide/ch13#fe-ux-001) | Recommended | Ch13 | `UX` | Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery. | Hosts: browser · Phases: client-runtime/test · Lang: typescript/javascript/html/css | unit + browser + manual (Partial (with tests / review)) |
| [`FE-UX-002`](../guide/ch13#fe-ux-002) | Mandatory | Ch13 | `UX` | Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript/css | manual (Manual review only) |
| [`FE-PERF-001`](../guide/ch14#fe-perf-001) | Recommended | Ch14 | `PERF` | Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility. | Hosts: browser · Phases: authoring/build/client-runtime/delivery · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-002`](../guide/ch14#fe-perf-002) | Reference | Ch14 | `PERF` | Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing. | Hosts: browser · Phases: authoring/build/ssr/client-runtime/delivery · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-003`](../guide/ch14#fe-perf-003) | Mandatory | Ch14 | `PERF` | Require every global or cross-node event listener, timer, Web Observer, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ | manual (Manual review only) |
| [`FE-SEC-001`](../guide/ch15#fe-sec-001) | Mandatory | Ch15 | `SEC` | Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML. | Hosts: browser/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: html/javascript/typescript | manual (Manual review only) |
| [`FE-SEC-002`](../guide/ch15#fe-sec-002) | Mandatory | Ch15 | `SEC` | Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data, keep private secrets strictly server-side, protect external target="_blank" links with rel="noopener noreferrer", and redact Authorization/Cookie credentials from client logs. | Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime/delivery · Lang: typescript/javascript/html | manual (Manual review only) |
| [`FE-ENG-001`](../guide/ch16#fe-eng-001) | Mandatory | Ch16 | `ENG` | Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, and forbid --force or --legacy-peer-deps to mask incompatibilities. | Hosts: node/universal · Phases: build/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-ENG-002`](../guide/ch16#fe-eng-002) | Recommended | Ch16 | `ENG` | Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, keep server secrets out of public client build env vars, and evaluate necessity, license, and maintenance health before adding dependencies. | Hosts: browser/node/universal · Phases: authoring/build/delivery · Lang: typescript/javascript/css/any | manual (Manual review only) |
| [`FE-ARCH-001`](../guide/ch17#fe-arch-001) | Recommended | Ch17 | `ARCH` | Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles. | Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-ARCH-002`](../guide/ch17#fe-arch-002) | Reference | Ch17 | `ARCH` | Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites. | Hosts: node/universal · Phases: authoring/build/delivery · Lang: any | manual (Manual review only) |
| [`FE-TEST-001`](../guide/ch18#fe-test-001) | Reference | Ch18 | `TEST` | Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception. | Hosts: node/browser/universal · Phases: test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | unit + manual (Partial (with tests / review)) |
| [`FE-TEST-002`](../guide/ch18#fe-test-002) | Mandatory | Ch18 | `TEST` | Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers. | Hosts: browser/node/universal · Phases: test/delivery · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | unit + browser + manual (Partial (with tests / review)) |
| [`FE-AGT-001`](../guide/ch19#fe-agt-001) | Mandatory | Ch19 | `AGT` | Require AI coding agents to report build, formatting, static analysis, typecheck, unit tests, and real interactive checks separately, forbid using screenshots or mocks as proof of unverified runtime/external behavior, and explicitly disclose failed, unexecuted, and not-applicable items. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage. | Hosts: universal · Phases: delivery/test · Lang: any | manual (Manual review only) |
| [`FE-AGT-002`](../guide/ch19#fe-agt-002) | Mandatory | Ch19 | `AGT` | Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems. Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards. | Hosts: universal · Phases: authoring/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-003`](../guide/ch19#fe-agt-003) | Mandatory | Ch19 | `AGT` | Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves. | Hosts: browser · Phases: authoring/client-runtime/delivery · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-GATE-001`](../guide/ch20#fe-gate-001) | Mandatory | Ch20 | `GATE` | Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement. | Hosts: node/universal · Phases: build/test/delivery · Lang: any | unit + manual (Partial (with tests / review)) |
| [`FE-GATE-002`](../guide/ch20#fe-gate-002) | Mandatory | Ch20 | `GATE` | Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing. | Hosts: node/universal · Phases: build/test/delivery · Lang: javascript/typescript/css/any | unit + manual (Partial (with tests / review)) |

## Per-Rule Quick Entries

### FE-GEN-001 — Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values {#fe-gen-001}

- **ID**: `FE-GEN-001` (`fegen001`) · **Level**: Mandatory · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Summary**: Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2020+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: nullish coalescing · logical or · falsy fallback · default value · zero value bug
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-001 →](../guide/ch01#fe-gen-001)

### FE-GEN-002 — Maintain semantic naming, named constants, shallow branching, and intent-focused comments {#fe-gen-002}

- **ID**: `FE-GEN-002` (`fegen002`) · **Level**: Recommended · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Summary**: Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/test · Lang: javascript/typescript/html/css
- **Verification**: manual (Manual review only)
- **Keywords**: semantic naming · magic constants · guard clause · nesting depth · intent comments · maintainability
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-002 →](../guide/ch01#fe-gen-002)

### FE-HTML-001 — Explicitly declare the type attribute on buttons inside ordinary business forms {#fe-html-001}

- **ID**: `FE-HTML-001` (`fehtml001`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Summary**: Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.
- **Scope**: Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: button type · form submit · accidental submission · auto state · html button
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-001 →](../guide/ch02#fe-html-001)

### FE-HTML-002 — Prefer native semantic interactive elements and associate every form control with an explicit label {#fe-html-002}

- **ID**: `FE-HTML-002` (`fehtml002`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Summary**: Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons, and programmatically associate every form input with a clear &lt;label&gt; rather than relying on placeholder alone.
- **Scope**: Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: semantic html · native button · form label · div button antipattern · accessible name · placeholder
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-002 →](../guide/ch02#fe-html-002)

### FE-CSS-001 — Disallow meaningless duplicate ordinary property declarations in CSS blocks {#fe-css-001}

- **ID**: `FE-CSS-001` (`fecss001`) · **Level**: Mandatory · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Summary**: Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.
- **Scope**: Hosts: browser · Phases: authoring/build · Lang: css · Ver: CSS Cascading and Inheritance Level 5
- **Verification**: Stylelint `declaration-block-no-duplicate-properties` (Partial (with tests / review))
- **Keywords**: duplicate properties · css fallback · stylelint · cascade · declaration block
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-001 →](../guide/ch03#fe-css-001)

### FE-CSS-002 — Disallow shorthand properties overriding longhand properties in the same block and ensure 320px responsive reflow {#fe-css-002}

- **ID**: `FE-CSS-002` (`fecss002`) · **Level**: Mandatory · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Summary**: Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block, and design fluid Flex/Grid layouts with overflow guards that reflow cleanly at 320 CSS pixels without horizontal page scrolling.
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascading and Inheritance Level 5
- **Verification**: Stylelint `declaration-block-no-shorthand-property-overrides` (Partial (with tests / review))
- **Keywords**: shorthand override · responsive reflow · 320px viewport · horizontal overflow · css grid flexbox · wcag reflow
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-002 →](../guide/ch03#fe-css-002)

### FE-CSS-003 — Use semantic CSS custom properties and controlled style scoping; avoid !important abuse and deeply nested selectors {#fe-css-003}

- **ID**: `FE-CSS-003` (`fecss003`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Summary**: Express theme and design tokens via semantic CSS custom properties (--\*), isolate component styles using scoped conventions or cascade layers, and avoid escalating specificity with !important or fragile deeply nested selectors.
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Custom Properties Level 1 / CSS Cascade Level 5
- **Verification**: manual (Manual review only)
- **Keywords**: css custom properties · design tokens · style scoping · css specificity · important abuse · cascade layers
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-003 →](../guide/ch03#fe-css-003)

### FE-JS-001 — Prevent control flow statements inside finally blocks from overriding try/catch outcomes {#fe-js-001}

- **ID**: `FE-JS-001` (`fejs001`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Summary**: Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-unsafe-finally` (Partial (with tests / review))
- **Keywords**: unsafe finally · control flow · swallowed exception · no-unsafe-finally · completion record · try finally
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-001 →](../guide/ch04#fe-js-001)

### FE-JS-002 — Use strict equality by default and handle Promise concurrency and rejections without silent swallowing {#fe-js-002}

- **ID**: `FE-JS-002` (`fejs002`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Summary**: Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. Handle concurrent Promise failures explicitly.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `eqeqeq` (Partial (with tests / review))
- **Keywords**: strict equality · eqeqeq smart · type coercion · promise concurrency · promise allSettled · swallowed error
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-002 →](../guide/ch04#fe-js-002)

### FE-TS-001 — Explicitly handle Promise resolutions and rejections with type-aware linting {#fe-ts-001}

- **ID**: `FE-TS-001` (`fets001`) · **Level**: Mandatory · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Summary**: Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict)
- **Verification**: typescript-eslint `@typescript-eslint/no-floating-promises` (Partial (with tests / review))
- **Keywords**: floating promises · unhandled rejection · no-floating-promises · ignoreVoid · typescript-eslint
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-001 →](../guide/ch05#fe-ts-001)

### FE-TS-002 — Narrow unknown external data with discriminated unions and disallow explicit any escape hatches {#fe-ts-002}

- **ID**: `FE-TS-002` (`fets002`) · **Level**: Mandatory · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Summary**: Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict)
- **Verification**: typescript-eslint `@typescript-eslint/no-explicit-any` (Partial (with tests / review))
- **Keywords**: unknown type · no-explicit-any · type narrowing · discriminated union · exhaustiveness check · type predicate
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-002 →](../guide/ch05#fe-ts-002)

### FE-CMP-001 — Maintain a single source of truth by deriving computable data instead of storing redundant state copies {#fe-cmp-001}

- **ID**: `FE-CMP-001` (`fecmp001`) · **Level**: Mandatory · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Summary**: Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: single source of truth · derived state · redundant state · state drift · computed state · minimal state
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-001 →](../guide/ch06#fe-cmp-001)

### FE-CMP-002 — Keep components focused with unidirectional data flow contracts and reuse existing base components {#fe-cmp-002}

- **ID**: `FE-CMP-002` (`fecmp002`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Summary**: Design components around a single clear responsibility with explicit unidirectional input/output contracts, never mutate parent-owned props in place, and reuse existing base UI components before introducing parallel wrappers.
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript/html
- **Verification**: manual (Manual review only)
- **Keywords**: single responsibility · unidirectional data flow · component contract · immutable props · component reuse · avoid parallel wrappers
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-002 →](../guide/ch06#fe-cmp-002)

### FE-REACT-001 — Keep React components and custom Hooks pure during rendering {#fe-react-001}

- **ID**: `FE-REACT-001` (`fereact001`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Summary**: Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: react render purity · idempotent render · immutable props · immutable state · side effects in render · local mutation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-001 →](../guide/ch07#fe-react-001)

### FE-REACT-002 — Follow the Rules of Hooks and distinguish the React 19 use() conditional exception {#fe-react-002}

- **ID**: `FE-REACT-002` (`fereact002`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Summary**: Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/rules-of-hooks` (Partial (with tests / review))
- **Keywords**: rules of hooks · top-level hooks · react 19 use api · conditional use exception · custom hooks · suspense boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-002 →](../guide/ch07#fe-react-002)

### FE-REACT-003 — Use useEffect only to synchronize with external systems with exhaustive dependencies and cleanup {#fe-react-003}

- **ID**: `FE-REACT-003` (`fereact003`) · **Level**: Recommended · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Summary**: Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record, declare all reactive dependencies and clean up pending work.
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/exhaustive-deps` (Partial (with tests / review))
- **Keywords**: useEffect · external system sync · exhaustive deps · effect cleanup · derived state · abort controller
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-003 →](../guide/ch07#fe-react-003)

### FE-VUE-001 — Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits {#fe-vue-001}

- **ID**: `FE-VUE-001` (`fevue001`) · **Level**: Mandatory · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Summary**: Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-vue `vue/no-side-effects-in-computed-properties`, eslint-plugin-vue `vue/no-mutating-props` (Partial (with tests / review))
- **Keywords**: vue computed purity · no mutating props · unidirectional data flow · defineEmits · defineModel · side-effect free getter
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-001 →](../guide/ch08#fe-vue-001)

### FE-VUE-002 — Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect {#fe-vue-002}

- **ID**: `FE-VUE-002` (`fevue002`) · **Level**: Mandatory · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Summary**: Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: vue watcher cleanup · onWatcherCleanup · onCleanup · synchronous cleanup registration · abort stale request · watchEffect teardown
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-002 →](../guide/ch08#fe-vue-002)

### FE-ANG-001 — Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect() {#fe-ang-001}

- **ID**: `FE-ANG-001` (`feang001`) · **Level**: Mandatory · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Summary**: Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)
- **Verification**: manual (Manual review only)
- **Keywords**: angular signals · computed signal · effect side effects · cascading signal writes · linkedSignal · asReadonly
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-001 →](../guide/ch09#fe-ang-001)

### FE-ANG-002 — Manage teardown with Dependency Injection and DestroyRef and enable strict template type checking {#fe-ang-002}

- **ID**: `FE-ANG-002` (`feang002`) · **Level**: Mandatory · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Summary**: Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately, enable strictTemplates and check the Angular 22 Node and TypeScript baseline.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)
- **Verification**: type + browser + manual (Partial (with tests / review))
- **Keywords**: DestroyRef · takeUntilDestroyed · injection context · strictTemplates · angular 22 compatibility · subscription teardown
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-002 →](../guide/ch09#fe-ang-002)

### FE-SVELTE-001 — Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax {#fe-svelte-001}

- **ID**: `FE-SVELTE-001` (`fesvelte001`) · **Level**: Mandatory · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Summary**: Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: svelte 5 runes · $state · $derived · legacy reactive statements · runes mode boundary · pure derivation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-001 →](../guide/ch10#fe-svelte-001)

### FE-SVELTE-002 — Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state {#fe-svelte-002}

- **ID**: `FE-SVELTE-002` (`fesvelte002`) · **Level**: Mandatory · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Summary**: Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: svelte $effect · effect teardown · no derived state in effect · synchronous dependency tracking · external side effects · abort controller
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-002 →](../guide/ch10#fe-svelte-002)

### FE-SSR-001 — Isolate per-request server state from module globals and guarantee deterministic SSR hydration output {#fe-ssr-001}

- **ID**: `FE-SSR-001` (`fessr001`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Summary**: Never store per-request or per-user mutable state in shared server module globals, and keep initial SSR HTML deterministic so client hydration matches without mismatch warnings or cross-user data leaks.
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: ssr request isolation · server module global state · hydration mismatch · deterministic rendering · cross-user data leak · universal rendering
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-001 →](../guide/ch11#fe-ssr-001)

### FE-SSR-002 — Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes {#fe-ssr-002}

- **ID**: `FE-SSR-002` (`fessr002`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Summary**: In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: nextjs app router · react server components · use client boundary · props serialization · server-only guard · pages router distinction
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-002 →](../guide/ch11#fe-ssr-002)

### FE-SSR-003 — Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads {#fe-ssr-003}

- **ID**: `FE-SSR-003` (`fessr003`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Summary**: Fetch initial SSR data in Nuxt 4 universal page setup via useFetch or useAsyncData with deterministic keys to reuse serialized payloads across hydration, while reserving raw $fetch for client user events and server-only routes.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: nuxt 4 data fetching · useFetch · useAsyncData · ssr payload reuse · double fetching · $fetch boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-003 →](../guide/ch11#fe-ssr-003)

### FE-SSR-004 — Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context {#fe-ssr-004}

- **ID**: `FE-SSR-004` (`fessr004`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Summary**: Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions, use valid relative or configured #lib imports (since $lib is removed), and share reactive tree state via Svelte Context without stale initial-prop capture.
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: type + browser + manual (Partial (with tests / review))
- **Keywords**: sveltekit state management · no shared server state · load function isolation · svelte context · setContext getContext · svelte 5 runes ssr
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-004 →](../guide/ch11#fe-ssr-004)

### FE-API-001 — Validate HTTP outcomes and runtime data contracts before consuming external responses {#fe-api-001}

- **ID**: `FE-API-001` (`feapi001`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Summary**: Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status contracts, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: type + unit + browser + manual (Partial (with tests / review))
- **Keywords**: data contract · runtime validation · fetch response · request construction · abort reason · body read error · type narrowing · invalid json · type assertion
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-001 →](../guide/ch12#fe-api-001)

### FE-API-002 — Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries {#fe-api-002}

- **ID**: `FE-API-002` (`feapi002`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Summary**: Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: duplicate submission guard · non-idempotent mutation · request timeout · body read timeout · no blind retry · idempotency key · outcome uncertain · abortsignal
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-002 →](../guide/ch12#fe-api-002)

### FE-ASYNC-001 — Prevent stale asynchronous responses from overwriting active view state {#fe-async-001}

- **ID**: `FE-ASYNC-001` (`feasync001`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `ASYNC`
- **Summary**: In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.
- **Scope**: Hosts: browser/universal · Phases: client-runtime/test · Lang: typescript/javascript · Ver: ES2022+
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: race condition · stale response · out-of-order async · abort controller · request sequence · loading state
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ASYNC-001 →](../guide/ch12#fe-async-001)

### FE-A11Y-001 — Ensure core interactions are keyboard operable with visible focus indicators {#fe-a11y-001}

- **ID**: `FE-A11Y-001` (`fea11y001`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Summary**: Prefer native controls, preserve keyboard activation and logical Tab order, and keep focus visible and free of keyboard traps under WCAG 2.2. Follow the APG modal dialog pattern by wrapping Tab and Shift+Tab within the dialog and allowing Escape to close it. Restore focus to the trigger or a logical next target if it disappears.
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/typescript/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: modal dialog · keyboard navigation · focus visible · focus management · accessibility · wcag 2.2 · keyboard trap · native controls
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-001 →](../guide/ch13#fe-a11y-001)

### FE-A11Y-002 — Ensure displayed important status messages are programmatically determinable by assistive technologies {#fe-a11y-002}

- **ID**: `FE-A11Y-002` (`fea11y002`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Summary**: Expose result counts, loading states, empty-result feedback, and request failures via appropriate ARIA status/alert semantics without stealing focus or causing noisy duplicate announcements.
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: status messages · assistive technology · aria-live · role status · role alert · wcag 4.1.3
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-002 →](../guide/ch13#fe-a11y-002)

### FE-A11Y-003 — Support reflow without two-dimensional scrolling at 320 CSS pixels and respect prefers-reduced-motion {#fe-a11y-003}

- **ID**: `FE-A11Y-003` (`fea11y003`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Summary**: Design vertical-scrolling core pages to reflow cleanly down to 320 CSS pixels without horizontal overflow or lost functionality per WCAG 2.2 SC 1.4.10, and gracefully tone down non-essential animations when prefers-reduced-motion is active.
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: reflow · 320px viewport · two-dimensional scrolling · prefers-reduced-motion · reduced motion · wcag 1.4.10 · responsive accessibility
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-003 →](../guide/ch13#fe-a11y-003)

### FE-UX-001 — Preserve essential context and provide a recovery entry on recoverable errors {#fe-ux-001}

- **ID**: `FE-UX-001` (`feux001`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Summary**: Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery.
- **Scope**: Hosts: browser · Phases: client-runtime/test · Lang: typescript/javascript/html/css
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: error recovery · preserve context · retry action · empty state · user experience
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-001 →](../guide/ch13#fe-ux-001)

### FE-UX-002 — Business form submissions must provide understandable validation, field-error association, in-flight feedback, and duplicate submission protection {#fe-ux-002}

- **ID**: `FE-UX-002` (`feux002`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Summary**: Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security.
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript/css
- **Verification**: manual (Manual review only)
- **Keywords**: form validation · error association · submitting state · duplicate submission guard · aria-describedby · aria-invalid · business form
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-002 →](../guide/ch13#fe-ux-002)

### FE-PERF-001 — Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines {#fe-perf-001}

- **ID**: `FE-PERF-001` (`feperf001`) · **Level**: Recommended · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Summary**: Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: web baseline · browser compatibility · progressive enhancement · feature detection · build target · widely available
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-001 →](../guide/ch14#fe-perf-001)

### FE-PERF-002 — Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks {#fe-perf-002}

- **ID**: `FE-PERF-002` (`feperf002`) · **Level**: Reference · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Summary**: Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.
- **Scope**: Hosts: browser · Phases: authoring/build/ssr/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: core web vitals · lcp · inp · cls · rum field data · lab measurement · lighthouse · performance
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-002 →](../guide/ch14#fe-perf-002)

### FE-PERF-003 — Symmetrically dispose event listeners, timers, observers, and in-flight requests on unmount or scope exit {#fe-perf-003}

- **ID**: `FE-PERF-003` (`feperf003`) · **Level**: Mandatory · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Summary**: Require every global or cross-node event listener, timer, Web Observer, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks.
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: memory leak · resource disposal · abortcontroller · event listener cleanup · timer cleanup · observer disconnect · zombie callback
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-003 →](../guide/ch14#fe-perf-003)

### FE-SEC-001 — Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks {#fe-sec-001}

- **ID**: `FE-SEC-001` (`fesec001`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Summary**: Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: html/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: xss prevention · plain text rendering · textcontent · innerhtml · dangerouslysetinnerhtml · html sanitization · allowlist
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-001 →](../guide/ch15#fe-sec-001)

### FE-SEC-002 — Never embed secrets in frontend bundles or public env vars, and enforce external link and log redaction boundaries {#fe-sec-002}

- **ID**: `FE-SEC-002` (`fesec002`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Summary**: Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data, keep private secrets strictly server-side, protect external target="_blank" links with rel="noopener noreferrer", and redact Authorization/Cookie credentials from client logs.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime/delivery · Lang: typescript/javascript/html
- **Verification**: manual (Manual review only)
- **Keywords**: frontend secrets · public env vars · bundle exposure · noopener noreferrer · log redaction · credential boundary · frontend security
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-002 →](../guide/ch15#fe-sec-002)

### FE-ENG-001 — Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs {#fe-eng-001}

- **ID**: `FE-ENG-001` (`feeng001`) · **Level**: Mandatory · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Summary**: Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, and forbid --force or --legacy-peer-deps to mask incompatibilities.
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: node lts · lockfile · npm ci · reproducible build · package manager · no legacy peer deps
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-001 →](../guide/ch16#fe-eng-001)

### FE-ENG-002 — Separate build targets, runtime capabilities, and env boundaries while governing third-party dependencies {#fe-eng-002}

- **ID**: `FE-ENG-002` (`feeng002`) · **Level**: Recommended · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Summary**: Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline, keep server secrets out of public client build env vars, and evaluate necessity, license, and maintenance health before adding dependencies.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/delivery · Lang: typescript/javascript/css/any
- **Verification**: manual (Manual review only)
- **Keywords**: build target · runtime capability · web platform baseline · env variable boundary · dependency governance · license compliance
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-002 →](../guide/ch16#fe-eng-002)

### FE-ARCH-001 — Define domain module boundaries, unidirectional dependencies, and stable public exports {#fe-arch-001}

- **ID**: `FE-ARCH-001` (`fearch001`) · **Level**: Recommended · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Summary**: Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: module boundary · unidirectional dependency · public exports · deep internal import · circular dependency · layered architecture
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-001 →](../guide/ch17#fe-arch-001)

### FE-ARCH-002 — Choose repository isolation topology by real dependency boundaries and prefer incremental evolution {#fe-arch-002}

- **ID**: `FE-ARCH-002` (`fearch002`) · **Level**: Reference · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Summary**: Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.
- **Scope**: Hosts: node/universal · Phases: authoring/build/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: monorepo · workspace · subproject isolation · incremental evolution · legacy migration · repository topology
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-002 →](../guide/ch17#fe-arch-002)

### FE-TEST-001 — Use controllable Promises to construct deterministic asynchronous ordering tests {#fe-test-001}

- **ID**: `FE-TEST-001` (`fetest001`) · **Level**: Reference · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Summary**: Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.
- **Scope**: Hosts: node/browser/universal · Phases: test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: controllable promise · deferred promise · deterministic async test · race condition testing · vitest · playwright route
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-001 →](../guide/ch18#fe-test-001)

### FE-TEST-002 — Assert user-visible behavior and real contracts with strict test isolation and mock boundaries {#fe-test-002}

- **ID**: `FE-TEST-002` (`fetest002`) · **Level**: Mandatory · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Summary**: Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.
- **Scope**: Hosts: browser/node/universal · Phases: test/delivery · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: user-visible assertions · test isolation · mock boundary · real browser e2e · route error handling · playwright
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-002 →](../guide/ch18#fe-test-002)

### FE-AGT-001 — AI deliverables must clearly separate verified outcomes from unverified behaviors {#fe-agt-001}

- **ID**: `FE-AGT-001` (`feagt001`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Summary**: Require AI coding agents to report build, formatting, static analysis, typecheck, unit tests, and real interactive checks separately, forbid using screenshots or mocks as proof of unverified runtime/external behavior, and explicitly disclose failed, unexecuted, and not-applicable items. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage.
- **Scope**: Hosts: universal · Phases: delivery/test · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: ai delivery · verification evidence · unverified disclosure · honesty guardrail · auditability
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-001 →](../guide/ch19#fe-agt-001)

### FE-AGT-002 — AI agents must verify target repository stack, versions, and design system before coding {#fe-agt-002}

- **ID**: `FE-AGT-002` (`feagt002`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Summary**: Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems. Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.
- **Scope**: Hosts: universal · Phases: authoring/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: ai collaboration · preflight verification · stack detection · design tokens reuse · no parallel ui system · agentskills
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-002 →](../guide/ch19#fe-agt-002)

### FE-AGT-003 — AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy {#fe-agt-003}

- **ID**: `FE-AGT-003` (`feagt003`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Summary**: Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: ai generated ui · five ui states · no dead buttons · no fake save · keyboard operability · concise ui copy
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-003 →](../guide/ch19#fe-agt-003)

### FE-GATE-001 — Drive automated checker mappings from the single source of truth with honest coverage labels {#fe-gate-001}

- **ID**: `FE-GATE-001` (`fegate001`) · **Level**: Mandatory · **Chapter**: Ch20 (Executable Rule Dictionary and Automated Quality Gates) · **Domain**: `GATE`
- **Summary**: Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: any
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: single source of truth · checker mapping · coverage honesty · gate matrix · no coverage overclaiming · manual review boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GATE-001 →](../guide/ch20#fe-gate-001)

### FE-GATE-002 — Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes {#fe-gate-002}

- **ID**: `FE-GATE-002` (`fegate002`) · **Level**: Mandatory · **Chapter**: Ch20 (Executable Rule Dictionary and Automated Quality Gates) · **Domain**: `GATE`
- **Summary**: Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: javascript/typescript/css/any
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: quality gate anti-falsification · paired fixtures · effective config probe · non-zero exit code · no false green · no silent ignore
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GATE-002 →](../guide/ch20#fe-gate-002)
