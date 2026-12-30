---
title: 'Rule Quick Reference (138 Rules)'
description: English quick-reference index of all 138 active rules across 20 chapters of Modern Frontend Guidelines (Lingxiao Edition).
---

<!-- AUTO-GENERATED FILE: 由 scripts/generate.mjs 从 handbook/ 唯一事实源确定性生成，请勿直接手工修改。 -->

# Rule Quick Reference (All 138 Active Rules)

Start with [scenarios and checklists](./scenarios) or [AI task prompts](./ai). Search by full ID (`FE-ASYNC-001`) or compact ID (`feasync001`).

> **Scope Note**: This page is an **English quick-reference index** generated directly from the authoritative Chinese rule sources in `handbook/rules/` (**v1.0.1**). The full English text of every rule is generated into `generated/handbook.en.md` in the repository. The Chinese text remains authoritative if the two ever disagree.

- **Active Rules**: **138** total (**74 Mandatory**, **56 Recommended**, **8 Reference**)
- **Chapters**: **20** chapters implemented (Ch01–Ch20) · **Sources**: **187** registered (**186** external + **1** internal `LX` policy)

| Rule ID | Level | Chapter | Domain | English Summary | Scope | Verification & Coverage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [`FE-GEN-001`](../guide/ch01#fe-gen-001) | Mandatory | Ch01 | `GEN` | Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining \|\| for intentional boolean or falsy fallbacks rather than banning \|\| mechanically. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2020+（??= 需 ES2021+ 或转译）/ TypeScript 6.0 | typescript-eslint `@typescript-eslint/prefer-nullish-coalescing` (Partial (with tests / review)) |
| [`FE-GEN-002`](../guide/ch01#fe-gen-002) | Recommended | Ch01 | `GEN` | Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax. | Hosts: browser/node/worker/universal · Phases: authoring/test · Lang: javascript/typescript/html/css | manual (Manual review only) |
| [`FE-GEN-003`](../guide/ch01#fe-gen-003) | Recommended | Ch01 | `GEN` | Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-GEN-004`](../guide/ch01#fe-gen-004) | Recommended | Ch01 | `GEN` | Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-GEN-005`](../guide/ch01#fe-gen-005) | Mandatory | Ch01 | `GEN` | Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-HTML-001`](../guide/ch02#fe-html-001) | Mandatory | Ch02 | `HTML` | Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules. | Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard | ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/html-button-has-type`, angular-eslint `@angular-eslint/template/button-has-type`, eslint-plugin-svelte `svelte/button-has-type` (Partial (with tests / review)) |
| [`FE-HTML-002`](../guide/ch02#fe-html-002) | Mandatory | Ch02 | `HTML` | Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons. Give input controls a programmatic name, preferably an associated &lt;label&gt;; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states. | Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard | ESLint `no-restricted-syntax`, angular-eslint `@angular-eslint/template/click-events-have-key-events` (Partial (with tests / review)) |
| [`FE-HTML-003`](../guide/ch02#fe-html-003) | Recommended | Ch02 | `HTML` | Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard | manual (Manual review only) |
| [`FE-HTML-004`](../guide/ch02#fe-html-004) | Mandatory | Ch02 | `HTML` | Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard | ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/no-restricted-syntax`, angular-eslint `@angular-eslint/template/alt-text` (Partial (with tests / review)) |
| [`FE-HTML-005`](../guide/ch02#fe-html-005) | Mandatory | Ch02 | `HTML` | Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-HTML-006`](../guide/ch02#fe-html-006) | Recommended | Ch02 | `HTML` | Use a shared submit handler and preserve the submitter and native validation when submitting from another control. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard | manual (Manual review only) |
| [`FE-CSS-001`](../guide/ch03#fe-css-001) | Mandatory | Ch03 | `CSS` | Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18. | Hosts: browser · Phases: authoring/build · Lang: css · Ver: CSS Cascading and Inheritance Level 5 | Stylelint `declaration-block-no-duplicate-properties` (Partial (with tests / review)) |
| [`FE-CSS-002`](../guide/ch03#fe-css-002) | Mandatory | Ch03 | `CSS` | Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003. | Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascading and Inheritance Level 5 | Stylelint `declaration-block-no-shorthand-property-overrides` (Partial (with tests / review)) |
| [`FE-CSS-003`](../guide/ch03#fe-css-003) | Recommended | Ch03 | `CSS` | Express theme and design tokens via semantic CSS custom properties (--\*) and scope component selectors so styles do not leak globally. Cascade layers and specificity are governed by FE-CSS-008. | Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Custom Properties Level 1 | manual (Manual review only) |
| [`FE-CSS-004`](../guide/ch03#fe-css-004) | Recommended | Ch03 | `CSS` | Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: Flexbox 1 / Grid 2 | manual (Manual review only) |
| [`FE-CSS-005`](../guide/ch03#fe-css-005) | Recommended | Ch03 | `CSS` | Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: CSS positioning / stacking contexts | manual (Manual review only) |
| [`FE-CSS-006`](../guide/ch03#fe-css-006) | Recommended | Ch03 | `CSS` | Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: Media Queries 5 / CSS custom properties | manual (Manual review only) |
| [`FE-CSS-007`](../guide/ch03#fe-css-007) | Reference | Ch03 | `CSS` | Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: CSS Values 4 / Environment Variables 1 | manual (Manual review only) |
| [`FE-CSS-008`](../guide/ch03#fe-css-008) | Recommended | Ch03 | `CSS` | Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors. | Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascade Level 5 | Stylelint `declaration-no-important`, Stylelint `selector-max-compound-selectors`, Stylelint `selector-max-id` (Partial (with tests / review)) |
| [`FE-JS-001`](../guide/ch04#fe-js-001) | Mandatory | Ch04 | `JS` | Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-unsafe-finally` (Partial (with tests / review)) |
| [`FE-JS-002`](../guide/ch04#fe-js-002) | Mandatory | Ch04 | `JS` | Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-empty`, ESLint `no-restricted-syntax`, typescript-eslint `@typescript-eslint/only-throw-error` (Partial (with tests / review)) |
| [`FE-JS-003`](../guide/ch04#fe-js-003) | Mandatory | Ch04 | `JS` | Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | manual (Manual review only) |
| [`FE-JS-004`](../guide/ch04#fe-js-004) | Recommended | Ch04 | `JS` | Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | manual (Manual review only) |
| [`FE-JS-005`](../guide/ch04#fe-js-005) | Mandatory | Ch04 | `JS` | Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-loss-of-precision` (Partial (with tests / review)) |
| [`FE-JS-006`](../guide/ch04#fe-js-006) | Mandatory | Ch04 | `JS` | Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-JS-007`](../guide/ch04#fe-js-007) | Recommended | Ch04 | `JS` | Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer. | Hosts: browser/node/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | manual (Manual review only) |
| [`FE-JS-008`](../guide/ch04#fe-js-008) | Mandatory | Ch04 | `JS` | Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `eqeqeq` (Partial (with tests / review)) |
| [`FE-JS-009`](../guide/ch04#fe-js-009) | Mandatory | Ch04 | `JS` | Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | ESLint `no-async-promise-executor` (Partial (with tests / review)) |
| [`FE-TS-001`](../guide/ch05#fe-ts-001) | Mandatory | Ch05 | `TS` | Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false). | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict) | typescript-eslint `@typescript-eslint/no-floating-promises`, typescript-eslint `@typescript-eslint/no-misused-promises`, typescript-eslint `@typescript-eslint/await-thenable` (Partial (with tests / review)) |
| [`FE-TS-002`](../guide/ch05#fe-ts-002) | Mandatory | Ch05 | `TS` | Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code. | Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict) | typescript-eslint `@typescript-eslint/no-explicit-any`, ESLint `no-restricted-syntax`, typescript-eslint `@typescript-eslint/ban-ts-comment`, typescript-eslint `@typescript-eslint/switch-exhaustiveness-check`, typescript-eslint `@typescript-eslint/no-unsafe-assignment`, typescript-eslint `@typescript-eslint/no-unsafe-call`, typescript-eslint `@typescript-eslint/no-unsafe-member-access`, typescript-eslint `@typescript-eslint/no-unsafe-argument`, typescript-eslint `@typescript-eslint/no-unsafe-return` (Partial (with tests / review)) |
| [`FE-TS-003`](../guide/ch05#fe-ts-003) | Mandatory | Ch05 | `TS` | Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results. | Hosts: browser/node/worker/universal · Phases: authoring/build/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3 | typescript-eslint `@typescript-eslint/no-non-null-assertion` (Partial (with tests / review)) |
| [`FE-TS-004`](../guide/ch05#fe-ts-004) | Recommended | Ch05 | `TS` | Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3 | manual (Manual review only) |
| [`FE-TS-005`](../guide/ch05#fe-ts-005) | Recommended | Ch05 | `TS` | Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3 | manual (Manual review only) |
| [`FE-CMP-001`](../guide/ch06#fe-cmp-001) | Mandatory | Ch06 | `CMP` | Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-CMP-002`](../guide/ch06#fe-cmp-002) | Recommended | Ch06 | `CMP` | Design components around a single clear responsibility with explicit unidirectional input/output contracts, and never mutate parent-owned props in place. Reusing existing base components is governed by FE-AGT-002. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript/html | manual (Manual review only) |
| [`FE-CMP-003`](../guide/ch06#fe-cmp-003) | Mandatory | Ch06 | `CMP` | Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | eslint-plugin-vue `vue/require-v-for-key`, ESLint `no-restricted-syntax`, ESLint `lingxiao/no-index-key` (Partial (with tests / review)) |
| [`FE-CMP-004`](../guide/ch06#fe-cmp-004) | Recommended | Ch06 | `CMP` | Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-CMP-005`](../guide/ch06#fe-cmp-005) | Recommended | Ch06 | `CMP` | Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-CMP-006`](../guide/ch06#fe-cmp-006) | Recommended | Ch06 | `CMP` | Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-CMP-007`](../guide/ch06#fe-cmp-007) | Recommended | Ch06 | `CMP` | Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice. | Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-REACT-001`](../guide/ch07#fe-react-001) | Mandatory | Ch07 | `REACT` | Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/purity`, eslint-plugin-react-hooks `react-hooks/immutability`, eslint-plugin-react-hooks `react-hooks/globals`, eslint-plugin-react-hooks `react-hooks/set-state-in-render`, eslint-plugin-react-hooks `react-hooks/static-components` (Partial (with tests / review)) |
| [`FE-REACT-002`](../guide/ch07#fe-react-002) | Mandatory | Ch07 | `REACT` | Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise \| Context) which may be called inside conditionals and loops. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/rules-of-hooks` (Partial (with tests / review)) |
| [`FE-REACT-003`](../guide/ch07#fe-react-003) | Recommended | Ch07 | `REACT` | Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record with key. Exhaustive dependencies and cleanup are mandatory under FE-REACT-007. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/no-deriving-state-in-effects` (Partial (with tests / review)) |
| [`FE-REACT-004`](../guide/ch07#fe-react-004) | Mandatory | Ch07 | `REACT` | Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-REACT-005`](../guide/ch07#fe-react-005) | Mandatory | Ch07 | `REACT` | Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-REACT-006`](../guide/ch07#fe-react-006) | Reference | Ch07 | `REACT` | Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-REACT-007`](../guide/ch07#fe-react-007) | Mandatory | Ch07 | `REACT` | Declare all reactive dependencies an effect reads and clean up listeners, timers, subscriptions and pending requests symmetrically, so stale closures and leaks cannot survive unmount or parameter changes. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-react-hooks `react-hooks/exhaustive-deps` (Partial (with tests / review)) |
| [`FE-VUE-001`](../guide/ch08#fe-vue-001) | Mandatory | Ch08 | `VUE` | Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-vue `vue/no-side-effects-in-computed-properties`, eslint-plugin-vue `vue/no-mutating-props`, eslint-plugin-vue `vue/no-async-in-computed-properties` (Partial (with tests / review)) |
| [`FE-VUE-002`](../guide/ch08#fe-vue-002) | Mandatory | Ch08 | `VUE` | Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | unit + browser + manual (Partial (with tests / review)) |
| [`FE-VUE-003`](../guide/ch08#fe-vue-003) | Recommended | Ch08 | `VUE` | Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-vue `vue/require-v-for-key` (Partial (with tests / review)) |
| [`FE-VUE-004`](../guide/ch08#fe-vue-004) | Recommended | Ch08 | `VUE` | Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-VUE-005`](../guide/ch08#fe-vue-005) | Recommended | Ch08 | `VUE` | Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-ANG-001`](../guide/ch09#fe-ang-001) | Mandatory | Ch09 | `ANG` | Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0) | manual (Manual review only) |
| [`FE-ANG-002`](../guide/ch09#fe-ang-002) | Mandatory | Ch09 | `ANG` | Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately. Strict template checking is FE-ANG-006; the Angular 22 toolchain matrix is FE-ENG-001. | Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0) | type + browser + manual (Partial (with tests / review)) |
| [`FE-ANG-003`](../guide/ch09#fe-ang-003) | Recommended | Ch09 | `ANG` | Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-ANG-004`](../guide/ch09#fe-ang-004) | Recommended | Ch09 | `ANG` | Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-ANG-005`](../guide/ch09#fe-ang-005) | Recommended | Ch09 | `ANG` | Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-ANG-006`](../guide/ch09#fe-ang-006) | Mandatory | Ch09 | `ANG` | Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors. | Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0) | type + manual (Partial (with tests / review)) |
| [`FE-SVELTE-001`](../guide/ch10#fe-svelte-001) | Mandatory | Ch10 | `SVELTE` | Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component. | Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SVELTE-002`](../guide/ch10#fe-svelte-002) | Mandatory | Ch10 | `SVELTE` | Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SVELTE-003`](../guide/ch10#fe-svelte-003) | Recommended | Ch10 | `SVELTE` | Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | eslint-plugin-svelte `svelte/require-each-key` (Partial (with tests / review)) |
| [`FE-SVELTE-004`](../guide/ch10#fe-svelte-004) | Recommended | Ch10 | `SVELTE` | Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SVELTE-005`](../guide/ch10#fe-svelte-005) | Reference | Ch10 | `SVELTE` | Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes. | Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-001`](../guide/ch11#fe-ssr-001) | Mandatory | Ch11 | `SSR` | Never store per-request or per-user mutable state in shared server module globals, and intersect authorized fields with client-needed fields before anything is sent to the browser. | Hosts: browser/node/worker/universal · Phases: ssr/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-002`](../guide/ch11#fe-ssr-002) | Mandatory | Ch11 | `SSR` | In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router. | Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-003`](../guide/ch11#fe-ssr-003) | Mandatory | Ch11 | `SSR` | Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | unit + browser + manual (Partial (with tests / review)) |
| [`FE-SSR-004`](../guide/ch11#fe-ssr-004) | Mandatory | Ch11 | `SSR` | Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions and share reactive tree state via Svelte Context without stale initial-prop capture. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | type + browser + manual (Partial (with tests / review)) |
| [`FE-SSR-005`](../guide/ch11#fe-ssr-005) | Mandatory | Ch11 | `SSR` | Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives. | Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-006`](../guide/ch11#fe-ssr-006) | Recommended | Ch11 | `SSR` | Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-007`](../guide/ch11#fe-ssr-007) | Recommended | Ch11 | `SSR` | Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures. | Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-SSR-008`](../guide/ch11#fe-ssr-008) | Mandatory | Ch11 | `SSR` | Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render. | Hosts: browser/node/worker/universal · Phases: ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+ | manual (Manual review only) |
| [`FE-API-001`](../guide/ch12#fe-api-001) | Mandatory | Ch12 | `API` | Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes. | Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | type + unit + browser + manual (Partial (with tests / review)) |
| [`FE-API-002`](../guide/ch12#fe-api-002) | Mandatory | Ch12 | `API` | Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry. | Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-API-003`](../guide/ch12#fe-api-003) | Mandatory | Ch12 | `API` | Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-API-004`](../guide/ch12#fe-api-004) | Mandatory | Ch12 | `API` | Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-API-005`](../guide/ch12#fe-api-005) | Mandatory | Ch12 | `API` | Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-API-006`](../guide/ch12#fe-api-006) | Mandatory | Ch12 | `API` | Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript | manual (Manual review only) |
| [`FE-API-007`](../guide/ch12#fe-api-007) | Mandatory | Ch12 | `API` | Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript/typescript | manual (Manual review only) |
| [`FE-API-008`](../guide/ch12#fe-api-008) | Mandatory | Ch12 | `API` | Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/html | browser + manual (Partial (with tests / review)) |
| [`FE-API-009`](../guide/ch12#fe-api-009) | Recommended | Ch12 | `API` | Persist queueable writes in an outbox with idempotency keys, flush on multiple triggers, and reconcile unknown outcomes instead of blindly resending. | Hosts: browser/worker · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0 | unit + manual (Partial (with tests / review)) |
| [`FE-ASYNC-001`](../guide/ch12#fe-async-001) | Mandatory | Ch12 | `ASYNC` | In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state. | Hosts: browser/universal · Phases: client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ | unit + browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-001`](../guide/ch13#fe-a11y-001) | Mandatory | Ch13 | `A11Y` | Prefer native controls, preserve keyboard activation and logical Tab order, and keep focus visible and free of keyboard traps under WCAG 2.2. Follow the APG modal dialog pattern by wrapping Tab and Shift+Tab within the dialog and allowing Escape to close it. Restore focus to the trigger or a logical next target if it disappears. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/typescript/javascript | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-A11Y-002`](../guide/ch13#fe-a11y-002) | Mandatory | Ch13 | `A11Y` | Expose result counts, loading states, empty-result feedback, and request failures via appropriate ARIA status/alert semantics without stealing focus or causing noisy duplicate announcements. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-003`](../guide/ch13#fe-a11y-003) | Recommended | Ch13 | `A11Y` | Design vertical-scrolling core pages to reflow cleanly down to 320 CSS pixels without horizontal overflow or lost functionality per WCAG 2.2 SC 1.4.10, using fluid Flex/Grid layouts with overflow guards. Reduced-motion handling is FE-A11Y-009. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-004`](../guide/ch13#fe-a11y-004) | Recommended | Ch13 | `A11Y` | Choose semantics from the task. Keep menu commands, persistent selections and editable suggestions distinct, with matching focus, keyboard and dismissal behavior. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-005`](../guide/ch13#fe-a11y-005) | Recommended | Ch13 | `A11Y` | Use one tab stop to enter a tab list and arrow keys to explore it. Activate slow panels explicitly and keep selection, panel visibility and focus in sync. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-A11Y-006`](../guide/ch13#fe-a11y-006) | Mandatory | Ch13 | `A11Y` | Distinguish state with text or shape in addition to color, and check text and non-text contrast under each supported theme. Accessible names and programmatic state exposure are covered by FE-HTML-002. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css | manual (Manual review only) |
| [`FE-A11Y-007`](../guide/ch13#fe-a11y-007) | Recommended | Ch13 | `A11Y` | Check target size or spacing, provide a non-drag alternative and verify the active field, errors and submit controls on a real phone. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/javascript | manual (Manual review only) |
| [`FE-A11Y-008`](../guide/ch13#fe-a11y-008) | Recommended | Ch13 | `A11Y` | Use modal behavior only when background interaction is blocked. Keep non-modal panels reachable without trapping focus and return focus safely on dismissal. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript | manual (Manual review only) |
| [`FE-A11Y-009`](../guide/ch13#fe-a11y-009) | Recommended | Ch13 | `A11Y` | Gracefully tone down non-essential animations, parallax and smooth scrolling when prefers-reduced-motion is active, in both CSS and JavaScript-driven motion. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript | manual (Manual review only) |
| [`FE-UX-001`](../guide/ch13#fe-ux-001) | Recommended | Ch13 | `UX` | Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery. | Hosts: browser · Phases: client-runtime/test · Lang: typescript/javascript/html/css | unit + browser + manual (Partial (with tests / review)) |
| [`FE-UX-002`](../guide/ch13#fe-ux-002) | Mandatory | Ch13 | `UX` | Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript/css | browser + manual (Partial (with tests / review)) |
| [`FE-UX-003`](../guide/ch13#fe-ux-003) | Recommended | Ch13 | `UX` | Name the object and effect of each action. Keep required conditions and consequences visible and remove decoration that obscures the decision. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css | manual (Manual review only) |
| [`FE-UX-004`](../guide/ch13#fe-ux-004) | Recommended | Ch13 | `UX` | Compare the editable values with the last confirmed snapshot. Cover in-app navigation and dismissal paths, and use browser unload prompts only as a limited fallback. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript | manual (Manual review only) |
| [`FE-UX-005`](../guide/ch13#fe-ux-005) | Mandatory | Ch13 | `UX` | Keep selected IDs stable through sorting. Tell users whether they selected the current page or all matches and verify the final target set before acting. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript | browser + manual (Partial (with tests / review)) |
| [`FE-UX-006`](../guide/ch13#fe-ux-006) | Mandatory | Ch13 | `UX` | Show the affected records and irreversible effects before committing. Offer undo only when the original outcome can really be reversed and confirm the final state. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript | manual (Manual review only) |
| [`FE-UX-007`](../guide/ch13#fe-ux-007) | Recommended | Ch13 | `UX` | Use complete translated messages, isolate mixed-direction identifiers and keep values and actions intact when the locale, theme or content changes. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/javascript | manual (Manual review only) |
| [`FE-UX-008`](../guide/ch13#fe-ux-008) | Recommended | Ch13 | `UX` | Tie feedback to a task and a verified outcome. Distinguish first use from empty filters and temporary failures, then provide an action that can actually help. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript/html | unit + manual (Partial (with tests / review)) |
| [`FE-UX-009`](../guide/ch13#fe-ux-009) | Recommended | Ch13 | `UX` | Save list and page scroll positions per history entry, restore them after content renders when the user goes back, and scroll to the top (or fragment target) on genuinely new navigation. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript/html | manual (Manual review only) |
| [`FE-PERF-001`](../guide/ch14#fe-perf-001) | Recommended | Ch14 | `PERF` | Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility. | Hosts: browser · Phases: authoring/build/client-runtime/delivery · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-002`](../guide/ch14#fe-perf-002) | Reference | Ch14 | `PERF` | Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing. | Hosts: browser · Phases: authoring/build/ssr/client-runtime/delivery · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-003`](../guide/ch14#fe-perf-003) | Mandatory | Ch14 | `PERF` | Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope. | Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ | ESLint `lingxiao/no-anonymous-longlived-listener` (Partial (with tests / review)) |
| [`FE-PERF-004`](../guide/ch14#fe-perf-004) | Recommended | Ch14 | `PERF` | Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load. | Hosts: browser · Phases: authoring/client-runtime · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-005`](../guide/ch14#fe-perf-005) | Reference | Ch14 | `PERF` | Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows. | Hosts: browser · Phases: authoring/client-runtime · Lang: html/css/javascript/typescript | manual (Manual review only) |
| [`FE-PERF-006`](../guide/ch14#fe-perf-006) | Recommended | Ch14 | `PERF` | Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield. | Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ | manual (Manual review only) |
| [`FE-SEC-001`](../guide/ch15#fe-sec-001) | Mandatory | Ch15 | `SEC` | Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML. | Hosts: browser/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: html/javascript/typescript | ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/no-v-html`, eslint-plugin-vue `vue/no-restricted-syntax`, ESLint `no-eval`, ESLint `no-implied-eval`, ESLint `no-new-func`, eslint-plugin-svelte `svelte/no-at-html-tags`, eslint-plugin-svelte `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-SEC-002`](../guide/ch15#fe-sec-002) | Mandatory | Ch15 | `SEC` | Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes. | Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime/delivery · Lang: typescript/javascript/html | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-SEC-003`](../guide/ch15#fe-sec-003) | Mandatory | Ch15 | `SEC` | Map untrusted return keys to approved destinations and reauthorize the resolved resource. | Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any | manual (Manual review only) |
| [`FE-SEC-004`](../guide/ch15#fe-sec-004) | Mandatory | Ch15 | `SEC` | Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization. | Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-SEC-005`](../guide/ch15#fe-sec-005) | Mandatory | Ch15 | `SEC` | Treat type hints as untrusted, check access on each read and isolate active content from the application origin. | Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any | manual (Manual review only) |
| [`FE-SEC-006`](../guide/ch15#fe-sec-006) | Recommended | Ch15 | `SEC` | Review vendor code, data flows and failure behavior before loading it in a privileged page. | Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any | manual (Manual review only) |
| [`FE-SEC-007`](../guide/ch15#fe-sec-007) | Recommended | Ch15 | `SEC` | Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on. | Hosts: browser/node/universal · Phases: authoring/ssr/delivery/client-runtime · Lang: any | manual (Manual review only) |
| [`FE-SEC-008`](../guide/ch15#fe-sec-008) | Recommended | Ch15 | `SEC` | Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults. | Hosts: browser · Phases: authoring/client-runtime · Lang: html/typescript/javascript | ESLint `lingxiao/no-blank-without-rel`, eslint-plugin-vue `vue/no-template-target-blank` (Partial (with tests / review)) |
| [`FE-SEC-009`](../guide/ch15#fe-sec-009) | Mandatory | Ch15 | `SEC` | Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers. | Hosts: browser/node/universal · Phases: authoring/ssr/client-runtime/delivery · Lang: typescript/javascript | manual (Manual review only) |
| [`FE-ENG-001`](../guide/ch16#fe-eng-001) | Mandatory | Ch16 | `ENG` | Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, forbid --force or --legacy-peer-deps to mask incompatibilities, and keep framework toolchain versions inside their official compatibility matrix (for example Angular 22). | Hosts: node/universal · Phases: build/test/delivery · Lang: any | node-script `check-engines-lockfile` (Partial (with tests / review)) |
| [`FE-ENG-002`](../guide/ch16#fe-eng-002) | Recommended | Ch16 | `ENG` | Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline. Public env-var secrets are governed by FE-SEC-002 and dependency evaluation by FE-ENG-003. | Hosts: browser/node/universal · Phases: authoring/build/delivery · Lang: typescript/javascript/css/any | manual (Manual review only) |
| [`FE-ENG-003`](../guide/ch16#fe-eng-003) | Recommended | Ch16 | `ENG` | Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile, and verify framework package-import aliases (such as SvelteKit 3 | Hosts: node · Phases: authoring/build/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-ENG-004`](../guide/ch16#fe-eng-004) | Mandatory | Ch16 | `ENG` | Build with explicit modes, parse public settings and inspect served files as well as source map references. | Hosts: node · Phases: authoring/build/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-ARCH-001`](../guide/ch17#fe-arch-001) | Recommended | Ch17 | `ARCH` | Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles. | Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 | manual (Manual review only) |
| [`FE-ARCH-002`](../guide/ch17#fe-arch-002) | Reference | Ch17 | `ARCH` | Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites. | Hosts: node/universal · Phases: authoring/build/delivery · Lang: any | manual (Manual review only) |
| [`FE-ARCH-003`](../guide/ch17#fe-arch-003) | Recommended | Ch17 | `ARCH` | Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh. | Hosts: browser/node/universal · Phases: authoring · Lang: any | manual (Manual review only) |
| [`FE-ARCH-004`](../guide/ch17#fe-arch-004) | Recommended | Ch17 | `ARCH` | Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change. | Hosts: browser/node/universal · Phases: authoring · Lang: any | manual (Manual review only) |
| [`FE-TEST-001`](../guide/ch18#fe-test-001) | Reference | Ch18 | `TEST` | Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception. | Hosts: node/browser/universal · Phases: test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | unit + manual (Partial (with tests / review)) |
| [`FE-TEST-002`](../guide/ch18#fe-test-002) | Mandatory | Ch18 | `TEST` | Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers. | Hosts: browser/node/universal · Phases: test/delivery · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict) | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-TEST-003`](../guide/ch18#fe-test-003) | Recommended | Ch18 | `TEST` | Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe. | Hosts: node/browser · Phases: test · Lang: any | manual (Manual review only) |
| [`FE-TEST-004`](../guide/ch18#fe-test-004) | Mandatory | Ch18 | `TEST` | Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts. | Hosts: node/browser · Phases: test · Lang: any | manual (Manual review only) |
| [`FE-TEST-005`](../guide/ch18#fe-test-005) | Reference | Ch18 | `TEST` | Install a page clock before timers are created and drive response order separately from debounce deadlines. | Hosts: node/browser · Phases: test · Lang: any | manual (Manual review only) |
| [`FE-TEST-006`](../guide/ch18#fe-test-006) | Recommended | Ch18 | `TEST` | Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green. | Hosts: node/browser · Phases: test/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-001`](../guide/ch19#fe-agt-001) | Mandatory | Ch19 | `AGT` | Require AI coding agents to choose and report applicable verification according to actual change impact, disclose failed, unexecuted and not-applicable items, and never use screenshots or mocks as proof of unverified runtime or external behavior. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage. | Hosts: universal · Phases: delivery/test · Lang: any | manual (Manual review only) |
| [`FE-AGT-002`](../guide/ch19#fe-agt-002) | Mandatory | Ch19 | `AGT` | Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems. | Hosts: universal · Phases: authoring/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-003`](../guide/ch19#fe-agt-003) | Mandatory | Ch19 | `AGT` | Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves. | Hosts: browser · Phases: authoring/client-runtime/delivery · Lang: html/css/javascript/typescript | ESLint `no-restricted-syntax` (Partial (with tests / review)) |
| [`FE-AGT-004`](../guide/ch19#fe-agt-004) | Mandatory | Ch19 | `AGT` | Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes. | Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-005`](../guide/ch19#fe-agt-005) | Mandatory | Ch19 | `AGT` | Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria. | Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-006`](../guide/ch19#fe-agt-006) | Mandatory | Ch19 | `AGT` | Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations. | Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any | manual (Manual review only) |
| [`FE-AGT-007`](../guide/ch19#fe-agt-007) | Mandatory | Ch19 | `AGT` | Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards. | Hosts: universal · Phases: authoring/delivery · Lang: any | manual (Manual review only) |
| [`FE-GATE-001`](../guide/ch20#fe-gate-001) | Mandatory | Ch20 | `GATE` | Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement. | Hosts: node/universal · Phases: build/test/delivery · Lang: any | unit + manual (Partial (with tests / review)) |
| [`FE-GATE-002`](../guide/ch20#fe-gate-002) | Mandatory | Ch20 | `GATE` | Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing. | Hosts: node/universal · Phases: build/test/delivery · Lang: javascript/typescript/css/any | unit + manual (Partial (with tests / review)) |
| [`FE-GATE-003`](../guide/ch20#fe-gate-003) | Mandatory | Ch20 | `GATE` | Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed. | Hosts: node/universal · Phases: test/delivery · Lang: any | manual (Manual review only) |

## Per-Rule Quick Entries

### FE-GEN-001 — Distinguish nullish coalescing (??) from logical OR (||) to avoid overwriting valid falsy values {#fe-gen-001}

Use nullish coalescing (??) when falling back only on null or undefined so valid 0, false, or empty strings are preserved, while retaining || for intentional boolean or falsy fallbacks rather than banning || mechanically.

- **ID**: `FE-GEN-001` (`fegen001`) · **Level**: Mandatory · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Related rules**: [FE-JS-002](#fe-js-002), [FE-JS-008](#fe-js-008), [FE-TS-002](#fe-ts-002), [FE-GEN-005](#fe-gen-005), [FE-TS-004](#fe-ts-004)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2020+（??= 需 ES2021+ 或转译）/ TypeScript 6.0
- **Verification**: typescript-eslint `@typescript-eslint/prefer-nullish-coalescing` (Partial (with tests / review))
- **Keywords**: nullish coalescing · logical or · falsy fallback · default value · zero value bug
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-001 →](../guide/ch01#fe-gen-001)

### FE-GEN-002 — Maintain semantic naming, named constants, shallow branching, and intent-focused comments {#fe-gen-002}

Use domain-clear names, extract unexplained magic constants, flatten deep conditional nesting with guard clauses, and write comments explaining intent, invariants, and boundaries rather than restating code syntax.

- **ID**: `FE-GEN-002` (`fegen002`) · **Level**: Recommended · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Related rules**: [FE-GEN-001](#fe-gen-001), [FE-ARCH-001](#fe-arch-001), [FE-GEN-003](#fe-gen-003), [FE-GEN-004](#fe-gen-004)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/test · Lang: javascript/typescript/html/css
- **Verification**: manual (Manual review only)
- **Keywords**: semantic naming · magic constants · guard clause · nesting depth · intent comments · maintainability
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-002 →](../guide/ch01#fe-gen-002)

### FE-GEN-003 — Separate repeatable decisions from commands {#fe-gen-003}

Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome.

- **ID**: `FE-GEN-003` (`fegen003`) · **Level**: Recommended · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Related rules**: [FE-GEN-002](#fe-gen-002), [FE-CMP-001](#fe-cmp-001), [FE-API-002](#fe-api-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: pure function · side effect · command · failed refresh
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-003 →](../guide/ch01#fe-gen-003)

### FE-GEN-004 — Share policies that change together {#fe-gen-004}

Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently.

- **ID**: `FE-GEN-004` (`fegen004`) · **Level**: Recommended · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Related rules**: [FE-GEN-002](#fe-gen-002), [FE-CMP-002](#fe-cmp-002), [FE-ARCH-001](#fe-arch-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: duplicate logic · overengineering · wrapper · shared policy
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-004 →](../guide/ch01#fe-gen-004)

### FE-GEN-005 — Stop when a required decision is missing {#fe-gen-005}

Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write.

- **ID**: `FE-GEN-005` (`fegen005`) · **Level**: Mandatory · **Chapter**: Ch01 (General Programming Conventions) · **Domain**: `GEN`
- **Related rules**: [FE-GEN-001](#fe-gen-001), [FE-TS-002](#fe-ts-002), [FE-API-001](#fe-api-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: defensive programming · optional chaining · missing permission · fail closed
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GEN-005 →](../guide/ch01#fe-gen-005)

### FE-HTML-001 — Explicitly declare the type attribute on buttons inside ordinary business forms {#fe-html-001}

Always declare an explicit type ("submit", "button", or "reset") on every &lt;button&gt; associated with an ordinary business form so non-submit actions never trigger unintended submission under HTML Auto state rules.

- **ID**: `FE-HTML-001` (`fehtml001`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-UX-001](#fe-ux-001), [FE-HTML-006](#fe-html-006)
- **Scope**: Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard
- **Verification**: ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/html-button-has-type`, angular-eslint `@angular-eslint/template/button-has-type`, eslint-plugin-svelte `svelte/button-has-type` (Partial (with tests / review))
- **Keywords**: button type · form submit · accidental submission · auto state · html button
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-001 →](../guide/ch02#fe-html-001)

### FE-HTML-002 — Prefer native semantic interactive elements with programmatic names, roles and true states {#fe-html-002}

Use native &lt;button&gt;, &lt;a href&gt;, and form controls instead of clickable &lt;div&gt;/&lt;span&gt; pseudo-buttons. Give input controls a programmatic name, preferably an associated &lt;label&gt;; keep visible text at the start of the accessible name (Label in Name), name icon-only buttons, add the object in repeated rows, and expose true selected/expanded/invalid states.

- **ID**: `FE-HTML-002` (`fehtml002`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-A11Y-001](#fe-a11y-001), [FE-UX-002](#fe-ux-002), [FE-HTML-005](#fe-html-005), [FE-CMP-003](#fe-cmp-003), [FE-A11Y-006](#fe-a11y-006)
- **Scope**: Hosts: browser · Phases: authoring/ssr/client-runtime · Lang: html/typescript/javascript · Ver: HTML Living Standard
- **Verification**: ESLint `no-restricted-syntax`, angular-eslint `@angular-eslint/template/click-events-have-key-events` (Partial (with tests / review))
- **Keywords**: semantic html · native button · form label · duplicate id · div button antipattern · accessible name · placeholder · label in name · icon button name · aria-expanded
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-002 →](../guide/ch02#fe-html-002)

### FE-HTML-003 — Use headings to expose the page structure {#fe-html-003}

Choose heading levels in the context of the host page. Keep the reading order meaningful when panels collapse or sidebars move.

- **ID**: `FE-HTML-003` (`fehtml003`) · **Level**: Recommended · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-HTML-002](#fe-html-002), [FE-A11Y-001](#fe-a11y-001), [FE-CSS-004](#fe-css-004)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard
- **Verification**: manual (Manual review only)
- **Keywords**: heading hierarchy · document outline · reading order
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-003 →](../guide/ch02#fe-html-003)

### FE-HTML-004 — Provide alternatives that preserve the purpose of media {#fe-html-004}

Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives.

- **ID**: `FE-HTML-004` (`fehtml004`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-HTML-002](#fe-html-002), [FE-A11Y-001](#fe-a11y-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard
- **Verification**: ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/no-restricted-syntax`, angular-eslint `@angular-eslint/template/alt-text` (Partial (with tests / review))
- **Keywords**: alt text · decorative image · chart data · captions · audio description
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-004 →](../guide/ch02#fe-html-004)

### FE-HTML-005 — Keep row links separate from actions {#fe-html-005}

Render adjacent links and buttons. Scope delegated clicks to the intended action and its row in the target list, and cancel only the default behavior you actually replace.

- **ID**: `FE-HTML-005` (`fehtml005`) · **Level**: Mandatory · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-HTML-002](#fe-html-002), [FE-PERF-003](#fe-perf-003), [FE-CSS-006](#fe-css-006), [FE-A11Y-006](#fe-a11y-006)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: nested interactive elements · event delegation · stopPropagation · preventDefault
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-005 →](../guide/ch02#fe-html-005)

### FE-HTML-006 — Route submission through the form {#fe-html-006}

Use a shared submit handler and preserve the submitter and native validation when submitting from another control.

- **ID**: `FE-HTML-006` (`fehtml006`) · **Level**: Recommended · **Chapter**: Ch02 (HTML, Semantics, and DOM) · **Domain**: `HTML`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-UX-002](#fe-ux-002), [FE-API-002](#fe-api-002)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: html/javascript/typescript · Ver: HTML Living Standard
- **Verification**: manual (Manual review only)
- **Keywords**: form owner · implicit submission · requestSubmit · submitter · native validation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-HTML-006 →](../guide/ch02#fe-html-006)

### FE-CSS-001 — Disallow meaningless duplicate ordinary property declarations in CSS blocks {#fe-css-001}

Avoid redundant duplicate CSS properties within the same declaration block while explicitly permitting consecutive different-value browser fallbacks enforced via Stylelint 18.

- **ID**: `FE-CSS-001` (`fecss001`) · **Level**: Mandatory · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-CSS-007](#fe-css-007)
- **Scope**: Hosts: browser · Phases: authoring/build · Lang: css · Ver: CSS Cascading and Inheritance Level 5
- **Verification**: Stylelint `declaration-block-no-duplicate-properties` (Partial (with tests / review))
- **Keywords**: duplicate properties · css fallback · stylelint · cascade · declaration block
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-001 →](../guide/ch03#fe-css-001)

### FE-CSS-002 — Disallow shorthand properties overriding longhand properties in the same block {#fe-css-002}

Prevent CSS shorthand declarations from silently resetting earlier longhand declarations in the same block. Responsive reflow at 320 CSS pixels is governed by FE-A11Y-003.

- **ID**: `FE-CSS-002` (`fecss002`) · **Level**: Mandatory · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-001](#fe-css-001), [FE-A11Y-003](#fe-a11y-003), [FE-CSS-004](#fe-css-004), [FE-CSS-007](#fe-css-007)
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascading and Inheritance Level 5
- **Verification**: Stylelint `declaration-block-no-shorthand-property-overrides` (Partial (with tests / review))
- **Keywords**: shorthand override · declaration order · shorthand reset
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-002 →](../guide/ch03#fe-css-002)

### FE-CSS-003 — Use semantic CSS custom properties and controlled style scoping {#fe-css-003}

Express theme and design tokens via semantic CSS custom properties (--\*) and scope component selectors so styles do not leak globally. Cascade layers and specificity are governed by FE-CSS-008.

- **ID**: `FE-CSS-003` (`fecss003`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-001](#fe-css-001), [FE-CSS-002](#fe-css-002), [FE-CMP-002](#fe-cmp-002), [FE-CSS-005](#fe-css-005), [FE-CSS-006](#fe-css-006), [FE-CSS-008](#fe-css-008)
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Custom Properties Level 1
- **Verification**: manual (Manual review only)
- **Keywords**: css custom properties · design tokens · style scoping
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-003 →](../guide/ch03#fe-css-003)

### FE-CSS-004 — Choose layout from content constraints {#fe-css-004}

Wrap independent controls with Flexbox and align shared tracks with Grid. Preserve distinguishing text when translations or identifiers grow.

- **ID**: `FE-CSS-004` (`fecss004`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-002](#fe-css-002), [FE-HTML-003](#fe-html-003), [FE-A11Y-003](#fe-a11y-003)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: Flexbox 1 / Grid 2
- **Verification**: manual (Manual review only)
- **Keywords**: flex wrap · grid tracks · long translation · ellipsis · overflow
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-004 →](../guide/ch03#fe-css-004)

### FE-CSS-005 — Diagnose stacking contexts before raising z-index {#fe-css-005}

Compare sibling stacking contexts and clipping ancestors. Choose an overlay host that preserves both visibility and focus ownership.

- **ID**: `FE-CSS-005` (`fecss005`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-003](#fe-css-003), [FE-CSS-008](#fe-css-008), [FE-A11Y-001](#fe-a11y-001), [FE-HTML-005](#fe-html-005)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: CSS positioning / stacking contexts
- **Verification**: manual (Manual review only)
- **Keywords**: stacking context · z-index · top layer · clipping · overlay
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-005 →](../guide/ch03#fe-css-005)

### FE-CSS-006 — Keep controls legible across themes and input methods {#fe-css-006}

Make focus, pressed and disabled states distinct. Add motion only as an enhancement and verify state changes without animation events.

- **ID**: `FE-CSS-006` (`fecss006`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-003](#fe-css-003), [FE-CSS-008](#fe-css-008), [FE-A11Y-001](#fe-a11y-001), [FE-A11Y-003](#fe-a11y-003), [FE-A11Y-009](#fe-a11y-009)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: Media Queries 5 / CSS custom properties
- **Verification**: manual (Manual review only)
- **Keywords**: dark mode · disabled state · focus visible · hover · reduced motion
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-006 →](../guide/ch03#fe-css-006)

### FE-CSS-007 — Allow for viewport changes and safe areas {#fe-css-007}

Use viewport units and safe insets as enhancements. Preserve a scroll path to the final field and action while the keyboard is open.

- **ID**: `FE-CSS-007` (`fecss007`) · **Level**: Reference · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-001](#fe-css-001), [FE-CSS-004](#fe-css-004), [FE-A11Y-003](#fe-a11y-003)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: css · Ver: CSS Values 4 / Environment Variables 1
- **Verification**: manual (Manual review only)
- **Keywords**: dynamic viewport · safe area · virtual keyboard · dvh · sticky footer
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-007 →](../guide/ch03#fe-css-007)

### FE-CSS-008 — Order the cascade with cascade layers; avoid !important abuse and deeply nested selectors {#fe-css-008}

Order cascade layers separately from selector scoping, and avoid escalating specificity with !important or fragile deeply nested selectors.

- **ID**: `FE-CSS-008` (`fecss008`) · **Level**: Recommended · **Chapter**: Ch03 (CSS, Modern Layout, Responsive Design, and Styling Engineering) · **Domain**: `CSS`
- **Related rules**: [FE-CSS-003](#fe-css-003), [FE-CSS-001](#fe-css-001), [FE-CSS-002](#fe-css-002), [FE-CSS-005](#fe-css-005), [FE-A11Y-009](#fe-a11y-009)
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime · Lang: css · Ver: CSS Cascade Level 5
- **Verification**: Stylelint `declaration-no-important`, Stylelint `selector-max-compound-selectors`, Stylelint `selector-max-id` (Partial (with tests / review))
- **Keywords**: css specificity · important abuse · cascade layers · deep selectors
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CSS-008 →](../guide/ch03#fe-css-008)

### FE-JS-001 — Prevent control flow statements inside finally blocks from overriding try/catch outcomes {#fe-js-001}

Avoid control flow statements whose abrupt completion escapes a finally block and overwrites try/catch return values or exceptions, understanding the exact boundary between ECMA-262 completion semantics, engineering prohibition, and ESLint 10.17.0 no-unsafe-finally.

- **ID**: `FE-JS-001` (`fejs001`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-TS-001](#fe-ts-001), [FE-ASYNC-001](#fe-async-001), [FE-JS-007](#fe-js-007)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-unsafe-finally` (Partial (with tests / review))
- **Keywords**: unsafe finally · control flow · swallowed exception · no-unsafe-finally · completion record · try finally
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-001 →](../guide/ch04#fe-js-001)

### FE-JS-002 — Never swallow errors silently; rethrow, surface an observable error state, or report under control {#fe-js-002}

Never hide failures behind an empty catch or a silent .catch fallback. Every locally caught exception is rethrown, turned into an observable error or degraded state, or written to controlled error reporting.

- **ID**: `FE-JS-002` (`fejs002`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-JS-001](#fe-js-001), [FE-JS-008](#fe-js-008), [FE-JS-009](#fe-js-009), [FE-TS-001](#fe-ts-001), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-empty`, ESLint `no-restricted-syntax`, typescript-eslint `@typescript-eslint/only-throw-error` (Partial (with tests / review))
- **Keywords**: swallowed error · empty catch · error reporting · silent failure
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-002 →](../guide/ch04#fe-js-002)

### FE-JS-003 — Define snapshot timing and mutation ownership {#fe-js-003}

Capture submission values before deferral. Do not sort a borrowed array in place or mutate nested references shared with another view.

- **ID**: `FE-JS-003` (`fejs003`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-CMP-004](#fe-cmp-004), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: closure · lexical scope · mutation · shallow copy · sort in place
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-003 →](../guide/ch04#fe-js-003)

### FE-JS-004 — Bound how many tasks start at once; do not start everything then group the waiting {#fe-js-004}

Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006.

- **ID**: `FE-JS-004` (`fejs004`) · **Level**: Recommended · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-JS-002](#fe-js-002), [FE-PERF-002](#fe-perf-002), [FE-ASYNC-001](#fe-async-001), [FE-PERF-006](#fe-perf-006), [FE-JS-009](#fe-js-009)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: bounded concurrency · concurrency limit
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-004 →](../guide/ch04#fe-js-004)

### FE-JS-005 — Respect monetary precision and safe integer limits {#fe-js-005}

Agree on scale and rounding before computation. Check both inputs and results and preserve large identifiers as strings.

- **ID**: `FE-JS-005` (`fejs005`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-TS-002](#fe-ts-002), [FE-GEN-002](#fe-gen-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-loss-of-precision` (Partial (with tests / review))
- **Keywords**: currency precision · floating point · safe integer · rounding · large ID
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-005 →](../guide/ch04#fe-js-005)

### FE-JS-006 — Keep dates, instants and zoned schedules distinct {#fe-js-006}

Preserve date-only values without a zone shift. Exchange instants with an offset or explicit epoch unit and use the business time zone for display.

- **ID**: `FE-JS-006` (`fejs006`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-SSR-001](#fe-ssr-001), [FE-SSR-008](#fe-ssr-008), [FE-GEN-002](#fe-gen-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: date-only · time zone · timestamp · daylight saving · calendar day
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-006 →](../guide/ch04#fe-js-006)

### FE-JS-007 — Give module resources an explicit owner {#fe-js-007}

Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer.

- **ID**: `FE-JS-007` (`fejs007`) · **Level**: Recommended · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-PERF-003](#fe-perf-003), [FE-SSR-001](#fe-ssr-001), [FE-SSR-008](#fe-ssr-008), [FE-GEN-003](#fe-gen-003)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: module side effects · initialization · import time · dispose · subscription
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-007 →](../guide/ch04#fe-js-007)

### FE-JS-008 — Use strict equality by default; reserve == null for ordinary business values {#fe-js-008}

Use strict equality by default. Ordinary nullish checks exclude document.all from their domain. ESLint smart exemptions do not guarantee coercion-free comparisons.

- **ID**: `FE-JS-008` (`fejs008`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-JS-002](#fe-js-002), [FE-JS-009](#fe-js-009), [FE-TS-001](#fe-ts-001), [FE-GEN-001](#fe-gen-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `eqeqeq` (Partial (with tests / review))
- **Keywords**: strict equality · eqeqeq smart · type coercion · nullish check · document.all
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-008 →](../guide/ch04#fe-js-008)

### FE-JS-009 — Choose Promise concurrency combinators by business semantics and handle every rejection explicitly {#fe-js-009}

Handle concurrent Promise failures explicitly: Promise.all when every result is required, Promise.allSettled with every rejected entry inspected when partial success is acceptable. Never pass an async executor to new Promise.

- **ID**: `FE-JS-009` (`fejs009`) · **Level**: Mandatory · **Chapter**: Ch04 (Modern JavaScript Syntax and Runtime Mechanics) · **Domain**: `JS`
- **Related rules**: [FE-JS-002](#fe-js-002), [FE-JS-008](#fe-js-008), [FE-ASYNC-001](#fe-async-001), [FE-JS-004](#fe-js-004), [FE-TS-001](#fe-ts-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: ESLint `no-async-promise-executor` (Partial (with tests / review))
- **Keywords**: promise concurrency · promise all · promise allSettled · concurrent rejection · partial success
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-JS-009 →](../guide/ch04#fe-js-009)

### FE-TS-001 — Explicitly handle Promise resolutions and rejections with type-aware linting {#fe-ts-001}

Handle every Promise via await, return, or explicit error handling rather than leaving floating Promises or discarding them with void, enforced with @typescript-eslint/no-floating-promises (ignoreVoid: false).

- **ID**: `FE-TS-001` (`fets001`) · **Level**: Mandatory · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Related rules**: [FE-JS-001](#fe-js-001), [FE-API-001](#fe-api-001), [FE-ASYNC-001](#fe-async-001), [FE-JS-002](#fe-js-002), [FE-JS-009](#fe-js-009)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict)
- **Verification**: typescript-eslint `@typescript-eslint/no-floating-promises`, typescript-eslint `@typescript-eslint/no-misused-promises`, typescript-eslint `@typescript-eslint/await-thenable` (Partial (with tests / review))
- **Keywords**: floating promises · unhandled rejection · no-floating-promises · ignoreVoid · typescript-eslint
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-001 →](../guide/ch05#fe-ts-001)

### FE-TS-002 — Narrow unknown external data with discriminated unions and disallow explicit any escape hatches {#fe-ts-002}

Type untrusted external or dynamic payloads as unknown, model mutually exclusive domain states with discriminated unions and exhaustive narrowing, and forbid explicit any annotations in application code.

- **ID**: `FE-TS-002` (`fets002`) · **Level**: Mandatory · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Related rules**: [FE-TS-001](#fe-ts-001), [FE-API-001](#fe-api-001), [FE-TS-003](#fe-ts-003), [FE-TS-005](#fe-ts-005)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0 (strict)
- **Verification**: typescript-eslint `@typescript-eslint/no-explicit-any`, ESLint `no-restricted-syntax`, typescript-eslint `@typescript-eslint/ban-ts-comment`, typescript-eslint `@typescript-eslint/switch-exhaustiveness-check`, typescript-eslint `@typescript-eslint/no-unsafe-assignment`, typescript-eslint `@typescript-eslint/no-unsafe-call`, typescript-eslint `@typescript-eslint/no-unsafe-member-access`, typescript-eslint `@typescript-eslint/no-unsafe-argument`, typescript-eslint `@typescript-eslint/no-unsafe-return` (Partial (with tests / review))
- **Keywords**: unknown type · no-explicit-any · type narrowing · discriminated union · exhaustiveness check · type predicate
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-002 →](../guide/ch05#fe-ts-002)

### FE-TS-003 — Check nullability in the real project before asserting {#fe-ts-003}

Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.

- **ID**: `FE-TS-003` (`fets003`) · **Level**: Mandatory · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Related rules**: [FE-TS-002](#fe-ts-002), [FE-GATE-002](#fe-gate-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/build/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3
- **Verification**: typescript-eslint `@typescript-eslint/no-non-null-assertion` (Partial (with tests / review))
- **Keywords**: strict mode · non-null assertion · strictNullChecks · noUncheckedIndexedAccess · tsconfig
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-003 →](../guide/ch05#fe-ts-003)

### FE-TS-004 — Encode omission, clearing and assignment separately {#fe-ts-004}

Build a patch by intent. Do not collapse an omitted field, a deliberate null and an empty string into one fallback.

- **ID**: `FE-TS-004` (`fets004`) · **Level**: Recommended · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Related rules**: [FE-TS-002](#fe-ts-002), [FE-GEN-001](#fe-gen-001), [FE-API-001](#fe-api-001), [FE-CMP-004](#fe-cmp-004)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3
- **Verification**: manual (Manual review only)
- **Keywords**: optional property · partial update · exactOptionalPropertyTypes · omitted field · null vs undefined
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-004 →](../guide/ch05#fe-ts-004)

### FE-TS-005 — Use type parameters for relationships callers need {#fe-ts-005}

Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship.

- **ID**: `FE-TS-005` (`fets005`) · **Level**: Recommended · **Chapter**: Ch05 (TypeScript Type System and Engineering Practices) · **Domain**: `TS`
- **Related rules**: [FE-TS-002](#fe-ts-002), [FE-GEN-004](#fe-gen-004), [FE-CMP-002](#fe-cmp-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript · Ver: TypeScript 6.0.3
- **Verification**: manual (Manual review only)
- **Keywords**: generic inference · type parameter · type gymnastics · decoder
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TS-005 →](../guide/ch05#fe-ts-005)

### FE-CMP-001 — Maintain a single source of truth by deriving computable data instead of storing redundant state copies {#fe-cmp-001}

Store only minimal canonical state as the single source of truth and derive filtered lists, counts, selections, and validation flags reactively on demand across frameworks rather than syncing duplicate state copies.

- **ID**: `FE-CMP-001` (`fecmp001`) · **Level**: Mandatory · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-REACT-003](#fe-react-003), [FE-VUE-001](#fe-vue-001), [FE-ANG-001](#fe-ang-001), [FE-SVELTE-001](#fe-svelte-001), [FE-CMP-003](#fe-cmp-003), [FE-CMP-004](#fe-cmp-004), [FE-CMP-005](#fe-cmp-005)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: single source of truth · derived state · redundant state · state drift · computed state · minimal state
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-001 →](../guide/ch06#fe-cmp-001)

### FE-CMP-002 — Keep components focused with unidirectional data flow contracts {#fe-cmp-002}

Design components around a single clear responsibility with explicit unidirectional input/output contracts, and never mutate parent-owned props in place. Reusing existing base components is governed by FE-AGT-002.

- **ID**: `FE-CMP-002` (`fecmp002`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-ARCH-001](#fe-arch-001), [FE-AGT-002](#fe-agt-002), [FE-CMP-004](#fe-cmp-004), [FE-TS-002](#fe-ts-002), [FE-REACT-005](#fe-react-005), [FE-VUE-001](#fe-vue-001), [FE-A11Y-001](#fe-a11y-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: typescript/javascript/html
- **Verification**: manual (Manual review only)
- **Keywords**: single responsibility · unidirectional data flow · component contract · immutable props
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-002 →](../guide/ch06#fe-cmp-002)

### FE-CMP-003 — Bind row state and actions to a stable identity {#fe-cmp-003}

Use stable keys and selected IDs. After reordering or filtering, derive the visible selection and verify the action target independently of its position.

- **ID**: `FE-CMP-003` (`fecmp003`) · **Level**: Mandatory · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-REACT-004](#fe-react-004), [FE-CMP-001](#fe-cmp-001), [FE-HTML-002](#fe-html-002), [FE-API-002](#fe-api-002), [FE-VUE-003](#fe-vue-003)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: eslint-plugin-vue `vue/require-v-for-key`, ESLint `no-restricted-syntax`, ESLint `lingxiao/no-index-key` (Partial (with tests / review))
- **Keywords**: stable key · row identity · bulk selection · selection drift · virtual list
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-003 →](../guide/ch06#fe-cmp-003)

### FE-CMP-004 — Separate controlled values from versioned drafts {#fe-cmp-004}

Choose an owner for each field. Initialize a draft once per editing session and reconcile background changes without overwriting dirty input.

- **ID**: `FE-CMP-004` (`fecmp004`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-CMP-002](#fe-cmp-002), [FE-UX-002](#fe-ux-002), [FE-API-002](#fe-api-002), [FE-CMP-007](#fe-cmp-007), [FE-VUE-004](#fe-vue-004)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: controlled input · uncontrolled · default value · dirty draft · prop refresh overwrites draft · background refresh
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-004 →](../guide/ch06#fe-cmp-004)

### FE-CMP-005 — Key cached results by scope and invalidate affected views {#fe-cmp-005}

Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.

- **ID**: `FE-CMP-005` (`fecmp005`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-CMP-006](#fe-cmp-006), [FE-CMP-001](#fe-cmp-001), [FE-ASYNC-001](#fe-async-001), [FE-SSR-001](#fe-ssr-001), [FE-CMP-007](#fe-cmp-007)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: cache invalidation · query key · refetch · stale count · account switch
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-005 →](../guide/ch06#fe-cmp-005)

### FE-CMP-006 — Reconcile optimistic changes by operation {#fe-cmp-006}

Keep confirmed data separate from pending intent. Revert only the rejected operation and reconcile unknown outcomes before retrying.

- **ID**: `FE-CMP-006` (`fecmp006`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-CMP-005](#fe-cmp-005), [FE-API-002](#fe-api-002), [FE-ASYNC-001](#fe-async-001), [FE-UX-001](#fe-ux-001), [FE-CMP-007](#fe-cmp-007)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: optimistic update · rollback · unknown outcome · reconciliation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-006 →](../guide/ch06#fe-cmp-006)

### FE-CMP-007 — Surface optimistic rollback and conflicts for the user to resolve instead of silently reverting {#fe-cmp-007}

Mark optimistic values as pending, roll back only your own fields while preserving user input, and present version conflicts as an explicit choice.

- **ID**: `FE-CMP-007` (`fecmp007`) · **Level**: Recommended · **Chapter**: Ch06 (Component Design, State Management, and Data Flow) · **Domain**: `CMP`
- **Related rules**: [FE-CMP-004](#fe-cmp-004), [FE-CMP-005](#fe-cmp-005), [FE-CMP-006](#fe-cmp-006), [FE-UX-001](#fe-ux-001), [FE-API-002](#fe-api-002), [FE-ASYNC-001](#fe-async-001), [FE-A11Y-002](#fe-a11y-002), [FE-A11Y-001](#fe-a11y-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: optimistic rollback · version conflict · conflict resolution UI · keep my changes · concurrent editing
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-CMP-007 →](../guide/ch06#fe-cmp-007)

### FE-REACT-001 — Keep React components and custom Hooks pure during rendering {#fe-react-001}

Keep React function components and custom Hooks idempotent and side-effect free during render: never mutate props, state, or external variables in place, and move external side effects to event handlers or Effects.

- **ID**: `FE-REACT-001` (`fereact001`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-CSS-006](#fe-css-006), [FE-A11Y-006](#fe-a11y-006), [FE-REACT-002](#fe-react-002), [FE-REACT-003](#fe-react-003), [FE-REACT-007](#fe-react-007), [FE-SSR-002](#fe-ssr-002)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/purity`, eslint-plugin-react-hooks `react-hooks/immutability`, eslint-plugin-react-hooks `react-hooks/globals`, eslint-plugin-react-hooks `react-hooks/set-state-in-render`, eslint-plugin-react-hooks `react-hooks/static-components` (Partial (with tests / review))
- **Keywords**: react render purity · idempotent render · immutable props · immutable state · side effects in render · local mutation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-001 →](../guide/ch07#fe-react-001)

### FE-REACT-002 — Follow the Rules of Hooks and distinguish the React 19 use() conditional exception {#fe-react-002}

Call traditional React Hooks only at the top level of React function components or custom Hooks, while accurately distinguishing React 19 use(Promise | Context) which may be called inside conditionals and loops.

- **ID**: `FE-REACT-002` (`fereact002`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-REACT-001](#fe-react-001), [FE-REACT-003](#fe-react-003), [FE-REACT-007](#fe-react-007), [FE-TS-001](#fe-ts-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/rules-of-hooks` (Partial (with tests / review))
- **Keywords**: rules of hooks · top-level hooks · react 19 use api · conditional use exception · custom hooks · suspense boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-002 →](../guide/ch07#fe-react-002)

### FE-REACT-003 — Use useEffect only to synchronize with external systems, not for derived values or event responses {#fe-react-003}

Use effects for external synchronization, derive values during render and submit writes from event handlers. Isolate detail state by record with key. Exhaustive dependencies and cleanup are mandatory under FE-REACT-007.

- **ID**: `FE-REACT-003` (`fereact003`) · **Level**: Recommended · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-CMP-005](#fe-cmp-005), [FE-CMP-001](#fe-cmp-001), [FE-ASYNC-001](#fe-async-001), [FE-PERF-003](#fe-perf-003), [FE-REACT-001](#fe-react-001), [FE-SSR-001](#fe-ssr-001), [FE-REACT-007](#fe-react-007)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/no-deriving-state-in-effects` (Partial (with tests / review))
- **Keywords**: useEffect · external system sync · derived state · event handler · you might not need an effect
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-003 →](../guide/ch07#fe-react-003)

### FE-REACT-004 — Tie React draft state to component type and sibling keys {#fe-react-004}

Keep component types stable and key editable rows by persistent IDs. Decide what survives removal before resetting a subtree.

- **ID**: `FE-REACT-004` (`fereact004`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-CMP-003](#fe-cmp-003), [FE-CMP-004](#fe-cmp-004), [FE-CMP-001](#fe-cmp-001), [FE-REACT-003](#fe-react-003), [FE-REACT-007](#fe-react-007), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: react row identity · preserve draft · key reset · nested component
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-004 →](../guide/ch07#fe-react-004)

### FE-REACT-005 — Update controlled React inputs synchronously and defer expensive results separately {#fe-react-005}

Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself.

- **ID**: `FE-REACT-005` (`fereact005`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-CMP-004](#fe-cmp-004), [FE-REACT-004](#fe-react-004), [FE-CMP-002](#fe-cmp-002), [FE-ASYNC-001](#fe-async-001), [FE-VUE-001](#fe-vue-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: controlled input · uncontrolled input · caret jump · checked · useDeferredValue
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-005 →](../guide/ch07#fe-react-005)

### FE-REACT-006 — Profile slow React children before introducing memo {#fe-react-006}

Measure a representative interaction and compare render costs. Include function props in custom comparisons to avoid stale event closures.

- **ID**: `FE-REACT-006` (`fereact006`) · **Level**: Reference · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-REACT-001](#fe-react-001), [FE-PERF-002](#fe-perf-002), [FE-CMP-001](#fe-cmp-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: React memo · stale callback · custom comparator · render profiling
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-006 →](../guide/ch07#fe-react-006)

### FE-REACT-007 — Declare exhaustive useEffect dependencies and return symmetric cleanup {#fe-react-007}

Declare all reactive dependencies an effect reads and clean up listeners, timers, subscriptions and pending requests symmetrically, so stale closures and leaks cannot survive unmount or parameter changes.

- **ID**: `FE-REACT-007` (`fereact007`) · **Level**: Mandatory · **Chapter**: Ch07 (React Specific Guidelines) · **Domain**: `REACT`
- **Related rules**: [FE-REACT-003](#fe-react-003), [FE-ASYNC-001](#fe-async-001), [FE-PERF-003](#fe-perf-003), [FE-REACT-001](#fe-react-001), [FE-REACT-002](#fe-react-002), [FE-SSR-008](#fe-ssr-008)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-react-hooks `react-hooks/exhaustive-deps` (Partial (with tests / review))
- **Keywords**: useEffect dependencies · exhaustive deps · effect cleanup · abort controller · stale closure · useEffectEvent
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-REACT-007 →](../guide/ch07#fe-react-007)

### FE-VUE-001 — Keep Vue computed properties side-effect free and enforce unidirectional Props with explicit Emits {#fe-vue-001}

Keep Vue 3 computed getters pure without mutating external reactive state or input arrays, never mutate parent props inside child components, and emit state change intents via typed defineEmits or defineModel.

- **ID**: `FE-VUE-001` (`fevue001`) · **Level**: Mandatory · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-CMP-002](#fe-cmp-002), [FE-VUE-002](#fe-vue-002), [FE-VUE-004](#fe-vue-004), [FE-REACT-005](#fe-react-005)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-vue `vue/no-side-effects-in-computed-properties`, eslint-plugin-vue `vue/no-mutating-props`, eslint-plugin-vue `vue/no-async-in-computed-properties` (Partial (with tests / review))
- **Keywords**: vue computed purity · no mutating props · unidirectional data flow · defineEmits · defineModel · side-effect free getter
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-001 →](../guide/ch08#fe-vue-001)

### FE-VUE-002 — Register synchronous cleanup callbacks and guard every async commit point in Vue watch and watchEffect {#fe-vue-002}

Register cleanup callbacks before the first await in Vue watch/watchEffect—using Vue 3.5+ onWatcherCleanup in 3.5+ modules or the onCleanup callback parameter in Vue 3.0-3.4 compatible modules—and validate unknown payloads plus active flags at every async commit point.

- **ID**: `FE-VUE-002` (`fevue002`) · **Level**: Mandatory · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Related rules**: [FE-ASYNC-001](#fe-async-001), [FE-API-001](#fe-api-001), [FE-PERF-003](#fe-perf-003), [FE-VUE-001](#fe-vue-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: vue watcher cleanup · onWatcherCleanup · onCleanup · synchronous cleanup registration · abort stale request · watchEffect teardown
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-002 →](../guide/ch08#fe-vue-002)

### FE-VUE-003 — Key Vue row groups and pass stable row props {#fe-vue-003}

Key the template when a record renders multiple siblings. Derive row-specific flags in the parent before optimizing large lists.

- **ID**: `FE-VUE-003` (`fevue003`) · **Level**: Recommended · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Related rules**: [FE-VUE-001](#fe-vue-001), [FE-CMP-001](#fe-cmp-001), [FE-PERF-002](#fe-perf-002), [FE-CMP-003](#fe-cmp-003)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-vue `vue/require-v-for-key` (Partial (with tests / review))
- **Keywords**: template v-for · keyed fragments · Vue props stability
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-003 →](../guide/ch08#fe-vue-003)

### FE-VUE-004 — Initialize named Vue models in the parent {#fe-vue-004}

Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value.

- **ID**: `FE-VUE-004` (`fevue004`) · **Level**: Recommended · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Related rules**: [FE-VUE-001](#fe-vue-001), [FE-UX-002](#fe-ux-002), [FE-CMP-002](#fe-cmp-002), [FE-CMP-004](#fe-cmp-004)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: defineModel · named v-model · model default desync · update event
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-004 →](../guide/ch08#fe-vue-004)

### FE-VUE-005 — Pause view-owned work when a Vue KeepAlive instance deactivates {#fe-vue-005}

Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation.

- **ID**: `FE-VUE-005` (`fevue005`) · **Level**: Recommended · **Chapter**: Ch08 (Vue Specific Guidelines) · **Domain**: `VUE`
- **Related rules**: [FE-VUE-002](#fe-vue-002), [FE-PERF-003](#fe-perf-003), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: KeepAlive · onActivated · onDeactivated · cached instance
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-VUE-005 →](../guide/ch08#fe-vue-005)

### FE-ANG-001 — Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect() {#fe-ang-001}

Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.

- **ID**: `FE-ANG-001` (`feang001`) · **Level**: Mandatory · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-ANG-002](#fe-ang-002), [FE-ANG-006](#fe-ang-006)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)
- **Verification**: manual (Manual review only)
- **Keywords**: angular signals · computed signal · effect side effects · cascading signal writes · linkedSignal · asReadonly
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-001 →](../guide/ch09#fe-ang-001)

### FE-ANG-002 — Manage subscription and resource teardown with Dependency Injection and DestroyRef {#fe-ang-002}

Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately. Strict template checking is FE-ANG-006; the Angular 22 toolchain matrix is FE-ENG-001.

- **ID**: `FE-ANG-002` (`feang002`) · **Level**: Mandatory · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-PERF-003](#fe-perf-003), [FE-ANG-001](#fe-ang-001), [FE-TS-002](#fe-ts-002), [FE-ANG-006](#fe-ang-006), [FE-ENG-001](#fe-eng-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)
- **Verification**: type + browser + manual (Partial (with tests / review))
- **Keywords**: DestroyRef · takeUntilDestroyed · injection context · subscription teardown
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-002 →](../guide/ch09#fe-ang-002)

### FE-ANG-003 — Track Angular @for views by row identity and reset editors explicitly {#fe-ang-003}

Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor.

- **ID**: `FE-ANG-003` (`feang003`) · **Level**: Recommended · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-ANG-001](#fe-ang-001), [FE-CMP-001](#fe-cmp-001), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: Angular @for track · duplicate keys · view reuse · line identity
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-003 →](../guide/ch09#fe-ang-003)

### FE-ANG-004 — Use Angular model for editable values and a separate output for confirmation {#fe-ang-004}

Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation.

- **ID**: `FE-ANG-004` (`feang004`) · **Level**: Recommended · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-ANG-001](#fe-ang-001), [FE-CMP-002](#fe-cmp-002), [FE-API-002](#fe-api-002)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: Angular model input · two-way binding · valueChange · writable signal
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-004 →](../guide/ch09#fe-ang-004)

### FE-ANG-005 — Switch Angular reads to the latest request and recover inside the inner stream {#fe-ang-005}

Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription.

- **ID**: `FE-ANG-005` (`feang005`) · **Level**: Recommended · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-ANG-002](#fe-ang-002), [FE-API-001](#fe-api-001), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: switchMap · catchError · RxJS cancellation · HttpClient · search after error
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-005 →](../guide/ch09#fe-ang-005)

### FE-ANG-006 — Enable strict template type checking in Angular projects {#fe-ang-006}

Enable strictTemplates and strictInjectionParameters in angularCompilerOptions together with TypeScript strict mode; do not disable strict template checks to accommodate legacy template errors.

- **ID**: `FE-ANG-006` (`feang006`) · **Level**: Mandatory · **Chapter**: Ch09 (Angular Specific Guidelines) · **Domain**: `ANG`
- **Related rules**: [FE-ANG-002](#fe-ang-002), [FE-TS-002](#fe-ts-002), [FE-ENG-001](#fe-eng-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript · Ver: TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0)
- **Verification**: type + manual (Partial (with tests / review))
- **Keywords**: strictTemplates · strict template checking · strictInjectionParameters · angular compiler baseline
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ANG-006 →](../guide/ch09#fe-ang-006)

### FE-SVELTE-001 — Model reactive state with $state and pure $derived in Svelte 5 Runes mode without mixing legacy $: syntax {#fe-svelte-001}

Use Svelte 5 Runes ($state, $props, and pure side-effect-free $derived/$derived.by) for reactive state and derivations, and never mix Runes with legacy Svelte 4 $: reactive statements or export let in the same component.

- **ID**: `FE-SVELTE-001` (`fesvelte001`) · **Level**: Mandatory · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Related rules**: [FE-CMP-001](#fe-cmp-001), [FE-SVELTE-002](#fe-svelte-002)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: svelte 5 runes · $state · $derived · legacy reactive statements · runes mode boundary · pure derivation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-001 →](../guide/ch10#fe-svelte-001)

### FE-SVELTE-002 — Use Svelte 5 $effect only for external side effects with teardown cleanup, never for derivable state {#fe-svelte-002}

Use Svelte 5 $effect for external systems. Track dependencies synchronously and return teardown for resources and pending work. Derive values with $derived and distinguish pending data from an empty result.

- **ID**: `FE-SVELTE-002` (`fesvelte002`) · **Level**: Mandatory · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Related rules**: [FE-SVELTE-001](#fe-svelte-001), [FE-PERF-003](#fe-perf-003), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: svelte $effect · effect teardown · no derived state in effect · synchronous dependency tracking · external side effects · abort controller
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-002 →](../guide/ch10#fe-svelte-002)

### FE-SVELTE-003 — Preserve Svelte rows with keyed each and scope resets with key blocks {#fe-svelte-003}

Use a stable per-row key for moves and a key block only where a changed identity should destroy and recreate local state.

- **ID**: `FE-SVELTE-003` (`fesvelte003`) · **Level**: Recommended · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Related rules**: [FE-SVELTE-002](#fe-svelte-002), [FE-PERF-003](#fe-perf-003), [FE-REACT-004](#fe-react-004)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: eslint-plugin-svelte `svelte/require-each-key` (Partial (with tests / review))
- **Keywords**: keyed each · Svelte key block · remount preview
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-003 →](../guide/ch10#fe-svelte-003)

### FE-SVELTE-004 — Opt into Svelte bindings only for shared editable values {#fe-svelte-004}

Expose a narrow bindable value for an input. Keep cancellation separate from submitted state and send explicit commands through callbacks.

- **ID**: `FE-SVELTE-004` (`fesvelte004`) · **Level**: Recommended · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Related rules**: [FE-SVELTE-001](#fe-svelte-001), [FE-CMP-002](#fe-cmp-002), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: $bindable · Svelte callback props · cancel edit · prop ownership
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-004 →](../guide/ch10#fe-svelte-004)

### FE-SVELTE-005 — Use $state.raw for measured bulk reads with replacement updates {#fe-svelte-005}

Use raw state for replace-only snapshots when proxy overhead matters. Keep frequently edited fields reactive and reassign the container on changes.

- **ID**: `FE-SVELTE-005` (`fesvelte005`) · **Level**: Reference · **Chapter**: Ch10 (Svelte Specific Guidelines) · **Domain**: `SVELTE`
- **Related rules**: [FE-SVELTE-001](#fe-svelte-001), [FE-PERF-002](#fe-perf-002), [FE-CMP-001](#fe-cmp-001)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: $state.raw · replace snapshot · Svelte deep reactivity
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SVELTE-005 →](../guide/ch10#fe-svelte-005)

### FE-SSR-001 — Isolate per-request server state from module globals and check the browser-bound data boundary {#fe-ssr-001}

Never store per-request or per-user mutable state in shared server module globals, and intersect authorized fields with client-needed fields before anything is sent to the browser.

- **ID**: `FE-SSR-001` (`fessr001`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-002](#fe-ssr-002), [FE-SSR-003](#fe-ssr-003), [FE-SSR-004](#fe-ssr-004), [FE-SEC-002](#fe-sec-002), [FE-SSR-008](#fe-ssr-008)
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: ssr request isolation · server module global state · cross-user data leak · universal rendering · browser-bound data boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-001 →](../guide/ch11#fe-ssr-001)

### FE-SSR-002 — Default to Server Components in Next.js App Router and keep 'use client' boundaries at interactive leaf nodes {#fe-ssr-002}

In Next.js 16 App Router, keep layouts and pages as Server Components by default, push 'use client' down to minimal interactive leaves, pass only serializable minimized props across the network boundary, and distinguish App Router from Pages Router.

- **ID**: `FE-SSR-002` (`fessr002`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-001](#fe-ssr-001), [FE-SSR-008](#fe-ssr-008), [FE-REACT-001](#fe-react-001), [FE-SEC-002](#fe-sec-002)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: nextjs app router · react server components · use client boundary · props serialization · server-only guard · pages router distinction
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-002 →](../guide/ch11#fe-ssr-002)

### FE-SSR-003 — Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads {#fe-ssr-003}

Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later.

- **ID**: `FE-SSR-003` (`fessr003`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-001](#fe-ssr-001), [FE-SSR-008](#fe-ssr-008), [FE-VUE-002](#fe-vue-002), [FE-API-001](#fe-api-001), [FE-API-002](#fe-api-002), [FE-SSR-007](#fe-ssr-007)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: nuxt 4 data fetching · useFetch · useAsyncData · ssr payload reuse · double fetching · shared state · reactive keys · $fetch boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-003 →](../guide/ch11#fe-ssr-003)

### FE-SSR-004 — Forbid shared server module user state in SvelteKit and isolate page state via load functions and Svelte Context {#fe-ssr-004}

Never store per-user or per-request state in shared server module variables or module-level stores/runes in SvelteKit 3; return isolated data from pure load functions and share reactive tree state via Svelte Context without stale initial-prop capture.

- **ID**: `FE-SSR-004` (`fessr004`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-001](#fe-ssr-001), [FE-SVELTE-001](#fe-svelte-001), [FE-SEC-002](#fe-sec-002), [FE-API-001](#fe-api-001), [FE-ENG-003](#fe-eng-003)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: type + browser + manual (Partial (with tests / review))
- **Keywords**: sveltekit state management · no shared server state · load function isolation · svelte context · setContext getContext · svelte 5 runes ssr
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-004 →](../guide/ch11#fe-ssr-004)

### FE-SSR-005 — Separate request reuse, shared caches and personal page state {#fe-ssr-005}

Check each cache boundary for personalized HTML and navigation payloads. Isolate account changes independently of HTTP response directives.

- **ID**: `FE-SSR-005` (`fessr005`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-001](#fe-ssr-001), [FE-SSR-007](#fe-ssr-007), [FE-SEC-002](#fe-sec-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: SSR cache isolation · cross-user data · private cache · no-store · account switch
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-005 →](../guide/ch11#fe-ssr-005)

### FE-SSR-006 — Resolve Next.js page parameters before using a navigation target {#fe-ssr-006}

Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading.

- **ID**: `FE-SSR-006` (`fessr006`) · **Level**: Recommended · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-002](#fe-ssr-002), [FE-REACT-002](#fe-react-002), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: Next.js searchParams · loading.tsx · route segment · interruptible navigation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-006 →](../guide/ch11#fe-ssr-006)

### FE-SSR-007 — Refresh dependent SSR views after a confirmed write {#fe-ssr-007}

Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures.

- **ID**: `FE-SSR-007` (`fessr007`) · **Level**: Recommended · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-003](#fe-ssr-003), [FE-SSR-004](#fe-ssr-004), [FE-API-002](#fe-api-002), [FE-UX-001](#fe-ux-001), [FE-SSR-001](#fe-ssr-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: stale list after save · invalidate · refreshNuxtData · revalidatePath · read after write
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-007 →](../guide/ch11#fe-ssr-007)

### FE-SSR-008 — Keep SSR first paint and first client hydration output deterministically identical {#fe-ssr-008}

Keep initial SSR HTML deterministic so client hydration matches without mismatch warnings: no random values, wall-clock reads, or browser-only branches in the first synchronous render.

- **ID**: `FE-SSR-008` (`fessr008`) · **Level**: Mandatory · **Chapter**: Ch11 (Next.js, Nuxt, SvelteKit, and Server-Side Rendering) · **Domain**: `SSR`
- **Related rules**: [FE-SSR-001](#fe-ssr-001), [FE-SSR-002](#fe-ssr-002), [FE-SSR-003](#fe-ssr-003), [FE-SSR-004](#fe-ssr-004)
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/hydration/client-runtime · Lang: typescript/javascript · Ver: TypeScript 6.0 / ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: hydration mismatch · deterministic rendering · ssr first paint · hydration consistency
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SSR-008 →](../guide/ch11#fe-ssr-008)

### FE-API-001 — Validate HTTP outcomes and runtime data contracts before consuming external responses {#fe-api-001}

Separate Request construction errors, AbortSignal custom reasons, opaque fetch transport failures, HTTP status and media type checks, body-read errors, invalid JSON, and Schema-aligned runtime validation without relying on TypeScript type assertions or error-message regexes.

- **ID**: `FE-API-001` (`feapi001`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-TS-001](#fe-ts-001), [FE-ASYNC-001](#fe-async-001), [FE-UX-001](#fe-ux-001), [FE-API-004](#fe-api-004), [FE-API-005](#fe-api-005), [FE-API-008](#fe-api-008), [FE-API-002](#fe-api-002), [FE-JS-001](#fe-js-001)
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: type + unit + browser + manual (Partial (with tests / review))
- **Keywords**: data contract · runtime validation · fetch response · Content-Type · media type · request construction · abort reason · body read error · type narrowing · invalid json · type assertion
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-001 →](../guide/ch12#fe-api-001)

### FE-API-002 — Guard non-idempotent write operations against duplicate submission, enforce explicit timeouts, and forbid blind retries {#fe-api-002}

Lock before awaiting writes, bound headers and body reads, verify status and receipt together, and treat cancellation after dispatch as an uncertain outcome. Never blindly retry.

- **ID**: `FE-API-002` (`feapi002`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-ASYNC-001](#fe-async-001), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser/node/worker/universal · Phases: ssr/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: duplicate submission guard · non-idempotent mutation · request timeout · body read timeout · no blind retry · idempotency key · outcome uncertain · abortsignal
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-002 →](../guide/ch12#fe-api-002)

### FE-API-003 — Keep filters, ordering and continuation tokens in the same query {#fe-api-003}

Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages.

- **ID**: `FE-API-003` (`feapi003`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-ASYNC-001](#fe-async-001), [FE-UX-005](#fe-ux-005), [FE-API-001](#fe-api-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: cursor pagination · query filters · sort order · page token · empty page
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-003 →](../guide/ch12#fe-api-003)

### FE-API-004 — Preserve IDs, money, enum values and field presence on the wire {#fe-api-004}

Agree on units, precision and omitted versus null fields. Keep identifiers lossless and handle unknown enum values before offering actions.

- **ID**: `FE-API-004` (`feapi004`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-GEN-001](#fe-gen-001), [FE-TS-002](#fe-ts-002)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: integer precision · wire contract · unknown enum · patch semantics · missing fields
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-004 →](../guide/ch12#fe-api-004)

### FE-API-005 — Distinguish authentication failures from denied access {#fe-api-005}

Refresh credentials only under an explicit contract. Bound replays, ignore responses from earlier sessions and never resend a write as a different user.

- **ID**: `FE-API-005` (`feapi005`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-002](#fe-api-002), [FE-ASYNC-001](#fe-async-001), [FE-SEC-004](#fe-sec-004), [FE-UX-001](#fe-ux-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: session expiry · unauthorized · forbidden · token refresh · permission denied
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-005 →](../guide/ch12#fe-api-005)

### FE-API-006 — Reconcile batch writes against the submitted IDs {#fe-api-006}

Match each item to the original submission. Separate confirmed success, explicit rejection, pending work and unknown outcomes before offering recovery.

- **ID**: `FE-API-006` (`feapi006`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-UX-005](#fe-ux-005), [FE-API-002](#fe-api-002), [FE-API-001](#fe-api-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: partial success · batch update · item reconciliation · pending job · failed rows
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-006 →](../guide/ch12#fe-api-006)

### FE-API-007 — Track uploads through transfer, processing and availability {#fe-api-007}

Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used.

- **ID**: `FE-API-007` (`feapi007`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-006](#fe-api-006), [FE-API-002](#fe-api-002), [FE-SEC-005](#fe-sec-005), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: file upload · multipart boundary · attachment · upload cancellation · resumable upload
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-007 →](../guide/ch12#fe-api-007)

### FE-API-008 — Validate the file response and release temporary download URLs {#fe-api-008}

Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal.

- **ID**: `FE-API-008` (`feapi008`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-SEC-005](#fe-sec-005), [FE-PERF-003](#fe-perf-003), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/html
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: file download · export report · blob URL · revokeObjectURL · file preview
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-008 →](../guide/ch12#fe-api-008)

### FE-API-009 — Queue offline writes durably and reconcile each one after reconnecting {#fe-api-009}

Persist queueable writes in an outbox with idempotency keys, flush on multiple triggers, and reconcile unknown outcomes instead of blindly resending.

- **ID**: `FE-API-009` (`feapi009`) · **Level**: Recommended · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `API`
- **Related rules**: [FE-API-002](#fe-api-002), [FE-API-005](#fe-api-005), [FE-API-006](#fe-api-006), [FE-CMP-006](#fe-cmp-006), [FE-CMP-007](#fe-cmp-007)
- **Scope**: Hosts: browser/worker · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: offline queue · outbox · reconnect reconciliation · pending sync · background sync
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-API-009 →](../guide/ch12#fe-api-009)

### FE-ASYNC-001 — Prevent stale asynchronous responses from overwriting active view state {#fe-async-001}

In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.

- **ID**: `FE-ASYNC-001` (`feasync001`) · **Level**: Mandatory · **Chapter**: Ch12 (Networking, API Contracts, Error Handling, and Backend Integration) · **Domain**: `ASYNC`
- **Related rules**: [FE-API-001](#fe-api-001), [FE-UX-001](#fe-ux-001), [FE-TEST-001](#fe-test-001), [FE-API-002](#fe-api-002), [FE-VUE-002](#fe-vue-002)
- **Scope**: Hosts: browser/universal · Phases: client-runtime/test · Lang: typescript/javascript · Ver: ES2022+
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: race condition · stale response · out-of-order async · abort controller · request sequence · loading state
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ASYNC-001 →](../guide/ch12#fe-async-001)

### FE-A11Y-001 — Ensure core interactions are keyboard operable with visible focus indicators {#fe-a11y-001}

Prefer native controls, preserve keyboard activation and logical Tab order, and keep focus visible and free of keyboard traps under WCAG 2.2. Follow the APG modal dialog pattern by wrapping Tab and Shift+Tab within the dialog and allowing Escape to close it. Restore focus to the trigger or a logical next target if it disappears.

- **ID**: `FE-A11Y-001` (`fea11y001`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-A11Y-002](#fe-a11y-002), [FE-UX-001](#fe-ux-001), [FE-A11Y-003](#fe-a11y-003), [FE-A11Y-004](#fe-a11y-004), [FE-A11Y-005](#fe-a11y-005), [FE-A11Y-006](#fe-a11y-006), [FE-HTML-002](#fe-html-002), [FE-A11Y-007](#fe-a11y-007), [FE-A11Y-008](#fe-a11y-008), [FE-UX-006](#fe-ux-006)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/typescript/javascript
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: modal dialog · keyboard navigation · focus visible · focus management · accessibility · wcag 2.2 · keyboard trap · native controls
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-001 →](../guide/ch13#fe-a11y-001)

### FE-A11Y-002 — Ensure displayed important status messages are programmatically determinable by assistive technologies {#fe-a11y-002}

Expose result counts, loading states, empty-result feedback, and request failures via appropriate ARIA status/alert semantics without stealing focus or causing noisy duplicate announcements.

- **ID**: `FE-A11Y-002` (`fea11y002`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-UX-001](#fe-ux-001), [FE-A11Y-001](#fe-a11y-001), [FE-AGT-001](#fe-agt-001), [FE-A11Y-006](#fe-a11y-006), [FE-HTML-002](#fe-html-002), [FE-UX-002](#fe-ux-002), [FE-UX-008](#fe-ux-008)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: status messages · assistive technology · aria-live · role status · role alert · wcag 4.1.3
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-002 →](../guide/ch13#fe-a11y-002)

### FE-A11Y-003 — Support reflow without two-dimensional scrolling at 320 CSS pixels {#fe-a11y-003}

Design vertical-scrolling core pages to reflow cleanly down to 320 CSS pixels without horizontal overflow or lost functionality per WCAG 2.2 SC 1.4.10, using fluid Flex/Grid layouts with overflow guards. Reduced-motion handling is FE-A11Y-009.

- **ID**: `FE-A11Y-003` (`fea11y003`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-CSS-002](#fe-css-002), [FE-A11Y-001](#fe-a11y-001), [FE-UX-001](#fe-ux-001), [FE-A11Y-007](#fe-a11y-007), [FE-A11Y-008](#fe-a11y-008), [FE-UX-007](#fe-ux-007), [FE-A11Y-009](#fe-a11y-009), [FE-CSS-004](#fe-css-004)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: reflow · 320px viewport · two-dimensional scrolling · horizontal overflow · css grid flexbox · wcag 1.4.10 · responsive accessibility
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-003 →](../guide/ch13#fe-a11y-003)

### FE-A11Y-004 — Distinguish command menus, selects and editable comboboxes {#fe-a11y-004}

Choose semantics from the task. Keep menu commands, persistent selections and editable suggestions distinct, with matching focus, keyboard and dismissal behavior.

- **ID**: `FE-A11Y-004` (`fea11y004`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-ASYNC-001](#fe-async-001), [FE-HTML-002](#fe-html-002)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: menu button · dropdown · combobox · autocomplete · keyboard navigation
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-004 →](../guide/ch13#fe-a11y-004)

### FE-A11Y-005 — Separate tab focus, activation and panel loading {#fe-a11y-005}

Use one tab stop to enter a tab list and arrow keys to explore it. Activate slow panels explicitly and keep selection, panel visibility and focus in sync.

- **ID**: `FE-A11Y-005` (`fea11y005`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-A11Y-006](#fe-a11y-006), [FE-HTML-002](#fe-html-002), [FE-CSS-006](#fe-css-006), [FE-ASYNC-001](#fe-async-001), [FE-UX-008](#fe-ux-008)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: tabs · tablist · manual activation · arrow keys · tabpanel
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-005 →](../guide/ch13#fe-a11y-005)

### FE-A11Y-006 — Do not distinguish state by color alone; keep contrast clear in every theme {#fe-a11y-006}

Distinguish state with text or shape in addition to color, and check text and non-text contrast under each supported theme. Accessible names and programmatic state exposure are covered by FE-HTML-002.

- **ID**: `FE-A11Y-006` (`fea11y006`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-A11Y-002](#fe-a11y-002), [FE-CSS-003](#fe-css-003), [FE-UX-007](#fe-ux-007), [FE-A11Y-005](#fe-a11y-005), [FE-UX-003](#fe-ux-003), [FE-HTML-002](#fe-html-002)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css
- **Verification**: manual (Manual review only)
- **Keywords**: contrast ratio · dark mode · use of color · non-text contrast
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-006 →](../guide/ch13#fe-a11y-006)

### FE-A11Y-007 — Keep touch targets usable when the virtual keyboard opens {#fe-a11y-007}

Check target size or spacing, provide a non-drag alternative and verify the active field, errors and submit controls on a real phone.

- **ID**: `FE-A11Y-007` (`fea11y007`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-003](#fe-a11y-003), [FE-A11Y-001](#fe-a11y-001), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: touch target · virtual keyboard · mobile form · dragging alternative · sticky footer
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-007 →](../guide/ch13#fe-a11y-007)

### FE-A11Y-008 — Choose drawer focus behavior based on background availability {#fe-a11y-008}

Use modal behavior only when background interaction is blocked. Keep non-modal panels reachable without trapping focus and return focus safely on dismissal.

- **ID**: `FE-A11Y-008` (`fea11y008`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-001](#fe-a11y-001), [FE-UX-004](#fe-ux-004), [FE-A11Y-003](#fe-a11y-003)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: drawer · focus restoration · non-modal panel · modal drawer · breakpoint
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-008 →](../guide/ch13#fe-a11y-008)

### FE-A11Y-009 — Respect prefers-reduced-motion and degrade non-essential animation {#fe-a11y-009}

Gracefully tone down non-essential animations, parallax and smooth scrolling when prefers-reduced-motion is active, in both CSS and JavaScript-driven motion.

- **ID**: `FE-A11Y-009` (`fea11y009`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `A11Y`
- **Related rules**: [FE-A11Y-003](#fe-a11y-003), [FE-CSS-003](#fe-css-003), [FE-CSS-006](#fe-css-006), [FE-UX-007](#fe-ux-007)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: css/html/typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: prefers-reduced-motion · reduced motion · motion degradation · vestibular
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-A11Y-009 →](../guide/ch13#fe-a11y-009)

### FE-UX-001 — Preserve essential context and provide a recovery entry on recoverable errors {#fe-ux-001}

Keep active user query/selection context after transient or recoverable failures, distinguish empty results from request failures, offer an explicit retry action, and clear errors upon recovery.

- **ID**: `FE-UX-001` (`feux001`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-API-001](#fe-api-001), [FE-ASYNC-001](#fe-async-001), [FE-A11Y-002](#fe-a11y-002), [FE-API-005](#fe-api-005), [FE-UX-008](#fe-ux-008), [FE-A11Y-001](#fe-a11y-001), [FE-A11Y-003](#fe-a11y-003), [FE-UX-002](#fe-ux-002)
- **Scope**: Hosts: browser · Phases: client-runtime/test · Lang: typescript/javascript/html/css
- **Verification**: unit + browser + manual (Partial (with tests / review))
- **Keywords**: error recovery · preserve context · retry action · empty state · user experience
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-001 →](../guide/ch13#fe-ux-001)

### FE-UX-002 — Business form submissions must provide understandable validation, field-error association, in-flight feedback, and duplicate submission protection {#fe-ux-002}

Ensure business forms pair labeled controls with actionable validation errors bound via aria-invalid and aria-describedby, surface in-flight submission status without clearing recoverable user input, guard against duplicate submissions, and never treat client-side validation as server security.

- **ID**: `FE-UX-002` (`feux002`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-HTML-001](#fe-html-001), [FE-HTML-002](#fe-html-002), [FE-API-002](#fe-api-002), [FE-UX-001](#fe-ux-001), [FE-A11Y-002](#fe-a11y-002), [FE-A11Y-007](#fe-a11y-007), [FE-UX-004](#fe-ux-004)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/typescript/javascript/css
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: form validation · error association · submitting state · duplicate submission guard · aria-describedby · aria-invalid · business form
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-002 →](../guide/ch13#fe-ux-002)

### FE-UX-003 — Make the current task, object and next action easy to identify {#fe-ux-003}

Name the object and effect of each action. Keep required conditions and consequences visible and remove decoration that obscures the decision.

- **ID**: `FE-UX-003` (`feux003`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-A11Y-006](#fe-a11y-006), [FE-HTML-002](#fe-html-002), [FE-UX-006](#fe-ux-006), [FE-AGT-003](#fe-agt-003)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css
- **Verification**: manual (Manual review only)
- **Keywords**: visual hierarchy · primary action · button copy · clutter · dashboard
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-003 →](../guide/ch13#fe-ux-003)

### FE-UX-004 — Protect unsaved edits when users cancel or leave {#fe-ux-004}

Compare the editable values with the last confirmed snapshot. Cover in-app navigation and dismissal paths, and use browser unload prompts only as a limited fallback.

- **ID**: `FE-UX-004` (`feux004`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-CMP-004](#fe-cmp-004), [FE-API-002](#fe-api-002), [FE-UX-002](#fe-ux-002), [FE-A11Y-008](#fe-a11y-008)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: unsaved changes · dirty form · discard draft · beforeunload · navigation guard
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-004 →](../guide/ch13#fe-ux-004)

### FE-UX-005 — Bind selection to records and show the scope of bulk actions {#fe-ux-005}

Keep selected IDs stable through sorting. Tell users whether they selected the current page or all matches and verify the final target set before acting.

- **ID**: `FE-UX-005` (`feux005`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-CMP-003](#fe-cmp-003), [FE-API-003](#fe-api-003), [FE-API-006](#fe-api-006), [FE-UX-006](#fe-ux-006)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript
- **Verification**: browser + manual (Partial (with tests / review))
- **Keywords**: bulk selection · sortable table · select all · row identity · cross-page selection
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-005 →](../guide/ch13#fe-ux-005)

### FE-UX-006 — Choose confirmation or undo according to the actual consequences {#fe-ux-006}

Show the affected records and irreversible effects before committing. Offer undo only when the original outcome can really be reversed and confirm the final state.

- **ID**: `FE-UX-006` (`feux006`) · **Level**: Mandatory · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-UX-005](#fe-ux-005), [FE-API-002](#fe-api-002), [FE-A11Y-001](#fe-a11y-001), [FE-UX-003](#fe-ux-003)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: destructive action · undo · confirmation · delete record · irreversible
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-006 →](../guide/ch13#fe-ux-006)

### FE-UX-007 — Preserve meaning across locales, text directions and themes {#fe-ux-007}

Use complete translated messages, isolate mixed-direction identifiers and keep values and actions intact when the locale, theme or content changes.

- **ID**: `FE-UX-007` (`feux007`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-A11Y-003](#fe-a11y-003), [FE-A11Y-009](#fe-a11y-009), [FE-A11Y-006](#fe-a11y-006), [FE-CSS-003](#fe-css-003)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: html/css/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: internationalization · localization · RTL · bidirectional text · long translation · theme switching
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-007 →](../guide/ch13#fe-ux-007)

### FE-UX-008 — Make loading, empty, failed and completed states unambiguous {#fe-ux-008}

Tie feedback to a task and a verified outcome. Distinguish first use from empty filters and temporary failures, then provide an action that can actually help.

- **ID**: `FE-UX-008` (`feux008`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-UX-001](#fe-ux-001), [FE-A11Y-002](#fe-a11y-002), [FE-API-003](#fe-api-003), [FE-API-002](#fe-api-002), [FE-AGT-003](#fe-agt-003), [FE-A11Y-005](#fe-a11y-005)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript/html
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: empty state · loading state · success feedback · progress · error recovery
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-008 →](../guide/ch13#fe-ux-008)

### FE-UX-009 — Restore scroll position on return, start new navigation at the top {#fe-ux-009}

Save list and page scroll positions per history entry, restore them after content renders when the user goes back, and scroll to the top (or fragment target) on genuinely new navigation.

- **ID**: `FE-UX-009` (`feux009`) · **Level**: Recommended · **Chapter**: Ch13 (UI Design, Interaction UX, Forms, Accessibility, and Motion) · **Domain**: `UX`
- **Related rules**: [FE-API-003](#fe-api-003), [FE-UX-001](#fe-ux-001), [FE-ASYNC-001](#fe-async-001), [FE-A11Y-001](#fe-a11y-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript/html
- **Verification**: manual (Manual review only)
- **Keywords**: scroll restoration · restore scroll position · back to list position · scroll to top
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-UX-009 →](../guide/ch13#fe-ux-009)

### FE-PERF-001 — Base Web platform feature adoption and progressive enhancement on Web Baseline and target browser baselines {#fe-perf-001}

Evaluate Web platform APIs and CSS features against Web Platform Baseline and project browser baselines, apply capability detection and progressive enhancement for newer features, and never equate build syntax targets with real-browser runtime compatibility.

- **ID**: `FE-PERF-001` (`feperf001`) · **Level**: Recommended · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-AGT-001](#fe-agt-001), [FE-CSS-001](#fe-css-001), [FE-ENG-002](#fe-eng-002), [FE-PERF-002](#fe-perf-002), [FE-PERF-006](#fe-perf-006)
- **Scope**: Hosts: browser · Phases: authoring/build/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: web baseline · browser compatibility · progressive enhancement · feature detection · build target · widely available
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-001 →](../guide/ch14#fe-perf-001)

### FE-PERF-002 — Use Core Web Vitals to distinguish field RUM from lab measurements and optimize quantified bottlenecks {#fe-perf-002}

Use Core Web Vitals (LCP, INP—which replaced FID—and CLS) as structured UX performance metrics, strictly distinguish real-user field data (RUM) from Lighthouse/lab runs, and optimize measured rendering and resource bottlenecks instead of guessing.

- **ID**: `FE-PERF-002` (`feperf002`) · **Level**: Reference · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-PERF-004](#fe-perf-004), [FE-PERF-005](#fe-perf-005), [FE-PERF-001](#fe-perf-001), [FE-PERF-003](#fe-perf-003), [FE-PERF-006](#fe-perf-006)
- **Scope**: Hosts: browser · Phases: authoring/build/ssr/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: core web vitals · lcp · inp · cls · rum field data · lab measurement · lighthouse · performance
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-002 →](../guide/ch14#fe-perf-002)

### FE-PERF-003 — Symmetrically dispose event listeners, timers, observers, object URLs, and in-flight requests on unmount or scope exit {#fe-perf-003}

Require every long-lived event listener, timer, Web Observer, object URL, long-lived subscription, and in-flight request to have an idempotent teardown path (such as AbortController or explicit cleanup) when a component unmounts or scope exits, preventing memory leaks and zombie callbacks. Short-lived local timers that cannot outlive their scope are out of scope.

- **ID**: `FE-PERF-003` (`feperf003`) · **Level**: Mandatory · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-API-008](#fe-api-008), [FE-ASYNC-001](#fe-async-001), [FE-REACT-003](#fe-react-003), [FE-REACT-007](#fe-react-007), [FE-VUE-002](#fe-vue-002), [FE-ANG-002](#fe-ang-002), [FE-SVELTE-002](#fe-svelte-002), [FE-PERF-002](#fe-perf-002), [FE-SEC-005](#fe-sec-005)
- **Scope**: Hosts: browser/universal · Phases: authoring/client-runtime/test · Lang: typescript/javascript · Ver: ES2022+
- **Verification**: ESLint `lingxiao/no-anonymous-longlived-listener` (Partial (with tests / review))
- **Keywords**: memory leak · resource disposal · abortcontroller · event listener cleanup · timer cleanup · observer disconnect · zombie callback
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-003 →](../guide/ch14#fe-perf-003)

### FE-PERF-004 — Prioritize the actual first view {#fe-perf-004}

Expose the likely LCP image in initial markup and measure font, image and script contention on a cold load.

- **ID**: `FE-PERF-004` (`feperf004`) · **Level**: Recommended · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-PERF-002](#fe-perf-002), [FE-HTML-002](#fe-html-002), [FE-SEC-006](#fe-sec-006)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: LCP image · font swap · lazy loading · resource priority
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-004 →](../guide/ch14#fe-perf-004)

### FE-PERF-005 — Locate the work behind delayed input {#fe-perf-005}

Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows.

- **ID**: `FE-PERF-005` (`feperf005`) · **Level**: Reference · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-PERF-002](#fe-perf-002), [FE-ASYNC-001](#fe-async-001), [FE-CMP-003](#fe-cmp-003), [FE-PERF-006](#fe-perf-006)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime · Lang: html/css/javascript/typescript
- **Verification**: manual (Manual review only)
- **Keywords**: long task · virtual list · code splitting · bundle size
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-005 →](../guide/ch14#fe-perf-005)

### FE-PERF-006 — Slice long tasks and yield to the main thread, choosing the yield mechanism by availability {#fe-perf-006}

Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield.

- **ID**: `FE-PERF-006` (`feperf006`) · **Level**: Recommended · **Chapter**: Ch14 (Browser Compatibility, Performance, Resources, and Memory) · **Domain**: `PERF`
- **Related rules**: [FE-PERF-001](#fe-perf-001), [FE-PERF-002](#fe-perf-002), [FE-PERF-005](#fe-perf-005), [FE-JS-004](#fe-js-004)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/test · Lang: javascript/typescript · Ver: ES2022+
- **Verification**: manual (Manual review only)
- **Keywords**: INP · long task · scheduler.yield · yield to main thread · input delay · time slicing · microtask · MessageChannel
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-PERF-006 →](../guide/ch14#fe-perf-006)

### FE-SEC-001 — Render untrusted text as plain text by default and forbid unsanitized writes to dangerous HTML sinks {#fe-sec-001}

Default to textContent or auto-escaped template bindings for untrusted data, forbid passing unsanitized strings into innerHTML, dangerouslySetInnerHTML, v-html, or {@html}, validate dynamic link protocols against an explicit allowlist, and require audited allowlist sanitization for rich HTML.

- **ID**: `FE-SEC-001` (`fesec001`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-003](#fe-sec-003), [FE-SEC-005](#fe-sec-005), [FE-HTML-002](#fe-html-002), [FE-API-001](#fe-api-001), [FE-SEC-002](#fe-sec-002), [FE-SEC-007](#fe-sec-007)
- **Scope**: Hosts: browser/universal · Phases: authoring/ssr/hydration/client-runtime · Lang: html/javascript/typescript
- **Verification**: ESLint `no-restricted-syntax`, eslint-plugin-vue `vue/no-v-html`, eslint-plugin-vue `vue/no-restricted-syntax`, ESLint `no-eval`, ESLint `no-implied-eval`, ESLint `no-new-func`, eslint-plugin-svelte `svelte/no-at-html-tags`, eslint-plugin-svelte `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: xss prevention · plain text rendering · textcontent · innerhtml · dangerouslysetinnerhtml · html sanitization · allowlist
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-001 →](../guide/ch15#fe-sec-001)

### FE-SEC-002 — Never embed secrets in frontend bundles or public env vars; keep private credentials server-side {#fe-sec-002}

Treat frontend build artifacts and public environment variables (such as VITE_\*, NEXT_PUBLIC_\*, NUXT_PUBLIC_\*) as public read-only data and keep private secrets strictly server-side behind authenticated BFF routes.

- **ID**: `FE-SEC-002` (`fesec002`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-003](#fe-sec-003), [FE-SEC-004](#fe-sec-004), [FE-SEC-001](#fe-sec-001), [FE-SEC-005](#fe-sec-005), [FE-SEC-008](#fe-sec-008), [FE-SEC-009](#fe-sec-009), [FE-SSR-001](#fe-ssr-001), [FE-SSR-002](#fe-ssr-002), [FE-ENG-002](#fe-eng-002), [FE-SEC-006](#fe-sec-006)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/ssr/client-runtime/delivery · Lang: typescript/javascript/html
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: frontend secrets · public env vars · bundle exposure · env variable boundary · credential boundary · frontend security
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-002 →](../guide/ch15#fe-sec-002)

### FE-SEC-003 — Restrict return destinations {#fe-sec-003}

Map untrusted return keys to approved destinations and reauthorize the resolved resource.

- **ID**: `FE-SEC-003` (`fesec003`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-001](#fe-sec-001), [FE-SEC-002](#fe-sec-002), [FE-SEC-009](#fe-sec-009), [FE-API-005](#fe-api-005)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: return URL · open redirect · deep link
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-003 →](../guide/ch15#fe-sec-003)

### FE-SEC-004 — Separate session transport, CSRF and authorization {#fe-sec-004}

Keep session identifiers out of local storage and verify cross-site defenses independently of CORS and object authorization.

- **ID**: `FE-SEC-004` (`fesec004`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-API-005](#fe-api-005), [FE-SEC-002](#fe-sec-002), [FE-SSR-001](#fe-ssr-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: CSRF · CORS · HttpOnly · session cookie · localStorage
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-004 →](../guide/ch15#fe-sec-004)

### FE-SEC-005 — Authorize file access and isolate previews {#fe-sec-005}

Treat type hints as untrusted, check access on each read and isolate active content from the application origin.

- **ID**: `FE-SEC-005` (`fesec005`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-API-007](#fe-api-007), [FE-API-008](#fe-api-008), [FE-SEC-001](#fe-sec-001), [FE-SEC-002](#fe-sec-002), [FE-SEC-009](#fe-sec-009), [FE-PERF-003](#fe-perf-003)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: file preview · attachment · content type · upload security
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-005 →](../guide/ch15#fe-sec-005)

### FE-SEC-006 — Bound third-party script privileges {#fe-sec-006}

Review vendor code, data flows and failure behavior before loading it in a privileged page.

- **ID**: `FE-SEC-006` (`fesec006`) · **Level**: Recommended · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-ENG-003](#fe-eng-003), [FE-SEC-002](#fe-sec-002), [FE-PERF-004](#fe-perf-004), [FE-SEC-007](#fe-sec-007)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/client-runtime/ssr/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: third party script · analytics · SRI · CSP
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-006 →](../guide/ch15#fe-sec-006)

### FE-SEC-007 — Rehearse CSP in report-only mode before enforcing it {#fe-sec-007}

Roll out a Content Security Policy in report-only mode with a working reporting endpoint, triage violations, then enforce the same policy and keep reporting on.

- **ID**: `FE-SEC-007` (`fesec007`) · **Level**: Recommended · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-001](#fe-sec-001), [FE-SEC-006](#fe-sec-006), [FE-ENG-003](#fe-eng-003), [FE-SEC-009](#fe-sec-009)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/delivery/client-runtime · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: CSP · content security policy · report-only · violation report · policy rollout
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-007 →](../guide/ch15#fe-sec-007)

### FE-SEC-008 — Explicitly declare rel="noopener noreferrer" when opening external links in a new window {#fe-sec-008}

Protect external target="_blank" links and window.open calls with an explicit rel="noopener noreferrer" (or the noopener,noreferrer feature string) instead of relying on implicit browser defaults.

- **ID**: `FE-SEC-008` (`fesec008`) · **Level**: Recommended · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-002](#fe-sec-002), [FE-SEC-009](#fe-sec-009), [FE-HTML-005](#fe-html-005)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime · Lang: html/typescript/javascript
- **Verification**: ESLint `lingxiao/no-blank-without-rel`, eslint-plugin-vue `vue/no-template-target-blank` (Partial (with tests / review))
- **Keywords**: noopener noreferrer · external link · target blank · window.open · reverse tabnabbing
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-008 →](../guide/ch15#fe-sec-008)

### FE-SEC-009 — Never emit credential material in frontend logs, error reports, or diagnostics {#fe-sec-009}

Redact Authorization, Cookie and other credentials from client logs, telemetry and diagnostic exports; record only allowlisted error codes, field names and public trace identifiers.

- **ID**: `FE-SEC-009` (`fesec009`) · **Level**: Mandatory · **Chapter**: Ch15 (Frontend Secure Coding) · **Domain**: `SEC`
- **Related rules**: [FE-SEC-002](#fe-sec-002), [FE-SEC-008](#fe-sec-008), [FE-SEC-003](#fe-sec-003), [FE-SEC-005](#fe-sec-005), [FE-SEC-007](#fe-sec-007)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/ssr/client-runtime/delivery · Lang: typescript/javascript
- **Verification**: manual (Manual review only)
- **Keywords**: log redaction · telemetry redaction · authorization header · credential boundary · diagnostic output
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-SEC-009 →](../guide/ch15#fe-sec-009)

### FE-ENG-001 — Pin supported Node LTS and package manager ranges with a single lockfile for reproducible installs {#fe-eng-001}

Declare explicit supported Node.js LTS and package manager compatibility ranges, commit a single authoritative lockfile, use clean lockfile installs in CI and local setups, forbid --force or --legacy-peer-deps to mask incompatibilities, and keep framework toolchain versions inside their official compatibility matrix (for example Angular 22).

- **ID**: `FE-ENG-001` (`feeng001`) · **Level**: Mandatory · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Related rules**: [FE-ENG-003](#fe-eng-003), [FE-ENG-002](#fe-eng-002), [FE-GATE-002](#fe-gate-002), [FE-ANG-002](#fe-ang-002), [FE-ANG-006](#fe-ang-006)
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: any
- **Verification**: node-script `check-engines-lockfile` (Partial (with tests / review))
- **Keywords**: node lts · lockfile · npm ci · reproducible build · package manager · no legacy peer deps · angular 22 compatibility · toolchain compatibility matrix
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-001 →](../guide/ch16#fe-eng-001)

### FE-ENG-002 — Separate build targets, runtime capabilities, and the tested scope {#fe-eng-002}

Distinguish syntax compilation targets from runtime polyfills and real-browser testing via Web Platform Baseline. Public env-var secrets are governed by FE-SEC-002 and dependency evaluation by FE-ENG-003.

- **ID**: `FE-ENG-002` (`feeng002`) · **Level**: Recommended · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Related rules**: [FE-ENG-001](#fe-eng-001), [FE-ENG-003](#fe-eng-003), [FE-PERF-001](#fe-perf-001), [FE-SEC-002](#fe-sec-002)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build/delivery · Lang: typescript/javascript/css/any
- **Verification**: manual (Manual review only)
- **Keywords**: build target · runtime capability · web platform baseline · dependency governance · license compliance
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-002 →](../guide/ch16#fe-eng-002)

### FE-ENG-003 — Evaluate dependencies at their installation boundary {#fe-eng-003}

Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile, and verify framework package-import aliases (such as SvelteKit 3

- **ID**: `FE-ENG-003` (`feeng003`) · **Level**: Recommended · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Related rules**: [FE-ENG-001](#fe-eng-001), [FE-ENG-002](#fe-eng-002), [FE-SEC-006](#fe-sec-006), [FE-ARCH-001](#fe-arch-001), [FE-SSR-004](#fe-ssr-004)
- **Scope**: Hosts: node · Phases: authoring/build/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: dependency review · license · peer dependencies · upgrade · package imports · import alias
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-003 →](../guide/ch16#fe-eng-003)

### FE-ENG-004 — Verify public configuration and source maps at delivery {#fe-eng-004}

Build with explicit modes, parse public settings and inspect served files as well as source map references.

- **ID**: `FE-ENG-004` (`feeng004`) · **Level**: Mandatory · **Chapter**: Ch16 (Node.js Frontend Environment, Package Management, Build, and Dependencies) · **Domain**: `ENG`
- **Related rules**: [FE-ENG-002](#fe-eng-002), [FE-SEC-002](#fe-sec-002), [FE-GATE-003](#fe-gate-003)
- **Scope**: Hosts: node · Phases: authoring/build/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: source map · sourcemap · production build · environment variable
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ENG-004 →](../guide/ch16#fe-eng-004)

### FE-ARCH-001 — Define domain module boundaries, unidirectional dependencies, and stable public exports {#fe-arch-001}

Organize frontend code along clear domain and architectural layers with unidirectional dependencies and narrow public entry points, forbidding cross-module deep internal imports and circular dependency cycles.

- **ID**: `FE-ARCH-001` (`fearch001`) · **Level**: Recommended · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Related rules**: [FE-CMP-002](#fe-cmp-002), [FE-ARCH-002](#fe-arch-002), [FE-GEN-002](#fe-gen-002)
- **Scope**: Hosts: browser/node/universal · Phases: authoring/build · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0
- **Verification**: manual (Manual review only)
- **Keywords**: module boundary · unidirectional dependency · public exports · deep internal import · circular dependency · layered architecture
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-001 →](../guide/ch17#fe-arch-001)

### FE-ARCH-002 — Choose repository isolation topology by real dependency boundaries and prefer incremental evolution {#fe-arch-002}

Reference guidance for choosing between a single package, workspaces, or isolated subprojects based on actual sharing needs and dependency conflicts, while prioritizing incremental strangler-style evolution over risky full rewrites.

- **ID**: `FE-ARCH-002` (`fearch002`) · **Level**: Reference · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Related rules**: [FE-ARCH-001](#fe-arch-001), [FE-ENG-001](#fe-eng-001)
- **Scope**: Hosts: node/universal · Phases: authoring/build/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: monorepo · workspace · subproject isolation · incremental evolution · legacy migration · repository topology
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-002 →](../guide/ch17#fe-arch-002)

### FE-ARCH-003 — Assign route, request and view decisions once {#fe-arch-003}

Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh.

- **ID**: `FE-ARCH-003` (`fearch003`) · **Level**: Recommended · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Related rules**: [FE-ARCH-001](#fe-arch-001), [FE-CMP-001](#fe-cmp-001), [FE-API-003](#fe-api-003), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: browser/node/universal · Phases: authoring · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: routing · request layer · view state · browser history
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-003 →](../guide/ch17#fe-arch-003)

### FE-ARCH-004 — Review design-system changes through consumers {#fe-arch-004}

Trace shared component behavior across consumers, including focus, theming and failure recovery, before rolling out a change.

- **ID**: `FE-ARCH-004` (`fearch004`) · **Level**: Recommended · **Chapter**: Ch17 (Architecture, Module Boundaries, and Large-Scale Governance) · **Domain**: `ARCH`
- **Related rules**: [FE-CMP-002](#fe-cmp-002), [FE-CSS-003](#fe-css-003), [FE-A11Y-001](#fe-a11y-001), [FE-TEST-003](#fe-test-003)
- **Scope**: Hosts: browser/node/universal · Phases: authoring · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: design system · shared component · consumer regression
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-ARCH-004 →](../guide/ch17#fe-arch-004)

### FE-TEST-001 — Use controllable Promises to construct deterministic asynchronous ordering tests {#fe-test-001}

Reference pattern using a minimal deferred Promise helper wired into a controllable loader to drive production controllers deterministically in unit tests, while recognizing trade-offs with fake timers and Playwright network interception.

- **ID**: `FE-TEST-001` (`fetest001`) · **Level**: Reference · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-ASYNC-001](#fe-async-001), [FE-API-001](#fe-api-001), [FE-AGT-001](#fe-agt-001)
- **Scope**: Hosts: node/browser/universal · Phases: test · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: controllable promise · deferred promise · deterministic async test · race condition testing · vitest · playwright route
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-001 →](../guide/ch18#fe-test-001)

### FE-TEST-002 — Assert user-visible behavior and real contracts with strict test isolation and mock boundaries {#fe-test-002}

Write isolated unit, component, and real-browser E2E tests asserting user-visible outcomes and genuine runtime contracts, forbid claiming screenshot-only or mocked checks prove real integration, and never swallow test errors inside route handlers.

- **ID**: `FE-TEST-002` (`fetest002`) · **Level**: Mandatory · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-TEST-001](#fe-test-001), [FE-AGT-001](#fe-agt-001), [FE-GATE-002](#fe-gate-002)
- **Scope**: Hosts: browser/node/universal · Phases: test/delivery · Lang: typescript/javascript · Ver: ES2022+ / TypeScript 6.0 (strict)
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: user-visible assertions · test isolation · mock boundary · real browser e2e · route error handling · playwright
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-002 →](../guide/ch18#fe-test-002)

### FE-TEST-003 — Choose a test boundary that can expose the failure {#fe-test-003}

Pair pure data cases with component, integration and browser checks for behaviors the lower layer cannot observe.

- **ID**: `FE-TEST-003` (`fetest003`) · **Level**: Recommended · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-TEST-002](#fe-test-002), [FE-A11Y-001](#fe-a11y-001), [FE-UX-005](#fe-ux-005)
- **Scope**: Hosts: node/browser · Phases: test · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: test pyramid · component test · integration test · focus trap
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-003 →](../guide/ch18#fe-test-003)

### FE-TEST-004 — Check writes through independent observations {#fe-test-004}

Correlate the submitted operation with a fresh read, its version and downstream effects, including lost receipts.

- **ID**: `FE-TEST-004` (`fetest004`) · **Level**: Mandatory · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-API-002](#fe-api-002), [FE-API-006](#fe-api-006), [FE-TEST-002](#fe-test-002), [FE-AGT-004](#fe-agt-004)
- **Scope**: Hosts: node/browser · Phases: test · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: postcondition · read back · lost receipt · side effect
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-004 →](../guide/ch18#fe-test-004)

### FE-TEST-005 — Control the clock independently of network completion {#fe-test-005}

Install a page clock before timers are created and drive response order separately from debounce deadlines.

- **ID**: `FE-TEST-005` (`fetest005`) · **Level**: Reference · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-TEST-001](#fe-test-001), [FE-ASYNC-001](#fe-async-001)
- **Scope**: Hosts: node/browser · Phases: test · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: debounce · fake timers · clock · race condition
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-005 →](../guide/ch18#fe-test-005)

### FE-TEST-006 — Govern visual regression baselines like code {#fe-test-006}

Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green.

- **ID**: `FE-TEST-006` (`fetest006`) · **Level**: Recommended · **Chapter**: Ch18 (Unit, Component, and End-to-End Testing) · **Domain**: `TEST`
- **Related rules**: [FE-TEST-002](#fe-test-002), [FE-TEST-003](#fe-test-003), [FE-TEST-005](#fe-test-005), [FE-GATE-003](#fe-gate-003)
- **Scope**: Hosts: node/browser · Phases: test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: visual regression · screenshot comparison · baseline governance · snapshot update · pixel diff
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-TEST-006 →](../guide/ch18#fe-test-006)

### FE-AGT-001 — AI deliverables must clearly separate verified outcomes from unverified behaviors {#fe-agt-001}

Require AI coding agents to choose and report applicable verification according to actual change impact, disclose failed, unexecuted and not-applicable items, and never use screenshots or mocks as proof of unverified runtime or external behavior. Fix acceptance criteria up front, prove failures and final effects against independent expectations, then recheck affected paths and close by evidence at each stage.

- **ID**: `FE-AGT-001` (`feagt001`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-TEST-001](#fe-test-001), [FE-A11Y-002](#fe-a11y-002), [FE-AGT-006](#fe-agt-006), [FE-GATE-003](#fe-gate-003), [FE-TEST-004](#fe-test-004)
- **Scope**: Hosts: universal · Phases: delivery/test · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: ai delivery · verification evidence · unverified disclosure · honesty guardrail · auditability
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-001 →](../guide/ch19#fe-agt-001)

### FE-AGT-002 — AI agents must verify target repository stack, versions, and design system before coding {#fe-agt-002}

Require AI coding agents to inspect the target repository package manager, lockfile, framework versions, component library, and design tokens before writing or editing frontend code, forbidding stack guessing or introducing parallel systems.

- **ID**: `FE-AGT-002` (`feagt002`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-005](#fe-agt-005), [FE-API-004](#fe-api-004), [FE-AGT-001](#fe-agt-001), [FE-AGT-003](#fe-agt-003), [FE-CMP-002](#fe-cmp-002), [FE-ENG-001](#fe-eng-001), [FE-AGT-007](#fe-agt-007)
- **Scope**: Hosts: universal · Phases: authoring/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: ai collaboration · preflight verification · stack detection · design tokens reuse · no parallel ui system · agentskills
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-002 →](../guide/ch19#fe-agt-002)

### FE-AGT-003 — AI-generated UI must deliver real interactions, all five UI states, keyboard accessibility, and functional copy {#fe-agt-003}

Require AI-generated frontend interfaces to wire genuine event handlers and state transitions, implement loading/normal/empty/error/recovery states, ensure keyboard accessibility and focus continuity, strip decorative filler copy, and forbid dead buttons or fake saves.

- **ID**: `FE-AGT-003` (`feagt003`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-004](#fe-agt-004), [FE-AGT-005](#fe-agt-005), [FE-AGT-001](#fe-agt-001), [FE-AGT-002](#fe-agt-002), [FE-UX-001](#fe-ux-001), [FE-UX-002](#fe-ux-002), [FE-A11Y-001](#fe-a11y-001)
- **Scope**: Hosts: browser · Phases: authoring/client-runtime/delivery · Lang: html/css/javascript/typescript
- **Verification**: ESLint `no-restricted-syntax` (Partial (with tests / review))
- **Keywords**: ai generated ui · five ui states · no dead buttons · no fake save · keyboard operability · concise ui copy
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-003 →](../guide/ch19#fe-agt-003)

### FE-AGT-004 — Trace controls to actual effects {#fe-agt-004}

Trace each promised action through the real client, response contract and independent result. Identify simulated data and uncertain writes.

- **ID**: `FE-AGT-004` (`feagt004`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-003](#fe-agt-003), [FE-API-001](#fe-api-001), [FE-API-002](#fe-api-002), [FE-API-007](#fe-api-007), [FE-API-008](#fe-api-008), [FE-TEST-004](#fe-test-004)
- **Scope**: Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: fake save · fake upload · fake export · dead button · mock data · false success
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-004 →](../guide/ch19#fe-agt-004)

### FE-AGT-005 — Bound generated changes by reuse and impact {#fe-agt-005}

Locate existing clients, components and design tokens, then compare affected entry points against explicit acceptance criteria.

- **ID**: `FE-AGT-005` (`feagt005`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-002](#fe-agt-002), [FE-ARCH-004](#fe-arch-004), [FE-CMP-002](#fe-cmp-002), [FE-ENG-003](#fe-eng-003), [FE-CSS-003](#fe-css-003), [FE-A11Y-003](#fe-a11y-003)
- **Scope**: Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: scope creep · duplicate client · inline style · clipping · design tokens
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-005 →](../guide/ch19#fe-agt-005)

### FE-AGT-006 — Keep independent review distinct from repair {#fe-agt-006}

Review the specified candidate in read-only mode, reproduce the cause and retest authorized fixes against the original expectations.

- **ID**: `FE-AGT-006` (`feagt006`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-001](#fe-agt-001), [FE-TEST-003](#fe-test-003), [FE-TEST-004](#fe-test-004), [FE-GATE-003](#fe-gate-003)
- **Scope**: Hosts: universal/browser/node · Phases: authoring/test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: read-only review · retest · weakened assertions · evidence
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-006 →](../guide/ch19#fe-agt-006)

### FE-AGT-007 — For projects not yet in production, maintain only the current baseline after item-by-item confirmation {#fe-agt-007}

Remove obsolete product formats and callers together only after explicit confirmation of non-use, disposable data and no legacy support. Preserve browser targets, current recovery and data safeguards.

- **ID**: `FE-AGT-007` (`feagt007`) · **Level**: Mandatory · **Chapter**: Ch19 (AI Coding Agent Collaboration) · **Domain**: `AGT`
- **Related rules**: [FE-AGT-002](#fe-agt-002), [FE-ARCH-002](#fe-arch-002), [FE-AGT-001](#fe-agt-001)
- **Scope**: Hosts: universal · Phases: authoring/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: not yet in production · current baseline only · remove legacy compatibility · breaking changes · disposable data
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-AGT-007 →](../guide/ch19#fe-agt-007)

### FE-GATE-001 — Drive automated checker mappings from the single source of truth with honest coverage labels {#fe-gate-001}

Derive automated linter and quality-gate checker mappings directly from the authoritative handbook metadata, forbid maintaining parallel unverified mapping tables, and honestly label coverage boundaries without equating tool configuration presence to full rule enforcement.

- **ID**: `FE-GATE-001` (`fegate001`) · **Level**: Mandatory · **Chapter**: Ch20 (Executable Rule Dictionary and Automated Quality Gates) · **Domain**: `GATE`
- **Related rules**: [FE-GATE-002](#fe-gate-002), [FE-AGT-001](#fe-agt-001)
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: any
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: single source of truth · checker mapping · coverage honesty · gate matrix · no coverage overclaiming · manual review boundary
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GATE-001 →](../guide/ch20#fe-gate-001)

### FE-GATE-002 — Prevent false-green quality gates with paired fixtures, effective config probes, and real non-zero exit codes {#fe-gate-002}

Verify static and CI quality gates using paired compliant/violation fixtures, effective-configuration probes against real production paths, and true non-zero exit codes on failures, forbidding rule downgrades, silent ignores, or exit-code swallowing.

- **ID**: `FE-GATE-002` (`fegate002`) · **Level**: Mandatory · **Chapter**: Ch20 (Executable Rule Dictionary and Automated Quality Gates) · **Domain**: `GATE`
- **Related rules**: [FE-GATE-003](#fe-gate-003), [FE-GATE-001](#fe-gate-001), [FE-TEST-002](#fe-test-002), [FE-AGT-001](#fe-agt-001)
- **Scope**: Hosts: node/universal · Phases: build/test/delivery · Lang: javascript/typescript/css/any
- **Verification**: unit + manual (Partial (with tests / review))
- **Keywords**: quality gate anti-falsification · paired fixtures · effective config probe · non-zero exit code · no false green · no silent ignore
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GATE-002 →](../guide/ch20#fe-gate-002)

### FE-GATE-003 — Tie each gate result to the candidate and scope {#fe-gate-003}

Record the actual candidate, discovered tests, filters, retries and exclusions before reporting a gate as passed.

- **ID**: `FE-GATE-003` (`fegate003`) · **Level**: Mandatory · **Chapter**: Ch20 (Executable Rule Dictionary and Automated Quality Gates) · **Domain**: `GATE`
- **Related rules**: [FE-GATE-001](#fe-gate-001), [FE-GATE-002](#fe-gate-002), [FE-TEST-004](#fe-test-004), [FE-AGT-001](#fe-agt-001)
- **Scope**: Hosts: node/universal · Phases: test/delivery · Lang: any
- **Verification**: manual (Manual review only)
- **Keywords**: test filtering · false green · test discovery · quality gate
- **Authoritative Clause**: [Read full Chinese specification, examples & exceptions for FE-GATE-003 →](../guide/ch20#fe-gate-003)
